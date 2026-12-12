"use client";
// HowItWorks.js
// The five steps of the studio, in the order the user meets them, with what
// the app does for them at each step.

import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  ChatBubbleLeftRightIcon,
  SparklesIcon,
  TrophyIcon,
} from "@heroicons/react/24/outline";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import IconTile from "../IconTile";
import SectionHeading from "./SectionHeading";

const STEPS = [
  {
    icon: ArrowUpTrayIcon,
    tone: "blue",
    title: "Upload a CSV",
    text: "Or pick a sample: Titanic, California housing or telecom churn. Up to 20 MB.",
  },
  {
    icon: SparklesIcon,
    tone: "teal",
    title: "Automatic cleaning",
    text: "Fills gaps, scales numbers, encodes categories and drops ID and date columns. You see every step it took.",
  },
  {
    icon: TrophyIcon,
    tone: "orange",
    title: "Six models compete",
    text: "Each one is scored on data it never saw. The best one wins the leaderboard.",
  },
  {
    icon: ChatBubbleLeftRightIcon,
    tone: "purple",
    title: "Plain-English explanation",
    text: "Gemini explains the results and which columns mattered most. You can also ask it questions.",
  },
  {
    icon: ArrowDownTrayIcon,
    tone: "green",
    title: "Predict & download",
    text: "Try the model on a new case, then download it (.pkl) or a shareable report.",
  },
];

export default function HowItWorks() {
  return (
    <VStack gap={6}>
      <SectionHeading
        id="how-it-works"
        eyebrow="How it works"
        title="Five steps, all in the browser"
        intro="You bring the data and choose what to predict. The studio does the rest."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((step, index) => (
          <Card key={step.title} padding={5} className="h-full">
            <VStack gap={3}>
              <HStack gap={2} vAlign="center" hAlign="between">
                <IconTile icon={step.icon} tone={step.tone} />
                <Text type="label" color="secondary" weight="semibold">
                  {String(index + 1).padStart(2, "0")}
                </Text>
              </HStack>
              <Text weight="semibold">{step.title}</Text>
              <Text type="supporting" color="secondary" textWrap="pretty">
                {step.text}
              </Text>
            </VStack>
          </Card>
        ))}
      </div>
    </VStack>
  );
}
