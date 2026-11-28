import { MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Heart,
  Mail,
  Play,
  RotateCw,
  Ruler,
  Scale,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FashionProduct, GarmentSize } from '../types';
import { getRichHeroAtmosphere } from '../utils/showroomTheme';
import { Mannequin3DRotator } from './Mannequin3DRotator';
import { ProductMedia } from './ProductMedia';
import { TeeViewAngle } from '../utils/teeImages';
import { submitRestockWaitlistToFirestore } from '../services/firestoreService';
import { ProductReviewsSection } from './ProductReviewsSection';

interface ProductDetailViewProps {
  product: FashionProduct;
  allProducts: FashionProduct[];
  wishlistIds: string[];
  compareIds: string[];
  compareNotice?: string;
  onBack: () => void;
  onSelectProduct: (product: FashionProduct) => void;
  onAddToShortlist: (product: FashionProduct, colorKey: string, size: GarmentSize) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onOpenCompare: () => void;
  onOpenSizeGuide: () => void;
  onOpenEnquiry: (product: FashionProduct, colorKey: string, size: GarmentSize) => void;
}

export function ProductDetailView({
  product,
  allProducts,
  wishlistIds,
  compareIds,
  compareNotice,
  onBack,
  onSelectProduct,
  onAddToShortlist,
  onToggleWishlist,
  onToggleCompare,
  onOpenCompare,
  onOpenSizeGuide,
  onOpenEnquiry,
}: ProductDetailViewProps) {
  const [selectedColorKey, setSelectedColorKey] = useState<string>(product.defaultColorKey);
  const [selectedSize, setSelectedSize] = useState<GarmentSize>(
    product.sizes.includes('L') ? 'L' : product.sizes[0] ?? 'M'
  );
  const [viewMode, setViewMode] = useState<TeeViewAngle | 'video'>('front');
  const [autoSpin3D, setAutoSpin3D] = useState(false);
  const [visibleSide, setVisibleSide] = useState<'front' | 'back'>('front');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [restockEmail, setRestockEmail] = useState('');
  const [restockSubmitting, setRestockSubmitting] = useState(false);
  const [restockSubscribed, setRestockSubscribed] = useState(false);
  const [restockError, setRestockError] = useState('');

  // High-fidelity fabric & stitching zoom state
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeZoomSrc, setActiveZoomSrc] = useState<string | null>(null);
  const [isStageDragging, setIsStageDragging] = useState(false);
  const [fullStageZoom, setFullStageZoom] = useState(false);
  const [hoverZoomEnabled, setHoverZoomEnabled] = useState(true);
  const [panOrigin, setPanOrigin] = useState<{ u: number; v: number }>({ u: 0.5, v: 0.5 });
  const [loupeState, setLoupeState] = useState<{
    active: boolean;
    cx: number;
    cy: number;
    u: number;
    v: number;
    paintW: number;
    paintH: number;
  } | null>(null);

  useEffect(() => {
    setSelectedColorKey(product.defaultColorKey);
    setSelectedSize(product.sizes.includes('L') ? 'L' : product.sizes[0] ?? 'M');
    setViewMode('front');
    setVisibleSide('front');
    setAddedFeedback(false);
    setRestockEmail('');
    setRestockSubmitting(false);
    setRestockSubscribed(false);
    setRestockError('');
    setFullStageZoom(false);
    setLoupeState(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id, product.defaultColorKey, product.sizes]);

  const hasBackView =
    product.mediaMode === 'branded-tee' ||
    product.mediaMode === 'plain-tee' ||
    product.mediaMode === 'studio-pair' ||
    Boolean(product.backImage);

  const hasTurnVideo = Boolean(product.turnVideoUrl);
  const activeColor =
    product.colors.find((c) => c.key === selectedColorKey) ?? product.colors[0];
  const richTheme = getRichHeroAtmosphere(activeColor?.swatchHex);
  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const currentIdx = allProducts.findIndex((p) => p.id === product.id);
  const prevPiece =
    allProducts.length > 1 && currentIdx >= 0
      ? allProducts[(currentIdx - 1 + allProducts.length) % allProducts.length]
      : null;
  const nextPiece =
    allProducts.length > 1 && currentIdx >= 0
      ? allProducts[(currentIdx + 1) % allProducts.length]
      : null;

  const relatedProducts = allProducts
    .filter((item) => item.id !== product.id)
    .sort((a, b) => {
      const aScore =
        (a.collection === product.collection ? 2 : 0) +
        (a.category !== product.category ? 2 : 0) +
        (a.featured ? 1 : 0);
      const bScore =
        (b.collection === product.collection ? 2 : 0) +
        (b.category !== product.category ? 2 : 0) +
        (b.featured ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 4);

  const handleColorPick = (colorKey: string) => {
    setSelectedColorKey(colorKey);
    if (product.mediaMode === 'branded-tee' || product.mediaMode === 'plain-tee') {
      const prefix = product.mediaMode === 'branded-tee' ? 'branded-' : 'plain-';
      const variant = allProducts.find((p) => p.id === `${prefix}${colorKey}`);
      if (variant && variant.id !== product.id) {
        onSelectProduct(variant);
      }
    }
  };

  const handleSelectAngle = (nextAngle: TeeViewAngle | 'video') => {
    setViewMode(nextAngle);
    setLoupeState(null);
    if (nextAngle === 'front' || nextAngle === 'back') {
      setAutoSpin3D(false);
      setVisibleSide(nextAngle);
    } else if (nextAngle === 'duo' || nextAngle === 'video') {
      setAutoSpin3D(false);
      if (nextAngle === 'video') setFullStageZoom(false);
    }
  };

  const handleStageMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (viewMode === 'video' || !activeZoomSrc) return;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    const cx = e.clientX - stageRect.left;
    const cy = e.clientY - stageRect.top;

    if (fullStageZoom) {
      const u = Math.max(0, Math.min(1, cx / Math.max(1, stageRect.width)));
      const v = Math.max(0, Math.min(1, cy / Math.max(1, stageRect.height)));
      setPanOrigin({ u, v });
      return;
    }

    if (!hoverZoomEnabled || isStageDragging || autoSpin3D) {
      if (loupeState?.active) setLoupeState(null);
      return;
    }

    const targetImg = stageEl.querySelector<HTMLImageElement>('img[data-zoom-target="true"]');
    if (!targetImg) return;

    const imgRect = targetImg.getBoundingClientRect();
    const natW = targetImg.naturalWidth || imgRect.width;
    const natH = targetImg.naturalHeight || imgRect.height;
    const boxRatio = imgRect.width / Math.max(1, imgRect.height);
    const imgRatio = natW / Math.max(1, natH);

    let paintW = imgRect.width;
    let paintH = imgRect.height;
    let paintLeft = imgRect.left;
    let paintTop = imgRect.top;
    if (imgRatio > boxRatio) {
      paintH = imgRect.width / imgRatio;
      paintTop = imgRect.top + (imgRect.height - paintH) / 2;
    } else {
      paintW = imgRect.height * imgRatio;
      paintLeft = imgRect.left + (imgRect.width - paintW) / 2;
    }

    const u = (e.clientX - paintLeft) / Math.max(1, paintW);
    const v = (e.clientY - paintTop) / Math.max(1, paintH);

    if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) {
      if (loupeState) setLoupeState(null);
      return;
    }

    setLoupeState({
      active: true,
      cx,
      cy,
      u: Math.max(0, Math.min(1, u)),
      v: Math.max(0, Math.min(1, v)),
      paintW,
      paintH,
    });
  };

  const handleStageMouseLeave = () => {
    setLoupeState(null);
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = restockEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setRestockError('Please enter a valid email address.');
      return;
    }
    setRestockError('');
    setRestockSubmitting(true);
    try {
      await submitRestockWaitlistToFirestore(product.id, trimmed);
      setRestockSubscribed(true);
      setRestockEmail('');
    } catch {
      setRestockError('Could not save your notification request. Please try again.');
    } finally {
      setRestockSubmitting(false);
    }
  };

  const handleAddShortlist = () => {
    onAddToShortlist(product, selectedColorKey, selectedSize);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Breadcrumb, Back & Previous/Next Garment Navigation */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold tracking-wide text-ink transition-colors hover:text-muted cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Showroom</span>
        </button>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <div className="hidden sm:flex items-center gap-2">
            <span>JIMI</span>
            <span aria-hidden="true">/</span>
            <span>{product.category}</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-ink">{product.collection}</span>
          </div>

          {prevPiece && nextPiece && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectProduct(prevPiece)}
                aria-label="Previous piece"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xs border border-ink/15 bg-surface px-2.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectProduct(nextPiece)}
                aria-label="Next piece"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xs border border-ink/15 bg-surface px-2.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main 2-Column Interactive Framer Motion 3D Mannequin PDP */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Interactive 3D Mannequin Stage + High-Fidelity Hover Texture Zoom */}
        <div className="lg:col-span-7">
          <div
            ref={stageRef}
            onMouseMove={handleStageMouseMove}
            onMouseLeave={handleStageMouseLeave}
            style={{ background: richTheme.stageGradientCss }}
            className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-ink/12 transition-all duration-700 ease-out"
          >
            {/* Subtle Side Indicator Badge on Stage */}
            <div
              className={`pointer-events-none absolute top-3.5 left-4 z-20 text-[11px] font-semibold tracking-wide uppercase ${richTheme.mutedTextClass}`}
            >
              {viewMode === 'video'
                ? 'Studio Turn'
                : fullStageZoom
                  ? `2.5× Fabric & Stitch · ${visibleSide === 'back' ? 'Back' : 'Front'}`
                  : viewMode === 'duo'
                    ? 'Front & Back Spread'
                    : autoSpin3D
                      ? `360° Mannequin · ${visibleSide === 'back' ? 'Back' : 'Front'}`
                      : `3D Mannequin · ${visibleSide === 'back' ? 'Back' : 'Front'}`}
            </div>

            {/* Subtle Hover Zoom Indicator Badge */}
            {viewMode !== 'video' && !autoSpin3D && activeZoomSrc && (
              <div
                className={`pointer-events-none absolute top-3.5 right-4 z-20 hidden sm:inline-flex items-center gap-1 text-[11px] font-medium ${richTheme.mutedTextClass}`}
              >
                <ZoomIn className="h-3 w-3" aria-hidden="true" />
                <span>
                  {fullStageZoom
                    ? 'Move cursor to inspect stitches'
                    : hoverZoomEnabled
                      ? 'Hover fabric to magnify'
                      : 'Zoom paused'}
                </span>
              </div>
            )}

            {viewMode === 'video' && product.turnVideoUrl ? (
              <video
                key={product.id}
                src={product.turnVideoUrl}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                aria-label={`${product.name} studio rotation video`}
                className="relative z-10 h-full w-full object-contain"
              />
            ) : fullStageZoom && activeZoomSrc ? (
              <div
                onClick={() => setFullStageZoom(false)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
                    setFullStageZoom(false);
                  }
                }}
                aria-label="Exit full-stage fabric zoom"
                className="relative z-10 h-full w-full cursor-zoom-out overflow-hidden p-4 sm:p-6"
              >
                <img
                  src={activeZoomSrc}
                  alt={`${product.name} high-resolution fabric and stitching macro view`}
                  style={{
                    transform: 'scale(2.55)',
                    transformOrigin: `${panOrigin.u * 100}% ${panOrigin.v * 100}%`,
                  }}
                  className="h-full w-full object-contain transition-transform duration-75 ease-out will-change-transform"
                />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${product.id}-${selectedColorKey}`}
                  initial={{ opacity: 0, scale: 0.92, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -14 }}
                  transition={{ type: 'spring', stiffness: 185, damping: 24 }}
                  className="relative z-10 h-full w-full p-4 sm:p-6"
                >
                  <Mannequin3DRotator
                    product={product}
                    activeColorKey={selectedColorKey}
                    viewAngle={viewMode === 'video' ? 'front' : viewMode}
                    autoRotate={autoSpin3D}
                    swayMode={!autoSpin3D && !loupeState?.active}
                    hasBackView={hasBackView}
                    shadowColorRgba={richTheme.shadowColorRgba}
                    hintTextClass={richTheme.mutedTextClass}
                    onAngleSideChange={setVisibleSide}
                    onActiveZoomSrcChange={setActiveZoomSrc}
                    onDragStateChange={setIsStageDragging}
                  />
                </motion.div>
              </AnimatePresence>
            )}

            {/* High-Fidelity Precision Optical Texture & Stitch Loupe */}
            {loupeState?.active && activeZoomSrc && !fullStageZoom && !isStageDragging && (
              <div
                aria-hidden="true"
                style={{
                  width: 196,
                  height: 196,
                  left: loupeState.cx - 98,
                  top: loupeState.cy - 98,
                  background: richTheme.stageGradientCss,
                }}
                className={`pointer-events-none absolute z-30 overflow-hidden rounded-sm border shadow-2xl ${richTheme.borderClass}`}
              >
                <img
                  src={activeZoomSrc}
                  alt=""
                  style={{
                    width: loupeState.paintW * 2.8,
                    height: loupeState.paintH * 2.8,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transform: `translate(${98 - loupeState.u * loupeState.paintW * 2.8}px, ${
                      98 - loupeState.v * loupeState.paintH * 2.8
                    }px)`,
                  }}
                  className="pointer-events-none select-none"
                />
                {/* Fine Hairline Crosshair Reticle */}
                <span
                  className={`pointer-events-none absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 ${
                    richTheme.isDarkBackdrop ? 'bg-[#FAF9F6]/20' : 'bg-[#121317]/15'
                  }`}
                />
                <span
                  className={`pointer-events-none absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 ${
                    richTheme.isDarkBackdrop ? 'bg-[#FAF9F6]/20' : 'bg-[#121317]/15'
                  }`}
                />
                <span
                  className={`pointer-events-none absolute bottom-1.5 left-2 text-[10px] font-semibold tracking-wide ${richTheme.mutedTextClass}`}
                >
                  2.8× Texture &amp; Stitch
                </span>
              </div>
            )}
          </div>

          {/* Angle & Framer Motion 3D Rotation Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Product view angle"
              className="flex flex-wrap items-center gap-2"
            >
              <button
                type="button"
                onClick={() => handleSelectAngle('front')}
                aria-pressed={viewMode === 'front' && !autoSpin3D}
                className={`min-h-[38px] rounded-xs border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'front' && !autoSpin3D
                    ? 'border-ink bg-ink text-canvas'
                    : 'border-ink/15 bg-surface text-ink hover:border-ink/50'
                }`}
              >
                Front View
              </button>

              {hasBackView && (
                <button
                  type="button"
                  onClick={() => handleSelectAngle('back')}
                  aria-pressed={viewMode === 'back' && !autoSpin3D}
                  className={`min-h-[38px] rounded-xs border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'back' && !autoSpin3D
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-ink/15 bg-surface text-ink hover:border-ink/50'
                  }`}
                >
                  Back View
                </button>
              )}

              {(product.mediaMode === 'branded-tee' ||
                product.mediaMode === 'plain-tee' ||
                product.mediaMode === 'studio-pair') && (
                <button
                  type="button"
                  onClick={() => handleSelectAngle('duo')}
                  aria-pressed={viewMode === 'duo'}
                  className={`min-h-[38px] rounded-xs border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'duo'
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-ink/15 bg-surface text-ink hover:border-ink/50'
                  }`}
                >
                  Front &amp; Back
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'duo' || viewMode === 'video') {
                    setViewMode('front');
                    setAutoSpin3D(true);
                  } else {
                    setAutoSpin3D((v) => !v);
                  }
                }}
                aria-pressed={autoSpin3D && viewMode !== 'duo' && viewMode !== 'video'}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  autoSpin3D && viewMode !== 'duo' && viewMode !== 'video'
                    ? 'border-ink bg-ink text-canvas'
                    : 'border-ink/15 bg-surface text-ink hover:border-ink/50'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{autoSpin3D ? 'Stop 360° Spin' : '360° Spin'}</span>
              </button>

              {hasTurnVideo && (
                <button
                  type="button"
                  onClick={() => handleSelectAngle('video')}
                  aria-pressed={viewMode === 'video'}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'video'
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-ink/15 bg-surface text-ink hover:border-ink/50'
                  }`}
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>Studio Turn</span>
                </button>
              )}

              {viewMode !== 'video' && activeZoomSrc && (
                <button
                  type="button"
                  onClick={() => {
                    if (fullStageZoom) {
                      setFullStageZoom(false);
                    } else {
                      setAutoSpin3D(false);
                      setLoupeState(null);
                      setHoverZoomEnabled(true);
                      setFullStageZoom(true);
                    }
                  }}
                  aria-pressed={fullStageZoom}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    fullStageZoom
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-ink/15 bg-surface text-ink hover:border-ink/50'
                  }`}
                >
                  {fullStageZoom ? (
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{fullStageZoom ? 'Exit Fabric Zoom' : 'Inspect Stitch (2.5×)'}</span>
                </button>
              )}
            </div>

            <span className="text-xs font-medium text-muted">
              Jimoh Inspires Showcase
            </span>
          </div>
        </div>

        {/* Right Sticky Product Information & Shortlist Module */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-muted">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.collection}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl text-balance">
              {product.name}
            </h1>

            <p className="mt-2 text-xs font-medium tracking-wide text-muted">
              Collection Showcase · Pricing &amp; release details shared on enquiry
            </p>
          </div>

          {/* Colour Selection */}
          <div className="border-t border-ink/10 pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Colour</span>
              <span className="font-medium text-muted">
                {activeColor?.label ?? selectedColorKey}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {product.colors.map((color) => {
                const active = color.key === selectedColorKey;
                return (
                  <button
                    key={color.key}
                    type="button"
                    onClick={() => handleColorPick(color.key)}
                    aria-label={`Select colour ${color.label}`}
                    aria-pressed={active}
                    title={color.label}
                    className={`flex h-9 w-9 items-center justify-center rounded-xs border transition-transform duration-150 cursor-pointer ${
                      active
                        ? 'scale-105 border-ink ring-1 ring-ink'
                        : 'border-ink/20 hover:scale-105'
                    }`}
                  >
                    <span
                      className="h-6 w-6 rounded-[2px] border border-ink/20"
                      style={{ backgroundColor: color.swatchHex }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selection (XS – XXL) */}
          <div className="border-t border-ink/10 pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Size</span>
              <button
                type="button"
                onClick={onOpenSizeGuide}
                className="inline-flex items-center gap-1 font-medium text-muted underline underline-offset-4 hover:text-ink cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Size Guide</span>
              </button>
            </div>

            <div
              role="group"
              aria-label="Select garment size"
              className="mt-3 grid grid-cols-6 gap-1.5"
            >
              {product.sizes.map((size) => {
                const active = size === selectedSize;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={active}
                    className={`min-h-[42px] rounded-xs border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-ink/15 bg-canvas text-ink hover:border-ink/60'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions: Shortlist Bag, Wishlist, Direct Enquiry, Compare / Sold Out Restock Notice */}
          <div className="space-y-2.5 border-t border-ink/10 pt-5">
            {product.soldOut ? (
              <div className="space-y-4 rounded-sm border border-ink/15 bg-surface p-5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-xs bg-ink px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-canvas uppercase">
                    Sold Out
                  </span>
                  <span className="text-xs font-medium text-muted">Currently archived / resting</span>
                </div>

                {restockSubscribed ? (
                  <div role="status" className="flex items-start gap-3 rounded-xs border border-ink/15 bg-canvas p-4 text-xs font-medium text-ink">
                    <Check className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                    <span>You are on the restock notification list for {product.name}. We will notify you via email the moment this piece returns.</span>
                  </div>
                ) : (
                  <form onSubmit={handleRestockSubmit} className="space-y-3">
                    <div>
                      <label htmlFor="restock-email" className="block text-xs font-semibold text-ink">
                        Notify Me When Available
                      </label>
                      <p className="mt-0.5 text-xs text-muted">
                        Enter your email address to receive priority restock alerts for this piece.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        id="restock-email"
                        type="email"
                        required
                        value={restockEmail}
                        onChange={(e) => setRestockEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="min-h-[42px] flex-1 rounded-xs border border-ink/20 bg-canvas px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={restockSubmitting}
                        className="inline-flex min-h-[42px] items-center justify-center rounded-xs bg-ink px-4 text-xs font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
                      >
                        {restockSubmitting ? 'Submitting...' : 'Notify Me'}
                      </button>
                    </div>
                    {restockError && (
                      <p role="alert" className="text-xs font-medium text-accent-hover">{restockError}</p>
                    )}
                  </form>
                )}
              </div>
            ) : (
              <>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddShortlist}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-sm bg-ink px-5 py-3 text-sm font-semibold text-canvas transition-colors hover:bg-ink/85 cursor-pointer"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Added to Shortlist</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                        <span>Add to Style Shortlist</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={isWishlisted}
                    className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-sm border transition-colors cursor-pointer ${
                      isWishlisted
                        ? 'border-ink bg-surface text-ink'
                        : 'border-ink/20 bg-canvas text-ink hover:border-ink'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-ink' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenEnquiry(product, selectedColorKey, selectedSize)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm border border-ink/20 bg-surface px-5 py-3 text-xs font-semibold tracking-wide text-ink transition-colors hover:border-ink hover:bg-canvas cursor-pointer"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Direct Contact</span>
                </button>

                <div
                  className={`grid gap-2.5 ${
                    compareIds.length > 0 ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleCompare(product.id)}
                    aria-pressed={isCompared}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-sm border px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isCompared
                        ? 'border-ink bg-surface text-ink'
                        : 'border-ink/20 bg-canvas text-ink hover:border-ink'
                    }`}
                  >
                    <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{isCompared ? 'In Compare' : '+ Add to Compare'}</span>
                  </button>

                  {compareIds.length > 0 && (
                    <button
                      type="button"
                      onClick={onOpenCompare}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-sm border border-ink bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:bg-surface whitespace-nowrap cursor-pointer"
                    >
                      <span>Open Compare ({compareIds.length}/3)</span>
                    </button>
                  )}
                </div>

                {compareNotice && (
                  <p role="status" className="text-xs font-medium text-accent-hover">
                    {compareNotice}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Description, Material & Care Details */}
          <div className="space-y-4 border-t border-ink/10 pt-5 text-sm">
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-ink">
                Design Notes
              </h2>
              <p className="mt-1.5 leading-relaxed text-muted">{product.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-ink/10 pt-4 text-xs">
              <div>
                <span className="font-semibold text-ink">Material: </span>
                <span className="text-muted">{product.material}</span>
              </div>
              <div>
                <span className="font-semibold text-ink">Fit &amp; Cut: </span>
                <span className="text-muted">{product.fitNotes}</span>
              </div>
              <div>
                <span className="font-semibold text-ink">Care: </span>
                <span className="text-muted">{product.careInstructions}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews & Community Fit Feedback */}
      <ProductReviewsSection productId={product.id} productName={product.name} />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-20 border-t border-ink/10 pt-14">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              Complete the Silhouette
            </h2>
            <button
              type="button"
              onClick={onBack}
              className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink cursor-pointer"
            >
              View All Pieces
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <article key={rel.id} className="group">
                <button
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="block w-full text-left cursor-pointer"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-ink/10 bg-surface">
                    <ProductMedia
                      product={rel}
                      viewAngle={rel.mediaMode === 'standard' ? 'front' : 'duo'}
                      objectPosition="object-top"
                    />
                  </div>
                  <div className="mt-3 text-[11px] font-medium text-muted">
                    {rel.category}
                  </div>
                  <h3 className="mt-0.5 text-sm font-semibold text-ink group-hover:underline group-hover:underline-offset-4">
                    {rel.name}
                  </h3>
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
