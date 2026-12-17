import assert from "node:assert/strict";
import test from "node:test";

import {
  canReleaseResumeRecord,
  createEditedPendingVersion,
  createRegeneratedPendingVersion,
  evaluateReleaseEligibility,
  filterReleasedResumesForSearch,
  getApplicationSafeResumePreview,
  getAssistantSafeResumeContext,
} from "../frontend/src/lib/studio/release-eligibility.ts";

function makeProviderResult(overrides = {}) {
  return {
    providerId: "p1",
    providerLabel: "Provider 1",
    configured: true,
    availability: "Available",
    submissionStatus: "Completed",
    status: "Passed",
    score: 85,
    minRequiredScore: 80,
    lastChecked: "2026-12-16 01:00",
    attemptCount: 1,
    resumeVersion: "v1",
    targetJobId: "job-1",
    failureReason: null,
    retryStatus: null,
    ...overrides,
  };
}

function makeEligibleInput(overrides = {}) {
  return {
    resumeVersion: "v1",
    targetJobId: "job-1",
    candidateAccepted: true,
    candidateConsentGiven: true,
    requiredFactsComplete: true,
    factualVerificationPassed: true,
    formattingVerificationPassed: true,
    unresolvedPlaceholders: [],
    hasReleaseBlockingRoasterIssue: false,
    requiredProviderIds: ["p1", "p2", "p3"],
    atsResults: [
      makeProviderResult({ providerId: "p1", providerLabel: "Provider 1", score: 85 }),
      makeProviderResult({ providerId: "p2", providerLabel: "Provider 2", score: 88 }),
      makeProviderResult({ providerId: "p3", providerLabel: "Provider 3", score: 92 }),
    ],
    textToScanForPlaceholders: ["Built scalable FastAPI services."],
    ...overrides,
  };
}

function makeReleasedResumeRecord(overrides = {}) {
  const releasedContent = {
    candidateName: "Test Candidate",
    contactLine: "test@example.com",
    summary: "Software engineer specializing in FastAPI.",
    pageFormat: "A4",
    sections: [{ id: "s1", title: "Skills", items: ["TypeScript, Python"] }],
  };
  return {
    id: "res-1",
    title: "Test_Resume",
    targetJobId: "job-1",
    targetCompany: "Example Corp",
    targetRole: "Backend Engineer",
    resumeType: "experienced",
    layoutFocus: "experience",
    createdAt: "2026-12-15",
    updatedAt: "2026-12-15",
    currentVersion: "v1",
    validationStatus: "Ready to download",
    candidateAccepted: true,
    candidateConsentGiven: true,
    requiredFactsComplete: true,
    factualVerificationPassed: true,
    formattingVerificationPassed: true,
    unresolvedPlaceholders: [],
    hasReleaseBlockingRoasterIssue: false,
    requiredProviderIds: ["p1", "p2", "p3"],
    atsResults: makeEligibleInput().atsResults,
    roasterFindings: [],
    missingInfoRequests: [],
    generationSteps: [],
    versions: [
      {
        versionNumber: "v1",
        createdAt: "2026-12-15",
        targetJobId: "job-1",
        targetRole: "Backend Engineer",
        targetCompany: "Example Corp",
        modificationReason: "Initial validated release",
        validationStatus: "Ready to download",
        previousVersionRef: null,
        candidateApprovalStatus: "Approved",
        externalValidationSummary: "85%, 88%, 92%",
        releasedContent,
      },
    ],
    releasedContent,
    ...overrides,
  };
}

test("01. All required providers pass", () => {
  const decision = evaluateReleaseEligibility(makeEligibleInput());
  assert.equal(decision.eligible, true);
  assert.equal(decision.reasons.length, 0);
});

test("02. Exactly 80% passes", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 80 }),
        makeProviderResult({ providerId: "p2", score: 80 }),
        makeProviderResult({ providerId: "p3", score: 80 }),
      ],
    })
  );
  assert.equal(decision.eligible, true);
});

test("03. One provider returns below 80% (even if average > 80%)", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 98 }),
        makeProviderResult({ providerId: "p2", score: 79, status: "Below threshold" }),
        makeProviderResult({ providerId: "p3", score: 95 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.belowThresholdProviders, ["p2"]);
});

test("04. One provider is unavailable", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 90 }),
        makeProviderResult({
          providerId: "p2",
          availability: "Temporarily Unavailable",
          status: "Provider unavailable",
          score: null,
        }),
        makeProviderResult({ providerId: "p3", score: 91 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.unavailableProviders, ["p2"]);
});

test("05. One provider has no result", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 90 }),
        makeProviderResult({ providerId: "p3", score: 91 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.missingProviders, ["p2"]);
});

test("06. No providers configured", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      requiredProviderIds: [],
      atsResults: [],
    })
  );
  assert.equal(decision.eligible, false);
});

test("07. Only some required providers configured", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 90 }),
        makeProviderResult({
          providerId: "p2",
          configured: false,
          status: "Awaiting configuration",
          score: null,
        }),
        makeProviderResult({ providerId: "p3", score: 91 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.missingProviders, ["p2"]);
});

test("08. Duplicate provider results are rejected", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 90 }),
        makeProviderResult({ providerId: "p1", score: 91 }),
        makeProviderResult({ providerId: "p2", score: 88 }),
        makeProviderResult({ providerId: "p3", score: 89 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.ok(decision.reasons.some((r) => r.toLowerCase().includes("duplicate")));
});

test("09. Resume version mismatch", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      resumeVersion: "v2",
      atsResults: [
        makeProviderResult({ providerId: "p1", resumeVersion: "v1", score: 90 }),
        makeProviderResult({ providerId: "p2", resumeVersion: "v2", score: 88 }),
        makeProviderResult({ providerId: "p3", resumeVersion: "v2", score: 89 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.ok(decision.reasons.some((r) => r.includes("Version mismatch")));
});

test("10. Target job mismatch", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", targetJobId: "job-other", score: 90 }),
        makeProviderResult({ providerId: "p2", score: 88 }),
        makeProviderResult({ providerId: "p3", score: 89 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.ok(decision.reasons.some((r) => r.includes("Target job mismatch")));
});

test("11. Missing candidate consent", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({ candidateConsentGiven: false })
  );
  assert.equal(decision.eligible, false);
});

test("12. Missing candidate facts", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({ requiredFactsComplete: false })
  );
  assert.equal(decision.eligible, false);
});

test("13. Unresolved placeholders", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      unresolvedPlaceholders: ["[PROJECT_OUTCOME_REQUIRED]"],
      textToScanForPlaceholders: ["Shipped API [METRIC_CONFIRMATION_REQUIRED]"],
    })
  );
  assert.equal(decision.eligible, false);
});

test("14. Failed factual verification", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({ factualVerificationPassed: false })
  );
  assert.equal(decision.eligible, false);
});

test("15. Failed formatting verification", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({ formattingVerificationPassed: false })
  );
  assert.equal(decision.eligible, false);
});

test("16. Edited resume requires revalidation", () => {
  const released = makeReleasedResumeRecord();
  assert.equal(canReleaseResumeRecord(released), true);

  const edited = createEditedPendingVersion(released, released.releasedContent, "Edited summary");
  assert.equal(edited.currentVersion, "v2");
  assert.equal(canReleaseResumeRecord(edited), false);
  assert.equal(edited.atsResults.every((r) => r.status === "Revalidation required"), true);
});

test("17. Regenerated resume requires revalidation", () => {
  const released = makeReleasedResumeRecord();
  const regenerated = createRegeneratedPendingVersion(released, "Regenerate for cloud alignment");
  assert.equal(regenerated.currentVersion, "v2");
  assert.equal(canReleaseResumeRecord(regenerated), false);
  assert.equal(regenerated.releasedContent, null);
});

test("18. Previous validated version remains available", () => {
  const released = makeReleasedResumeRecord();
  const edited = createEditedPendingVersion(released, released.releasedContent, "Edited summary");
  const prevV1 = edited.versions.find((v) => v.versionNumber === "v1");
  assert.ok(prevV1);
  assert.ok(prevV1.releasedContent !== null);
  assert.equal(prevV1.validationStatus, "Ready to download");
});

test("19. Locked resume excluded from search", () => {
  const released = makeReleasedResumeRecord({ id: "res-ok", title: "Released_Doc" });
  const locked = makeReleasedResumeRecord({
    id: "res-locked",
    title: "Locked_Draft_Doc",
    candidateConsentGiven: false,
    releasedContent: null,
  });
  const results = filterReleasedResumesForSearch([released, locked], "Doc");
  assert.deepEqual(
    results.map((r) => r.id),
    ["res-ok"]
  );
});

test("20. Locked resume excluded from application previews", () => {
  const locked = makeReleasedResumeRecord({
    candidateConsentGiven: false,
    releasedContent: null,
  });
  const preview = getApplicationSafeResumePreview(locked);
  assert.equal(preview.canViewContent, false);
  assert.equal(preview.releasedContent, null);
});

test("21. Locked resume excluded from assistant content", () => {
  const locked = makeReleasedResumeRecord({
    requiredFactsComplete: false,
    releasedContent: null,
  });
  const ctx = getAssistantSafeResumeContext(locked);
  assert.equal(ctx.isLocked, true);
  assert.equal(ctx.accessibleContent, null);
});

test("22. Invalid or out-of-range scores are rejected", () => {
  for (const badScore of [-5, 105, Number.NaN, Number.POSITIVE_INFINITY, null]) {
    const decision = evaluateReleaseEligibility(
      makeEligibleInput({
        atsResults: [
          makeProviderResult({ providerId: "p1", score: badScore }),
          makeProviderResult({ providerId: "p2", score: 85 }),
          makeProviderResult({ providerId: "p3", score: 88 }),
        ],
      })
    );
    assert.equal(decision.eligible, false, `Expected score ${String(badScore)} to be rejected`);
  }
});

test("23. Four required providers all pass", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      requiredProviderIds: ["p1", "p2", "p3", "p4"],
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 84 }),
        makeProviderResult({ providerId: "p2", score: 88 }),
        makeProviderResult({ providerId: "p3", score: 90 }),
        makeProviderResult({ providerId: "p4", score: 82 }),
      ],
    })
  );
  assert.equal(decision.eligible, true);
});

test("24. Fractional 79.99% score is strictly rejected", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 95 }),
        makeProviderResult({ providerId: "p2", score: 79.99 }),
        makeProviderResult({ providerId: "p3", score: 92 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.belowThresholdProviders, ["p2"]);
});

test("25. Rate limited external provider blocks release", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 88 }),
        makeProviderResult({ providerId: "p2", status: "Rate limited", score: null }),
        makeProviderResult({ providerId: "p3", score: 90 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.unavailableProviders, ["p2"]);
});

test("26. Missing candidate opportunity approval blocks release", () => {
  const decision = evaluateReleaseEligibility(makeEligibleInput({ candidateAccepted: false }));
  assert.equal(decision.eligible, false);
});

test("27. Internal Roaster score passing without external provider results blocks release", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      hasReleaseBlockingRoasterIssue: false,
      atsResults: [],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.missingProviders, ["p1", "p2", "p3"]);
});

test("28. Validation currently processing blocks release", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", score: 90 }),
        makeProviderResult({ providerId: "p2", status: "Processing", score: null }),
        makeProviderResult({ providerId: "p3", score: 92 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.deepEqual(decision.unavailableProviders, ["p2"]);
});

test("29. Candidate mismatch blocks release", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      candidateId: "cand-1",
      atsResults: [
        makeProviderResult({ providerId: "p1", candidateId: "cand-1", score: 90 }),
        makeProviderResult({ providerId: "p2", candidateId: "cand-other", score: 91 }),
        makeProviderResult({ providerId: "p3", candidateId: "cand-1", score: 92 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.ok(decision.reasons.some((r) => r.includes("Candidate mismatch")));
});

test("30. Outdated validation results block release", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      atsResults: [
        makeProviderResult({ providerId: "p1", isOutdated: true, score: 90 }),
        makeProviderResult({ providerId: "p2", score: 88 }),
        makeProviderResult({ providerId: "p3", score: 92 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.ok(decision.reasons.some((r) => r.includes("Outdated validation results")));
});

test("31. Resume content changed after validation blocks release and strips leaked draft text", () => {
  const decision = evaluateReleaseEligibility(
    makeEligibleInput({
      expectedContentHash: "sha256-current",
      atsResults: [
        makeProviderResult({ providerId: "p1", validatedContentHash: "sha256-current", score: 90 }),
        makeProviderResult({ providerId: "p2", validatedContentHash: "sha256-old", score: 89 }),
        makeProviderResult({ providerId: "p3", validatedContentHash: "sha256-current", score: 92 }),
      ],
    })
  );
  assert.equal(decision.eligible, false);
  assert.ok(decision.reasons.some((r) => r.includes("Resume content changed")));

  const poisonedIneligibleRecord = makeReleasedResumeRecord({
    candidateConsentGiven: false,
  });
  assert.equal(canReleaseResumeRecord(poisonedIneligibleRecord), false);
  assert.equal(filterReleasedResumesForSearch([poisonedIneligibleRecord], "Test").length, 0);
  assert.equal(getApplicationSafeResumePreview(poisonedIneligibleRecord).releasedContent, null);
  assert.equal(getAssistantSafeResumeContext(poisonedIneligibleRecord).accessibleContent, null);
});
