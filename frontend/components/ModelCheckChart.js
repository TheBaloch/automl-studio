"use client";
// ModelCheckChart.js
// A closer look at the best model's test answers:
//   classification -> confusion matrix heatmap (real class vs predicted class):
//                     correct answers (the diagonal) in green, mistakes in red,
//                     darker = more rows
//   regression     -> actual vs predicted scatter plot (points near the line = good)

import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircleIcon } from "@heroicons/react/24/outline";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { AXIS_TICK, BRAND, GRID_STROKE, TOOLTIP_PROPS } from "@/lib/chartTheme";
import IconTile from "./IconTile";

// Background for one heatmap cell. The colour strength grows with the share of
// that real class's rows in the cell (capped so the number stays readable).
function cellBackground(count, rowTotal, isCorrect) {
  const share = rowTotal > 0 ? count / rowTotal : 0;
  const strength = Math.round(8 + share * 40); // 8% .. 48%
  const colour = isCorrect ? "var(--color-success)" : "var(--color-error)";
  if (count === 0) {
    return "var(--color-background-muted)";
  }
  return `color-mix(in oklab, ${colour} ${strength}%, var(--color-background-card))`;
}

function ConfusionMatrix({ confusion }) {
  const labels = confusion.labels;
  const size = labels.length;

  // Grid: one header column for real labels + one column per predicted label.
  const cells = [];
  cells.push(
    <Text key="corner" type="supporting" color="secondary">
      Real ↓ · Predicted →
    </Text>
  );
  for (let j = 0; j < size; j++) {
    cells.push(
      <Text key={`head-${j}`} weight="semibold" justify="center">
        {labels[j]}
      </Text>
    );
  }
  for (let i = 0; i < size; i++) {
    let rowTotal = 0;
    for (let j = 0; j < size; j++) {
      rowTotal += confusion.matrix[i][j];
    }
    cells.push(
      <Text key={`label-${i}`} weight="semibold">
        {labels[i]}
      </Text>
    );
    for (let j = 0; j < size; j++) {
      const count = confusion.matrix[i][j];
      const isCorrect = i === j;
      cells.push(
        <VStack
          key={`cell-${i}-${j}`}
          paddingBlock={3}
          hAlign="center"
          className="rounded-md"
          style={{ background: cellBackground(count, rowTotal, isCorrect) }}
        >
          <Text size="lg" weight={isCorrect ? "bold" : "medium"} hasTabularNumbers>
            {count}
          </Text>
          <Text type="supporting" color="secondary">
            {isCorrect ? "correct" : "wrong"}
          </Text>
        </VStack>
      );
    }
  }

  return (
    <VStack gap={3}>
      <Text color="secondary">
        Each row is the real answer, each column what the model predicted. Green cells on the diagonal are correct; red cells
        are mistakes. Stronger colour means more rows.
      </Text>
      {/* A CSS grid: a narrow first column for the real labels, then one equal column per predicted class. */}
      <VStack
        className="grid gap-1.5 items-center"
        style={{ gridTemplateColumns: `minmax(72px, max-content) repeat(${size}, minmax(0, 1fr))` }}
      >
        {cells}
      </VStack>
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
        Each dot is one test row: real {target} (across) vs predicted (up). The closer the dots are to the dashed line, the
        better.
      </Text>
      <VStack height={340} width="100%">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 24, bottom: 24, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
            <XAxis type="number" dataKey="actual" name="Actual" domain={[low, high]} tick={AXIS_TICK} tickFormatter={(v) => Number(v).toPrecision(3)} />
            <YAxis type="number" dataKey="predicted" name="Predicted" domain={[low, high]} tick={AXIS_TICK} tickFormatter={(v) => Number(v).toPrecision(3)} />
            <Tooltip {...TOOLTIP_PROPS} cursor={{ strokeDasharray: "3 3" }} />
            <ReferenceLine
              segment={[
                { x: low, y: low },
                { x: high, y: high },
              ]}
              stroke="var(--color-text-secondary)"
              strokeDasharray="5 5"
            />
            <Scatter data={points} fill={BRAND} fillOpacity={0.55} />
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
    <Card padding={6}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <IconTile icon={CheckCircleIcon} />
          <Heading level={2}>How the best model did on test rows</Heading>
        </HStack>
        {hasConfusion && <ConfusionMatrix confusion={results.confusion_matrix} />}
        {hasScatter && <ActualVsPredicted points={results.actual_vs_predicted} target={results.target} />}
      </VStack>
    </Card>
  );
}
