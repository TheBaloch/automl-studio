"use client";
// ResultsSummary.js
// Top of the results screen: the headline numbers, any warnings, and what the
// automatic cleaning did (which columns were used or dropped, and why).

import { BeakerIcon, Bars3Icon, ChartBarIcon, TrophyIcon, ViewColumnsIcon } from "@heroicons/react/24/outline";
import { Banner } from "@astryxdesign/core/Banner";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import StatCard from "./StatCard";

export default function ResultsSummary({ results }) {
  const best = results.leaderboard[0];
  const usedColumns = [...results.used_columns.number, ...results.used_columns.category];

  let taskLabel = results.task_type === "classification" ? "Classification" : "Regression";
  if (results.task_type !== results.detected_task_type) {
    taskLabel += " (your choice)";
  }

  return (
    <VStack gap={4}>
      <Grid columns={{ minWidth: 200 }} gap={4}>
        <StatCard icon={TrophyIcon} label="Best model" value={results.best_model} tone="highlight" />
        <StatCard icon={ChartBarIcon} label={results.metric_name} value={best.score.toFixed(3)} tone="highlight" />
        <StatCard icon={BeakerIcon} label="Task" value={taskLabel} />
        <StatCard icon={Bars3Icon} label="Rows used" value={results.rows_used.toLocaleString()} />
        <StatCard icon={ViewColumnsIcon} label="Input columns" value={usedColumns.length} />
      </Grid>

      {results.warnings.map((warning) => (
        <Banner key={warning} status="warning" title={warning} />
      ))}

      <Banner
        status="info"
        title={`Automatic cleaning: ${usedColumns.length} columns used, ${results.dropped_columns.length} dropped`}
        description="Blanks were filled (median for numbers, most common value for categories), numbers were scaled and categories turned into 0/1 columns."
        collapsible={{ defaultIsOpen: false }}
      >
        <VStack gap={2}>
          <Text>
            <Text weight="semibold">Used:</Text> {usedColumns.join(", ") || "none"}
          </Text>
          {results.dropped_columns.length > 0 && (
            <List>
              {results.dropped_columns.map((item) => (
                <ListItem key={item.column} label={item.column} description={item.reason} />
              ))}
            </List>
          )}
        </VStack>
      </Banner>
    </VStack>
  );
}
