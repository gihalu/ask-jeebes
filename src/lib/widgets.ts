import type { WidgetId } from "@/lib/chat-types";

/** Display names for each widget, used by the tab bar and message chips. */
export const WIDGET_LABELS: Record<WidgetId, string> = {
  timeline: "Experience",
  highlights: "Highlights",
  "skills-matrix": "Skills",
  architecture: "How it's built",
  "api-sandbox": "API",
};
