import { TouchEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Heart,
  Mail,
  Play,
  RotateCw,
  Ruler,
  Scale,
} from 'lucide-react';
import { BRAND_INFO } from '../data/initialCatalog';
import { FashionProduct, GarmentSize } from '../types';
import { getRichHeroAtmosphere } from '../utils/showroomTheme';
import { TeeViewAngle } from '../utils/teeImages';
import { Mannequin3DRotator } from './Mannequin3DRotator';
import { ProductMedia } from './ProductMedia';

interface ShowroomStageProps {
  products: FashionProduct[];
  allProducts: FashionProduct[];
  activeProduct: FashionProduct;
  wishlistIds: string[];
  compareIds: string[];
  compareNotice?: string;
  onSelectProduct: (product: FashionProduct) => void;
  onStepProduct: (direction: -1 | 1) => void;
  onOpenDetail: (product: FashionProduct) => void;
  onAddToShortlist: (product: FashionProduct, colorKey: string, size: GarmentSize) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onOpenCompare: () => void;
  onOpenSizeGuide: () => void;
  onOpenEnquiry: (product: FashionProduct, colorKey: string, size: GarmentSize) => void;
}

const CAROUSEL_VARIANTS = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 220 : -220,
    y: direction >= 0 ? 155 : -125,
    scale: 0.36,
    rotateY: direction >= 0 ? 28 : -28,
    opacity: 0,
  }),
  center: {
    x: 0,
    y: 0,
    scale: 1,
    rotateY: 0,
    opacity: 1,
    transition: {
      type: 'spring' as const,
      stiffness: 165,
      damping: 23,
      mass: 0.9,
    },
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -115 : 145,
    y: direction >= 0 ? -165 : 120,
    scale: 0.62,
    rotateY: direction >= 0 ? -22 : 22,
    opacity: 0,
    transition: {
      duration: 0.36,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export function ShowroomStage({
  products,
  allProducts,
  activeProduct,
  wishlistIds,
  compareIds,
  compareNotice,
  onSelectProduct,
  onStepProduct,
  onOpenDetail,
  onAddToShortlist,
  onToggleWishlist,
  onToggleCompare,
  onOpenCompare,
  onOpenSizeGuide,
  onOpenEnquiry,
}: ShowroomStageProps) {
  const [selectedColorKey, setSelectedColorKey] = useState<string>(
    activeProduct.defaultColorKey
  );
  const [selectedSize, setSelectedSize] = useState<GarmentSize>(
    activeProduct.sizes.includes('L') ? 'L' : activeProduct.sizes[0] ?? 'M'
  );
  const [viewMode, setViewMode] = useState<TeeViewAngle | 'video'>('front');
  const [autoSpin3D, setAutoSpin3D] = useState(false);
  const [stepDirection, setStepDirection] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    setSelectedColorKey(activeProduct.defaultColorKey);
    setSelectedSize((prev) =>
      activeProduct.sizes.includes(prev)
        ? prev
        : activeProduct.sizes.includes('L')
          ? 'L'
          : activeProduct.sizes[0] ?? 'M'
    );
    setViewMode('front');
    setAddedFeedback(false);
  }, [activeProduct.id, activeProduct.defaultColorKey, activeProduct.sizes]);

  const activeColor =
    activeProduct.colors.find((c) => c.key === selectedColorKey) ??
    activeProduct.colors[0];

  const richTheme = getRichHeroAtmosphere(activeColor?.swatchHex);
  const isWishlisted = wishlistIds.includes(activeProduct.id);
  const isCompared = compareIds.includes(activeProduct.id);

  const hasPairView =
    activeProduct.mediaMode === 'branded-tee' ||
    activeProduct.mediaMode === 'plain-tee' ||
    activeProduct.mediaMode === 'studio-pair';
  const hasBackView = hasPairView || Boolean(activeProduct.backImage);
  const hasTurnVideo = Boolean(activeProduct.turnVideoUrl);

  const currentIdx = Math.max(
    0,
    products.findIndex((p) => p.id === activeProduct.id)
  );
  const nextProduct =
    products.length > 1 ? products[(currentIdx + 1) % products.length] : null;

  const previewItems = products.slice(0, Math.min(products.length, 8));

  const triggerStep = (dir: -1 | 1) => {
    setStepDirection(dir);
    onStepProduct(dir);
  };

  const handleColorPick = (colorKey: string) => {
    setSelectedColorKey(colorKey);
    if (
      activeProduct.mediaMode === 'branded-tee' ||
      activeProduct.mediaMode === 'plain-tee'
    ) {
      const prefix =
        activeProduct.mediaMode === 'branded-tee' ? 'branded-' : 'plain-';
      const matchingVariant = allProducts.find(
        (p) => p.id === `${prefix}${colorKey}`
      );
      if (matchingVariant && matchingVariant.id !== activeProduct.id) {
        setStepDirection(1);
        onSelectProduct(matchingVariant);
      }
    }
  };

  const handleAddShortlist = () => {
    onAddToShortlist(activeProduct, selectedColorKey, selectedSize);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const dx = endX - touchStartX.current;
    const dy = endY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      triggerStep(dx < 0 ? 1 : -1);
    }
  };

  const cardPanelClass = richTheme.isDarkBackdrop
    ? 'border-white/16 bg-black/32 text-[#FAF9F6]'
    : 'border-[#121317]/14 bg-white/72 text-[#121317]';

  const pillControlClass = richTheme.isDarkBackdrop
    ? 'border-white/22 bg-white/10 text-[#FAF9F6] hover:bg-white/20'
    : 'border-[#121317]/18 bg-black/6 text-[#121317] hover:bg-black/12';

  const activePillClass = richTheme.isDarkBackdrop
    ? 'border-[#FAF9F6] bg-[#FAF9F6] text-[#121317]'
    : 'border-[#121317] bg-[#121317] text-[#FAF9F6]';

  return (
    <section
      aria-label="JIMI Interactive Digital Fashion Showroom"
      style={{ background: richTheme.heroGradientCss }}
      className={`relative w-full overflow-hidden border-b border-ink/10 transition-all duration-700 ease-out ${richTheme.primaryTextClass}`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between px-4 py-6 sm:px-6 lg:min-h-[calc(100svh-7.25rem)] lg:px-10 lg:py-8">
        {/* MAIN 3-COLUMN INTERACTIVE SHOWROOM COMPOSITION */}
        <div className="grid flex-1 grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-6">
          {/* LEFT COLUMN: Editorial Headline, Description & Primary CTA */}
          <div className="order-2 flex flex-col justify-center space-y-5 lg:order-1 lg:col-span-4">
            <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${richTheme.mutedTextClass}`}>
              <span>{BRAND_INFO.brandName}</span>
              <span aria-hidden="true">·</span>
              <span>{activeProduct.category}</span>
              <span aria-hidden="true">·</span>
              <span className={richTheme.primaryTextClass}>{activeProduct.collection}</span>
            </div>

            <motion.div
              key={activeProduct.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="space-y-3"
            >
              <h1 className="font-display text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.02] font-extrabold tracking-tight text-balance">
                {activeProduct.name}
              </h1>
              <p className={`max-w-md text-sm leading-relaxed ${richTheme.mutedTextClass}`}>
                {activeProduct.description}
              </p>
            </motion.div>

            <div className={`space-y-1.5 border-t pt-4 text-xs ${richTheme.borderClass} ${richTheme.mutedTextClass}`}>
              <div>
                <span className={`font-semibold ${richTheme.primaryTextClass}`}>Fabric: </span>
                <span>{activeProduct.material}</span>
              </div>
              <div>
                <span className={`font-semibold ${richTheme.primaryTextClass}`}>Fit: </span>
                <span>{activeProduct.fitNotes}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenDetail(activeProduct)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-semibold transition-transform hover:scale-[1.02] cursor-pointer ${activePillClass}`}
              >
                <span>Get the Look &amp; Details</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* CENTER COLUMN: Seamless Floating Garment with Framer Motion Flying Carousel & 3D Mannequin Rotation */}
          <div className="order-1 flex flex-col items-center lg:order-2 lg:col-span-5">
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              style={{ perspective: 1400 }}
              className="relative flex h-[340px] w-full max-w-2xl items-center justify-center sm:h-[430px] lg:h-[490px]"
            >
              {viewMode === 'video' && activeProduct.turnVideoUrl ? (
                <video
                  key={activeProduct.id}
                  src={activeProduct.turnVideoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  aria-label={`${activeProduct.name} studio rotation video`}
                  className="h-[88%] w-full rounded-sm object-contain"
                />
              ) : (
                <AnimatePresence mode="popLayout" custom={stepDirection}>
                  <motion.div
                    key={`${activeProduct.id}-${selectedColorKey}`}
                    custom={stepDirection}
                    variants={CAROUSEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    style={{ transformStyle: 'preserve-3d' }}
                    className="h-full w-full"
                  >
                    <Mannequin3DRotator
                      product={activeProduct}
                      activeColorKey={selectedColorKey}
                      viewAngle={viewMode === 'video' ? 'front' : viewMode}
                      autoRotate={autoSpin3D}
                      swayMode={!autoSpin3D}
                      hasBackView={hasBackView}
                      shadowColorRgba={richTheme.shadowColorRgba}
                      hintTextClass={richTheme.mutedTextClass}
                    />
                  </motion.div>
                </AnimatePresence>
              )}

              {/* Circular Previous / Next Flanking Controls matching Reference Choreography */}
              {products.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => triggerStep(-1)}
                    aria-label="Previous garment"
                    className={`absolute bottom-8 left-1 z-20 flex h-11 w-11 items-center justify-center rounded-full border transition-transform hover:scale-105 sm:left-3 cursor-pointer ${pillControlClass}`}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerStep(1)}
                    aria-label="Next garment"
                    className={`absolute right-1 bottom-8 z-20 flex h-11 w-11 items-center justify-center rounded-full border transition-transform hover:scale-105 sm:right-3 cursor-pointer ${pillControlClass}`}
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Clean Angle & 360° Spin Controls */}
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <div
                role="group"
                aria-label="Garment angle view"
                className={`inline-flex flex-wrap items-center gap-1 rounded-xs border p-1 ${richTheme.borderClass} ${richTheme.surfaceClass}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('front');
                    setAutoSpin3D(false);
                  }}
                  aria-pressed={viewMode === 'front' && !autoSpin3D}
                  className={`min-h-[32px] rounded-[2px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    viewMode === 'front' && !autoSpin3D
                      ? activePillClass
                      : `${richTheme.mutedTextClass} hover:opacity-100`
                  }`}
                >
                  Front
                </button>

                {hasBackView && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('back');
                      setAutoSpin3D(false);
                    }}
                    aria-pressed={viewMode === 'back' && !autoSpin3D}
                    className={`min-h-[32px] rounded-[2px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      viewMode === 'back' && !autoSpin3D
                        ? activePillClass
                        : `${richTheme.mutedTextClass} hover:opacity-100`
                    }`}
                  >
                    Back
                  </button>
                )}

                {hasPairView && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('duo');
                      setAutoSpin3D(false);
                    }}
                    aria-pressed={viewMode === 'duo'}
                    className={`min-h-[32px] rounded-[2px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      viewMode === 'duo'
                        ? activePillClass
                        : `${richTheme.mutedTextClass} hover:opacity-100`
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
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    autoSpin3D && viewMode !== 'duo' && viewMode !== 'video'
                      ? activePillClass
                      : `${richTheme.mutedTextClass} hover:opacity-100`
                  }`}
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  <span>{autoSpin3D ? 'Stop Spin' : '360° Spin'}</span>
                </button>

                {hasTurnVideo && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('video');
                      setAutoSpin3D(false);
                    }}
                    aria-pressed={viewMode === 'video'}
                    className={`inline-flex min-h-[32px] items-center gap-1 rounded-[2px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      viewMode === 'video'
                        ? activePillClass
                        : `${richTheme.mutedTextClass} hover:opacity-100`
                    }`}
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Studio Turn</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Colour Experience, Sizes & Shortlist Controls */}
          <div className={`order-3 flex flex-col justify-center space-y-5 rounded-sm border p-5 sm:p-6 lg:col-span-3 ${cardPanelClass}`}>
            {/* Colour Selection */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Colour</span>
                <span className="font-medium opacity-85">
                  {activeColor?.label ?? selectedColorKey}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {activeProduct.colors.map((color) => {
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
                          ? richTheme.isDarkBackdrop
                            ? 'scale-105 border-white ring-2 ring-white/80'
                            : 'scale-105 border-ink ring-2 ring-ink'
                          : richTheme.isDarkBackdrop
                            ? 'border-white/25 hover:scale-105'
                            : 'border-ink/20 hover:scale-105'
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-[2px] border border-black/15"
                        style={{ backgroundColor: color.swatchHex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selection (XS - XXL) */}
            <div className={`border-t pt-4 ${richTheme.borderClass}`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Choose Your Size</span>
                <button
                  type="button"
                  onClick={onOpenSizeGuide}
                  className="inline-flex items-center gap-1 font-medium underline underline-offset-4 opacity-80 hover:opacity-100 cursor-pointer"
                >
                  <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Size Guide</span>
                </button>
              </div>

              <div
                role="group"
                aria-label="Select garment size"
                className="mt-2.5 grid grid-cols-6 gap-1.5"
              >
                {activeProduct.sizes.map((size) => {
                  const active = size === selectedSize;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      aria-pressed={active}
                      className={`min-h-[40px] rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                        active ? activePillClass : pillControlClass
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Shortlist, Wishlist, Enquire & Compare Controls */}
            <div className={`space-y-2.5 border-t pt-4 ${richTheme.borderClass}`}>
              <button
                type="button"
                onClick={handleAddShortlist}
                className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-xs font-semibold tracking-wide transition-colors cursor-pointer ${activePillClass}`}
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

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onToggleWishlist(activeProduct.id)}
                  aria-pressed={isWishlisted}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    isWishlisted ? activePillClass : pillControlClass
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenEnquiry(activeProduct, selectedColorKey, selectedSize)
                  }
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors cursor-pointer ${pillControlClass}`}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Enquire</span>
                </button>
              </div>

              <div
                className={`grid gap-2 ${
                  compareIds.length > 0 ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleCompare(activeProduct.id)}
                  aria-pressed={isCompared}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isCompared ? activePillClass : pillControlClass
                  }`}
                >
                  <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isCompared ? 'In Compare' : '+ Compare'}</span>
                </button>

                {compareIds.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenCompare}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${pillControlClass}`}
                  >
                    <span>Compare ({compareIds.length}/3)</span>
                  </button>
                )}
              </div>

              {compareNotice && (
                <p role="status" className="text-[11px] font-medium opacity-90">
                  {compareNotice}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM BAR: Piece Counter/Switcher, Brand Statement, and Floating "Up Next" Cutout Thumbnail */}
        <div className={`mt-6 flex flex-col gap-4 border-t pt-4 lg:flex-row lg:items-center lg:justify-between ${richTheme.borderClass}`}>
          {/* Quick Piece Dots + Counter */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs font-semibold tabular-nums">
              {String(currentIdx + 1).padStart(2, '0')} /{' '}
              {String(products.length).padStart(2, '0')}
            </span>

            {previewItems.length > 1 && (
              <div
                role="group"
                aria-label="Quick piece preview selector"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
              >
                {previewItems.map((item) => {
                  const isCurrent = item.id === activeProduct.id;
                  const itemColor =
                    item.colors.find((c) => c.key === item.defaultColorKey) ??
                    item.colors[0];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setStepDirection(1);
                        onSelectProduct(item);
                      }}
                      title={item.name}
                      aria-label={`Preview ${item.name}`}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xs border transition-transform cursor-pointer ${
                        isCurrent
                          ? richTheme.isDarkBackdrop
                            ? 'scale-105 border-white ring-1 ring-white'
                            : 'scale-105 border-ink ring-1 ring-ink'
                          : 'border-current/20 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-[2px] border border-black/20"
                        style={{ backgroundColor: itemColor?.swatchHex || '#18191D' }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Center Editorial Statement */}
          <p className="text-center font-display text-sm font-semibold tracking-tight opacity-95">
            Dress Better. Feel Better. — {BRAND_INFO.brandName} by {BRAND_INFO.parentBrand}
          </p>

          {/* Bottom-Right Floating "Up Next" Cutout Garment Preview (matching video) */}
          {nextProduct && (
            <button
              type="button"
              onClick={() => triggerStep(1)}
              aria-label={`Preview next garment: ${nextProduct.name}`}
              className="group inline-flex items-center gap-3 self-end rounded-sm px-2 py-1 text-right transition-transform hover:scale-105 lg:self-auto cursor-pointer"
            >
              <div className="hidden sm:block">
                <div className={`text-[10px] font-medium uppercase tracking-wider ${richTheme.mutedTextClass}`}>
                  Up Next
                </div>
                <div className="max-w-[160px] truncate text-xs font-semibold">
                  {nextProduct.name}
                </div>
              </div>
              <div className="relative h-14 w-14 shrink-0">
                <ProductMedia
                  product={nextProduct}
                  viewAngle="front"
                  transparentCutout
                  hoverZoom={false}
                  objectFit="contain"
                />
              </div>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
