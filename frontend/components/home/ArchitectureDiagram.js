"use client";
// ArchitectureDiagram.js
// A picture of how one request travels once the app is deployed:
//   browser -> Nginx (HTTPS) -> Next.js (pages) or FastAPI (/api) -> Gemini (results only)
// Everything in the dashed box runs as Docker containers on one AWS Lightsail
// server, started together by Docker Compose. Built from plain boxes and
// arrows (no image file) so it stays sharp and follows the theme colours.
// On phones the diagram reads top to bottom; on wide screens, left to right.

import {
  ArrowRightIcon,
  ArrowsRightLeftIcon,
  CommandLineIcon,
  ComputerDesktopIcon,
  FolderIcon,
  SparklesIcon,
  WindowIcon,
} from "@heroicons/react/24/outline";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import IconTile from "../IconTile";

// One box in the diagram.
function DiagramNode({ icon, tone, title, detail }) {
  return (
    <HStack
      gap={3}
      vAlign="center"
      padding={3}
      className="rounded-md bg-surface border border-border-strong min-w-0"
    >
      <IconTile icon={icon} tone={tone} size="sm" />
      <VStack gap={0} className="min-w-0">
        <Text weight="semibold">{title}</Text>
        <Text type="supporting" color="secondary">
          {detail}
        </Text>
      </VStack>
    </HStack>
  );
}

// The arrow between boxes: points down on phones, right on wide screens.
function DiagramArrow({ label }) {
  return (
    <VStack
      gap={0.5}
      hAlign="center"
      vAlign="center"
      className="shrink-0 text-accent"
    >
      <span className="rotate-90 lg:rotate-0">
        <Icon icon={ArrowRightIcon} color="accent" />
      </span>
      {label && (
        <Text type="supporting" color="accent" weight="medium">
          {label}
        </Text>
      )}
    </VStack>
  );
}

export default function ArchitectureDiagram() {
  return (
    <div
      className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3"
      role="img"
      aria-label="Browser sends HTTPS requests to Nginx on an AWS Lightsail server. Nginx sends pages to the Next.js container and /api calls to the FastAPI container, which keeps files in a temporary folder and sends only results to Google Gemini."
    >
      <DiagramNode
        icon={ComputerDesktopIcon}
        tone="gray"
        title="Your browser"
        detail="Any device"
      />
      <DiagramArrow label="HTTPS" />

      {/* The server: everything inside runs in Docker containers. */}
      <VStack
        gap={3}
        padding={4}
        className="flex-1 rounded-lg border-2 border-dashed border-border-strong min-w-0"
      >
        <HStack gap={2} wrap="wrap" vAlign="center">
          <span className="uppercase tracking-wider">
            <Text type="label" weight="semibold" color="accent">
              AWS Lightsail server
            </Text>
          </span>
          <Text type="supporting" color="secondary">
            · Docker Compose runs 3 containers
          </Text>
        </HStack>
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <DiagramNode
            icon={ArrowsRightLeftIcon}
            tone="green"
            title="Nginx"
            detail="HTTPS + traffic routing"
          />
          <DiagramArrow />
          <VStack gap={2} className="flex-1 min-w-0">
            <DiagramNode
              icon={WindowIcon}
              tone="blue"
              title="Next.js"
              detail="The pages you see"
            />
            <DiagramNode
              icon={CommandLineIcon}
              tone="teal"
              title="FastAPI"
              detail="/api: cleaning, training, predictions"
            />
            <DiagramNode
              icon={FolderIcon}
              tone="gray"
              title="Temp folder"
              detail="Files deleted after 24 h"
            />
          </VStack>
        </div>
      </VStack>

      <DiagramArrow label="results only" />
      <DiagramNode
        icon={SparklesIcon}
        tone="purple"
        title="Google Gemini"
        detail="Writes the explanation"
      />
    </div>
  );
}
