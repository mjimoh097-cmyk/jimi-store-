import { PointerEvent, useEffect, useRef, useState } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { RotateCw } from 'lucide-react';
import { FashionProduct } from '../types';
import { ProductMedia } from './ProductMedia';
import { TeeViewAngle } from '../utils/teeImages';

interface Mannequin3DRotatorProps {
  product: FashionProduct;
  activeColorKey: string;
  viewAngle: TeeViewAngle;
  autoRotate?: boolean;
  swayMode?: boolean;
  hasBackView?: boolean;
  shadowColorRgba?: string;
  showInteractionHint?: boolean;
  hintTextClass?: string;
  onAngleSideChange?: (side: 'front' | 'back') => void;
  onActiveZoomSrcChange?: (src: string | null) => void;
  onDragStateChange?: (dragging: boolean) => void;
  className?: string;
}

export function Mannequin3DRotator({
  product,
  activeColorKey,
  viewAngle,
  autoRotate = false,
  swayMode = false,
  hasBackView = true,
  shadowColorRgba = 'rgba(0, 0, 0, 0.48)',
  showInteractionHint = true,
  hintTextClass = 'text-muted',
  onAngleSideChange,
  onActiveZoomSrcChange,
  onDragStateChange,
  className = '',
}: Mannequin3DRotatorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [visibleSide, setVisibleSide] = useState<'front' | 'back'>(
    viewAngle === 'back' ? 'back' : 'front'
  );
  const [resolvedFrontSrc, setResolvedFrontSrc] = useState<string | null>(null);
  const [resolvedBackSrc, setResolvedBackSrc] = useState<string | null>(null);
  const [resolvedDuoSrc, setResolvedDuoSrc] = useState<string | null>(null);

  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const dragBaseRotY = useRef(0);
  const currentTargetY = useRef(viewAngle === 'back' ? 180 : 0);
  const lastReportedSide = useRef<'front' | 'back'>(viewAngle === 'back' ? 'back' : 'front');
  const swayClock = useRef(0);

  // Core Framer Motion 3D rotation values with weighted mannequin spring physics
  const rawRotateY = useMotionValue(viewAngle === 'back' ? 180 : 0);
  const rawRotateX = useMotionValue(0);
  const floatY = useMotionValue(0);

  const springRotateY = useSpring(rawRotateY, {
    stiffness: 150,
    damping: 22,
    mass: 0.9,
  });
  const springRotateX = useSpring(rawRotateX, {
    stiffness: 175,
    damping: 24,
    mass: 0.75,
  });

  // Dynamic ground floor shadow synchronized to 3D turn & float
  const shadowX = useTransform(springRotateY, (deg) => {
    const rad = (deg * Math.PI) / 180;
    return Math.sin(rad) * -14;
  });
  const shadowScaleX = useTransform(springRotateY, (deg) => {
    const rad = (deg * Math.PI) / 180;
    return 0.72 + Math.abs(Math.cos(rad)) * 0.28;
  });
  const shadowOpacity = useTransform(floatY, [-6, 6], [0.58, 0.42]);

  // Subtle studio lighting sheen across cotton surface during rotation
  const sheenOpacity = useTransform(springRotateY, (deg) => {
    const rad = (deg * Math.PI) / 180;
    return Math.abs(Math.sin(rad)) * 0.14;
  });

  // Sync explicit Front / Back view button switches with smooth 180° 3D turn
  useEffect(() => {
    if (viewAngle === 'duo') return;
    const desiredMod = viewAngle === 'back' ? 180 : 0;
    const current = currentTargetY.current;
    const baseTurn = Math.round((current - desiredMod) / 360) * 360;
    const nextAngle = baseTurn + desiredMod;
    currentTargetY.current = nextAngle;
    rawRotateY.set(nextAngle);
    rawRotateX.set(0);
    setVisibleSide(viewAngle === 'back' ? 'back' : 'front');
  }, [viewAngle, product.id, rawRotateY, rawRotateX]);

  // Report visible mannequin side when spring crosses 90° / 270°
  useEffect(() => {
    const unsub = springRotateY.on('change', (deg) => {
      const norm = ((deg % 360) + 360) % 360;
      const side: 'front' | 'back' = norm > 90 && norm < 270 ? 'back' : 'front';
      if (side !== lastReportedSide.current) {
        lastReportedSide.current = side;
        setVisibleSide(side);
        onAngleSideChange?.(side);
      }
    });
    return () => unsub();
  }, [springRotateY, onAngleSideChange]);

  useEffect(() => {
    if (!onActiveZoomSrcChange) return;
    if (viewAngle === 'duo') {
      onActiveZoomSrcChange(resolvedDuoSrc);
    } else {
      onActiveZoomSrcChange(visibleSide === 'back' ? resolvedBackSrc : resolvedFrontSrc);
    }
  }, [
    viewAngle,
    visibleSide,
    resolvedFrontSrc,
    resolvedBackSrc,
    resolvedDuoSrc,
    onActiveZoomSrcChange,
  ]);

  useEffect(() => {
    onDragStateChange?.(isDragging);
  }, [isDragging, onDragStateChange]);

  // Smooth mannequin turntable / sway & subtle showroom breathing float
  useAnimationFrame((_, deltaMs) => {
    const dt = Math.min(deltaMs / 1000, 0.05);
    swayClock.current += dt;

    // Gentle mannequin suspension breathing
    floatY.set(Math.sin(swayClock.current * 1.45) * 5);

    if (isDragging || viewAngle === 'duo') return;

    if (autoRotate) {
      const next = currentTargetY.current + dt * 48;
      currentTargetY.current = next;
      rawRotateY.set(next);
    } else if (swayMode && !isHovered) {
      const base = viewAngle === 'back' ? 180 : 0;
      const swayOffset = Math.sin(swayClock.current * 0.85) * 14;
      rawRotateY.set(base + swayOffset);
    }
  });

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (viewAngle === 'duo') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartX.current = e.clientX;
    dragStartY.current = e.clientY;
    dragBaseRotY.current = currentTargetY.current;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (viewAngle === 'duo') return;

    if (isDragging) {
      const dx = e.clientX - dragStartX.current;
      const dy = e.clientY - dragStartY.current;
      const nextY = dragBaseRotY.current + dx * 0.55;
      currentTargetY.current = nextY;
      rawRotateY.set(nextY);
      rawRotateX.set(Math.max(-14, Math.min(14, -dy * 0.14)));
      return;
    }

    if (!autoRotate && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      const base = currentTargetY.current;
      rawRotateY.set(base + nx * 16);
      rawRotateX.set(-ny * 8);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      setIsDragging(false);
    }
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    if (!isDragging && !autoRotate) {
      rawRotateY.set(currentTargetY.current);
      rawRotateX.set(0);
    }
  };

  // Duo mode displays clean static Front & Back spread without 3D backface flip
  if (viewAngle === 'duo') {
    return (
      <div className={`relative flex h-full w-full flex-col items-center justify-center ${className}`}>
        <motion.div
          style={{ y: floatY }}
          className="relative flex h-[86%] w-full items-center justify-center"
        >
          <ProductMedia
            product={product}
            viewAngle="duo"
            activeColorKey={activeColorKey}
            hoverZoom={false}
            objectFit="contain"
            objectPosition="object-center"
            zoomTarget
            onResolvedSrc={setResolvedDuoSrc}
          />
        </motion.div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => setIsHovered(true)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 1400, touchAction: 'pan-y' }}
      className={`relative flex h-full w-full flex-col items-center justify-center select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      {/* 3D Mannequin Garment Rig */}
      <motion.div
        style={{
          y: floatY,
          rotateY: springRotateY,
          rotateX: springRotateX,
          transformStyle: 'preserve-3d',
        }}
        className="relative h-[82%] w-[90%] max-w-[440px]"
      >
        {/* Front Face */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'translateZ(2px)',
          }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <ProductMedia
            product={product}
            viewAngle="front"
            activeColorKey={activeColorKey}
            transparentCutout
            hoverZoom={false}
            objectFit="contain"
            objectPosition="object-center"
            zoomTarget={visibleSide === 'front'}
            onResolvedSrc={setResolvedFrontSrc}
          />
        </div>

        {/* Back Face (Real Back Garment Photograph facing +180deg) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(2px)',
          }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <ProductMedia
            product={product}
            viewAngle={hasBackView ? 'back' : 'front'}
            activeColorKey={activeColorKey}
            transparentCutout
            hoverZoom={false}
            objectFit="contain"
            objectPosition="object-center"
            zoomTarget={visibleSide === 'back'}
            onResolvedSrc={setResolvedBackSrc}
          />
        </div>

        {/* Dynamic Studio Light Sheen During Turn */}
        <motion.div
          aria-hidden="true"
          style={{
            opacity: sheenOpacity,
            background:
              'linear-gradient(105deg, transparent 22%, rgba(255,255,255,0.45) 50%, transparent 78%)',
            pointerEvents: 'none',
          }}
          className="absolute inset-0 rounded-full mix-blend-soft-light"
        />
      </motion.div>

      {/* Soft Realistic Elliptical Floor Contact Shadow */}
      <motion.div
        aria-hidden="true"
        style={{
          x: shadowX,
          scaleX: shadowScaleX,
          opacity: shadowOpacity,
          background: `radial-gradient(ellipse at center, ${shadowColorRgba} 0%, transparent 72%)`,
        }}
        className="pointer-events-none mt-1 h-7 w-[58%] max-w-[270px] rounded-full blur-[12px]"
      />

      {showInteractionHint && (
        <div
          className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium ${hintTextClass}`}
        >
          <RotateCw className="h-3 w-3" aria-hidden="true" />
          <span>Drag to rotate on mannequin</span>
        </div>
      )}
    </div>
  );
}
