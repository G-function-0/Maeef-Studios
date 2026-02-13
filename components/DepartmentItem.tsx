import React, { useRef, useState } from 'react';
import { Department } from '../types';
import { View } from '@react-three/drei';
import LiquidImage from './LiquidImage';
import * as THREE from 'three';

interface DepartmentItemProps {
  dept: Department;
  index: number;
}

const DepartmentItem: React.FC<DepartmentItemProps> = ({ dept, index }) => {
  const viewRef = useRef<HTMLDivElement>(null);
  
  // Interaction State managed in DOM for reliability
  const [isHovered, setIsHovered] = useState(false);
  const mouseRef = useRef(new THREE.Vector2(0.5, 0.5));

  const updateCoordinates = (clientX: number, clientY: number) => {
    if (!viewRef.current) return;
    const rect = viewRef.current.getBoundingClientRect();
    // Calculate UV-like coordinates (0..1)
    const x = (clientX - rect.left) / rect.width;
    const y = 1.0 - ((clientY - rect.top) / rect.height); // Invert Y for WebGL texture coords
    mouseRef.current.set(x, y);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    updateCoordinates(e.clientX, e.clientY);
  };

  const handleTouch = (e: React.TouchEvent) => {
    // We don't prevent default here to allow scrolling, but we capture the position
    if (e.touches.length > 0) {
      updateCoordinates(e.touches[0].clientX, e.touches[0].clientY);
      setIsHovered(true);
    }
  };

  const globalIndex = index + 1;

  return (
    <div 
      className={`flex flex-col md:flex-row items-center justify-center w-full h-full max-w-7xl mx-auto px-6 gap-8 md:gap-16 ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}
    >
      {/* 
        3D View Container 
        We handle mouse events on this wrapper div to bypass potential R3F raycasting issues.
      */}
      <div 
        className="w-full md:w-1/2 aspect-square md:aspect-[4/3] max-h-[50vh] relative group cursor-pointer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouch}
        onTouchMove={handleTouch}
        onTouchEnd={() => setIsHovered(false)}
      >
        <div ref={viewRef} className="w-full h-full" />
        
        {/* Pass interaction state to the 3D component */}
        <View track={viewRef} className="absolute inset-0 z-10 pointer-events-none">
           <LiquidImage 
             imageUrl={dept.image} 
             index={globalIndex} 
             isHovered={isHovered}
             mouseRef={mouseRef}
           />
        </View>

        <div className="absolute -top-4 -left-4 md:-top-8 md:-left-8 text-6xl md:text-9xl font-black text-transparent stroke-text opacity-20 pointer-events-none select-none z-20">
          {dept.id}
        </div>
      </div>
      
      {/* Text Content */}
      <div className="w-full md:w-1/2 space-y-6 md:space-y-10 text-center md:text-left">
        <h3 className="text-4xl md:text-7xl font-bold uppercase leading-[0.9] tracking-tighter mix-blend-exclusion">
          {dept.name}
        </h3>
        
        <div className="w-12 h-[2px] bg-white/50 mx-auto md:mx-0"></div>
        
        <p className="text-base md:text-xl text-gray-300 font-light leading-relaxed max-w-lg mx-auto md:mx-0">
          {dept.description}
        </p>
        
        <div className="pt-4">
          <button className="group relative px-8 py-3 overflow-hidden rounded-full bg-transparent border border-white/30 hover:border-white transition-colors duration-300 pointer-events-auto">
            <span className="relative z-10 text-xs uppercase tracking-[0.2em] font-semibold">Explore Project</span>
            <div className="absolute inset-0 bg-white transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500 ease-out -z-0 mix-blend-difference"></div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DepartmentItem;