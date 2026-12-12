"use client";
// StatCard.js
// A small card with a label and one big value (e.g. "Rows 891"), optionally with
// an icon. tone="highlight" gives it the brand tint, for the one number that
// matters most on a screen (e.g. the best model).

import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import IconTile from "./IconTile";

export default function StatCard({ label, value, icon, tone = "default" }) {
  const isHighlight = tone === "highlight";
  return (
    <Card padding={3} className={isHighlight ? "bg-accent-muted" : undefined}>
      <HStack gap={3} vAlign="center">
        {icon && <IconTile icon={icon} tone={isHighlight ? "accent" : "soft"} size="sm" />}
        <VStack gap={0.5} className="min-w-0">
          <Text type="supporting" color="secondary">
            {label}
          </Text>
          <Text size="xl" weight="semibold" maxLines={2} color={isHighlight ? "accent" : "primary"}>
            {value}
          </Text>
        </VStack>
      </HStack>
    </Card>
  );
}
