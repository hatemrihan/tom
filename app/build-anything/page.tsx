import type { Metadata } from "next";
import Link from "next/link";
import { notes } from "@/lib/build";
import { registry } from "@/components/library/registry";
import { DocsNav } from "../components/_ui/DocsNav";
import { WorkWithMe } from "../components/_ui/DocsChrome";

export const metadata: Metadata = {
  title: "Build anything — Hatem Rihan",
  description: "Step-by-step guides that teach one thing by building it, with the code to copy and a working copy to try.",
  alternates: { canonical: "/build-anything" },
};

const prose = "text-[12px] font-normal normal-case leading-[1.45] tracking-normal";

export default function BuildIndex() {
  return (
    <>
      <DocsNav count={registry.length} theme={false} surface="bg-white/85" />
      <main className="min-h-dvh bg-white px-6 pb-28 pt-6 text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em] text-neutral-900 sm:px-10">
        <div className="mx-auto max-w-[1400px]">
          <header className="mx-auto mt-24 max-w-3xl">
            <h1>Build anything</h1>
            <p className={`mt-4 max-w-sm ${prose}`}>
              Guides that teach one thing by building it. Each step starts from a question, gives you the files to make and the code to paste, and
              puts a working copy beside it to try.
            </p>
          </header>

          <ol className="mx-auto mt-16 max-w-3xl">
            {notes.map((note, i) => (
              <li key={note.slug} className="border-t border-neutral-200 last:border-b">
                <Link href={`/build-anything/${note.slug}`} className="group grid gap-x-10 gap-y-2 py-6 outline-none sm:grid-cols-2">
                  <h2>
                    <span className="mr-2 font-normal tabular-nums text-neutral-500">{String(i + 1).padStart(2, "0")}</span>
                    <span className="underline-offset-4 group-hover:underline group-focus-visible:underline">{note.name}</span>
                  </h2>
                  <p className={prose}>{note.goal}</p>
                </Link>
              </li>
            ))}
          </ol>

          <WorkWithMe />
        </div>
      </main>
    </>
  );
}
