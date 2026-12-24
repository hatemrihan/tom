import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { codeToHtml } from "shiki";
import type { BuildNote } from "./build";

/** One file the reader makes: where it goes, what is in it, and how it is drawn. */
export interface BuildFile {
  path: string;
  code: string;
  html: string;
}

const LANG: Record<string, string> = { ".sql": "sql", ".ts": "typescript", ".tsx": "tsx" };

const highlight = (code: string, lang: string) =>
  codeToHtml(code, { lang, themes: { light: "github-light", dark: "github-dark-default" }, defaultColor: false });

async function loadFile(slug: string, file: string): Promise<BuildFile> {
  const code = (await readFile(path.join(process.cwd(), "content", "build", slug, "files", file), "utf8")).trimEnd();
  return { path: file, code, html: await highlight(code, LANG[path.extname(file)] ?? "text") };
}

/** Every step's files, read from disk and highlighted. Same order as note.steps. */
export function loadStepFiles(note: BuildNote): Promise<BuildFile[][]> {
  return Promise.all(note.steps.map((step) => Promise.all(step.files.map((file) => loadFile(note.slug, file)))));
}
