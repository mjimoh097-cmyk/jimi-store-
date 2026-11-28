import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Cloud,
  Heart,
  LogOut,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND_INFO } from '../data/initialCatalog';
import {
  EnquiryRecord,
  FashionProduct,
  GarmentSize,
  LookbookEntry,
  ShortlistItem,
} from '../types';
import { ProductMedia } from './ProductMedia';

/* -------------------------------------------------------------------------- */
/* SHORTLIST BAG DRAWER (Saved-Style Collection — Zero Fake Checkout)         */
/* -------------------------------------------------------------------------- */

interface ShortlistDrawerProps {
  open: boolean;
  items: ShortlistItem[];
  products: FashionProduct[];
  currentUser: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onClose: () => void;
  onUpdateQty: (productId: string, colorKey: string, size: GarmentSize, delta: number) => void;
  onRemoveItem: (productId: string, colorKey: string, size: GarmentSize) => void;
  onClear: () => void;
  onSelectProduct: (product: FashionProduct) => void;
  onEnquireShortlist: () => void;
}

export function ShortlistDrawer({
  open,
  items,
  products,
  currentUser,
  onSignIn,
  onSignOut,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClear,
  onSelectProduct,
  onEnquireShortlist,
}: ShortlistDrawerProps) {
  if (!open) return null;

  const resolvedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const color =
        product.colors.find((c) => c.key === item.colorKey) ?? product.colors[0];
      return { item, product, color };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const totalCount = resolvedItems.reduce((acc, entry) => acc + entry.item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/55"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortlist-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-ink/15 bg-canvas text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
          <div>
            <h2 id="shortlist-title" className="font-display text-lg font-bold tracking-tight">
              Style Shortlist ({totalCount})
            </h2>
            <p className="text-xs text-muted">
              Saved pieces &amp; sizing for private enquiry
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close style shortlist"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-ink/15 text-ink hover:border-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {resolvedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <Bookmark className="h-7 w-7 text-muted" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-bold text-ink">
                Your Style Shortlist is Empty
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted">
                Select colours and sizes across JIMI silhouettes to build a curated wardrobe list for release updates or direct styling enquiries.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-ink/10">
              {resolvedItems.map(({ item, product, color }) => (
                <li
                  key={`${item.productId}-${item.colorKey}-${item.size}`}
                  className="flex gap-4 py-4 first:pt-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProduct(product);
                    }}
                    className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xs border border-ink/12 bg-surface cursor-pointer"
                  >
                    <ProductMedia
                      product={product}
                      viewAngle={product.mediaMode === 'standard' ? 'front' : 'duo'}
                      hoverZoom={false}
                      objectPosition="object-top"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(product);
                          }}
                          className="text-left text-sm font-semibold text-ink hover:underline cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRemoveItem(item.productId, item.colorKey, item.size)
                          }
                          aria-label={`Remove ${product.name}`}
                          className="text-muted hover:text-ink cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-[2px] border border-ink/20"
                          style={{ backgroundColor: color?.swatchHex ?? '#18191D' }}
                          aria-hidden="true"
                        />
                        <span>{color?.label ?? item.colorKey}</span>
                        <span aria-hidden="true">·</span>
                        <span>Size {item.size}</span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-xs border border-ink/15 bg-surface">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(item.productId, item.colorKey, item.size, -1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-ink hover:bg-canvas cursor-pointer"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span className="min-w-[26px] text-center font-mono text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(item.productId, item.colorKey, item.size, 1)
                          }
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-ink hover:bg-canvas cursor-pointer"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-[11px] font-medium text-muted">
                        Showcase Item
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {resolvedItems.length > 0 && (
          <div className="space-y-3 border-t border-ink/10 bg-surface px-6 py-5">
            <p className="text-xs leading-relaxed text-muted">
              This shortlist prepares your chosen silhouettes for private studio enquiry or upcoming release notifications—no online payment is collected yet.
            </p>
            <button
              type="button"
              onClick={onEnquireShortlist}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm bg-ink px-5 py-3 text-xs font-semibold tracking-wide text-canvas hover:bg-ink/85 cursor-pointer"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Enquire About This Shortlist</span>
            </button>
            <button
              type="button"
              onClick={onClear}
              className="w-full py-1.5 text-xs font-medium text-muted underline underline-offset-4 hover:text-ink cursor-pointer"
            >
              Clear Shortlist
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-ink/10 bg-canvas px-6 py-3 text-[11px] text-muted">
          {currentUser ? (
            <>
              <span className="inline-flex items-center gap-1.5 truncate text-ink">
                <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Synced: {currentUser.email}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex shrink-0 items-center gap-1 font-medium text-muted hover:text-ink cursor-pointer"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <span>Saved locally on this device</span>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-muted cursor-pointer"
              >
                <Cloud className="h-3 w-3" aria-hidden="true" />
                <span>Sign in to sync</span>
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* WISHLIST DRAWER                                                            */
/* -------------------------------------------------------------------------- */

interface WishlistDrawerProps {
  open: boolean;
  wishlistIds: string[];
  products: FashionProduct[];
  currentUser: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: FashionProduct) => void;
}

export function WishlistDrawer({
  open,
  wishlistIds,
  products,
  currentUser,
  onSignIn,
  onSignOut,
  onClose,
  onToggleWishlist,
  onSelectProduct,
}: WishlistDrawerProps) {
  if (!open) return null;

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/55"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="wishlist-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-ink/15 bg-canvas text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
          <div>
            <h2 id="wishlist-title" className="font-display text-lg font-bold tracking-tight">
              Wishlist ({savedProducts.length})
            </h2>
            <p className="text-xs text-muted">Curated JIMI favorites</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-ink/15 text-ink hover:border-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {savedProducts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <Heart className="h-7 w-7 text-muted" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-bold text-ink">
                No Saved Pieces Yet
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted">
                Tap the heart icon on any JIMI garment to save styles you want to revisit later.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-ink/10">
              {savedProducts.map((product) => (
                <li key={product.id} className="flex gap-4 py-4 first:pt-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProduct(product);
                    }}
                    className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xs border border-ink/12 bg-surface cursor-pointer"
                  >
                    <ProductMedia
                      product={product}
                      viewAngle={product.mediaMode === 'standard' ? 'front' : 'duo'}
                      hoverZoom={false}
                      objectPosition="object-top"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-medium text-muted">
                        {product.category}
                      </div>
                      <h3 className="text-sm font-semibold text-ink">{product.name}</h3>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(product);
                        }}
                        className="text-xs font-semibold text-ink underline underline-offset-4 hover:text-muted cursor-pointer"
                      >
                        Select Colour &amp; Size
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-ink/10 bg-surface px-6 py-3 text-[11px] text-muted">
          {currentUser ? (
            <>
              <span className="inline-flex items-center gap-1.5 truncate text-ink">
                <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Synced: {currentUser.email}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex shrink-0 items-center gap-1 font-medium text-muted hover:text-ink cursor-pointer"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <span>Saved locally on this device</span>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink underline underline-offset-4 hover:text-muted cursor-pointer"
              >
                <Cloud className="h-3 w-3" aria-hidden="true" />
                <span>Sign in to sync</span>
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* PRODUCT / SHORTLIST ENQUIRY MODAL                                          */
/* -------------------------------------------------------------------------- */

interface EnquiryModalProps {
  open: boolean;
  initialSummary: string;
  initialMessage?: string;
  onClose: () => void;
  onSubmitEnquiry: (record: Omit<EnquiryRecord, 'id' | 'createdAt'>) => Promise<void> | void;
}

export function EnquiryModal({
  open,
  initialSummary,
  initialMessage = '',
  onClose,
  onSubmitEnquiry,
}: EnquiryModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [message, setMessage] = useState(initialMessage);
  const [giftMessage, setGiftMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setMessage(initialMessage);
      setGiftMessage('');
      setSubmitted(false);
      setError('');
    }
  }, [open, initialMessage, initialSummary]);

  if (!open) return null;

  const whatsappHref = `${BRAND_INFO.social.whatsappBaseUrl}?text=${encodeURIComponent(
    `Hello JIMI / Jimoh Inspires,\n\nPiece Reference:\n${initialSummary}${
      message.trim() ? `\n\nMessage:\n${message.trim()}` : ''
    }${giftMessage.trim() ? `\n\nGift Message:\n${giftMessage.trim()}` : ''}`
  )}`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setError('Please enter your name and a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmitEnquiry({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        message: message.trim() || 'Interested in piece availability and upcoming release updates.',
        giftMessage: giftMessage.trim() || undefined,
        itemsSummary: initialSummary,
      });
      setSubmitted(true);
    } catch {
      setError('Could not save your enquiry right now. You can retry or send via WhatsApp below.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-sm border border-ink/15 bg-canvas p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted">
              {BRAND_INFO.brandName} · {BRAND_INFO.parentBrand}
            </p>
            <h2 id="enquiry-title" className="mt-1 font-display text-2xl font-bold tracking-tight">
              Studio Style Enquiry
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close enquiry modal"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-ink/15 text-ink hover:border-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 rounded-xs border border-ink/12 bg-surface p-3.5 text-xs">
          <div className="font-semibold text-ink">Selected Piece(s)</div>
          <p className="mt-1 whitespace-pre-line text-muted">{initialSummary}</p>
        </div>

        {submitted ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3 rounded-sm border border-ink/15 bg-surface p-4">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs bg-ink text-canvas">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="text-sm text-ink">
                <p className="font-semibold">Enquiry Logged with JIMI Studio</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Thank you, {customerName}. Your showcase enquiry has been recorded. You can also connect immediately via WhatsApp below.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-sm bg-ink px-4 py-2.5 text-xs font-semibold text-canvas hover:bg-ink/85"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Send via WhatsApp</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="min-h-[44px] rounded-sm border border-ink/20 px-5 py-2.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="enq-name" className="block text-xs font-medium text-ink">
                  Full Name
                </label>
                <input
                  id="enq-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="enq-email" className="block text-xs font-medium text-ink">
                  Email Address
                </label>
                <input
                  id="enq-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="enq-phone" className="block text-xs font-medium text-ink">
                WhatsApp / Phone (Optional)
              </label>
              <input
                id="enq-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+234..."
                className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="enq-msg" className="block text-xs font-medium text-ink">
                Questions or Sizing Notes
              </label>
              <textarea
                id="enq-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about fabric weight, release timeline, or bespoke styling..."
                className="mt-1 w-full rounded-xs border border-ink/20 bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="enq-gift" className="block text-xs font-medium text-ink">
                Gift Message (Optional — if purchasing or enquiring as a gift)
              </label>
              <textarea
                id="enq-gift"
                rows={2}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Write a custom gift card message to accompany this piece..."
                className="mt-1 w-full rounded-xs border border-ink/20 bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-accent-hover">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] flex-1 rounded-sm bg-ink px-5 py-2.5 text-xs font-semibold tracking-wide text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm border border-ink/20 bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-ink"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp Studio</span>
              </a>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SIZE GUIDE MODAL (XS – XXL)                                                */
/* -------------------------------------------------------------------------- */

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  if (!open) return null;

  const fmt = (inches: number) =>
    unit === 'in' ? `${inches}"` : `${Math.round(inches * 2.54 * 2) / 2} cm`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-sm border border-ink/15 bg-canvas p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted">
              {BRAND_INFO.brandName} · {BRAND_INFO.parentBrand}
            </p>
            <h2 id="size-guide-title" className="mt-1 font-display text-2xl font-bold tracking-tight">
              Garment Size Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-ink/15 text-ink hover:border-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {BRAND_INFO.sizeGuideNote}
        </p>

        <div className="mt-5 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-muted">XS to XXL Measurements</span>
          <div
            role="group"
            aria-label="Measurement unit"
            className="inline-flex rounded-sm border border-ink/15 bg-surface p-0.5"
          >
            {(['in', 'cm'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                aria-pressed={unit === u}
                className={`min-h-[32px] rounded-xs px-3 py-1 text-xs font-semibold uppercase tracking-wide cursor-pointer ${
                  unit === u ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-sm border border-ink/12">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/12 bg-surface text-xs font-semibold text-muted">
                <th scope="col" className="px-4 py-3">Size</th>
                <th scope="col" className="px-4 py-3">Chest</th>
                <th scope="col" className="px-4 py-3">Length</th>
                <th scope="col" className="px-4 py-3">Shoulder</th>
                <th scope="col" className="px-4 py-3">Waist</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {BRAND_INFO.sizeGuide.map((row) => (
                <tr key={row.size} className="hover:bg-surface/60">
                  <th scope="row" className="px-4 py-3 font-semibold text-ink">{row.size}</th>
                  <td className="px-4 py-3 font-mono tabular-nums">{fmt(row.chestIn)}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{fmt(row.lengthIn)}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{fmt(row.shoulderIn)}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{fmt(row.waistIn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* LOOKBOOK LIGHTBOX MODAL                                                    */
/* -------------------------------------------------------------------------- */

interface LookbookModalProps {
  entry: LookbookEntry | null;
  products: FashionProduct[];
  onClose: () => void;
  onSelectProduct: (product: FashionProduct) => void;
}

export function LookbookModal({
  entry,
  products,
  onClose,
  onSelectProduct,
}: LookbookModalProps) {
  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lookbook-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-ink/15 bg-canvas shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lookbook photo"
          className="absolute top-3 right-3 z-10 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-sm border border-ink/15 bg-canvas text-ink hover:border-ink hover:bg-surface cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="max-h-[70dvh] overflow-hidden bg-surface">
          <img
            src={entry.image}
            alt={entry.alt}
            referrerPolicy="no-referrer"
            className="h-full max-h-[70dvh] w-full object-contain"
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-ink/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-[11px] font-medium text-muted">{entry.collectionTag}</span>
            <h3 id="lookbook-modal-title" className="font-display text-lg font-bold text-ink">
              {entry.title}
            </h3>
            <p className="mt-0.5 text-xs text-muted">{entry.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {entry.featuredProductIds.map((pid) => {
              const prod = products.find((p) => p.id === pid);
              if (!prod) return null;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProduct(prod);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xs bg-ink px-3 py-1.5 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
                >
                  <span>View {prod.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
