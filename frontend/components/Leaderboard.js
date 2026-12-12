"use client";
// Leaderboard.js
// The ranking of the 6 models, best first (ranked in training.py by weighted F1
// for classification or R² for regression), plus a bar chart of the scores.
// The winner gets the brand colour and a trophy; failed models are marked in red.

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartBarIcon, TrophyIcon, XCircleIcon } from "@heroicons/react/24/outline";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";

import { AXIS_TICK, AXIS_TICK_STRONG, BRAND, GRID_STROKE, TOOLTIP_PROPS } from "@/lib/chartTheme";
import IconTile from "./IconTile";

function formatScore(value) {
  if (value === null || value === undefined) {
    return "–";
  }
  return Number(value).toFixed(4);
}

// Which metric columns to show depends on the task. The first one ranks the models.
function metricColumns(taskType) {
  if (taskType === "classification") {
    return [
      { key: "f1", header: "F1 (weighted)", isRanking: true },
      { key: "accuracy", header: "Accuracy" },
    ];
  }
  return [
    { key: "r2", header: "R²", isRanking: true },
    { key: "rmse", header: "RMSE (avg. error)" },
  ];
}

function RankCell({ row, isBest }) {
  if (isBest) {
    return <Icon icon={TrophyIcon} color="accent" label="Rank 1, best model" />;
  }
  return (
    <Text hasTabularNumbers color="secondary">
      {row.rank ?? "–"}
    </Text>
  );
}

export default function Leaderboard({ results }) {
  const metrics = metricColumns(results.task_type);

  const columns = [
    {
      key: "rank",
      header: "#",
      width: 56,
      renderCell: (row) => <RankCell row={row} isBest={row.model === results.best_model} />,
    },
    {
      key: "model",
      header: "Model",
      width: "36%",
      renderCell: (row) => {
        const isBest = row.model === results.best_model;
        return (
          <HStack gap={2} vAlign="center">
            <Text weight={isBest ? "bold" : "normal"} color={isBest ? "accent" : "primary"}>
              {row.model}
            </Text>
            {isBest && <Token label="Best" size="sm" color="green" />}
            {row.status !== "ok" && <Token label="Failed" size="sm" color="red" icon={<Icon icon={XCircleIcon} />} />}
          </HStack>
        );
      },
    },
  ];
  for (const metric of metrics) {
    columns.push({
      key: metric.key,
      header: metric.header,
      align: "end",
      renderCell: (row) => {
        if (row.status !== "ok") {
          return <Text color="secondary">–</Text>;
        }
        const isBest = row.model === results.best_model;
        return (
          <Text
            hasTabularNumbers
            weight={metric.isRanking ? "semibold" : "normal"}
            color={isBest && metric.isRanking ? "accent" : "primary"}
          >
            {formatScore(row[metric.key])}
          </Text>
        );
      },
    });
  }
  columns.push({
    key: "train_seconds",
    header: "Train time",
    align: "end",
    renderCell: (row) => (
      <Text hasTabularNumbers color="secondary">
        {row.train_seconds}s
      </Text>
    ),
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
    <Card padding={6}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <IconTile icon={ChartBarIcon} />
          <VStack gap={0.5}>
            <Heading level={2}>Leaderboard</Heading>
            <Text color="secondary">
              Each model learned from {results.train_rows.toLocaleString()} rows and was scored on{" "}
              {results.test_rows.toLocaleString()} rows it had never seen. Ranked by {results.metric_name}, where 1.0 is perfect.
            </Text>
          </VStack>
        </HStack>

        <Table data={results.leaderboard} columns={columns} idKey="model" hasHover />

        {failed.map((row) => (
          <Text key={row.model} className="text-error">
            {row.model} failed: {row.error}
          </Text>
        ))}

        <VStack height={250} width="100%">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
              <XAxis type="number" domain={[0, 1]} tick={AXIS_TICK} />
              <YAxis type="category" dataKey="model" width={150} tick={AXIS_TICK_STRONG} />
              <Tooltip {...TOOLTIP_PROPS} formatter={(value) => [Number(value).toFixed(4), results.metric_name]} />
              <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={22}>
                {chartData.map((entry) => (
                  // The winner in full brand colour, the rest as a lighter tint of it.
                  <Cell key={entry.model} fill={BRAND} fillOpacity={entry.isBest ? 1 : 0.3} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VStack>
      </VStack>
    </Card>
  );
}
