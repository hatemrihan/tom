// saved-feed.ts
// Keeps the newest page on the device, per account, so the feed opens right
// away when offline instead of showing a blank error screen.

import type { Post } from "./api";

export interface SavedFeedSnapshot {
  posts: Post[];
  savedAt: string;
}

const keyFor = (userId: string) => `community:saved-feed:${userId}`;

export function saveFeedPage(userId: string, posts: Post[]): void {
  if (!userId || typeof window === "undefined") return;
  try {
    const snapshot: SavedFeedSnapshot = {
      posts: posts.slice(0, 20),
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(keyFor(userId), JSON.stringify(snapshot));
  } catch {
    // Storage quota or private mode: never block the live feed.
  }
}

export function loadSavedFeed(userId: string): SavedFeedSnapshot | null {
  if (!userId || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(keyFor(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedFeedSnapshot>;
    if (!Array.isArray(parsed.posts) || typeof parsed.savedAt !== "string") return null;
    return { posts: parsed.posts, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}

/** Call on sign-out so the next person on this phone sees only their own cache. */
export function clearSavedFeed(userId: string): void {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(keyFor(userId));
  } catch {}
}
