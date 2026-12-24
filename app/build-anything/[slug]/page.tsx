import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { notes } from "@/lib/build";
import { loadStepFiles } from "@/lib/build-source";
import { registry } from "@/components/library/registry";
import { DocsNav } from "../../components/_ui/DocsNav";
import { WorkWithMe } from "../../components/_ui/DocsChrome";
import { Guide } from "../_ui/Guide";

export function generateStaticParams() {
  return notes.map((n) => ({ slug: n.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const note = notes.find((n) => n.slug === slug);
  if (!note) return {};
  return {
    title: `${note.name} — build anything`,
    description: note.description,
    alternates: { canonical: `/build-anything/${slug}` },
  };
}

const label = "text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em]";
const prose = "text-[12px] font-normal normal-case leading-[1.45] tracking-normal";

export default async function BuildNotePage({ params }: Params) {
  const { slug } = await params;
  const index = notes.findIndex((n) => n.slug === slug);
  if (index === -1) notFound();
  const note = notes[index];
  const files = await loadStepFiles(note);

  return (
    <>
      <DocsNav count={registry.length} theme={false} surface="bg-white/85" />
      <main className="min-h-dvh bg-white px-6 pb-28 pt-6 text-neutral-900 sm:px-10">
        <div className="mx-auto max-w-[1400px]">
          <nav className={`${label} flex items-center justify-between`}>
            <Link href="/build-anything" className="underline-offset-4 hover:underline">
              ← Build anything
            </Link>
            <span className="font-normal tabular-nums text-neutral-500">
              {String(index + 1).padStart(2, "0")}/{String(notes.length).padStart(2, "0")}
            </span>
          </nav>

          {/* what you will build, then the goal and what to have ready */}
          <header className="mx-auto mt-24 max-w-3xl">
            <h1 className={label}>{note.name}</h1>
            <p className={`mt-4 max-w-md ${prose} text-neutral-600`}>{note.description}</p>
          </header>

          <section className="mx-auto mt-16 grid max-w-3xl gap-x-10 gap-y-8 sm:grid-cols-2" aria-label="About the guide">
            <div>
              <h2 className={`${label} text-neutral-500`}>The goal</h2>
              <p className={`mt-2 ${prose}`}>{note.goal}</p>
              <ol className={`mt-3 space-y-1 ${prose} text-neutral-600`}>
                {note.tests.map((t, i) => (
                  <li key={t} className="flex gap-3">
                    <span className="tabular-nums text-neutral-400">{i + 1}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h2 className={`${label} text-neutral-500`}>Have ready</h2>
              <ul className={`mt-2 space-y-1 ${prose} text-neutral-600`}>
                {note.needs.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mx-auto mt-16 max-w-3xl border-t border-neutral-200 pt-10" aria-label="Architecture">
            <h2 className={`${label} text-neutral-500`}>How it is divided</h2>
            <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {note.layers.map((layer, i) => (
                <div key={layer.name}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className={label}>
                      <span className="mr-2 font-normal tabular-nums text-neutral-400">{String(i + 1).padStart(2, "0")}</span>
                      {layer.name}
                    </h3>
                    <span className="font-mono text-[11px] font-normal normal-case tracking-normal text-neutral-400">
                      {layer.folder} · {layer.files.length} {layer.files.length === 1 ? "file" : "files"}
                    </span>
                  </div>
                  <p className={`mt-2 ${prose} text-neutral-600`}>{layer.why}</p>
                </div>
              ))}
            </div>
          </section>

          <Guide steps={note.steps} files={files} layers={note.layers} />

          <div className={label}>
            <WorkWithMe />
          </div>
        </div>
      </main>
    </>
  );
}
