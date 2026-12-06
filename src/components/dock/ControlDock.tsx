/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AerodynamicState,
  AeroTelemetry,
  CameraViewPreset,
  FlowVisualOptions,
  LoadedModelInfo,
  ModelPresetId,
  OptimizationRecommendation,
} from '../../types/aerodynamics';
import {
  Wind,
  Layers,
  Box,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Upload,
  RotateCcw,
  Eye,
  FileText,
  Sliders,
  Plane,
  Car,
  Compass,
} from 'lucide-react';

interface ControlDockProps {
  aeroState: AerodynamicState;
  onAeroStateChange: (state: AerodynamicState) => void;
  visualOptions: FlowVisualOptions;
  onVisualOptionsChange: (opts: FlowVisualOptions) => void;
  activeModelId: ModelPresetId;
  onSelectPreset: (id: ModelPresetId) => void;
  onUploadFile: (file: File) => void;
  telemetry: AeroTelemetry;
  recommendations: OptimizationRecommendation[];
  cameraPreset: CameraViewPreset;
  onCameraPresetChange: (preset: CameraViewPreset) => void;
  onOpenReport: () => void;
  isLoadingModel?: boolean;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  aeroState,
  onAeroStateChange,
  visualOptions,
  onVisualOptionsChange,
  activeModelId,
  onSelectPreset,
  onUploadFile,
  telemetry,
  recommendations,
  cameraPreset,
  onCameraPresetChange,
  onOpenReport,
  isLoadingModel,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'flow' | 'visuals' | 'models' | 'optimizer'>('flow');

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadFile(e.target.files[0]);
    }
  };

  const handleResetAttitude = () => {
    onAeroStateChange({
      ...aeroState,
      angleOfAttack: 0,
      yawAngle: 0,
    });
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[95vw] max-w-[940px] transition-transform duration-300">
      {/* Collapse / Expand Tab Button */}
      <div className="flex justify-center -mb-px">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 bg-[#0f172a] hover:bg-slate-800 border-t border-x border-slate-700 rounded-t-md transition-colors shadow-lg"
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
              <span>Show Test Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Hide Controls</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Container */}
      {!isCollapsed && (
        <div className="bg-[#0f172a]/95 backdrop-blur-xl border border-slate-800 rounded-xl shadow-2xl p-3 md:p-4 text-slate-200">
          {/* Top Control Bar: Tabs & Quick Actions */}
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-3 gap-2 flex-wrap">
            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 p-0.5 bg-slate-900 rounded-lg">
              <button
                onClick={() => setActiveTab('flow')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  activeTab === 'flow'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>Flow & Attitude</span>
              </button>

              <button
                onClick={() => setActiveTab('visuals')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  activeTab === 'visuals'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Flow Visuals</span>
              </button>

              <button
                onClick={() => setActiveTab('models')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  activeTab === 'models'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>Models & CAD</span>
              </button>

              <button
                onClick={() => setActiveTab('optimizer')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors relative ${
                  activeTab === 'optimizer'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>Aero Optimizer</span>
                {recommendations.some((r) => r.severity === 'critical') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                )}
              </button>
            </div>

            {/* Camera View Switcher & Report Action */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg text-xs">
                {(['perspective', 'top', 'side', 'front'] as CameraViewPreset[]).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => onCameraPresetChange(preset)}
                    className={`px-2 py-1 rounded capitalize transition-colors ${
                      cameraPreset === preset
                        ? 'bg-slate-700 text-white font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <button
                onClick={onOpenReport}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors shadow-md"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Test Report</span>
              </button>
            </div>
          </div>

          {/* Tab 1: Flow & Attitude */}
          {activeTab === 'flow' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Velocity */}
              <div className="flex flex-col gap-1.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Airspeed Velocity</span>
                  <span className="font-mono font-bold text-sky-400">
                    {aeroState.velocity} m/s{' '}
                    <span className="text-slate-500 font-normal">
                      ({(aeroState.velocity * 3.6).toFixed(0)} km/h)
                    </span>
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="220"
                  step="1"
                  value={aeroState.velocity}
                  onChange={(e) =>
                    onAeroStateChange({ ...aeroState, velocity: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>5 m/s (Breeze)</span>
                  <span>70 m/s (Takeoff)</span>
                  <span>220 m/s (Mach 0.65)</span>
                </div>
              </div>

              {/* Angle of Attack (Alpha) */}
              <div className="flex flex-col gap-1.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Angle of Attack (α)</span>
                  <span className="font-mono font-bold text-sky-400">
                    {aeroState.angleOfAttack > 0 ? `+${aeroState.angleOfAttack}` : aeroState.angleOfAttack}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-15"
                  max="25"
                  step="0.5"
                  value={aeroState.angleOfAttack}
                  onChange={(e) =>
                    onAeroStateChange({ ...aeroState, angleOfAttack: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>-15° Dive</span>
                  <span>0° Trim</span>
                  <span>+25° High-Alpha</span>
                </div>
              </div>

              {/* Yaw Angle (Beta) & Reset */}
              <div className="flex flex-col gap-1.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 font-medium">Yaw Slip (β)</span>
                    <button
                      onClick={handleResetAttitude}
                      title="Reset attitude to 0 deg"
                      className="p-0.5 text-slate-400 hover:text-white rounded"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="font-mono font-bold text-sky-400">
                    {aeroState.yawAngle > 0 ? `+${aeroState.yawAngle}` : aeroState.yawAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  min="-30"
                  max="30"
                  step="1"
                  value={aeroState.yawAngle}
                  onChange={(e) =>
                    onAeroStateChange({ ...aeroState, yawAngle: parseFloat(e.target.value) })
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>-30° Port</span>
                  <span>0° Head-On</span>
                  <span>+30° Starboard</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Flow Visuals (Ribbon Streamlines Focus) */}
          {activeTab === 'visuals' && (
            <div className="flex flex-col gap-3 text-xs">
              {/* Rake Mode Selector */}
              <div className="flex items-center justify-between bg-slate-900/60 p-2 rounded-lg border border-slate-800 gap-2 flex-wrap">
                <span className="text-slate-400 font-medium text-[11px] uppercase tracking-wider">
                  Ribbon Injector Rake Mode
                </span>
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-md">
                  <button
                    onClick={() => onVisualOptionsChange({ ...visualOptions, rakeMode: 'horizontal' })}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      (visualOptions.rakeMode || 'horizontal') === 'horizontal'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Horizontal (Span)
                  </button>
                  <button
                    onClick={() => onVisualOptionsChange({ ...visualOptions, rakeMode: 'vertical' })}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      visualOptions.rakeMode === 'vertical'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Vertical (Profile)
                  </button>
                  <button
                    onClick={() => onVisualOptionsChange({ ...visualOptions, rakeMode: 'grid' })}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      visualOptions.rakeMode === 'grid'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    2D Matrix Grid
                  </button>
                </div>
              </div>

              {/* Grid of Sliders and Diagnostics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* Toggles */}
                <div className="flex flex-col gap-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400 font-medium text-[11px] uppercase tracking-wider">
                    Flow Ribbons
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visualOptions.showStreamlines}
                      onChange={(e) =>
                        onVisualOptionsChange({ ...visualOptions, showStreamlines: e.target.checked })
                      }
                      className="accent-sky-500 rounded"
                    />
                    <span className="font-medium text-white">Streamline Ribbons</span>
                  </label>
                  <div className="flex flex-col gap-1 mt-1">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400">Ribbon Width</span>
                      <span className="font-mono text-sky-400">{((visualOptions.ribbonWidth || 0.05) * 100).toFixed(0)}mm</span>
                    </div>
                    <input
                      type="range"
                      min="0.02"
                      max="0.12"
                      step="0.01"
                      value={visualOptions.ribbonWidth || 0.05}
                      onChange={(e) =>
                        onVisualOptionsChange({ ...visualOptions, ribbonWidth: parseFloat(e.target.value) })
                      }
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Surface & Vectors */}
                <div className="flex flex-col gap-2 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400 font-medium text-[11px] uppercase tracking-wider">
                    Diagnostics
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visualOptions.showPressureHeatmap}
                      onChange={(e) =>
                        onVisualOptionsChange({
                          ...visualOptions,
                          showPressureHeatmap: e.target.checked,
                        })
                      }
                      className="accent-sky-500 rounded"
                    />
                    <span className="text-amber-300">Cp Pressure Heatmap</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visualOptions.showForceVectors}
                      onChange={(e) =>
                        onVisualOptionsChange({
                          ...visualOptions,
                          showForceVectors: e.target.checked,
                        })
                      }
                      className="accent-sky-500 rounded"
                    />
                    <span>Lift & Drag Arrows</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visualOptions.showCenterSlice}
                      onChange={(e) =>
                        onVisualOptionsChange({
                          ...visualOptions,
                          showCenterSlice: e.target.checked,
                        })
                      }
                      className="accent-sky-500 rounded"
                    />
                    <span>Centerline Slice</span>
                  </label>
                </div>

                {/* Smoke Rake Position (Vertical Height or Lateral Span) */}
                <div className="flex flex-col gap-1.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                  {visualOptions.rakeMode === 'vertical' ? (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-medium">Lateral Position (Z)</span>
                        <span className="font-mono text-sky-400">
                          {((visualOptions.smokeRakeZ || 0) > 0 ? '+' : '')}{((visualOptions.smokeRakeZ || 0) * 100).toFixed(0)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-0.8"
                        max="0.8"
                        step="0.05"
                        value={visualOptions.smokeRakeZ || 0}
                        onChange={(e) =>
                          onVisualOptionsChange({
                            ...visualOptions,
                            smokeRakeZ: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-slate-500">
                        Slide column across wing / fuselage
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-medium">Rake Height (Y)</span>
                        <span className="font-mono text-sky-400">
                          {(visualOptions.smokeRakeY * 100).toFixed(0)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-0.7"
                        max="0.7"
                        step="0.05"
                        value={visualOptions.smokeRakeY}
                        onChange={(e) =>
                          onVisualOptionsChange({
                            ...visualOptions,
                            smokeRakeY: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-slate-500">
                        Target underbody diffuser or upper wing
                      </span>
                    </>
                  )}
                </div>

                {/* Ribbon Density & Wireframe */}
                <div className="flex flex-col gap-1.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-medium">Ribbon Density</span>
                    <span className="font-mono text-sky-400">
                      {visualOptions.rakeMode === 'grid'
                        ? `${4 * Math.max(3, Math.round(visualOptions.smokeRakeCount / 2))} Grid Streamers`
                        : `${visualOptions.smokeRakeCount} Ribbons`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="21"
                    step="2"
                    value={visualOptions.smokeRakeCount}
                    onChange={(e) =>
                      onVisualOptionsChange({
                        ...visualOptions,
                        smokeRakeCount: parseInt(e.target.value),
                      })
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                  <label className="flex items-center gap-2 cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={visualOptions.wireframeOverlay}
                      onChange={(e) =>
                        onVisualOptionsChange({
                          ...visualOptions,
                          wireframeOverlay: e.target.checked,
                        })
                      }
                      className="accent-sky-500 rounded"
                    />
                    <span>Mesh Wireframe</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Models & CAD Upload */}
          {activeTab === 'models' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* Jet */}
                <button
                  onClick={() => onSelectPreset('jet')}
                  className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-colors ${
                    activeModelId === 'jet'
                      ? 'border-sky-500 bg-sky-950/40 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold">Supersonic Jet</span>
                  <span className="text-[11px] text-slate-400">Delta-wing Mach 2.2</span>
                  <span className="text-[10px] font-mono text-sky-400 mt-1">Cd ~0.024</span>
                </button>

                {/* Car */}
                <button
                  onClick={() => onSelectPreset('car')}
                  className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-colors ${
                    activeModelId === 'car'
                      ? 'border-sky-500 bg-sky-950/40 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold">Aero GT Race Car</span>
                  <span className="text-[11px] text-slate-400">High downforce pack</span>
                  <span className="text-[10px] font-mono text-sky-400 mt-1">Cd ~0.31</span>
                </button>

                {/* Drone */}
                <button
                  onClick={() => onSelectPreset('drone')}
                  className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-colors ${
                    activeModelId === 'drone'
                      ? 'border-sky-500 bg-sky-950/40 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold">Quadcopter Drone</span>
                  <span className="text-[11px] text-slate-400">Bluff body airframe</span>
                  <span className="text-[10px] font-mono text-sky-400 mt-1">Cd ~0.72</span>
                </button>

                {/* Airfoil */}
                <button
                  onClick={() => onSelectPreset('airfoil')}
                  className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-colors ${
                    activeModelId === 'airfoil'
                      ? 'border-sky-500 bg-sky-950/40 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold">NACA 0012 Airfoil</span>
                  <span className="text-[11px] text-slate-400">Benchmark symmetric</span>
                  <span className="text-[10px] font-mono text-sky-400 mt-1">Cd ~0.009</span>
                </button>
              </div>

              {/* Upload Drop Zone / Button */}
              <div className="flex items-center justify-between p-3 bg-slate-900/80 rounded-lg border border-dashed border-slate-700">
                <div className="flex items-center gap-3">
                  <Upload className="w-5 h-5 text-sky-400 shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-white">
                      Upload Custom 3D Model
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Supports .STL (binary & ASCII), .OBJ, .GLTF, and .GLB
                    </span>
                  </div>
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".stl,.obj,.gltf,.glb"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoadingModel}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-md border border-slate-600 transition-colors"
                  >
                    {isLoadingModel ? 'Parsing Model...' : 'Select File'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Aerodynamic Optimizer */}
          {activeTab === 'optimizer' && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Real-Time Aerodynamic Feedback & Design Diagnostics
                </span>
                <span className="text-[11px] text-slate-400">
                  Separation Severity: <span className="font-mono text-amber-400">{telemetry.separationSeverity}%</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1">
                {recommendations.map((rec) => {
                  let badge = 'bg-sky-950/40 text-sky-400 border-sky-800';
                  if (rec.severity === 'critical') badge = 'bg-rose-950/40 text-rose-400 border-rose-800';
                  else if (rec.severity === 'moderate') badge = 'bg-amber-950/40 text-amber-400 border-amber-800';

                  return (
                    <div
                      key={rec.id}
                      className="p-2.5 bg-slate-900/70 border border-slate-800 rounded-lg flex flex-col gap-1 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white text-[12px]">{rec.title}</span>
                        {rec.estimatedDragReductionPct > 0 && (
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${badge}`}>
                            -{rec.estimatedDragReductionPct}% Drag
                          </span>
                        )}
                      </div>
                      <p className="text-slate-400 text-[11px] leading-relaxed">{rec.description}</p>
                      <p className="text-sky-300 text-[11px] font-medium mt-0.5">
                        Tip: {rec.suggestedAction}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
