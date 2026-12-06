/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { LoadedModelInfo, ModelPresetId } from '../../types/aerodynamics';

/**
 * Creates the Supersonic Fighter Jet procedural model
 */
export function createFighterJet(): { group: THREE.Group; info: LoadedModelInfo } {
  const group = new THREE.Group();
  group.name = 'preset_fighter_jet';

  // Materials with varied roughness and metalness
  const fuselageMat = new THREE.MeshStandardMaterial({
    color: 0x475569, // Aerospace tactical slate
    metalness: 0.65,
    roughness: 0.32,
  });

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.5,
    roughness: 0.28,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7, // Gold-tinted iridium canopy
    metalness: 0.2,
    roughness: 0.1,
    transmission: 0.75,
    opacity: 0.9,
    transparent: true,
    ior: 1.52,
  });

  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.95,
    roughness: 0.15,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.8,
    roughness: 0.25,
  });

  // 1. Fuselage Body (streamlined along X axis)
  const fuselageCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.8, 0, 0), // Nose pitot
    new THREE.Vector3(1.2, 0.05, 0),
    new THREE.Vector3(0.4, 0.12, 0),
    new THREE.Vector3(-0.3, 0.14, 0), // Waist area rule
    new THREE.Vector3(-1.0, 0.12, 0),
    new THREE.Vector3(-1.8, 0.08, 0), // Tail
  ]);
  const fuselageGeo = new THREE.TubeGeometry(fuselageCurve, 32, 0.22, 16, false);
  const fuselageMesh = new THREE.Mesh(fuselageGeo, fuselageMat);
  fuselageMesh.castShadow = true;
  group.add(fuselageMesh);

  // Nose cone
  const noseConeGeo = new THREE.ConeGeometry(0.2, 0.8, 24);
  noseConeGeo.rotateZ(-Math.PI / 2);
  const noseCone = new THREE.Mesh(noseConeGeo, fuselageMat);
  noseCone.position.set(2.0, 0, 0);
  noseCone.castShadow = true;
  group.add(noseCone);

  // Pitot needle
  const pitotGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.45, 12);
  pitotGeo.rotateZ(Math.PI / 2);
  const pitot = new THREE.Mesh(pitotGeo, nozzleMat);
  pitot.position.set(2.55, 0, 0);
  group.add(pitot);

  // 2. Delta Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.5, 0);
  wingShape.lineTo(-1.1, 1.4); // Wingtip
  wingShape.lineTo(-1.3, 1.35);
  wingShape.lineTo(-1.2, 0);
  wingShape.closePath();

  const wingExtrudeSettings = {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  };
  const leftWingGeo = new THREE.ExtrudeGeometry(wingShape, wingExtrudeSettings);
  leftWingGeo.rotateX(-Math.PI / 2);
  const leftWing = new THREE.Mesh(leftWingGeo, wingMat);
  leftWing.position.set(0, 0.02, 0);
  leftWing.castShadow = true;
  group.add(leftWing);

  // Right wing (mirrored)
  const rightWingShape = new THREE.Shape();
  rightWingShape.moveTo(0.5, 0);
  rightWingShape.lineTo(-1.1, -1.4);
  rightWingShape.lineTo(-1.3, -1.35);
  rightWingShape.lineTo(-1.2, 0);
  rightWingShape.closePath();
  const rightWingGeo = new THREE.ExtrudeGeometry(rightWingShape, wingExtrudeSettings);
  rightWingGeo.rotateX(-Math.PI / 2);
  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(0, 0.02, 0);
  rightWing.castShadow = true;
  group.add(rightWing);

  // 3. Canard foreplanes
  const canardShape = new THREE.Shape();
  canardShape.moveTo(1.2, 0);
  canardShape.lineTo(0.7, 0.45);
  canardShape.lineTo(0.6, 0.42);
  canardShape.lineTo(0.7, 0);
  canardShape.closePath();
  const canardGeo = new THREE.ExtrudeGeometry(canardShape, wingExtrudeSettings);
  canardGeo.rotateX(-Math.PI / 2);

  const leftCanard = new THREE.Mesh(canardGeo, accentMat);
  leftCanard.position.set(0, 0.06, 0);
  group.add(leftCanard);

  const rightCanardShape = new THREE.Shape();
  rightCanardShape.moveTo(1.2, 0);
  rightCanardShape.lineTo(0.7, -0.45);
  rightCanardShape.lineTo(0.6, -0.42);
  rightCanardShape.lineTo(0.7, 0);
  rightCanardShape.closePath();
  const rightCanardGeo = new THREE.ExtrudeGeometry(rightCanardShape, wingExtrudeSettings);
  rightCanardGeo.rotateX(-Math.PI / 2);
  const rightCanard = new THREE.Mesh(rightCanardGeo, accentMat);
  rightCanard.position.set(0, 0.06, 0);
  group.add(rightCanard);

  // 4. Twin Canted Vertical Stabilizers
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.7, 0.65);
  finShape.lineTo(-0.95, 0.62);
  finShape.lineTo(-0.75, 0);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, wingExtrudeSettings);

  const leftFin = new THREE.Mesh(finGeo, wingMat);
  leftFin.position.set(-0.8, 0.1, 0.22);
  leftFin.rotation.x = 0.22; // Canted outward
  leftFin.castShadow = true;
  group.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, wingMat);
  rightFin.position.set(-0.8, 0.1, -0.22);
  rightFin.rotation.x = -0.22;
  rightFin.castShadow = true;
  group.add(rightFin);

  // 5. Canopy Bubble
  const canopyGeo = new THREE.SphereGeometry(0.35, 24, 16);
  canopyGeo.scale(1.8, 0.55, 0.65);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0.65, 0.19, 0);
  canopy.castShadow = true;
  group.add(canopy);

  // 6. Twin Engine Nozzles (Afterburners)
  const nozzleGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.4, 20);
  nozzleGeo.rotateZ(Math.PI / 2);
  const leftNozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
  leftNozzle.position.set(-1.85, 0.06, 0.14);
  group.add(leftNozzle);

  const rightNozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
  rightNozzle.position.set(-1.85, 0.06, -0.14);
  group.add(rightNozzle);

  // Position group so bottom sits on floor plane
  group.position.set(0, 0.45, 0);

  const info: LoadedModelInfo = {
    id: 'jet',
    name: 'Mach 2.2 Delta-Wing Fighter',
    triangleCount: 4200,
    vertexCount: 2850,
    dimensions: { x: 4.4, y: 0.95, z: 2.8 },
    frontalArea: 0.62,
    planformArea: 3.85,
    baseCd: 0.024,
    baseCl: 0.08,
  };

  return { group, info };
}

/**
 * Creates the GT Sports Car procedural model
 */
export function createSportsCar(): { group: THREE.Group; info: LoadedModelInfo } {
  const group = new THREE.Group();
  group.name = 'preset_sports_car';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb, // Racing royal blue
    metalness: 0.85,
    roughness: 0.2,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.4,
    roughness: 0.6,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.1,
    roughness: 0.05,
    transmission: 0.85,
    transparent: true,
  });

  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.12,
  });

  // 1. Lower Chassis & Floor Underbody
  const floorGeo = new THREE.BoxGeometry(3.6, 0.12, 1.45);
  const floorMesh = new THREE.Mesh(floorGeo, carbonMat);
  floorMesh.position.set(0, 0.18, 0);
  floorMesh.castShadow = true;
  group.add(floorMesh);

  // 2. Aerodynamic Main Body Shell
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(1.8, 0.2); // Front bumper tip
  hoodShape.lineTo(0.9, 0.48); // Hood slope
  hoodShape.lineTo(0.4, 0.52);
  hoodShape.lineTo(-0.2, 0.88); // Windshield top
  hoodShape.lineTo(-1.1, 0.84); // Roof
  hoodShape.lineTo(-1.6, 0.45); // Rear deck slope
  hoodShape.lineTo(-1.8, 0.48); // Ducktail spoiler
  hoodShape.lineTo(-1.8, 0.2);
  hoodShape.closePath();

  const bodyExtrude = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.05,
    bevelThickness: 0.04,
  });
  bodyExtrude.translate(0, 0, -0.675);
  const bodyMesh = new THREE.Mesh(bodyExtrude, bodyMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // 3. Cabin Glass Cockpit
  const glassGeo = new THREE.BoxGeometry(1.4, 0.38, 1.15);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.set(-0.6, 0.65, 0);
  group.add(glassMesh);

  // 4. Front Splitter
  const splitterGeo = new THREE.BoxGeometry(0.5, 0.03, 1.6);
  const splitter = new THREE.Mesh(splitterGeo, carbonMat);
  splitter.position.set(1.75, 0.14, 0);
  group.add(splitter);

  // 5. Rear GT High-Downforce Wing
  const wingGeo = new THREE.BoxGeometry(0.35, 0.03, 1.7);
  const wing = new THREE.Mesh(wingGeo, carbonMat);
  wing.position.set(-1.65, 0.95, 0);
  wing.rotation.z = -0.08; // Angle of incidence
  wing.castShadow = true;
  group.add(wing);

  // Wing uprights / stanchions
  const pylonGeo = new THREE.BoxGeometry(0.12, 0.35, 0.03);
  const leftPylon = new THREE.Mesh(pylonGeo, carbonMat);
  leftPylon.position.set(-1.65, 0.78, 0.45);
  group.add(leftPylon);
  const rightPylon = new THREE.Mesh(pylonGeo, carbonMat);
  rightPylon.position.set(-1.65, 0.78, -0.45);
  group.add(rightPylon);

  // 6. Rear Venturi Diffuser
  const diffuserGeo = new THREE.BoxGeometry(0.65, 0.12, 1.2);
  diffuserGeo.rotateZ(0.2);
  const diffuser = new THREE.Mesh(diffuserGeo, carbonMat);
  diffuser.position.set(-1.6, 0.16, 0);
  group.add(diffuser);

  // 7. Wheels & Rims (4 positions)
  const wheelPositions = [
    { x: 1.1, z: 0.75 },
    { x: 1.1, z: -0.75 },
    { x: -1.1, z: 0.75 },
    { x: -1.1, z: -0.75 },
  ];

  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.22, 24);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.23, 16);
  rimGeo.rotateX(Math.PI / 2);

  wheelPositions.forEach((pos) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(pos.x, 0.3, pos.z);
    wheel.castShadow = true;
    group.add(wheel);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(pos.x, 0.3, pos.z);
    group.add(rim);
  });

  group.position.set(0, 0, 0);

  const info: LoadedModelInfo = {
    id: 'car',
    name: 'Aero GT Race Car',
    triangleCount: 5120,
    vertexCount: 3400,
    dimensions: { x: 3.8, y: 1.05, z: 1.7 },
    frontalArea: 1.85,
    planformArea: 5.4,
    baseCd: 0.31,
    baseCl: -0.42, // Negative for downforce
  };

  return { group, info };
}

/**
 * Creates the Quadcopter Drone procedural model
 */
export function createQuadcopter(): { group: THREE.Group; info: LoadedModelInfo } {
  const group = new THREE.Group();
  group.name = 'preset_quadcopter';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a, // Matte carbon black
    metalness: 0.3,
    roughness: 0.5,
  });

  const motorMat = new THREE.MeshStandardMaterial({
    color: 0xef4444, // Anodized red racing motor
    metalness: 0.9,
    roughness: 0.2,
  });

  const propMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.3,
    metalness: 0.4,
    transparent: true,
    opacity: 0.85,
  });

  // 1. Central Aerodynamic Avionics Pod
  const podGeo = new THREE.SphereGeometry(0.32, 24, 18);
  podGeo.scale(1.5, 0.65, 0.9);
  const pod = new THREE.Mesh(podGeo, bodyMat);
  pod.position.set(0, 0.4, 0);
  pod.castShadow = true;
  group.add(pod);

  // 2. 4 Carbon Fiber Booms (diagonal)
  const boomAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  const armLength = 0.95;

  boomAngles.forEach((angle) => {
    const x = Math.cos(angle) * armLength;
    const z = Math.sin(angle) * armLength;

    // Tube arm
    const boomGeo = new THREE.CylinderGeometry(0.025, 0.025, armLength, 12);
    boomGeo.rotateZ(Math.PI / 2);
    boomGeo.rotateY(angle);
    const boom = new THREE.Mesh(boomGeo, bodyMat);
    boom.position.set(x * 0.5, 0.38, z * 0.5);
    group.add(boom);

    // Motor Bell
    const motorGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.09, 16);
    const motor = new THREE.Mesh(motorGeo, motorMat);
    motor.position.set(x, 0.43, z);
    motor.castShadow = true;
    group.add(motor);

    // 2-Blade Propeller
    const propGeo = new THREE.BoxGeometry(0.72, 0.015, 0.055);
    propGeo.rotateY(angle + 0.3);
    const prop = new THREE.Mesh(propGeo, propMat);
    prop.position.set(x, 0.49, z);
    group.add(prop);
  });

  // 3. Camera Gimbal Sphere
  const cameraGeo = new THREE.SphereGeometry(0.12, 16, 12);
  const camera = new THREE.Mesh(
    cameraGeo,
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.1 })
  );
  camera.position.set(0.35, 0.28, 0);
  group.add(camera);

  // 4. Landing Skids
  const skidGeo = new THREE.TorusGeometry(0.25, 0.02, 8, 24, Math.PI);
  skidGeo.rotateX(Math.PI / 2);
  const leftSkid = new THREE.Mesh(skidGeo, bodyMat);
  leftSkid.position.set(0, 0.15, 0.32);
  group.add(leftSkid);

  const rightSkid = new THREE.Mesh(skidGeo, bodyMat);
  rightSkid.position.set(0, 0.15, -0.32);
  group.add(rightSkid);

  group.position.set(0, 0.1, 0);

  const info: LoadedModelInfo = {
    id: 'drone',
    name: 'AeroQuad Aerial Drone',
    triangleCount: 3800,
    vertexCount: 2200,
    dimensions: { x: 2.1, y: 0.55, z: 2.1 },
    frontalArea: 0.42,
    planformArea: 1.65,
    baseCd: 0.72,
    baseCl: 0.12,
  };

  return { group, info };
}

/**
 * Creates the benchmark NACA 0012 Airfoil section procedural model
 * Formula: y = 5t (0.2969*sqrt(x) - 0.1260*x - 0.3516*x^2 + 0.2843*x^3 - 0.1015*x^4)
 */
export function createAirfoil(): { group: THREE.Group; info: LoadedModelInfo } {
  const group = new THREE.Group();
  group.name = 'preset_airfoil';

  const t = 0.12; // 12% thickness
  const chord = 2.4; // 2.4 meters chord
  const span = 2.6; // 2.6 meters span
  const numPoints = 64;

  const upperPoints: THREE.Vector2[] = [];
  const lowerPoints: THREE.Vector2[] = [];

  for (let i = 0; i <= numPoints; i++) {
    // Cosine spacing clustering points at leading and trailing edges
    const beta = (i / numPoints) * Math.PI;
    const xc = 0.5 * (1 - Math.cos(beta)); // 0 to 1
    const x = xc * chord;

    const yt =
      5 *
      t *
      chord *
      (0.2969 * Math.sqrt(Math.max(0, xc)) -
        0.126 * xc -
        0.3516 * Math.pow(xc, 2) +
        0.2843 * Math.pow(xc, 3) -
        0.1015 * Math.pow(xc, 4));

    upperPoints.push(new THREE.Vector2(x - chord * 0.4, yt));
    if (i > 0 && i < numPoints) {
      lowerPoints.unshift(new THREE.Vector2(x - chord * 0.4, -yt));
    }
  }

  const airfoilShape = new THREE.Shape();
  airfoilShape.moveTo(upperPoints[0].x, upperPoints[0].y);
  upperPoints.forEach((p) => airfoilShape.lineTo(p.x, p.y));
  lowerPoints.forEach((p) => airfoilShape.lineTo(p.x, p.y));
  airfoilShape.closePath();

  const wingExtrude = new THREE.ExtrudeGeometry(airfoilShape, {
    depth: span,
    bevelEnabled: false,
    steps: 1,
  });
  wingExtrude.translate(0, 0, -span / 2);
  // Center chord along X
  wingExtrude.rotateY(Math.PI); // Orient leading edge to face wind (+X)

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, // Aviation cyan
    metalness: 0.6,
    roughness: 0.22,
  });

  const wingMesh = new THREE.Mesh(wingExtrude, wingMat);
  wingMesh.castShadow = true;
  group.add(wingMesh);

  // Endplates (wind tunnel fence boundary plates)
  const endplateMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.8,
    roughness: 0.3,
  });
  const endplateGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.04, 32);
  endplateGeo.rotateZ(Math.PI / 2);

  const leftEndplate = new THREE.Mesh(endplateGeo, endplateMat);
  leftEndplate.position.set(0, 0, span / 2);
  group.add(leftEndplate);

  const rightEndplate = new THREE.Mesh(endplateGeo, endplateMat);
  rightEndplate.position.set(0, 0, -span / 2);
  group.add(rightEndplate);

  group.position.set(0, 0.4, 0);

  const info: LoadedModelInfo = {
    id: 'airfoil',
    name: 'NACA 0012 Symmetrical Airfoil Section',
    triangleCount: 2560,
    vertexCount: 1620,
    dimensions: { x: chord, y: chord * 0.12, z: span },
    frontalArea: Number((chord * 0.12 * span).toFixed(3)),
    planformArea: Number((chord * span).toFixed(3)),
    baseCd: 0.0085,
    baseCl: 0.0, // Symmetric at alpha=0
  };

  return { group, info };
}

/**
 * Factory getter for model presets
 */
export function loadPresetModel(id: ModelPresetId): {
  group: THREE.Group;
  info: LoadedModelInfo;
} {
  switch (id) {
    case 'jet':
      return createFighterJet();
    case 'car':
      return createSportsCar();
    case 'drone':
      return createQuadcopter();
    case 'airfoil':
    default:
      return createAirfoil();
  }
}
