/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LoadedModelInfo } from '../../types/aerodynamics';

export async function parseUploadedModel(file: File): Promise<{
  group: THREE.Group;
  info: LoadedModelInfo;
}> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const buffer = await file.arrayBuffer();

  const group = new THREE.Group();
  group.name = `custom_${file.name}`;

  let rootObject: THREE.Object3D | null = null;

  if (extension === 'stl') {
    const loader = new STLLoader();
    const geometry = loader.parse(buffer);
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.5,
      roughness: 0.35,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    rootObject = mesh;
  } else if (extension === 'obj') {
    const loader = new OBJLoader();
    const text = new TextDecoder().decode(buffer);
    rootObject = loader.parse(text);
  } else if (extension === 'gltf' || extension === 'glb') {
    const loader = new GLTFLoader();
    const gltf = await new Promise<any>((resolve, reject) => {
      loader.parse(buffer, '', resolve, reject);
    });
    rootObject = gltf.scene || gltf.scenes[0];
  } else {
    throw new Error(`Unsupported 3D file format: .${extension}. Please upload .stl, .obj, .gltf, or .glb.`);
  }

  if (!rootObject) {
    throw new Error('Failed to parse 3D geometry.');
  }

  // Ensure all child meshes cast shadows and have default material if missing
  let totalTriangles = 0;
  let totalVertices = 0;

  rootObject.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (!mesh.material) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          metalness: 0.5,
          roughness: 0.35,
        });
      }

      if (mesh.geometry) {
        mesh.geometry.computeVertexNormals();
        const count = mesh.geometry.attributes.position?.count || 0;
        totalVertices += count;
        totalTriangles += mesh.geometry.index ? mesh.geometry.index.count / 3 : count / 3;
      }
    }
  });

  group.add(rootObject);

  // Normalize model scale to fit wind tunnel test chamber (target max dimension ~ 2.8m)
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const targetMaxDim = 2.8;
  const scale = targetMaxDim / maxDim;
  group.scale.setScalar(scale);

  // Recalculate bounding box after scaling
  const scaledBox = new THREE.Box3().setFromObject(group);
  const scaledSize = new THREE.Vector3();
  scaledBox.getSize(scaledSize);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  // Center horizontally and ground vertically
  group.position.x -= center.x;
  group.position.z -= center.z;
  group.position.y -= scaledBox.min.y; // Sit flush on ground or lower bound

  // Estimate aerodynamic areas
  const frontalArea = Math.max(0.05, Number((scaledSize.y * scaledSize.z).toFixed(3)));
  const planformArea = Math.max(0.1, Number((scaledSize.x * scaledSize.z).toFixed(3)));

  // Estimate base Cd and Cl from form factor
  const slenderness = scaledSize.x / Math.max(0.1, Math.max(scaledSize.y, scaledSize.z));
  let estimatedBaseCd = 0.28;
  if (slenderness > 3.0) estimatedBaseCd = 0.08;
  else if (slenderness > 1.8) estimatedBaseCd = 0.18;
  else if (slenderness < 1.0) estimatedBaseCd = 0.65;

  const info: LoadedModelInfo = {
    id: 'custom',
    name: file.name.replace(/\.[^/.]+$/, ''),
    fileName: file.name,
    triangleCount: Math.round(totalTriangles) || 1200,
    vertexCount: Math.round(totalVertices) || 850,
    dimensions: {
      x: Number(scaledSize.x.toFixed(2)),
      y: Number(scaledSize.y.toFixed(2)),
      z: Number(scaledSize.z.toFixed(2)),
    },
    frontalArea,
    planformArea,
    baseCd: Number(estimatedBaseCd.toFixed(3)),
    baseCl: 0.05,
  };

  return { group, info };
}
