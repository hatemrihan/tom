import type { MotionSpec } from "../types";
import { hatoomGallery } from "./hatoom-gallery";
import { wordsPreloader } from "./words-preloader";

/** Every component that has a motion edition, by slug. */
export const specs: Record<string, MotionSpec> = {
  "hatoom-gallery": hatoomGallery as unknown as MotionSpec,
  "words-preloader": wordsPreloader as unknown as MotionSpec,
};
