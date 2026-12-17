export type ExperienceTrack = "fresher" | "experienced";
export type WorkArrangementOption = "Remote" | "Hybrid" | "Onsite";

export interface EducationEntry {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  graduationYear: string;
}

export interface ExperienceEntry {
  id: string;
  roleTitle: string;
  company: string;
  duration: string;
  highlights: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  summary: string;
  link: string;
}

export interface CertificationEntry {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface StagedDocument {
  id: string;
  fileName: string;
  sizeLabel: string;
  category: "Resume" | "Certificate" | "Education";
}

export interface OnboardingState {
  personal: {
    fullName: string;
    headline: string;
    location: string;
    phone: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
  };
  education: EducationEntry[];
  track: ExperienceTrack;
  experience: ExperienceEntry[];
  skills: string[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  preferences: {
    preferredRoles: string[];
    preferredLocations: string[];
    arrangements: WorkArrangementOption[];
    expectedCompensation: string;
  };
  stagedDocuments: StagedDocument[];
}

export const SUGGESTED_SKILLS = [
  "TypeScript",
  "React",
  "Next.js",
  "Python",
  "FastAPI",
  "PostgreSQL",
  "ChromaDB",
  "Tailwind CSS",
  "Docker",
  "Kubernetes",
  "Node.js",
  "GraphQL",
  "REST APIs",
  "Machine Learning",
  "System Design",
  "Git",
] as const;

export const ONBOARDING_STEPS = [
  { number: 1, title: "Personal information" },
  { number: 2, title: "Education" },
  { number: 3, title: "Professional experience" },
  { number: 4, title: "Technical skills" },
  { number: 5, title: "Projects & certifications" },
  { number: 6, title: "Job preferences" },
  { number: 7, title: "Document upload" },
  { number: 8, title: "Review information" },
] as const;

export function createInitialOnboardingState(): OnboardingState {
  return {
    personal: {
      fullName: "",
      headline: "",
      location: "",
      phone: "",
      linkedinUrl: "",
      githubUrl: "",
      portfolioUrl: "",
    },
    education: [
      {
        id: "edu-1",
        institution: "",
        degree: "",
        fieldOfStudy: "",
        graduationYear: "",
      },
    ],
    track: "experienced",
    experience: [
      {
        id: "exp-1",
        roleTitle: "",
        company: "",
        duration: "",
        highlights: "",
      },
    ],
    skills: [],
    projects: [
      {
        id: "proj-1",
        name: "",
        summary: "",
        link: "",
      },
    ],
    certifications: [],
    preferences: {
      preferredRoles: [],
      preferredLocations: [],
      arrangements: ["Remote", "Hybrid"],
      expectedCompensation: "",
    },
    stagedDocuments: [],
  };
}
