import { useEffect, useState } from 'react';
import { Shirt } from 'lucide-react';
import { ProductConfig } from '../config';
import {
  getBrandedStudioViews,
  getPlainStudioViews,
  StudioTeeViews,
  TeeViewAngle,
} from '../utils/teeImages';

interface StudioTeePreviewProps {
  product: ProductConfig;
  brandedRefImage: string;
  plainSheetImage: string;
  viewAngle?: TeeViewAngle;
  className?: string;
  hoverZoom?: boolean;
}

export function StudioTeePreview({
  product,
  brandedRefImage,
  plainSheetImage,
  viewAngle = 'duo',
  className = '',
  hoverZoom = true,
}: StudioTeePreviewProps) {
  const [views, setViews] = useState<StudioTeeViews | null>(null);

  useEffect(() => {
    let active = true;

    const loadViews =
      product.edition === 'plain'
        ? getPlainStudioViews(
            plainSheetImage,
            product.plainCol ?? 0,
            product.plainRow ?? 0,
            product.plainHighResSrc,
            product.plainDyeHex
          )
        : getBrandedStudioViews(
            brandedRefImage,
            product.fabricHex,
            Boolean(product.keepOriginalColor)
          );

    loadViews
      .then((result) => {
        if (active) setViews(result);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [
    product.id,
    product.edition,
    product.fabricHex,
    product.keepOriginalColor,
    product.plainCol,
    product.plainRow,
    product.plainHighResSrc,
    product.plainDyeHex,
    brandedRefImage,
    plainSheetImage,
  ]);

  const activeSrc = views ? views[viewAngle] : null;

  if (!activeSrc) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-[#7D7F82]/20 p-6 text-center ${className}`}
        role="img"
        aria-label={`${product.name} studio preview`}
      >
        <div
          className="flex h-12 w-12 items-center justify-center rounded-sm border border-ink/15"
          style={{ backgroundColor: product.swatchHex }}
        >
          <Shirt className="h-5 w-5 text-canvas" aria-hidden="true" />
        </div>
        <span className="text-xs font-medium text-muted">{product.colorLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={`${product.name} — ${viewAngle === 'duo' ? 'Front & Back view' : `${viewAngle} view`}`}
      referrerPolicy="no-referrer"
      className={`h-full w-full object-cover transition-transform duration-300 ease-out ${
        product.soldOut
          ? 'opacity-65 grayscale-[25%]'
          : hoverZoom
            ? 'group-hover:scale-[1.02]'
            : ''
      } ${className}`}
    />
  );
}
