"use client";
// TechStack.js
// Every tool the project uses, grouped by where it runs.

import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";

import SectionHeading from "./SectionHeading";

const GROUPS = [
  {
    name: "Frontend",
    color: "blue",
    tools: ["Next.js", "React", "Astryx UI", "Tailwind CSS", "Recharts"],
  },
  {
    name: "Backend & ML",
    color: "teal",
    tools: ["Python", "FastAPI", "pandas", "scikit-learn", "XGBoost", "joblib"],
  },
  {
    name: "AI",
    color: "purple",
    tools: ["Google Gemini API"],
  },
  {
    name: "Deployment",
    color: "orange",
    tools: [
      "Docker",
      "Docker Compose",
      "Nginx",
      "Let's Encrypt",
      "AWS Lightsail",
      "Ubuntu",
    ],
  },
];

export default function TechStack() {
  return (
    <VStack gap={6}>
      <SectionHeading
        id="tech-stack"
        eyebrow="Tech stack"
        title="What it's made with"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {GROUPS.map((group) => (
          <Card key={group.name} padding={5} className="h-full">
            <VStack gap={3}>
              <Text weight="semibold">{group.name}</Text>
              <HStack gap={2} wrap="wrap">
                {group.tools.map((tool) => (
                  <Token key={tool} label={tool} color={group.color} />
                ))}
              </HStack>
            </VStack>
          </Card>
        ))}
      </div>
    </VStack>
  );
}
