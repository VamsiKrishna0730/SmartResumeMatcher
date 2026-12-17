import type {
  AtsProviderResult,
  ReleasedResumeContent,
  StudioResumeRecord,
  StudioResumeVersion,
} from "./types.ts";

export const MIN_EXTERNAL_ATS_SCORE = 80;

export interface ReleaseEligibilityInput {
  resumeVersion: string;
  targetJobId: string;
  candidateId?: string;
  expectedContentHash?: string;
  candidateAccepted: boolean;
  candidateConsentGiven: boolean;
  requiredFactsComplete: boolean;
  factualVerificationPassed: boolean;
  formattingVerificationPassed: boolean;
  unresolvedPlaceholders: string[];
  hasReleaseBlockingRoasterIssue: boolean;
  requiredProviderIds: string[];
  atsResults: AtsProviderResult[];
  textToScanForPlaceholders?: string[];
}

export interface ReleaseEligibilityDecision {
  eligible: boolean;
  reasons: string[];
  missingProviders: string[];
  belowThresholdProviders: string[];
  unavailableProviders: string[];
}

const PLACEHOLDER_PATTERN = /\[[A-Z0-9_]+_(?:REQUIRED|MISSING|PENDING)\]/;

export function isValidExternalScore(score: number | null | undefined): score is number {
  return typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 100;
}

export function detectUnresolvedPlaceholders(values: string[]): string[] {
  const hits: string[] = [];
  for (const val of values) {
    const match = val.match(PLACEHOLDER_PATTERN);
    if (match) {
      hits.push(match[0]);
    }
  }
  return hits;
}

export function evaluateReleaseEligibility(
  input: ReleaseEligibilityInput
): ReleaseEligibilityDecision {
  const reasons: string[] = [];
  const missingProviders: string[] = [];
  const belowThresholdProviders: string[] = [];
  const unavailableProviders: string[] = [];

  if (!input.candidateAccepted) {
    reasons.push("Missing candidate opportunity approval.");
  }
  if (!input.candidateConsentGiven) {
    reasons.push("Missing explicit candidate consent for external ATS submission.");
  }
  if (!input.requiredFactsComplete) {
    reasons.push("Required candidate career information is incomplete.");
  }
  if (!input.factualVerificationPassed) {
    reasons.push("Factual verification against Career Memory has not passed.");
  }
  if (!input.formattingVerificationPassed) {
    reasons.push("One-page formatting verification has not passed.");
  }
  if (input.hasReleaseBlockingRoasterIssue) {
    reasons.push("Unresolved critical Resume Roaster issue blocks release.");
  }

  const detectedTextPlaceholders = detectUnresolvedPlaceholders(
    input.textToScanForPlaceholders ?? []
  );
  if (input.unresolvedPlaceholders.length > 0 || detectedTextPlaceholders.length > 0) {
    reasons.push("Unresolved placeholders present in draft metadata or content.");
  }

  if (input.requiredProviderIds.length === 0) {
    reasons.push("No external ATS providers are configured.");
    return {
      eligible: false,
      reasons,
      missingProviders,
      belowThresholdProviders,
      unavailableProviders,
    };
  }

  // Detect duplicate results per providerId
  const resultsByProvider = new Map<string, AtsProviderResult[]>();
  for (const res of input.atsResults) {
    const list = resultsByProvider.get(res.providerId) ?? [];
    list.push(res);
    resultsByProvider.set(res.providerId, list);
  }

  for (const providerId of input.requiredProviderIds) {
    const matches = resultsByProvider.get(providerId) ?? [];
    if (matches.length === 0) {
      missingProviders.push(providerId);
      reasons.push(`Missing result for required provider ${providerId}.`);
      continue;
    }
    if (matches.length > 1) {
      reasons.push(`Duplicate external ATS results detected for provider ${providerId}.`);
      continue;
    }

    const res = matches[0];
    if (!res) continue;

    if (!res.configured || res.status === "Awaiting configuration") {
      missingProviders.push(providerId);
      reasons.push(`Provider ${res.providerLabel} is awaiting configuration.`);
      continue;
    }

    if (res.resumeVersion !== input.resumeVersion) {
      reasons.push(
        `Version mismatch on ${res.providerLabel} (${res.resumeVersion} != ${input.resumeVersion}).`
      );
      continue;
    }

    if (res.targetJobId !== input.targetJobId) {
      reasons.push(
        `Target job mismatch on ${res.providerLabel} (${res.targetJobId} != ${input.targetJobId}).`
      );
      continue;
    }

    if (
      (input.candidateId !== undefined || res.candidateId !== undefined) &&
      res.candidateId !== input.candidateId
    ) {
      reasons.push(
        `Candidate mismatch on ${res.providerLabel} (${res.candidateId ?? "missing"} != ${input.candidateId ?? "missing"}).`
      );
      continue;
    }

    if (res.isOutdated) {
      reasons.push(`Outdated validation results on ${res.providerLabel}.`);
      continue;
    }

    if (
      (input.expectedContentHash !== undefined || res.validatedContentHash !== undefined) &&
      res.validatedContentHash !== input.expectedContentHash
    ) {
      reasons.push(`Resume content changed after validation on ${res.providerLabel}.`);
      continue;
    }

    if (
      res.availability === "Temporarily Unavailable" ||
      res.status === "Provider unavailable" ||
      res.status === "Rate limited" ||
      res.status === "Validation failed" ||
      res.status === "Revalidation required" ||
      res.status === "Pending submission" ||
      res.status === "Submitted" ||
      res.status === "Processing" ||
      res.status === "Awaiting candidate consent"
    ) {
      unavailableProviders.push(providerId);
      reasons.push(`Provider ${res.providerLabel} did not complete validation (${res.status}).`);
      continue;
    }

    if (!isValidExternalScore(res.score)) {
      reasons.push(`Invalid or missing score on ${res.providerLabel}.`);
      continue;
    }

    if (res.score < MIN_EXTERNAL_ATS_SCORE || res.status !== "Passed") {
      belowThresholdProviders.push(providerId);
      reasons.push(
        `Provider ${res.providerLabel} scored ${res.score}% (below required ${MIN_EXTERNAL_ATS_SCORE}%).`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    missingProviders,
    belowThresholdProviders,
    unavailableProviders,
  };
}

export function evaluateResumeRecordEligibility(
  resume: StudioResumeRecord
): ReleaseEligibilityDecision {
  return evaluateReleaseEligibility({
    resumeVersion: resume.currentVersion,
    targetJobId: resume.targetJobId,
    candidateAccepted: resume.candidateAccepted,
    candidateConsentGiven: resume.candidateConsentGiven,
    requiredFactsComplete: resume.requiredFactsComplete,
    factualVerificationPassed: resume.factualVerificationPassed,
    formattingVerificationPassed: resume.formattingVerificationPassed,
    unresolvedPlaceholders: resume.unresolvedPlaceholders,
    hasReleaseBlockingRoasterIssue: resume.hasReleaseBlockingRoasterIssue,
    requiredProviderIds: resume.requiredProviderIds,
    atsResults: resume.atsResults,
    textToScanForPlaceholders: resume.releasedContent
      ? [resume.releasedContent.summary, ...resume.releasedContent.sections.flatMap((s) => s.items)]
      : [],
  });
}

export function canReleaseResumeRecord(resume: StudioResumeRecord): boolean {
  if (!resume.releasedContent) return false;
  return evaluateResumeRecordEligibility(resume).eligible;
}

export function canOpenValidatedEditor(resume: StudioResumeRecord): boolean {
  if (canReleaseResumeRecord(resume)) return true;
  // Previous validated version can still be viewed read-only if one exists,
  // while editor requires an already-released version.
  return resume.versions.some((v) => v.releasedContent !== null);
}

/** Locked resumes are excluded from workspace search results. */
export function filterReleasedResumesForSearch(
  resumes: StudioResumeRecord[],
  query: string
): StudioResumeRecord[] {
  const q = query.trim().toLowerCase();
  return resumes
    .filter((r) => canReleaseResumeRecord(r))
    .filter(
      (r) =>
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.targetCompany.toLowerCase().includes(q) ||
        r.targetRole.toLowerCase().includes(q)
    );
}

/** Application preview helper never exposes locked draft content. */
export function getApplicationSafeResumePreview(resume: StudioResumeRecord): {
  canViewContent: boolean;
  version: string;
  validationStatus: string;
  releasedContent: ReleasedResumeContent | null;
} {
  const released = canReleaseResumeRecord(resume);
  return {
    canViewContent: released,
    version: resume.currentVersion,
    validationStatus: resume.validationStatus,
    releasedContent: released ? resume.releasedContent : null,
  };
}

/** AI Assistant context helper strips all draft text unless resume passed external ATS gate. */
export function getAssistantSafeResumeContext(resume: StudioResumeRecord): {
  id: string;
  title: string;
  version: string;
  isLocked: boolean;
  accessibleContent: ReleasedResumeContent | null;
  safeSummaryNotice: string;
} {
  const released = canReleaseResumeRecord(resume);
  return {
    id: resume.id,
    title: resume.title,
    version: resume.currentVersion,
    isLocked: !released,
    accessibleContent: released ? resume.releasedContent : null,
    safeSummaryNotice: released
      ? `Validated ${resume.currentVersion} cleared >= ${MIN_EXTERNAL_ATS_SCORE}% on all required external ATS providers.`
      : "Locked draft content is excluded from assistant prompts until external ATS validation passes (>= 80%).",
  };
}

function incrementVersion(ver: string): string {
  const match = ver.match(/^v(\d+)$/i);
  if (!match || !match[1]) return `${ver}.1`;
  return `v${Number(match[1]) + 1}`;
}

/**
 * Editing an already-released resume creates a new pending version requiring full
 * revalidation while preserving the previous validated version independently.
 */
export function createEditedPendingVersion(
  resume: StudioResumeRecord,
  updatedContent: ReleasedResumeContent,
  modificationReason: string
): StudioResumeRecord {
  void updatedContent;
  const nextVer = incrementVersion(resume.currentVersion);
  const newVersionEntry: StudioResumeVersion = {
    versionNumber: nextVer,
    createdAt: "Just now",
    targetJobId: resume.targetJobId,
    targetRole: resume.targetRole,
    targetCompany: resume.targetCompany,
    modificationReason: modificationReason || "Candidate manual edit",
    validationStatus: "Awaiting external validation",
    previousVersionRef: resume.currentVersion,
    candidateApprovalStatus: "Approved",
    externalValidationSummary: null,
    // Manual edits remain visible to the candidate in the editor only via explicit draft state;
    // the released record stays strictly locked until revalidation completes.
    releasedContent: null,
  };

  return {
    ...resume,
    currentVersion: nextVer,
    updatedAt: "Just now",
    validationStatus: "Awaiting external validation",
    candidateConsentGiven: false,
    atsResults: resume.atsResults.map((res) => ({
      ...res,
      status: "Revalidation required",
      score: null,
      resumeVersion: nextVer,
      lastChecked: "Revalidation required",
      failureReason: "Edited content invalidated previous-version external ATS scores.",
      retryStatus: "Awaiting candidate consent & resubmission",
    })),
    versions: [newVersionEntry, ...resume.versions],
    releasedContent: null,
  };
}

export function createRegeneratedPendingVersion(
  resume: StudioResumeRecord,
  modificationReason: string
): StudioResumeRecord {
  const nextVer = incrementVersion(resume.currentVersion);
  const newVersionEntry: StudioResumeVersion = {
    versionNumber: nextVer,
    createdAt: "Just now",
    targetJobId: resume.targetJobId,
    targetRole: resume.targetRole,
    targetCompany: resume.targetCompany,
    modificationReason: modificationReason || "AI regeneration requested",
    validationStatus: "Generating",
    previousVersionRef: resume.currentVersion,
    candidateApprovalStatus: "Approved",
    externalValidationSummary: null,
    releasedContent: null,
  };

  return {
    ...resume,
    currentVersion: nextVer,
    updatedAt: "Just now",
    validationStatus: "Generating",
    candidateConsentGiven: false,
    atsResults: resume.atsResults.map((res) => ({
      ...res,
      status: "Revalidation required",
      score: null,
      resumeVersion: nextVer,
      lastChecked: "Revalidation required",
      failureReason: "Regenerated version requires fresh external ATS validation.",
      retryStatus: "Queued after generation completes",
    })),
    versions: [newVersionEntry, ...resume.versions],
    releasedContent: null,
  };
}
