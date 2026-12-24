"use client";

import { ProjectShowcase } from "../project-showcase/project-showcase";

const pictures = ["warda", "nader", "jayash", "ocasoo", "target", "deya", "warda-footer", "jayash-collection"].map((name) => `/art/showcase/${name}.webp`);

export default function ProjectShowcaseDemo() {
  return <ProjectShowcase className="mx-auto aspect-[4/3] w-[min(100%,820px)]" pictures={pictures} first="NEW" second="PROJECT" />;
}
