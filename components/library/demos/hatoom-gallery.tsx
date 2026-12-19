"use client";

import { HatoomGallery } from "../hatoom-gallery/hatoom-gallery";

/** Public-domain portraits of physicists, via Wikimedia Commons, and Hatem. */
const PHOTOS = [
  { src: "/people/einstein.jpg", alt: "Albert Einstein, 1921" },
  { src: "/people/curie.jpg", alt: "Marie Curie, c. 1920" },
  { src: "/people/feynman.jpg", alt: "Richard Feynman, 1939" },
  { src: "/people/bohr.jpg", alt: "Niels Bohr, c. 1922" },
  { src: "/art/hatoom/hatem.webp", alt: "Hatem Rihan" },
  { src: "/people/dirac.jpg", alt: "Paul Dirac, 1933" },
  { src: "/people/schrodinger.jpg", alt: "Erwin Schrödinger, c. 1933" },
  { src: "/people/oppenheimer.jpg", alt: "Robert Oppenheimer, c. 1946" },
  { src: "/people/tesla.jpg", alt: "Nikola Tesla, c. 1890" },
];

export default function HatoomGalleryDemo() {
  return (
    <HatoomGallery
      className="h-[520px] w-full rounded-2xl"
      images={PHOTOS}
      title="A whole new universe"
      subtitle="Click a photo to open it"
      button="See the work"
      href="/work"
      labels={["Hatoom Gallery", "9 photos", "©2026 TOM"]}
      burst
      reveal="letters"
    />
  );
}
