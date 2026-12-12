"use client";
// IconTile.js
// A small rounded square with an icon inside, in one of a few colour "tones".
// Used to give cards a recognisable mark (sample datasets, stats, section headers).

import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";

// Full class names written out so Tailwind can find them when it scans this file.
const TONE_CLASSES = {
  accent: "bg-accent-bg text-on-accent",
  soft: "bg-accent-muted text-accent",
  blue: "bg-blue-subtle text-blue-vivid",
  teal: "bg-teal-subtle text-teal-vivid",
  orange: "bg-orange-subtle text-orange-vivid",
  purple: "bg-purple-subtle text-purple-vivid",
  green: "bg-green-subtle text-green-vivid",
  gray: "bg-gray-subtle text-secondary",
};

export default function IconTile({ icon, tone = "soft", size = "md" }) {
  const box = size === "lg" ? 48 : size === "sm" ? 28 : 36;
  const iconSize = size === "lg" ? "lg" : size === "sm" ? "sm" : "md";
  return (
    <HStack
      width={box}
      height={box}
      hAlign="center"
      vAlign="center"
      className={`shrink-0 rounded-md ${TONE_CLASSES[tone] || TONE_CLASSES.soft}`}
    >
      <Icon icon={icon} size={iconSize} />
    </HStack>
  );
}
