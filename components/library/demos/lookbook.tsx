"use client";

import { condensed } from "@/lib/condensed";
import { Lookbook, type LookbookItem } from "../lookbook/lookbook";

/** Pictures from the Jayash store on this site. */
const items: LookbookItem[] = [
  { picture: "/art/lookbook/pleats.webp", name: "Pleats and boots", note: "Lookbook" },
  { picture: "/art/lookbook/white-hood.webp", name: "White hood", note: "Campaign" },
  { picture: "/art/lookbook/two-looks.webp", name: "Two looks", note: "Collection" },
  { picture: "/art/lookbook/on-stone.webp", name: "On stone", note: "Campaign" },
  { picture: "/art/lookbook/black-hood.webp", name: "Black hood", note: "Lookbook" },
  { picture: "/art/lookbook/cairo-coat.webp", name: "Cairo coat", note: "Ready to wear" },
  { picture: "/art/lookbook/rue-de-saintonge.webp", name: "Rue de Saintonge", note: "Campaign" },
];

export default function LookbookDemo() {
  return (
    <Lookbook
      className="mx-auto aspect-[3/5] w-full max-w-[1040px] sm:aspect-[3/2]"
      items={items}
      name="JAYASH"
      nameFont={condensed.style.fontFamily}
      title="Collection ( Fashion ) / W26 Paris"
      text="Jayash makes each piece to order, in limited, numbered editions. A quiet page that lets the photographs lead."
      links={["Shop", "Collections", "Journal", "About"]}
      actions={["Search", "Contact", "Bag 0"]}
      facts={[["Curated by", "Jayash Atelier"]]}
      footer={["Jayash Atelier", "Made to order", "2026"]}
      play
    />
  );
}
