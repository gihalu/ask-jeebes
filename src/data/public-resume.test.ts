import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const resume = readFileSync(
  path.join(process.cwd(), "src", "data", "public-resume.md"),
  "utf-8",
);

/** The bulleted skill lines of the Technical Stack Overview. */
function stackLines(): string[] {
  const start = resume.indexOf("## Technical Stack Overview");
  const end = resume.indexOf("\n---", start);
  return resume
    .slice(start, end)
    .split("\n")
    .filter(
      (line) => line.startsWith("- **") && !line.includes("Certifications"),
    );
}

/** Where each skill can be credited: employer names, this site, or none. */
const PLACES = [
  "Enlighten",
  "BMW Financial Services",
  "BMW Manufacturing",
  "BMW",
  "MAU @ BMW",
  "Dovetail Insurance",
  "Verizon Wireless",
  "this site",
  "Personal Projects",
  "no specific role listed",
];

describe("public resume: Technical Stack Overview", () => {
  it("says where every skill was used, so the model never has to guess", () => {
    const lines = stackLines();
    expect(lines.length).toBeGreaterThan(5);
    for (const line of lines) {
      const items = line.replace(/^- \*\*[^*]+\*\*\s*/, "").split("; ");
      for (const item of items) {
        expect(
          PLACES.some(
            (place) =>
              item.includes(`(${place}`) || item.includes(`, ${place}`),
          ),
          `"${item}" doesn't say where it was used`,
        ).toBe(true);
      }
    }
  });

  it("credits the Nest.js, GraphQL and OAuth work to BMW Manufacturing alone", () => {
    const backend = stackLines().find((line) =>
      line.includes("Backend & APIs"),
    );
    expect(backend).toMatch(/Nest\.js[^;]*OpenID Connect \(BMW Manufacturing\)/);

    const enlighten = resume.slice(resume.indexOf("### Enlighten"));
    expect(enlighten).not.toMatch(/Nest\.js|GraphQL|OAuth|OpenID/);
  });
});
