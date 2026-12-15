import { readFile } from "node:fs/promises";
import path from "node:path";

import { SOURCE_IDS, SOURCE_FILES, isSourceId } from "@/lib/source-files";

// Every file is read once at build time and served as a static text file, so
// visitors get the TypeScript exactly as it is in the repo.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SOURCE_IDS.map((id) => ({ id }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isSourceId(id)) {
    return new Response("Not found", { status: 404 });
  }

  // This only runs at build time, so the server bundle doesn't need these
  // files. The comment stops the bundler from shipping the whole project.
  const source = await readFile(
    path.join(/* turbopackIgnore: true */ process.cwd(), SOURCE_FILES[id].path),
    "utf8",
  );
  return new Response(source, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
