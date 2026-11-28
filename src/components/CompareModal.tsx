import { useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Plus,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND_INFO } from '../data/initialCatalog';
import { FashionProduct, GarmentSize } from '../types';
import { ProductMedia } from './ProductMedia';

interface CompareModalProps {
  open: boolean;
  compareIds: string[];
  allProducts: FashionProduct[];
  onClose: () => void;
  onAddCompare: (productId: string) => void;
  onRemoveCompare: (productId: string) => void;
  onClearCompare: () => void;
  onSelectProduct: (product: FashionProduct) => void;
  onAddToShortlist: (product: FashionProduct, colorKey: string, size: GarmentSize) => void;
}

export function CompareModal({
  open,
  compareIds,
  allProducts,
  onClose,
  onAddCompare,
  onRemoveCompare,
  onClearCompare,
  onSelectProduct,
  onAddToShortlist,
}: CompareModalProps) {
  const [previewColors, setPreviewColors] = useState<Record<string, string>>({});
  const [shortlistFlashId, setShortlistFlashId] = useState<string | null>(null);

  if (!open) return null;

  const comparedProducts = compareIds
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is FashionProduct => Boolean(p))
    .slice(0, 3);

  const availableToAdd = allProducts.filter(
    (p) => !comparedProducts.some((c) => c.id === p.id)
  );

  const slots = [0, 1, 2];

  const handleQuickShortlist = (product: FashionProduct) => {
    const colorKey = previewColors[product.id] || product.defaultColorKey;
    const defaultSize: GarmentSize = product.sizes.includes('L')
      ? 'L'
      : product.sizes[0] ?? 'M';
    onAddToShortlist(product, colorKey, defaultSize);
    setShortlistFlashId(product.id);
    window.setTimeout(() => setShortlistFlashId(null), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-sm border border-ink/15 bg-canvas text-ink shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Scale className="h-5 w-5 text-ink" aria-hidden="true" />
            <div>
              <h2
                id="compare-modal-title"
                className="font-display text-lg font-bold tracking-tight sm:text-xl"
              >
                Side-by-Side Comparison ({comparedProducts.length}/3)
              </h2>
              <p className="text-xs text-muted">
                Compare material, fit proportions, and available colourways across up to three {BRAND_INFO.brandName} pieces
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {comparedProducts.length > 0 && (
              <button
                type="button"
                onClick={onClearCompare}
                className="min-h-[38px] rounded-xs border border-ink/15 bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:border-ink hover:text-ink cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison modal"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-ink/15 text-ink hover:border-ink hover:bg-surface cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Comparison Content (Horizontally scrollable on narrow mobile screens so columns stay true side-by-side) */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[780px] grid-cols-3 gap-4 lg:gap-6">
              {slots.map((slotIndex) => {
                const product = comparedProducts[slotIndex];

                if (!product) {
                  return (
                    <div
                      key={`empty-slot-${slotIndex}`}
                      className="flex flex-col justify-between rounded-sm border border-dashed border-ink/20 bg-surface/60 p-5"
                    >
                      <div className="flex flex-col items-center justify-center py-10 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-ink/15 bg-canvas text-muted">
                          <Plus className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <p className="mt-3 font-display text-sm font-bold text-ink">
                          Slot {slotIndex + 1} Open
                        </p>
                        <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-muted">
                          Choose another garment below to compare materials, fit, and colourways side by side.
                        </p>
                      </div>

                      <div className="space-y-2 border-t border-ink/10 pt-4">
                        <label
                          htmlFor={`compare-picker-${slotIndex}`}
                          className="block text-[11px] font-semibold text-ink"
                        >
                          Add Garment to Compare
                        </label>
                        <select
                          id={`compare-picker-${slotIndex}`}
                          value=""
                          onChange={(e) => {
                            const nextId = e.target.value;
                            if (nextId) {
                              onAddCompare(nextId);
                            }
                          }}
                          className="min-h-[40px] w-full rounded-xs border border-ink/20 bg-canvas px-3 text-xs text-ink focus:border-ink focus:outline-none"
                        >
                          <option value="">Select a JIMI piece...</option>
                          {availableToAdd.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.name} ({opt.category.split(' & ')[0]})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                }

                const activeColorKey =
                  previewColors[product.id] || product.defaultColorKey;
                const activeColor =
                  product.colors.find((c) => c.key === activeColorKey) ??
                  product.colors[0];

                const displayProduct =
                  product.mediaMode === 'branded-tee' || product.mediaMode === 'plain-tee'
                    ? allProducts.find(
                        (p) =>
                          p.id ===
                          `${
                            product.mediaMode === 'branded-tee' ? 'branded-' : 'plain-'
                          }${activeColorKey}`
                      ) ?? product
                    : product;

                return (
                  <article
                    key={product.id}
                    className="flex flex-col rounded-sm border border-ink/12 bg-surface"
                  >
                    {/* Header Image + Remove */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-sm border-b border-ink/10 bg-canvas">
                      <ProductMedia
                        product={displayProduct}
                        viewAngle="front"
                        activeColorKey={activeColorKey}
                        hoverZoom={false}
                        objectFit="contain"
                        objectPosition="object-center"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveCompare(product.id)}
                        aria-label={`Remove ${product.name} from comparison`}
                        className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-xs border border-ink/15 bg-canvas/95 text-muted hover:border-ink hover:text-ink cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Title & Meta */}
                    <div className="border-b border-ink/10 p-4">
                      <div className="text-[11px] font-medium text-muted">
                        {product.category} · {product.collection}
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold leading-snug text-ink">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(product);
                          }}
                          className="text-left hover:underline hover:underline-offset-4 cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>
                    </div>

                    {/* Structured Comparison Rows: Material, Fit, Available Colors */}
                    <dl className="flex flex-1 flex-col divide-y divide-ink/10 text-xs">
                      <div className="p-4">
                        <dt className="text-[11px] font-semibold tracking-wide uppercase text-muted">
                          Material
                        </dt>
                        <dd className="mt-1.5 leading-relaxed font-medium text-ink">
                          {product.material}
                        </dd>
                      </div>

                      <div className="p-4">
                        <dt className="text-[11px] font-semibold tracking-wide uppercase text-muted">
                          Fit &amp; Cut
                        </dt>
                        <dd className="mt-1.5 leading-relaxed text-ink">
                          {product.fitNotes}
                        </dd>
                      </div>

                      <div className="flex-1 p-4">
                        <dt className="flex items-center justify-between text-[11px] font-semibold tracking-wide uppercase text-muted">
                          <span>Available Colors</span>
                          <span className="font-mono text-ink tabular-nums">
                            {product.colors.length}
                          </span>
                        </dt>
                        <dd className="mt-2.5 space-y-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {product.colors.map((c) => {
                              const isSelected = c.key === activeColorKey;
                              return (
                                <button
                                  key={c.key}
                                  type="button"
                                  title={`Preview ${c.label}`}
                                  aria-label={`Preview ${c.label} on ${product.name}`}
                                  aria-pressed={isSelected}
                                  onClick={() =>
                                    setPreviewColors((prev) => ({
                                      ...prev,
                                      [product.id]: c.key,
                                    }))
                                  }
                                  className={`flex h-7 w-7 items-center justify-center rounded-[3px] border transition-transform cursor-pointer ${
                                    isSelected
                                      ? 'scale-105 border-ink ring-1 ring-ink'
                                      : 'border-ink/20 hover:scale-105'
                                  }`}
                                >
                                  <span
                                    className="h-5 w-5 rounded-[2px] border border-ink/15"
                                    style={{ backgroundColor: c.swatchHex }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[11px] leading-relaxed text-muted">
                            <span className="font-semibold text-ink">
                              Previewing {activeColor?.label}:{' '}
                            </span>
                            {product.colors.map((c) => c.label).join(', ')}
                          </p>
                        </dd>
                      </div>

                      <div className="p-4">
                        <dt className="text-[11px] font-semibold tracking-wide uppercase text-muted">
                          Sizes &amp; Care
                        </dt>
                        <dd className="mt-1.5 space-y-1 text-muted">
                          <div className="font-medium text-ink">
                            {product.sizes.join(' · ')}
                          </div>
                          <div>{product.careInstructions}</div>
                        </dd>
                      </div>
                    </dl>

                    {/* Column Actions */}
                    <div className="grid grid-cols-2 gap-2 border-t border-ink/10 bg-canvas p-3.5">
                      <button
                        type="button"
                        onClick={() => handleQuickShortlist(product)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xs bg-ink px-3 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
                      >
                        {shortlistFlashId === product.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Shortlist</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(product);
                        }}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xs border border-ink/20 bg-surface px-3 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
