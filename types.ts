import * as THREE from 'three';

export interface Department {
  id: string;
  name: string;
  description: string;
  image: string;
}

export interface Uniforms {
  uTime: { value: number };
  uMouse: { value: THREE.Vector2 };
  uResolution: { value: THREE.Vector2 };
  uTexture: { value: THREE.Texture | null };
  uScroll: { value: number };
}