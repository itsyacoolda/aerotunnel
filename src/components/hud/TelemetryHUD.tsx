/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AeroTelemetry, LoadedModelInfo } from '../../types/aerodynamics';
import { Wind, Gauge, Compass, Activity } from 'lucide-react';

interface TelemetryHUDProps {
  telemetry: AeroTelemetry;
  modelInfo: LoadedModelInfo;
}

export const TelemetryHUD: React.FC<TelemetryHUDProps> = ({ telemetry, modelInfo }) => {
  const kmh = (telemetry.velocity * 3.6).toFixed(1);
  const mph = (telemetry.velocity * 2.23694).toFixed(1);
  const kw = (telemetry.powerOvercomeDrag / 1000).toFixed(2);

  // Grade color
  let gradeBadgeColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-950/20';
  if (telemetry.aeroEfficiencyGrade === 'B') {
    gradeBadgeColor = 'text-blue-400 border-blue-500/30 bg-blue-950/20';
  } else if (telemetry.aeroEfficiencyGrade === 'C') {
    gradeBadgeColor = 'text-amber-400 border-amber-500/30 bg-amber-950/20';
  } else if (telemetry.aeroEfficiencyGrade === 'D' || telemetry.aeroEfficiencyGrade === 'F') {
    gradeBadgeColor = 'text-rose-400 border-rose-500/30 bg-rose-950/20';
  }

  return (
    <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      {/* Active Model & Freestream Status */}
      <div className="pointer-events-auto flex items-center gap-3 bg-[#0f172a]/90 backdrop-blur-md px-4 py-2.5 rounded-lg border border-slate-800 shadow-xl">
        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
            <span>Test Specimen</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{modelInfo.triangleCount.toLocaleString()} Polys</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{modelInfo.frontalArea} m² Frontal</span>
          </div>
          <span className="text-sm font-semibold text-white tracking-wide truncate max-w-[240px]">
            {modelInfo.name}
          </span>
        </div>

        <div className="h-7 w-px bg-slate-800" />

        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Efficiency</span>
          <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded border ${gradeBadgeColor}`}>
            Grade {telemetry.aeroEfficiencyGrade}
          </span>
        </div>
      </div>

      {/* Aerodynamic Coefficients Bar */}
      <div className="pointer-events-auto flex items-center gap-2 md:gap-5 bg-[#0f172a]/90 backdrop-blur-md px-4 py-2.5 rounded-lg border border-slate-800 shadow-xl overflow-x-auto max-w-full">
        {/* Cd */}
        <div className="flex flex-col min-w-[70px]">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Drag Coeff (Cd)</span>
          <span className="text-base md:text-lg font-mono font-bold text-rose-400 tabular-nums">
            {telemetry.dragCoefficient.toFixed(4)}
          </span>
        </div>

        <div className="h-6 w-px bg-slate-800 shrink-0" />

        {/* Cl */}
        <div className="flex flex-col min-w-[70px]">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Lift Coeff (Cl)</span>
          <span className="text-base md:text-lg font-mono font-bold text-sky-400 tabular-nums">
            {telemetry.liftCoefficient.toFixed(4)}
          </span>
        </div>

        <div className="h-6 w-px bg-slate-800 shrink-0" />

        {/* L/D */}
        <div className="flex flex-col min-w-[65px]">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">L/D Ratio</span>
          <span className="text-base md:text-lg font-mono font-bold text-emerald-400 tabular-nums">
            {telemetry.liftToDragRatio.toFixed(2)}
          </span>
        </div>

        <div className="h-6 w-px bg-slate-800 shrink-0" />

        {/* Drag Force */}
        <div className="flex flex-col min-w-[75px]">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Drag Force (Fd)</span>
          <span className="text-xs md:text-sm font-mono font-semibold text-slate-200 tabular-nums">
            {telemetry.dragForce.toLocaleString()} N
          </span>
        </div>

        <div className="h-6 w-px bg-slate-800 shrink-0 hidden sm:block" />

        {/* Dynamic Pressure q */}
        <div className="flex flex-col min-w-[75px] hidden sm:flex">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Dyn Pressure (q)</span>
          <span className="text-xs md:text-sm font-mono font-semibold text-slate-200 tabular-nums">
            {telemetry.dynamicPressure.toLocaleString()} Pa
          </span>
        </div>

        <div className="h-6 w-px bg-slate-800 shrink-0 hidden lg:block" />

        {/* Airspeed & Mach */}
        <div className="flex flex-col min-w-[90px] hidden lg:flex">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">Velocity</span>
          <span className="text-xs md:text-sm font-mono font-semibold text-slate-200 tabular-nums">
            {telemetry.velocity} m/s <span className="text-slate-400 text-[11px]">(M {telemetry.machNumber})</span>
          </span>
        </div>
      </div>
    </div>
  );
};
