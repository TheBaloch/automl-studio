"use client";
// DataOverview.js
// Step 2 (top half): what's in the dataset? Size, missing values, a table of
// columns, a chart for any column, and the first 10 rows.
// Everything shown comes from the small "profile" the backend sent (profiling.py).

import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import ColumnChart from "./ColumnChart";
import StatCard from "./StatCard";

// Plain-English names for the column kinds from column_rules.py.
const KIND_LABELS = {
  number: "Number",
  category: "Category",
  boolean: "Yes/No",
  date: "Date (ignored)",
  text: "Free text (ignored)",
};

function formatNumber(value) {
  if (value === null || value === undefined) {
    return "–";
  }
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
}

function describeStats(column) {
  if (!column.stats) {
    return "";
  }
  const stats = column.stats;
  return `min ${formatNumber(stats.min)} · median ${formatNumber(stats.median)} · max ${formatNumber(stats.max)}`;
}

export default function DataOverview({ profile }) {
  const [chartColumnName, setChartColumnName] = useState(profile.suggested_target);
  const chartColumn = profile.columns.find((column) => column.name === chartColumnName);

  const columnTableColumns = [
    { key: "name", header: "Column", renderCell: (column) => <Text weight="semibold">{column.name}</Text> },
    {
      key: "kind",
      header: "Type",
      renderCell: (column) => (
        <Text color="secondary">
          {KIND_LABELS[column.kind] || column.kind}
          {column.looks_like_id ? " · looks like an ID" : ""}
        </Text>
      ),
    },
    {
      key: "missing",
      header: "Missing",
      align: "end",
      renderCell: (column) => (
        <Text hasTabularNumbers>{column.missing > 0 ? `${column.missing} (${column.missing_percent}%)` : "0"}</Text>
      ),
    },
    { key: "unique", header: "Unique values", align: "end", renderCell: (column) => <Text hasTabularNumbers>{column.unique}</Text> },
    { key: "stats", header: "Range", renderCell: (column) => <Text color="secondary">{describeStats(column)}</Text> },
  ];

  // Preview table: one column per dataset column. Rows get an index as their id.
  const previewColumns = profile.columns.map((column) => ({
    key: column.name,
    header: column.name,
    renderCell: (row) => <Text>{row[column.name] === null ? "–" : String(row[column.name])}</Text>,
  }));
  const previewRows = profile.preview.map((row, index) => ({ ...row, __row_number: index }));

  const columnOptions = profile.columns.map((column) => ({ value: column.name, label: column.name }));

  return (
    <VStack gap={6}>
      <Grid columns={{ minWidth: 160 }} gap={4}>
        <StatCard label="File" value={profile.file_name} />
        <StatCard label="Rows" value={profile.rows.toLocaleString()} />
        <StatCard label="Columns" value={profile.column_count} />
        <StatCard label="Missing cells" value={`${profile.missing_percent}%`} />
        <StatCard label="Duplicate rows" value={profile.duplicate_rows.toLocaleString()} />
      </Grid>

      {profile.notes.map((note) => (
        <Banner key={note} status="info" title={note} />
      ))}

      <Card>
        <VStack gap={3}>
          <Heading level={2}>Columns</Heading>
          <Table data={profile.columns} columns={columnTableColumns} idKey="name" density="compact" hasHover />
        </VStack>
      </Card>

      <Card>
        <VStack gap={3}>
          <Heading level={2}>Look at a column</Heading>
          <Selector
            label="Column to chart"
            options={columnOptions}
            value={chartColumnName}
            onChange={setChartColumnName}
            hasSearch
            width={320}
          />
          {chartColumn && (
            <Text color="secondary">
              {chartColumn.kind === "number" ? "How the values are spread out." : "The most common values."}{" "}
              {describeStats(chartColumn)}
            </Text>
          )}
          <ColumnChart column={chartColumn} />
        </VStack>
      </Card>

      <Card>
        <VStack gap={3}>
          <Heading level={2}>First {profile.preview.length} rows</Heading>
          <Table data={previewRows} columns={previewColumns} idKey="__row_number" density="compact" textOverflow="truncate" />
        </VStack>
      </Card>
    </VStack>
  );
}
