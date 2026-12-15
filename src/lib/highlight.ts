/**
 * A small syntax highlighter for the TypeScript and TSX shown in the code
 * viewer. It colors comments, strings, keywords, numbers, JSX tags and type
 * names. It isn't a full parser, and it doesn't need to be: the source it
 * shows is this repo's own, formatted by Prettier.
 */

export type TokenType =
  "comment" | "string" | "keyword" | "number" | "tag" | "type" | "plain";

export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = [
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "from",
  "function",
  "if",
  "implements",
  "import",
  "in",
  "interface",
  "keyof",
  "let",
  "new",
  "null",
  "of",
  "readonly",
  "return",
  "satisfies",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "typeof",
  "undefined",
  "var",
  "void",
  "while",
];

// Order matters: comments and strings come first so a keyword or a slash
// inside them isn't read as code.
const PATTERNS: [TokenType, string][] = [
  ["comment", String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`],
  [
    "string",
    String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` +
      "`(?:\\\\[\\s\\S]|[^`\\\\])*`",
  ],
  ["keyword", String.raw`\b(?:${KEYWORDS.join("|")})\b`],
  ["number", String.raw`\b\d[\d_]*(?:\.\d+)?\b`],
  ["tag", String.raw`<\/?[A-Za-z][\w.]*|\/?>`],
  ["type", String.raw`\b[A-Z][A-Za-z0-9_]*\b`],
];

const TOKEN_PATTERN = new RegExp(
  PATTERNS.map(([type, source]) => `(?<${type}>${source})`).join("|"),
  "g",
);

/** Splits source code into colored tokens. Joining the texts gives the input back. */
export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  const push = (type: TokenType, text: string) => {
    const last = tokens.at(-1);
    if (type === "plain" && last?.type === "plain") last.text += text;
    else tokens.push({ type, text });
  };

  let index = 0;
  for (const match of code.matchAll(TOKEN_PATTERN)) {
    if (match.index > index) push("plain", code.slice(index, match.index));
    const type = PATTERNS.find(([name]) => match.groups?.[name])?.[0];
    push(type ?? "plain", match[0]);
    index = match.index + match[0].length;
  }
  if (index < code.length) push("plain", code.slice(index));
  return tokens;
}

/**
 * Groups tokens into lines so the viewer can number them. A token that spans
 * lines, like a block comment, is split at each line break.
 */
export function toLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]];
  for (const token of tokens) {
    token.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines.at(-1)!.push({ type: token.type, text: part });
    });
  }
  return lines;
}
