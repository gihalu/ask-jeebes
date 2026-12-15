import { REPO_URL } from "@/data/profile";

/**
 * The files a visitor can read from the site's "View code" mode. Only the
 * files listed here are served, and only as written in the repo: the original
 * TypeScript, not the compiled bundle. Server code and data files stay off
 * this list on purpose.
 */
export const SOURCE_FILES = {
  chat: {
    label: "Chat page",
    path: "src/app/page.tsx",
    related: [
      "use-chat",
      "chat-header",
      "message-list",
      "chat-input",
      "details-panel",
    ],
  },
  "use-chat": {
    label: "useChat hook",
    path: "src/hooks/use-chat.ts",
    related: ["chat"],
  },
  "chat-header": {
    label: "Chat header",
    path: "src/components/chat/ChatHeader.tsx",
    related: ["chat", "view-source"],
  },
  "message-list": {
    label: "Message list",
    path: "src/components/chat/MessageList.tsx",
    related: ["chat", "use-chat", "loading"],
  },
  "chat-input": {
    label: "Question box",
    path: "src/components/chat/ChatInput.tsx",
    related: ["chat"],
  },
  "details-panel": {
    label: "Details tabs",
    path: "src/components/DetailsPanel.tsx",
    related: ["chat", "widget-card"],
  },
  overview: {
    label: "Overview panel",
    path: "src/components/widgets/OverviewWidget.tsx",
    related: ["widget-card"],
  },
  timeline: {
    label: "Experience panel",
    path: "src/components/widgets/TimelineWidget.tsx",
    related: ["widget-card"],
  },
  highlights: {
    label: "Highlights panel",
    path: "src/components/widgets/HighlightsWidget.tsx",
    related: ["widget-card"],
  },
  skills: {
    label: "Skills panel",
    path: "src/components/widgets/SkillsMatrixWidget.tsx",
    related: ["widget-card"],
  },
  architecture: {
    label: "How it's built panel",
    path: "src/components/widgets/ArchitectureWidget.tsx",
    related: ["widget-card"],
  },
  "api-sandbox": {
    label: "API panel",
    path: "src/components/widgets/ApiSandboxWidget.tsx",
    related: ["widget-card"],
  },
  "widget-card": {
    label: "Panel frame",
    path: "src/components/widgets/WidgetCard.tsx",
    related: [],
  },
  loading: {
    label: "Loading indicator",
    path: "src/components/TieredLoadingIndicator.tsx",
    related: [],
  },
  "source-viewer": {
    label: "Code viewer",
    path: "src/components/source/SourceViewer.tsx",
    related: ["highlighter", "view-source"],
  },
  "view-source": {
    label: "View code mode",
    path: "src/components/source/ViewSourceProvider.tsx",
    related: ["source-viewer"],
  },
  highlighter: {
    label: "Syntax highlighter",
    path: "src/lib/highlight.ts",
    related: ["source-viewer"],
  },
} as const satisfies Record<
  string,
  { label: string; path: string; related: readonly string[] }
>;

export type SourceId = keyof typeof SOURCE_FILES;

export const SOURCE_IDS = Object.keys(SOURCE_FILES) as SourceId[];

export function isSourceId(value: string): value is SourceId {
  return Object.hasOwn(SOURCE_FILES, value);
}

/** Where the browser fetches a file's source from (see app/source/[id]). */
export const sourceUrl = (id: SourceId) => `/source/${id}`;

export const githubUrl = (id: SourceId) =>
  `${REPO_URL}/blob/main/${SOURCE_FILES[id].path}`;

/** The file and the files it builds on, without repeats. */
export function filesFor(id: SourceId): SourceId[] {
  return [id, ...(SOURCE_FILES[id].related as readonly SourceId[])].filter(
    (file, i, all) => all.indexOf(file) === i,
  );
}
