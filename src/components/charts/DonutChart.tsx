"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface DonutChartProps {
  data: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerSub: string;
  size?: number;
  thickness?: number;
}

export function DonutChart({ data, centerLabel, centerSub }: DonutChartProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-[200px] w-full flex items-center justify-center bg-surface-alt rounded-full animate-pulse mx-auto max-w-[160px]" />;

  return (
    <div className="h-[200px] w-full flex items-center justify-center relative">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={1}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ backgroundColor: "var(--mc-surface)", color: "var(--mc-texte)", border: "1px solid var(--mc-bordure)", borderRadius: "12px", fontSize: "12px" }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute flex flex-col items-center justify-center pointer-events-none">
        <span className="text-2xl font-black text-texte leading-none">{centerLabel}</span>
        <span className="text-[10px] font-bold text-texte-discret uppercase mt-1">{centerSub}</span>
      </div>
    </div>
  );
}
