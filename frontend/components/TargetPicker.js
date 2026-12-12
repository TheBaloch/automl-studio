"use client";
// TargetPicker.js
// Step 2 (bottom half): choose the column to predict and start training.
// The task (classification vs regression) is guessed by the backend
// (column_rules.detect_task_type); the user can override it here.

import { useState } from "react";
import { FlagIcon, RocketLaunchIcon } from "@heroicons/react/24/outline";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Token } from "@astryxdesign/core/Token";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { trainModels } from "@/lib/api";
import IconTile from "./IconTile";

// Shown while training, so the user sees what is happening (same models as backend/training.py).
const MODEL_NAMES = {
  classification: ["Logistic Regression", "Decision Tree", "Random Forest", "Gradient Boosting", "XGBoost", "K-Nearest Neighbours"],
  regression: ["Linear Regression", "Decision Tree", "Random Forest", "Gradient Boosting", "XGBoost", "K-Nearest Neighbours"],
};

const TASK_EXPLANATIONS = {
  classification: "Classification: predicting a category (e.g. Yes/No, Survived/Died).",
  regression: "Regression: predicting a number (e.g. a price or an amount).",
};

// Dates and ID columns can't sensibly be predicted, so they are not offered.
function canBeTarget(column) {
  return column.kind !== "date" && !column.looks_like_id;
}

// Start with the backend's suggestion (the last column) if it's allowed.
function pickDefaultTarget(profile) {
  const suggested = profile.columns.find((column) => column.name === profile.suggested_target);
  if (suggested && canBeTarget(suggested)) {
    return suggested.name;
  }
  const firstAllowed = profile.columns.find(canBeTarget);
  return firstAllowed ? firstAllowed.name : null;
}

export default function TargetPicker({ profile, onTrained }) {
  const [target, setTarget] = useState(() => pickDefaultTarget(profile));
  const [taskChoice, setTaskChoice] = useState("auto"); // "auto", "classification" or "regression"
  const [isTraining, setIsTraining] = useState(false);
  const [error, setError] = useState("");

  const targetColumn = profile.columns.find((column) => column.name === target);
  const detectedTask = targetColumn ? targetColumn.suggested_task : null;

  let finalTask = taskChoice;
  if (taskChoice === "auto") {
    finalTask = detectedTask;
  }

  const targetOptions = [];
  for (const column of profile.columns) {
    if (!canBeTarget(column)) {
      continue;
    }
    targetOptions.push({
      value: column.name,
      label: column.name,
      description: `${column.unique} different values`,
    });
  }

  function handleTargetChange(value) {
    setTarget(value);
    setTaskChoice("auto"); // a new target gets a fresh guess
    setError("");
  }

  async function handleTrain() {
    setError("");
    setIsTraining(true);
    try {
      const taskType = taskChoice === "auto" ? null : taskChoice;
      const results = await trainModels(profile.dataset_id, target, taskType);
      onTrained(results);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsTraining(false);
    }
  }

  return (
    <Card padding={6}>
      <VStack gap={5}>
        <HStack gap={3} vAlign="center">
          <IconTile icon={FlagIcon} tone="accent" />
          <VStack gap={0.5}>
            <Heading level={2}>What do you want to predict?</Heading>
            <Text color="secondary">Pick the column, check the task, then train.</Text>
          </VStack>
        </HStack>

        <Selector
          label="Target column"
          description="The column the models will learn to predict."
          options={targetOptions}
          value={target}
          onChange={handleTargetChange}
          hasSearch
          width={360}
        />

        {detectedTask && (
          <VStack gap={2}>
            <Text>
              Detected task: <Text weight="semibold">{detectedTask === "classification" ? "Classification" : "Regression"}</Text>
            </Text>
            <HStack gap={3} vAlign="center" wrap="wrap">
              <SegmentedControl label="Task type" value={taskChoice} onChange={setTaskChoice}>
                <SegmentedControlItem value="auto" label="Automatic" />
                <SegmentedControlItem value="classification" label="Classification" />
                <SegmentedControlItem value="regression" label="Regression" />
              </SegmentedControl>
            </HStack>
            <Text color="secondary">{TASK_EXPLANATIONS[finalTask]}</Text>
          </VStack>
        )}

        {error && <Banner status="error" title="Training could not start" description={error} />}

        {isTraining && (
          <VStack gap={3} padding={4} className="rounded-md bg-accent-muted" aria-live="polite">
            <Text weight="semibold" color="accent">
              Training 6 models…
            </Text>
            <ProgressBar label="Training progress" isLabelHidden isIndeterminate />
            <HStack gap={1.5} wrap="wrap">
              {MODEL_NAMES[finalTask || "classification"].map((name) => (
                <Token key={name} label={name} size="sm" color="purple" />
              ))}
            </HStack>
            <Text color="secondary">
              Cleaning the data, training each model on 80% of the rows and testing it on the other 20%. Usually a few seconds,
              up to a minute for big files.
            </Text>
          </VStack>
        )}

        <HStack>
          <Button
            label="Train models"
            variant="primary"
            size="lg"
            icon={<Icon icon={RocketLaunchIcon} />}
            isLoading={isTraining}
            isDisabled={!target}
            onClick={handleTrain}
          />
        </HStack>
      </VStack>
    </Card>
  );
}
