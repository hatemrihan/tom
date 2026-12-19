import type { MotionSpec } from "../types";
import { swirlGallery } from "./swirl-gallery";
import { wordsPreloader } from "./words-preloader";

/** Every component that has a motion edition, by slug. */
export const specs: Record<string, MotionSpec> = {
  "swirl-gallery": swirlGallery as unknown as MotionSpec,
  "words-preloader": wordsPreloader as unknown as MotionSpec,
};
