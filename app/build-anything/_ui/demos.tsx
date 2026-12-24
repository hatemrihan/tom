"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { BuildLayer, BuildStep } from "@/lib/build";
import { cn } from "@/lib/utils";
// The demos run the very files the reader copies, not a retelling of them.
import { LikeController } from "@/content/build/the-quiet-feed/files/src/community/like-controller";
import { hiddenSegments, stripExif, type Segment } from "@/content/build/the-quiet-feed/files/src/community/strip-exif";

const label = "text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em]";
const two = (n: number) => String(n).padStart(2, "0");
const num = (n: number) => n.toLocaleString("en-US");

interface DemoProps {
  steps: BuildStep[];
  layers: BuildLayer[];
  at: number;
  go: (step: number) => void;
}

/** Quiet, PreviewFrame-inspired frame for each step's live working copy. */
export function Demo({ step, ...rest }: DemoProps & { step: BuildStep }) {
  const Body = DEMOS[step.id];
  if (!Body) return null;
  return (
    <section aria-label="Try it" className="rounded-2xl bg-neutral-100/70 p-5 sm:p-6">
      <div className="mb-5">
        <p className={`${label} text-neutral-900`}>Try it</p>
        <p className="mt-1 text-[12px] font-normal normal-case leading-[1.45] tracking-normal text-neutral-500">{step.tryIt}</p>
      </div>
      <div key={step.id} className="text-[12.5px] font-normal normal-case leading-[1.5] tracking-normal text-neutral-900">
        <Body {...rest} />
      </div>
    </section>
  );
}

/* ---------- shared buttonless primitives ---------- */

function Action({
  children,
  onClick,
  disabled,
  quiet,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  quiet?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "cursor-pointer text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em] underline underline-offset-4 transition-colors disabled:cursor-default disabled:opacity-40",
        quiet ? "text-neutral-400 hover:text-neutral-900" : "text-neutral-900 hover:text-neutral-500",
        className,
      )}
    >
      {children}
    </button>
  );
}

function Tabs<T extends string>({
  label: ariaLabel,
  options,
  value,
  onChange,
  right,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  right?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-2 text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em]">
      <div role="tablist" aria-label={ariaLabel} className="flex flex-wrap items-center gap-4">
        {options.map((opt) => {
          const on = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(opt.id)}
              className={cn("relative cursor-pointer uppercase transition-colors", on ? "text-neutral-900" : "font-normal text-neutral-400 hover:text-neutral-900")}
            >
              {opt.label}
              {on && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-0 -bottom-[9px] h-px bg-neutral-900" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            </button>
          );
        })}
      </div>
      {right}
    </div>
  );
}

function Surface({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border border-neutral-200/80 bg-white p-3.5", className)}>{children}</div>;
}

/** What came back, newest last. Green for accepted, red for refused. */
function Log({ lines, empty }: { lines: { text: string; ok?: boolean }[]; empty: string }) {
  const start = Math.max(0, lines.length - 6);
  const visible = lines.slice(start);
  return (
    <div aria-live="polite" className="mt-3 min-h-[96px] rounded-xl bg-neutral-900 p-3 font-mono text-[11.5px] leading-[1.7] text-neutral-300">
      {visible.length === 0 ? (
        <p className="text-neutral-500">{empty}</p>
      ) : (
        visible.map((line, i) => (
          <motion.p
            key={start + i}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={cn(line.ok === true && "text-emerald-400", line.ok === false && "text-red-400")}
          >
            {line.text}
          </motion.p>
        ))
      )}
    </div>
  );
}

/* ---------- 1. the folders ---------- */

function FoldersDemo({ steps, layers, at, go }: DemoProps) {
  const [filter, setFilter] = useState<string>("all");

  const visibleLayers = filter === "all" ? layers : layers.filter((l) => l.name === filter);
  const stepFor = (path: string) => steps.findIndex((s) => s.files.includes(path));

  return (
    <>
      <Tabs
        label="Layer"
        value={filter}
        onChange={setFilter}
        options={[
          { id: "all", label: `All · ${layers.reduce((sum, l) => sum + l.files.length, 0)}` },
          ...layers.map((l) => ({ id: l.name, label: `${l.name} · ${l.files.length}` })),
        ]}
      />

      <div className="mt-3 space-y-2.5">
        {visibleLayers.map((layer) => (
          <Surface key={layer.name}>
            <div className="flex items-baseline justify-between gap-3">
              <p className={`${label} text-neutral-900`}>{layer.name}</p>
              <span className="font-mono text-[11px] text-neutral-400">{layer.folder}</span>
            </div>
            <ul className="mt-2 divide-y divide-neutral-100">
              {layer.files.map((file) => {
                const targetStep = stepFor(file.path);
                const shortName = file.path.replace(layer.folder, "");
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => targetStep >= 0 && go(targetStep)}
                      className="group w-full cursor-pointer py-2 text-left"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <span className={cn("font-mono text-[12px] underline-offset-4 group-hover:underline", targetStep <= at ? "text-emerald-700" : "text-neutral-900")}>
                          {shortName}
                        </span>
                        {targetStep >= 0 && (
                          <span className="shrink-0 text-[10.5px] font-medium uppercase tracking-[0.01em] text-neutral-400 transition-colors group-hover:text-neutral-900">
                            Step {two(targetStep + 1)} →
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-[1.45] text-neutral-500">{file.job}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Surface>
        ))}
      </div>
    </>
  );
}

/* ---------- 2. the tables, locked ---------- */

const REQUESTS = [
  {
    button: "Read the posts table",
    sql: "select * from posts;",
    ok: false,
    status: "42501 · refused",
    answer: "ERROR: permission denied for table posts",
    detail: "Table grants were revoked from authenticated.",
  },
  {
    button: "Write a post into the table",
    sql: "insert into posts (author_id, body) values (me, 'hi');",
    ok: false,
    status: "42501 · refused",
    answer: "ERROR: permission denied for table posts",
    detail: "Even with a valid session, direct INSERT is blocked.",
  },
  {
    button: "Call a function instead",
    sql: "select * from get_feed_page();",
    ok: true,
    status: "200 · 20 rows",
    answer: "20 rows returned (id, author_name, body, like_count, liked_by_me…)",
    detail: "Runs as security definer and checks the caller inside.",
  },
] as const;

type TableRequest = (typeof REQUESTS)[number];

function TablesDemo() {
  const [entries, setEntries] = useState<{ id: number; req: TableRequest; pending: boolean }[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const dotId = useId();
  const nextId = useRef(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const send = (req: TableRequest) => {
    if (sending) return;
    const id = nextId.current++;
    setSelected(req.button);
    setSending(true);
    setEntries((prev) => [...prev.slice(-2), { id, req, pending: true }]);
    timer.current = setTimeout(() => {
      setEntries((prev) => prev.map((entry) => (entry.id === id ? { ...entry, pending: false } : entry)));
      setSending(false);
    }, 220);
  };

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    setSending(false);
    setSelected(null);
    setEntries([]);
  };

  return (
    <>
      <div className="divide-y divide-neutral-200/80 border-y border-neutral-200/80">
        {REQUESTS.map((r, i) => {
          const active = selected === r.button;
          return (
            <button
              key={r.button}
              type="button"
              disabled={sending}
              onClick={() => send(r)}
              className="group flex w-full cursor-pointer items-baseline justify-between gap-4 py-2.5 text-left transition-colors disabled:cursor-default disabled:opacity-50"
            >
              <span className="relative flex min-w-0 items-center gap-2.5">
                {active && (
                  <motion.span
                    layoutId={`req-dot-${dotId}`}
                    className="size-1 shrink-0 rounded-full bg-neutral-900"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="tabular-nums text-[11px] text-neutral-400">{two(i + 1)}</span>
                <span className={cn("text-[11px] font-medium uppercase tracking-[0.01em] underline-offset-4 group-hover:underline", active ? "text-neutral-900" : "text-neutral-600 group-hover:text-neutral-900")}>
                  {r.button}
                </span>
              </span>
              <span className="shrink-0 truncate font-mono text-[11px] text-neutral-400 transition-colors group-hover:text-neutral-900">{r.sql} →</span>
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="mt-3 min-h-[132px] space-y-2.5 rounded-xl bg-neutral-900 p-3 font-mono text-[11.5px] leading-[1.6] text-neutral-300">
        {entries.length === 0 ? (
          <p className="text-neutral-500">Signed in as an ordinary person. Choose a request above.</p>
        ) : (
          entries.map(({ id, req, pending }) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="border-t border-white/10 pt-2.5 first:border-t-0 first:pt-0"
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 break-all text-neutral-200">&gt; {req.sql}</p>
                <span className={cn("shrink-0 text-[10.5px]", pending ? "animate-pulse text-neutral-500" : req.ok ? "text-emerald-400" : "text-red-400")}>
                  {pending ? "checking…" : req.status}
                </span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                {pending ? (
                  <motion.p
                    key="pending"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.1 }}
                    className="mt-0.5 animate-pulse text-neutral-500"
                  >
                    checking permissions…
                  </motion.p>
                ) : (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-0.5"
                  >
                    <p className={req.ok ? "text-emerald-400" : "text-red-400"}>{req.answer}</p>
                    <p className="text-[11px] text-neutral-400">{req.detail}</p>
                    {req.ok && (
                      <div className="mt-1.5 rounded-lg border border-emerald-500/20 bg-emerald-950/30 px-2.5 py-1.5 text-[10.5px] text-emerald-200/90">
                        <span className="text-emerald-400">row 1:</span>{" "}
                        {`{ id: "…8f2a", author_name: "Mona", body: "Shoulder mobility…", like_count: 14, liked_by_me: false }`}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="text-[12px] text-neutral-500">The function is written in the next step. It is the only way in.</p>
        {entries.length > 0 && (
          <Action quiet onClick={clear} className="shrink-0">
            Clear
          </Action>
        )}
      </div>
    </>
  );
}

/* ---------- 3. one trip per screen ---------- */

const OBVIOUS = 101;
const AT_ONCE = 6;

function TripsDemo() {
  const [way, setWay] = useState<"obvious" | "one">("obvious");
  const [latency, setLatency] = useState(120);
  const [runId, setRunId] = useState(0);
  const [done, setDone] = useState(0);
  const [took, setTook] = useState<{ obvious?: number; one?: number }>({});
  const latencyRef = useRef(120);
  const lastRunLatency = useRef(120);

  useEffect(() => {
    const total = way === "obvious" ? OBVIOUS : 1;
    const stepMs = latencyRef.current;
    let current = 0;
    let rounds = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      current = Math.min(total, current + (way === "obvious" ? AT_ONCE : 1));
      rounds += 1;
      setDone(current);
      if (current < total) timer = setTimeout(tick, stepMs);
      else setTook((t) => ({ ...t, [way]: rounds * stepMs }));
    };
    timer = setTimeout(tick, stepMs);
    return () => clearTimeout(timer);
  }, [way, runId]);

  const switchWay = (next: "obvious" | "one") => {
    setWay(next);
    setDone(0);
    lastRunLatency.current = latencyRef.current;
    setRunId((r) => r + 1);
  };

  const replay = () => {
    setDone(0);
    lastRunLatency.current = latencyRef.current;
    setRunId((r) => r + 1);
  };

  const commitLatency = () => {
    if (latencyRef.current === lastRunLatency.current) return;
    lastRunLatency.current = latencyRef.current;
    setDone(0);
    setRunId((r) => r + 1);
  };

  const cells = way === "one" ? 1 : OBVIOUS;

  return (
    <>
      <Tabs
        label="Strategy"
        value={way}
        onChange={switchWay}
        options={[
          { id: "obvious", label: "Obvious · 101 trips" },
          { id: "one", label: "One function · 1 trip" },
        ]}
        right={
          <Action quiet onClick={replay}>
            Replay ↻
          </Action>
        }
      />

      <label className="mt-4 block">
        <span className={`flex justify-between text-neutral-500 ${label}`}>
          <span>One trip to the database</span>
          <span className="tabular-nums text-neutral-900">{latency} ms</span>
        </span>
        <input
          type="range"
          min={40}
          max={250}
          step={10}
          value={latency}
          onChange={(e) => {
            const next = Number(e.target.value);
            latencyRef.current = next;
            setLatency(next);
          }}
          onPointerUp={commitLatency}
          onKeyUp={commitLatency}
          className="mt-1.5 w-full cursor-pointer accent-neutral-900"
        />
      </label>

      <Surface className="mt-3">
        <p className="text-[12px] text-neutral-500">
          {done} of {cells} request{cells > 1 ? "s" : ""} answered
        </p>
        <div className="mt-2 flex min-h-[58px] flex-wrap content-start gap-[3px]">
          {Array.from({ length: cells }, (_, i) => (
            <span key={i} className={cn("size-[9px] rounded-[2px] transition-colors duration-150", i < done ? "bg-neutral-900" : "bg-neutral-200")} />
          ))}
        </div>
      </Surface>

      <dl className="mt-3 grid grid-cols-2 gap-2">
        {(["obvious", "one"] as const).map((item) => (
          <Surface key={item}>
            <dt className={`${label} text-neutral-500`}>{item === "obvious" ? "The obvious way" : "One function"}</dt>
            <dd className="mt-1 text-[20px] tabular-nums tracking-[-0.01em]">{took[item] === undefined ? "–" : `${num(took[item])} ms`}</dd>
          </Surface>
        ))}
      </dl>
    </>
  );
}

/* ---------- 4. page by cursor ---------- */

const PAGE = 3;
const firstPosts = () => Array.from({ length: 12 }, (_, i) => 12 - i);

function CursorDemo() {
  const [db, setDb] = useState(firstPosts);
  const [byNumber, setByNumber] = useState<number[]>([]);
  const [pages, setPages] = useState(0);
  const [byCursor, setByCursor] = useState<number[]>([]);

  const loadBoth = () => {
    setByNumber((shown) => [...shown, ...db.slice(pages * PAGE, pages * PAGE + PAGE)]);
    setPages((p) => p + 1);
    const last = byCursor[byCursor.length - 1] ?? Infinity;
    setByCursor((shown) => [...shown, ...db.filter((id) => id < last).slice(0, PAGE)]);
  };

  const reset = () => {
    setDb(firstPosts());
    setByNumber([]);
    setByCursor([]);
    setPages(0);
  };

  const repeats = byNumber.filter((id, i) => byNumber.indexOf(id) !== i).length;

  const column = (title: string, shown: number[], ask: string) => (
    <Surface className="flex min-w-0 flex-col">
      <p className={`${label} text-neutral-900`}>{title}</p>
      <p className="mt-0.5 font-mono text-[11px] text-neutral-500">{ask}</p>
      <ul className="mt-2.5 min-h-[156px] flex-1 space-y-1">
        {shown.length === 0 ? (
          <li className="text-[12px] text-neutral-400">No pages loaded yet.</li>
        ) : (
          shown.map((id, i) => {
            const repeat = shown.indexOf(id) !== i;
            return (
              <motion.li
                key={`${i}-${id}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className={cn("flex justify-between rounded-md px-2 py-0.5 font-mono text-[11.5px]", repeat ? "bg-red-50 text-red-700" : "bg-neutral-100 text-neutral-800")}
              >
                <span>Post {id}</span>
                {repeat && <span>again</span>}
              </motion.li>
            );
          })
        )}
      </ul>
    </Surface>
  );

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <Action onClick={() => setDb((d) => [d[0] + 1, ...d])}>+ Someone posts</Action>
          <Action onClick={loadBoth}>Load next page →</Action>
          <Action quiet onClick={reset}>
            Reset
          </Action>
        </div>
        <span className={`${label} text-neutral-500`}>Newest: Post {db[0]}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {column("By page number", byNumber, `offset ${pages * PAGE}`)}
        {column("By cursor", byCursor, byCursor.length ? `older than ${byCursor[byCursor.length - 1]}` : "from the top")}
      </div>

      <p aria-live="polite" className={cn("mt-3 text-[12px]", repeats ? "text-red-700" : "text-neutral-500")}>
        {repeats ? `By page number, ${repeats} post${repeats > 1 ? "s were" : " was"} shown twice. By cursor, none.` : "Load a page, simulate someone posting, then load the next page."}
      </p>
    </>
  );
}

/* ---------- 5. a like that cannot lie ---------- */

interface LikeSnap {
  liked: boolean;
  count: number;
  server: { liked: boolean; count: number };
  mode: "set" | "flip";
  twice: boolean;
  lines: { text: string; ok?: boolean }[];
}

/** A pretend server and the real LikeController from the guide, wired together. */
function createLikeSim() {
  const post = { id: "post-1", likedByMe: false, likeCount: 12 };
  const server = { liked: false, count: 12, version: 0 };
  let mode: "set" | "flip" = "set";
  let twice = false;
  const lines: { text: string; ok?: boolean }[] = [];
  const listeners = new Set<() => void>();
  let snap: LikeSnap;

  const deliver = (liked: boolean) => {
    const target = mode === "flip" ? !server.liked : liked;
    if (target === server.liked) return;
    server.liked = target;
    server.count += target ? 1 : -1;
    server.version += 1;
  };

  const controller = new LikeController(async (_id, liked) => {
    const asked = mode === "flip" ? "flip the like" : liked ? "make it liked" : "make it not liked";
    lines.push({ text: `→ ${asked}${twice ? "  (delivered twice)" : ""}` });
    emit();
    await new Promise((done) => setTimeout(done, 600));
    deliver(liked);
    if (twice) deliver(liked);
    lines.push({ text: `← server: ${server.liked ? "liked" : "not liked"}, ${server.count} likes`, ok: server.liked === liked });
    return { likedByMe: server.liked, likeVersion: server.version, likeCount: server.count };
  });

  function emit() {
    snap = { liked: controller.liked(post), count: controller.count(post), server: { ...server }, mode, twice, lines: [...lines] };
    listeners.forEach((listener) => listener());
  }
  controller.subscribe(emit);
  emit();

  return {
    subscribe: (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener)),
    get: () => snap,
    tap: () => void controller.tap(post),
    tapFast: () => {
      for (let i = 0; i < 9; i++) void controller.tap(post);
    },
    setMode: (next: "set" | "flip") => ((mode = next), emit()),
    setTwice: (next: boolean) => ((twice = next), emit()),
  };
}

function LikesDemo() {
  const [sim] = useState(createLikeSim);
  const s = useSyncExternalStore(sim.subscribe, sim.get, sim.get);
  const lying = s.liked !== s.server.liked;

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Surface>
          <p className={`${label} text-neutral-500`}>On the phone</p>
          <button type="button" onClick={sim.tap} aria-pressed={s.liked} className="mt-1.5 flex cursor-pointer items-center gap-2 text-[20px] tabular-nums">
            <motion.span
              key={s.liked ? "liked" : "unliked"}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 24 }}
              className={cn("text-[24px] leading-none", s.liked ? "text-[#e3342a]" : "text-neutral-300")}
            >
              ♥
            </motion.span>
            {s.count}
          </button>
        </Surface>
        <Surface>
          <p className={`${label} text-neutral-500`}>In the database</p>
          <p className="mt-1.5 flex items-center gap-2 text-[20px] tabular-nums">
            <span className={cn("text-[24px] leading-none", s.server.liked ? "text-[#e3342a]" : "text-neutral-300")}>♥</span>
            {s.server.count}
          </p>
        </Surface>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Action onClick={sim.tap}>Tap ×1</Action>
          <Action onClick={sim.tapFast}>Tap ×9 fast →</Action>
        </div>
        <span className={cn(label, lying ? "text-red-700" : "text-neutral-400")}>{lying ? "in flight" : "synced"}</span>
      </div>

      <div className="mt-4 space-y-3">
        <Tabs
          label="Network delivery"
          value={s.twice ? "twice" : "clean"}
          onChange={(v) => sim.setTwice(v === "twice")}
          options={[
            { id: "clean", label: "Network: clean" },
            { id: "twice", label: "Network: deliver twice" },
          ]}
        />
        <Tabs
          label="Request meaning"
          value={s.mode}
          onChange={sim.setMode}
          options={[
            { id: "set", label: "Mode: make it liked" },
            { id: "flip", label: "Mode: flip it" },
          ]}
        />
      </div>

      <Log lines={s.lines} empty="No requests yet. Nine fast taps should send only one." />
      <p aria-live="polite" className={cn("mt-3 text-[12px]", lying ? "text-red-700" : "text-neutral-500")}>
        {s.mode === "flip" && s.twice
          ? "Flipped twice, the like undoes itself: the tap is lost and the heart springs back."
          : "The heart turns red before the answer arrives, then agrees with the database."}
      </p>
    </>
  );
}

/* ---------- 6. the liked tab ---------- */

const LIKED_SAMPLE = [
  { id: "p1", author: "Mona", body: "Shoulder mobility, ten minutes a day.", posted: "Today", inFeedPage1: true },
  { id: "p2", author: "Omar", body: "New personal best on the bar today.", posted: "Yesterday", inFeedPage1: true },
  { id: "p3", author: "You", body: "First muscle-up, on video.", posted: "3 days ago", inFeedPage1: true },
  { id: "p4", author: "Karim", body: "How I set up my rings in a doorway.", posted: "March 12", inFeedPage1: false },
  { id: "p5", author: "Nadia", body: "Twelve weeks of strict pull-ups.", posted: "February 4", inFeedPage1: false },
] as const;

function LikedDemo() {
  const [view, setView] = useState<"real" | "wrong">("real");
  const [likedOrder, setLikedOrder] = useState<string[]>(["p1", "p4"]);

  const toggle = (id: string) => {
    setLikedOrder((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
  };

  const realList = likedOrder
    .map((id) => LIKED_SAMPLE.find((p) => p.id === id))
    .filter((p): p is (typeof LIKED_SAMPLE)[number] => Boolean(p));

  const wrongList = LIKED_SAMPLE.filter((p) => p.inFeedPage1 && likedOrder.includes(p.id));
  const shown = view === "real" ? realList : wrongList;
  const missed = likedOrder.filter((id) => !LIKED_SAMPLE.find((p) => p.id === id)?.inFeedPage1).length;

  return (
    <>
      <Tabs
        label="Liked list strategy"
        value={view}
        onChange={setView}
        options={[
          { id: "real", label: "Real Liked tab · (liked_at, id)" },
          { id: "wrong", label: "Filtered feed · feed.filter()" },
        ]}
      />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Surface>
          <p className={`${label} text-neutral-500`}>Tap hearts across pages</p>
          <ul className="mt-2 divide-y divide-neutral-100">
            {LIKED_SAMPLE.map((p) => {
              const liked = likedOrder.includes(p.id);
              return (
                <li key={p.id} className="flex items-start justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium text-neutral-900">
                      {p.author} <span className="font-normal text-neutral-400">· {p.posted}</span>
                    </p>
                    <p className="truncate text-[11.5px] text-neutral-500">{p.body}</p>
                    {!p.inFeedPage1 && <span className="text-[10px] uppercase tracking-[0.01em] text-neutral-400">Older page (not loaded)</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    aria-pressed={liked}
                    className={cn("shrink-0 cursor-pointer text-[16px] leading-none transition", liked ? "text-[#e3342a]" : "text-neutral-300 hover:text-neutral-500")}
                  >
                    ♥
                  </button>
                </li>
              );
            })}
          </ul>
        </Surface>

        <Surface>
          <p className={`${label} text-neutral-500`}>{view === "real" ? "Liked tab output" : "Filtered page 1 only"}</p>
          <ul className="mt-2 min-h-[190px] divide-y divide-neutral-100">
            {shown.length === 0 ? (
              <li className="py-6 text-center text-[12px] text-neutral-400">No liked posts shown.</li>
            ) : (
              <AnimatePresence initial={false}>
                {shown.map((p, idx) => (
                  <motion.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="flex items-start justify-between gap-2 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-medium text-neutral-900">
                        <span className="mr-1.5 font-normal tabular-nums text-neutral-400">#{idx + 1}</span>
                        {p.author} <span className="font-normal text-neutral-400">· {p.posted}</span>
                      </p>
                      <p className="truncate text-[11.5px] text-neutral-500">{p.body}</p>
                    </div>
                    <Action quiet onClick={() => toggle(p.id)} className="shrink-0">
                      Unlike
                    </Action>
                  </motion.li>
                ))}
              </AnimatePresence>
            )}
          </ul>
        </Surface>
      </div>

      <p aria-live="polite" className={cn("mt-3 text-[12px]", view === "wrong" && missed > 0 ? "text-red-700" : "text-neutral-500")}>
        {view === "wrong" && missed > 0
          ? `Silently missing ${missed} liked post${missed > 1 ? "s" : ""} from older pages, and ordered by publish date instead of when you liked them.`
          : "Every liked post appears immediately at #1 in the order you liked it; unliking removes the card."}
      </p>
    </>
  );
}

/* ---------- 7. one door for writing ---------- */

/** The same checks create_post makes, in the same order. Time is in minutes. */
function createPost(posts: number[], now: number, body: string): string {
  const text = body.trim();
  if (text.length < 1 || text.length > 2000) return "BODY_LENGTH";
  if (posts.filter((at) => at > now - 60).length >= 10) return "RATE_LIMITED";
  return "ok";
}

function PostsDemo() {
  const [body, setBody] = useState("First session back after the injury.");
  const [posts, setPosts] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const [lines, setLines] = useState<{ text: string; ok?: boolean }[]>([]);

  const send = (texts: string[]) => {
    let saved = posts;
    const out: { text: string; ok?: boolean }[] = [];
    for (const text of texts) {
      const answer = createPost(saved, now, text);
      if (answer === "ok") saved = [...saved, now];
      out.push({ text: answer === "ok" ? `saved  (${saved.filter((at) => at > now - 60).length} this hour)` : `refused: ${answer}`, ok: answer === "ok" });
    }
    setPosts(saved);
    setLines((l) => [...l, ...out]);
  };

  const trimmed = body.trim().length;

  return (
    <>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        aria-label="Post"
        placeholder="Write a post…"
        className="w-full resize-none rounded-none border-0 border-b border-neutral-300 bg-transparent pb-2 pt-1 text-[13px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900"
      />
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <Action onClick={() => send([body])}>Post →</Action>
          <Action onClick={() => send(Array.from({ length: 10 }, () => body || "Again"))}>Burst ×10</Action>
          <Action quiet onClick={() => setBody("x".repeat(2001))}>
            2,001 chars
          </Action>
          <Action
            quiet
            onClick={() => {
              setNow((n) => n + 61);
              setLines((l) => [...l, { text: "… an hour passes" }]);
            }}
          >
            +1 hour
          </Action>
        </div>
        <span className={cn("tabular-nums text-[11px]", trimmed > 2000 ? "text-red-700" : "text-neutral-400")}>{num(trimmed)} / 2,000</span>
      </div>
      <Log lines={lines} empty="Nothing posted yet. The limit is ten an hour." />
    </>
  );
}

/* ---------- 8. comments & in-place refresh ---------- */

const INITIAL_THREAD_POSTS = Array.from({ length: 10 }, (_, i) => ({
  id: `post-${i + 1}`,
  author: i % 2 === 0 ? "Mona" : "Omar",
  body: `Session note #${two(i + 1)} — progressive overload log.`,
  comments: i === 6 ? ["Clean reps today."] : [],
}));

function CommentsDemo() {
  const [strategy, setStrategy] = useState<"inplace" | "reload">("inplace");
  const [posts, setPosts] = useState(INITIAL_THREAD_POSTS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [scrollTop, setScrollTop] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const openPost = posts.find((p) => p.id === openId) ?? null;

  const jumpDown = () => {
    if (!listRef.current) return;
    listRef.current.scrollTop = 240;
    setScrollTop(240);
  };

  const addReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!openPost || !draft.trim()) return;
    const text = draft.trim();
    setPosts((prev) => prev.map((p) => (p.id === openPost.id ? { ...p, comments: [text, ...p.comments] } : p)));
    setDraft("");
  };

  const close = () => {
    const savedScroll = scrollTop;
    setOpenId(null);
    requestAnimationFrame(() => {
      if (!listRef.current) return;
      if (strategy === "reload") {
        listRef.current.scrollTop = 0;
        setScrollTop(0);
      } else {
        listRef.current.scrollTop = savedScroll;
      }
    });
  };

  return (
    <>
      <Tabs
        label="On thread close"
        value={strategy}
        onChange={setStrategy}
        options={[
          { id: "inplace", label: "refreshOne(postId)" },
          { id: "reload", label: "Reload whole feed" },
        ]}
        right={
          !openPost && (
            <Action quiet onClick={jumpDown}>
              Scroll to #07
            </Action>
          )
        }
      />

      <Surface className="mt-3 p-0">
        {openPost ? (
          <div className="p-3.5">
            <div className="flex items-baseline justify-between gap-3 border-b border-neutral-200 pb-2">
              <span className="font-medium text-neutral-900">{openPost.author}</span>
              <Action onClick={close}>Done ←</Action>
            </div>
            <p className="mt-2.5 text-[12.5px] text-neutral-800">{openPost.body}</p>
            <form onSubmit={addReply} className="mt-3 flex items-baseline gap-3 border-b border-neutral-200 pb-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a comment…"
                className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-neutral-400"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="cursor-pointer text-[11px] font-medium uppercase tracking-[0.01em] text-neutral-900 underline underline-offset-4 disabled:opacity-40"
              >
                Reply →
              </button>
            </form>
            <ul className="mt-2.5 max-h-[108px] space-y-1.5 overflow-y-auto">
              {openPost.comments.length === 0 ? (
                <li className="text-[11.5px] text-neutral-400">No comments yet. Newest replies land at the top.</li>
              ) : (
                openPost.comments.map((c, idx) => (
                  <li key={`${idx}-${c}`} className="rounded-md bg-neutral-100 px-2.5 py-1 text-[11.5px] text-neutral-800">
                    {c}
                  </li>
                ))
              )}
            </ul>
          </div>
        ) : (
          <div
            ref={listRef}
            onScroll={(e) => setScrollTop(Math.round(e.currentTarget.scrollTop))}
            className="h-[220px] divide-y divide-neutral-100 overflow-y-auto px-3.5"
          >
            {posts.map((p) => (
              <div key={p.id} className="flex items-baseline justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-neutral-900">{p.author}</p>
                  <p className="truncate text-[11.5px] text-neutral-500">{p.body}</p>
                </div>
                <Action quiet onClick={() => setOpenId(p.id)} className="shrink-0">
                  {p.comments.length > 0 ? `${p.comments.length} comments` : "Open"} →
                </Action>
              </div>
            ))}
          </div>
        )}
      </Surface>

      <div className="mt-3 flex items-baseline justify-between gap-3 text-[12px] text-neutral-500">
        <span>{strategy === "inplace" ? "Closes thread and updates only that post in place." : "Reloading the whole feed resets scroll back to 0 px."}</span>
        <span className="shrink-0 font-mono text-[11px] tabular-nums">scroll: {scrollTop}px</span>
      </div>
    </>
  );
}

/* ---------- 9. blocking ---------- */

const PEOPLE = ["You", "Mona", "Omar"] as const;
type Person = (typeof PEOPLE)[number];
const FEED: { author: Person; body: string }[] = [
  { author: "Omar", body: "New personal best on the bar today." },
  { author: "You", body: "Rest day. Finally." },
  { author: "Mona", body: "Who is training Friday morning?" },
  { author: "Omar", body: "Selling my old rings, message me." },
  { author: "You", body: "First muscle-up, on video." },
  { author: "Mona", body: "Shoulder mobility, ten minutes a day." },
];

function BlocksDemo() {
  const [viewer, setViewer] = useState<Person>("You");
  const [blocks, setBlocks] = useState<string[]>([]);

  const hidden = (author: Person) => blocks.includes(`${viewer}>${author}`) || blocks.includes(`${author}>${viewer}`);
  const mine = blocks.filter((b) => b.startsWith(`${viewer}>`)).map((b) => b.split(">")[1] as Person);
  const feed = FEED.filter((post) => !hidden(post.author));

  return (
    <>
      <Tabs
        label="View feed as"
        value={viewer}
        onChange={setViewer}
        options={PEOPLE.map((person) => ({ id: person, label: `View as ${person}` }))}
      />

      <Surface className="mt-3 p-0">
        <ul className="min-h-[228px] divide-y divide-neutral-200/80 px-3.5">
          <AnimatePresence initial={false}>
            {feed.map((post) => (
              <motion.li
                key={post.body}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="flex items-start justify-between gap-3 py-2.5"
              >
                <p className="min-w-0 text-[12.5px]">
                  <span className="font-medium text-neutral-900">{post.author === viewer ? `${post.author} (this person)` : post.author}</span>
                  <span className="block text-neutral-500">{post.body}</span>
                </p>
                {post.author !== viewer && (
                  <Action quiet onClick={() => setBlocks((b) => [...b, `${viewer}>${post.author}`])} className="shrink-0 hover:text-[#e3342a]">
                    Block
                  </Action>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </Surface>

      <p aria-live="polite" className="mt-3 flex flex-wrap items-baseline gap-x-2 text-[12px] text-neutral-500">
        <span>
          {feed.length} of {FEED.length} posts. {mine.length === 0 ? `${viewer} has blocked nobody.` : `${viewer} blocked:`}
        </span>
        {mine.map((person) => (
          <Action key={person} onClick={() => setBlocks((b) => b.filter((x) => x !== `${viewer}>${person}`))}>
            {person} (undo)
          </Action>
        ))}
      </p>
    </>
  );
}

/* ---------- 10. photos ---------- */

interface Photo {
  name: string;
  before: Segment[];
  bytesBefore: number;
  after: Segment[];
  bytesAfter: number;
  url: string;
}

/** A small JPEG drawn here, with a made-up location written into it the way a phone would. */
async function samplePhoto(): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, "#f6c98b");
  sky.addColorStop(1, "#c8553d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 480, 320);
  ctx.fillStyle = "#3a2a25";
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(150, 170);
  ctx.lineTo(260, 250);
  ctx.lineTo(360, 140);
  ctx.lineTo(480, 320);
  ctx.fill();

  const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), "image/jpeg", 0.85));
  const jpeg = new Uint8Array(await blob.arrayBuffer());

  const note = "Exif\0\0GPSLatitude 30.0444 N  GPSLongitude 31.2357 E  Model Phone  DateTime 2026:11:16 09:12:40".padEnd(640, " ");
  const segment = new Uint8Array(4 + note.length);
  segment.set([0xff, 0xe1, ((note.length + 2) >> 8) & 0xff, (note.length + 2) & 0xff]);
  for (let i = 0; i < note.length; i++) segment[4 + i] = note.charCodeAt(i);

  const out = new Uint8Array(jpeg.length + segment.length);
  out.set(jpeg.subarray(0, 2));
  out.set(segment, 2);
  out.set(jpeg.subarray(2), 2 + segment.length);
  return out;
}

function PhotosDemo() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [note, setNote] = useState("");
  const url = useRef<string | null>(null);

  const read = (name: string, bytes: Uint8Array) => {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      setNote("That is not a JPEG. Phone cameras save JPEG or HEIC; this guide handles JPEG.");
      return;
    }
    const clean = stripExif(bytes);
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = URL.createObjectURL(new Blob([clean as BlobPart], { type: "image/jpeg" }));
    setNote("");
    setPhoto({ name, before: hiddenSegments(bytes), bytesBefore: bytes.length, after: hiddenSegments(clean), bytesAfter: clean.length, url: url.current });
  };

  useEffect(() => {
    let cancelled = false;
    void samplePhoto().then((bytes) => {
      if (!cancelled) read("sample.jpg", bytes);
    });
    return () => {
      cancelled = true;
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, []);

  const list = (segments: Segment[]) =>
    segments.length === 0 ? (
      <p className="text-emerald-700">Nothing hidden.</p>
    ) : (
      <ul>
        {segments.map((s, i) => (
          <li key={i} className="flex justify-between text-red-700">
            <span>{s.name}</span>
            <span className="tabular-nums">{num(s.bytes)} bytes</span>
          </li>
        ))}
      </ul>
    );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="cursor-pointer text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em] text-neutral-900 underline underline-offset-4 transition-colors hover:text-neutral-500">
          Upload JPEG ↗
          <input
            type="file"
            accept="image/jpeg"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) read(file.name, new Uint8Array(await file.arrayBuffer()));
            }}
          />
        </label>
        <Action quiet onClick={async () => read("sample.jpg", await samplePhoto())}>
          Reload sample
        </Action>
      </div>
      {note && <p className="mt-3 text-[12px] text-red-700">{note}</p>}

      {photo ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Surface>
              <p className={`${label} text-neutral-500`}>Before · {num(photo.bytesBefore)} bytes</p>
              <div className="mt-1.5 font-mono text-[11.5px]">{list(photo.before)}</div>
            </Surface>
            <Surface>
              <p className={`${label} text-neutral-500`}>After · {num(photo.bytesAfter)} bytes</p>
              <div className="mt-1.5 font-mono text-[11.5px]">{list(photo.after)}</div>
            </Surface>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={`${photo.name} after the hidden data was removed`} className="mt-3 max-h-[200px] w-full rounded-xl border border-neutral-200/80 bg-white object-contain" />
          <p className="mt-3 text-[12px] text-neutral-500">Drawn from the cleaned file in your browser. Pixels stay identical; hidden EXIF is gone.</p>
        </motion.div>
      ) : (
        <div className="mt-3 h-[240px] animate-pulse rounded-xl bg-neutral-200/70" />
      )}
    </>
  );
}

/* ---------- 11. no live connection ---------- */

function Slider({ label: text, value, onChange, min, max, show }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; show: string }) {
  return (
    <label className="block">
      <span className={`flex justify-between text-neutral-500 ${label}`}>
        <span>{text}</span>
        <span className="tabular-nums text-neutral-900">{show}</span>
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1.5 w-full cursor-pointer accent-neutral-900" />
    </label>
  );
}

function QuietDemo() {
  const [power, setPower] = useState(30);
  const [posts, setPosts] = useState(30);
  const [pulls, setPulls] = useState(4);
  const apps = Math.round(10 ** (power / 10) / 10) * 10;
  const live = apps * posts;
  const quiet = apps * pulls;
  const worst = Math.max(live, quiet);

  return (
    <>
      <div className="space-y-3">
        <Slider label="Apps open at the same time" value={power} onChange={setPower} min={20} max={50} show={num(apps)} />
        <Slider label="New posts an hour" value={posts} onChange={setPosts} min={1} max={300} show={num(posts)} />
        <Slider label="Times a person refreshes an hour" value={pulls} onChange={setPulls} min={1} max={20} show={num(pulls)} />
      </div>

      <div className="mt-4 space-y-2">
        {[
          { name: "Live feed", sub: "every post sent to every open app", value: live, unit: "events an hour" },
          { name: "Quiet feed", sub: "one request when someone looks", value: quiet, unit: "requests an hour" },
        ].map((row) => (
          <Surface key={row.name}>
            <p className="flex items-baseline justify-between gap-3">
              <span className={`${label} text-neutral-900`}>{row.name}</span>
              <span className="text-[18px] tabular-nums tracking-[-0.01em]">{num(row.value)}</span>
            </p>
            <p className="flex justify-between gap-3 text-[12px] text-neutral-500">
              <span>{row.sub}</span>
              <span>{row.unit}</span>
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-neutral-100">
              <motion.div
                className="h-full rounded-full bg-neutral-900"
                animate={{ width: `${Math.max(1, (row.value / worst) * 100)}%` }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </Surface>
        ))}
      </div>

      <p aria-live="polite" className="mt-3 text-[12px] text-neutral-500">
        {live > quiet
          ? `Live costs ${(live / quiet).toFixed(1)} times more here, and it grows with every post anyone writes.`
          : `With this few posts live is the smaller number. It still holds ${num(apps)} connections open, and it grows with every post.`}
      </p>
    </>
  );
}

/* ---------- 12. ui cards, skeletons & offline ---------- */

const CARD_POSTS = [
  { id: "c1", author: "Mona", body: "Weighted dips: 5 sets × 5 reps.", count: 8 },
  { id: "c2", author: "Omar", body: "Morning run along the Nile.", count: 14 },
];

function UiCardsDemo() {
  const [state, setState] = useState<"loaded" | "skeleton" | "offline">("loaded");
  const [liked, setLiked] = useState<Record<string, boolean>>({ c1: false, c2: true });
  const [renders, setRenders] = useState<Record<string, number>>({ list: 1, c1: 1, c2: 1 });

  const tapHeart = (id: string) => {
    setLiked((prev) => ({ ...prev, [id]: !prev[id] }));
    setRenders((prev) => ({ ...prev, [id]: prev[id] + 1 }));
  };

  return (
    <>
      <Tabs
        label="Feed state"
        value={state}
        onChange={setState}
        options={[
          { id: "loaded", label: "Loaded" },
          { id: "skeleton", label: "Skeleton" },
          { id: "offline", label: "Offline snapshot" },
        ]}
      />

      <Surface className="mt-3">
        {state === "offline" && (
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-neutral-200 pb-2 text-[11.5px] text-neutral-600">
            <span>Offline. Showing posts saved at 09:12.</span>
            <Action onClick={() => setState("loaded")}>Try again</Action>
          </div>
        )}

        {state === "skeleton" ? (
          <div className="divide-y divide-neutral-100">
            {[0, 1].map((i) => (
              <div key={i} className="animate-pulse py-3 first:pt-0 last:pb-0">
                <div className="h-3 w-20 rounded bg-neutral-200" />
                <div className="mt-2 h-3 w-4/5 rounded bg-neutral-100" />
                <div className="mt-2.5 flex gap-4">
                  <div className="h-2.5 w-8 rounded bg-neutral-100" />
                  <div className="h-2.5 w-10 rounded bg-neutral-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {CARD_POSTS.map((p) => {
              const on = liked[p.id];
              const count = p.count + (p.id === "c1" ? (on ? 1 : 0) : on ? 0 : -1);
              return (
                <div key={p.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-[12px] font-medium text-neutral-900">{p.author}</p>
                  <p className="mt-0.5 text-[12px] text-neutral-600">{p.body}</p>
                  <div className="mt-2 flex items-center justify-between text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => tapHeart(p.id)}
                      aria-pressed={on}
                      className="inline-flex cursor-pointer items-center gap-1.5 tabular-nums text-neutral-700"
                    >
                      <span className={on ? "text-[#e3342a]" : "text-neutral-300"}>♥</span>
                      {count}
                    </button>
                    <span className="font-mono text-[10.5px] text-neutral-400">PostLikeButton renders: {renders[p.id]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Surface>

      <p className="mt-3 font-mono text-[11px] text-neutral-500">
        Feed list renders: {renders.list} · Only the tapped PostLikeButton re-renders.
      </p>
    </>
  );
}

/* ---------- 13. full community screen ---------- */

interface MiniPost {
  id: string;
  author: string;
  mine: boolean;
  body: string;
  likedByMe: boolean;
  likeCount: number;
  comments: string[];
}

const MINI_POSTS: MiniPost[] = [
  { id: "m1", author: "Mona", mine: false, body: "Morning mobility before work.", likedByMe: true, likeCount: 9, comments: ["Needed this reminder."] },
  { id: "m2", author: "Omar", mine: false, body: "Ten clean bar muscle-ups today.", likedByMe: false, likeCount: 15, comments: [] },
  { id: "m3", author: "You", mine: true, body: "First session back after travel.", likedByMe: false, likeCount: 4, comments: [] },
];

function createMiniLikes(initial: MiniPost[]) {
  const truth = new Map<string, { likedByMe: boolean; likeVersion: number; likeCount: number }>();
  initial.forEach((p) => truth.set(p.id, { likedByMe: p.likedByMe, likeVersion: 1, likeCount: p.likeCount }));
  return new LikeController(async (postId, liked) => {
    const cur = truth.get(postId) ?? { likedByMe: false, likeVersion: 0, likeCount: 0 };
    const next = {
      likedByMe: liked,
      likeVersion: cur.likeVersion + 1,
      likeCount: cur.likedByMe === liked ? cur.likeCount : cur.likeCount + (liked ? 1 : -1),
    };
    truth.set(postId, next);
    return next;
  });
}

function UiScreenDemo() {
  const [tab, setTab] = useState<"posts" | "liked">("posts");
  const [posts, setPosts] = useState<MiniPost[]>(MINI_POSTS);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [reported, setReported] = useState<string[]>([]);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [, bump] = useState(0);
  const [likes] = useState(() => createMiniLikes(MINI_POSTS));

  useEffect(() => likes.subscribe(() => bump((n) => n + 1)), [likes]);

  const visible = posts.filter((p) => !blocked.includes(p.author) && (tab === "posts" || likes.liked(p)));
  const activeThread = posts.find((p) => p.id === openId) ?? null;

  const publish = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setPosts((prev) => [
      { id: `you-${Date.now()}`, author: "You", mine: true, body: text, likedByMe: false, likeCount: 0, comments: [] },
      ...prev,
    ]);
    setDraft("");
    setComposing(false);
    setTab("posts");
  };

  const sendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !reply.trim()) return;
    const text = reply.trim();
    setPosts((prev) => prev.map((p) => (p.id === activeThread.id ? { ...p, comments: [text, ...p.comments] } : p)));
    setReply("");
  };

  return (
    <Surface className="p-4">
      <Tabs
        label="Mini Community"
        value={tab}
        onChange={setTab}
        options={[
          { id: "posts", label: "Posts" },
          { id: "liked", label: "Liked" },
        ]}
        right={
          <Action onClick={() => setComposing((v) => !v)}>{composing ? "Close" : "+ New post"}</Action>
        }
      />

      {composing && (
        <form onSubmit={publish} className="mt-3 border-b border-neutral-200 pb-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            placeholder="Share a session…"
            className="w-full resize-none border-0 border-b border-neutral-300 bg-transparent pb-1.5 text-[12.5px] outline-none focus:border-neutral-900"
          />
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span className="tabular-nums text-neutral-400">{draft.trim().length} / 2,000</span>
            <button
              type="submit"
              disabled={!draft.trim()}
              className="cursor-pointer font-medium uppercase tracking-[0.01em] text-neutral-900 underline underline-offset-4 disabled:opacity-40"
            >
              Publish →
            </button>
          </div>
        </form>
      )}

      {activeThread ? (
        <div className="mt-3">
          <div className="flex items-baseline justify-between border-b border-neutral-100 pb-2">
            <span className="font-medium text-neutral-900">{activeThread.author}</span>
            <Action onClick={() => setOpenId(null)}>Done ←</Action>
          </div>
          <p className="mt-2 text-[12.5px] text-neutral-800">{activeThread.body}</p>
          <form onSubmit={sendReply} className="mt-3 flex items-baseline gap-2 border-b border-neutral-200 pb-2">
            <input
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Write a comment…"
              className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
            />
            <button
              type="submit"
              disabled={!reply.trim()}
              className="cursor-pointer text-[11px] font-medium uppercase tracking-[0.01em] text-neutral-900 underline underline-offset-4 disabled:opacity-40"
            >
              Reply →
            </button>
          </form>
          <ul className="mt-2 space-y-1.5">
            {activeThread.comments.map((c, i) => (
              <li key={i} className="rounded bg-neutral-100 px-2.5 py-1 text-[11.5px] text-neutral-800">
                {c}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="mt-1 min-h-[192px] divide-y divide-neutral-100">
          {visible.length === 0 ? (
            <li className="py-10 text-center text-[12px] text-neutral-400">{tab === "liked" ? "Tap a heart on Posts to see it here." : "No posts visible."}</li>
          ) : (
            visible.map((p) => {
              const liked = likes.liked(p);
              const count = likes.count(p);
              return (
                <li key={p.id} className="py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12px] font-medium text-neutral-900">{p.author}</span>
                    <div className="flex items-center gap-3">
                      {p.mine ? (
                        <Action quiet onClick={() => setPosts((prev) => prev.filter((item) => item.id !== p.id))} className="hover:text-[#e3342a]">
                          Delete
                        </Action>
                      ) : (
                        <>
                          <Action quiet onClick={() => setReported((r) => (r.includes(p.id) ? r : [...r, p.id]))}>
                            {reported.includes(p.id) ? "Reported" : "Report"}
                          </Action>
                          <Action quiet onClick={() => setBlocked((b) => [...b, p.author])} className="hover:text-[#e3342a]">
                            Block
                          </Action>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[12px] text-neutral-700">{p.body}</p>
                  <div className="mt-2 flex items-center gap-5 text-[11.5px] text-neutral-500">
                    <button
                      type="button"
                      onClick={() => void likes.tap(p)}
                      aria-pressed={liked}
                      className="inline-flex cursor-pointer items-center gap-1 tabular-nums"
                    >
                      <span className={liked ? "text-[#e3342a]" : "text-neutral-300"}>♥</span>
                      {count}
                    </button>
                    <Action quiet onClick={() => setOpenId(p.id)}>
                      {p.comments.length > 0 ? `${p.comments.length} comments` : "Comment"}
                    </Action>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      )}
    </Surface>
  );
}

/* ---------- 14. prove it ---------- */

const MEASURED = [
  { name: "A page of the feed", ms: 0.3, good: true },
  { name: "A page 50,000 posts deep, by cursor", ms: 0.3, good: true },
  { name: "The same deep page, by page number", ms: 3.4 },
  { name: "Deleted check wrapped inside an OR", ms: 5.2 },
  { name: "Without the “my likes” index", ms: 13.2 },
];
const PASSES = [
  "direct read of posts is refused",
  "two pages, forty different posts",
  "a like delivered twice counts once, and Liked tab stays exact",
  "comments page newest first and get_post refreshes in place",
  "the eleventh post in an hour is refused",
  "a blocked person is gone from the feed",
  "moderation actions leave an audit_log trace",
];

function ProveDemo() {
  const [shown, setShown] = useState(0);
  const [runId, setRunId] = useState(0);
  const worst = Math.max(...MEASURED.map((m) => m.ms));

  useEffect(() => {
    let count = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      count += 1;
      setShown(count);
      if (count < PASSES.length) timer = setTimeout(step, 190);
    };
    timer = setTimeout(step, 150);
    return () => clearTimeout(timer);
  }, [runId]);

  const replay = () => {
    setShown(0);
    setRunId((r) => r + 1);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className={`${label} text-neutral-500`}>{shown < PASSES.length ? "Running checks…" : `${PASSES.length} of ${PASSES.length} checks passed`}</p>
        <Action quiet onClick={replay}>
          Replay ↻
        </Action>
      </div>

      <Log lines={PASSES.slice(0, shown).map((text) => ({ text: `ok   ${text}`, ok: true }))} empty="Running psql against 100,000 posts…" />

      <p className={`${label} mt-5 text-neutral-500`}>Time for one page, on 100,000 posts</p>
      <ul key={runId} className="mt-2 space-y-2">
        {MEASURED.map((m, i) => (
          <li key={m.name}>
            <p className="flex justify-between gap-3 text-[12px]">
              <span>{m.name}</span>
              <span className="shrink-0 tabular-nums text-neutral-600">{m.ms.toFixed(1)} ms</span>
            </p>
            <div className="mt-1 h-1.5 rounded-full bg-neutral-200/80">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(1.5, (m.ms / worst) * 100)}%` }}
                transition={{ duration: 0.45, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
                className={cn("h-full rounded-full", m.good ? "bg-emerald-600" : "bg-[#e3342a]")}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] text-neutral-500">The last bar is a real one: the first run of this file found the feed reading every like to answer “did I like it”. One index fixed it.</p>
    </>
  );
}

const DEMOS: Record<string, ComponentType<DemoProps>> = {
  folders: FoldersDemo,
  tables: TablesDemo,
  "one-trip": TripsDemo,
  cursor: CursorDemo,
  likes: LikesDemo,
  "liked-tab": LikedDemo,
  posts: PostsDemo,
  comments: CommentsDemo,
  blocks: BlocksDemo,
  photos: PhotosDemo,
  quiet: QuietDemo,
  "ui-cards": UiCardsDemo,
  "ui-screen": UiScreenDemo,
  prove: ProveDemo,
};
