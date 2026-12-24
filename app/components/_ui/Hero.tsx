"use client";

import { useEffect, useRef } from "react";
import { Lookbook, type LookbookItem } from "@/components/library/lookbook/lookbook";
import { condensed } from "@/lib/condensed";

export interface HeroEntry {
  slug: string;
  name: string;
  /** What it comes in: "React, Flutter, Motion". */
  editions: string;
}

/** A short silent film of a component, exported from its own Motion tab. It loads and plays only while it can be seen. */
function Loop({ slug }: { slug: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const film = ref.current;
    if (!film || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void film.play().catch(() => {});
      else film.pause();
    });
    io.observe(film);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={`/art/new/${slug}.mp4`} poster={`/art/new/${slug}.webp`} muted loop playsInline preload="none" className="block size-full object-cover" />;
}

/** The opening: the newest components in a numbered row, shown with one of them, the Lookbook. */
export function Hero({ entries, count, author }: { entries: HeroEntry[]; count: number; author: string }) {
  const items: LookbookItem[] = entries.map((e) => ({
    picture: <Loop slug={e.slug} />,
    name: e.name,
    note: e.editions,
    href: `/components/${e.slug}`,
  }));

  return (
    <section className="mx-auto w-full max-w-[1400px] px-1 text-neutral-900 sm:px-2 dark:text-white">
      <h1 className="sr-only">Open-source React and Flutter components with motion, detail and feel</h1>
      <Lookbook
        className="h-[calc(100svh-72px)] max-h-[1100px] min-h-[560px] w-full font-normal"
        items={items}
        color="transparent"
        onColor="currentColor"
        name="TOM"
        nameFont={condensed.style.fontFamily}
        nameSize={1.5}
        title="New components / React and Flutter"
        text="Open source, with motion, detail and feel. Copy the code and make it yours, or open the Motion tab and download a film."
        facts={[["Made by", author]]}
        footer={[`${count} components`, "MIT licensed", "Free"]}
        labels={{ name: "Component", note: "Comes in", view: "Get the code" }}
      />
    </section>
  );
}
