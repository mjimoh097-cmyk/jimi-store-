import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Cloud,
  CloudUpload,
  Edit3,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_SIZES,
  BRAND_INFO,
  FASHION_CATEGORIES,
  INITIAL_CATALOG,
  STYLE_COLLECTIONS,
} from '../data/initialCatalog';
import {
  isVerifiedOwnerAccount,
  signInWithGoogle,
  signOutAccount,
} from '../firebase';
import {
  checkAdminMembership,
  deleteProductFromFirestore,
  saveProductToFirestore,
  seedCatalogToFirestore,
  subscribeAdminEnquiries,
  subscribeAdminNewsletter,
} from '../services/firestoreService';
import {
  EnquiryRecord,
  FashionCategory,
  FashionProduct,
  GarmentColor,
  GarmentSize,
  StyleCollection,
} from '../types';
import { compressUploadedImage } from '../utils/teeImages';
import { ProductMedia } from './ProductMedia';

interface AdminStudioProps {
  currentUser: User | null;
  authReady: boolean;
  products: FashionProduct[];
  isCloudSeeded: boolean;
  onExit: () => void;
}

export function AdminStudio({
  currentUser,
  authReady,
  products,
  isCloudSeeded,
  onExit,
}: AdminStudioProps) {
  const [adminCheckBusy, setAdminCheckBusy] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authActionBusy, setAuthActionBusy] = useState(false);

  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [newsletterEmails, setNewsletterEmails] = useState<string[]>([]);

  const [activeTab, setActiveTab] = useState<'catalog' | 'enquiries' | 'settings'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FashionCategory>('All');

  // Product Editor Modal state
  const [editingProduct, setEditingProduct] = useState<FashionProduct | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#18191D');
  const [uploadBusy, setUploadBusy] = useState(false);

  // Cloud operation state
  const [savingBusy, setSavingBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [studioNotice, setStudioNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Verify admin access against owner email or /admins/{uid}
  useEffect(() => {
    let cancelled = false;
    if (!authReady) return;
    if (!currentUser) {
      setIsAdmin(false);
      setAdminCheckBusy(false);
      return;
    }

    if (isVerifiedOwnerAccount(currentUser)) {
      setIsAdmin(true);
      setAdminCheckBusy(false);
      return;
    }

    if (!currentUser.emailVerified) {
      setIsAdmin(false);
      setAdminCheckBusy(false);
      return;
    }

    setAdminCheckBusy(true);
    void checkAdminMembership(currentUser.uid)
      .then((allowed) => {
        if (!cancelled) setIsAdmin(allowed);
      })
      .finally(() => {
        if (!cancelled) setAdminCheckBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, currentUser]);

  // Attach protected Firestore listeners ONLY when verified admin is active
  useEffect(() => {
    if (!authReady || !currentUser || !isAdmin) {
      setEnquiries([]);
      setNewsletterEmails([]);
      return;
    }

    const unsubEnquiries = subscribeAdminEnquiries(
      (list) => setEnquiries(list),
      () => {
        setStudioNotice({
          type: 'error',
          text: 'Unable to sync studio enquiries right now.',
        });
      }
    );

    const unsubNewsletter = subscribeAdminNewsletter(
      (list) => setNewsletterEmails(list),
      () => {
        setStudioNotice({
          type: 'error',
          text: 'Unable to sync newsletter subscribers right now.',
        });
      }
    );

    return () => {
      unsubEnquiries();
      unsubNewsletter();
    };
  }, [authReady, currentUser, isAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthActionBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in window closed before completing authentication.'
          : 'Google sign-in failed. Please verify popups are enabled and try again.';
      setAuthError(msg);
    } finally {
      setAuthActionBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError('');
    setAuthActionBusy(true);
    try {
      await signOutAccount();
    } finally {
      setAuthActionBusy(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk = categoryFilter === 'All' || p.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, categoryFilter, searchQuery]);

  const startNewProduct = () => {
    const id = `custom-${Date.now()}`;
    setIsNewProduct(true);
    setStudioNotice(null);
    setEditingProduct({
      id,
      name: '',
      category: 'T-Shirts & Oversized Shirts',
      collection: 'Streetwear',
      description: '',
      material: '100% Combed Cotton · Heavyweight Cut',
      fitNotes: 'Relaxed contemporary fit.',
      careInstructions: 'Cold gentle wash. Dry flat.',
      colors: [{ key: 'black', label: 'Jet Black', swatchHex: '#18191D' }],
      defaultColorKey: 'black',
      sizes: ['S', 'M', 'L', 'XL'],
      featured: true,
      newArrival: true,
      popularStyle: false,
      mediaMode: 'standard',
      frontImage: '',
    });
  };

  const startEditProduct = (product: FashionProduct) => {
    setIsNewProduct(false);
    setStudioNotice(null);
    setEditingProduct({
      ...product,
      colors: [...product.colors],
      sizes: [...product.sizes],
    });
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'frontImage' | 'backImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadBusy(true);
    try {
      const compressed = await compressUploadedImage(file);
      setEditingProduct((prev) =>
        prev
          ? {
              ...prev,
              mediaMode:
                prev.mediaMode === 'branded-tee' || prev.mediaMode === 'plain-tee'
                  ? 'standard'
                  : prev.mediaMode,
              [field]: compressed,
            }
          : null
      );
    } finally {
      setUploadBusy(false);
    }
  };

  const handleEditorSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim()) return;
    const validColors: GarmentColor[] =
      editingProduct.colors.length > 0
        ? editingProduct.colors
        : [{ key: 'black', label: 'Jet Black', swatchHex: '#18191D' }];

    const payload: FashionProduct = {
      ...editingProduct,
      name: editingProduct.name.trim(),
      colors: validColors,
      defaultColorKey: validColors.some((c) => c.key === editingProduct.defaultColorKey)
        ? editingProduct.defaultColorKey
        : validColors[0].key,
      sizes: editingProduct.sizes.length > 0 ? editingProduct.sizes : ['M', 'L'],
    };

    setSavingBusy(true);
    setStudioNotice(null);
    try {
      await saveProductToFirestore(payload);
      setEditingProduct(null);
      setStudioNotice({
        type: 'success',
        text: `"${payload.name}" saved to JIMI Cloud Catalog.`,
      });
    } catch {
      setStudioNotice({
        type: 'error',
        text: 'Could not save this garment to Cloud Firestore. Please verify owner sign-in and image size.',
      });
    } finally {
      setSavingBusy(false);
    }
  };

  const toggleFlag = async (
    product: FashionProduct,
    flag: 'featured' | 'newArrival' | 'popularStyle' | 'soldOut'
  ) => {
    setStudioNotice(null);
    try {
      await saveProductToFirestore({
        ...product,
        [flag]: !product[flag],
      });
    } catch {
      setStudioNotice({
        type: 'error',
        text: 'Could not update piece placement flag. Sync the built-in catalog to cloud first if this is a fresh project.',
      });
    }
  };

  const handleDelete = async (product: FashionProduct) => {
    setSavingBusy(true);
    setStudioNotice(null);
    try {
      await deleteProductFromFirestore(product.id);
      setPendingDeleteId(null);
      setStudioNotice({
        type: 'success',
        text: `"${product.name}" removed from Cloud Catalog.`,
      });
    } catch {
      setStudioNotice({
        type: 'error',
        text: 'Could not delete garment from Cloud Catalog.',
      });
    } finally {
      setSavingBusy(false);
    }
  };

  const handleSyncBuiltInCatalog = async () => {
    setSyncBusy(true);
    setStudioNotice(null);
    try {
      await seedCatalogToFirestore(INITIAL_CATALOG);
      setConfirmReset(false);
      setStudioNotice({
        type: 'success',
        text: `${INITIAL_CATALOG.length} JIMI signature garments synced to Cloud Firestore.`,
      });
    } catch {
      setStudioNotice({
        type: 'error',
        text: 'Failed to sync default catalog to Cloud Firestore.',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  /* -------------------- AUTHENTICATION & OWNER GATE SCREENS -------------------- */
  if (!authReady || adminCheckBusy) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div className="w-full max-w-md rounded-sm border border-ink/15 bg-surface p-8 text-center shadow-sm">
          <p className="font-display text-lg font-extrabold tracking-tight">
            {BRAND_INFO.brandName} · Studio Admin
          </p>
          <p className="mt-2 text-xs text-muted">Verifying studio credentials...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div className="w-full max-w-md rounded-sm border border-ink/15 bg-surface p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-extrabold tracking-tight">
              {BRAND_INFO.brandName} · Studio Admin
            </span>
            <Lock className="h-4 w-4 text-muted" aria-hidden="true" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">
            Protected Owner Access
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Sign in with your authorized {BRAND_INFO.parentBrand} Google account to manage collections, garments, imagery, and visitor enquiries.
          </p>

          {authError && (
            <p role="alert" className="mt-4 text-xs font-medium text-accent-hover">
              {authError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={authActionBusy}
              onClick={() => void handleGoogleSignIn()}
              className="min-h-[46px] w-full rounded-sm bg-ink px-5 py-2.5 text-xs font-semibold tracking-wide text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
            >
              {authActionBusy ? 'Connecting to Google...' : 'Sign in with Google'}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="min-h-[44px] w-full rounded-sm border border-ink/20 bg-canvas px-4 py-2.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div className="w-full max-w-md rounded-sm border border-ink/15 bg-surface p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-extrabold tracking-tight">
              {BRAND_INFO.brandName} · Studio Admin
            </span>
            <ShieldAlert className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">
            Access Restricted
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Signed in as <span className="font-semibold text-ink">{currentUser.email}</span>. This workspace is limited to verified {BRAND_INFO.parentBrand} studio owners.
          </p>

          {authError && (
            <p role="alert" className="mt-3 text-xs font-medium text-accent-hover">
              {authError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={authActionBusy}
              onClick={() => void handleGoogleSignIn()}
              className="min-h-[44px] w-full rounded-sm bg-ink px-5 py-2.5 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
            >
              Switch Google Account
            </button>
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={authActionBusy}
                onClick={() => void handleSignOut()}
                className="min-h-[42px] flex-1 rounded-sm border border-ink/20 bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
              >
                Sign Out
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[42px] flex-1 rounded-sm border border-ink/20 bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
              >
                Storefront
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------- AUTHORIZED ADMIN WORKSPACE ----------------------- */
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border border-ink/15 bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Storefront</span>
            </button>
            <div>
              <span className="font-display text-base font-bold tracking-tight">
                {BRAND_INFO.brandName} · Studio Manager
              </span>
              <span className="hidden sm:inline-flex ml-3 items-center gap-1 text-[11px] text-muted">
                <Cloud className="h-3 w-3" aria-hidden="true" />
                <span>{currentUser.email}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startNewProduct}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xs bg-ink px-3.5 py-1.5 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              title="Sign Out"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border border-ink/15 px-3 py-1.5 text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Initial Cloud Seed Banner when Firestore /products is empty */}
        {!isCloudSeeded && (
          <div className="mb-6 flex flex-col gap-4 rounded-sm border border-ink/20 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Sync Built-In Collection to Cloud Firestore
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Your live catalog is currently falling back to the built-in {INITIAL_CATALOG.length} pieces. Sync them once to Firestore so updates appear immediately across all devices.
              </p>
            </div>
            <button
              type="button"
              disabled={syncBusy}
              onClick={() => void handleSyncBuiltInCatalog()}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-sm bg-ink px-4 py-2 text-xs font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
            >
              <CloudUpload className="h-4 w-4" aria-hidden="true" />
              <span>{syncBusy ? 'Syncing Catalog...' : 'Sync Collection to Cloud'}</span>
            </button>
          </div>
        )}

        {studioNotice && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between gap-3 rounded-sm border px-4 py-3 text-xs font-medium ${
              studioNotice.type === 'error'
                ? 'border-accent/40 bg-surface text-accent-hover'
                : 'border-ink/20 bg-surface text-ink'
            }`}
          >
            <span>{studioNotice.text}</span>
            <button
              type="button"
              onClick={() => setStudioNotice(null)}
              aria-label="Dismiss notice"
              className="text-muted hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-4">
          <div className="inline-flex rounded-sm border border-ink/15 bg-surface p-1">
            {(
              [
                { id: 'catalog', label: `Catalog (${products.length})` },
                { id: 'enquiries', label: `Enquiries (${enquiries.length}) & List (${newsletterEmails.length})` },
                { id: 'settings', label: 'Cloud & Settings' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] rounded-xs px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'catalog' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pieces..."
                  className="min-h-[38px] rounded-xs border border-ink/15 bg-surface pr-3 pl-8 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | FashionCategory)}
                aria-label="Filter by category"
                className="min-h-[38px] rounded-xs border border-ink/15 bg-surface px-3 text-xs font-medium text-ink focus:border-ink focus:outline-none"
              >
                <option value="All">All Categories</option>
                {FASHION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: CATALOG MANAGER */}
        {activeTab === 'catalog' && (
          <div className="mt-6 space-y-3">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex flex-col gap-4 rounded-sm border border-ink/12 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xs border border-ink/10 bg-canvas">
                    <ProductMedia
                      product={product}
                      viewAngle={product.mediaMode === 'standard' ? 'front' : 'duo'}
                      hoverZoom={false}
                      objectPosition="object-top"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-muted">
                      {product.category} · {product.collection}
                    </div>
                    <h2 className="text-sm font-bold text-ink">{product.name}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                      <span>{product.colors.length} color(s)</span>
                      <span aria-hidden="true">·</span>
                      <span>Sizes: {product.sizes.join(', ')}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleFlag(product, 'featured')}
                    aria-pressed={product.featured}
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-xs border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      product.featured
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-ink/15 bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    <Star className="h-3 w-3" aria-hidden="true" />
                    <span>Featured</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleFlag(product, 'newArrival')}
                    aria-pressed={product.newArrival}
                    className={`min-h-[34px] rounded-xs border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      product.newArrival
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-ink/15 bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    New Arrival
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleFlag(product, 'popularStyle')}
                    aria-pressed={product.popularStyle}
                    className={`min-h-[34px] rounded-xs border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      product.popularStyle
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-ink/15 bg-canvas text-muted hover:text-ink'
                    }`}
                  >
                    Popular
                  </button>

                  <button
                    type="button"
                    onClick={() => startEditProduct(product)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xs border border-ink/20 bg-canvas px-3 py-1 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {pendingDeleteId === product.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={savingBusy}
                        onClick={() => void handleDelete(product)}
                        className="min-h-[34px] rounded-xs bg-accent px-2.5 py-1 text-[11px] font-semibold text-canvas hover:bg-accent-hover cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className="min-h-[34px] rounded-xs border border-ink/15 bg-canvas px-2 py-1 text-[11px] text-muted hover:text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(product.id)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex min-h-[34px] items-center justify-center rounded-xs border border-ink/15 bg-canvas px-2.5 py-1 text-muted hover:border-ink hover:text-accent-hover cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: VISITOR ENQUIRIES & NEWSLETTER SUBSCRIBERS */}
        {activeTab === 'enquiries' && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <h2 className="font-display text-lg font-bold">
                Visitor Style Enquiries ({enquiries.length})
              </h2>
              {enquiries.length === 0 ? (
                <p className="rounded-sm border border-ink/12 bg-surface p-6 text-xs text-muted">
                  No visitor style enquiries received in Firestore yet.
                </p>
              ) : (
                enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="rounded-sm border border-ink/12 bg-surface p-5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">
                        {enq.customerName} ({enq.customerEmail})
                      </span>
                      <span className="text-muted">
                        {new Date(enq.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {enq.customerPhone && (
                      <div className="mt-1 text-muted">Phone: {enq.customerPhone}</div>
                    )}
                    <div className="mt-2 rounded-xs border border-ink/10 bg-canvas p-2.5 text-ink">
                      <span className="font-semibold">Pieces: </span>
                      {enq.itemsSummary}
                    </div>
                    {enq.giftMessage && (
                      <div className="mt-2 rounded-xs border border-ink/10 bg-canvas p-2.5 text-ink">
                        <span className="font-semibold">Gift Message: </span>
                        {enq.giftMessage}
                      </div>
                    )}
                    <p className="mt-2 leading-relaxed text-muted">{enq.message}</p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-4 lg:col-span-4">
              <h2 className="font-display text-lg font-bold">
                Newsletter List ({newsletterEmails.length})
              </h2>
              <div className="rounded-sm border border-ink/12 bg-surface p-5 text-xs">
                {newsletterEmails.length === 0 ? (
                  <p className="text-muted">No newsletter subscribers saved yet.</p>
                ) : (
                  <ul className="divide-y divide-ink/10">
                    {newsletterEmails.map((em, idx) => (
                      <li key={`${em}-${idx}`} className="py-2 font-mono text-ink">
                        {em}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CLOUD & SETTINGS */}
        {activeTab === 'settings' && (
          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-sm border border-ink/12 bg-surface p-6">
              <h2 className="font-display text-lg font-bold">Owner Authentication</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                This studio is protected by Firebase Google Authentication and Cloud Firestore Security Rules. Only verified owner accounts can create, edit, or remove catalog garments or view visitor enquiries.
              </p>
              <div className="mt-4 rounded-xs border border-ink/10 bg-canvas p-3 text-xs">
                <div className="text-muted">Signed-in Owner</div>
                <div className="mt-0.5 font-semibold text-ink">{currentUser.email}</div>
              </div>
            </div>

            <div className="rounded-sm border border-ink/12 bg-surface p-6">
              <h2 className="font-display text-lg font-bold">Sync &amp; Restore Default Catalog</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Write all {INITIAL_CATALOG.length} built-in {BRAND_INFO.brandName} pieces to Cloud Firestore while preserving your existing photography assets.
              </p>
              {confirmReset ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => void handleSyncBuiltInCatalog()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-sm bg-ink px-4 py-2 text-xs font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{syncBusy ? 'Syncing...' : 'Confirm Sync / Restore'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] rounded-sm border border-ink/20 bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-sm border border-ink/25 bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sync / Restore Default Catalog</span>
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => setEditingProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-sm border border-ink/15 bg-canvas p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-ink/10 pb-4">
              <h2 id="editor-title" className="font-display text-xl font-bold">
                {isNewProduct ? 'Add Clothing Piece' : 'Edit Clothing Piece'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close editor"
                className="flex h-9 w-9 items-center justify-center rounded-xs border border-ink/15 hover:border-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={(e) => void handleEditorSubmit(e)} className="mt-5 space-y-5 text-xs">
              <div>
                <label className="block font-semibold text-ink">Product Name</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  placeholder="e.g., Atelier Heavyweight Hoodie — Slate"
                  className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-surface px-3 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-ink">Category</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as FashionCategory,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-surface px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  >
                    {FASHION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-ink">Collection</label>
                  <select
                    value={editingProduct.collection}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        collection: e.target.value as StyleCollection,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-surface px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  >
                    {STYLE_COLLECTIONS.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Product Image Uploads (Front & Optional Back) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xs border border-ink/15 bg-surface p-3.5">
                  <div className="flex items-center justify-between font-semibold text-ink">
                    <span>Front Image</span>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] underline">
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{uploadBusy ? 'Processing...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => void handleImageUpload(e, 'frontImage')}
                      />
                    </label>
                  </div>
                  {editingProduct.frontImage ? (
                    <div className="mt-2 aspect-[4/3] overflow-hidden rounded-xs border border-ink/10 bg-canvas">
                      <img
                        src={editingProduct.frontImage}
                        alt="Front preview"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mt-2 flex aspect-[4/3] items-center justify-center rounded-xs border border-dashed border-ink/20 text-muted">
                      Upload front photo
                    </div>
                  )}
                </div>

                <div className="rounded-xs border border-ink/15 bg-surface p-3.5">
                  <div className="flex items-center justify-between font-semibold text-ink">
                    <span>Back Image (Optional)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] underline">
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => void handleImageUpload(e, 'backImage')}
                      />
                    </label>
                  </div>
                  {editingProduct.backImage ? (
                    <div className="mt-2 aspect-[4/3] overflow-hidden rounded-xs border border-ink/10 bg-canvas">
                      <img
                        src={editingProduct.backImage}
                        alt="Back preview"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mt-2 flex aspect-[4/3] items-center justify-center rounded-xs border border-dashed border-ink/20 px-3 text-center text-muted">
                      Optional separate back view
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-ink">Description</label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xs border border-ink/20 bg-surface p-3 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-ink">Material &amp; Weight</label>
                  <input
                    type="text"
                    value={editingProduct.material}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, material: e.target.value })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xs border border-ink/20 bg-surface px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-ink">Fit Notes</label>
                  <input
                    type="text"
                    value={editingProduct.fitNotes}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, fitNotes: e.target.value })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xs border border-ink/20 bg-surface px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              {/* Colours Editor */}
              <div>
                <span className="block font-semibold text-ink">Available Colours</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {editingProduct.colors.map((c) => (
                    <span
                      key={c.key}
                      className="inline-flex items-center gap-1.5 rounded-xs border border-ink/15 bg-surface px-2.5 py-1"
                    >
                      <span
                        className="h-3 w-3 rounded-[2px] border border-ink/20"
                        style={{ backgroundColor: c.swatchHex }}
                      />
                      <span>{c.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            colors: editingProduct.colors.filter((x) => x.key !== c.key),
                          })
                        }
                        aria-label={`Remove ${c.label}`}
                        className="ml-1 text-muted hover:text-ink cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    aria-label="Colour swatch picker"
                    className="h-9 w-11 cursor-pointer rounded-xs border border-ink/20 bg-surface p-0.5"
                  />
                  <input
                    type="text"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    placeholder="Add colour name (e.g. Warm Stone)"
                    className="min-h-[36px] flex-1 rounded-xs border border-ink/20 bg-surface px-3 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newColorName.trim()) return;
                      const key = newColorName
                        .trim()
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-');
                      setEditingProduct({
                        ...editingProduct,
                        colors: [
                          ...editingProduct.colors.filter((x) => x.key !== key),
                          {
                            key,
                            label: newColorName.trim(),
                            swatchHex: newColorHex,
                          },
                        ],
                      });
                      setNewColorName('');
                    }}
                    className="min-h-[36px] rounded-xs border border-ink/20 bg-surface px-3 py-1 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                  >
                    + Add Colour
                  </button>
                </div>
              </div>

              {/* Sizes Selector */}
              <div>
                <span className="block font-semibold text-ink">Available Sizes</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_SIZES.map((sz) => {
                    const active = editingProduct.sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          const nextSizes: GarmentSize[] = active
                            ? editingProduct.sizes.filter((s) => s !== sz)
                            : [...editingProduct.sizes, sz];
                          setEditingProduct({ ...editingProduct, sizes: nextSizes });
                        }}
                        className={`min-h-[36px] min-w-[44px] rounded-xs border px-3 text-xs font-semibold cursor-pointer ${
                          active
                            ? 'border-ink bg-ink text-canvas'
                            : 'border-ink/15 bg-surface text-muted hover:text-ink'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Homepage Placement Flags */}
              <div className="flex flex-wrap gap-4 border-t border-ink/10 pt-4">
                {(
                  [
                    { key: 'featured', label: 'Featured on Homepage' },
                    { key: 'newArrival', label: 'New Arrivals Section' },
                    { key: 'popularStyle', label: 'Popular Styles Section' },
                  ] as const
                ).map((flag) => (
                  <label key={flag.key} className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingProduct[flag.key]}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          [flag.key]: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-ink"
                    />
                    <span className="font-medium text-ink">{flag.label}</span>
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3 border-t border-ink/10 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="min-h-[42px] rounded-sm border border-ink/20 px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBusy || uploadBusy}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-sm bg-ink px-5 py-2 text-xs font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{savingBusy ? 'Saving...' : 'Save Piece'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
