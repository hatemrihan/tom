"use client";

import { AnimatedQuote } from "../animated-quote/animated-quote";

export default function AnimatedQuoteDemo() {
  return (
    <AnimatedQuote
      className="mx-auto aspect-[4/5] w-[min(100%,520px)]"
      quote={'" My method\nis different. I do\nnot rush into\nactual work. "'}
      name="Nikola Tesla,"
      role="My Inventions, 1919."
      picture="/art/teaser/tesla-cutout.webp"
      alt="Portrait of Nikola Tesla"
      avatar="/art/quote/tesla-face.webp"
      logo="/art/quote/mark.svg"
      pictureSize={68}
      pictureY={-5}
      stepBack
      light={0.8}
    />
  );
}
