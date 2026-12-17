from __future__ import annotations

import base64
import hashlib
import os
import re
import shutil
import tempfile
import zipfile
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Protocol

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from defusedxml import DefusedXmlException
from defusedxml import ElementTree as DefusedET
from PIL import Image, UnidentifiedImageError
from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.core.config import Settings
from app.documents.models import SupportedFileFormat, ValidatedFileInfo

ALLOWED_EXTENSIONS: dict[str, SupportedFileFormat] = {
    ".pdf": SupportedFileFormat.PDF,
    ".docx": SupportedFileFormat.DOCX,
    ".png": SupportedFileFormat.PNG,
    ".jpg": SupportedFileFormat.JPG,
    ".jpeg": SupportedFileFormat.JPEG,
    ".txt": SupportedFileFormat.TXT,
}

EXPECTED_MIME_TYPES: dict[SupportedFileFormat, frozenset[str]] = {
    SupportedFileFormat.PDF: frozenset({"application/pdf", "application/x-pdf"}),
    SupportedFileFormat.DOCX: frozenset(
        {
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/octet-stream",
            "application/zip",
        }
    ),
    SupportedFileFormat.PNG: frozenset({"image/png"}),
    SupportedFileFormat.JPG: frozenset({"image/jpeg", "image/jpg"}),
    SupportedFileFormat.JPEG: frozenset({"image/jpeg", "image/jpg"}),
    SupportedFileFormat.TXT: frozenset({"text/plain"}),
}

_EXECUTABLE_SIGNATURES: tuple[tuple[bytes, str], ...] = (
    (b"MZ", "executable_pe_mz"),
    (b"\x7fELF", "executable_elf"),
    (b"\xfe\xed\xfa\xce", "executable_macho_32"),
    (b"\xfe\xed\xfa\xcf", "executable_macho_64"),
    (b"\xca\xfe\xba\xbe", "executable_macho_universal"),
    (b"#!", "script_shebang"),
)

_FORBIDDEN_DOCX_EXTENSIONS = frozenset(
    {".exe", ".dll", ".bat", ".cmd", ".ps1", ".vbs", ".js", ".jse", ".jar", ".msi", ".scr", ".sh"}
)

_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._\-]+")


class DocumentValidationError(Exception):
    """Raised when uploaded file fails security, signature, size, or corruption checks."""

    def __init__(self, code: str, message: str, *, is_unsupported: bool = False) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.is_unsupported = is_unsupported


@dataclass(frozen=True)
class DocumentValidationLimits:
    """Configurable security thresholds derived from Settings."""

    max_file_size_bytes: int = 15_728_640
    max_pages: int = 30
    max_image_width: int = 10_000
    max_image_height: int = 10_000
    max_image_pixels: int = 40_000_000
    max_archive_uncompressed_bytes: int = 52_428_800
    max_archive_ratio: int = 100
    max_archive_entries: int = 250

    @classmethod
    def from_settings(cls, settings: Settings) -> DocumentValidationLimits:
        return cls(
            max_file_size_bytes=settings.document_max_file_size_bytes,
            max_pages=settings.document_max_pages,
            max_image_width=settings.document_max_image_width,
            max_image_height=settings.document_max_image_height,
            max_image_pixels=settings.document_max_image_pixels,
            max_archive_uncompressed_bytes=settings.document_max_archive_uncompressed_bytes,
            max_archive_ratio=settings.document_max_archive_ratio,
            max_archive_entries=settings.document_max_archive_entries,
        )


def sanitize_filename(raw_name: str) -> tuple[str, str]:
    """Strip path traversal components and enforce clean extension parsing."""
    if "\x00" in raw_name:
        raise DocumentValidationError("unsafe_filename", "Null byte detected in filename.")

    normalized = raw_name.replace("\\", "/").strip()
    if not normalized:
        raise DocumentValidationError("unsafe_filename", "Filename must not be empty.")

    parts = [part for part in normalized.split("/") if part]
    if ".." in parts:
        raise DocumentValidationError(
            "path_traversal_detected",
            "Path traversal sequence rejected in filename.",
        )

    base = parts[-1] if parts else "document"
    stem_part, ext_part = os.path.splitext(base)
    ext = ext_part.lower()
    cleaned_stem = _SAFE_FILENAME_RE.sub("_", stem_part).strip("._") or "document"
    if len(cleaned_stem) > 100:
        cleaned_stem = cleaned_stem[:100]
    sanitized = f"{cleaned_stem}{ext}"
    return sanitized, ext


def compute_sha256(raw_bytes: bytes) -> str:
    """Return canonical hexadecimal SHA-256 fingerprint."""
    return hashlib.sha256(raw_bytes).hexdigest()


def _detect_actual_signature(raw_bytes: bytes) -> tuple[str, SupportedFileFormat | None]:
    for sig, label in _EXECUTABLE_SIGNATURES:
        if raw_bytes.startswith(sig):
            return label, None

    if raw_bytes.lstrip().startswith(b"%PDF-"):
        return "application/pdf", SupportedFileFormat.PDF
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", SupportedFileFormat.PNG
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", SupportedFileFormat.JPEG
    if raw_bytes.startswith(b"PK\x03\x04"):
        return (
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            SupportedFileFormat.DOCX,
        )

    stripped_lower = raw_bytes[:512].lstrip().lower()
    if (
        stripped_lower.startswith(b"<!doctype html")
        or stripped_lower.startswith(b"<html")
        or stripped_lower.startswith(b"<svg")
        or stripped_lower.startswith(b"<script")
    ):
        return "unsafe_markup", None

    # Plain text detection: zero NUL bytes and decodes cleanly without binary control noise
    if b"\x00" not in raw_bytes:
        try:
            decoded = raw_bytes.decode("utf-8")
            control_chars = sum(
                1 for ch in decoded if ord(ch) < 32 and ch not in ("\n", "\r", "\t")
            )
            if control_chars == 0 and decoded.strip():
                return "text/plain", SupportedFileFormat.TXT
        except UnicodeDecodeError:
            pass

    return "unknown_binary", None


def _validate_pdf_bytes(
    raw_bytes: bytes, limits: DocumentValidationLimits
) -> tuple[int, list[str]]:
    warnings: list[str] = []
    try:
        reader = PdfReader(BytesIO(raw_bytes), strict=False)
    except (PdfReadError, Exception) as exc:
        raise DocumentValidationError(
            "corrupted_pdf",
            f"PDF document is corrupted or unreadable ({type(exc).__name__}).",
        ) from exc

    if reader.is_encrypted:
        raise DocumentValidationError(
            "password_protected_pdf",
            "Password-protected or encrypted PDFs are not supported without unlocking first.",
        )

    try:
        page_count = len(reader.pages)
    except Exception as exc:
        raise DocumentValidationError(
            "corrupted_pdf",
            "Unable to inspect PDF pages due to internal corruption.",
        ) from exc

    if page_count <= 0:
        raise DocumentValidationError("corrupted_pdf", "PDF contains zero readable pages.")
    if page_count > limits.max_pages:
        raise DocumentValidationError(
            "page_limit_exceeded",
            f"PDF has {page_count} pages, exceeding the limit of {limits.max_pages}.",
        )

    raw_lower = raw_bytes[:200_000].lower()
    if b"/javascript" in raw_lower or b"/js" in raw_lower:
        warnings.append("PDF active JavaScript tags ignored and never executed.")

    return page_count, warnings


def _validate_docx_bytes(raw_bytes: bytes, limits: DocumentValidationLimits) -> list[str]:
    warnings: list[str] = []
    try:
        zf = zipfile.ZipFile(BytesIO(raw_bytes), mode="r")
    except zipfile.BadZipFile as exc:
        raise DocumentValidationError(
            "corrupted_docx",
            "DOCX container archive is corrupted.",
        ) from exc

    with zf:
        infos = zf.infolist()
        if len(infos) > limits.max_archive_entries:
            raise DocumentValidationError(
                "zip_bomb_entry_limit",
                f"DOCX archive has {len(infos)} entries (limit {limits.max_archive_entries}).",
            )

        names = {info.filename for info in infos}
        if "[Content_Types].xml" not in names or "word/document.xml" not in names:
            raise DocumentValidationError(
                "invalid_docx_structure",
                "ZIP archive does not match a valid DOCX document structure.",
                is_unsupported=True,
            )

        total_uncompressed = 0
        for info in infos:
            entry_lower = info.filename.lower()
            if ".." in info.filename or info.filename.startswith(("/", "\\")):
                raise DocumentValidationError(
                    "unsafe_archive_entry",
                    "DOCX contains unsafe archive path entry.",
                )
            _, entry_ext = os.path.splitext(entry_lower)
            if entry_ext in _FORBIDDEN_DOCX_EXTENSIONS or "vbaproject.bin" in entry_lower:
                raise DocumentValidationError(
                    "unsafe_embedded_content",
                    f"DOCX contains forbidden executable or macro entry ({info.filename}).",
                )

            total_uncompressed += max(0, info.file_size)
            if total_uncompressed > limits.max_archive_uncompressed_bytes:
                raise DocumentValidationError(
                    "zip_bomb_size_limit",
                    "DOCX uncompressed content exceeds safety size limits.",
                )
            compressed = max(1, info.compress_size)
            if info.file_size / compressed > limits.max_archive_ratio:
                raise DocumentValidationError(
                    "zip_bomb_ratio_limit",
                    "DOCX compression ratio exceeds safety threshold.",
                )

        # XXE & XML Bomb check via defusedxml on main document & content types
        for xml_member in ("[Content_Types].xml", "word/document.xml"):
            xml_bytes = zf.read(xml_member)
            xml_head = xml_bytes[:1024].upper()
            if b"<!DOCTYPE" in xml_head or b"<!ENTITY" in xml_head:
                raise DocumentValidationError(
                    "xxe_entity_detected",
                    f"DOCX XML entry {xml_member} contains forbidden DOCTYPE/ENTITY declarations.",
                )
            try:
                DefusedET.fromstring(xml_bytes)
            except (DefusedXmlException, Exception) as exc:
                raise DocumentValidationError(
                    "unsafe_xml_payload",
                    f"DOCX XML failed defused safety inspection ({type(exc).__name__}).",
                ) from exc

    return warnings


def _validate_image_bytes(
    raw_bytes: bytes, expected_format: SupportedFileFormat, limits: DocumentValidationLimits
) -> tuple[int, int]:
    prev_limit = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = None
    try:
        try:
            with Image.open(BytesIO(raw_bytes)) as img:
                pil_format = (img.format or "").upper()
                width, height = img.size
                img.verify()
        except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
            raise DocumentValidationError(
                "corrupted_image",
                f"Uploaded image is corrupted or unreadable ({type(exc).__name__}).",
            ) from exc
    finally:
        Image.MAX_IMAGE_PIXELS = prev_limit

    if expected_format == SupportedFileFormat.PNG and pil_format != "PNG":
        raise DocumentValidationError(
            "extension_signature_mismatch",
            "File extension is PNG but image stream format does not match PNG.",
        )
    if (
        expected_format in (SupportedFileFormat.JPG, SupportedFileFormat.JPEG)
        and pil_format != "JPEG"
    ):
        raise DocumentValidationError(
            "extension_signature_mismatch",
            "File extension is JPEG/JPG but image stream format does not match JPEG.",
        )

    if width <= 0 or height <= 0:
        raise DocumentValidationError("corrupted_image", "Image has non-positive dimensions.")
    if width > limits.max_image_width or height > limits.max_image_height:
        raise DocumentValidationError(
            "image_dimension_limit_exceeded",
            (
                f"Image dimensions {width}x{height} exceed "
                f"{limits.max_image_width}x{limits.max_image_height}."
            ),
        )
    if width * height > limits.max_image_pixels:
        raise DocumentValidationError(
            "image_pixel_limit_exceeded",
            f"Image pixel count ({width * height}) exceeds limit ({limits.max_image_pixels}).",
        )
    return width, height


def validate_uploaded_document(
    *,
    filename: str,
    raw_bytes: bytes,
    claimed_mime_type: str | None = None,
    limits: DocumentValidationLimits | None = None,
) -> ValidatedFileInfo:
    """Perform strict security, signature, extension, MIME, and structural validation."""
    cfg = limits or DocumentValidationLimits()
    sanitized_name, ext = sanitize_filename(filename)

    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            "unsupported_extension",
            (
                f"Unsupported file extension {ext or '(none)'}. "
                "Allowed: PDF, DOCX, PNG, JPG, JPEG, TXT."
            ),
            is_unsupported=True,
        )

    if not raw_bytes:
        raise DocumentValidationError("empty_file", "Uploaded file is empty (0 bytes).")

    if len(raw_bytes) > cfg.max_file_size_bytes:
        raise DocumentValidationError(
            "file_too_large",
            f"File size ({len(raw_bytes)} bytes) exceeds limit ({cfg.max_file_size_bytes} bytes).",
        )

    expected_format = ALLOWED_EXTENSIONS[ext]
    detected_mime, detected_format = _detect_actual_signature(raw_bytes)

    if detected_format is None:
        is_exec = detected_mime.startswith("executable_") or detected_mime == "script_shebang"
        code = "executable_rejected" if is_exec else "unsupported_or_corrupted_signature"
        raise DocumentValidationError(
            code,
            f"Rejected unsafe or invalid file signature ({detected_mime}).",
            is_unsupported=not is_exec,
        )

    compatible_jpg = expected_format in (SupportedFileFormat.JPG, SupportedFileFormat.JPEG) and (
        detected_format == SupportedFileFormat.JPEG
    )
    if detected_format != expected_format and not compatible_jpg:
        raise DocumentValidationError(
            "extension_signature_mismatch",
            (
                f"Extension suggests {expected_format.value} but actual file signature is "
                f"{detected_format.value}."
            ),
        )

    if claimed_mime_type:
        cleaned_mime = claimed_mime_type.split(";")[0].strip().lower()
        allowed_mimes = EXPECTED_MIME_TYPES[expected_format]
        if cleaned_mime and cleaned_mime not in allowed_mimes:
            raise DocumentValidationError(
                "mime_type_mismatch",
                f"MIME type {cleaned_mime!r} does not match {expected_format.value}.",
            )

    page_count = 1
    width: int | None = None
    height: int | None = None
    warnings: list[str] = []

    if expected_format == SupportedFileFormat.PDF:
        page_count, warnings = _validate_pdf_bytes(raw_bytes, cfg)
    elif expected_format == SupportedFileFormat.DOCX:
        warnings = _validate_docx_bytes(raw_bytes, cfg)
    elif expected_format in (
        SupportedFileFormat.PNG,
        SupportedFileFormat.JPG,
        SupportedFileFormat.JPEG,
    ):
        width, height = _validate_image_bytes(raw_bytes, expected_format, cfg)

    return ValidatedFileInfo(
        sanitized_filename=sanitized_name,
        original_extension=ext,
        detected_format=expected_format,
        mime_type=detected_mime,
        size_bytes=len(raw_bytes),
        sha256_fingerprint=compute_sha256(raw_bytes),
        page_count=page_count,
        image_width=width,
        image_height=height,
        security_warnings=warnings,
    )


@contextmanager
def temporary_document_workspace(*, prefix: str = "mini_doc_") -> Iterator[Path]:
    """Isolated per-document temp workspace guaranteed deleted on return/error/cancel."""
    temp_dir = Path(tempfile.mkdtemp(prefix=prefix))
    try:
        yield temp_dir
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


class DocumentEncryptionService:
    """AES-256-GCM envelope helper using standard cryptography.AESGCM (never hardcoded)."""

    def __init__(self, key_bytes: bytes | None = None) -> None:
        if key_bytes is not None and len(key_bytes) != 32:
            raise ValueError("AES-256-GCM encryption key must be exactly 32 bytes.")
        self._key = key_bytes

    @classmethod
    def from_base64_or_generate_ephemeral(cls, b64_key: str | None) -> DocumentEncryptionService:
        if b64_key and b64_key.strip():
            decoded = base64.b64decode(b64_key.strip())
            return cls(decoded)
        return cls(AESGCM.generate_key(bit_length=256))

    @property
    def is_configured(self) -> bool:
        return self._key is not None

    def encrypt_bytes(self, plaintext: bytes, *, associated_data: bytes = b"mini-doc") -> bytes:
        if self._key is None:
            raise RuntimeError("Encryption key not configured.")
        nonce = os.urandom(12)
        aes = AESGCM(self._key)
        ciphertext = aes.encrypt(nonce, plaintext, associated_data)
        return nonce + ciphertext

    def decrypt_bytes(self, payload: bytes, *, associated_data: bytes = b"mini-doc") -> bytes:
        if self._key is None:
            raise RuntimeError("Encryption key not configured.")
        if len(payload) < 28:
            raise ValueError("Encrypted payload too short.")
        nonce, ciphertext = payload[:12], payload[12:]
        aes = AESGCM(self._key)
        return aes.decrypt(nonce, ciphertext, associated_data)


class DocumentStoragePort(Protocol):
    """Abstraction ready for future encrypted Supabase Storage, S3, or Azure Blob backends."""

    provider_name: str
    is_configured: bool

    def describe_readiness(self) -> dict[str, object]: ...


class TemporaryLocalStorageAdapter:
    """Ephemeral processing-only adapter storing zero permanent candidate files."""

    provider_name = "temporary_local"
    is_configured = True

    def describe_readiness(self) -> dict[str, object]:
        return {
            "provider": self.provider_name,
            "persistent": False,
            "configured": True,
            "detail": "Uses isolated temporary processing directories deleted after completion.",
        }


class DeferredCloudStorageStub:
    """Disabled readiness stub for future Supabase Storage, AWS S3, or Azure Blob backends."""

    def __init__(self, provider_name: str) -> None:
        self.provider_name = provider_name
        self.is_configured = False

    def describe_readiness(self) -> dict[str, object]:
        return {
            "provider": self.provider_name,
            "persistent": True,
            "configured": False,
            "detail": f"{self.provider_name} integration deferred pending cloud credentials.",
        }
