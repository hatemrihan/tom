"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import type { BuildLayer, BuildStep } from "@/lib/build";
import type { BuildFile } from "@/lib/build-source";
import { cn } from "@/lib/utils";
import { CodeTabs, CopyButton, type CodeFile } from "../../components/_ui/CodeTabs";
import { Demo } from "./demos";

const two = (n: number) => String(n).padStart(2, "0");

/**
 * The guide: step index on the left, the current step and its interactive
 * working copy on the right, organized the same way as the component docs.
 */
export function Guide({ steps, files, layers }: { steps: BuildStep[]; files: BuildFile[][]; layers: BuildLayer[] }) {
  const [at, setAt] = useState(0);
  const [reached, setReached] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const dotId = useId();
  const step = steps[at];

  const fileMeta = new Map<string, { layer: string; job: string }>();
  for (const layer of layers) {
    for (const file of layer.files) {
      fileMeta.set(file.path, { layer: layer.name, job: file.job });
    }
  }

  const go = (next: number) => {
    setAt(next);
    setReached((r) => Math.max(r, next));
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const stepFiles: CodeFile[] = files[at].map((file) => ({
    label: file.path.split("/").pop() ?? file.path,
    target: file.path,
    code: file.code,
    html: file.html,
  }));

  let sectionIndex = 1;

  return (
    <div
      ref={top}
      className="mx-auto mt-20 max-w-4xl scroll-mt-24 border-t border-neutral-200 pt-10 text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em] text-neutral-900"
    >
      <div className="grid gap-8 lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-12">
        {/* phones: a plain select keeps all steps one tap away */}
        <select
          aria-label="Step"
          value={at}
          onChange={(e) => go(Number(e.target.value))}
          className="h-10 w-full cursor-pointer rounded-lg border border-neutral-200 bg-transparent px-3 text-[11px] font-medium uppercase text-neutral-900 outline-none lg:hidden"
        >
          {steps.map((s, i) => (
            <option key={s.id} value={i}>
              {two(i + 1)} · {s.title}
            </option>
          ))}
        </select>

        {/* desktop: minimal sidebar matching the component index */}
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <nav aria-label="Steps">
            <p className="mb-2 text-neutral-900">Steps</p>
            <ul>
              {steps.map((s, i) => {
                const on = i === at;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={on ? "step" : undefined}
                      className={cn(
                        "relative flex h-[22px] w-full cursor-pointer items-center gap-2 text-left uppercase outline-none transition-[color,padding] duration-200 focus-visible:underline",
                        on ? "pl-3 text-neutral-900" : i <= reached ? "text-neutral-500 hover:text-neutral-900" : "text-neutral-400 hover:text-neutral-900",
                      )}
                    >
                      {on && (
                        <motion.span
                          layoutId={`guide-step-${dotId}`}
                          className="absolute left-0 size-1 rounded-full bg-current"
                          transition={{ type: "spring", stiffness: 500, damping: 40 }}
                        />
                      )}
                      <span className="shrink-0 font-normal tabular-nums text-neutral-400">{two(i + 1)}</span>
                      <span className="truncate">{s.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* current step */}
        <motion.article
          key={step.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0"
        >
          <header className="mb-6">
            <p className="font-normal text-neutral-400">
              Step {two(at + 1)} of {two(steps.length)} · {step.title}
            </p>
            <h2 className="mt-1 text-neutral-900">{step.question}</h2>
            <p className="mt-2 max-w-xl text-[12px] font-normal normal-case leading-[1.5] tracking-normal text-neutral-600">{step.why}</p>
          </header>

          <Demo step={step} steps={steps} layers={layers} at={at} go={go} />

          {(stepFiles.length > 0 || step.command) && (
            <ol className="mt-12 space-y-8">
              {stepFiles.length > 0 && (
                <StepRow n={sectionIndex++} title="Files" hint="Understand each file before copying it">
                  <div className="mb-4">
                    <p className="mb-2 text-neutral-400">What you are making</p>
                    <ul className="divide-y divide-neutral-200/80 border-y border-neutral-200/80">
                      {step.files.map((filePath) => {
                        const info = fileMeta.get(filePath);
                        return (
                          <li key={filePath} className="py-2.5">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-mono text-[12px] font-normal normal-case tracking-normal text-neutral-900">{filePath}</span>
                              {info && <span className="text-[10.5px] font-normal uppercase tracking-[0.01em] text-neutral-400">{info.layer}</span>}
                            </div>
                            {info && (
                              <p className="mt-1 text-[12px] font-normal normal-case leading-[1.45] tracking-normal text-neutral-600">{info.job}</p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <CodeTabs key={step.id} files={stepFiles} />
                </StepRow>
              )}
              {step.command && (
                <StepRow n={sectionIndex++} title="Terminal" hint="Run in your project root">
                  <Command text={step.command} />
                </StepRow>
              )}
            </ol>
          )}

          {step.trap && (
            <section className="mt-12">
              <h3 className="mb-2 text-neutral-900">The trap</h3>
              <p className="max-w-xl text-[12px] font-normal normal-case leading-[1.5] tracking-normal text-neutral-500">{step.trap}</p>
            </section>
          )}

          <nav aria-label="Step navigation" className="mt-16 flex justify-between gap-6 border-t border-neutral-200 pt-3">
            {at > 0 ? (
              <button type="button" onClick={() => go(at - 1)} className="group cursor-pointer text-left">
                <span className="block font-normal text-neutral-400">← Previous</span>
                <span className="text-neutral-900 underline-offset-4 group-hover:underline">{steps[at - 1].title}</span>
              </button>
            ) : (
              <span />
            )}
            {at < steps.length - 1 ? (
              <button type="button" onClick={() => go(at + 1)} className="group cursor-pointer text-right">
                <span className="block font-normal text-neutral-400">Next →</span>
                <span className="text-neutral-900 underline-offset-4 group-hover:underline">{steps[at + 1].title}</span>
              </button>
            ) : (
              <div className="text-right">
                <span className="block font-normal text-neutral-400">Done</span>
                <span className="text-neutral-900">That is the whole feed</span>
              </div>
            )}
          </nav>
        </motion.article>
      </div>
    </div>
  );
}

/** One row in the step instructions, matching the component docs layout. */
function StepRow({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <li className="grid gap-3 sm:grid-cols-[170px_minmax(0,1fr)]">
      <div>
        <p className="font-normal tabular-nums text-neutral-400">{two(n)}</p>
        <p className="text-neutral-900">{title}</p>
        {hint && <p className="mt-1 max-w-[150px] font-normal normal-case tracking-normal text-neutral-500">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </li>
  );
}

/** One command block to copy, with a subtle $ prompt per line. */
function Command({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200/80 bg-white py-2 pl-4 pr-1.5 font-mono text-[13px] font-normal normal-case leading-[1.7] tracking-normal text-neutral-900">
      <div className="min-w-0 overflow-x-auto py-0.5">
        {lines.map((line, i) => (
          <div key={`${i}-${line}`} className="whitespace-nowrap">
            <span className="select-none text-neutral-400">$ </span>
            {line}
          </div>
        ))}
      </div>
      <CopyButton text={text} className="shrink-0" />
    </div>
  );
}
