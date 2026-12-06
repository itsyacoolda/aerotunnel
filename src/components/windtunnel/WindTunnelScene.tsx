/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AerodynamicState,
  AeroTelemetry,
  CameraViewPreset,
  FlowVisualOptions,
  LoadedModelInfo,
} from '../../types/aerodynamics';

interface WindTunnelSceneProps {
  modelGroup: THREE.Group | null;
  modelInfo: LoadedModelInfo;
  aeroState: AerodynamicState;
  visualOptions: FlowVisualOptions;
  telemetry: AeroTelemetry;
  cameraPreset: CameraViewPreset;
}

export const WindTunnelScene: React.FC<WindTunnelSceneProps> = ({
  modelGroup,
  modelInfo,
  aeroState,
  visualOptions,
  telemetry,
  cameraPreset,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // References across renders without tearing down WebGL
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentModelRef = useRef<THREE.Group | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Physical Wind Tunnel Equipment
  const smokeRakeGroupRef = useRef<THREE.Group | null>(null);
  const stingMountGroupRef = useRef<THREE.Group | null>(null);
  const stingSwordRef = useRef<THREE.Mesh | null>(null);

  // Ribbon streamlines
  const ribbonsGroupRef = useRef<THREE.Group | null>(null);
  const ribbonTextureRef = useRef<THREE.CanvasTexture | null>(null);

  // Diagnostics
  const forceArrowsGroupRef = useRef<THREE.Group | null>(null);
  const slicePlaneRef = useRef<THREE.Mesh | null>(null);

  // Cached materials for heatmap toggle
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(new Map());

  // Mutable refs for continuous animation loop
  const aeroStateRef = useRef(aeroState);
  aeroStateRef.current = aeroState;
  const visualOptionsRef = useRef(visualOptions);
  visualOptionsRef.current = visualOptions;
  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;
  const modelInfoRef = useRef(modelInfo);
  modelInfoRef.current = modelInfo;

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x090d16);
    scene.fog = new THREE.FogExp2(0x090d16, 0.032);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(4.8, 2.2, 4.2);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    // 4. Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 16;
    controls.minDistance = 1.2;
    controls.maxPolarAngle = Math.PI / 2 + 0.05;
    controls.target.set(0, 0.45, 0);
    controlsRef.current = controls;

    // 6. Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 3.0);
    keyLight.position.set(5, 7, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight(0x38bdf8, 0x090d16, 1.3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.6);
    rimLight.position.set(-6, 3, -4);
    scene.add(rimLight);

    // 7. Wind Tunnel Flow Chamber Structure
    const chamberGroup = new THREE.Group();
    chamberGroup.name = 'wind_tunnel_chamber';

    // Aerodynamic floor grid with metric markings
    const gridHelper = new THREE.GridHelper(14, 28, 0x1e3a8a, 0x1e293b);
    gridHelper.position.y = 0.001;
    chamberGroup.add(gridHelper);

    // Floor contact shadow receiver
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0a101d,
      roughness: 0.85,
      metalness: 0.2,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    chamberGroup.add(floorMesh);

    // TurnTable Ring on floor (for aerodynamic balance model yawing)
    const turntableGeo = new THREE.RingGeometry(1.6, 1.7, 48);
    turntableGeo.rotateX(-Math.PI / 2);
    const turntableMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, opacity: 0.35, transparent: true });
    const turntable = new THREE.Mesh(turntableGeo, turntableMat);
    turntable.position.y = 0.003;
    chamberGroup.add(turntable);

    // Glass walls & Tunnel Framing
    const tunnelLength = 10;
    const tunnelHeight = 3.6;
    const tunnelWidth = 5.2;

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.2,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      transmission: 0.94,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });

    // Glass test section walls
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(tunnelLength, tunnelHeight), glassMat);
    leftWall.position.set(0, tunnelHeight / 2, tunnelWidth / 2);
    chamberGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(tunnelLength, tunnelHeight), glassMat);
    rightWall.position.set(0, tunnelHeight / 2, -tunnelWidth / 2);
    rightWall.rotation.y = Math.PI;
    chamberGroup.add(rightWall);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(tunnelLength, tunnelWidth), glassMat);
    ceiling.position.set(0, tunnelHeight, 0);
    ceiling.rotation.x = Math.PI / 2;
    chamberGroup.add(ceiling);

    // Inlet contraction posts & exhaust posts
    const postPositions = [
      { x: tunnelLength / 2, z: tunnelWidth / 2 },
      { x: tunnelLength / 2, z: -tunnelWidth / 2 },
      { x: -tunnelLength / 2, z: tunnelWidth / 2 },
      { x: -tunnelLength / 2, z: -tunnelWidth / 2 },
    ];
    postPositions.forEach((pos) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, tunnelHeight, 0.15), frameMat);
      post.position.set(pos.x, tunnelHeight / 2, pos.z);
      chamberGroup.add(post);
    });

    // Flow Honeycomb screen at inlet (+X)
    const honeycomb = new THREE.Mesh(
      new THREE.PlaneGeometry(tunnelWidth * 0.95, tunnelHeight * 0.95),
      new THREE.MeshBasicMaterial({ color: 0x1e3a8a, wireframe: true, transparent: true, opacity: 0.25 })
    );
    honeycomb.position.set(tunnelLength / 2, tunnelHeight / 2, 0);
    honeycomb.rotation.y = -Math.PI / 2;
    chamberGroup.add(honeycomb);

    scene.add(chamberGroup);

    // 8. Physical Smoke Rake Assembly (Upstream at X = 3.9)
    const smokeRakeGroup = new THREE.Group();
    smokeRakeGroup.name = 'smoke_rake_assembly';
    smokeRakeGroup.position.set(3.9, 0.45, 0);

    // Vertical Aerodynamic Mast (NACA shape)
    const mastGeo = new THREE.CylinderGeometry(0.04, 0.04, 3.2, 16);
    mastGeo.scale(1.8, 1, 0.6); // Streamlined cross-section
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
    const mastMesh = new THREE.Mesh(mastGeo, mastMat);
    mastMesh.position.y = 1.6 - 0.45;
    smokeRakeGroup.add(mastMesh);

    scene.add(smokeRakeGroup);
    smokeRakeGroupRef.current = smokeRakeGroup;

    // 9. Aerodynamic Sting Mount Balance (Downstream at X = -2.8)
    const stingGroup = new THREE.Group();
    stingGroup.name = 'sting_mount_assembly';

    // Base column on floor
    const stingBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.2 });
    const basePylon = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.3), stingBaseMat);
    basePylon.position.set(-2.8, 0.3, 0);
    stingGroup.add(basePylon);

    // Tapered Sting Sword extending into model
    const stingSwordGeo = new THREE.CylinderGeometry(0.025, 0.06, 1.4, 16);
    stingSwordGeo.rotateZ(Math.PI / 2);
    const stingSwordMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.95, roughness: 0.15 });
    const stingSword = new THREE.Mesh(stingSwordGeo, stingSwordMat);
    stingSword.position.set(-2.1, 0.45, 0);
    stingGroup.add(stingSword);
    stingSwordRef.current = stingSword;

    scene.add(stingGroup);
    stingMountGroupRef.current = stingGroup;

    // 10. Streamline Ribbons Group
    const streamlinesGroup = new THREE.Group();
    streamlinesGroup.name = 'streamlines_group';
    scene.add(streamlinesGroup);
    ribbonsGroupRef.current = streamlinesGroup;

    // Procedural Flow Texture for Ribbons
    const ribbonCanvas = document.createElement('canvas');
    ribbonCanvas.width = 512;
    ribbonCanvas.height = 64;
    const rCtx = ribbonCanvas.getContext('2d');
    if (rCtx) {
      rCtx.fillStyle = 'rgba(14, 165, 233, 0.15)';
      rCtx.fillRect(0, 0, 512, 64);

      const gradient = rCtx.createLinearGradient(0, 0, 512, 0);
      gradient.addColorStop(0, 'rgba(56, 189, 248, 0.3)');
      gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.95)');
      gradient.addColorStop(0.5, 'rgba(56, 189, 248, 0.8)');
      gradient.addColorStop(0.7, 'rgba(3, 105, 161, 0.4)');
      gradient.addColorStop(1, 'rgba(56, 189, 248, 0.3)');

      rCtx.fillStyle = gradient;
      rCtx.fillRect(0, 12, 512, 40);

      rCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      rCtx.fillRect(0, 28, 512, 8);
    }

    const ribbonTex = new THREE.CanvasTexture(ribbonCanvas);
    ribbonTex.wrapS = THREE.RepeatWrapping;
    ribbonTex.wrapT = THREE.ClampToEdgeWrapping;
    ribbonTex.repeat.set(4, 1);
    ribbonTextureRef.current = ribbonTex;

    // 11. Force Vector Arrows Group
    const forceArrowsGroup = new THREE.Group();
    forceArrowsGroup.name = 'force_arrows_group';

    const dragArrow = new THREE.ArrowHelper(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0.45, 0),
      1.5,
      0xef4444,
      0.25,
      0.15
    );
    dragArrow.name = 'drag_arrow';
    forceArrowsGroup.add(dragArrow);

    const liftArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0.45, 0),
      1.2,
      0x38bdf8,
      0.25,
      0.15
    );
    liftArrow.name = 'lift_arrow';
    forceArrowsGroup.add(liftArrow);

    scene.add(forceArrowsGroup);
    forceArrowsGroupRef.current = forceArrowsGroup;

    // 12. Centerline 2D Slice Plane (Z = 0)
    const sliceGeo = new THREE.PlaneGeometry(8, 3.2);
    const sliceMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      wireframe: true,
    });
    const slicePlane = new THREE.Mesh(sliceGeo, sliceMat);
    slicePlane.position.set(0, 1.6, 0);
    slicePlane.visible = false;
    scene.add(slicePlane);
    slicePlaneRef.current = slicePlane;

    // 13. Render & Animation Loop
    let lastTime = performance.now();

    const animate = (currentTime: number) => {
      animationFrameId.current = requestAnimationFrame(animate);

      const dt = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      const currentAero = aeroStateRef.current;
      const currentVisual = visualOptionsRef.current;
      const currentTelem = telemetryRef.current;

      controls.update();

      // Flow texture offset based on airspeed
      if (ribbonTextureRef.current) {
        const flowRate = (currentAero.velocity / 30) * 1.6;
        ribbonTextureRef.current.offset.x -= flowRate * dt;
      }

      // Update Force Arrows
      if (forceArrowsGroupRef.current) {
        forceArrowsGroupRef.current.visible = currentVisual.showForceVectors;

        if (currentVisual.showForceVectors) {
          const dragArrowObj = forceArrowsGroupRef.current.getObjectByName('drag_arrow') as THREE.ArrowHelper;
          const liftArrowObj = forceArrowsGroupRef.current.getObjectByName('lift_arrow') as THREE.ArrowHelper;

          if (dragArrowObj && liftArrowObj) {
            const dragLength = Math.min(3.2, Math.max(0.4, Math.log10(1 + currentTelem.dragForce) * 0.8));
            dragArrowObj.setLength(dragLength, 0.25, 0.15);

            const isDownforce = currentTelem.liftForce < 0;
            const liftDir = new THREE.Vector3(0, isDownforce ? -1 : 1, 0);
            const liftLength = Math.min(3.2, Math.max(0.4, Math.log10(1 + Math.abs(currentTelem.liftForce)) * 0.8));
            liftArrowObj.setDirection(liftDir);
            liftArrowObj.setLength(liftLength, 0.25, 0.15);
            liftArrowObj.setColor(isDownforce ? 0xf59e0b : 0x06b6d4);
          }
        }
      }

      // Update Centerline Slice visibility
      if (slicePlaneRef.current) {
        slicePlaneRef.current.visible = currentVisual.showCenterSlice;
      }

      renderer.render(scene, camera);
    };

    animationFrameId.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update active model in scene
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !modelGroup) return;

    if (currentModelRef.current) {
      scene.remove(currentModelRef.current);
    }

    originalMaterialsRef.current.clear();
    modelGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        originalMaterialsRef.current.set(mesh, mesh.material);
      }
    });

    scene.add(modelGroup);
    currentModelRef.current = modelGroup;
  }, [modelGroup]);

  // Update Model & Sting Mount Attitude (Angle of Attack & Yaw)
  useEffect(() => {
    if (!currentModelRef.current) return;

    const alphaRad = (aeroState.angleOfAttack * Math.PI) / 180;
    const yawRad = (aeroState.yawAngle * Math.PI) / 180;

    // Model pitch: rotation around Z axis (nose points into oncoming +X flow)
    currentModelRef.current.rotation.z = alphaRad;
    // Model yaw: rotation around Y axis
    currentModelRef.current.rotation.y = yawRad;

    // Sting mount pivots with model
    if (stingSwordRef.current) {
      stingSwordRef.current.rotation.z = alphaRad;
      stingSwordRef.current.rotation.y = yawRad;
    }
  }, [aeroState.angleOfAttack, aeroState.yawAngle]);

  // Update Smoke Rake Position & Needle Nozzles
  useEffect(() => {
    const rakeGroup = smokeRakeGroupRef.current;
    if (!rakeGroup) return;

    const rakeMode = visualOptions.rakeMode || 'horizontal';
    const rakeHeight = 0.45 + visualOptions.smokeRakeY * 1.2;
    const rakeLateralZ = (visualOptions.smokeRakeZ || 0) * 1.3;

    if (rakeMode === 'vertical') {
      rakeGroup.position.set(3.9, 0.45, rakeLateralZ);
    } else {
      rakeGroup.position.set(3.9, rakeHeight, 0);
    }

    // Rebuild rake needle injector comb
    const oldComb = rakeGroup.getObjectByName('rake_needles');
    if (oldComb) rakeGroup.remove(oldComb);

    const needlesGroup = new THREE.Group();
    needlesGroup.name = 'rake_needles';

    const count = visualOptions.smokeRakeCount;
    const spanZ = 2.4;
    const needleGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.25, 12);
    needleGeo.rotateZ(Math.PI / 2);
    const needleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.1 });
    const barMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });

    if (rakeMode === 'horizontal') {
      // Horizontal bar + needles
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, spanZ + 0.1), barMat);
      needlesGroup.add(bar);

      for (let r = 0; r < count; r++) {
        const progress = count > 1 ? r / (count - 1) : 0.5;
        const z = (progress - 0.5) * spanZ;
        const needle = new THREE.Mesh(needleGeo, needleMat);
        needle.position.set(-0.12, 0, z);
        needlesGroup.add(needle);
      }
    } else if (rakeMode === 'vertical') {
      // Vertical bar + vertically stacked needles
      const vHeight = 1.3;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, vHeight + 0.1, 0.04), barMat);
      bar.position.y = 0.65 - 0.45;
      needlesGroup.add(bar);

      for (let r = 0; r < count; r++) {
        const progress = count > 1 ? r / (count - 1) : 0.5;
        const y = 0.15 + progress * vHeight;
        const needle = new THREE.Mesh(needleGeo, needleMat);
        needle.position.set(-0.12, y - 0.45, 0);
        needlesGroup.add(needle);
      }
    } else if (rakeMode === 'grid') {
      // 2D Matrix Grid: Frame + rows and columns of needles
      const nRows = 4;
      const nCols = Math.max(3, Math.round(count / 2));
      const vHeight = 1.1;

      // Outer frame
      const frameH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, spanZ), barMat);
      frameH.position.set(0, vHeight * 0.5, 0);
      needlesGroup.add(frameH);
      const frameB = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, spanZ), barMat);
      frameB.position.set(0, -vHeight * 0.5, 0);
      needlesGroup.add(frameB);

      for (let row = 0; row < nRows; row++) {
        const yProg = nRows > 1 ? row / (nRows - 1) : 0.5;
        const y = -vHeight * 0.5 + yProg * vHeight;

        for (let col = 0; col < nCols; col++) {
          const zProg = nCols > 1 ? col / (nCols - 1) : 0.5;
          const z = (zProg - 0.5) * spanZ;
          const needle = new THREE.Mesh(needleGeo, needleMat);
          needle.position.set(-0.12, y, z);
          needlesGroup.add(needle);
        }
      }
    }

    rakeGroup.add(needlesGroup);
  }, [visualOptions.smokeRakeY, visualOptions.smokeRakeZ, visualOptions.smokeRakeCount, visualOptions.rakeMode]);

  // =========================================================================
  // AERODYNAMIC STREAMLINE SURFACE TRACING (PHYSICAL WIND TUNNEL ENGINE)
  // =========================================================================
  useEffect(() => {
    const group = ribbonsGroupRef.current;
    if (!group) return;

    // Clear old ribbons
    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      if (child.geometry) child.geometry.dispose();
      group.remove(child);
    }

    if (!visualOptions.showStreamlines) return;

    const activeModel = currentModelRef.current;
    const rakeMode = visualOptions.rakeMode || 'horizontal';
    const rakeCount = visualOptions.smokeRakeCount;
    const rakeY = 0.45 + visualOptions.smokeRakeY * 1.2;
    const rakeZ = (visualOptions.smokeRakeZ || 0) * 1.3;
    const rakeSpanZ = 2.4;

    const startX = 3.8; // Starts at smoke rake needle tips
    const endX = -4.8; // Ends at exhaust diffuser
    const numPoints = 80;

    const alphaRad = (aeroState.angleOfAttack * Math.PI) / 180;
    const yawRad = (aeroState.yawAngle * Math.PI) / 180;

    const ribbonWidth = visualOptions.ribbonWidth || 0.055;

    // Collect child meshes of model for physical surface raycasting
    const modelMeshes: THREE.Mesh[] = [];
    if (activeModel) {
      activeModel.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          modelMeshes.push(child as THREE.Mesh);
        }
      });
    }

    const raycaster = new THREE.Raycaster();

    const ribbonMaterial = new THREE.MeshBasicMaterial({
      map: ribbonTextureRef.current,
      color: 0x38bdf8,
      transparent: true,
      opacity: visualOptions.smokeOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Build nozzle origin list based on rakeMode (horizontal, vertical, or 2D grid)
    interface NozzleOrigin {
      y0: number;
      z0: number;
    }
    const nozzles: NozzleOrigin[] = [];

    if (rakeMode === 'horizontal') {
      for (let r = 0; r < rakeCount; r++) {
        const progress = rakeCount > 1 ? r / (rakeCount - 1) : 0.5;
        const z = (progress - 0.5) * rakeSpanZ;
        nozzles.push({ y0: rakeY, z0: z });
      }
    } else if (rakeMode === 'vertical') {
      const vHeight = 1.3;
      for (let r = 0; r < rakeCount; r++) {
        const progress = rakeCount > 1 ? r / (rakeCount - 1) : 0.5;
        const y = 0.12 + progress * vHeight;
        nozzles.push({ y0: y, z0: rakeZ });
      }
    } else if (rakeMode === 'grid') {
      const nRows = 4;
      const nCols = Math.max(3, Math.round(rakeCount / 2));
      const vHeight = 1.1;
      for (let row = 0; row < nRows; row++) {
        const yProg = nRows > 1 ? row / (nRows - 1) : 0.5;
        const y = 0.45 - vHeight * 0.5 + yProg * vHeight + visualOptions.smokeRakeY * 0.5;
        for (let col = 0; col < nCols; col++) {
          const zProg = nCols > 1 ? col / (nCols - 1) : 0.5;
          const z = (zProg - 0.5) * rakeSpanZ;
          nozzles.push({ y0: y, z0: z });
        }
      }
    }

    // Trace each smoke filament from its designated nozzle
    for (let r = 0; r < nozzles.length; r++) {
      const { y0: nozzleY, z0: nozzleZ } = nozzles[r];

      const curvePoints: THREE.Vector3[] = [];
      let hasHitSurface = false;
      let detachX = -999;
      let detachY = nozzleY;
      let detachZ = nozzleZ;

      for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        const x = startX + t * (endX - startX); // Flows +X to -X

        let y = nozzleY;
        let z = nozzleZ;

        if (modelMeshes.length > 0) {
          raycaster.set(new THREE.Vector3(x, 3.5, z), new THREE.Vector3(0, -1, 0));
          const topHits = raycaster.intersectObjects(modelMeshes, true);

          raycaster.set(new THREE.Vector3(x, -0.2, z), new THREE.Vector3(0, 1, 0));
          const bottomHits = raycaster.intersectObjects(modelMeshes, true);

          const hasTop = topHits.length > 0;
          const hasBottom = bottomHits.length > 0;

          if (hasTop || hasBottom) {
            hasHitSurface = true;
            detachX = x;

            const surfaceTopY = hasTop ? topHits[0].point.y : nozzleY;
            const surfaceBottomY = hasBottom ? bottomHits[0].point.y : nozzleY;

            if (nozzleY >= 0.42 && hasTop) {
              // Upper surface boundary flow
              y = surfaceTopY + 0.035;
              detachY = y;
              detachZ = z;
            } else if (hasBottom) {
              // Lower surface underbody flow
              y = surfaceBottomY - 0.035;
              detachY = y;
              detachZ = z;
            }
          } else {
            if (!hasHitSurface) {
              // Ahead of the model: Upwash curvature approaching pitched leading edge
              const distToCenter = Math.max(0, x - 1.2);
              const upwash = Math.sin(alphaRad) * Math.exp(-distToCenter * 1.1) * 0.42;
              const sideInflow = -Math.sin(yawRad) * Math.exp(-distToCenter * 1.1) * 0.38;
              y += upwash;
              z += sideInflow;
            } else {
              // Behind the model: Downwash & Wake shedding
              const wakeDist = detachX - x;
              const downwashAngle = Math.sin(alphaRad) * 0.4 + (telemetry.liftCoefficient / 2.0) * 0.25;
              const downwash = -Math.tan(downwashAngle) * wakeDist;
              y = detachY + downwash;

              const slipDrift = -Math.sin(yawRad) * wakeDist * 0.55;
              z = detachZ + slipDrift;

              const sepRatio = telemetry.separationSeverity / 100;
              const vortexAmp = 0.02 + sepRatio * 0.06;
              const phase = wakeDist * 4.2 + r * 0.8;
              y += Math.sin(phase) * vortexAmp * Math.min(1.6, wakeDist);
              z += Math.cos(phase) * vortexAmp * Math.min(1.6, wakeDist);
            }
          }
        }

        curvePoints.push(new THREE.Vector3(x, y, z));
      }

      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const sampledPoints = curve.getPoints(numPoints);

      const ribbonPositions: number[] = [];
      const ribbonUVs: number[] = [];
      const ribbonIndices: number[] = [];

      for (let i = 0; i < sampledPoints.length; i++) {
        const pt = sampledPoints[i];

        let tangent = new THREE.Vector3(1, 0, 0);
        if (i < sampledPoints.length - 1) {
          tangent.subVectors(sampledPoints[i + 1], pt).normalize();
        } else if (i > 0) {
          tangent.subVectors(pt, sampledPoints[i - 1]).normalize();
        }

        const up = new THREE.Vector3(0, 1, 0);
        let binormal = new THREE.Vector3().crossVectors(tangent, up).normalize();
        if (binormal.lengthSq() < 0.001) binormal.set(0, 0, 1);

        const halfW = ribbonWidth * 0.5;
        const left = new THREE.Vector3().copy(pt).addScaledVector(binormal, halfW);
        const right = new THREE.Vector3().copy(pt).addScaledVector(binormal, -halfW);

        ribbonPositions.push(left.x, left.y, left.z);
        ribbonPositions.push(right.x, right.y, right.z);

        const u = i / (sampledPoints.length - 1);
        ribbonUVs.push(u, 0);
        ribbonUVs.push(u, 1);

        if (i < sampledPoints.length - 1) {
          const base = i * 2;
          ribbonIndices.push(base, base + 1, base + 2);
          ribbonIndices.push(base + 1, base + 3, base + 2);
        }
      }

      const ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonPositions, 3));
      ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ribbonUVs, 2));
      ribbonGeo.setIndex(ribbonIndices);
      ribbonGeo.computeVertexNormals();

      const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMaterial);
      group.add(ribbonMesh);
    }
  }, [
    visualOptions.showStreamlines,
    visualOptions.rakeMode,
    visualOptions.smokeRakeCount,
    visualOptions.smokeRakeY,
    visualOptions.smokeRakeZ,
    visualOptions.smokeOpacity,
    visualOptions.ribbonWidth,
    aeroState.angleOfAttack,
    aeroState.yawAngle,
    modelGroup,
    modelInfo,
    telemetry.liftCoefficient,
    telemetry.separationSeverity,
  ]);

  // Update Pressure Heatmap Material on Model
  useEffect(() => {
    if (!currentModelRef.current) return;

    if (visualOptions.showPressureHeatmap) {
      currentModelRef.current.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const geo = mesh.geometry;
          if (!geo) return;

          const pos = geo.attributes.position;
          const normal = geo.attributes.normal;
          if (!normal) return;

          const count = pos.count;
          const colors = new Float32Array(count * 3);

          const alphaRad = (aeroState.angleOfAttack * Math.PI) / 180;
          const yawRad = (aeroState.yawAngle * Math.PI) / 180;

          const windDir = new THREE.Vector3(
            Math.cos(alphaRad) * Math.cos(yawRad),
            Math.sin(alphaRad),
            -Math.sin(yawRad)
          ).normalize();

          for (let i = 0; i < count; i++) {
            const nx = normal.getX(i);
            const ny = normal.getY(i);
            const nz = normal.getZ(i);

            const dot = nx * windDir.x + ny * windDir.y + nz * windDir.z;

            if (dot > 0.3) {
              colors[i * 3] = 0.95;
              colors[i * 3 + 1] = 0.2 + (1 - dot) * 0.4;
              colors[i * 3 + 2] = 0.15;
            } else if (dot < -0.3) {
              colors[i * 3] = 0.85;
              colors[i * 3 + 1] = 0.65;
              colors[i * 3 + 2] = 0.15;
            } else {
              colors[i * 3] = 0.05;
              colors[i * 3 + 1] = 0.72;
              colors[i * 3 + 2] = 0.95;
            }
          }

          geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          mesh.material = new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.4,
            metalness: 0.2,
            wireframe: visualOptions.wireframeOverlay,
          });
        }
      });
    } else {
      currentModelRef.current.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const orig = originalMaterialsRef.current.get(mesh);
          if (orig) {
            mesh.material = orig;
            (mesh.material as THREE.MeshStandardMaterial).wireframe = visualOptions.wireframeOverlay;
          }
        }
      });
    }
  }, [
    visualOptions.showPressureHeatmap,
    visualOptions.wireframeOverlay,
    aeroState.angleOfAttack,
    aeroState.yawAngle,
  ]);

  // Handle Camera Presets
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    switch (cameraPreset) {
      case 'perspective':
        camera.position.set(4.8, 2.2, 4.2);
        controls.target.set(0, 0.45, 0);
        break;
      case 'top':
        camera.position.set(0, 6.5, 0.01);
        controls.target.set(0, 0.45, 0);
        break;
      case 'side':
        camera.position.set(0, 0.6, 5.5);
        controls.target.set(0, 0.45, 0);
        break;
      case 'front':
        camera.position.set(5.5, 0.6, 0);
        controls.target.set(0, 0.45, 0);
        break;
    }
  }, [cameraPreset]);

  return (
    <div className="relative w-full h-full select-none">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
