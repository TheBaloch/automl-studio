"use client";
// ModelCheckChart.js
// A closer look at the best model's test answers:
//   classification -> confusion matrix (real class vs predicted class)
//   regression     -> actual vs predicted scatter plot (points near the line = good)

import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

function ConfusionMatrix({ confusion }) {
  // One table row per REAL class; one column per PREDICTED class.
  const rows = [];
  for (let i = 0; i < confusion.labels.length; i++) {
    const row = { actual: confusion.labels[i], index: i };
    for (let j = 0; j < confusion.labels.length; j++) {
      row[`p${j}`] = confusion.matrix[i][j];
    }
    rows.push(row);
  }

  const columns = [
    { key: "actual", header: "Real ↓ / Predicted →", renderCell: (row) => <Text weight="semibold">{row.actual}</Text> },
  ];
  for (let j = 0; j < confusion.labels.length; j++) {
    columns.push({
      key: `p${j}`,
      header: confusion.labels[j],
      align: "end",
      renderCell: (row) => (
        // Correct answers sit on the diagonal (real class = predicted class).
        <Text hasTabularNumbers weight={row.index === j ? "bold" : "normal"} color={row.index === j ? "accent" : "primary"}>
          {row[`p${j}`]}
        </Text>
      ),
    });
  }

  return (
    <VStack gap={2}>
      <Text color="secondary">
        Rows are the real answers, columns are what the model predicted. Highlighted numbers on the diagonal are correct.
      </Text>
      <Table data={rows} columns={columns} idKey="actual" density="compact" dividers="grid" />
    </VStack>
  );
}

function ActualVsPredicted({ points, target }) {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    low = Math.min(low, point.actual, point.predicted);
    high = Math.max(high, point.actual, point.predicted);
  }

  return (
    <VStack gap={2}>
      <Text color="secondary">
        Each dot is one test row: real {target} (across) vs predicted (up). The closer the dots are to the diagonal line,
        the better.
      </Text>
      <VStack height={320} width="100%">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 24, bottom: 24, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis type="number" dataKey="actual" name="Actual" domain={[low, high]} tick={{ fontSize: 11 }} tickFormatter={(v) => Number(v).toPrecision(3)} />
            <YAxis type="number" dataKey="predicted" name="Predicted" domain={[low, high]} tick={{ fontSize: 11 }} tickFormatter={(v) => Number(v).toPrecision(3)} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} />
            <ReferenceLine
              segment={[
                { x: low, y: low },
                { x: high, y: high },
              ]}
              stroke="var(--color-text-secondary)"
              strokeDasharray="4 4"
            />
            <Scatter data={points} fill="var(--color-data-categorical-blue)" fillOpacity={0.6} />
          </ScatterChart>
        </ResponsiveContainer>
      </VStack>
    </VStack>
  );
}

export default function ModelCheckChart({ results }) {
  const hasConfusion = results.task_type === "classification" && results.confusion_matrix;
  const hasScatter = results.task_type === "regression" && results.actual_vs_predicted;
  if (!hasConfusion && !hasScatter) {
    return null;
  }

  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>How the best model did on test rows</Heading>
        {hasConfusion && <ConfusionMatrix confusion={results.confusion_matrix} />}
        {hasScatter && <ActualVsPredicted points={results.actual_vs_predicted} target={results.target} />}
      </VStack>
    </Card>
  );
}
