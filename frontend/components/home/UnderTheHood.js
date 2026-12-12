"use client";
// UnderTheHood.js
// The "extra engineering" section: how the app is deployed (Docker, Compose,
// Nginx, HTTPS, AWS) and the safety and fairness rules built into the backend.
// Each card names the tool and, in one or two sentences, why it is there.

import {
  ArrowsRightLeftIcon,
  ClockIcon,
  CloudIcon,
  CubeIcon,
  EyeSlashIcon,
  LockClosedIcon,
  QueueListIcon,
  ScaleIcon,
  ShieldCheckIcon,
  Square3Stack3DIcon,
} from "@heroicons/react/24/outline";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import IconTile from "../IconTile";
import ArchitectureDiagram from "./ArchitectureDiagram";
import SectionHeading from "./SectionHeading";

const DEPLOYMENT = [
  {
    icon: CubeIcon,
    tone: "blue",
    title: "Docker",
    text: "The frontend and backend each live in their own container, so they run the same on a laptop and on the server.",
  },
  {
    icon: Square3Stack3DIcon,
    tone: "teal",
    title: "Docker Compose",
    text: "One file describes all three containers. One command starts the whole app, with the settings it needs.",
  },
  {
    icon: ArrowsRightLeftIcon,
    tone: "green",
    title: "Nginx",
    text: "The front door. It sends pages to Next.js and /api calls to FastAPI, and allows big uploads and slow training runs.",
  },
  {
    icon: LockClosedIcon,
    tone: "purple",
    title: "HTTPS with Let's Encrypt",
    text: "A free certificate that renews on its own, so the connection is encrypted and the browser shows the padlock.",
  },
  {
    icon: CloudIcon,
    tone: "orange",
    title: "AWS Lightsail",
    text: "An Ubuntu server in Mumbai (2 GB RAM plus swap space). It is small and cheap, but enough for one training job at a time.",
  },
];

const SAFEGUARDS = [
  {
    icon: EyeSlashIcon,
    title: "Your data stays here",
    text: "Gemini only gets the scores and column names, never your rows. If Gemini is down, a built-in summary takes over.",
  },
  {
    icon: ClockIcon,
    title: "Auto-cleanup",
    text: "Uploads and models are deleted after 24 hours. There is no database to leak.",
  },
  {
    icon: QueueListIcon,
    title: "One job at a time",
    text: "Training is limited to one run at once, with caps of 20 MB, 50k rows and 100 columns, so the small server never runs out of memory.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Safe file handling",
    text: "Every ID is checked before a file is opened, uploaded model files are never loaded, and results are written all at once so they can't half-save.",
  },
  {
    icon: ScaleIcon,
    title: "Fair comparison",
    text: "All models train on the same 80% of the data and are scored on the other 20%. Ranking uses weighted F1 or R², and column importance is measured by shuffling.",
  },
];

export default function UnderTheHood() {
  return (
    <VStack gap={8}>
      <SectionHeading
        id="under-the-hood"
        eyebrow="Under the hood"
        title="Built and deployed like a real product"
        intro="Behind the simple screens: containers, a reverse proxy, HTTPS on AWS, and a backend that protects your data."
      />

      <Card padding={6}>
        <ArchitectureDiagram />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {DEPLOYMENT.map((item) => (
          <Card key={item.title} padding={5} className="h-full">
            <VStack gap={3}>
              <IconTile icon={item.icon} tone={item.tone} />
              <Text weight="semibold">{item.title}</Text>
              <Text type="supporting" color="secondary" textWrap="pretty">
                {item.text}
              </Text>
            </VStack>
          </Card>
        ))}
      </div>

      <Card padding={6}>
        <VStack gap={5}>
          <span className="uppercase tracking-wider">
            <Text type="label" weight="semibold" color="accent">
              Safety and fairness rules
            </Text>
          </span>
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {SAFEGUARDS.map((item) => (
              <HStack key={item.title} gap={3} vAlign="start">
                <IconTile icon={item.icon} tone="soft" size="sm" />
                <VStack gap={1}>
                  <Text weight="semibold">{item.title}</Text>
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    {item.text}
                  </Text>
                </VStack>
              </HStack>
            ))}
          </div>
        </VStack>
      </Card>
    </VStack>
  );
}
