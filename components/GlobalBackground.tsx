import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { HERO_IMAGE_URL } from '../constants';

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
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uScroll;

  // --- NOISE FUNCTIONS ---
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
    // 1. UV Coordinates
    vec2 uv = vUv;
    
    // Correct Aspect Ratio for circular interaction
    float aspect = uResolution.x / uResolution.y;
    vec2 aspectUV = vec2(uv.x * aspect, uv.y);
    vec2 aspectMouse = vec2(uMouse.x * aspect, uMouse.y);

    // 2. Interaction Logic
    // We calculate distance from mouse to current pixel
    float dist = distance(aspectUV, aspectMouse);
    float mouseRadius = 0.45; // Generous radius
    float mouseForce = smoothstep(mouseRadius, 0.0, dist); // 1.0 at center, 0.0 at edge

    // 3. Fluid Flow
    // The liquid flows based on scroll and time
    float flowSpeed = uScroll * 1.0; 
    float noise1 = snoise(uv * 3.5 + vec2(0.0, uTime * 0.15 - flowSpeed));
    float noise2 = snoise(uv * 8.0 + vec2(uTime * 0.1));
    float combinedNoise = (noise1 + noise2) * 0.5;

    // 4. Reveal Calculation
    // Combine mouse force and liquid noise to create the "opening"
    float reveal = smoothstep(0.2, 0.5, mouseForce * 1.4 + combinedNoise * 0.2);

    // 5. Image Sampling with Distortion
    // Push the image texture slightly away from the mouse
    vec2 mousePush = normalize(aspectUV - aspectMouse) * mouseForce * 0.08;
    vec2 noiseDistort = vec2(noise2) * 0.02;
    vec2 finalDistort = mousePush + noiseDistort;
    
    vec4 imgColor = texture2D(uTexture, uv + finalDistort);
    
    // Cinematic Tint
    vec3 cinematic = imgColor.rgb * vec3(0.9, 0.95, 1.15);

    // 6. Liquid Shader (Ferrofluid look)
    // Calculate normals for lighting
    float eps = 0.005;
    float nA = snoise((uv + vec2(eps, 0.0)) * 5.0 + uTime * 0.1);
    float nB = snoise((uv + vec2(0.0, eps)) * 5.0 + uTime * 0.1);
    
    // Dynamic normal that reacts to mouse
    vec3 normal = normalize(vec3(nA - combinedNoise, nB - combinedNoise, 0.5));
    normal = normalize(normal + vec3(mousePush * 10.0, 0.0)); 

    // Lighting
    vec3 lightDir = normalize(vec3(-0.5, 0.5, 1.0));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 reflectDir = reflect(-lightDir, normal);
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), 16.0);
    
    // Liquid Base Color (Slightly brighter than pure black for visibility)
    vec3 liquidColor = vec3(0.08, 0.09, 0.12) + vec3(spec) * 0.7;

    // 7. Compose Final Pixel
    vec3 finalColor = mix(liquidColor, cinematic, reveal);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const GlobalBackground = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useTexture(HERO_IMAGE_URL);
  const { viewport, size } = useThree();
  
  // Use a ref to store mouse position independent of R3F's raycaster
  // This ensures we get window-relative coordinates (0..1) directly.
  const targetMouse = useRef(new THREE.Vector2(0.5, 0.5));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTexture: { value: texture },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uScroll: { value: 0 }
    }),
    [texture, size.width, size.height]
  );

  // Direct Window Event Listener
  // This bypasses any pointer-events issues with the canvas container
  useEffect(() => {
    const updateMouse = (x: number, y: number) => {
      // Invert Y because WebGL UVs (0,0) are usually bottom-left
      targetMouse.current.set(x / window.innerWidth, 1.0 - (y / window.innerHeight));
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateMouse(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updateMouse(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchstart', handleTouchMove, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchMove);
    };
  }, []);

  useFrame((state) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value = state.clock.getElapsedTime();
      
      // Lerp the uniform value towards the actual mouse position for smoothness
      material.uniforms.uMouse.value.lerp(targetMouse.current, 0.15);
      
      material.uniforms.uResolution.value.set(size.width, size.height);
      
      // Update Scroll
      material.uniforms.uScroll.value = window.scrollY / (document.body.scrollHeight - window.innerHeight);
    }
  });

  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1, 64, 64]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
};

export default GlobalBackground;