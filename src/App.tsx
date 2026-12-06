/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import {
  AerodynamicState,
  CameraViewPreset,
  FlowVisualOptions,
  LoadedModelInfo,
  ModelPresetId,
} from './types/aerodynamics';
import {
  calculateAtmosphere,
  computeTelemetry,
  generatePolarSweep,
  generateAerodynamicRecommendations,
  SEA_LEVEL_DENSITY,
  SEA_LEVEL_TEMP,
} from './physics/aeroCalculations';
import { loadPresetModel } from './components/windtunnel/proceduralModels';
import { parseUploadedModel } from './components/windtunnel/ModelLoader';
import { WindTunnelScene } from './components/windtunnel/WindTunnelScene';
import { TelemetryHUD } from './components/hud/TelemetryHUD';
import { ControlDock } from './components/dock/ControlDock';
import { EngineeringReportModal } from './components/report/EngineeringReportModal';
import { TheoryModal } from './components/theory/TheoryModal';
import { Navbar } from './components/nav/Navbar';
import { UploadCloud, AlertCircle } from 'lucide-react';

export default function App() {
  // 1. Aerodynamic State
  const [aeroState, setAeroState] = useState<AerodynamicState>({
    velocity: 45, // 45 m/s (~162 km/h / 100 mph standard wind tunnel speed)
    angleOfAttack: 4, // 4 degrees cruise trim
    yawAngle: 0,
    altitude: 0,
    airDensity: SEA_LEVEL_DENSITY,
    temperature: SEA_LEVEL_TEMP,
    dynamicViscosity: 1.81e-5,
  });

  // 2. Flow Visualization Options (Ribbon Streamlines)
  const [visualOptions, setVisualOptions] = useState<FlowVisualOptions>({
    showStreamlines: true,
    showPressureHeatmap: false,
    showForceVectors: true,
    showCenterSlice: false,
    rakeMode: 'horizontal',
    smokeRakeY: 0.0,
    smokeRakeZ: 0.0,
    smokeRakeCount: 11,
    smokeOpacity: 0.8,
    ribbonWidth: 0.06,
    wireframeOverlay: false,
  });

  // 3. Active 3D Model State
  const [activeModelId, setActiveModelId] = useState<ModelPresetId>('jet');
  const [activeModelGroup, setActiveModelGroup] = useState<THREE.Group | null>(null);
  const [activeModelInfo, setActiveModelInfo] = useState<LoadedModelInfo>(() => {
    const { info } = loadPresetModel('jet');
    return info;
  });

  // 4. UI Modals & Views
  const [cameraPreset, setCameraPreset] = useState<CameraViewPreset>('perspective');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Initialize default preset model on mount
  useEffect(() => {
    const { group, info } = loadPresetModel('jet');
    setActiveModelGroup(group);
    setActiveModelInfo(info);
  }, []);

  // Update atmosphere parameters if altitude changes
  useEffect(() => {
    const atmo = calculateAtmosphere(aeroState.altitude);
    setAeroState((prev) => ({
      ...prev,
      airDensity: atmo.density,
      temperature: atmo.temperature,
      dynamicViscosity: atmo.viscosity,
    }));
  }, [aeroState.altitude]);

  // Load preset model
  const handleSelectPreset = useCallback((presetId: ModelPresetId) => {
    if (presetId === 'custom') return;
    setIsLoadingModel(true);
    setUploadError(null);
    try {
      const { group, info } = loadPresetModel(presetId);
      setActiveModelId(presetId);
      setActiveModelGroup(group);
      setActiveModelInfo(info);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to switch preset.');
    } finally {
      setIsLoadingModel(false);
    }
  }, []);

  // Upload and parse user 3D file
  const handleUploadFile = useCallback(async (file: File) => {
    setIsLoadingModel(true);
    setUploadError(null);
    try {
      const { group, info } = await parseUploadedModel(file);
      setActiveModelId('custom');
      setActiveModelGroup(group);
      setActiveModelInfo(info);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to parse uploaded model.');
    } finally {
      setIsLoadingModel(false);
    }
  }, []);

  // Drag and drop event listeners
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUploadFile(e.dataTransfer.files[0]);
    }
  };

  // Keyboard shortcut 'H' to toggle HUD / Zen mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P') {
        setVisualOptions((prev) => ({ ...prev, showPressureHeatmap: !prev.showPressureHeatmap }));
      } else if (e.key === 's' || e.key === 'S') {
        setVisualOptions((prev) => ({ ...prev, showStreamlines: !prev.showStreamlines }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Compute live aerodynamic telemetry & calculations
  const telemetry = useMemo(() => {
    return computeTelemetry(aeroState, activeModelInfo);
  }, [aeroState, activeModelInfo]);

  // Compute angle of attack polar sweep for graphs
  const polarSweep = useMemo(() => {
    return generatePolarSweep(aeroState, activeModelInfo);
  }, [aeroState, activeModelInfo]);

  // Compute real-time optimization critique & recommendations
  const recommendations = useMemo(() => {
    return generateAerodynamicRecommendations(telemetry, activeModelInfo, aeroState);
  }, [telemetry, activeModelInfo, aeroState]);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative w-screen h-screen overflow-hidden bg-[#090d16] font-['Plus_Jakarta_Sans'] select-none flex flex-col"
    >
      {/* Top Navigation */}
      <Navbar
        onOpenReport={() => setIsReportOpen(true)}
        onSelectPreset={handleSelectPreset}
        onOpenDoc={() => setIsTheoryOpen(true)}
      />

      {/* Main 3D Wind Tunnel Viewport */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        <WindTunnelScene
          modelGroup={activeModelGroup}
          modelInfo={activeModelInfo}
          aeroState={aeroState}
          visualOptions={visualOptions}
          telemetry={telemetry}
          cameraPreset={cameraPreset}
        />

        {/* Telemetry HUD (Coefficients & Flight Instruments) */}
        <TelemetryHUD telemetry={telemetry} modelInfo={activeModelInfo} />

        {/* Error Notification Toast */}
        {uploadError && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-4 py-2.5 bg-rose-950/90 border border-rose-700/80 rounded-lg text-rose-200 text-xs shadow-2xl backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{uploadError}</span>
            <button
              onClick={() => setUploadError(null)}
              className="ml-2 font-bold text-rose-300 hover:text-white"
            >
              ×
            </button>
          </div>
        )}

        {/* Drag and Drop CAD File Overlay */}
        {isDraggingFile && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-sky-950/80 backdrop-blur-sm border-4 border-dashed border-sky-400 m-6 rounded-2xl pointer-events-none">
            <UploadCloud className="w-16 h-16 text-sky-300 animate-bounce mb-3" />
            <h3 className="text-xl font-bold text-white">Drop 3D CAD File to Test</h3>
            <p className="text-sm text-sky-200 mt-1">
              Supports .STL (ASCII/Binary), .OBJ, .GLTF, and .GLB
            </p>
          </div>
        )}

        {/* Collapsible Bottom Control Dock */}
        <ControlDock
          aeroState={aeroState}
          onAeroStateChange={setAeroState}
          visualOptions={visualOptions}
          onVisualOptionsChange={setVisualOptions}
          activeModelId={activeModelId}
          onSelectPreset={handleSelectPreset}
          onUploadFile={handleUploadFile}
          telemetry={telemetry}
          recommendations={recommendations}
          cameraPreset={cameraPreset}
          onCameraPresetChange={setCameraPreset}
          onOpenReport={() => setIsReportOpen(true)}
          isLoadingModel={isLoadingModel}
        />
      </main>

      {/* Formal Engineering Wind Tunnel Test Report Modal */}
      <EngineeringReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        telemetry={telemetry}
        aeroState={aeroState}
        modelInfo={activeModelInfo}
        polarSweep={polarSweep}
        recommendations={recommendations}
      />

      {/* Aerodynamic Theory & Principles Modal */}
      <TheoryModal isOpen={isTheoryOpen} onClose={() => setIsTheoryOpen(false)} />
    </div>
  );
}
