import type { WidgetId } from "@/lib/chat-types";
import { normalizeQuestion } from "@/lib/questions";
import { SUGGESTED_QUESTIONS, type SuggestedQuestion } from "./profile";

export interface PreparedAnswer {
  text: string;
  activeWidget: WidgetId | null;
}

/**
 * Written-ahead answers to the suggested questions, used only when no model
 * can answer (an outage, a used-up free tier or a missing key). They are
 * drawn from public-resume.md and profile.ts, so keep them in step with both.
 * A test keeps them under the same 150-word limit the model has.
 */
export const PREPARED_ANSWERS = {
  "Walk me through Aaron's career": {
    activeWidget: "timeline",
    text: "Certainly. Aaron began at Verizon Wireless in 2005, building reporting, tracking and dashboard tools with SQL, VBA and SharePoint while moving from coordinator to systems consultant. From 2014 Aaron worked as a SharePoint developer, then spent 2016 to 2020 at BMW Manufacturing building Vue.js portals on Nest.js and GraphQL. At BMW Financial Services, Aaron co-architected a micro-frontend migration and an Angular component library. Since 2021 Aaron has been a Frontend Technical Lead at Enlighten, an HII company, leading frontend architecture for one project team and mentoring developers on that team and across other projects. The Experience panel has each role in order.",
  },
  "What's Aaron's tech stack?": {
    activeWidget: "skills-matrix",
    text: "Day to day, Aaron works in Vue 3 with Pinia, strict TypeScript, Tailwind CSS and Vite, tests with Cypress and Vitest, and ships through GitLab CI/CD. Aaron has also shipped Angular and React to production, built single-spa micro-frontends and Storybook component libraries, and knows enough Node.js, Nest.js, GraphQL and PostgreSQL to own the API contract. More recently that toolkit includes AI coding agents such as Claude Code, Gemini CLI and OpenCode. The Skills panel lays it all out.",
  },
  "What has Aaron done as a tech lead?": {
    activeWidget: "highlights",
    text: "A good deal. At Enlighten, Aaron leads frontend architecture for one project team building four sub-applications, and mentors developers at every level on that team and across other projects. Aaron moved the core platform from Vue 2 to the Vue 3 Composition API with no downtime or missed releases, converted legacy JavaScript to strict TypeScript with type checks in CI, and cut the test pipeline from over 60 minutes to under 12 with lazy mocking and sharding. Aaron also led the company's frontend guild, whose showcases made up over two-thirds of the organization's technical events in 2025. The Highlights panel tells a few of these stories in full.",
  },
  "What's Aaron like to work with?": {
    activeWidget: "highlights",
    text: "By Aaron's own account, he enjoys the creativity of building things, the challenge of solving problems well, and helping others, whether mentoring developers or delivering for customers. In code reviews he asks leading questions, so developers see other approaches and why they matter. In decisions he keeps the team on the main objective, makes sure everyone is heard, and the team corrects course when needed. Colleagues call him hard working, thoughtful and collaborative, someone who takes ownership, tries new things, speaks up and listens. Next, he wants to focus on architecting solutions and empowering fellow developers. He loves what he does, and his family comes first.",
  },
  "How does Aaron work with AI?": {
    activeWidget: "skills-matrix",
    text: "Hands-on, and in some depth. Aaron works with Claude Code, Gemini CLI and OpenCode across several models, and writes what makes agents useful in a real codebase: agent skills, custom agents, custom commands and guided workflows that carry a project's conventions and repeatable steps. At work, Aaron restructured the team's AI developer playbooks into local guides that agents must consult before changing code, which sharply cut linting and formatting violations, and has given tech talks on using agentic AI tools securely. This site is another example: a chat that answers through gpt-oss-120b on Cerebras, with Gemini as the backup, in structured JSON.",
  },
  "How is this site built?": {
    activeWidget: "architecture",
    text: "I am glad you asked. This site is a Next.js App Router app with React 19, strict TypeScript and Tailwind CSS, hosted on Vercel. Your question goes to a server route that checks it, then to gpt-oss-120b on Cerebras, which answers from Aaron's public resume in structured JSON and may name one panel to show. The panels render fixed, typed data, so the model can't invent a job. When Cerebras is busy, Google's Gemini answers instead, and when neither can, prepared answers like this one step in. Turn on View code at the top to read the TypeScript behind any part of the page.",
  },
} as const satisfies Record<SuggestedQuestion, PreparedAnswer>;

/** Shown when no model is available and no prepared answer fits. */
export const UNAVAILABLE_REPLY =
  "My apologies, but my connection to the archive is down at the moment, so I can't take new questions. I do have answers ready for the suggested questions, and the panels beside me hold Aaron's experience, highlights, skills and how this site is built. The Overview panel also has Aaron's email and LinkedIn.";

const BY_NORMALIZED = new Map<string, PreparedAnswer>(
  SUGGESTED_QUESTIONS.map((question) => [
    normalizeQuestion(question),
    PREPARED_ANSWERS[question],
  ]),
);

/** The prepared answer for a question, if it is one of the suggested ones. */
export function findPreparedAnswer(
  question: string,
): PreparedAnswer | undefined {
  return BY_NORMALIZED.get(normalizeQuestion(question));
}
