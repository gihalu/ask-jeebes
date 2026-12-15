import { describe, expect, it } from "vitest";

import { isWidgetId } from "@/lib/chat-types";
import {
  findPreparedAnswer,
  PREPARED_ANSWERS,
  UNAVAILABLE_REPLY,
} from "./prepared-answers";
import { SUGGESTED_QUESTIONS } from "./profile";

const answers = Object.values(PREPARED_ANSWERS);

describe("prepared answers", () => {
  it("covers every suggested question", () => {
    for (const question of SUGGESTED_QUESTIONS) {
      expect(findPreparedAnswer(question)).toBe(PREPARED_ANSWERS[question]);
    }
  });

  it("matches small differences in case and punctuation", () => {
    expect(findPreparedAnswer("how is this site built")).toBe(
      PREPARED_ANSWERS["How is this site built?"],
    );
    expect(findPreparedAnswer("What’s Aaron’s tech stack?")).toBe(
      PREPARED_ANSWERS["What's Aaron's tech stack?"],
    );
  });

  it("doesn't match other questions", () => {
    expect(findPreparedAnswer("What is Aaron's salary?")).toBeUndefined();
  });

  it.each(answers.map((a) => [a.text.slice(0, 40), a] as const))(
    "keeps to the model's rules: %s...",
    (_, answer) => {
      expect(answer.text.split(/\s+/).length).toBeLessThanOrEqual(150);
      // Plain text only: the chat shows replies as is.
      expect(answer.text).not.toMatch(/[*_#`[\]]/);
      expect(isWidgetId(answer.activeWidget)).toBe(true);
    },
  );

  it("points visitors to what still works when no prepared answer fits", () => {
    expect(UNAVAILABLE_REPLY).toMatch(/suggested questions/);
    expect(UNAVAILABLE_REPLY).toMatch(/panels/);
  });
});
