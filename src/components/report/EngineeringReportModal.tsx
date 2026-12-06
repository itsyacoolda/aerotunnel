/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AerodynamicState,
  AeroTelemetry,
  LoadedModelInfo,
  OptimizationRecommendation,
  PolarDataPoint,
} from '../../types/aerodynamics';
import { Printer, Download, Copy, X, Check, FileText } from 'lucide-react';

interface EngineeringReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: AeroTelemetry;
  aeroState: AerodynamicState;
  modelInfo: LoadedModelInfo;
  polarSweep: PolarDataPoint[];
  recommendations: OptimizationRecommendation[];
}

export const EngineeringReportModal: React.FC<EngineeringReportModalProps> = ({
  isOpen,
  onClose,
  telemetry,
  aeroState,
  modelInfo,
  polarSweep,
  recommendations,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const testId = `TR-${new Date().getFullYear()}-MIT-${Math.floor(1000 + Math.random() * 9000)}`;
  const testDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = ['Alpha (deg)', 'Lift Coeff (Cl)', 'Drag Coeff (Cd)', 'L/D Ratio', 'Stall Flag'];
    const rows = polarSweep.map((p) => [
      p.alpha,
      p.cl.toFixed(4),
      p.cd.toFixed(4),
      p.liftToDrag.toFixed(2),
      p.stalled ? 'STALLED' : 'ATTACHED',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AeroTunnel_${modelInfo.id}_polar_telemetry.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopySummary = () => {
    const summaryText = `AEROTUNNEL 3D TEST BENCH REPORT
Specimen: ${modelInfo.name}
Test ID: ${testId} | Date: ${testDate}
Investigator: Shayaan (Grade 11 PCM+CS, MIT Portfolio)
Freestream Velocity: ${telemetry.velocity} m/s (Mach ${telemetry.machNumber})
Reynolds Number (Re): ${telemetry.reynoldsNumber.toLocaleString()}
Dynamic Pressure (q): ${telemetry.dynamicPressure} Pa
Drag Coefficient (Cd): ${telemetry.dragCoefficient}
Lift Coefficient (Cl): ${telemetry.liftCoefficient}
Lift-to-Drag Ratio (L/D): ${telemetry.liftToDragRatio}
Total Drag Force: ${telemetry.dragForce} N
Total Lift Force: ${telemetry.liftForce} N
Power Dissipation: ${(telemetry.powerOvercomeDrag / 1000).toFixed(2)} kW (${telemetry.powerHorsepower} HP)
Frontal Projected Area: ${telemetry.frontalArea} m²
Aero Efficiency Rating: Grade ${telemetry.aeroEfficiencyGrade}`;

    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Generate SVG coordinates for Cl vs Alpha curve
  const svgWidth = 420;
  const svgHeight = 220;
  const padLeft = 45;
  const padBottom = 35;
  const padRight = 20;
  const padTop = 20;

  const minAlpha = -14;
  const maxAlpha = 24;
  const minCl = -1.0;
  const maxCl = 2.0;

  const scaleX = (alpha: number) =>
    padLeft + ((alpha - minAlpha) / (maxAlpha - minAlpha)) * (svgWidth - padLeft - padRight);
  const scaleYCl = (cl: number) =>
    svgHeight - padBottom - ((cl - minCl) / (maxCl - minCl)) * (svgHeight - padTop - padBottom);

  const clPolylinePoints = polarSweep
    .map((p) => `${scaleX(p.alpha).toFixed(1)},${scaleYCl(p.cl).toFixed(1)}`)
    .join(' ');

  // Generate SVG coordinates for Cd vs Alpha curve
  const minCd = 0.0;
  const maxCd = Math.max(0.8, ...polarSweep.map((p) => p.cd));
  const scaleYCd = (cd: number) =>
    svgHeight - padBottom - ((cd - minCd) / (maxCd - minCd)) * (svgHeight - padTop - padBottom);

  const cdPolylinePoints = polarSweep
    .map((p) => `${scaleX(p.alpha).toFixed(1)},${scaleYCd(p.cd).toFixed(1)}`)
    .join(' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="relative w-full max-w-4xl bg-[#0c1222] border border-slate-700 rounded-xl shadow-2xl p-6 md:p-8 text-slate-200 print:text-black print:bg-white print:border-none print:shadow-none">
        {/* Header Action Bar (Hidden on print) */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">Aerospace Engineering Test Report</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopySummary}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors border border-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Summary'}</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors border border-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-md transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Report Formal Header */}
        <div className="border-b-2 border-slate-700 pb-5 mb-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono tracking-wider text-sky-400 uppercase">
                AeroTunnel 3D Virtual Test Facility · Technical Memorandum
              </span>
              <h1 className="text-2xl font-bold text-white mt-1 print:text-black">
                Aerodynamic Force Analysis & Lift/Drag Polar Evaluation
              </h1>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-2 print:text-slate-600">
                <span>Investigator: <strong className="text-slate-200 print:text-black">Shayaan (Grade 11 PCM+CS, MIT Portfolio)</strong></span>
                <span aria-hidden="true">·</span>
                <span>Ref: <strong className="font-mono text-slate-300 print:text-black">{testId}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Date: {testDate}</span>
              </div>
            </div>

            <div className="flex flex-col items-start md:items-end">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Specimen Classification</span>
              <span className="text-sm font-semibold text-white print:text-black">{modelInfo.name}</span>
              <span className="text-xs font-mono text-sky-400">Efficiency Grade {telemetry.aeroEfficiencyGrade}</span>
            </div>
          </div>
        </div>

        {/* 1. Atmospheric & Freestream Test Conditions Table */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 print:text-black mb-2">
            1. Atmospheric & Freestream Flow Conditions
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/60 print:bg-slate-100 p-3 rounded-lg border border-slate-800 print:border-slate-300 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Freestream Velocity (v∞)</span>
              <p className="font-mono font-semibold text-white print:text-black">{telemetry.velocity} m/s ({(telemetry.velocity * 3.6).toFixed(1)} km/h)</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Mach Number (M)</span>
              <p className="font-mono font-semibold text-white print:text-black">M {telemetry.machNumber}</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Reynolds Number (Re)</span>
              <p className="font-mono font-semibold text-white print:text-black">{telemetry.reynoldsNumber.toLocaleString()}</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Dynamic Pressure (q)</span>
              <p className="font-mono font-semibold text-white print:text-black">{telemetry.dynamicPressure} Pa</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Air Density (ρ)</span>
              <p className="font-mono font-semibold text-white print:text-black">{aeroState.airDensity.toFixed(3)} kg/m³</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Ambient Temp (T)</span>
              <p className="font-mono font-semibold text-white print:text-black">{(aeroState.temperature - 273.15).toFixed(1)} °C ({aeroState.temperature.toFixed(1)} K)</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Test Angle of Attack (α)</span>
              <p className="font-mono font-semibold text-white print:text-black">{aeroState.angleOfAttack > 0 ? `+${aeroState.angleOfAttack}` : aeroState.angleOfAttack}°</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Yaw Slip Angle (β)</span>
              <p className="font-mono font-semibold text-white print:text-black">{aeroState.yawAngle > 0 ? `+${aeroState.yawAngle}` : aeroState.yawAngle}°</p>
            </div>
          </div>
        </div>

        {/* 2. Aerodynamic Telemetry & Force Synthesis */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 print:text-black mb-2">
            2. Measured Aerodynamic Coefficients & Forces
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/60 print:bg-slate-100 p-3 rounded-lg border border-slate-800 print:border-slate-300 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Drag Coefficient (Cd)</span>
              <p className="font-mono font-bold text-rose-400 print:text-rose-700 text-sm">{telemetry.dragCoefficient.toFixed(4)}</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Lift Coefficient (Cl)</span>
              <p className="font-mono font-bold text-sky-400 print:text-blue-700 text-sm">{telemetry.liftCoefficient.toFixed(4)}</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Lift-to-Drag Ratio (L/D)</span>
              <p className="font-mono font-bold text-emerald-400 print:text-emerald-700 text-sm">{telemetry.liftToDragRatio.toFixed(2)}</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Total Drag Force (Fd)</span>
              <p className="font-mono font-semibold text-white print:text-black text-sm">{telemetry.dragForce.toLocaleString()} N</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Total Lift Force (Fl)</span>
              <p className="font-mono font-semibold text-white print:text-black text-sm">{telemetry.liftForce.toLocaleString()} N</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Power to Overcome Drag</span>
              <p className="font-mono font-semibold text-white print:text-black">{(telemetry.powerOvercomeDrag / 1000).toFixed(2)} kW ({telemetry.powerHorsepower} HP)</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Frontal Projected Area</span>
              <p className="font-mono font-semibold text-white print:text-black">{telemetry.frontalArea} m²</p>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 print:text-slate-500 uppercase">Max Stagnation Pressure</span>
              <p className="font-mono font-semibold text-white print:text-black">{telemetry.stagnationPressureMax} Pa</p>
            </div>
          </div>
        </div>

        {/* 3. Aerodynamic Polar Graphs (Cl vs Alpha, Cd vs Alpha) */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 print:text-black mb-2">
            3. Aerodynamic Polar Curves (Angle of Attack Sweep)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cl vs Alpha */}
            <div className="bg-slate-900/80 print:bg-white p-3 rounded-lg border border-slate-800 print:border-slate-300">
              <span className="text-[11px] font-semibold text-sky-400 print:text-blue-700">
                Lift Polar: Cl vs Angle of Attack (α)
              </span>
              <div className="mt-2 w-full flex justify-center">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full max-w-[400px] h-[190px] overflow-visible"
                >
                  {/* Grid Lines */}
                  <line
                    x1={padLeft}
                    y1={scaleYCl(0)}
                    x2={svgWidth - padRight}
                    y2={scaleYCl(0)}
                    stroke="#475569"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={scaleX(0)}
                    y1={padTop}
                    x2={scaleX(0)}
                    y2={svgHeight - padBottom}
                    stroke="#475569"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {/* Axes */}
                  <line
                    x1={padLeft}
                    y1={svgHeight - padBottom}
                    x2={svgWidth - padRight}
                    y2={svgHeight - padBottom}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={padLeft}
                    y1={padTop}
                    x2={padLeft}
                    y2={svgHeight - padBottom}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />

                  {/* Labels */}
                  <text
                    x={svgWidth / 2}
                    y={svgHeight - 8}
                    fill="#94a3b8"
                    fontSize="10"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    Angle of Attack α (deg)
                  </text>
                  <text
                    x={12}
                    y={svgHeight / 2}
                    fill="#94a3b8"
                    fontSize="10"
                    textAnchor="middle"
                    transform={`rotate(-90 12 ${svgHeight / 2})`}
                    fontFamily="monospace"
                  >
                    Cl
                  </text>

                  {/* Curve */}
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    points={clPolylinePoints}
                  />

                  {/* Current operating point marker */}
                  <circle
                    cx={scaleX(aeroState.angleOfAttack)}
                    cy={scaleYCl(telemetry.liftCoefficient)}
                    r="5"
                    fill="#38bdf8"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </div>

            {/* Cd vs Alpha */}
            <div className="bg-slate-900/80 print:bg-white p-3 rounded-lg border border-slate-800 print:border-slate-300">
              <span className="text-[11px] font-semibold text-rose-400 print:text-rose-700">
                Drag Polar: Cd vs Angle of Attack (α)
              </span>
              <div className="mt-2 w-full flex justify-center">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full max-w-[400px] h-[190px] overflow-visible"
                >
                  {/* Grid Lines */}
                  <line
                    x1={padLeft}
                    y1={scaleYCd(0.2)}
                    x2={svgWidth - padRight}
                    y2={scaleYCd(0.2)}
                    stroke="#475569"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={scaleX(0)}
                    y1={padTop}
                    x2={scaleX(0)}
                    y2={svgHeight - padBottom}
                    stroke="#475569"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {/* Axes */}
                  <line
                    x1={padLeft}
                    y1={svgHeight - padBottom}
                    x2={svgWidth - padRight}
                    y2={svgHeight - padBottom}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={padLeft}
                    y1={padTop}
                    x2={padLeft}
                    y2={svgHeight - padBottom}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />

                  {/* Labels */}
                  <text
                    x={svgWidth / 2}
                    y={svgHeight - 8}
                    fill="#94a3b8"
                    fontSize="10"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    Angle of Attack α (deg)
                  </text>
                  <text
                    x={12}
                    y={svgHeight / 2}
                    fill="#94a3b8"
                    fontSize="10"
                    textAnchor="middle"
                    transform={`rotate(-90 12 ${svgHeight / 2})`}
                    fontFamily="monospace"
                  >
                    Cd
                  </text>

                  {/* Curve */}
                  <polyline
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.5"
                    points={cdPolylinePoints}
                  />

                  {/* Current operating point marker */}
                  <circle
                    cx={scaleX(aeroState.angleOfAttack)}
                    cy={scaleYCd(telemetry.dragCoefficient)}
                    r="5"
                    fill="#f43f5e"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Optimization Recommendations & Aero Engineering Critique */}
        <div className="mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 print:text-black mb-2">
            4. Diagnostic Aerodynamic Recommendations
          </h3>
          <div className="flex flex-col gap-2">
            {recommendations.map((rec, i) => (
              <div
                key={rec.id}
                className="p-3 bg-slate-900/60 print:bg-slate-50 border border-slate-800 print:border-slate-300 rounded-lg text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-white print:text-black">
                    {i + 1}. {rec.title}
                  </span>
                  {rec.estimatedDragReductionPct > 0 && (
                    <span className="font-mono text-[11px] text-emerald-400 print:text-emerald-700">
                      Potential Drag Gain: -{rec.estimatedDragReductionPct}%
                    </span>
                  )}
                </div>
                <p className="text-slate-400 print:text-slate-700 leading-relaxed mb-1">
                  {rec.description}
                </p>
                <p className="text-sky-300 print:text-blue-800 font-medium">
                  Recommendation: {rec.suggestedAction}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Report Footer */}
        <div className="mt-8 pt-4 border-t border-slate-800 print:border-slate-300 flex justify-between items-center text-[11px] text-slate-500 print:text-slate-600">
          <span>AeroTunnel 3D Computational Wind Tunnel Suite</span>
          <span>MIT Admissions Portfolio Project · High School Junior Research</span>
        </div>
      </div>
    </div>
  );
};
