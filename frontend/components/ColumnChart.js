"use client";
// ColumnChart.js
// One bar chart for one column of the data overview:
//   number column   -> histogram (how many rows fall in each value range)
//   category column -> the 10 most common values
// The bars are already counted by the backend (profiling.py); we only draw them.

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function ColumnChart({ column }) {
  if (!column || column.chart.length === 0) {
    return <Text color="secondary">No values to chart.</Text>;
  }

  const isNumber = column.kind === "number";

  // Tilt category labels only when they are long, so they don't overlap.
  let hasLongLabels = false;
  for (const bar of column.chart) {
    if (bar.label.length > 8) {
      hasLongLabels = true;
    }
  }
  const tiltLabels = !isNumber && hasLongLabels;

  return (
    <VStack height={280} width="100%">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={column.chart} margin={{ top: 8, right: 16, bottom: tiltLabels ? 48 : 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
            interval={isNumber ? 3 : 0}
            angle={tiltLabels ? -30 : 0}
            textAnchor={tiltLabels ? "end" : "middle"}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }} />
          <Tooltip formatter={(value) => [value, "rows"]} />
          <Bar dataKey="count" fill="var(--color-data-categorical-blue)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </VStack>
  );
}
