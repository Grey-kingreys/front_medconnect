"use client";
// Dette préexistante, backlog points 21 et 22
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect } from "react";
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
  Cell, PieChart, Pie
} from 'recharts';

// Aspect commun des infobulles : jetons de la charte, lisibles dans tous les thèmes
const TOOLTIP = { backgroundColor: "var(--mc-surface)", color: "var(--mc-texte)", border: "1px solid var(--mc-bordure)", borderRadius: "12px" };

interface ChartProps {
  role: string;
}

const PATIENT_DATA = [
  { month: 'Jan', consultations: 1, medicaments: 2 },
  { month: 'Feb', consultations: 0, medicaments: 1 },
  { month: 'Mar', consultations: 2, medicaments: 3 },
  { month: 'Apr', consultations: 1, medicaments: 2 },
  { month: 'May', consultations: 3, medicaments: 4 },
  { month: 'Jun', consultations: 2, medicaments: 2 },
];

const DOCTOR_DATA = [
  { day: 'Lun', patients: 12, rdv: 15 },
  { day: 'Mar', patients: 18, rdv: 20 },
  { day: 'Mer', patients: 15, rdv: 15 },
  { day: 'Jeu', patients: 22, rdv: 25 },
  { day: 'Ven', patients: 20, rdv: 22 },
  { day: 'Sam', patients: 8, rdv: 10 },
  { day: 'Dim', patients: 0, rdv: 0 },
];

const PIE_DATA = [
  { name: 'Confirmés', value: 400, color: "var(--mc-succes)" },
  { name: 'En attente', value: 300, color: "var(--mc-action)" },
  { name: 'Annulés', value: 100, color: "var(--mc-danger)" },
];

const PHARMACY_DATA = [
  { month: 'Jan', ventes: 45, stock: 90 },
  { month: 'Feb', ventes: 52, stock: 85 },
  { month: 'Mar', ventes: 48, stock: 95 },
  { month: 'Apr', ventes: 61, stock: 80 },
  { month: 'May', ventes: 55, stock: 88 },
  { month: 'Jun', ventes: 67, stock: 75 },
];

const STRUCTURE_DATA = [
  { name: 'Dr. Martin', consultations: 120 },
  { name: 'Dr. Diallo', consultations: 150 },
  { name: 'Dr. Sow', consultations: 90 },
  { name: 'Dr. Keita', consultations: 200 },
];

export default function DashboardCharts({ role }: ChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
        <div className="h-[300px] bg-surface-alt rounded-2xl" />
        <div className="h-[300px] bg-surface-alt rounded-2xl" />
      </div>
    );
  }

  if (role === 'PATIENT') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Suivi des Consultations</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={PATIENT_DATA}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--mc-bordure)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} dy={10} />
                <YAxis hide />
                <Tooltip 
                  contentStyle={TOOLTIP}
                />
                <Area type="monotone" dataKey="consultations" stroke="var(--mc-action)" strokeWidth={3} fill="var(--mc-action-soft)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Consommation Médicaments</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={PATIENT_DATA}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--mc-bordure)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} dy={10} />
                <YAxis hide />
                <Tooltip 
                  cursor={{fill: "var(--mc-surface-alt)"}}
                  contentStyle={TOOLTIP}
                />
                <Bar dataKey="medicaments" fill="var(--mc-succes)" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'MEDECIN') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Activité Hebdomadaire</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={DOCTOR_DATA}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--mc-bordure)" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} />
                <Tooltip 
                  contentStyle={TOOLTIP}
                />
                <Line type="monotone" dataKey="patients" stroke="var(--mc-action)" strokeWidth={3} dot={{ r: 4, fill: "var(--mc-action)" }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="rdv" stroke="var(--mc-succes)" strokeWidth={3} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Statut des RDV</h3>
          <div className="h-[300px] w-full flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={PIE_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {PIE_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-1 gap-2 w-full mt-4">
              {PIE_DATA.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-texte-discret">{item.name}</span>
                  </div>
                  <span className="font-bold text-texte">{Math.round((item.value / 800) * 100)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'PHARMACIEN') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Activité de Dispensation</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={PHARMACY_DATA}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--mc-bordure)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} dy={10} />
                <YAxis hide />
                <Tooltip 
                  contentStyle={TOOLTIP}
                />
                <Bar dataKey="ventes" fill="var(--mc-action)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">État des Stocks (%)</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={PHARMACY_DATA}>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} />
                <YAxis hide domain={[0, 100]} />
                <Tooltip 
                  contentStyle={TOOLTIP}
                />
                <Area type="stepAfter" dataKey="stock" stroke="var(--mc-succes)" fill="var(--mc-succes-soft)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'STRUCTURE_ADMIN') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-12 bg-surface border border-bordure rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-texte-discret uppercase tracking-widest mb-6">Performance de l&apos;Équipe Médicale (Consultations/mois)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={STRUCTURE_DATA} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--mc-bordure)" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: "var(--mc-texte-discret)", fontSize: 12}} width={100} />
                <Tooltip 
                   cursor={{fill: "var(--mc-surface-alt)"}}
                   contentStyle={TOOLTIP}
                />
                <Bar dataKey="consultations" fill="var(--mc-action)" radius={[0, 6, 6, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
