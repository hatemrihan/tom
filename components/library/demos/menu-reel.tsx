"use client";

import { Gasoek_One } from "next/font/google";
import { MenuReel } from "../menu-reel/menu-reel";

// Letters it does not have, Arabic for one, are set in the device's own heavy font.
const gasoek = Gasoek_One({ weight: "400", subsets: ["latin"], preload: false, adjustFontFallback: false, fallback: ["system-ui", "sans-serif"] });

// Warda the Florist: the names and the photos are from the shop's latest arrivals.
const bouquets = [
  { name: "Pink Heart", picture: "/art/menu/pink-heart.webp" },
  { name: "Sunshine", picture: "/art/menu/sunshine.webp" },
  { name: "Garden of Angels", picture: "/art/menu/garden-of-angels.webp" },
  { name: "Sofitel Calla", picture: "/art/menu/sofitel-calla.webp" },
];

export default function MenuReelDemo() {
  return (
    <MenuReel
      className="mx-auto aspect-[4/5] w-[min(100%,520px)]"
      font={gasoek.style.fontFamily}
      tagline={["Latest", "Arrivals", "From", "Warda"]}
      left={"Giza,\nEgypt"}
      right={"Order at\nshopwarda.com"}
      items={bouquets}
    />
  );
}
