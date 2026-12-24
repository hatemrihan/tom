"use client";

import { KineticType } from "../kinetic-type/kinetic-type";

const PHOTOS = ["/art/hatoom/hatem.webp"];
const FACE: [number, number, number] = [0.49, 0.17, 2.4];

export default function KineticTypeDemo() {
  return <KineticType className="mx-auto aspect-[4/3] w-[min(100%,860px)]" assets="/art/kinetic" photos={PHOTOS} focus={FACE} />;
}
