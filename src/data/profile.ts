/**
 * Structured career data for the visual widgets.
 *
 * The widgets render this data directly instead of asking the model to
 * generate it, so a visitor never sees an invented job or skill. Keep it in
 * step with src/data/public-resume.md, which is what the chat answers from.
 */

export interface TimelineEntry {
  role: string;
  company: string;
  period: string;
  summary: string;
  /** Main tools for the role, shown as tags. */
  stack: string[];
}

export const CAREER_TIMELINE: TimelineEntry[] = [
  {
    role: "Cloud Engineer 4 / Frontend Technical Lead",
    company: "Enlighten, a Huntington Ingalls Industries company",
    period: "2021 – Present",
    summary:
      "Leads frontend architecture for one project team building four sub-applications, mentors developers on the team and across other projects, and keeps one build compliant across several isolated, high-security environments.",
    stack: ["Vue 3", "TypeScript", "Tailwind CSS", "Cypress", "GitLab CI"],
  },
  {
    role: "Senior Software Engineer",
    company: "BMW Financial Services",
    period: "2020 – 2021",
    summary:
      "Co-architected a micro-frontend migration with single-spa and an Angular component library documented in Storybook and tested with Cypress.",
    stack: ["Angular", "single-spa", "Storybook", "Cypress"],
  },
  {
    role: "Programmer / Business Analyst",
    company: "BMW Manufacturing",
    period: "2016 – 2020",
    summary:
      "Designed and built Vue.js portals, including metadata-driven form engines configured from JSON, and a Nest.js API gateway with GraphQL and an OAuth 2.0 sign-in integration.",
    stack: ["Vue.js", "Nest.js", "GraphQL", "OAuth 2.0"],
  },
  {
    role: "SharePoint Developer",
    company: "Dovetail Insurance, then MAU @ BMW",
    period: "2014 – 2016",
    summary:
      "Automated compliance workflows, PowerShell monitoring and SSRS dashboards; cut a 100K-item list query from 45 seconds to under 2.",
    stack: ["SharePoint", "PowerShell", "SSRS"],
  },
  {
    role: "Systems Consultant, Operations Supervisor, Coordinator",
    company: "Verizon Wireless",
    period: "2005 – 2014",
    summary:
      "Built reporting, tracking and KPI dashboard tools for operations teams with SQL, VBA, SharePoint and jQuery.",
    stack: ["SQL", "VBA", "SharePoint", "jQuery"],
  },
];

export interface SkillGroup {
  label: string;
  /** Short, honest context for the group, shown under the label. */
  note: string;
  skills: string[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    label: "Daily drivers",
    note: "Used every day on the current project",
    skills: [
      "TypeScript (strict)",
      "Vue 3 + Pinia",
      "Tailwind CSS",
      "Vite",
      "Cypress",
      "Vitest",
      "GitLab CI/CD",
    ],
  },
  {
    label: "AI-assisted engineering",
    note: "Building with coding agents, and building for them",
    skills: [
      "Claude Code",
      "Gemini CLI",
      "OpenCode",
      "Several LLMs",
      "Agent skills & custom commands",
      "Custom agents & guided workflows",
      "Cerebras & Gemini APIs (this site)",
    ],
  },
  {
    label: "Shipped in production",
    note: "Other frameworks delivered to production",
    skills: ["Angular", "React", "single-spa micro-frontends", "Storybook"],
  },
  {
    label: "Backend & data",
    note: "Enough to own the API contract",
    skills: [
      "Node.js",
      "Nest.js",
      "GraphQL",
      "REST / OpenAPI",
      "WebSockets",
      "OAuth 2.0",
      "PostgreSQL",
      "SQL Server",
    ],
  },
  {
    label: "Quality & platform",
    note: "Guardrails that scale a team",
    skills: [
      "WCAG / Section 508",
      "Design systems (Reka UI)",
      "Grype + CycloneDX SBOM gates",
      "CI test sharding",
    ],
  },
];

/** Public repository for this site, linked from the header and widgets. */
export const REPO_URL = "https://github.com/gihalu/ask-jeebes";

export const PROFILE = {
  name: "Aaron Wagner",
  headline: "Frontend Technical Lead",
  summary:
    "Leads frontend architecture for a project team and mentors developers on it and across other projects. Vue 3 and strict TypeScript day to day, Angular and React shipped in production, and hands-on with AI coding agents, from custom skills to guided agent workflows.",
  highlights: [
    { value: "15+", label: "years building web apps" },
    { value: "3", label: "frameworks shipped" },
    { value: "3", label: "AI coding agents, plus custom skills" },
  ],
};

/** Starter questions shown before the visitor has asked anything. */
export const SUGGESTED_QUESTIONS = [
  "Walk me through Aaron's career",
  "What's Aaron's tech stack?",
  "What has Aaron done as a tech lead?",
  "How does Aaron work with AI?",
  "How is this site built?",
] as const;

export type SuggestedQuestion = (typeof SUGGESTED_QUESTIONS)[number];
