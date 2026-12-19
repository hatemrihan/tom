"use client";

import { SwirlGallery } from "../swirl-gallery/swirl-gallery";

const PHOTOS = ["hood", "dress", "bouquet", "street", "navy-tee", "crowd", "horse", "white-shirt", "nuts", "paris", "lilies", "crew", "coat", "hand", "peonies", "swing", "floor"];

export default function SwirlGalleryDemo() {
  return (
    <SwirlGallery
      className="h-[520px] w-full rounded-2xl"
      images={PHOTOS.map((name) => `/art/swirl/${name}.webp`)}
      title="A whole new universe"
      subtitle="Photographs from the work"
      button="See the work"
      href="/work"
      labels={["Swirl Gallery", "17 photos", "©2026 TOM"]}
    />
  );
}
