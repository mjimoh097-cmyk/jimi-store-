import { useEffect, useState } from 'react';
import { Shirt } from 'lucide-react';
import { FashionProduct } from '../types';
import { STUDIO_MEDIA } from '../data/initialCatalog';
import {
  getBrandedStudioViews,
  getPairStudioViews,
  getPlainStudioViews,
  getSingleStudioViews,
  StudioTeeViews,
  TeeViewAngle,
} from '../utils/teeImages';

interface ProductMediaProps {
  product: FashionProduct;
  viewAngle?: TeeViewAngle;
  activeColorKey?: string;
  transparentCutout?: boolean;
  className?: string;
  hoverZoom?: boolean;
  objectPosition?: string;
  objectFit?: 'cover' | 'contain';
  zoomTarget?: boolean;
  onResolvedSrc?: (src: string | null) => void;
}

export function ProductMedia({
  product,
  viewAngle = 'duo',
  activeColorKey,
  transparentCutout = false,
  className = '',
  hoverZoom = true,
  objectPosition = 'object-center',
  objectFit = 'cover',
  zoomTarget = false,
  onResolvedSrc,
}: ProductMediaProps) {
  const [views, setViews] = useState<StudioTeeViews | null>(null);
  const [imgError, setImgError] = useState(false);

  const chosenColorKey = activeColorKey || product.defaultColorKey;
  const chosenColor =
    product.colors.find((c) => c.key === chosenColorKey) ?? product.colors[0];
  const isDefaultColor = chosenColorKey === product.defaultColorKey;
  const hasHangerTop =
    product.category === 'Trousers & Jeans' || product.category === 'Shorts';
  const isIsolatedSingleGarment = product.id === 'jacket-workwear-espresso';

  useEffect(() => {
    setImgError(false);
    let active = true;

    if (product.mediaMode === 'branded-tee') {
      getBrandedStudioViews(
        product.frontImage || STUDIO_MEDIA.brandedReferenceImage,
        product.fabricHex || chosenColor?.swatchHex || '#C61C29',
        Boolean(product.keepOriginalColor)
      )
        .then((res) => {
          if (active) setViews(res);
        })
        .catch(() => {
          if (active) setImgError(true);
        });
    } else if (product.mediaMode === 'plain-tee') {
      getPlainStudioViews(
        product.frontImage || STUDIO_MEDIA.plainSheetImage,
        product.plainCol ?? 0,
        product.plainRow ?? 0,
        product.plainHighResSrc,
        product.plainDyeHex
      )
        .then((res) => {
          if (active) setViews(res);
        })
        .catch(() => {
          if (active) setImgError(true);
        });
    } else if (product.mediaMode === 'studio-pair') {
      getPairStudioViews(
        product.frontImage,
        chosenColor?.swatchHex,
        isDefaultColor,
        hasHangerTop
      )
        .then((res) => {
          if (active) setViews(res);
        })
        .catch(() => {
          if (active) setImgError(true);
        });
    } else if (isIsolatedSingleGarment) {
      getSingleStudioViews(
        product.frontImage,
        chosenColor?.swatchHex,
        isDefaultColor
      )
        .then((res) => {
          if (active) setViews(res);
        })
        .catch(() => {
          if (active) setImgError(true);
        });
    } else {
      setViews({
        duo: product.frontImage,
        front: product.frontImage,
        back: product.backImage || product.frontImage,
      });
    }

    return () => {
      active = false;
    };
  }, [
    product.id,
    product.mediaMode,
    product.frontImage,
    product.backImage,
    product.fabricHex,
    product.keepOriginalColor,
    product.plainCol,
    product.plainRow,
    product.plainHighResSrc,
    product.plainDyeHex,
    chosenColor?.swatchHex,
    isDefaultColor,
    hasHangerTop,
    isIsolatedSingleGarment,
  ]);

  const activeSrc =
    transparentCutout && viewAngle === 'front' && views?.cutoutFront
      ? views.cutoutFront
      : transparentCutout && viewAngle === 'back' && views?.cutoutBack
        ? views.cutoutBack
        : views?.[viewAngle] ??
          (product.mediaMode === 'standard' ? product.frontImage : null);

  useEffect(() => {
    if (!onResolvedSrc) return;
    onResolvedSrc(imgError ? null : activeSrc ?? null);
  }, [activeSrc, imgError, onResolvedSrc]);

  if (!activeSrc || imgError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-surface p-6 text-center ${className}`}
        role="img"
        aria-label={`${product.name} studio preview`}
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-sm border border-ink/15"
          style={{ backgroundColor: chosenColor?.swatchHex || '#18191D' }}
        >
          <Shirt className="h-5 w-5 text-canvas" aria-hidden="true" />
        </div>
        <span className="text-xs font-medium text-muted">{product.name}</span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={`${product.name} (${chosenColor?.label || ''}) — ${
        viewAngle === 'duo'
          ? 'Front & Back view'
          : viewAngle === 'front'
            ? 'Front view'
            : 'Back view'
      }`}
      data-zoom-target={zoomTarget ? 'true' : undefined}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`h-full w-full ${
        objectFit === 'contain' ? 'object-contain' : 'object-cover'
      } ${objectPosition} transition-transform duration-300 ease-out ${
        hoverZoom ? 'group-hover:scale-[1.02]' : ''
      } ${className}`}
    />
  );
}
