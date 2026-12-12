"use client";
// ProbabilityBars.js
// "How sure is the model?" One bar per class, longest first, the predicted
// class in full brand colour. The percentage is always written next to the bar,
// so the colour is never the only way to read it.

import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function ProbabilityBars({ probabilities, predicted }) {
  return (
    <VStack gap={2}>
      {probabilities.map((item) => {
        const percent = item.probability * 100;
        const isPredicted = item.label === String(predicted);
        return (
          <HStack key={item.label} gap={3} vAlign="center">
            <Text weight={isPredicted ? "semibold" : "normal"} maxLines={1} className="w-28 shrink-0">
              {item.label}
            </Text>
            {/* Track + fill. The width is data, so it is set inline. */}
            <HStack height={10} className="flex-1 rounded-full bg-card overflow-hidden">
              <HStack
                height={10}
                className={`rounded-full ${isPredicted ? "bg-accent-bg" : "bg-gray-vivid"}`}
                style={{ width: `${Math.max(percent, 1)}%` }}
              />
            </HStack>
            <Text hasTabularNumbers weight={isPredicted ? "semibold" : "normal"} className="w-14 shrink-0" justify="end">
              {percent.toFixed(1)}%
            </Text>
          </HStack>
        );
      })}
    </VStack>
  );
}
