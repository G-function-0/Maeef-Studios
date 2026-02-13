import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import LiquidShader from './LiquidShader';
import { Preload } from '@react-three/drei';

const Experience = () => {
  return (
    <div className="fixed top-0 left-0 w-full h-full -z-10 bg-black">
      <Canvas
        camera={{ position: [0, 0, 1], fov: 75 }}
        dpr={[1, 2]} // Handle high DPI screens
        gl={{ antialias: true, alpha: false }}
      >
        <Suspense fallback={null}>
          <LiquidShader />
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default Experience;