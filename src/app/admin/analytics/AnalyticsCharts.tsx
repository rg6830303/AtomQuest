"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const COLORS = ["#0f1f3a", "#f59e0b", "#3f63a3", "#10b981", "#ef4444", "#8b5cf6", "#0ea5e9", "#d97706"];

export function AnalyticsCharts({
  thrust,
  uom,
  qoq,
  manager,
  dept,
}: {
  thrust: { name: string; value: number }[];
  uom: { name: string; value: number }[];
  qoq: { quarter: string; progress: number }[];
  manager: { manager: string; rate: number; commented: number; total: number }[];
  dept: { dept: string; goals: number; progress: number }[];
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card p-5">
        <div className="text-base font-bold text-navy-900">Quarter-on-Quarter Progress</div>
        <div className="text-xs text-slate-500">Org-wide weighted achievement per quarter</div>
        <div className="mt-3 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={qoq}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="quarter" />
              <YAxis unit="%" />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Line type="monotone" dataKey="progress" stroke="#0f1f3a" strokeWidth={3} dot={{ r: 5, fill: "#f59e0b" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <div className="text-base font-bold text-navy-900">Department Progress</div>
        <div className="text-xs text-slate-500">Weighted progress per department</div>
        <div className="mt-3 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dept}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="dept" />
              <YAxis unit="%" />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="progress" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <div className="text-base font-bold text-navy-900">Thrust Area Distribution</div>
        <div className="text-xs text-slate-500">Number of goals per thrust area</div>
        <div className="mt-3 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={thrust} dataKey="value" nameKey="name" outerRadius={90} label>
                {thrust.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <div className="text-base font-bold text-navy-900">UoM Mix</div>
        <div className="text-xs text-slate-500">Goal distribution by Unit of Measurement</div>
        <div className="mt-3 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={uom}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3f63a3" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5 lg:col-span-2">
        <div className="text-base font-bold text-navy-900">Manager Effectiveness</div>
        <div className="text-xs text-slate-500">
          Percentage of team check-ins that received a manager comment
        </div>
        <div className="mt-3 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={manager} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" unit="%" />
              <YAxis type="category" dataKey="manager" width={120} />
              <Tooltip formatter={(v: number) => `${v}%`} />
              <Bar dataKey="rate" fill="#10b981" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
