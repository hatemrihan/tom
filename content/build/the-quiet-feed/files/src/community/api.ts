// api.ts
// Every network call the community makes. Nothing else touches Supabase.

import { createClient } from "@supabase/supabase-js";
import { stripExif } from "./strip-exif";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export interface Post {
  id: string;
  body: string;
  /** Kept as the exact text the database sent. See cursorOf. */
  createdAt: string;
  authorId: string;
  authorName: string;
  mediaPaths: string[];
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
}

export interface LikedPost extends Post {
  /** Kept as the exact text the database sent. See likedCursorOf. */
  likedAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface Cursor {
  createdAt: string;
  id: string;
}

export interface LikedCursor {
  likedAt: string;
  id: string;
}

export interface LikeAnswer {
  likedByMe: boolean;
  likeVersion: number;
  likeCount: number;
}

/**
 * Where the next page starts: the last row you were GIVEN.
 * Never turn createdAt into a Date and back. The database keeps
 * microseconds, a JavaScript Date keeps milliseconds, and the cursor would
 * land a little early or late and repeat or skip a post.
 */
export const cursorOf = (item: { createdAt: string; id: string }): Cursor => ({
  createdAt: item.createdAt,
  id: item.id,
});

export const likedCursorOf = (post: LikedPost): LikedCursor => ({
  likedAt: post.likedAt,
  id: post.id,
});

function toPost(row: Record<string, unknown>): Post {
  return {
    id: row.post_id as string,
    body: row.body as string,
    createdAt: row.created_at as string,
    authorId: row.author_id as string,
    authorName: row.author_name as string,
    mediaPaths: (row.media_paths as string[]) ?? [],
    likeCount: Number(row.like_count),
    commentCount: Number(row.comment_count),
    likedByMe: row.liked_by_me as boolean,
  };
}

/** One screen of the feed, in one request. */
export async function feedPage(before?: Cursor): Promise<Post[]> {
  const { data, error } = await supabase.rpc("get_feed_page", {
    p_before_created_at: before?.createdAt ?? null,
    p_before_id: before?.id ?? null,
  });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toPost);
}

/** The Liked tab: ordered by when YOU liked each post, never the feed filtered. */
export async function likedPage(before?: LikedCursor): Promise<LikedPost[]> {
  const { data, error } = await supabase.rpc("get_my_liked_posts", {
    p_before_liked_at: before?.likedAt ?? null,
    p_before_post_id: before?.id ?? null,
  });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row: Record<string, unknown>) => ({
    ...toPost(row),
    likedAt: row.liked_at as string,
  }));
}

/** Re-read one post in place when leaving a post thread. */
export async function getPost(postId: string): Promise<Post | null> {
  const { data, error } = await supabase.rpc("get_post", { p_post_id: postId });
  if (error) throw new Error(error.message);
  const row = (data as Record<string, unknown>[] | null)?.[0];
  return row ? toPost(row) : null;
}

/** Comments on one post, newest first so the cursor never drifts. */
export async function commentsPage(postId: string, before?: Cursor): Promise<Comment[]> {
  const { data, error } = await supabase.rpc("get_comments_page", {
    p_post_id: postId,
    p_before_created_at: before?.createdAt ?? null,
    p_before_id: before?.id ?? null,
  });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.comment_id as string,
    postId: row.post_id as string,
    authorId: row.author_id as string,
    authorName: row.author_name as string,
    body: row.body as string,
    createdAt: row.created_at as string,
  }));
}

/** "Make it liked" or "make it not liked". Safe to send twice. */
export async function setPostLike(postId: string, liked: boolean): Promise<LikeAnswer> {
  const { data, error } = await supabase
    .rpc("set_post_like", { p_post_id: postId, p_liked: liked })
    .single<{ liked_by_me: boolean; like_version: number; like_count: number }>();
  if (error) throw new Error(error.message);

  return {
    likedByMe: data.liked_by_me,
    likeVersion: Number(data.like_version),
    likeCount: Number(data.like_count),
  };
}

export async function createPost(body: string, mediaPaths: string[] = []): Promise<string> {
  const { data, error } = await supabase.rpc("create_post", {
    p_body: body,
    p_media_paths: mediaPaths,
  });
  // The message is the code the function raised: RATE_LIMITED, BODY_LENGTH…
  if (error) throw new Error(error.message);
  return data as string;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase.rpc("delete_post", { p_post_id: postId });
  if (error) throw new Error(error.message);
}

export async function createComment(postId: string, body: string): Promise<string> {
  const { data, error } = await supabase.rpc("create_comment", {
    p_post_id: postId,
    p_body: body,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase.rpc("delete_comment", { p_comment_id: commentId });
  if (error) throw new Error(error.message);
}

export async function blockPerson(blockedId: string): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("NOT_SIGNED_IN");

  const { error } = await supabase
    .from("blocks")
    .insert({ blocker_id: auth.user.id, blocked_id: blockedId });
  if (error && error.code !== "23505") throw new Error(error.message);
}

export async function unblockPerson(blockedId: string): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("NOT_SIGNED_IN");

  const { error } = await supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", auth.user.id)
    .eq("blocked_id", blockedId);
  if (error) throw new Error(error.message);
}

export async function reportContent(
  targetType: "post" | "comment",
  targetId: string,
  reason: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("report_content", {
    p_target_type: targetType,
    p_target_id: targetId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

/** Take the location out of a photo, upload it, and return its PATH. */
export async function uploadPhoto(file: File): Promise<string> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("NOT_SIGNED_IN");

  const clean = stripExif(new Uint8Array(await file.arrayBuffer()));
  const path = `${auth.user.id}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage
    .from("post-media")
    .upload(path, new Blob([clean as BlobPart], { type: "image/jpeg" }));
  if (error) throw new Error(error.message);
  return path;
}

// A signed link is made when someone looks, lasts an hour, and is reused for
// that hour. A new link on every render would defeat the CDN's cache.
const HOUR = 60 * 60;
const links = new Map<string, { url: string; expiresAt: number }>();

export async function signedUrl(path: string): Promise<string> {
  const kept = links.get(path);
  // A minute of margin, so a link never expires while a picture is loading.
  if (kept && kept.expiresAt - 60_000 > Date.now()) return kept.url;

  const { data, error } = await supabase.storage.from("post-media").createSignedUrl(path, HOUR);
  if (error) throw new Error(error.message);

  links.set(path, { url: data.signedUrl, expiresAt: Date.now() + HOUR * 1000 });
  return data.signedUrl;
}

/** Call on sign-out. The next person on this device must not inherit links. */
export const forgetLinks = () => links.clear();
