import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { HERO_IMAGE_URL } from '../constants';

// --- GLSL SHADERS ---

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uScroll;

  void main() {
    vUv = uv;
    vPosition = position;
    
    // Subtle breathing motion
    vec3 pos = position;
    pos.z += sin(pos.x * 2.0 + uTime * 0.5) * 0.05;
    pos.z += cos(pos.y * 2.0 + uTime * 0.3) * 0.05;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform sampler2D uTexture;
  uniform float uScroll;

  // Simplex 2D noise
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
    // Aspect ratio correction for mouse
    vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
    vec2 mouseUV = (uMouse + 1.0) * 0.5; // Convert -1..1 to 0..1
    
    // Distance from mouse
    float dist = distance(vUv * aspect, mouseUV * aspect);
    
    // Interaction radius
    float radius = 0.35;
    // Strength of the "clear" zone (1.0 = clear, 0.0 = distorted)
    float interaction = smoothstep(radius, 0.0, dist);
    
    // Add some noise based on time
    float noiseVal = snoise(vUv * 3.0 + uTime * 0.2);
    
    // Calculate distortion intensity
    // High distortion by default, reduced by interaction
    float distortionStrength = (1.0 - interaction) * 0.15;
    
    // Liquid displacement
    vec2 distortion = vec2(
      snoise(vUv * 10.0 + uTime * 0.5 + vec2(uScroll * 0.1, 0.0)),
      snoise(vUv * 10.0 + uTime * 0.4 + 10.0)
    ) * distortionStrength;

    // Apply chromatic aberration in the liquid zone
    float red = texture2D(uTexture, vUv + distortion * 1.0).r;
    float green = texture2D(uTexture, vUv + distortion * 1.05).g;
    float blue = texture2D(uTexture, vUv + distortion * 1.1).b;
    
    vec3 textureColor = vec3(red, green, blue);
    
    // Make the "covered" area darker and more metallic/liquid
    vec3 liquidColor = vec3(0.1, 0.1, 0.15); // Dark blue-ish grey
    float mixFactor = smoothstep(0.0, 1.0, distortionStrength * 10.0); // Map strength to mix
    
    vec3 finalColor = mix(textureColor, liquidColor, mixFactor * 0.8);
    
    // Add a ripple highlight at the edge of the interaction
    float edge = smoothstep(radius - 0.02, radius, dist) - smoothstep(radius, radius + 0.02, dist);
    finalColor += vec3(1.0) * edge * 0.5;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const LiquidShader = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { viewport, mouse, size } = useThree();
  const texture = useTexture(HERO_IMAGE_URL);

  // Memoize uniforms so they aren't recreated on every render
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uTexture: { value: texture },
      uScroll: { value: 0 }
    }),
    [texture, size.width, size.height]
  );

  useFrame((state) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value = state.clock.getElapsedTime();
      
      // Smooth mouse damping
      // Current uniform value
      const currentMouse = material.uniforms.uMouse.value;
      // Target mouse value (from r3f state)
      const targetMouse = state.mouse;
      
      // Linear interpolation for smoothness
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.1;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.1;
      
      // Update resolution if window resizes
      material.uniforms.uResolution.value.set(state.size.width, state.size.height);
      
      // Map scroll to uniform (approximate via window.scrollY)
      // For more precise syncing with Lenis, we could use a global store, 
      // but window.scrollY is performant enough for this visual effect.
      material.uniforms.uScroll.value = window.scrollY / 1000;
    }
  });

  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1, 64, 64]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

export default LiquidShader;