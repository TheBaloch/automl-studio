"use client";
// UploadStep.js
// Step 1: the user either uploads their own CSV or clicks a built-in sample.
// On success it hands the data profile up to page.js via onLoaded(profile).

import { useEffect, useState } from "react";
import { ArrowUpTrayIcon, HomeModernIcon, LifebuoyIcon, TableCellsIcon, UserMinusIcon } from "@heroicons/react/24/outline";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";

import { listSamples, loadSampleDataset, uploadDataset } from "@/lib/api";
import IconTile from "./IconTile";

const MAX_UPLOAD_MB = 20;

// A recognisable icon and colour for each built-in sample.
const SAMPLE_LOOKS = {
  california_housing: { icon: HomeModernIcon, tone: "blue", task: "Regression" },
  telco_churn: { icon: UserMinusIcon, tone: "orange", task: "Classification" },
  titanic: { icon: LifebuoyIcon, tone: "teal", task: "Classification" },
};

export default function UploadStep({ onLoaded }) {
  const [file, setFile] = useState(null);
  const [samples, setSamples] = useState([]);
  const [busyWith, setBusyWith] = useState(null); // "upload" or a sample name
  const [error, setError] = useState("");

  // Load the list of sample datasets once, when the screen first appears.
  useEffect(() => {
    listSamples()
      .then(setSamples)
      .catch((err) => setError(err.message));
  }, []);

  async function handleUpload() {
    if (!file) {
      return;
    }
    setError("");
    setBusyWith("upload");
    try {
      const profile = await uploadDataset(file);
      onLoaded(profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyWith(null);
    }
  }

  async function handleSample(name) {
    setError("");
    setBusyWith(name);
    try {
      const profile = await loadSampleDataset(name);
      onLoaded(profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyWith(null);
    }
  }

  // FileInput can return one file or a list; we only accept one.
  function handleFileChange(selected) {
    if (Array.isArray(selected)) {
      setFile(selected[0] || null);
    } else {
      setFile(selected);
    }
  }

  return (
    <VStack gap={6}>
      {error && <Banner status="error" title="Something went wrong" description={error} />}

      <Card padding={6}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="center">
            <IconTile icon={TableCellsIcon} tone="soft" />
            <VStack gap={0.5}>
              <Heading level={2}>Upload your data</Heading>
              <Text color="secondary">
                One row per example, one column per field, including the column you want to predict. CSV, up to{" "}
                {MAX_UPLOAD_MB} MB and 100 columns.
              </Text>
            </VStack>
          </HStack>
          <FileInput
            label="CSV file"
            isLabelHidden
            mode="dropzone"
            accept=".csv,text/csv"
            maxSize={MAX_UPLOAD_MB * 1024 * 1024}
            value={file}
            onChange={handleFileChange}
            placeholder="Drop a CSV file here or click to choose"
          />
          <HStack>
            <Button
              label="Upload and analyse"
              variant="primary"
              size="lg"
              icon={<Icon icon={ArrowUpTrayIcon} />}
              isDisabled={!file || busyWith !== null}
              isLoading={busyWith === "upload"}
              onClick={handleUpload}
            />
          </HStack>
        </VStack>
      </Card>

      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={2}>Or start with a sample dataset</Heading>
          <Text color="secondary">Real, well-known datasets: one click loads it and picks the column to predict.</Text>
        </VStack>
        {samples.length === 0 && !error && <Spinner label="Loading samples…" />}
        <Grid columns={{ minWidth: 260 }} gap={4}>
          {samples.map((sample) => {
            const look = SAMPLE_LOOKS[sample.name] || { icon: TableCellsIcon, tone: "soft", task: "" };
            return (
              <ClickableCard
                key={sample.name}
                label={`Load sample: ${sample.title}`}
                isDisabled={busyWith !== null}
                onClick={() => handleSample(sample.name)}
                padding={4}
              >
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <IconTile icon={look.icon} tone={look.tone} />
                    {busyWith === sample.name ? <Spinner size="md" /> : look.task && <Token label={look.task} size="sm" color={look.tone} />}
                  </HStack>
                  <VStack gap={1}>
                    <Heading level={3}>{sample.title}</Heading>
                    <Text color="secondary">{sample.description}</Text>
                  </VStack>
                  <Text type="supporting" color="secondary">
                    Predicts <Text weight="semibold">{sample.target}</Text>
                  </Text>
                </VStack>
              </ClickableCard>
            );
          })}
        </Grid>
      </VStack>
    </VStack>
  );
}
