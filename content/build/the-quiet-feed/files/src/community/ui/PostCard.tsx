// PostCard.tsx
// Draws one post. Only PostLikeButton subscribes to LikeController, so
// tapping a heart never re-renders the rest of the feed.

"use client";

import { useSyncExternalStore } from "react";
import type { Post } from "../api";
import type { LikeController } from "../like-controller";
import { ContentMenu } from "./ContentMenu";
import { SignedImage } from "./SignedImage";

interface PostCardProps {
  post: Post;
  viewerId: string;
  likes: LikeController;
  onOpen: (post: Post) => void;
  onDeleted: (postId: string) => void;
  onBlocked: (authorId: string) => void;
  onLikeSettled?: (postId: string, liked: boolean) => void;
}

export function PostCard({
  post,
  viewerId,
  likes,
  onOpen,
  onDeleted,
  onBlocked,
  onLikeSettled,
}: PostCardProps) {
  return (
    <article className="py-5">
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span className="truncate text-sm font-medium text-neutral-900">{post.authorName}</span>
          <time dateTime={post.createdAt} className="shrink-0 text-xs text-neutral-400">
            {new Date(post.createdAt).toLocaleDateString()}
          </time>
        </div>

        <ContentMenu
          targetType="post"
          targetId={post.id}
          authorId={post.authorId}
          isMine={post.authorId === viewerId}
          onDeleted={onDeleted}
          onBlocked={onBlocked}
        />
      </div>

      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-800">{post.body}</p>

      {post.mediaPaths.length > 0 && (
        <div className={`mt-3 grid gap-2 ${post.mediaPaths.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
          {post.mediaPaths.map((path) => (
            <SignedImage key={path} path={path} className="h-52 w-full bg-neutral-100" />
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center gap-6 text-xs text-neutral-500">
        <PostLikeButton post={post} likes={likes} onSettled={onLikeSettled} />

        <button
          type="button"
          onClick={() => onOpen(post)}
          className="cursor-pointer underline-offset-4 hover:text-neutral-900 hover:underline"
        >
          {post.commentCount > 0 ? `${post.commentCount} comments` : "Comment"}
        </button>
      </div>
    </article>
  );
}

/** Isolated heart listener: only this tiny button re-renders on tap. */
function PostLikeButton({
  post,
  likes,
  onSettled,
}: {
  post: Post;
  likes: LikeController;
  onSettled?: (postId: string, liked: boolean) => void;
}) {
  const subscribe = (notify: () => void) => likes.subscribe(notify);
  const liked = useSyncExternalStore(subscribe, () => likes.liked(post), () => post.likedByMe);
  const count = useSyncExternalStore(subscribe, () => likes.count(post), () => post.likeCount);

  const handleTap = async () => {
    await likes.tap(post);
    onSettled?.(post.id, likes.liked(post));
  };

  return (
    <button
      type="button"
      onClick={() => void handleTap()}
      aria-pressed={liked}
      className="inline-flex cursor-pointer items-center gap-1.5 tabular-nums transition hover:text-neutral-900"
    >
      <span className={liked ? "text-red-600" : "text-neutral-300"}>♥</span>
      <span>{count > 0 ? count : "Like"}</span>
    </button>
  );
}
