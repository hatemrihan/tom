"use client";

import { CollectionTeaser } from "../collection-teaser/collection-teaser";

export default function CollectionTeaserDemo() {
  return (
    <CollectionTeaser
      className="mx-auto aspect-[4/5] w-[min(100%,480px)]"
      image="/art/teaser/tesla.webp"
      cutout="/art/teaser/tesla-cutout.webp"
      alt="Nikola Tesla, around 1890"
      name="TESLA"
      left="1890"
      right="Portrait"
      bottomLeft="Smiljan | New York"
      bottomRight="Born 1856"
    />
  );
}
