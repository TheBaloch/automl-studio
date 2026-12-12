"use client";
// page.js
// The one and only page. It remembers where the user is in the journey and
// shows the matching step:
//   0 Upload data -> 1 Explore & choose target -> 2 Results -> 3 Predict & download
// The data (profile) and the training results live here in React state, so each
// step component just receives what it needs and reports back with a callback.

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Step, Stepper } from "@astryxdesign/core/Stepper";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import AiExplanation from "@/components/AiExplanation";
import DataOverview from "@/components/DataOverview";
import Downloads from "@/components/Downloads";
import FeatureImportanceChart from "@/components/FeatureImportanceChart";
import Leaderboard from "@/components/Leaderboard";
import ModelCheckChart from "@/components/ModelCheckChart";
import PredictForm from "@/components/PredictForm";
import ResultsSummary from "@/components/ResultsSummary";
import TargetPicker from "@/components/TargetPicker";
import UploadStep from "@/components/UploadStep";

const STEPS = [
  { label: "Upload data", description: "CSV or sample" },
  { label: "Explore & choose target", description: "What to predict" },
  { label: "Results", description: "Leaderboard & explanation" },
  { label: "Predict & download", description: "Use the model" },
];

export default function HomePage() {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(null); // data overview from POST /api/datasets
  const [results, setResults] = useState(null); // training results from POST /api/train

  function handleDatasetLoaded(newProfile) {
    setProfile(newProfile);
    setResults(null); // a new dataset makes old results meaningless
    setStep(1);
    window.scrollTo({ top: 0 });
  }

  function handleTrained(newResults) {
    setResults(newResults);
    setStep(2);
    window.scrollTo({ top: 0 });
  }

  function handleStartOver() {
    setProfile(null);
    setResults(null);
    setStep(0);
  }

  // Users may jump back to any step whose data is ready.
  function canOpenStep(index) {
    if (index === 0) return true;
    if (index === 1) return profile !== null;
    return results !== null;
  }

  function handleStepClick(index) {
    if (canOpenStep(index)) {
      setStep(index);
    }
  }

  return (
    <VStack maxWidth={1120} width="100%" paddingInline={4} paddingBlock={6} gap={6} className="mx-auto">
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1}>AutoML Studio</Heading>
          <Text color="secondary">Upload data, pick what to predict, and get a trained model explained in plain English. No code.</Text>
        </VStack>
        {profile && <Button label="Start over" variant="ghost" onClick={handleStartOver} />}
      </HStack>

      <Stepper activeStep={step} onStepClick={handleStepClick} label="AutoML steps">
        {STEPS.map((item, index) => (
          <Step
            key={item.label}
            step={index}
            label={item.label}
            description={item.description}
            isDisabled={!canOpenStep(index)}
          />
        ))}
      </Stepper>

      {step === 0 && <UploadStep onLoaded={handleDatasetLoaded} />}

      {step === 1 && profile && (
        <VStack gap={6}>
          <DataOverview profile={profile} />
          <TargetPicker key={profile.dataset_id} profile={profile} onTrained={handleTrained} />
        </VStack>
      )}

      {step === 2 && results && (
        <VStack gap={6}>
          <ResultsSummary results={results} />
          <Leaderboard results={results} />
          <FeatureImportanceChart results={results} />
          <AiExplanation key={results.run_id} runId={results.run_id} />
          <ModelCheckChart results={results} />
          <HStack hAlign="end">
            <Button label="Next: predict & download →" variant="primary" onClick={() => setStep(3)} />
          </HStack>
        </VStack>
      )}

      {step === 3 && results && (
        <VStack gap={6}>
          <PredictForm key={results.run_id} results={results} />
          <Downloads results={results} />
        </VStack>
      )}

      <Text type="supporting" color="secondary" justify="center">
        Term project · Abdullah Baloch (MSCS26007) · ITU · Your files are deleted from the server after 24 hours.
      </Text>
    </VStack>
  );
}
