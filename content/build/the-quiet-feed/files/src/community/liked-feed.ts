// liked-feed.ts
// The Liked tab: its own list ordered by when you liked each post, using its
// own (likedAt, id) cursor. Unliking removes the card once the server accepts.

import { getPost, likedCursorOf, likedPage, type LikedCursor, type LikedPost } from "./api";

export class LikedFeed {
  posts: LikedPost[] = [];
  loading = false;
  hasMore = true;
  error: string | null = null;

  private next: LikedCursor | undefined;
  private generation = 0;

  constructor(private onChange: () => void) {}

  async refresh(): Promise<void> {
    const generation = ++this.generation;
    this.loading = true;
    this.onChange();

    try {
      const page = await likedPage();
      if (generation !== this.generation) return;
      this.posts = page;
      this.next = page.length ? likedCursorOf(page[page.length - 1]) : undefined;
      this.hasMore = page.length === 20;
      this.error = null;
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

  async loadMore(): Promise<void> {
    if (this.loading || !this.hasMore || !this.next) return;
    const generation = this.generation;
    this.loading = true;
    this.onChange();

    try {
      const page = await likedPage(this.next);
      if (generation !== this.generation) return;
      const seen = new Set(this.posts.map((post) => post.id));
      this.posts = [...this.posts, ...page.filter((post) => !seen.has(post.id))];
      if (page.length) this.next = likedCursorOf(page[page.length - 1]);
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

  removeUnliked(postId: string): void {
    this.posts = this.posts.filter((post) => post.id !== postId);
    this.onChange();
  }

  removeAuthor(authorId: string): void {
    this.posts = this.posts.filter((post) => post.authorId !== authorId);
    this.onChange();
  }

  async refreshOne(postId: string): Promise<void> {
    try {
      const fresh = await getPost(postId);
      if (!fresh || !fresh.likedByMe) {
        this.removeUnliked(postId);
        return;
      }
      this.posts = this.posts.map((post) =>
        post.id === postId ? { ...fresh, likedAt: post.likedAt } : post,
      );
      this.onChange();
    } catch {}
  }
}
