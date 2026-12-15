import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { SOURCE_FILES, SOURCE_IDS, filesFor } from "@/lib/source-files";
import { GET, generateStaticParams } from "./route";

const get = (id: string) =>
  GET(new Request(`http://localhost/source/${id}`), {
    params: Promise.resolve({ id }),
  });

describe("GET /source/[id]", () => {
  it("pre-renders one page per listed file", () => {
    expect(generateStaticParams()).toEqual(SOURCE_IDS.map((id) => ({ id })));
  });

  it("serves the original TypeScript as plain text", async () => {
    const response = await get("timeline");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/plain; charset=utf-8",
    );
    expect(await response.text()).toBe(
      readFileSync(SOURCE_FILES.timeline.path, "utf8"),
    );
  });

  it("refuses anything that isn't on the list", async () => {
    for (const id of ["../../.env", "route", "constructor", "chat-route"]) {
      expect((await get(id)).status).toBe(404);
    }
  });
});

describe("SOURCE_FILES", () => {
  it.each(SOURCE_IDS)("%s points at a TypeScript file in src", (id) => {
    const file = SOURCE_FILES[id].path;
    expect(file).toMatch(/^src\/[\w/[\].-]+\.tsx?$/);
    expect(path.normalize(file)).toBe(file);
    expect(existsSync(file)).toBe(true);
  });

  it.each(SOURCE_IDS)("%s holds no secrets or server code", (id) => {
    const source = readFileSync(SOURCE_FILES[id].path, "utf8");
    expect(source).not.toMatch(/AIza[\w-]{30,}/); // Google API keys
    expect(source).not.toMatch(/-----BEGIN [A-Z ]*PRIVATE KEY-----/);
    expect(source).not.toMatch(/process\.env/);
  });

  it("only relates files that are on the list", () => {
    for (const id of SOURCE_IDS) {
      for (const related of filesFor(id)) {
        expect(SOURCE_IDS).toContain(related);
      }
    }
  });
});
