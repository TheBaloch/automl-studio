"use client";
// UploadStep.js
// Step 1: the user either uploads their own CSV or clicks a built-in sample.
// On success it hands the data profile up to page.js via onLoaded(profile).

import { useEffect, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { listSamples, loadSampleDataset, uploadDataset } from "@/lib/api";

const MAX_UPLOAD_MB = 20;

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

      <Card>
        <VStack gap={3}>
          <Heading level={2}>Upload your data</Heading>
          <Text color="secondary">
            A CSV file with one row per example and one column per field, including the column you want to predict.
            Up to {MAX_UPLOAD_MB} MB, 100 columns.
          </Text>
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
          <VStack hAlign="start">
            <Button
              label="Upload and analyse"
              variant="primary"
              isDisabled={!file || busyWith !== null}
              isLoading={busyWith === "upload"}
              onClick={handleUpload}
            />
          </VStack>
        </VStack>
      </Card>

      <VStack gap={3}>
        <Heading level={2}>Or try a sample dataset</Heading>
        {samples.length === 0 && !error && <Spinner label="Loading samples…" />}
        <Grid columns={{ minWidth: 240 }} gap={4}>
          {samples.map((sample) => (
            <ClickableCard
              key={sample.name}
              label={`Load sample: ${sample.title}`}
              isDisabled={busyWith !== null}
              onClick={() => handleSample(sample.name)}
            >
              <VStack gap={1}>
                <Heading level={3}>{sample.title}</Heading>
                <Text color="secondary">{sample.description}</Text>
                <Text type="supporting" color="secondary">
                  {busyWith === sample.name ? "Loading…" : `Predicts: ${sample.target}`}
                </Text>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </VStack>
    </VStack>
  );
}
