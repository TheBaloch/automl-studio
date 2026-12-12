"use client";
// HomeHero.js
// The first thing a visitor sees: what the app is, one sentence on why it is
// useful, and the button that opens the studio. The model-bars drawing on the
// right is the same one the studio header uses, so the two pages feel related.

import {
  ArrowRightIcon,
  CpuChipIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";

import HeroGraphic from "../HeroGraphic";
import IconTile from "../IconTile";

const HIGHLIGHTS = [
  { label: "6 models compared", color: "blue" },
  { label: "Explained by Google Gemini", color: "purple" },
  { label: "Docker + AWS", color: "orange" },
];

export default function HomeHero() {
  return (
    <HStack
      gap={8}
      padding={8}
      hAlign="between"
      vAlign="center"
      className="rounded-lg bg-accent-muted glass-panel overflow-hidden"
    >
      <VStack gap={5} className="min-w-0">
        <HStack gap={3} vAlign="center">
          <IconTile icon={CpuChipIcon} tone="accent" size="lg" />
          <Text type="large" weight="semibold">
            AutoML Studio
          </Text>
        </HStack>

        <Heading level={1} type="display-1" textWrap="balance">
          From spreadsheet to prediction model, with no code.
        </Heading>

        <div className="max-w-xl">
          <Text type="large" color="secondary" textWrap="pretty">
            Upload a CSV and pick the column you want to predict. The studio
            cleans the data, trains six models, picks the best one and explains
            the result in plain English. Then you can try it on new cases or
            download it.
          </Text>
        </div>

        <HStack gap={2} wrap="wrap">
          {HIGHLIGHTS.map((item) => (
            <Token key={item.label} label={item.label} color={item.color} />
          ))}
        </HStack>

        <HStack gap={3} wrap="wrap">
          <Button
            label="Open the studio"
            variant="primary"
            size="lg"
            href="/studio"
            endContent={<Icon icon={ArrowRightIcon} />}
          />
          <Button
            label="See how it's built"
            variant="secondary"
            size="lg"
            href="#under-the-hood"
            icon={<Icon icon={WrenchScrewdriverIcon} />}
          />
        </HStack>
      </VStack>

      <HStack className="hidden md:flex shrink-0">
        <HeroGraphic />
      </HStack>
    </HStack>
  );
}
