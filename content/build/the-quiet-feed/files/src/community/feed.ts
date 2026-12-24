// feed.ts
// The feed's state: the first page, more pages, offline cache, in-place
// single-post refresh, and when to reload. No socket anywhere in this file.

import { cursorOf, feedPage, getPost, type Cursor, type Post } from "./api";
import { loadSavedFeed, saveFeedPage } from "./saved-feed";

export class Feed {
  posts: Post[] = [];
  loading = false;
  /** False once a page comes back short: there is nothing older. */
  hasMore = true;
  /** Set when a refresh fails. The posts already on screen stay. */
  error: string | null = null;
  /** Non-null while showing posts loaded from the device cache. */
  savedAt: string | null = null;

  private next: Cursor | undefined;
  /** Goes up on every refresh, so a slow old answer can be recognised. */
  private generation = 0;

  constructor(private onChange: () => void) {}

  /** Draw the last saved page immediately while the live refresh runs. */
  openSaved(userId: string): void {
    if (this.posts.length > 0) return;
    const saved = loadSavedFeed(userId);
    if (!saved || saved.posts.length === 0) return;
    this.posts = saved.posts;
    this.savedAt = saved.savedAt;
    this.next = cursorOf(saved.posts[saved.posts.length - 1]);
    this.hasMore = saved.posts.length === 20;
    this.onChange();
  }

  /** The newest page. Call on open, on pull-down, and on return to the app. */
  async refresh(userId?: string): Promise<void> {
    const generation = ++this.generation;
    this.loading = true;
    this.onChange();

    try {
      const page = await feedPage();
      if (generation !== this.generation) return; // a newer refresh won
      this.posts = page;
      this.next = page.length ? cursorOf(page[page.length - 1]) : undefined;
      this.hasMore = page.length === 20;
      this.error = null;
      this.savedAt = null;
      if (userId) saveFeedPage(userId, page);
    } catch (error) {
      if (generation !== this.generation) return;
      this.error = error instanceof Error ? error.message : String(error);
    } finally {
      if (generation === this.generation) {
        this.loading = false;
        this.onChange();
      }
    }
  }

  /** The next page down. Call when the reader nears the bottom. */
  async loadMore(): Promise<void> {
    if (this.loading || !this.hasMore || !this.next) return;
    const generation = this.generation;
    this.loading = true;
    this.onChange();

    try {
      const page = await feedPage(this.next);
      if (generation !== this.generation) return; // refreshed meanwhile
      const seen = new Set(this.posts.map((post) => post.id));
      this.posts = [...this.posts, ...page.filter((post) => !seen.has(post.id))];
      // The cursor comes from the last row RECEIVED, not the last row shown.
      if (page.length) this.next = cursorOf(page[page.length - 1]);
      this.hasMore = page.length === 20;
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    } finally {
      if (generation === this.generation) {
        this.loading = false;
        this.onChange();
      }
    }
  }

  /** Re-read one post after closing its thread so scroll position never resets. */
  async refreshOne(postId: string): Promise<void> {
    try {
      const fresh = await getPost(postId);
      if (!fresh) {
        this.removePost(postId);
        return;
      }
      const exists = this.posts.some((post) => post.id === postId);
      if (!exists) return;
      this.posts = this.posts.map((post) => (post.id === postId ? fresh : post));
      this.onChange();
    } catch {
      // Keep the copy already on screen if the single-post check fails.
    }
  }

  removePost(postId: string): void {
    this.posts = this.posts.filter((post) => post.id !== postId);
    this.onChange();
  }

  removeAuthor(authorId: string): void {
    this.posts = this.posts.filter((post) => post.authorId !== authorId);
    this.onChange();
  }

  /**
   * Refresh when the person comes back to the tab or the app. They are
   * already looking, and it costs one request. Returns a function that
   * stops listening.
   */
  watchReturn(userId?: string): () => void {
    const onVisible = () => {
      if (document.visibilityState === "visible") void this.refresh(userId);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }
}
