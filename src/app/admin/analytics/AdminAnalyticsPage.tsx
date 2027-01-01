"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function AdminAnalyticsPage({ data }: {
  data: { name: string; count: number }[] | null;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">FIRST-PARTY ANALYTICS</h1>
        <p className="text-sm text-[#000000]/70">
          All-time totals as of the latest refresh. PDF downloads count link clicks. Ordering clicks do not confirm purchases.
        </p>
      </div>

      <div className="bg-white rounded-2xl border-2 border-[#000000] p-6 h-96">
        {!data ? (
          <p role="alert" className="text-sm font-bold">Analytics unavailable. Refresh to retry.</p>
        ) : (
          <>
            <p className="sr-only">{data.map(row => row.name + " " + row.count).join(", ")}</p>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 700 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#D51519" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
      </div>
    </div>
  );
}
