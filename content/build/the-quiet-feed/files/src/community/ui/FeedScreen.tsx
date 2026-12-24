// FeedScreen.tsx
// The complete Community screen: Posts and Liked tabs, offline snapshot,
// compose drawer, and a post detail thread that refreshes only that post
// when closed so scroll position never jumps.

"use client";

import { useEffect, useState } from "react";
import {
  commentsPage,
  createComment,
  cursorOf,
  setPostLike,
  type Comment,
  type Post,
} from "../api";
import { Feed } from "../feed";
import { LikeController } from "../like-controller";
import { LikedFeed } from "../liked-feed";
import { ComposeModal } from "./ComposeModal";
import { ContentMenu } from "./ContentMenu";
import { FeedSkeleton, OfflineNote } from "./FeedSkeleton";
import { PostCard } from "./PostCard";
import { SignedImage } from "./SignedImage";

export function FeedScreen({ viewerId }: { viewerId: string }) {
  const [tab, setTab] = useState<"posts" | "liked">("posts");
  const [composing, setComposing] = useState(false);
  const [openPost, setOpenPost] = useState<Post | null>(null);
  const [, bump] = useState(0);

  const [likes] = useState(() => new LikeController(setPostLike));
  const [feed] = useState(() => new Feed(() => bump((n) => n + 1)));
  const [likedFeed] = useState(() => new LikedFeed(() => bump((n) => n + 1)));

  useEffect(() => {
    feed.openSaved(viewerId);
    void feed.refresh(viewerId);
    return feed.watchReturn(viewerId);
  }, [feed, viewerId]);

  const switchTab = (next: "posts" | "liked") => {
    setTab(next);
    if (next === "liked" && likedFeed.posts.length === 0) {
      void likedFeed.refresh();
    }
  };

  const closeThread = (postId: string) => {
    setOpenPost(null);
    void feed.refreshOne(postId);
    if (tab === "liked") void likedFeed.refreshOne(postId);
  };

  const list = tab === "posts" ? feed.posts : likedFeed.posts;
  const activeState = tab === "posts" ? feed : likedFeed;

  return (
    <section className="mx-auto max-w-xl px-4 py-8">
      <header className="flex items-center justify-between border-b border-neutral-200 pb-3">
        <div role="tablist" className="flex items-center gap-6 text-xs font-medium uppercase tracking-wide">
          {(["posts", "liked"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => switchTab(t)}
              className={`cursor-pointer ${tab === t ? "text-neutral-900 underline underline-offset-8" : "text-neutral-400 hover:text-neutral-900"}`}
            >
              {t === "posts" ? "Posts" : "Liked"}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setComposing((v) => !v)}
          className="cursor-pointer text-xs font-medium uppercase tracking-wide text-neutral-900 underline underline-offset-4 hover:text-neutral-500"
        >
          {composing ? "Close" : "+ New post"}
        </button>
      </header>

      {composing && (
        <div className="mt-4">
          <ComposeModal
            onCancel={() => setComposing(false)}
            onCreated={() => {
              setComposing(false);
              setTab("posts");
              void feed.refresh(viewerId);
            }}
          />
        </div>
      )}

      <div className="mt-4">
        <OfflineNote
          savedAt={tab === "posts" ? feed.savedAt : null}
          error={activeState.error}
          onRetry={() => void (tab === "posts" ? feed.refresh(viewerId) : likedFeed.refresh())}
        />
      </div>

      {activeState.loading && list.length === 0 ? (
        <FeedSkeleton />
      ) : list.length === 0 ? (
        <p className="py-12 text-center text-sm text-neutral-500">
          {tab === "posts" ? "No posts yet." : "Nothing liked yet."}
        </p>
      ) : (
        <div className="divide-y divide-neutral-200">
          {list.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              viewerId={viewerId}
              likes={likes}
              onOpen={setOpenPost}
              onDeleted={(id) => {
                feed.removePost(id);
                likedFeed.removeUnliked(id);
              }}
              onBlocked={(authorId) => {
                feed.removeAuthor(authorId);
                likedFeed.removeAuthor(authorId);
              }}
              onLikeSettled={(postId, nowLiked) => {
                if (!nowLiked) likedFeed.removeUnliked(postId);
              }}
            />
          ))}
        </div>
      )}

      {activeState.hasMore && list.length > 0 && (
        <div className="mt-6 text-center">
          <button
            type="button"
            disabled={activeState.loading}
            onClick={() => void activeState.loadMore()}
            className="cursor-pointer text-xs font-medium uppercase tracking-wide text-neutral-700 underline underline-offset-4 hover:text-neutral-900 disabled:opacity-40"
          >
            {activeState.loading ? "Loading…" : "Load older posts"}
          </button>
        </div>
      )}

      {openPost && (
        <PostDetailSheet
          post={openPost}
          viewerId={viewerId}
          onClose={() => closeThread(openPost.id)}
        />
      )}
    </section>
  );
}

function PostDetailSheet({
  post,
  viewerId,
  onClose,
}: {
  post: Post;
  viewerId: string;
  onClose: () => void;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    commentsPage(post.id)
      .then((page) => {
        if (!active) return;
        setComments(page);
        setHasMore(page.length === 20);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load comments.");
      });
    return () => {
      active = false;
    };
  }, [post.id]);

  const loadOlder = async () => {
    if (loading || !hasMore || comments.length === 0) return;
    setLoading(true);
    try {
      const page = await commentsPage(post.id, cursorOf(comments[comments.length - 1]));
      setComments((prev) => [...prev, ...page]);
      setHasMore(page.length === 20);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load older comments.");
    } finally {
      setLoading(false);
    }
  };

  const submitComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setError(null);
    try {
      await createComment(post.id, draft);
      setDraft("");
      const fresh = await commentsPage(post.id);
      setComments(fresh);
      setHasMore(fresh.length === 20);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send comment.");
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
          <p className="text-sm font-medium text-neutral-900">{post.authorName}</p>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-xs text-neutral-500 underline underline-offset-4 hover:text-neutral-900"
          >
            Done
          </button>
        </div>

        <p className="mt-3 whitespace-pre-wrap text-sm text-neutral-800">{post.body}</p>
        {post.mediaPaths.length > 0 && (
          <div className="mt-3 grid gap-2">
            {post.mediaPaths.map((path) => (
              <SignedImage key={path} path={path} className="h-56 w-full bg-neutral-100" />
            ))}
          </div>
        )}

        <form onSubmit={submitComment} className="mt-5 flex items-baseline gap-3 border-b border-neutral-200 pb-3">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={600}
            placeholder="Write a comment…"
            className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="shrink-0 cursor-pointer text-xs font-medium uppercase tracking-wide text-neutral-900 underline underline-offset-4 disabled:opacity-40"
          >
            Reply →
          </button>
        </form>

        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <ul className="mt-4 divide-y divide-neutral-100">
          {comments.map((c) => (
            <li key={c.id} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-medium text-neutral-900">{c.authorName}</span>
                <ContentMenu
                  targetType="comment"
                  targetId={c.id}
                  authorId={c.authorId}
                  isMine={c.authorId === viewerId}
                  onDeleted={(id) => setComments((prev) => prev.filter((item) => item.id !== id))}
                  onBlocked={(authorId) => setComments((prev) => prev.filter((item) => item.authorId !== authorId))}
                />
              </div>
              <p className="mt-1 text-sm text-neutral-700">{c.body}</p>
            </li>
          ))}
        </ul>

        {hasMore && comments.length > 0 && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadOlder()}
            className="mt-3 cursor-pointer text-xs text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
          >
            {loading ? "Loading…" : "Load older comments"}
          </button>
        )}
      </div>
    </div>
  );
}
