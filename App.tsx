import React, { useEffect, useRef } from 'react';
import UI from './components/UI';
import Lenis from 'lenis';
import { Canvas } from '@react-three/fiber';
import { View, Preload } from '@react-three/drei';
import GlobalBackground from './components/GlobalBackground';

const App = () => {
  const mainRef = useRef<HTMLElement>(null);
  const backgroundViewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.5,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      touchMultiplier: 2,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  return (
    <main ref={mainRef} className="w-full relative bg-black min-h-screen">
      
      {/* 
         THE GLOBAL CANVAS 
         It handles both the full-screen background AND the portals for the departments.
      */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Canvas
          eventSource={mainRef}
          className="pointer-events-none"
          camera={{ position: [0, 0, 5], fov: 50 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          {/* 
            Global Background Layer 
            We use a View tracked to a full-screen div to ensure correct sizing relative to DOM.
          */}
          <View track={backgroundViewRef}>
             <GlobalBackground />
          </View>

          {/* Helper for other Views (Departments) */}
          <View.Port />
          
          <Preload all />
        </Canvas>
      </div>

      {/* 
        This div is the anchor for the GlobalBackground View. 
        It sits fixed behind the scrollable UI.
      */}
      <div ref={backgroundViewRef} className="fixed inset-0 w-full h-full pointer-events-none z-0" />

      {/* Scrollable DOM Content */}
      <UI />
      
      {/* Aesthetic Noise Overlay */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.03] mix-blend-overlay" 
           style={{backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`}}>
      </div>
      
      {/* Custom Cursor */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-50 mix-blend-difference hidden md:block">
        <div id="cursor-dot" className="absolute w-3 h-3 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 shadow-[0_0_10px_rgba(255,255,255,0.8)]"></div>
      </div>
    </main>
  );
};

export default App;