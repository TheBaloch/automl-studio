"use client";
// DataOverview.js
// Step 2 (top half): what's in the dataset? Size, missing values, a table of
// columns, a chart for any column, and the first 10 rows.
// Everything shown comes from the small "profile" the backend sent (profiling.py).

import { useState } from "react";
import {
  Bars3Icon,
  DocumentTextIcon,
  QuestionMarkCircleIcon,
  Square2StackIcon,
  ViewColumnsIcon,
  ChartBarIcon,
  TableCellsIcon,
} from "@heroicons/react/24/outline";
import { Banner } from "@astryxdesign/core/Banner";
import { HStack } from "@astryxdesign/core/HStack";
import { Token } from "@astryxdesign/core/Token";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import ColumnChart from "./ColumnChart";
import IconTile from "./IconTile";
import StatCard from "./StatCard";

// Plain-English names and tag colours for the column kinds from column_rules.py.
// Colour is never the only signal: the tag text says the same thing.
const KIND_LOOKS = {
  number: { label: "Number", color: "blue" },
  category: { label: "Category", color: "purple" },
  boolean: { label: "Yes/No", color: "teal" },
  date: { label: "Date · ignored", color: "gray" },
  text: { label: "Free text · ignored", color: "gray" },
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
      renderCell: (column) => {
        const look = KIND_LOOKS[column.kind] || { label: column.kind, color: "default" };
        return (
          <HStack gap={1} wrap="wrap">
            <Token label={look.label} size="sm" color={look.color} />
            {column.looks_like_id && <Token label="ID · ignored" size="sm" color="gray" />}
          </HStack>
        );
      },
    },
    {
      key: "missing",
      header: "Missing",
      align: "end",
      renderCell: (column) =>
        column.missing > 0 ? (
          <Text hasTabularNumbers weight="semibold" className="text-warning">
            {column.missing} ({column.missing_percent}%)
          </Text>
        ) : (
          <Text hasTabularNumbers color="secondary">
            0
          </Text>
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
      <Grid columns={{ minWidth: 190 }} gap={4}>
        <StatCard icon={DocumentTextIcon} label="File" value={profile.file_name} />
        <StatCard icon={Bars3Icon} label="Rows" value={profile.rows.toLocaleString()} />
        <StatCard icon={ViewColumnsIcon} label="Columns" value={profile.column_count} />
        <StatCard icon={QuestionMarkCircleIcon} label="Missing cells" value={`${profile.missing_percent}%`} />
        <StatCard icon={Square2StackIcon} label="Duplicate rows" value={profile.duplicate_rows.toLocaleString()} />
      </Grid>

      {profile.notes.map((note) => (
        <Banner key={note} status="info" title={note} />
      ))}

      <Card padding={6}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="center">
            <IconTile icon={ViewColumnsIcon} />
            <Heading level={2}>Columns</Heading>
          </HStack>
          <Table data={profile.columns} columns={columnTableColumns} idKey="name" density="compact" hasHover />
        </VStack>
      </Card>

      <Card padding={6}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="center">
            <IconTile icon={ChartBarIcon} />
            <Heading level={2}>Look at a column</Heading>
          </HStack>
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

      <Card padding={6}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="center">
            <IconTile icon={TableCellsIcon} />
            <Heading level={2}>First {profile.preview.length} rows</Heading>
          </HStack>
          <Table data={previewRows} columns={previewColumns} idKey="__row_number" density="compact" textOverflow="truncate" />
        </VStack>
      </Card>
    </VStack>
  );
}
