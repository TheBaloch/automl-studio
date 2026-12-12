"use client";
// PredictForm.js
// A form built automatically from the columns the model actually used
// (results.form_fields, made in training.py):
//   number column   -> number input, pre-filled with the median
//   category column -> dropdown with the values seen in training
// Submitting sends one row to POST /api/predict/{run_id}.

import { useState } from "react";
import { BoltIcon, CursorArrowRaysIcon } from "@heroicons/react/24/outline";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { predict } from "@/lib/api";
import IconTile from "./IconTile";
import ProbabilityBars from "./ProbabilityBars";

// Start every field at its default (median or most common value).
function defaultValues(fields) {
  const values = {};
  for (const field of fields) {
    values[field.name] = field.default;
  }
  return values;
}

export default function PredictForm({ results }) {
  const [values, setValues] = useState(() => defaultValues(results.form_fields));
  const [prediction, setPrediction] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [error, setError] = useState("");

  function setValue(name, value) {
    setValues({ ...values, [name]: value });
  }

  async function handlePredict() {
    setError("");
    setIsPredicting(true);
    try {
      setPrediction(await predict(results.run_id, values));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsPredicting(false);
    }
  }

  function handleReset() {
    setValues(defaultValues(results.form_fields));
    setPrediction(null);
  }

  return (
    <Card padding={6}>
      <VStack gap={5}>
        <HStack gap={3} vAlign="center">
          <IconTile icon={CursorArrowRaysIcon} />
          <VStack gap={0.5}>
            <Heading level={2}>Make a prediction</Heading>
            <Text color="secondary">
              Fill in the values for a new {results.task_type === "classification" ? "case" : "row"} and the {results.best_model}{" "}
              model will predict <Text weight="semibold">{results.target}</Text>. Fields start at typical values from your data.
            </Text>
          </VStack>
        </HStack>

        <Grid columns={{ minWidth: 220 }} gap={4}>
          {results.form_fields.map((field) =>
            field.kind === "number" ? (
              <NumberInput
                key={field.name}
                label={field.name}
                value={values[field.name]}
                onChange={(value) => setValue(field.name, value)}
                step={field.whole_numbers ? 1 : null}
                isIntegerOnly={field.whole_numbers}
                description={
                  field.min !== null ? `Seen in data: ${Number(field.min).toLocaleString()} to ${Number(field.max).toLocaleString()}` : undefined
                }
              />
            ) : (
              <Selector
                key={field.name}
                label={field.name}
                options={field.options}
                value={values[field.name]}
                onChange={(value) => setValue(field.name, value)}
                hasSearch={field.options.length > 8}
                width="100%"
              />
            )
          )}
        </Grid>

        {error && <Banner status="error" title="Prediction failed" description={error} />}

        <HStack gap={2}>
          <Button
            label="Predict"
            variant="primary"
            size="lg"
            icon={<Icon icon={BoltIcon} />}
            isLoading={isPredicting}
            onClick={handlePredict}
          />
          <Button label="Reset to typical values" variant="ghost" onClick={handleReset} />
        </HStack>

        {/* The answer gets the brand tint so it is the first thing the eye lands on. */}
        {prediction && (
          <VStack gap={4} padding={5} className="rounded-lg bg-accent-muted" aria-live="polite">
            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                Predicted {results.target}
              </Text>
              <Text size="4xl" weight="bold" color="accent">
                {typeof prediction.prediction === "number"
                  ? prediction.prediction.toLocaleString(undefined, { maximumFractionDigits: 4 })
                  : String(prediction.prediction)}
              </Text>
            </VStack>
            {prediction.probabilities && (
              <VStack gap={2}>
                <Text weight="semibold">How sure the model is</Text>
                <ProbabilityBars probabilities={prediction.probabilities.slice(0, 5)} predicted={prediction.prediction} />
              </VStack>
            )}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
