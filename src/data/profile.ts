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
}

export const CAREER_TIMELINE: TimelineEntry[] = [
  {
    role: "Cloud Engineer 4 / Frontend Technical Lead",
    company: "Enlighten, a Huntington Ingalls Industries company",
    period: "2021 – Present",
    summary:
      "Leads frontend architecture across four project teams and mentors the frontend developers. Vue 3, TypeScript, Tailwind, Cypress and GitLab CI.",
  },
  {
    role: "Senior Software Engineer",
    company: "BMW Financial Services",
    period: "2020 – 2021",
    summary:
      "Co-architected a micro-frontend migration with single-spa and an Angular component library documented in Storybook and tested with Cypress.",
  },
  {
    role: "Programmer / Business Analyst",
    company: "BMW Manufacturing",
    period: "2016 – 2020",
    summary:
      "Designed and built Vue.js portals on a Nest.js and GraphQL backend, including metadata-driven form engines configured from JSON.",
  },
  {
    role: "SharePoint Developer",
    company: "Dovetail Insurance, then MAU @ BMW",
    period: "2014 – 2016",
    summary:
      "Automated compliance workflows, PowerShell monitoring and SSRS dashboards; cut a 100K-item list query from 45 seconds to under 2.",
  },
  {
    role: "Systems Consultant, Operations Supervisor, Coordinator",
    company: "Verizon Wireless",
    period: "2005 – 2014",
    summary:
      "Built reporting, tracking and KPI dashboard tools for operations teams with SQL, VBA, SharePoint and jQuery.",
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
    note: "What I lead teams with today",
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
    label: "Shipped in production",
    note: "Other frameworks I've delivered with",
    skills: [
      "Angular",
      "React",
      "Svelte",
      "single-spa micro-frontends",
      "Storybook",
    ],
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
