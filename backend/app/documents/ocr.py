from __future__ import annotations

import asyncio
import importlib.util
import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Protocol

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

from app.documents.models import OCRPageResult, OCRRegionResult


class OCRAdapter(Protocol):
    """Interchangeable OCR backend contract."""

    name: str

    def is_available(self) -> bool: ...

    def configuration_status(self) -> dict[str, object]: ...

    async def recognize_image(self, image: Image.Image, *, page_number: int) -> OCRPageResult: ...


def preprocess_image_for_ocr(
    image: Image.Image,
    *,
    rotate_degrees: int = 0,
    apply_denoise: bool = False,
) -> tuple[Image.Image, list[str]]:
    """Apply orientation normalization, resolution scaling, grayscale, and contrast tuning."""
    steps: list[str] = ["exif_transpose"]
    working = ImageOps.exif_transpose(image)
    if rotate_degrees in (90, 180, 270):
        working = working.rotate(-rotate_degrees, expand=True)
        steps.append(f"rotate_{rotate_degrees}deg")

    if working.width < 1100:
        scale = min(2.5, 1200.0 / max(1, working.width))
        new_size = (int(working.width * scale), int(working.height * scale))
        working = working.resize(new_size, Image.Resampling.LANCZOS)
        steps.append("lanczos_upscale")

    gray = working.convert("L")
    steps.append("grayscale")

    if apply_denoise:
        gray = gray.filter(ImageFilter.MedianFilter(size=3))
        steps.append("median_denoise")

    contrasted = ImageOps.autocontrast(gray, cutoff=1)
    contrasted = ImageEnhance.Contrast(contrasted).enhance(1.3)
    steps.append("autocontrast_enhance")

    rgb_ready = contrasted.convert("RGB")
    return rgb_ready, steps


class RapidOCRAdapter:
    """Lazy, CPU-only RapidOCR ONNX adapter running inside a bounded thread executor."""

    name = "rapidocr_onnx"

    def __init__(self, *, max_workers: int = 2) -> None:
        self._executor = ThreadPoolExecutor(
            max_workers=max(1, max_workers),
            thread_name_prefix="mini_ocr",
        )
        self._engine: Any = None
        self._engine_lock = threading.Lock()

    def is_available(self) -> bool:
        has_rapidocr = importlib.util.find_spec("rapidocr") is not None
        has_ort = importlib.util.find_spec("onnxruntime") is not None
        return has_rapidocr and has_ort

    def configuration_status(self) -> dict[str, object]:
        available = self.is_available()
        model_files: list[str] = []
        if available:
            import rapidocr

            models_dir = os.path.join(os.path.dirname(rapidocr.__file__), "models")
            if os.path.isdir(models_dir):
                model_files = sorted(f for f in os.listdir(models_dir) if f.endswith(".onnx"))
        return {
            "adapter": self.name,
            "available": available,
            "cpu_only": True,
            "bundled_onnx_models": model_files,
            "detail": (
                "RapidOCR + ONNXRuntime ready (lazy init on first OCR call)."
                if available
                else "Install rapidocr and onnxruntime dependencies to enable local OCR."
            ),
        }

    def _ensure_engine_sync(self) -> Any:
        with self._engine_lock:
            if self._engine is None:
                from rapidocr import RapidOCR

                self._engine = RapidOCR()
            return self._engine

    def _parse_rapidocr_output(self, raw_out: Any) -> list[OCRRegionResult]:
        regions: list[OCRRegionResult] = []
        if raw_out is None:
            return regions

        txts = getattr(raw_out, "txts", None)
        scores = getattr(raw_out, "scores", None)
        boxes = getattr(raw_out, "boxes", None)
        if txts is not None:
            scores_list = list(scores) if scores is not None else [0.0] * len(txts)
            boxes_list = list(boxes) if boxes is not None else [[] for _ in txts]
            for idx, txt in enumerate(txts):
                cleaned = str(txt).strip()
                if not cleaned:
                    continue
                conf = float(scores_list[idx]) if idx < len(scores_list) else 0.0
                conf = max(0.0, min(1.0, conf))
                box_raw = boxes_list[idx] if idx < len(boxes_list) else []
                bbox: list[list[float]] = []
                if box_raw is not None:
                    try:
                        bbox = [[float(pt[0]), float(pt[1])] for pt in box_raw]
                    except (TypeError, IndexError):
                        bbox = []
                regions.append(OCRRegionResult(text=cleaned, confidence=round(conf, 4), bbox=bbox))
            return regions

        if isinstance(raw_out, tuple) and raw_out and isinstance(raw_out[0], list):
            for entry in raw_out[0]:
                if isinstance(entry, (list, tuple)) and len(entry) >= 3:
                    cleaned = str(entry[1]).strip()
                    conf = max(0.0, min(1.0, float(entry[2])))
                    if cleaned:
                        regions.append(OCRRegionResult(text=cleaned, confidence=round(conf, 4)))
        return regions

    def _recognize_sync(self, image: Image.Image, page_number: int) -> OCRPageResult:
        started = time.perf_counter()
        engine = self._ensure_engine_sync()

        best_regions: list[OCRRegionResult] = []
        best_rotation = 0
        best_steps: list[str] = []
        best_score = -1.0

        # Primary 0deg pass (with optional noise reduction / 90, 270, 180 fallback if weak)
        candidates: list[tuple[int, bool]] = [(0, False)]
        first_img, first_steps = preprocess_image_for_ocr(
            image, rotate_degrees=0, apply_denoise=False
        )
        first_out = engine(np.asarray(first_img))
        first_regions = self._parse_rapidocr_output(first_out)
        first_conf = (
            sum(r.confidence for r in first_regions) / len(first_regions) if first_regions else 0.0
        )
        first_chars = sum(len(r.text) for r in first_regions)

        best_regions = first_regions
        best_steps = first_steps
        best_score = first_conf * 100.0 + min(40.0, first_chars * 0.5)

        if not first_regions or first_conf < 0.72:
            candidates = [(0, True), (90, False), (270, False), (180, False)]
            for rot, denoise in candidates:
                prep_img, steps = preprocess_image_for_ocr(
                    image, rotate_degrees=rot, apply_denoise=denoise
                )
                out = engine(np.asarray(prep_img))
                regions = self._parse_rapidocr_output(out)
                if not regions:
                    continue
                mean_conf = sum(r.confidence for r in regions) / len(regions)
                chars = sum(len(r.text) for r in regions)
                rank_score = mean_conf * 100.0 + min(40.0, chars * 0.5)
                if rank_score > best_score:
                    best_score = rank_score
                    best_regions = regions
                    best_rotation = rot
                    best_steps = steps

        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        mean_conf = (
            round(sum(r.confidence for r in best_regions) / len(best_regions), 4)
            if best_regions
            else 0.0
        )
        combined_text = "\n".join(r.text for r in best_regions).strip()
        warnings: list[str] = []
        if not combined_text:
            warnings.append(f"No readable OCR text detected on page {page_number}.")

        return OCRPageResult(
            page_number=page_number,
            text=combined_text,
            regions=best_regions,
            mean_confidence=mean_conf,
            applied_rotation_degrees=best_rotation,
            preprocessing_steps=best_steps,
            elapsed_ms=elapsed_ms,
            warnings=warnings,
        )

    async def recognize_image(self, image: Image.Image, *, page_number: int) -> OCRPageResult:
        if not self.is_available():
            return OCRPageResult(
                page_number=page_number,
                text="",
                mean_confidence=0.0,
                warnings=["OCR dependencies (rapidocr / onnxruntime) are not installed."],
            )
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self._executor, self._recognize_sync, image, page_number)

    def shutdown(self) -> None:
        self._executor.shutdown(wait=False)
