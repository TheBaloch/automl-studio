"use client";
// AiExplanation.js
// Shows the plain-English explanation written by Gemini (backend/explain.py),
// and a small box to ask the AI a question about the results.
// Only the RESULTS summary is ever sent to the AI, never the data rows.
// If the AI is unavailable the backend sends a built-in template instead.

import { useEffect, useState } from "react";
import { ChatBubbleLeftEllipsisIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Markdown } from "@astryxdesign/core/Markdown";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";

import { askAboutRun, explainRun } from "@/lib/api";
import IconTile from "./IconTile";

export default function AiExplanation({ runId }) {
  const [explanation, setExplanation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState([]); // [{question, text, source}]
  const [isAsking, setIsAsking] = useState(false);

  // Ask for the explanation as soon as the results appear (once per run).
  useEffect(() => {
    let cancelled = false;
    explainRun(runId)
      .then((result) => {
        if (!cancelled) setExplanation(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [runId]);

  async function handleRegenerate() {
    setIsLoading(true);
    setError("");
    try {
      setExplanation(await explainRun(runId, true));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAsk() {
    const trimmed = question.trim();
    if (!trimmed) {
      return;
    }
    setIsAsking(true);
    try {
      const answer = await askAboutRun(runId, trimmed);
      setAnswers([...answers, { question: trimmed, text: answer.text, source: answer.source }]);
      setQuestion("");
    } catch (err) {
      setAnswers([...answers, { question: trimmed, text: err.message, source: "error" }]);
    } finally {
      setIsAsking(false);
    }
  }

  return (
    <Card padding={6}>
      <VStack gap={4}>
        {/* The AI part of the app gets the brand tile and a clear "who wrote this" tag. */}
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <HStack gap={3} vAlign="center">
            <IconTile icon={SparklesIcon} tone="accent" />
            <VStack gap={0.5}>
              <Heading level={2}>AI explanation</Heading>
              <Text color="secondary">The results in plain English. Only the scores are sent to the AI, never your data.</Text>
            </VStack>
          </HStack>
          {explanation && (
            <Token
              label={explanation.source === "gemini" ? "Written by Google Gemini" : "Built-in summary"}
              size="sm"
              color={explanation.source === "gemini" ? "purple" : "gray"}
            />
          )}
        </HStack>

        {isLoading && <Spinner label="Writing a plain-English explanation…" />}
        {error && <Banner status="error" title="Could not get an explanation" description={error} />}
        {explanation && explanation.note && <Banner status="info" title={explanation.note} />}
        {explanation && !isLoading && (
          <VStack padding={5} className="rounded-md bg-muted">
            <Markdown headingLevelStart={1}>{explanation.text}</Markdown>
          </VStack>
        )}

        {explanation && !isLoading && explanation.source === "gemini" && (
          <HStack>
            <Button label="Write it again" variant="ghost" size="sm" onClick={handleRegenerate} />
          </HStack>
        )}

        <Divider />

        <VStack gap={3}>
          <HStack gap={2} vAlign="center">
            <Icon icon={ChatBubbleLeftEllipsisIcon} color="accent" />
            <Heading level={3}>Ask the AI about your results</Heading>
          </HStack>
          {answers.map((answer, index) => (
            <VStack key={index} gap={1}>
              <Text weight="semibold" color="accent">
                You asked: {answer.question}
              </Text>
              <Markdown density="compact">{answer.text}</Markdown>
            </VStack>
          ))}
          <HStack gap={2} vAlign="end">
            <TextInput
              label="Your question"
              isLabelHidden
              placeholder="e.g. Why is the best model better than the others?"
              value={question}
              onChange={setQuestion}
              onEnter={handleAsk}
              width="100%"
            />
            {/* shrink-0 stops the wide text box from squeezing the button */}
            <HStack className="shrink-0">
              <Button label="Ask" variant="primary" isLoading={isAsking} isDisabled={!question.trim()} onClick={handleAsk} />
            </HStack>
          </HStack>
        </VStack>
      </VStack>
    </Card>
  );
}
