"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect } from "react";
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface BarChartProps {
  data: { label: string; value: number; color: string }[];
}

export function BarChart({ data }: BarChartProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-[200px] w-full mt-4 bg-surface-alt rounded-xl animate-pulse" />;

  return (
    <div className="h-[200px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={1}>
        <RechartsBarChart data={data} layout="vertical" margin={{ left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--mc-bordure)" />
          <XAxis type="number" hide />
          <YAxis dataKey="label" type="category" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 10}} width={100} />
          <Tooltip 
            cursor={{fill: "var(--mc-surface-alt)"}}
            contentStyle={{ backgroundColor: "var(--mc-surface)", color: "var(--mc-texte)", border: "1px solid var(--mc-bordure)", borderRadius: "12px", fontSize: "12px" }}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}
