"use client";

import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconColor?: string;       // e.g. "text-primary-400"
  iconBg?: string;          // e.g. "bg-primary-500/10"
  trend?: {
    value: string;          // e.g. "+12%"
    positive?: boolean;
  };
  sublabel?: string;
  className?: string;
  /** @deprecated sans effet (charte : pas de halo) */
  gradient?: boolean;
  /** @deprecated sans effet (charte : pas de halo) */
  accentColor?: string;
}

export function StatCard({
  label,
  value,
  icon,
  iconColor = "text-texte-action",
  iconBg = "bg-action-soft",
  trend,
  sublabel,
  className = "",
}: StatCardProps) {
  return (
    <div
      className={`relative group bg-surface border border-bordure rounded-2xl p-5 overflow-hidden ${className}`}
    >
      <div className="relative">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className={`p-2.5 rounded-xl ${iconBg} ${iconColor}`}>
            {icon}
          </div>
          {trend && (
            <span
              className={`text-xs font-semibold px-2 py-1 rounded-lg ${
                trend.positive !== false
                  ? "bg-succes-soft text-succes"
                  : "bg-danger-soft text-danger"
              }`}
            >
              {trend.value}
            </span>
          )}
        </div>

        {/* Value */}
        <p className="text-3xl font-extrabold text-texte tracking-tight mb-0.5">
          {value === null || value === undefined ? (
            <span className="text-texte-discret text-lg">-</span>
          ) : (
            value
          )}
        </p>

        {/* Label */}
        <p className="text-sm text-texte-discret">{label}</p>

        {/* Sublabel */}
        {sublabel && (
          <p className="text-xs text-texte-discret mt-1">{sublabel}</p>
        )}
      </div>
    </div>
  );
}
