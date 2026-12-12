"use client";
// AppHeader.js
// The brand band at the top of the page: name, one-line pitch, the four things
// the app does, and the header graphic. "Home" goes back to the landing page;
// "Start over" appears once data is loaded.

import {
  ArrowPathIcon,
  ChevronRightIcon,
  CpuChipIcon,
  HomeIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import HeroGraphic from "./HeroGraphic";
import IconTile from "./IconTile";

const PIPELINE = [
  "Upload a CSV",
  "Auto-clean",
  "Train 6 models",
  "Explain with AI",
  "Predict",
];

export default function AppHeader({ onStartOver }) {
  return (
    <HStack
      gap={6}
      padding={6}
      hAlign="between"
      vAlign="center"
      className="rounded-lg bg-accent-muted glass-panel overflow-hidden"
    >
      <VStack gap={4} className="min-w-0">
        <HStack gap={3} vAlign="center">
          <IconTile icon={CpuChipIcon} tone="accent" size="lg" />
          <Heading level={1} type="display-3">
            AutoML Studio
          </Heading>
        </HStack>
        <Text type="large" color="secondary" textWrap="pretty">
          Turn a spreadsheet into a trained, explained prediction model in a few
          clicks. No code needed.
        </Text>
        <HStack gap={1.5} vAlign="center" wrap="wrap">
          {PIPELINE.map((step, index) => (
            <HStack key={step} gap={1.5} vAlign="center">
              <Text weight="semibold" color="accent">
                {step}
              </Text>
              {index < PIPELINE.length - 1 && (
                <Icon icon={ChevronRightIcon} size="sm" color="accent" />
              )}
            </HStack>
          ))}
        </HStack>
        <HStack gap={2} wrap="wrap">
          <Button
            label="Home"
            variant="ghost"
            size="sm"
            icon={<Icon icon={HomeIcon} />}
            href="/"
          />
          {onStartOver && (
            <Button
              label="Start over"
              variant="secondary"
              size="sm"
              icon={<Icon icon={ArrowPathIcon} />}
              onClick={onStartOver}
            />
          )}
        </HStack>
      </VStack>
      <HStack className="hidden md:flex shrink-0">
        <HeroGraphic />
      </HStack>
    </HStack>
  );
}
