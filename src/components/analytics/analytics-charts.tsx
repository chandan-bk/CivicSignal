"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardSummary } from "@/types/civic";

const PRIORITY_COLORS: Record<string, string> = {
  Critical: "#ef4444",
  High: "#f59e0b",
  Medium: "#b9f33d",
  Low: "#10b981",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#111916",
  border: "1px solid #283b32",
  borderRadius: "6px",
  fontSize: "12px",
  color: "#f1f5f3",
};

export function AnalyticsCharts({ summary }: { summary: DashboardSummary }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 1. Complaints Over Time */}
      <Card>
        <CardHeader>
          <CardTitle>7-Day Complaint & Resolution Trend</CardTitle>
          <CardDescription>
            Daily incoming citizen reports compared against resolved cases
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={summary.daily_trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d26" />
              <XAxis dataKey="date" stroke="#7c9288" fontSize={11} />
              <YAxis allowDecimals={false} stroke="#7c9288" fontSize={11} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="submitted"
                name="Submitted"
                stroke="#b9f33d"
                fill="#b9f33d"
                fillOpacity={0.18}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.16}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 2. Severity / Priority Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Severity Priority Distribution</CardTitle>
          <CardDescription>
            Breakdown of incidents across Critical, High, Medium, and Low tiers
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.priority_breakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d26" />
              <XAxis dataKey="priority" stroke="#7c9288" fontSize={11} />
              <YAxis allowDecimals={false} stroke="#7c9288" fontSize={11} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Complaints" radius={[4, 4, 0, 0]}>
                {summary.priority_breakdown.map((entry) => (
                  <Cell
                    key={entry.priority}
                    fill={PRIORITY_COLORS[entry.priority] ?? "#b9f33d"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 3. Category Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Issue Category Volume</CardTitle>
          <CardDescription>
            Most frequently reported urban infrastructure categories
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={summary.category_breakdown}
              layout="vertical"
              margin={{ left: 20, right: 16 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d26" />
              <XAxis type="number" allowDecimals={false} stroke="#7c9288" fontSize={11} />
              <YAxis
                type="category"
                dataKey="category"
                stroke="#98aba2"
                fontSize={10}
                width={135}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="count"
                name="Reports"
                fill="#b9f33d"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 4. Department Workload & Resolution */}
      <Card>
        <CardHeader>
          <CardTitle>Department Workload & Resolution</CardTitle>
          <CardDescription>
            Assigned versus resolved incidents by municipal department
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.department_performance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d26" />
              <XAxis
                dataKey="department"
                stroke="#7c9288"
                fontSize={10}
                interval={0}
                angle={-18}
                textAnchor="end"
                height={62}
              />
              <YAxis allowDecimals={false} stroke="#7c9288" fontSize={11} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar
                dataKey="assigned"
                name="Assigned"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="resolved"
                name="Resolved"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
