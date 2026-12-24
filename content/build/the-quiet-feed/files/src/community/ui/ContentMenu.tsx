// ContentMenu.tsx
// One shared moderation menu for BOTH posts and comments. Keeping one menu
// prevents the report, block, and delete flows from drifting apart.

"use client";

import { useState } from "react";
import { blockPerson, deleteComment, deletePost, reportContent } from "../api";

interface ContentMenuProps {
  targetType: "post" | "comment";
  targetId: string;
  authorId: string;
  isMine: boolean;
  onDeleted?: (id: string) => void;
  onBlocked?: (authorId: string) => void;
}

export function ContentMenu({
  targetType,
  targetId,
  authorId,
  isMine,
  onDeleted,
  onBlocked,
}: ContentMenuProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      if (targetType === "post") await deletePost(targetId);
      else await deleteComment(targetId);
      onDeleted?.(targetId);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = async () => {
    setBusy(true);
    setError(null);
    try {
      await blockPerson(authorId);
      onBlocked?.(authorId);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not block.");
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async () => {
    setBusy(true);
    setError(null);
    try {
      await reportContent(targetType, targetId, "Inappropriate content");
      setReported(true);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send report.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`More actions for ${targetType}`}
        className="cursor-pointer px-1 text-xs text-neutral-400 underline-offset-4 hover:text-neutral-900 hover:underline"
      >
        {reported ? "Reported" : "•••"}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border border-neutral-200 bg-white py-1 text-xs shadow-sm"
        >
          {isMine ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="block w-full cursor-pointer px-3 py-1.5 text-left text-red-600 hover:bg-neutral-50 disabled:opacity-40"
            >
              Delete {targetType}
            </button>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                disabled={busy}
                onClick={() => void handleReport()}
                className="block w-full cursor-pointer px-3 py-1.5 text-left text-neutral-800 hover:bg-neutral-50 disabled:opacity-40"
              >
                Report {targetType}
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={busy}
                onClick={() => void handleBlock()}
                className="block w-full cursor-pointer px-3 py-1.5 text-left text-red-600 hover:bg-neutral-50 disabled:opacity-40"
              >
                Block author
              </button>
            </>
          )}
          {error && <p className="px-3 py-1 text-[11px] text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
