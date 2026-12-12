"use client";
// FeatureImportanceChart.js
// "Which columns mattered most?" Bars come from permutation importance
// (backend/importance.py): how much the best model's score drops when that
// column's values are shuffled. Longer bar = the model relies on it more.
// Colour fades with rank so the top columns stand out; columns that did not
// help (zero or negative) are grey.

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import { AXIS_TICK, AXIS_TICK_STRONG, BRAND, GRID_STROKE, TOOLTIP_PROPS } from "@/lib/chartTheme";
import IconTile from "./IconTile";

const MAX_BARS = 15;

// Rank 1 is fully opaque, later ranks fade down to 35%.
function opacityForRank(index, count) {
  if (count <= 1) {
    return 1;
  }
  return 1 - (index / (count - 1)) * 0.65;
}

export default function FeatureImportanceChart({ results }) {
  const data = results.feature_importance.slice(0, MAX_BARS);
  // Each bar is about 28px tall, so the chart grows with the number of columns.
  const chartHeight = Math.max(160, data.length * 28 + 40);

  return (
    <Card padding={6}>
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <IconTile icon={AdjustmentsHorizontalIcon} />
          <VStack gap={0.5}>
            <Heading level={2}>What mattered most</Heading>
            <Text color="secondary">
              How much the {results.best_model} score drops when a column is shuffled. A bigger drop means the model relies on
              that column more; near zero means it barely helped.
            </Text>
          </VStack>
        </HStack>
        <VStack height={chartHeight} width="100%">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
              <XAxis type="number" tick={AXIS_TICK} />
              <YAxis type="category" dataKey="feature" width={160} interval={0} tick={AXIS_TICK_STRONG} />
              <Tooltip {...TOOLTIP_PROPS} formatter={(value) => [Number(value).toFixed(4), "Score drop"]} />
              <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                {data.map((entry, index) =>
                  entry.importance > 0 ? (
                    <Cell key={entry.feature} fill={BRAND} fillOpacity={opacityForRank(index, data.length)} />
                  ) : (
                    <Cell key={entry.feature} fill="var(--color-text-disabled)" />
                  )
                )}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VStack>
      </VStack>
    </Card>
  );
}
