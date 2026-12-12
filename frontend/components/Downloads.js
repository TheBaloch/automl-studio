"use client";
// Downloads.js
// Links to download the trained model (.pkl) and the HTML report.
// They are normal links: the browser downloads straight from the backend.

import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { modelDownloadUrl, reportDownloadUrl, reportViewUrl } from "@/lib/api";

export default function Downloads({ results }) {
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Download</Heading>
        <Text color="secondary">
          The model file contains the cleaning steps and the {results.best_model} model together, so it works on raw values.
          The report opens in any browser and can be printed to PDF. Files are kept on the server for 24 hours.
        </Text>
        {/* Plain browser navigation (not Next.js links): the backend replies with a file. */}
        <HStack gap={2} wrap="wrap">
          <Button
            label="Download model (.pkl)"
            variant="primary"
            onClick={() => window.location.assign(modelDownloadUrl(results.run_id))}
          />
          <Button
            label="Download report (HTML)"
            variant="secondary"
            onClick={() => window.location.assign(reportDownloadUrl(results.run_id))}
          />
          <Button
            label="Open report in new tab"
            variant="ghost"
            onClick={() => window.open(reportViewUrl(results.run_id), "_blank", "noopener")}
          />
        </HStack>
      </VStack>
    </Card>
  );
}
