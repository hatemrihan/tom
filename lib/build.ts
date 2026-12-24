/**
 * Build Anything: guides that teach one thing by building it, a step at a
 * time. Add a guide here and it gets its own page and a row on
 * /build-anything.
 *
 * The code a reader copies is not written in this file. It lives as real
 * files under content/build/<slug>/files/, laid out exactly as the reader
 * should lay them out, so it can be type-checked and run. A step names the
 * files it adds; the page reads them from disk.
 */

export interface BuildLayerFile {
  path: string;
  /** One sentence telling the reader what this file owns before they copy it. */
  job: string;
}

export interface BuildLayer {
  name: string;
  folder: string;
  /** Why these files live together and stay separate from the other layers. */
  why: string;
  files: BuildLayerFile[];
}

export interface BuildStep {
  /** Also picks the live demo shown beside the step. */
  id: string;
  title: string;
  /** The question this step answers. */
  question: string;
  /** The answer, in plain words. Two or three sentences. */
  why: string;
  /** Typed into a terminal, if the step needs it. */
  command?: string;
  /** Paths under content/build/<slug>/files/, in the order to make them. */
  files: string[];
  /** The mistake this step is easiest to make. */
  trap?: string;
  /** One line telling the reader what to do with the demo. */
  tryIt: string;
}

export interface BuildNote {
  slug: string;
  name: string;
  /** What gets built, in one or two sentences. */
  description: string;
  /** The one sentence every step is tested against. */
  goal: string;
  /** How the goal is checked. Each one can fail. */
  tests: string[];
  /** What the reader should have before step one. */
  needs: string[];
  /** Architectural overview shown before step one so readers understand the layout first. */
  layers: BuildLayer[];
  steps: BuildStep[];
}

export const notes: BuildNote[] = [
  {
    slug: "the-quiet-feed",
    name: "The quiet feed",
    description:
      "Build a complete community feature — posts, photos, likes, Liked tab, comments, reporting, blocking, offline cache, and the React UI — on Postgres with Supabase and TypeScript. Fourteen steps across four layers. Every step explains why the file exists before giving you the code to copy and a working demo to test.",
    goal: "A feed that is still right on a bad phone network, and still cheap at a hundred thousand posts.",
    tests: [
      "A screen costs one trip to the server.",
      "A request can arrive twice and change nothing the second time.",
      "A rule lives where no caller can go around it.",
    ],
    needs: ["A Supabase project (the free plan is enough)", "Node 20 or newer", "A React + TypeScript app that signs people in"],
    layers: [
      {
        name: "Database",
        folder: "supabase/migrations/",
        why: "Every rule, limit, rate check, and privacy filter lives here. Tables are locked closed to clients; only named Postgres functions may read or write them, so old app versions and direct API callers obey the exact same rules.",
        files: [
          {
            path: "supabase/migrations/0001_tables.sql",
            job: "Creates all 8 tables (profiles, posts, post_media, comments, likes, blocks, reports, audit_log) and revokes every direct client privilege.",
          },
          {
            path: "supabase/migrations/0002_feed.sql",
            job: "Assembles a full screen of 20 posts in one round trip (get_feed_page) plus an in-place single-post refresh (get_post).",
          },
          {
            path: "supabase/migrations/0003_likes.sql",
            job: "Idempotent like door (set_post_like) that sets liked/unliked instead of toggling, preventing duplicate-delivery bugs.",
          },
          {
            path: "supabase/migrations/0004_liked.sql",
            job: "Dedicated Liked tab query (get_my_liked_posts) ordered by when you liked each post on its own keyset cursor.",
          },
          {
            path: "supabase/migrations/0005_posts.sql",
            job: "Single write door (create_post, delete_post) enforcing account status, character caps, own-folder media paths, 10/hour limits, and soft-deletes.",
          },
          {
            path: "supabase/migrations/0006_comments.sql",
            job: "Newest-first keyset-paged comments (get_comments_page), creation with 60/hour limit (create_comment), and soft-delete (delete_comment).",
          },
          {
            path: "supabase/migrations/0007_moderation.sql",
            job: "Block list RLS policy, unified post/comment reporting (report_content), and triggers that log every delete, report, and block to audit_log.",
          },
          {
            path: "supabase/migrations/0008_media.sql",
            job: "Private post-media storage bucket with folder-scoped upload policies so nobody can overwrite someone else's files or share permanent public URLs.",
          },
        ],
      },
      {
        name: "Client logic",
        folder: "src/community/",
        why: "Headless TypeScript state with zero UI framework imports. One file talks to Supabase (api.ts); the others manage keyset paging, offline caching, optimistic hearts, and JPEG metadata stripping so every screen agrees and can be tested without rendering UI.",
        files: [
          {
            path: "src/community/api.ts",
            job: "Every Supabase RPC, storage upload, and 1-hour signed URL cache in one file; nothing else in the feature touches the network.",
          },
          {
            path: "src/community/like-controller.ts",
            job: "Shared heart state across all screens: draws taps immediately, queues at most one in-flight request per post, and never drifts from server truth.",
          },
          {
            path: "src/community/strip-exif.ts",
            job: "Reads JPEG bytes in the browser and drops APP1–APP15 and COM metadata segments (GPS, phone model) before upload without re-compressing pixels.",
          },
          {
            path: "src/community/saved-feed.ts",
            job: "Stores and reads the newest 20 posts per user in localStorage so the feed opens immediately offline instead of blanking out.",
          },
          {
            path: "src/community/feed.ts",
            job: "Posts feed state: keyset cursor paging, pull-to-refresh, offline snapshot loading, in-place single-post refresh, and foreground return refresh.",
          },
          {
            path: "src/community/liked-feed.ts",
            job: "Liked tab state on its own (likedAt, id) cursor, removing cards automatically once an unlike is confirmed.",
          },
        ],
      },
      {
        name: "Interface",
        folder: "src/community/ui/",
        why: "Thin React components that bind to the client logic layer. Heavy operations — signing URLs once, isolating heart re-renders, sharing one moderation menu, and preserving scroll on thread close — are separated into focused components.",
        files: [
          {
            path: "src/community/ui/SignedImage.tsx",
            job: "Resolves private storage paths into cached 1-hour signed URLs once and shows a subtle placeholder until decoded.",
          },
          {
            path: "src/community/ui/FeedSkeleton.tsx",
            job: "Exact-shape loading placeholders (FeedSkeleton) plus the quiet OfflineNote banner for cached or failed refreshes.",
          },
          {
            path: "src/community/ui/ContentMenu.tsx",
            job: "One shared report, block, and delete menu for both posts and comments so moderation rules stay identical.",
          },
          {
            path: "src/community/ui/PostCard.tsx",
            job: "Renders a post and isolates heart updates inside PostLikeButton so tapping a like never re-renders the rest of the feed.",
          },
          {
            path: "src/community/ui/ComposeModal.tsx",
            job: "New post form with a courtesy 2,000-character counter and multi-photo upload stripped of EXIF on the device.",
          },
          {
            path: "src/community/ui/FeedScreen.tsx",
            job: "Ties together the Posts/Liked tabs, offline banner, composer, and post detail thread that refreshes only that post when closed.",
          },
        ],
      },
      {
        name: "Proof",
        folder: "supabase/tests/",
        why: "One transaction-wrapped Postgres script that seeds 100,000 posts, runs every check as an authenticated JWT user, prints query plans to catch slow scans, and rolls everything back cleanly.",
        files: [
          {
            path: "supabase/tests/feed_holds.sql",
            job: "Verifies table locks, keyset paging, idempotent likes, Liked tab behavior, comments, rate limits, blocks, audit logs, and 100k-row speed.",
          },
        ],
      },
    ],
    steps: [
      {
        id: "folders",
        title: "How it is organized",
        question: "Where does everything go, and why 21 files?",
        why: "A real community feature splits into four layers: 8 Postgres migrations for enforcement, 6 headless TypeScript modules for network and state, 6 React components for the UI, and 1 SQL proof script. Each file owns one job so you can trace any bug to one place.",
        command: "npx supabase init\nmkdir -p supabase/tests src/community/ui\nnpm install @supabase/supabase-js",
        files: [],
        tryIt: "These are all 21 files grouped by layer. Click any file to jump straight to the step that writes it.",
      },
      {
        id: "tables",
        title: "The tables, locked",
        question: "Where does a rule live so nobody can skip it?",
        why: "In the database, because every caller passes through it: your app, an old version of your app, and a stranger with your API key. All 8 tables — including reports and audit_log — are created closed with zero client grants. Every allowed action becomes a named function in the next steps.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0001_tables.sql"],
        trap: "Checking a limit in the app only. The app is the one caller an attacker does not have to use.",
        tryIt: "Send each request the way a signed-in app would, and read what the database answers.",
      },
      {
        id: "one-trip",
        title: "One trip per screen",
        question: "How many trips does one screen cost?",
        why: "One. Fetching twenty posts the obvious way means asking again for each post's author, photos, like count, comment count, and your own like: 101 requests. So get_feed_page assembles the whole screen in one call, alongside get_post for single-post refreshes.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0002_feed.sql"],
        trap: "Tidying the block check or the deleted check into a shared helper function. The database can no longer plan it as part of the query, and runs it once for every post in the table.",
        tryIt: "Set how far away the database is, then watch the request timeline run automatically.",
      },
      {
        id: "cursor",
        title: "Page by cursor & API",
        question: "How do you page a list people are posting into?",
        why: "Start from the last row you were given, never from a page number. While someone reads page one, new posts arrive at the top and push everything down, so \"page two\" repeats posts they already saw. api.ts puts every Supabase call in one place and keeps cursors as raw timestamp strings.",
        files: ["src/community/api.ts"],
        trap: "Turning the cursor's time into a JavaScript Date. The database keeps microseconds and a Date keeps milliseconds, so the cursor moves slightly and a post is repeated or lost.",
        tryIt: "Load a page, simulate someone posting at the top, and load the next page in both columns.",
      },
      {
        id: "likes",
        title: "A like that cannot lie",
        question: "What if the same tap arrives twice?",
        why: "Then nothing may happen the second time. On a weak connection a request is often delivered twice. If the request means \"flip the like\", two deliveries cancel out and the heart lies. So set_post_like sets an exact state, and LikeController keeps one request in flight per post.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0003_likes.sql", "src/community/like-controller.ts"],
        trap: "Adding one to the number on screen at every tap. It drifts. Draw the server's last answer plus at most one.",
        tryIt: "Switch network delivery to \"deliver twice\" and tap the heart. Then switch the mode to \"flip it\" and compare.",
      },
      {
        id: "liked-tab",
        title: "The Liked tab",
        question: "Why can't \"Liked\" just filter the feed?",
        why: "Two reasons. First, the order is different: a post written months ago and liked this morning belongs at the top of Liked. Second, filtering the feed only sees pages you already scrolled past. So get_my_liked_posts and LikedFeed page on their own (liked_at, post_id) cursor.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0004_liked.sql", "src/community/liked-feed.ts"],
        trap: "Writing feed.posts.filter(p => p.likedByMe). Anything older than the pages currently loaded disappears, and posts sort by publish time instead of when you liked them.",
        tryIt: "Like an old post, then open the Liked tab — it jumps to the top by when you liked it. Unlike it to watch the card leave.",
      },
      {
        id: "posts",
        title: "One door for writing",
        question: "Who decides a post is allowed?",
        why: "The same function that saves it. create_post checks the account is active, the body length, the photo count, that each photo lives in the author's own folder, and the 10-posts-per-hour limit. Any counter in the UI is just a courtesy.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0005_posts.sql"],
        trap: "Deleting the row when someone deletes a post. Mark is_deleted instead: a moderation report about that post may arrive tomorrow.",
        tryIt: "Post something, burst ten at once, and try an eleventh or an oversized draft.",
      },
      {
        id: "comments",
        title: "Comments & in-place refresh",
        question: "How do comments page, and what happens when you close a thread?",
        why: "Comments page newest-first using a (created_at, id) cursor so the list and its cursor stay aligned. When you close a post thread, the app calls get_post and updates that single post in place — avoiding a full feed reload that throws scrolled readers back to the top.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0006_comments.sql"],
        trap: "Reversing comments on the phone or refreshing the entire feed on close. Reversing fights the keyset cursor, and refreshing the feed throws a scrolled reader back to the top.",
        tryIt: "Open a post halfway down the feed, add a reply, and close it both ways to see your scroll position.",
      },
      {
        id: "blocks",
        title: "Blocking, reporting & audit",
        question: "How do moderation rules reach every screen and leave a trace?",
        why: "By living in the database queries and triggers. The moment a block row exists, feed, likes, Liked, and comments hide both users from each other everywhere. Reporting uses one door (report_content) for posts and comments, and triggers record deletes, reports, and blocks in audit_log.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0007_moderation.sql"],
        trap: "Filtering blocked people out in the app after the page arrives. A page of twenty shrinks unpredictably, and every new screen has to remember to do it.",
        tryIt: "Block Omar, then switch to Omar's view of the same feed.",
      },
      {
        id: "photos",
        title: "Photos that keep a secret",
        question: "What does a photo give away?",
        why: "Where it was taken. Phones write GPS coordinates and device info into JPEG APP segments, so strip-exif.ts cuts hidden segments out on the device before upload without touching pixels. The post-media bucket stays private, and signed links are minted on demand for one hour.",
        command: "npx supabase db push",
        files: ["supabase/migrations/0008_media.sql", "src/community/strip-exif.ts"],
        trap: "Saving a signed link in the database row. The row lasts for years while the link expires in an hour.",
        tryIt: "Inspect the sample JPEG below or upload one from your device. Everything runs locally in your browser.",
      },
      {
        id: "quiet",
        title: "No live connection & offline cache",
        question: "Who has to hear about a new post, and what opens offline?",
        why: "Nobody needs a live socket for a public feed: one post to 10,000 open apps is 10,000 billable events. Instead, feed.ts refreshes on pull-down and tab return, while saved-feed.ts caches the newest 20 posts per account so opening offline shows real posts instead of an error screen.",
        files: ["src/community/saved-feed.ts", "src/community/feed.ts"],
        trap: "Adding live updates because it feels modern, or showing an empty error screen when there is already a saved page on the phone.",
        tryIt: "Move the sliders to your own numbers and compare the monthly event load.",
      },
      {
        id: "ui-cards",
        title: "Posts, images & skeletons",
        question: "How do you draw a feed that never stutters or flashes?",
        why: "By isolating work to the smallest piece. PostLikeButton subscribes to LikeController so tapping a heart never re-renders the whole list; SignedImage caches signed URLs; ContentMenu handles report, block, and delete for posts and comments alike; and FeedSkeleton holds the exact card geometry while loading.",
        files: [
          "src/community/ui/SignedImage.tsx",
          "src/community/ui/FeedSkeleton.tsx",
          "src/community/ui/ContentMenu.tsx",
          "src/community/ui/PostCard.tsx",
        ],
        trap: "Subscribing the entire feed list to LikeController, or requesting a fresh signed URL on every render.",
        tryIt: "Tap hearts across posts and switch between Loaded, Loading skeleton, and Offline snapshot — watch only the tapped heart counter re-render.",
      },
      {
        id: "ui-screen",
        title: "The complete Community screen",
        question: "How do the tabs, composer, and thread fit together?",
        why: "FeedScreen wires everything into one cohesive surface: it opens the saved cache immediately, loads Liked lazily only when opened, opens ComposeModal for EXIF-stripped posts, and calls feed.refreshOne(id) when closing PostDetailSheet so scroll position stays untouched.",
        files: ["src/community/ui/ComposeModal.tsx", "src/community/ui/FeedScreen.tsx"],
        trap: "Mounting and fetching the Liked tab before anyone opens it, or letting the composer modal keep stale state across opens.",
        tryIt: "Use the working community screen end to end: switch between Posts and Liked, publish a post, reply in a thread, or use the moderation menu.",
      },
      {
        id: "prove",
        title: "Prove it",
        question: "How do we know any of it is true?",
        why: "By running it against a real Postgres database, signed in as a real JWT user, at a scale you have not reached yet. feed_holds.sql seeds 100,000 posts, checks every security and behavior invariant, prints query plans, and rolls everything back cleanly.",
        command: 'psql "$DATABASE_URL" -f supabase/tests/feed_holds.sql',
        files: ["supabase/tests/feed_holds.sql"],
        trap: "Testing with a direct table insert your app never sends. Always run the exact RPCs your client calls.",
        tryIt: "Watch all seven database checks run and compare the measured 100,000-post query timings.",
      },
    ],
  },
];
