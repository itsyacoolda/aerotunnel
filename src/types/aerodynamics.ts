/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ModelPresetId = 'jet' | 'car' | 'drone' | 'airfoil' | 'custom';

export type CameraViewPreset = 'perspective' | 'top' | 'side' | 'front';

export interface AerodynamicState {
  velocity: number; // m/s (freestream velocity)
  angleOfAttack: number; // degrees (-20 to +30)
  yawAngle: number; // degrees (-45 to +45)
  altitude: number; // meters (0 to 12000)
  airDensity: number; // kg/m^3 (derived from altitude ISA)
  temperature: number; // K
  dynamicViscosity: number; // Pa*s
}

export type SmokeRakeMode = 'horizontal' | 'vertical' | 'grid';

export interface FlowVisualOptions {
  showStreamlines: boolean; // Ribbon Streamlines
  showPressureHeatmap: boolean;
  showForceVectors: boolean;
  showCenterSlice: boolean;
  rakeMode: SmokeRakeMode; // 'horizontal' | 'vertical' | 'grid'
  smokeRakeY: number; // -0.8 to 0.8 (height offset)
  smokeRakeZ: number; // -0.8 to 0.8 (lateral spanwise offset)
  smokeRakeCount: number; // density of ribbons
  smokeOpacity: number; // 0.2 to 1.0
  ribbonWidth: number; // 0.02 to 0.12
  wireframeOverlay: boolean;
}

export interface AeroTelemetry {
  velocity: number; // m/s
  machNumber: number;
  dynamicPressure: number; // Pa (q = 0.5 * rho * v^2)
  reynoldsNumber: number; // Re
  dragCoefficient: number; // Cd
  liftCoefficient: number; // Cl
  dragForce: number; // N (Fd)
  liftForce: number; // N (Fl)
  liftToDragRatio: number; // L/D
  pitchMomentCoeff: number; // Cm
  powerOvercomeDrag: number; // Watts (Fd * v)
  powerHorsepower: number; // hp
  frontalArea: number; // m^2
  planformArea: number; // m^2
  stagnationPressureMax: number; // Pa
  separationSeverity: number; // % (0-100)
  aeroEfficiencyGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface PolarDataPoint {
  alpha: number; // Angle of attack (deg)
  cl: number;
  cd: number;
  liftToDrag: number;
  stalled: boolean;
}

export interface OptimizationRecommendation {
  id: string;
  category: 'stagnation' | 'separation' | 'induced_drag' | 'trim' | 'surface';
  severity: 'optimal' | 'moderate' | 'critical';
  title: string;
  description: string;
  suggestedAction: string;
  estimatedDragReductionPct: number;
}

export interface LoadedModelInfo {
  id: ModelPresetId;
  name: string;
  fileName?: string;
  triangleCount: number;
  vertexCount: number;
  dimensions: { x: number; y: number; z: number }; // meters
  frontalArea: number; // m^2
  planformArea: number; // m^2
  baseCd: number;
  baseCl: number;
}
