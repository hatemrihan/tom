// ComposeModal.tsx
// New post composer: live 2,000-char counter (courtesy only; the database
// enforces the real limit), up to 4 photos stripped of EXIF before upload.

"use client";

import { useState } from "react";
import { createPost, uploadPhoto } from "../api";

interface ComposeModalProps {
  onCreated: () => void;
  onCancel: () => void;
}

const MAX_BODY = 2000;
const MAX_PHOTOS = 4;

export function ComposeModal({ onCreated, onCancel }: ComposeModalProps) {
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedLength = body.trim().length;
  const canSubmit = !busy && trimmedLength >= 1 && trimmedLength <= MAX_BODY;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setBusy(true);
    setError(null);
    try {
      const mediaPaths = await Promise.all(files.map(uploadPhoto));
      await createPost(body, mediaPaths);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish post.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-6 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-900">New post</p>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer text-xs text-neutral-500 underline underline-offset-4 hover:text-neutral-900"
        >
          Cancel
        </button>
      </div>

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        placeholder="Share a session…"
        className="mt-3 w-full resize-none border-0 border-b border-neutral-300 bg-transparent pb-2 text-sm text-neutral-900 outline-none focus:border-neutral-900"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <label className="cursor-pointer text-neutral-700 underline underline-offset-4 hover:text-neutral-900">
            Add photos ({files.length}/{MAX_PHOTOS})
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS);
                setFiles(picked);
              }}
            />
          </label>
          <span className={`tabular-nums ${trimmedLength > MAX_BODY ? "text-red-600" : "text-neutral-400"}`}>
            {trimmedLength} / {MAX_BODY}
          </span>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="cursor-pointer font-medium text-neutral-900 underline underline-offset-4 disabled:cursor-default disabled:opacity-40"
        >
          {busy ? "Publishing…" : "Publish →"}
        </button>
      </div>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </form>
  );
}
