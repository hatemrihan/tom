// like-controller.ts
// Owns every heart in the app. A post shows up in the feed, on its own
// screen and in other lists; they all ask this one object what to draw, so
// they cannot disagree.
//
// Three rules:
//   1. one request in the air per post, never two
//   2. the count drawn is the server's last answer plus at most one
//   3. a late answer never writes over a newer tap

export interface LikeAnswer {
  likedByMe: boolean;
  likeVersion: number;
  likeCount: number;
}

export interface Likeable {
  id: string;
  likedByMe: boolean;
  likeCount: number;
}

export type SendLike = (postId: string, liked: boolean) => Promise<LikeAnswer>;

export class LikeController {
  /** The last thing the server said about a post. */
  private truth = new Map<string, LikeAnswer>();
  /** What the person last asked for, until the server has answered it. */
  private wanted = new Map<string, boolean>();
  private inFlight = new Set<string>();
  private listeners = new Set<() => void>();

  /** Set when a request fails, so a screen can say why the heart went back. */
  lastError: string | null = null;

  constructor(private send: SendLike) {}

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private changed() {
    this.listeners.forEach((listener) => listener());
  }

  /** What the person asked for wins while it is in the air. */
  liked(post: Likeable): boolean {
    return this.wanted.get(post.id) ?? this.truth.get(post.id)?.likedByMe ?? post.likedByMe;
  }

  /** A base plus at most one. Never the last drawn number plus one. */
  count(post: Likeable): number {
    const truth = this.truth.get(post.id);
    const baseLiked = truth?.likedByMe ?? post.likedByMe;
    const baseCount = truth?.likeCount ?? post.likeCount;

    const wanted = this.wanted.get(post.id);
    if (wanted === undefined || wanted === baseLiked) return baseCount;
    return wanted ? baseCount + 1 : Math.max(0, baseCount - 1);
  }

  /** Somebody tapped the heart: draw now, send after. */
  async tap(post: Likeable): Promise<void> {
    this.wanted.set(post.id, !this.liked(post));
    this.changed();
    await this.flush(post);
  }

  private async flush(post: Likeable): Promise<void> {
    // Tapping again while a request is in the air does not send a second
    // one. It changes what will be asked for next.
    if (this.inFlight.has(post.id)) return;

    const wanted = this.wanted.get(post.id);
    if (wanted === undefined) return;

    // Tapped twice, back to where the server already is: nothing to send.
    const truth = this.truth.get(post.id);
    if (truth && truth.likedByMe === wanted) {
      this.wanted.delete(post.id);
      this.changed();
      return;
    }

    this.inFlight.add(post.id);
    try {
      const answer = await this.send(post.id, wanted);
      this.truth.set(post.id, answer);
      // Clear the wish only if nobody tapped again while we were waiting.
      if (this.wanted.get(post.id) === wanted) this.wanted.delete(post.id);
      this.lastError = null;
    } catch (error) {
      // A definite no. Drop the wish, so the heart goes back to the truth.
      this.wanted.delete(post.id);
      this.lastError = error instanceof Error ? error.message : String(error);
    } finally {
      this.inFlight.delete(post.id);
      this.changed();
    }

    // Somebody tapped again in the meantime: send where they ended up.
    if (this.wanted.has(post.id)) await this.flush(post);
  }

  /** Call on sign-out. Every entry here is about one specific person. */
  reset(): void {
    this.truth.clear();
    this.wanted.clear();
    this.inFlight.clear();
    this.lastError = null;
    this.changed();
  }
}
