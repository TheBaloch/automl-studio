"use client";
// page.js  (the homepage, at /)
// Introduces the project: what the studio does, the steps, how it is built
// and deployed (Docker, Nginx, AWS), and the tech stack. The app itself
// lives at /studio (app/studio/page.js).

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import HomeHero from "@/components/home/HomeHero";
import HowItWorks from "@/components/home/HowItWorks";
import TechStack from "@/components/home/TechStack";
import UnderTheHood from "@/components/home/UnderTheHood";

export default function HomePage() {
  return (
    <VStack
      maxWidth={1120}
      width="100%"
      paddingInline={4}
      paddingBlock={6}
      gap={10}
      className="mx-auto"
    >
      <HomeHero />
      <HowItWorks />
      <UnderTheHood />
      <TechStack />

      {/* Closing call to action: the page ends where the visitor should go next. */}
      <VStack
        gap={4}
        hAlign="center"
        padding={8}
        className="rounded-lg bg-accent-muted glass-panel"
      >
        <Heading
          level={2}
          type="display-3"
          textWrap="balance"
          className="text-center"
        >
          Try it with a sample dataset
        </Heading>
        <Text color="secondary" justify="center" textWrap="pretty">
          No sign-up and no code. Pick Titanic and see a trained, explained
          model in under a minute.
        </Text>
        <Button
          label="Open the studio"
          variant="primary"
          size="lg"
          href="/studio"
          endContent={<Icon icon={ArrowRightIcon} />}
        />
      </VStack>

      <Text type="supporting" color="secondary" justify="center">
        Term project · Abdullah Baloch (MSCS26007) · ITU · Tools and Techniques
        for Data Science
      </Text>
    </VStack>
  );
}
