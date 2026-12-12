"use client";
// FeatureImportanceChart.js
// "Which columns mattered most?" Bars come from permutation importance
// (backend/importance.py): how much the best model's score drops when that
// column's values are shuffled. Longer bar = the model relies on it more.

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

const MAX_BARS = 15;

export default function FeatureImportanceChart({ results }) {
  const data = results.feature_importance.slice(0, MAX_BARS);
  // Each bar is about 28px tall, so the chart grows with the number of columns.
  const chartHeight = Math.max(160, data.length * 28 + 40);

  return (
    <Card>
      <VStack gap={3}>
        <VStack gap={1}>
          <Heading level={2}>What mattered most</Heading>
          <Text color="secondary">
            How much the {results.best_model} score drops when a column is shuffled. A bigger drop means the model relies on
            that column more. A value near zero (or below) means the column barely helped.
          </Text>
        </VStack>
        <VStack height={chartHeight} width="100%">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }} />
              <YAxis
                type="category"
                dataKey="feature"
                width={160}
                interval={0}
                tick={{ fontSize: 12, fill: "var(--color-text-primary)" }}
              />
              <Tooltip formatter={(value) => [Number(value).toFixed(4), "Score drop"]} />
              <Bar dataKey="importance" fill="var(--color-data-categorical-blue)" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </VStack>
      </VStack>
    </Card>
  );
}
