// @vitest-environment jsdom
import axe from "axe-core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import Home from "./page";

beforeAll(() => {
  // jsdom has no matchMedia; the page and Motion both ask for it.
  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(cleanup);

/**
 * Runs axe against the rendered page. jsdom can't compute colors, so the
 * color-contrast rule is off here; contrast was measured separately (see the
 * README's accessibility section).
 */
async function expectNoViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(summary).toEqual([]);
}

describe("accessibility", () => {
  it("has no axe violations on first load", async () => {
    const { container } = render(<Home />);
    await expectNoViolations(container);
  });

  it.each(["Experience", "Highlights", "Skills", "How it's built", "API"])(
    "has no axe violations with the %s panel open",
    async (label) => {
      const { container } = render(<Home />);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: label }));
      });
      expect(
        screen.getByRole("button", { name: label, pressed: true }),
      ).toBeTruthy();
      await expectNoViolations(container);
    },
  );
});
