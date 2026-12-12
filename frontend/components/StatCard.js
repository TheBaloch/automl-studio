"use client";
// StatCard.js
// A small card with a label and one big value (e.g. "Rows 891"). Reused on several screens.

import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function StatCard({ label, value }) {
  return (
    <Card padding={3}>
      <VStack gap={1}>
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        <Text size="xl" weight="semibold" maxLines={1}>
          {value}
        </Text>
      </VStack>
    </Card>
  );
}
