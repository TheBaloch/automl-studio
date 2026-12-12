"use client";
// Leaderboard.js
// The ranking of the 6 models, best first (ranked in training.py by weighted F1
// for classification or R² for regression), plus a bar chart of the scores.

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

function formatScore(value) {
  if (value === null || value === undefined) {
    return "–";
  }
  return Number(value).toFixed(4);
}

// Which metric columns to show depends on the task.
function metricColumns(taskType) {
  if (taskType === "classification") {
    return [
      { key: "f1", header: "F1 (weighted)", hint: "Ranking metric" },
      { key: "accuracy", header: "Accuracy" },
    ];
  }
  return [
    { key: "r2", header: "R²", hint: "Ranking metric" },
    { key: "rmse", header: "RMSE (avg. error)" },
  ];
}

export default function Leaderboard({ results }) {
  const metrics = metricColumns(results.task_type);

  const columns = [
    { key: "rank", header: "#", width: 48, renderCell: (row) => <Text hasTabularNumbers>{row.rank ?? "–"}</Text> },
    {
      key: "model",
      header: "Model",
      renderCell: (row) => (
        <HStack gap={2} vAlign="center">
          <Text weight={row.model === results.best_model ? "bold" : "normal"}>{row.model}</Text>
          {row.model === results.best_model && <Text color="accent" weight="semibold">★ Best</Text>}
        </HStack>
      ),
    },
  ];
  for (const metric of metrics) {
    columns.push({
      key: metric.key,
      header: metric.header,
      align: "end",
      renderCell: (row) =>
        row.status === "ok" ? (
          <Text hasTabularNumbers weight={metric.hint ? "semibold" : "normal"}>{formatScore(row[metric.key])}</Text>
        ) : (
          <Text color="secondary">failed</Text>
        ),
    });
  }
  columns.push({
    key: "train_seconds",
    header: "Train time",
    align: "end",
    renderCell: (row) => <Text hasTabularNumbers color="secondary">{row.train_seconds}s</Text>,
  });

  // Chart: only models that trained; negative R² is shown as 0 so bars stay readable.
  const chartData = [];
  for (const row of results.leaderboard) {
    if (row.status === "ok") {
      chartData.push({ model: row.model, score: Math.max(0, row.score), isBest: row.model === results.best_model });
    }
  }

  const failed = results.leaderboard.filter((row) => row.status !== "ok");

  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>Leaderboard</Heading>
          <Text color="secondary">
            Each model learned from {results.train_rows.toLocaleString()} rows and was scored on{" "}
            {results.test_rows.toLocaleString()} rows it had never seen. Ranked by {results.metric_name} (1.0 is perfect).
          </Text>
        </VStack>

        <Table data={results.leaderboard} columns={columns} idKey="model" hasHover />

        {failed.map((row) => (
          <Text key={row.model} color="secondary">
            {row.model} failed: {row.error}
          </Text>
        ))}

        <VStack height={260} width="100%">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
              <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }} />
              <YAxis type="category" dataKey="model" width={150} tick={{ fontSize: 12, fill: "var(--color-text-primary)" }} />
              <Tooltip formatter={(value) => [Number(value).toFixed(4), results.metric_name]} />
              <Bar dataKey="score" radius={[0, 3, 3, 0]}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.model}
                    fill={entry.isBest ? "var(--color-data-categorical-blue)" : "var(--color-data-neutral)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VStack>
      </VStack>
    </Card>
  );
}
