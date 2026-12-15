// @vitest-environment jsdom
import axe from "axe-core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import Home from "@/app/page";

const fetchMock = vi.fn();

beforeAll(() => {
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
  // jsdom has <dialog> but not its methods.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string) =>
    String(url).startsWith("/source/")
      ? new Response(`// source of ${url}\nexport const x = 1;\n`)
      : new Response(
          JSON.stringify({ text: "Hi", activeWidget: null, origin: "model" }),
        ),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const viewer = () => screen.getByRole("dialog");

async function turnOnCodeMode() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "View code" }));
  });
}

describe("View code mode", () => {
  it("is off at first and shows a code button per section once on", async () => {
    render(<Home />);
    expect(screen.queryByRole("button", { name: /^View code:/ })).toBeNull();

    await turnOnCodeMode();

    expect(
      screen.getByRole("button", { name: "View code", pressed: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "View code: Chat page" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "View code: Overview panel" }),
    ).toBeTruthy();
  });

  it("opens the original source in an accessible viewer", async () => {
    const { container } = render(<Home />);
    await turnOnCodeMode();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "View code: Overview panel" }),
      );
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/source/overview",
      expect.anything(),
    );
    const dialog = viewer();
    expect(within(dialog).getByRole("heading").textContent).toBe(
      "Overview panel",
    );
    expect(dialog.textContent).toContain("// source of /source/overview");
    expect(
      within(dialog)
        .getByRole("link", { name: /GitHub/ })
        .getAttribute("href"),
    ).toBe(
      "https://github.com/gihalu/ask-jeebes/blob/main/src/components/widgets/OverviewWidget.tsx",
    );

    const results = await axe.run(container.ownerDocument.body, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  it("switches to a related file", async () => {
    render(<Home />);
    await turnOnCodeMode();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "View code: Overview panel" }),
      );
    });
    await act(async () => {
      fireEvent.click(
        within(viewer()).getByRole("button", { name: "WidgetCard.tsx" }),
      );
    });
    expect(viewer().textContent).toContain("// source of /source/widget-card");
  });

  it("opens a section with Ctrl+click without running the click's own action", async () => {
    render(<Home />);
    // The first match is the suggestion under the chat's welcome message.
    const [chip] = screen.getAllByRole("button", {
      name: "Walk me through Aaron's career",
    });
    await act(async () => {
      fireEvent.click(chip, { ctrlKey: true });
    });

    expect(fetchMock).not.toHaveBeenCalledWith("/api/chat", expect.anything());
    // The chip sits in the message list, so its file opens rather than the
    // page's.
    expect(within(viewer()).getByRole("heading").textContent).toBe(
      "Message list",
    );
  });

  it("closes the viewer", async () => {
    render(<Home />);
    await act(async () => {
      fireEvent.click(screen.getByRole("heading", { name: "Aaron Wagner" }), {
        metaKey: true,
      });
    });
    expect(viewer()).toBeTruthy();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Close code viewer" }),
      );
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
