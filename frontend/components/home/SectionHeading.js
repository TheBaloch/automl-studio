"use client";
// SectionHeading.js
// The small heading block every homepage section starts with: an eyebrow word
// in brand colour, the section title, and one line saying what the section shows.
// The id lets the top buttons jump straight to a section.

import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function SectionHeading({ id, eyebrow, title, intro }) {
  return (
    <div id={id} className="scroll-mt-6 max-w-2xl">
      <VStack gap={2}>
        <span className="uppercase tracking-wider">
          <Text type="label" weight="semibold" color="accent">
            {eyebrow}
          </Text>
        </span>
        <Heading level={2} type="display-3" textWrap="balance">
          {title}
        </Heading>
        {intro && (
          <Text type="large" color="secondary" textWrap="pretty">
            {intro}
          </Text>
        )}
      </VStack>
    </div>
  );
}
