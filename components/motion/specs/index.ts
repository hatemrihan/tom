import type { MotionSpec } from "../types";
import { animatedQuote } from "./animated-quote";
import { collectionTeaser } from "./collection-teaser";
import { colorRays } from "./color-rays";
import { gradientPoster } from "./gradient-poster";
import { kineticType } from "./kinetic-type";
import { lookbook } from "./lookbook";
import { menuReel } from "./menu-reel";
import { productStory } from "./product-story";
import { projectShowcase } from "./project-showcase";
import { hatoomGallery } from "./hatoom-gallery";
import { sessionComplete } from "./session-complete";
import { wordGlobe } from "./word-globe";
import { wordsPreloader } from "./words-preloader";

/** Every component that has a motion edition, by slug. */
export const specs: Record<string, MotionSpec> = {
  "product-story": productStory as unknown as MotionSpec,
  "color-rays": colorRays as unknown as MotionSpec,
  "kinetic-type": kineticType as unknown as MotionSpec,
  "word-globe": wordGlobe as unknown as MotionSpec,
  "gradient-poster": gradientPoster as unknown as MotionSpec,
  lookbook: lookbook as unknown as MotionSpec,
  "menu-reel": menuReel as unknown as MotionSpec,
  "animated-quote": animatedQuote as unknown as MotionSpec,
  "collection-teaser": collectionTeaser as unknown as MotionSpec,
  "project-showcase": projectShowcase as unknown as MotionSpec,
  "hatoom-gallery": hatoomGallery as unknown as MotionSpec,
  "session-complete": sessionComplete as unknown as MotionSpec,
  "words-preloader": wordsPreloader as unknown as MotionSpec,
};
