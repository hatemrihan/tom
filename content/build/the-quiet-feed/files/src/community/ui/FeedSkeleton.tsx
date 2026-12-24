// FeedSkeleton.tsx
// Exact-shape placeholder rows while the first page loads, plus the quiet
// banner shown when offline or when a background refresh fails.

"use client";

export function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading feed" className="divide-y divide-neutral-200">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse py-5">
          <div className="flex items-center gap-3">
            <div className="h-3.5 w-24 rounded bg-neutral-200" />
            <div className="h-3 w-14 rounded bg-neutral-100" />
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-3.5 w-full rounded bg-neutral-100" />
            <div className="h-3.5 w-4/5 rounded bg-neutral-100" />
          </div>
          <div className="mt-4 flex gap-6">
            <div className="h-3 w-10 rounded bg-neutral-100" />
            <div className="h-3 w-10 rounded bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface OfflineNoteProps {
  savedAt: string | null;
  error: string | null;
  onRetry: () => void;
}

export function OfflineNote({ savedAt, error, onRetry }: OfflineNoteProps) {
  if (!savedAt && !error) return null;

  const message = savedAt
    ? `Offline. Showing posts saved at ${new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
    : "Could not refresh the feed.";

  return (
    <div
      role="status"
      className="mb-4 flex items-center justify-between gap-4 border-b border-neutral-200 pb-3 text-xs text-neutral-600"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 cursor-pointer font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-500"
      >
        Try again
      </button>
    </div>
  );
}
