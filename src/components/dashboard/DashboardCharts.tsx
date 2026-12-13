"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR } from "@/lib/utils/format";

const PIE_COLORS = ["#0B1F3A", "#C9A24B", "#166534", "#475569", "#B45309", "#1E40AF"];

export function DashboardCharts({
  dailySales,
  monthlySales,
  paymentSummary,
}: {
  dailySales: { date: string; sales: number; invoices: number }[];
  monthlySales: { month: string; revenue: number; expenses: number; profit: number }[];
  paymentSummary: { method: string; amount: number }[];
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle>Daily Sales Trend</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          {dailySales.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#5B6472]">
              No sales in selected period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#5B6472" }} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: "#5B6472" }} width={55} />
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0), false)} />
                <Bar dataKey="sales" fill="#0B1F3A" radius={[3, 3, 0, 0]} name="Sales" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Monthly Revenue vs Expenses</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlySales}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE9DC" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#5B6472" }} tickFormatter={(v) => String(v).slice(2)} />
              <YAxis tick={{ fontSize: 10, fill: "#5B6472" }} width={55} />
              <Tooltip formatter={(val) => formatINR(Number(val ?? 0), false)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="revenue" fill="#0B1F3A" name="Revenue" radius={[2, 2, 0, 0]} />
              <Bar dataKey="expenses" fill="#C9A24B" name="Expenses" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Payment Methods</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          {paymentSummary.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#5B6472]">
              No payments recorded in range.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentSummary}
                  dataKey="amount"
                  nameKey="method"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={2}
                >
                  {paymentSummary.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatINR(Number(val ?? 0), false)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
