/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AerodynamicState,
  AeroTelemetry,
  LoadedModelInfo,
  ModelPresetId,
  OptimizationRecommendation,
  PolarDataPoint,
} from '../types/aerodynamics';

// ISA Standard Atmosphere constants
export const SEA_LEVEL_DENSITY = 1.225; // kg/m^3
export const SEA_LEVEL_TEMP = 288.15; // K (15 C)
export const SEA_LEVEL_PRESSURE = 101325; // Pa
export const GAS_CONSTANT = 287.058; // J/(kg*K)
export const SUTHERLAND_C = 120; // K
export const SUTHERLAND_T0 = 291.15; // K
export const SUTHERLAND_MU0 = 1.827e-5; // Pa*s
export const SPEED_OF_SOUND_SEA_LEVEL = 340.29; // m/s

/**
 * Calculates standard atmosphere parameters by altitude (meters)
 */
export function calculateAtmosphere(altitudeMeters: number): {
  density: number;
  temperature: number;
  viscosity: number;
  speedOfSound: number;
} {
  const h = Math.max(0, Math.min(altitudeMeters, 20000));
  const lapseRate = 0.0065; // K/m in troposphere
  const temp = Math.max(216.65, SEA_LEVEL_TEMP - lapseRate * h);
  const pressure =
    SEA_LEVEL_PRESSURE *
    Math.pow(1 - (lapseRate * h) / SEA_LEVEL_TEMP, 9.80665 / (lapseRate * GAS_CONSTANT));
  const density = pressure / (GAS_CONSTANT * temp);

  // Sutherland's law for dynamic viscosity
  const viscosity =
    SUTHERLAND_MU0 *
    Math.pow(temp / SUTHERLAND_T0, 1.5) *
    ((SUTHERLAND_T0 + SUTHERLAND_C) / (temp + SUTHERLAND_C));

  const gamma = 1.4;
  const speedOfSound = Math.sqrt(gamma * GAS_CONSTANT * temp);

  return { density, temperature: temp, viscosity, speedOfSound };
}

/**
 * Computes live aerodynamic telemetry given the state and active model
 */
export function computeTelemetry(
  state: AerodynamicState,
  model: LoadedModelInfo
): AeroTelemetry {
  const v = Math.max(0.001, state.velocity);
  const alpha = state.angleOfAttack; // deg
  const yaw = state.yawAngle; // deg
  const alphaRad = (alpha * Math.PI) / 180;
  const yawRad = (yaw * Math.PI) / 180;

  // Atmosphere & dynamic pressure
  const q = 0.5 * state.airDensity * v * v;
  const speedOfSound = Math.sqrt(1.4 * GAS_CONSTANT * state.temperature);
  const mach = v / speedOfSound;

  // Reynolds number based on model length (x dimension)
  const charLength = Math.max(0.1, model.dimensions.x);
  const re = (state.airDensity * v * charLength) / state.dynamicViscosity;

  // Compressibility correction
  let compFactor = 1.0;
  if (mach > 0.3 && mach < 0.85) {
    compFactor = 1 / Math.sqrt(Math.max(0.05, 1 - mach * mach));
  } else if (mach >= 0.85 && mach <= 1.2) {
    // Transonic drag rise / wave drag surge
    compFactor = 1.0 + 2.5 * Math.pow(mach - 0.7, 2);
  } else if (mach > 1.2) {
    // Supersonic regime
    compFactor = 1.8 / Math.sqrt(Math.max(0.2, mach * mach - 1));
  }

  // Baseline aerodynamics by model archetype
  let baseCd0 = model.baseCd;
  let baseCl0 = model.baseCl;
  let clSlope = 0.10; // dCl/d(alpha deg)
  let stallAlpha = 15; // deg
  let maxCl = 1.45;
  let oswaldEfficiency = 0.82;
  let aspectRatio = Math.max(1.2, (model.dimensions.z * model.dimensions.z) / Math.max(0.1, model.planformArea));

  if (model.id === 'jet') {
    stallAlpha = 26; // Delta wings resist stall via leading-edge vortex
    clSlope = 0.065;
    maxCl = 1.6;
    oswaldEfficiency = 0.75;
    baseCd0 = 0.024;
  } else if (model.id === 'car') {
    stallAlpha = 10;
    clSlope = -0.04; // Negative slope for downforce tuning
    maxCl = -0.85;
    baseCd0 = 0.31;
  } else if (model.id === 'drone') {
    stallAlpha = 18;
    clSlope = 0.03;
    maxCl = 0.6;
    baseCd0 = 0.72;
  } else if (model.id === 'airfoil') {
    stallAlpha = 15.5;
    clSlope = 0.108; // Close to 2*pi per rad
    maxCl = 1.52;
    baseCd0 = 0.009;
    oswaldEfficiency = 0.92;
  }

  // Calculate Lift Coefficient Cl with non-linear stall transition
  let cl = 0;
  let separationRatio = 0;

  if (model.id === 'car') {
    // Ground vehicle downforce model
    const groundEffect = 1.15;
    cl = (baseCl0 - (alpha * 0.035) * groundEffect) * compFactor;
    separationRatio = Math.min(100, Math.max(5, Math.abs(alpha) * 4.2 + Math.abs(yaw) * 1.5));
  } else {
    // Standard aerodynamic wing/body model
    const absAlpha = Math.abs(alpha);
    if (absAlpha <= stallAlpha) {
      cl = (baseCl0 + clSlope * alpha) * compFactor;
      separationRatio = (absAlpha / stallAlpha) * 35;
    } else {
      // Post-stall lift cliff
      const stallDelta = absAlpha - stallAlpha;
      const decay = Math.exp(-stallDelta * 0.18);
      const sign = alpha >= 0 ? 1 : -1;
      cl = sign * (maxCl * decay + 0.35 * Math.sin(2 * alphaRad));
      separationRatio = Math.min(100, 40 + stallDelta * 5.5);
    }
  }

  // Calculate Induced Drag Cdi = Cl^2 / (pi * e * AR)
  const cdi = (cl * cl) / (Math.PI * oswaldEfficiency * aspectRatio);

  // Pressure drag surge from alpha angle & yaw
  const formDragAlpha = Math.pow(Math.sin(alphaRad), 2) * 1.25;
  const formDragYaw = Math.pow(Math.sin(yawRad), 2) * 1.45;

  // Separation drag adder
  const sepDrag = (separationRatio / 100) * 0.18;

  // Total Drag Coefficient
  let cd = (baseCd0 + cdi + formDragAlpha + formDragYaw + sepDrag) * compFactor;
  cd = Math.max(0.008, cd);

  // Forces (N)
  const fd = cd * q * model.frontalArea;
  const fl = cl * q * model.planformArea;

  // Lift-to-Drag Ratio
  const liftToDrag = Math.abs(cd) > 0.0001 ? cl / cd : 0;

  // Pitch Moment Coefficient Cm around aerodynamic center (quarter chord)
  const cm = -0.05 * cl + (alpha * -0.004);

  // Power to overcome drag
  const powerWatts = fd * v;
  const powerHp = powerWatts / 745.7;

  // Maximum stagnation pressure (Pitot formula)
  const stagnationPressureMax = q * (1 + 0.25 * mach * mach);

  // Aero efficiency grade
  let aeroEfficiencyGrade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' = 'B';
  if (cd < 0.03 || liftToDrag > 14) aeroEfficiencyGrade = 'A+';
  else if (cd < 0.08 || liftToDrag > 8) aeroEfficiencyGrade = 'A';
  else if (cd < 0.25 || liftToDrag > 3) aeroEfficiencyGrade = 'B';
  else if (cd < 0.45) aeroEfficiencyGrade = 'C';
  else if (cd < 0.85) aeroEfficiencyGrade = 'D';
  else aeroEfficiencyGrade = 'F';

  return {
    velocity: v,
    machNumber: Number(mach.toFixed(3)),
    dynamicPressure: Number(q.toFixed(1)),
    reynoldsNumber: Math.round(re),
    dragCoefficient: Number(cd.toFixed(4)),
    liftCoefficient: Number(cl.toFixed(4)),
    dragForce: Number(fd.toFixed(1)),
    liftForce: Number(fl.toFixed(1)),
    liftToDragRatio: Number(liftToDrag.toFixed(2)),
    pitchMomentCoeff: Number(cm.toFixed(4)),
    powerOvercomeDrag: Number(powerWatts.toFixed(0)),
    powerHorsepower: Number(powerHp.toFixed(2)),
    frontalArea: Number(model.frontalArea.toFixed(3)),
    planformArea: Number(model.planformArea.toFixed(3)),
    stagnationPressureMax: Number(stagnationPressureMax.toFixed(1)),
    separationSeverity: Number(separationRatio.toFixed(1)),
    aeroEfficiencyGrade,
  };
}

/**
 * Generates an angle-of-attack polar sweep array for plotting Cl, Cd, and L/D
 */
export function generatePolarSweep(
  state: AerodynamicState,
  model: LoadedModelInfo
): PolarDataPoint[] {
  const points: PolarDataPoint[] = [];
  const startAlpha = -14;
  const endAlpha = 24;
  const step = 2;

  for (let a = startAlpha; a <= endAlpha; a += step) {
    const tempState: AerodynamicState = {
      ...state,
      angleOfAttack: a,
      yawAngle: 0,
    };
    const telem = computeTelemetry(tempState, model);
    const isStalled = model.id === 'car' ? Math.abs(a) > 12 : Math.abs(a) > (model.id === 'jet' ? 26 : 15);

    points.push({
      alpha: a,
      cl: telem.liftCoefficient,
      cd: telem.dragCoefficient,
      liftToDrag: telem.liftToDragRatio,
      stalled: isStalled,
    });
  }

  return points;
}

/**
 * Diagnostic optimization tips based on live test measurements
 */
export function generateAerodynamicRecommendations(
  telemetry: AeroTelemetry,
  model: LoadedModelInfo,
  state: AerodynamicState
): OptimizationRecommendation[] {
  const recs: OptimizationRecommendation[] = [];

  // 1. Separation / Boundary Layer
  if (telemetry.separationSeverity > 45) {
    recs.push({
      id: 'rec_separation_high',
      category: 'separation',
      severity: 'critical',
      title: 'Severe Flow Separation & Boundary Layer Stall',
      description: `Separation index is currently ${telemetry.separationSeverity}%. The adverse pressure gradient along the aft surface causes flow reversal and a massive turbulent wake deficit.`,
      suggestedAction: 'Reduce angle of attack toward optimal L/D trim (3°–6°), or integrate vortex generators to energize the turbulent boundary layer.',
      estimatedDragReductionPct: Math.round(telemetry.separationSeverity * 0.42),
    });
  } else if (telemetry.separationSeverity > 25) {
    recs.push({
      id: 'rec_separation_mod',
      category: 'separation',
      severity: 'moderate',
      title: 'Moderate Wake Detachment Detected',
      description: 'Minor eddy formation on upper trailing edges contributing to form drag.',
      suggestedAction: 'Smooth out abrupt surface curvature discontinuities or extend the trailing edge boat-tailing angle below 12°.',
      estimatedDragReductionPct: 12,
    });
  } else {
    recs.push({
      id: 'rec_separation_opt',
      category: 'separation',
      severity: 'optimal',
      title: 'Laminar Attachment Preserved',
      description: 'Flow remains cleanly attached across primary upper and lower chord sections.',
      suggestedAction: 'Maintain current streamlined angle of attack envelope.',
      estimatedDragReductionPct: 0,
    });
  }

  // 2. Stagnation Pressure
  if (telemetry.stagnationPressureMax > 1500) {
    recs.push({
      id: 'rec_stagnation',
      category: 'stagnation',
      severity: 'moderate',
      title: 'High Dynamic Stagnation at Nose / Leading Face',
      description: `Max stagnation pressure reached ${telemetry.stagnationPressureMax} Pa. Blunt frontal surfaces convert forward kinetic energy into localized pressure drag.`,
      suggestedAction: 'Apply an elliptical leading edge radius or introduce a nose cone sweep of 35°–45° to divert freestream air with lower peak static pressure.',
      estimatedDragReductionPct: 8,
    });
  }

  // 3. Induced Drag & Aspect Ratio
  if (model.id !== 'car' && telemetry.liftCoefficient > 0.8) {
    recs.push({
      id: 'rec_induced_drag',
      category: 'induced_drag',
      severity: 'moderate',
      title: 'Induced Vortex Drag Contribution',
      description: 'High lift coefficient generates pronounced wingtip pressure bleed and vortex roll-up.',
      suggestedAction: 'Consider adding raked wingtips or blended winglets to reduce trailing vortex strength and boost effective aspect ratio.',
      estimatedDragReductionPct: 14,
    });
  }

  // 4. Vehicle specific tips
  if (model.id === 'car') {
    recs.push({
      id: 'rec_car_diffuser',
      category: 'surface',
      severity: 'optimal',
      title: 'Underbody Venturi & Diffuser Optimization',
      description: 'Ground proximity creates favorable low-pressure suction under the chassis floor.',
      suggestedAction: 'Tune rear diffuser ramp angle to 7°–10° with vortex strakes to maximize underfloor downforce without flow detachment.',
      estimatedDragReductionPct: 6,
    });
  } else if (model.id === 'jet' && telemetry.machNumber > 0.8) {
    recs.push({
      id: 'rec_jet_transonic',
      category: 'trim',
      severity: telemetry.machNumber > 1.0 ? 'critical' : 'moderate',
      title: 'Transonic Wave Drag & Area Rule Compliance',
      description: `Operating at Mach ${telemetry.machNumber}. Shock wave formation accelerates drag rise exponentially.`,
      suggestedAction: 'Ensure cross-sectional area distribution follows the Whitcomb Area Rule (waisted fuselage at wing junction) to delay sonic wave drag peak.',
      estimatedDragReductionPct: 22,
    });
  }

  return recs;
}
