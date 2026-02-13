import React, { useRef, useEffect } from 'react';
import { DEPARTMENTS } from '../constants';
import DepartmentItem from './DepartmentItem';

interface SectionCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const SectionCard = React.forwardRef<HTMLElement, SectionCardProps>(({ 
  children, 
  className = "",
  style
}, ref) => {
  return (
    <section 
      ref={ref}
      className={`absolute inset-0 w-full h-full flex flex-col justify-center items-center overflow-hidden transition-opacity duration-0 will-change-[opacity] ${className}`}
      style={{ ...style }}
    >
      <div className="relative w-full h-full flex flex-col justify-center items-center pointer-events-auto bg-black/40 backdrop-blur-sm">
        {children}
      </div>
    </section>
  );
});

const UI = () => {
  // Total items: Hero (0) + 4 Depts (1-4) + Start (5) = 6 Items
  const TOTAL_SECTIONS = 6;
  const containerHeight = `${TOTAL_SECTIONS * 100}vh`; // 600vh total scroll height

  // Refs for direct DOM manipulation (performance)
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    // Animation Loop for handling opacity based on scroll
    let rafId: number;

    const onFrame = () => {
      const scrollY = window.scrollY;
      const innerHeight = window.innerHeight;
      
      // Calculate current scroll progress as a floating point index (0.0 to 5.0)
      const globalProgress = scrollY / innerHeight;

      // Update each card's opacity
      cardRefs.current.forEach((card, index) => {
        if (!card) return;

        // Opacity Logic:
        // Index is the target scroll position for this card.
        // Distance from current scroll position determines opacity.
        const distance = Math.abs(globalProgress - index);
        
        // 1.0 when distance is 0.
        // 0.0 when distance > 0.8
        let opacity = 1.0 - (distance - 0.2) / 0.6; 
        opacity = Math.max(0, Math.min(1, opacity)); // Clamp 0..1

        // Special handling for First Card (Hero, index 0): 
        // It shouldn't fade out when scrolling UP (negative scroll), though window.scrollY >= 0 usually.
        
        card.style.opacity = opacity.toString();
        
        // Optimization: Disable pointer events on hidden cards
        card.style.pointerEvents = opacity > 0.1 ? 'auto' : 'none';
        // Optimization: Hide completely if invisible
        card.style.visibility = opacity <= 0.01 ? 'hidden' : 'visible';
      });

      rafId = requestAnimationFrame(onFrame);
    };

    onFrame();

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="relative w-full text-white" style={{ height: containerHeight }}>
      
      {/* 
        STICKY CONTAINER 
        Holds the "Deck" of cards in place while the body scrolls.
      */}
      <div className="sticky top-0 w-full h-screen overflow-hidden">
        
        {/* CARD 0: HERO */}
        <SectionCard 
          ref={(el: any) => cardRefs.current[0] = el}
          className="z-0" // Base layer
        >
          <div className="pointer-events-auto flex flex-col items-center justify-center">
              <h1 className="text-[12vw] md:text-[14vw] leading-[0.8] font-black uppercase text-center tracking-tighter mix-blend-difference">
              Lumina<br />Studio
              </h1>
              <div className="mt-12 flex items-center gap-4">
              <div className="h-[1px] w-12 bg-white/50"></div>
              <div className="text-xs md:text-sm font-light tracking-[0.3em] uppercase text-white/70">
                  Immersive Digital Experiences
              </div>
              <div className="h-[1px] w-12 bg-white/50"></div>
              </div>
          </div>
        </SectionCard>

        {/* CARDS 1-4: DEPARTMENTS */}
        {DEPARTMENTS.map((dept, i) => (
          <SectionCard 
            key={dept.id} 
            ref={(el: any) => cardRefs.current[i + 1] = el}
            className="z-10"
          >
            <DepartmentItem 
              dept={dept} 
              index={i} // Pass array index, DepartmentItem converts to Global Index + 1
            />
          </SectionCard>
        ))}

        {/* CARD 5: START NOW */}
        <SectionCard 
          ref={(el: any) => cardRefs.current[5] = el}
          className="z-20" // Removed extra background classes to match Hero
        >
          <div className="text-center space-y-8 p-6">
            <h2 className="text-6xl md:text-[10vw] font-black uppercase tracking-tighter leading-none mix-blend-difference">
              Start<br/>Now
            </h2>
            <div className="flex flex-col md:flex-row gap-12 justify-center items-center pt-12">
              <a href="#" className="text-lg uppercase tracking-widest border-b border-white/20 hover:border-white transition-all pb-2 mix-blend-difference">
                hello@lumina.studio
              </a>
            </div>
            <p className="absolute bottom-12 text-white/30 text-xs tracking-widest uppercase">
              © 2024 Lumina Visuals
            </p>
          </div>
        </SectionCard>

      </div>

      {/* Custom Styles for stroke text effect */}
      <style>{`
        .stroke-text {
          -webkit-text-stroke: 1px rgba(255, 255, 255, 0.3);
          color: transparent;
        }
      `}</style>
    </div>
  );
};

export default UI;