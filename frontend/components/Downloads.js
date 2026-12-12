"use client";
// Downloads.js
// Links to download the trained model (.pkl) and the HTML report.
// They are plain browser navigations (not Next.js links): the backend replies with a file.

import {
  ArrowDownTrayIcon,
  ArrowTopRightOnSquareIcon,
  CubeIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { modelDownloadUrl, reportDownloadUrl, reportViewUrl } from "@/lib/api";
import IconTile from "./IconTile";

export default function Downloads({ results }) {
  return (
    <Card padding={6}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <IconTile icon={ArrowDownTrayIcon} />
          <VStack gap={0.5}>
            <Heading level={2}>Take it with you</Heading>
            <Text color="secondary">Files are kept on the server for 24 hours.</Text>
          </VStack>
        </HStack>

        <HStack gap={6} wrap="wrap">
          <VStack gap={2} hAlign="start" className="flex-1 min-w-64">
            <HStack gap={2} vAlign="center">
              <Icon icon={CubeIcon} color="accent" />
              <Text weight="semibold">Trained model (.pkl)</Text>
            </HStack>
            <Text color="secondary">
              The cleaning steps and the {results.best_model} model in one file, ready to use from Python on raw values.
            </Text>
            <Button
              label="Download model"
              variant="primary"
              icon={<Icon icon={ArrowDownTrayIcon} />}
              onClick={() => window.location.assign(modelDownloadUrl(results.run_id))}
            />
          </VStack>

          <VStack gap={2} hAlign="start" className="flex-1 min-w-64">
            <HStack gap={2} vAlign="center">
              <Icon icon={DocumentTextIcon} color="accent" />
              <Text weight="semibold">Results report (HTML)</Text>
            </HStack>
            <Text color="secondary">Leaderboard, important columns and the AI explanation. Opens anywhere; print it to PDF.</Text>
            <HStack gap={2} wrap="wrap">
              <Button
                label="Download report"
                variant="secondary"
                icon={<Icon icon={ArrowDownTrayIcon} />}
                onClick={() => window.location.assign(reportDownloadUrl(results.run_id))}
              />
              <Button
                label="Open in new tab"
                variant="ghost"
                icon={<Icon icon={ArrowTopRightOnSquareIcon} />}
                onClick={() => window.open(reportViewUrl(results.run_id), "_blank", "noopener")}
              />
            </HStack>
          </VStack>
        </HStack>
      </VStack>
    </Card>
  );
}
