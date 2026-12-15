import { describe, expect, it } from "vitest";

import { tokenize, toLines } from "./highlight";

const typesOf = (code: string) =>
  tokenize(code)
    .filter((t) => t.text.trim())
    .map((t) => [t.type, t.text.trim()]);

describe("tokenize", () => {
  it("gives back the exact input when the tokens are joined", () => {
    const code = `import { x } from "y";\n/* a\n b */\nconst n = 42; // done\n<Card title={\`hi \${n}\`} />`;
    expect(
      tokenize(code)
        .map((t) => t.text)
        .join(""),
    ).toBe(code);
  });

  it("colors keywords, strings, numbers and comments", () => {
    expect(typesOf(`const label = "Hi"; // greet\nreturn 3;`)).toEqual([
      ["keyword", "const"],
      ["plain", "label ="],
      ["string", '"Hi"'],
      ["plain", ";"],
      ["comment", "// greet"],
      ["keyword", "return"],
      ["number", "3"],
      ["plain", ";"],
    ]);
  });

  it("doesn't treat keywords inside strings or comments as code", () => {
    expect(typesOf(`"import from" // const x`)).toEqual([
      ["string", '"import from"'],
      ["comment", "// const x"],
    ]);
  });

  it("colors JSX tags and type names", () => {
    expect(typesOf(`<WidgetCard id="x">`)).toEqual([
      ["tag", "<WidgetCard"],
      ["plain", "id="],
      ["string", '"x"'],
      ["tag", ">"],
    ]);
    expect(typesOf(`let m: Message;`)).toEqual([
      ["keyword", "let"],
      ["plain", "m:"],
      ["type", "Message"],
      ["plain", ";"],
    ]);
  });

  it("doesn't match keywords inside longer names", () => {
    expect(typesOf("imported constant")).toEqual([
      ["plain", "imported constant"],
    ]);
  });
});

describe("toLines", () => {
  it("splits multi-line tokens so each line can be numbered", () => {
    const lines = toLines(tokenize("/* a\nb */\nx"));
    expect(lines).toEqual([
      [{ type: "comment", text: "/* a" }],
      [{ type: "comment", text: "b */" }],
      [{ type: "plain", text: "x" }],
    ]);
  });

  it("keeps empty lines", () => {
    expect(toLines(tokenize("a\n\nb"))).toHaveLength(3);
  });
});
