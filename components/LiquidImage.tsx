import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uOpacity; 

  // Simplex Noise
  vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
             -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy) );
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
    + i.x + vec3(0.0, i1.x, 1.0 ));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m ;
    m = m*m ;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = vUv;
    
    // Aspect Ratio Fix for Mouse Interaction
    float aspectRatio = uResolution.x / uResolution.y;
    vec2 aspect = vec2(aspectRatio, 1.0);
    
    vec2 aspectUV = uv * aspect;
    vec2 aspectMouse = uMouse * aspect;
    
    // Distance from mouse
    float dist = distance(aspectUV, aspectMouse);
    
    // Interaction Zone
    float radius = 0.5;
    float interaction = smoothstep(radius, 0.0, dist);
    
    // Strength is controlled by both proximity and hover state
    float strength = interaction * uHover;

    // Fluid Noise
    float n1 = snoise(uv * 5.0 + uTime * 0.2);
    float n2 = snoise(uv * 10.0 - uTime * 0.3);
    
    // Calculate Distortion
    // 1. Push away from mouse
    vec2 push = normalize(aspectUV - aspectMouse) * 0.05 * strength;
    
    // 2. Swirl/Warp with noise
    vec2 warp = vec2(n1, n2) * 0.05 * strength;
    
    vec2 distortion = push + warp;
    
    vec2 finalUV = uv + distortion;
    
    // Chromatic Aberration
    // Shift channels slightly based on strength
    float ca = strength * 0.015;
    
    float r = texture2D(uTexture, finalUV + vec2(ca, 0.0)).r;
    float g = texture2D(uTexture, finalUV).g;
    float b = texture2D(uTexture, finalUV - vec2(ca, 0.0)).b;
    
    vec3 color = vec3(r, g, b);

    gl_FragColor = vec4(color, uOpacity); 
  }
`;

interface LiquidImageProps {
  imageUrl: string;
  index: number;
  isHovered: boolean;
  mouseRef: React.MutableRefObject<THREE.Vector2>;
}

const LiquidImage: React.FC<LiquidImageProps> = ({ imageUrl, index, isHovered, mouseRef }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useTexture(imageUrl);
  const { viewport } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTexture: { value: texture },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uHover: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uOpacity: { value: 0 }
    }),
    [texture]
  );

  useFrame((state, delta) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value += delta;
      material.uniforms.uResolution.value.set(viewport.width, viewport.height);
      
      // Lerp Hover state
      material.uniforms.uHover.value = THREE.MathUtils.lerp(
        material.uniforms.uHover.value,
        isHovered ? 1 : 0,
        0.1
      );
      
      // Lerp Mouse Position
      material.uniforms.uMouse.value.lerp(mouseRef.current, 0.1);

      // Scroll Opacity Logic
      const scrollIndex = window.scrollY / window.innerHeight;
      const distance = Math.abs(scrollIndex - index);
      let opacity = 1.0 - THREE.MathUtils.smoothstep(distance, 0.2, 0.8);
      material.uniforms.uOpacity.value = opacity;
    }
  });

  return (
    <mesh 
      ref={meshRef} 
      scale={[viewport.width, viewport.height, 1]}
    >
      <planeGeometry args={[1, 1, 64, 64]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
      />
    </mesh>
  );
};

export default LiquidImage;