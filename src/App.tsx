import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Heart,
  LayoutGrid,
  Mail,
  Maximize2,
  Menu,
  MessageCircle,
  Plus,
  Ruler,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BRAND_INFO,
  COLLECTION_SPOTLIGHTS,
  FASHION_CATEGORIES,
  INITIAL_CATALOG,
  LOOKBOOK_ENTRIES,
  STUDIO_MEDIA,
} from './data/initialCatalog';
import {
  EnquiryRecord,
  FashionCategory,
  FashionProduct,
  GarmentSize,
  LookbookEntry,
  ShortlistItem,
} from './types';
import { ProductMedia } from './components/ProductMedia';
import { ProductDetailView } from './components/ProductDetailView';
import { ShowroomStage } from './components/ShowroomStage';
import { CompareModal } from './components/CompareModal';
import {
  EnquiryModal,
  LookbookModal,
  ShortlistDrawer,
  SizeGuideModal,
  WishlistDrawer,
} from './components/DrawersAndModals';
import { AdminStudio } from './components/AdminStudio';
import { AiConciergeModal } from './components/AiConciergeModal';
import { auth, signInWithGoogle, signOutAccount } from './firebase';
import {
  loadUserWardrobeFromFirestore,
  saveUserWardrobeToFirestore,
  submitEnquiryToFirestore,
  submitNewsletterToFirestore,
  subscribeCatalog,
} from './services/firestoreService';
import { getBrandedStudioViews, getPlainStudioViews } from './utils/teeImages';

export type ShowroomSegment =
  | 'All'
  | 'T-Shirts'
  | 'Hoodies'
  | 'Sweatshirts'
  | 'Trousers & Jeans'
  | 'Shorts'
  | 'Jackets & Outerwear'
  | 'Matching Sets'
  | 'Streetwear'
  | 'Casualwear'
  | 'Smart Casual';

const SHOWROOM_SEGMENTS: { id: ShowroomSegment; label: string }[] = [
  { id: 'All', label: 'All Showcase' },
  { id: 'T-Shirts', label: 'T-Shirts' },
  { id: 'Hoodies', label: 'Hoodies' },
  { id: 'Sweatshirts', label: 'Sweatshirts' },
  { id: 'Trousers & Jeans', label: 'Trousers & Jeans' },
  { id: 'Shorts', label: 'Shorts' },
  { id: 'Jackets & Outerwear', label: 'Jackets & Outerwear' },
  { id: 'Matching Sets', label: 'Matching Sets' },
  { id: 'Streetwear', label: 'Streetwear' },
  { id: 'Casualwear', label: 'Casualwear' },
  { id: 'Smart Casual', label: 'Smart Casual' },
];

const STORAGE_KEYS = {
  wishlist: 'jimi_wishlist_v1',
  shortlist: 'jimi_shortlist_v1',
  compare: 'jimi_compare_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const INITIAL_ORDER_MAP = new Map(INITIAL_CATALOG.map((p, idx) => [p.id, idx]));

function matchesSegment(product: FashionProduct, segment: ShowroomSegment): boolean {
  switch (segment) {
    case 'All':
      return true;
    case 'T-Shirts':
      return product.category === 'T-Shirts & Oversized Shirts';
    case 'Hoodies':
      return (
        product.category === 'Hoodies & Sweatshirts' &&
        /hoodie/i.test(product.name)
      );
    case 'Sweatshirts':
      return (
        product.category === 'Hoodies & Sweatshirts' &&
        !/hoodie/i.test(product.name)
      );
    case 'Trousers & Jeans':
      return product.category === 'Trousers & Jeans';
    case 'Shorts':
      return product.category === 'Shorts';
    case 'Jackets & Outerwear':
      return product.category === 'Jackets & Outerwear';
    case 'Matching Sets':
      return product.category === 'Matching Outfits & Sets';
    case 'Streetwear':
      return (
        product.collection === 'Streetwear' ||
        product.collection === 'Signature Logo Line'
      );
    case 'Casualwear':
      return (
        product.collection === 'Casual Wear' ||
        product.collection === 'Monochrome Essentials'
      );
    case 'Smart Casual':
      return product.collection === 'Smart Casual';
  }
}

function mapCategoryToSegment(cat: FashionCategory): ShowroomSegment {
  switch (cat) {
    case 'T-Shirts & Oversized Shirts':
      return 'T-Shirts';
    case 'Hoodies & Sweatshirts':
      return 'Hoodies';
    case 'Trousers & Jeans':
      return 'Trousers & Jeans';
    case 'Shorts':
      return 'Shorts';
    case 'Jackets & Outerwear':
      return 'Jackets & Outerwear';
    case 'Matching Outfits & Sets':
      return 'Matching Sets';
  }
}

export default function App() {
  // Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Live catalog from Firestore (seamlessly displays INITIAL_CATALOG until cloud seed)
  const [products, setProducts] = useState<FashionProduct[]>(INITIAL_CATALOG);
  const [isCloudSeeded, setIsCloudSeeded] = useState(false);

  // Visitor wishlist & style shortlist (localStorage guest fallback + Firestore cloud sync when signed in)
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.wishlist, [])
  );
  const [shortlist, setShortlist] = useState<ShortlistItem[]>(() =>
    readStorage<ShortlistItem[]>(STORAGE_KEYS.shortlist, [])
  );
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.compare, []).slice(0, 3)
  );
  const [wardrobeHydratedUid, setWardrobeHydratedUid] = useState<string | null>(null);

  // Showroom navigation, active piece & layout mode
  const [activeView, setActiveView] = useState<'showroom' | 'product' | 'admin'>(() =>
    window.location.hash === '#studio-admin' ? 'admin' : 'showroom'
  );
  const [activeSegment, setActiveSegment] = useState<ShowroomSegment>('All');
  const [stageLayout, setStageLayout] = useState<'stage' | 'grid'>('stage');
  const [selectedProductId, setSelectedProductId] = useState<string>('branded-red');
  const [searchQuery, setSearchQuery] = useState('');

  // Drawers & Modals
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState('');
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [activeLookbookEntry, setActiveLookbookEntry] = useState<LookbookEntry | null>(null);
  const [aiConciergeOpen, setAiConciergeOpen] = useState(false);
  const [enquiryModalState, setEnquiryModalState] = useState<{
    open: boolean;
    summary: string;
    initialMessage: string;
  }>({ open: false, summary: '', initialMessage: '' });

  // Newsletter form state
  const [newsletterInput, setNewsletterInput] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error'
  >('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const compareNoticeTimerRef = useRef<number | null>(null);
  const quickAddTimerRef = useRef<number | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setWardrobeHydratedUid(null);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to public Firestore product catalog in real time
  useEffect(() => {
    const unsub = subscribeCatalog(
      (cloudProducts) => {
        if (cloudProducts.length > 0) {
          const sorted = [...cloudProducts].sort((a, b) => {
            const ia = INITIAL_ORDER_MAP.has(a.id) ? INITIAL_ORDER_MAP.get(a.id)! : -1;
            const ib = INITIAL_ORDER_MAP.has(b.id) ? INITIAL_ORDER_MAP.get(b.id)! : -1;
            return ia - ib;
          });
          setProducts(sorted);
          setIsCloudSeeded(true);
        } else {
          setProducts(INITIAL_CATALOG);
          setIsCloudSeeded(false);
        }
      },
      () => {
        setProducts((prev) => (prev.length > 0 ? prev : INITIAL_CATALOG));
      }
    );
    return () => unsub();
  }, []);

  // Hydrate authenticated user's wardrobe from Firestore once on sign-in
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) return;
    let cancelled = false;

    void loadUserWardrobeFromFirestore(currentUser.uid)
      .then((cloud) => {
        if (cancelled) return;
        if (cloud) {
          setWishlistIds((localW) => Array.from(new Set([...cloud.wishlistIds, ...localW])));
          setShortlist((localS) => {
            const merged = [...cloud.shortlist];
            localS.forEach((loc) => {
              if (
                !merged.some(
                  (m) =>
                    m.productId === loc.productId &&
                    m.colorKey === loc.colorKey &&
                    m.size === loc.size
                )
              ) {
                merged.push(loc);
              }
            });
            return merged;
          });
        }
        setWardrobeHydratedUid(currentUser.uid);
      })
      .catch(() => {
        if (!cancelled) setWardrobeHydratedUid(currentUser.uid);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, currentUser]);

  // Persist guest localStorage + cloud Firestore wardrobe
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.shortlist, JSON.stringify(shortlist));
    } catch {}
  }, [shortlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.compare, JSON.stringify(compareIds));
    } catch {}
  }, [compareIds]);

  useEffect(() => {
    if (
      !authReady ||
      !currentUser ||
      !currentUser.emailVerified ||
      wardrobeHydratedUid !== currentUser.uid
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void saveUserWardrobeToFirestore(currentUser.uid, wishlistIds, shortlist).catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
  }, [authReady, currentUser, wardrobeHydratedUid, wishlistIds, shortlist]);

  // Filtered products for the selected showroom segment & search query
  const segmentProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!matchesSegment(p, activeSegment)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.colors.some((c) => c.label.toLowerCase().includes(q))
      );
    });
  }, [products, activeSegment, searchQuery]);

  // Active piece shown on the Showroom Stage (guaranteed valid fallback)
  const activeStageProduct = useMemo(() => {
    const inSegment = segmentProducts.find((p) => p.id === selectedProductId);
    if (inSegment) return inSegment;
    if (segmentProducts.length > 0) return segmentProducts[0];
    return products.find((p) => p.id === selectedProductId) ?? products[0] ?? INITIAL_CATALOG[0];
  }, [segmentProducts, products, selectedProductId]);

  const activeDetailProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? activeStageProduct,
    [products, selectedProductId, activeStageProduct]
  );

  const shortlistTotalCount = useMemo(
    () => shortlist.reduce((sum, item) => sum + item.quantity, 0),
    [shortlist]
  );

  // Step Prev / Next in Showroom
  const stepShowroomProduct = (direction: -1 | 1) => {
    const list = segmentProducts.length > 0 ? segmentProducts : products;
    if (list.length <= 1) return;
    const curIdx = Math.max(
      0,
      list.findIndex((p) => p.id === activeStageProduct.id)
    );
    const nextIdx = (curIdx + direction + list.length) % list.length;
    setSelectedProductId(list[nextIdx].id);
  };

  // Listen for #studio-admin hash, Ctrl+Shift+J, Escape, and Left/Right showroom stepping
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#studio-admin') {
        setActiveView('admin');
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setActiveView('admin');
        return;
      }
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setSearchBarOpen(false);
        setShortlistOpen(false);
        setWishlistOpen(false);
        setCompareOpen(false);
        setSizeGuideOpen(false);
        setActiveLookbookEntry(null);
        setEnquiryModalState((prev) => ({ ...prev, open: false }));
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        activeView === 'showroom' &&
        stageLayout === 'stage' &&
        !compareOpen &&
        !shortlistOpen &&
        !wishlistOpen
      ) {
        if (e.key === 'ArrowRight') {
          stepShowroomProduct(1);
        } else if (e.key === 'ArrowLeft') {
          stepShowroomProduct(-1);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  // Pre-warm studio T-shirt renders in background
  useEffect(() => {
    const timer = window.setTimeout(() => {
      products.forEach((p) => {
        if (p.mediaMode === 'branded-tee') {
          void getBrandedStudioViews(
            p.frontImage || STUDIO_MEDIA.brandedReferenceImage,
            p.fabricHex || '#C61C29',
            Boolean(p.keepOriginalColor)
          );
        } else if (p.mediaMode === 'plain-tee') {
          void getPlainStudioViews(
            p.frontImage || STUDIO_MEDIA.plainSheetImage,
            p.plainCol ?? 0,
            p.plainRow ?? 0,
            p.plainHighResSrc,
            p.plainDyeHex
          );
        }
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [products]);

  // Fixed top scroll progress indicator
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = progressBarRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      el.style.scale = `${ratio} 1`;
    };
    const schedule = () => {
      if (rafId === 0) rafId = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [activeView, stageLayout]);

  // Navigation Handlers
  const selectSegment = (seg: ShowroomSegment, layoutOverride?: 'stage' | 'grid') => {
    setActiveSegment(seg);
    setActiveView('showroom');
    setMobileMenuOpen(false);
    if (layoutOverride) setStageLayout(layoutOverride);

    const matching = products.filter((p) => matchesSegment(p, seg));
    if (matching.length > 0 && !matching.some((p) => p.id === selectedProductId)) {
      const preferred =
        seg === 'T-Shirts' || seg === 'All'
          ? matching.find((p) => p.id === 'branded-red') ?? matching[0]
          : matching[0];
      setSelectedProductId(preferred.id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToHomeSection = (sectionId: string) => {
    setActiveView('showroom');
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const openProductDetail = (product: FashionProduct) => {
    setSelectedProductId(product.id);
    setActiveView('product');
    setMobileMenuOpen(false);
  };

  const selectPieceInShowroom = (product: FashionProduct) => {
    setSelectedProductId(product.id);
    if (!matchesSegment(product, activeSegment)) {
      setActiveSegment('All');
    }
    setActiveView('showroom');
    setStageLayout('stage');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const triggerCompareNotice = (message: string) => {
    setCompareNotice(message);
    if (compareNoticeTimerRef.current !== null) {
      window.clearTimeout(compareNoticeTimerRef.current);
    }
    compareNoticeTimerRef.current = window.setTimeout(() => {
      setCompareNotice('');
      compareNoticeTimerRef.current = null;
    }, 3200);
  };

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        setCompareNotice('');
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        triggerCompareNotice('Maximum 3 pieces can be compared side-by-side.');
        return prev;
      }
      setCompareNotice('');
      return [...prev, productId];
    });
  };

  const addCompareId = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId) || prev.length >= 3) return prev;
      return [...prev, productId];
    });
  };

  const removeCompareId = (productId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId));
    setCompareNotice('');
  };

  const clearCompare = () => {
    setCompareIds([]);
    setCompareNotice('');
  };

  const addToShortlist = (
    product: FashionProduct,
    colorKey: string,
    size: GarmentSize
  ) => {
    setShortlist((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product.id && i.colorKey === colorKey && i.size === size
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(10, next[idx].quantity + 1) };
        return next;
      }
      return [...prev, { productId: product.id, colorKey, size, quantity: 1 }];
    });
  };

  const handleQuickAddShortlist = (product: FashionProduct) => {
    const defaultSize: GarmentSize = product.sizes.includes('L')
      ? 'L'
      : product.sizes[0] ?? 'M';
    addToShortlist(product, product.defaultColorKey, defaultSize);
    setQuickAddedId(product.id);
    if (quickAddTimerRef.current) {
      window.clearTimeout(quickAddTimerRef.current);
    }
    quickAddTimerRef.current = window.setTimeout(() => {
      setQuickAddedId((prev) => (prev === product.id ? null : prev));
    }, 1600);
  };

  const updateShortlistQty = (
    productId: string,
    colorKey: string,
    size: GarmentSize,
    delta: number
  ) => {
    setShortlist((prev) =>
      prev
        .map((item) =>
          item.productId === productId &&
          item.colorKey === colorKey &&
          item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeShortlistItem = (
    productId: string,
    colorKey: string,
    size: GarmentSize
  ) => {
    setShortlist((prev) =>
      prev.filter(
        (i) =>
          !(i.productId === productId && i.colorKey === colorKey && i.size === size)
      )
    );
  };

  const openPieceEnquiry = (
    product: FashionProduct,
    colorKey: string,
    size: GarmentSize
  ) => {
    const colorLabel =
      product.colors.find((c) => c.key === colorKey)?.label ?? colorKey;
    setEnquiryModalState({
      open: true,
      summary: `${product.name} — Colour: ${colorLabel}, Size: ${size}`,
      initialMessage: `Hello JIMI Studio,\n\nI am enquiring about the ${product.name} in ${colorLabel}, Size ${size}. Please let me know about availability, release timing, and fit details.`,
    });
  };

  const openShortlistEnquiry = () => {
    const lines = shortlist
      .map((item) => {
        const p = products.find((prod) => prod.id === item.productId);
        if (!p) return null;
        const colorLabel =
          p.colors.find((c) => c.key === item.colorKey)?.label ?? item.colorKey;
        return `• ${p.name} (${colorLabel}, Size ${item.size} × ${item.quantity})`;
      })
      .filter(Boolean)
      .join('\n');

    setShortlistOpen(false);
    setEnquiryModalState({
      open: true,
      summary: lines || 'General Collection Enquiry',
      initialMessage: lines
        ? `Hello JIMI Studio,\n\nI would like to enquire about my shortlisted pieces:\n${lines}`
        : 'Hello JIMI Studio,\n\nI would like to enquire about upcoming collection pieces.',
    });
  };

  const handleSaveEnquiry = async (record: Omit<EnquiryRecord, 'id' | 'createdAt'>) => {
    await submitEnquiryToFirestore(record);
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterStatus('error');
      setNewsletterMsg('Please enter a valid email address.');
      return;
    }
    setNewsletterStatus('submitting');
    try {
      await submitNewsletterToFirestore(trimmed);
      setNewsletterInput('');
      setNewsletterStatus('success');
      setNewsletterMsg(
        'Welcome to Jimoh Inspires. You will receive JIMI lookbook previews and release notes.'
      );
    } catch {
      setNewsletterStatus('error');
      setNewsletterMsg('Unable to register right now. Please try again in a moment.');
    }
  };

  const handleSearchBarSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchBarOpen(false);
    setActiveView('showroom');
    setStageLayout('grid');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Protected Studio Admin Route
  if (activeView === 'admin') {
    return (
      <AdminStudio
        currentUser={currentUser}
        authReady={authReady}
        products={products}
        isCloudSeeded={isCloudSeeded}
        onExit={() => {
          if (window.location.hash === '#studio-admin') {
            window.history.replaceState(null, '', window.location.pathname);
          }
          setActiveView('showroom');
        }}
      />
    );
  }

  // Clean Grid Product Card (used in Grid View mode)
  const renderGridCard = (product: FashionProduct) => {
    const isWishlisted = wishlistIds.includes(product.id);
    const isCompared = compareIds.includes(product.id);
    const isJustAdded = quickAddedId === product.id;
    const shortlistQty = shortlist
      .filter((item) => item.productId === product.id)
      .reduce((sum, item) => sum + item.quantity, 0);
    const defaultSize: GarmentSize = product.sizes.includes('L')
      ? 'L'
      : product.sizes[0] ?? 'M';

    return (
      <article key={product.id} className="group flex flex-col">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-ink/10 bg-surface">
          <button
            type="button"
            onClick={() => openProductDetail(product)}
            className="block h-full w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <ProductMedia
              product={product}
              viewAngle={product.mediaMode === 'standard' ? 'front' : 'duo'}
              objectPosition="object-top"
            />
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={
              isWishlisted
                ? `Remove ${product.name} from wishlist`
                : `Save ${product.name} to wishlist`
            }
            aria-pressed={isWishlisted}
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-sm border border-ink/15 bg-canvas/95 text-ink transition-colors hover:border-ink cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-ink' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => handleQuickAddShortlist(product)}
            aria-label={`Quick-add ${product.name} to shortlist`}
            className={`absolute right-3 bottom-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border px-3 py-1.5 text-[11px] font-semibold shadow-xs backdrop-blur-xs transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              isJustAdded
                ? 'border-ink bg-ink text-canvas'
                : 'border-ink/20 bg-canvas/95 text-ink hover:border-ink hover:bg-ink hover:text-canvas'
            }`}
          >
            {isJustAdded ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {shortlistQty > 0 ? `Shortlist (${shortlistQty})` : 'Quick Add'}
                </span>
              </>
            )}
          </button>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">{product.category}</span>
          <span className="shrink-0">{product.collection}</span>
        </div>

        <h3 className="mt-1 text-base font-semibold tracking-tight text-ink">
          <button
            type="button"
            onClick={() => openProductDetail(product)}
            className="text-left hover:underline hover:underline-offset-4 cursor-pointer"
          >
            {product.name}
          </button>
        </h3>

        <div className="mt-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {product.colors.slice(0, 6).map((c) => (
              <span
                key={c.key}
                title={c.label}
                className="h-3 w-3 rounded-[2px] border border-ink/20"
                style={{ backgroundColor: c.swatchHex }}
              />
            ))}
            {product.colors.length > 6 && (
              <span className="text-[11px] text-muted">
                +{product.colors.length - 6}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              aria-pressed={isCompared}
              className={`text-xs font-medium whitespace-nowrap cursor-pointer ${
                isCompared ? 'font-semibold text-ink underline underline-offset-4' : 'text-muted hover:text-ink'
              }`}
            >
              {isCompared ? 'Compared' : '+ Compare'}
            </button>
            <button
              type="button"
              onClick={() => selectPieceInShowroom(product)}
              className="text-xs font-medium text-muted hover:text-ink whitespace-nowrap cursor-pointer"
            >
              Showroom
            </button>
            <button
              type="button"
              onClick={() => {
                addToShortlist(product, product.defaultColorKey, defaultSize);
                setShortlistOpen(true);
              }}
              className="text-xs font-semibold text-ink underline underline-offset-4 hover:text-muted whitespace-nowrap cursor-pointer"
            >
              + Shortlist
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div id="top" className="min-h-screen bg-canvas text-ink selection:bg-ink selection:text-canvas overflow-x-hidden">
      {/* Fixed Top Scroll Progress Indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2.5px] bg-ink/10"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left scale-x-0 bg-ink will-change-transform"
        />
      </div>

      {/* ==================================================================== */}
      {/* STICKY TOP NAVIGATION BAR (Clean 3-Zone Editorial Bar)               */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-10">
          {/* Zone 1: JIMI Brand Logo */}
          <button
            type="button"
            onClick={() => selectSegment('All', 'stage')}
            className="font-display text-2xl font-extrabold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            {BRAND_INFO.brandName}
          </button>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-muted"
          >
            <button
              type="button"
              onClick={() => selectSegment('All', 'stage')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer ${
                activeView === 'showroom' && activeSegment === 'All'
                  ? 'text-ink underline underline-offset-4'
                  : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => selectSegment('T-Shirts')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer ${
                activeSegment === 'T-Shirts' ? 'text-ink underline underline-offset-4' : ''
              }`}
            >
              T-Shirts
            </button>
            <button
              type="button"
              onClick={() => selectSegment('Hoodies')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer ${
                activeSegment === 'Hoodies' ? 'text-ink underline underline-offset-4' : ''
              }`}
            >
              Hoodies
            </button>
            <button
              type="button"
              onClick={() => selectSegment('Sweatshirts')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer ${
                activeSegment === 'Sweatshirts' ? 'text-ink underline underline-offset-4' : ''
              }`}
            >
              Sweatshirts
            </button>
            <button
              type="button"
              onClick={() => selectSegment('Trousers & Jeans')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer ${
                activeSegment === 'Trousers & Jeans'
                  ? 'text-ink underline underline-offset-4'
                  : ''
              }`}
            >
              Trousers
            </button>
            <button
              type="button"
              onClick={() => scrollToHomeSection('collections')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => scrollToHomeSection('about')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-ink hover:underline hover:underline-offset-4 cursor-pointer"
            >
              About
            </button>
          </nav>

          {/* Zone 3: Search, Wishlist, Shortlist Bag, Mobile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchBarOpen((v) => !v)}
              aria-label="Search pieces"
              aria-expanded={searchBarOpen}
              className="flex h-10 w-10 items-center justify-center rounded-sm text-ink transition-colors hover:bg-surface cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label={`Open wishlist (${wishlistIds.length} saved)`}
              className="relative flex h-10 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-surface cursor-pointer"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums">{wishlistIds.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setShortlistOpen(true)}
              aria-label={`Open saved collection shortlist (${shortlistTotalCount} items)`}
              className="inline-flex h-10 items-center gap-2 rounded-sm bg-ink px-3.5 text-xs font-semibold text-canvas transition-colors hover:bg-ink/85 cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Shortlist</span>
              <span className="font-mono tabular-nums">{shortlistTotalCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setAiConciergeOpen(true)}
              aria-label="Open AI Style Assistant"
              className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-ink/20 bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-ink cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span className="hidden md:inline">AI Stylist</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-sm border border-ink/15 text-ink lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Quick Search Bar */}
        {searchBarOpen && (
          <div className="border-t border-ink/10 bg-canvas px-4 py-3 sm:px-6 lg:px-10">
            <form
              onSubmit={handleSearchBarSubmit}
              className="mx-auto flex max-w-[1440px] items-center gap-2"
            >
              <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hoodies, sweatshirts, trousers, shorts, jackets, tees, colours..."
                className="min-h-[40px] flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[36px] rounded-xs bg-ink px-4 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
              >
                Show Grid
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchBarOpen(false);
                }}
                className="min-h-[36px] px-2 text-xs text-muted hover:text-ink cursor-pointer"
              >
                Close
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-ink/10 bg-canvas px-4 py-4 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-1.5 text-sm font-medium">
              {(
                [
                  { id: 'All', label: 'Home Showroom' },
                  { id: 'T-Shirts', label: 'T-Shirts' },
                  { id: 'Hoodies', label: 'Hoodies' },
                  { id: 'Sweatshirts', label: 'Sweatshirts' },
                  { id: 'Trousers & Jeans', label: 'Trousers & Jeans' },
                  { id: 'Shorts', label: 'Shorts' },
                  { id: 'Jackets & Outerwear', label: 'Outerwear' },
                  { id: 'Matching Sets', label: 'Matching Sets' },
                ] as const
              ).map((navItem) => (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => selectSegment(navItem.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xs px-3 text-left text-xs font-semibold cursor-pointer ${
                    activeSegment === navItem.id
                      ? 'bg-ink text-canvas'
                      : 'bg-surface text-ink'
                  }`}
                >
                  <span>{navItem.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-col border-t border-ink/10 pt-2 text-sm font-medium">
              <button
                type="button"
                onClick={() => scrollToHomeSection('collections')}
                className="flex min-h-[44px] items-center justify-between px-2 text-left text-ink hover:bg-surface cursor-pointer"
              >
                <span>Collections</span>
                <ArrowRight className="h-4 w-4 text-muted" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToHomeSection('lookbook')}
                className="flex min-h-[44px] items-center justify-between px-2 text-left text-ink hover:bg-surface cursor-pointer"
              >
                <span>Editorial Lookbook</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToHomeSection('about')}
                className="flex min-h-[44px] items-center justify-between px-2 text-left text-ink hover:bg-surface cursor-pointer"
              >
                <span>About JIMI &amp; Philosophy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSizeGuideOpen(true);
                }}
                className="flex min-h-[44px] items-center justify-between px-2 text-left text-ink hover:bg-surface cursor-pointer"
              >
                <span>Size Guide (XS–XXL)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setEnquiryModalState({
                    open: true,
                    summary: 'General Styling & Collection Enquiry — JIMI by Jimoh Inspires',
                    initialMessage: '',
                  });
                }}
                className="flex min-h-[44px] items-center justify-between px-2 text-left text-ink hover:bg-surface cursor-pointer"
              >
                <span>Contact / Enquire</span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* ==================================================================== */}
      {/* PRODUCT DETAIL VIEW                                                  */}
      {/* ==================================================================== */}
      {activeView === 'product' && activeDetailProduct && (
        <main>
          <ProductDetailView
            product={activeDetailProduct}
            allProducts={products}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            compareNotice={compareNotice}
            onBack={() => setActiveView('showroom')}
            onSelectProduct={openProductDetail}
            onAddToShortlist={addToShortlist}
            onToggleWishlist={toggleWishlist}
            onToggleCompare={toggleCompare}
            onOpenCompare={() => setCompareOpen(true)}
            onOpenSizeGuide={() => setSizeGuideOpen(true)}
            onOpenEnquiry={openPieceEnquiry}
          />
        </main>
      )}

      {/* ==================================================================== */}
      {/* MAIN INTERACTIVE SHOWROOM + EDITORIAL SECTIONS                       */}
      {/* ==================================================================== */}
      {activeView === 'showroom' && (
        <main>
          {/* CATEGORY & COLLECTION FILTER STRIP + STAGE/GRID SWITCHER */}
          <div className="border-b border-ink/10 bg-canvas">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
              <div
                role="tablist"
                aria-label="Browse fashion categories and collections"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
              >
                {SHOWROOM_SEGMENTS.map((seg) => {
                  const active = activeSegment === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => selectSegment(seg.id)}
                      className={`min-h-[34px] shrink-0 rounded-xs border px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'border-ink bg-ink text-canvas'
                          : 'border-ink/12 bg-surface text-muted hover:border-ink/35 hover:text-ink'
                      }`}
                    >
                      {seg.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                <span className="font-mono text-xs text-muted tabular-nums">
                  {segmentProducts.length} piece{segmentProducts.length === 1 ? '' : 's'}
                </span>

                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xs border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    compareIds.length > 0
                      ? 'border-ink bg-surface text-ink'
                      : 'border-ink/15 bg-canvas text-muted hover:border-ink/40 hover:text-ink'
                  }`}
                >
                  <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Compare ({compareIds.length}/3)</span>
                </button>

                <div
                  role="group"
                  aria-label="View layout"
                  className="inline-flex rounded-xs border border-ink/15 bg-surface p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setStageLayout('stage')}
                    aria-pressed={stageLayout === 'stage'}
                    className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-[2px] px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      stageLayout === 'stage'
                        ? 'bg-ink text-canvas'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                    <span>Showroom</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageLayout('grid')}
                    aria-pressed={stageLayout === 'grid'}
                    className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-[2px] px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      stageLayout === 'grid'
                        ? 'bg-ink text-canvas'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                    <span>All Grid</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* SHOWROOM STAGE MODE vs FULL GRID MODE */}
          {stageLayout === 'stage' && segmentProducts.length > 0 ? (
            <ShowroomStage
              products={segmentProducts}
              allProducts={products}
              activeProduct={activeStageProduct}
              wishlistIds={wishlistIds}
              compareIds={compareIds}
              compareNotice={compareNotice}
              onSelectProduct={(prod) => setSelectedProductId(prod.id)}
              onStepProduct={stepShowroomProduct}
              onOpenDetail={openProductDetail}
              onAddToShortlist={addToShortlist}
              onToggleWishlist={toggleWishlist}
              onToggleCompare={toggleCompare}
              onOpenCompare={() => setCompareOpen(true)}
              onOpenSizeGuide={() => setSizeGuideOpen(true)}
              onOpenEnquiry={openPieceEnquiry}
            />
          ) : (
            <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
              <div className="flex flex-col gap-4 border-b border-ink/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="text-xs font-medium text-muted">
                    {BRAND_INFO.brandName} · {BRAND_INFO.parentBrand}
                  </span>
                  <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                    {SHOWROOM_SEGMENTS.find((s) => s.id === activeSegment)?.label ||
                      'Collection'}
                  </h1>
                </div>

                <div className="flex items-center gap-2.5">
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[38px] rounded-xs border border-ink/20 px-3 text-xs font-medium text-ink hover:border-ink cursor-pointer"
                    >
                      Clear Search (“{searchQuery}”)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xs border border-ink/15 bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                  >
                    <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Size Guide</span>
                  </button>
                </div>
              </div>

              {segmentProducts.length === 0 ? (
                <div className="my-14 rounded-sm border border-ink/12 bg-surface p-12 text-center">
                  <p className="font-display text-lg font-bold text-ink">
                    No garments match your search
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Reset filters to browse the full JIMI digital showroom.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveSegment('All');
                    }}
                    className="mt-5 min-h-[40px] rounded-sm bg-ink px-5 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
                  >
                    Return to Full Collection
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {segmentProducts.map(renderGridCard)}
                </div>
              )}
            </section>
          )}

          {/* ================================================================ */}
          {/* SECTION 1: CURATED COLLECTIONS & CATEGORY SPOTLIGHTS             */}
          {/* ================================================================ */}
          <section id="collections" className="border-t border-ink/10 bg-canvas py-16 sm:py-24">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="text-xs font-medium text-muted">
                    Curated Disciplines · {BRAND_INFO.parentBrand}
                  </span>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                    Collections &amp; Categories
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {FASHION_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => selectSegment(mapCategoryToSegment(cat), 'stage')}
                      className="rounded-xs border border-ink/15 bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink cursor-pointer"
                    >
                      {cat.split(' & ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
                {COLLECTION_SPOTLIGHTS.map((spot) => {
                  const targetSeg: ShowroomSegment =
                    spot.collection === 'Smart Casual'
                      ? 'Smart Casual'
                      : spot.collection === 'Casual Wear'
                        ? 'Casualwear'
                        : spot.collection === 'Streetwear'
                          ? 'Streetwear'
                          : 'T-Shirts';
                  return (
                    <article
                      key={spot.id}
                      className="group overflow-hidden rounded-sm border border-ink/12 bg-surface"
                    >
                      <button
                        type="button"
                        onClick={() => selectSegment(targetSeg, 'stage')}
                        className="block w-full text-left cursor-pointer"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden bg-canvas">
                          <img
                            src={spot.image}
                            alt={spot.alt}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="flex items-end justify-between gap-4 p-6">
                          <div>
                            <div className="text-xs font-medium text-muted">
                              {spot.collection}
                            </div>
                            <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-ink">
                              {spot.title}
                            </h3>
                            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted sm:text-sm">
                              {spot.subtitle}
                            </p>
                          </div>
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-ink/20 bg-canvas text-ink transition-colors group-hover:bg-ink group-hover:text-canvas">
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ================================================================ */}
          {/* SECTION 2: EDITORIAL LOOKBOOK (FOUNDER + GLOBAL MODELS)          */}
          {/* ================================================================ */}
          <section id="lookbook" className="border-t border-ink/10 bg-surface py-16 sm:py-24">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="text-xs font-medium text-muted">
                    Editorial Lookbook · Global Cast &amp; Founder
                  </span>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                    Lookbook
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-muted">
                    Smart-casual tailoring, monochrome sets, and everyday oversized silhouettes styled across diverse models and our Founder &amp; CEO.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => selectSegment('All', 'grid')}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-ink underline underline-offset-4 hover:text-muted sm:self-auto cursor-pointer"
                >
                  <span>Browse Full Grid ({products.length} Pieces)</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {LOOKBOOK_ENTRIES.slice(1).map((entry) => (
                  <article
                    key={entry.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-sm border border-ink/12 bg-canvas"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveLookbookEntry(entry)}
                      className="relative block aspect-[3/4] w-full overflow-hidden bg-surface text-left cursor-pointer"
                    >
                      <img
                        src={entry.image}
                        alt={entry.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </button>
                    <div className="p-4">
                      <span className="text-[11px] font-medium text-muted">
                        {entry.collectionTag}
                      </span>
                      <h3 className="mt-0.5 font-display text-base font-bold text-ink">
                        {entry.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {entry.subtitle}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* ================================================================ */}
          {/* SECTION 3: ABOUT JIMI, OUR PHILOSOPHY & CONTACT / NEWSLETTER     */}
          {/* ================================================================ */}
          <section id="about" className="border-t border-ink/10 bg-canvas py-20 sm:py-28">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
                <div className="space-y-6 lg:col-span-7">
                  <div className="text-xs font-semibold tracking-wider uppercase text-muted">
                    About {BRAND_INFO.brandName} · A {BRAND_INFO.parentBrand} House
                  </div>
                  <h2 className="font-display text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-5xl text-balance">
                    {BRAND_INFO.aboutHeadline}
                  </h2>
                  <div className="space-y-4 text-sm leading-relaxed text-muted sm:text-base">
                    {BRAND_INFO.aboutParagraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>

                  {/* Our Philosophy */}
                  <div className="border-t border-ink/10 pt-6">
                    <h3 className="text-xs font-semibold tracking-wider uppercase text-ink">
                      Our Philosophy
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                      {BRAND_INFO.philosophyPillars.map((pillar) => (
                        <div
                          key={pillar.title}
                          className="rounded-xs border border-ink/10 bg-surface p-4"
                        >
                          <div className="font-semibold text-ink">{pillar.title}</div>
                          <p className="mt-1 leading-relaxed text-muted">{pillar.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="relative mx-auto aspect-[3/4] max-w-sm overflow-hidden rounded-sm border border-ink/12 bg-surface lg:max-w-none">
                    <img
                      src={STUDIO_MEDIA.ceoPortraitImage}
                      alt="Founder and CEO of JIMI and Jimoh Inspires wearing Espresso Brown oversized tee"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover object-top"
                    />
                    <div className="absolute right-3 bottom-3 left-3 rounded-xs border border-ink/15 bg-canvas/95 px-3 py-2 text-xs">
                      <span className="font-semibold text-ink">Founder &amp; CEO</span>
                      <span className="mx-1.5 text-muted" aria-hidden="true">·</span>
                      <span className="text-muted">{BRAND_INFO.parentBrand}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact / Private Lookbook Dispatch */}
              <div
                id="contact"
                className="mt-20 grid grid-cols-1 gap-8 rounded-sm border border-ink/12 bg-surface p-6 sm:p-10 lg:grid-cols-12 lg:items-center"
              >
                <div className="space-y-2 lg:col-span-6">
                  <span className="text-xs font-medium text-muted">
                    {BRAND_INFO.parentBrand} · Editorial Dispatch &amp; Enquiries
                  </span>
                  <h3 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                    {BRAND_INFO.newsletterHeadline}
                  </h3>
                  <p className="max-w-lg text-sm leading-relaxed text-muted">
                    {BRAND_INFO.newsletterCopy}
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEnquiryModalState({
                          open: true,
                          summary: 'General Styling & Collection Enquiry — JIMI by Jimoh Inspires',
                          initialMessage: '',
                        })
                      }
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xs border border-ink/20 bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Direct Studio Enquiry</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  {newsletterStatus === 'success' ? (
                    <div
                      role="status"
                      className="flex items-center gap-3 rounded-sm border border-ink/15 bg-canvas p-4 text-xs font-medium text-ink"
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{newsletterMsg}</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => void handleNewsletterSubmit(e)}
                      noValidate
                      className="flex flex-col gap-3 sm:flex-row"
                    >
                      <label htmlFor="newsletter-email" className="sr-only">
                        Email address
                      </label>
                      <input
                        id="newsletter-email"
                        type="email"
                        value={newsletterInput}
                        onChange={(e) => {
                          setNewsletterInput(e.target.value);
                          if (newsletterStatus === 'error') setNewsletterStatus('idle');
                        }}
                        placeholder="you@domain.com"
                        className="min-h-[48px] flex-1 rounded-sm border border-ink/20 bg-canvas px-4 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={newsletterStatus === 'submitting'}
                        className="min-h-[48px] rounded-sm bg-ink px-6 text-xs font-semibold tracking-wide text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
                      >
                        {newsletterStatus === 'submitting' ? 'Subscribing...' : 'Subscribe'}
                      </button>
                    </form>
                  )}

                  {newsletterStatus === 'error' && (
                    <p role="alert" className="mt-2 text-xs font-medium text-accent-hover">
                      {newsletterMsg}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ==================================================================== */}
      {/* PROFESSIONAL FOOTER                                                  */}
      {/* ==================================================================== */}
      <footer className="border-t border-ink/10 bg-surface py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="font-display text-2xl font-extrabold tracking-tight text-ink">
                {BRAND_INFO.brandName}
              </div>
              <p className="mt-1 text-xs font-medium text-muted">
                A {BRAND_INFO.parentBrand} Fashion Label
              </p>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-muted">
                Contemporary streetwear, tailored silhouettes, and everyday essentials designed around confidence, simplicity, and material quality.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-xs md:col-span-7 sm:grid-cols-3">
              <div className="space-y-2.5">
                <div className="font-semibold text-ink">Categories</div>
                {(
                  [
                    'T-Shirts',
                    'Hoodies',
                    'Sweatshirts',
                    'Trousers & Jeans',
                    'Shorts',
                    'Jackets & Outerwear',
                    'Matching Sets',
                  ] as const
                ).map((seg) => (
                  <button
                    key={seg}
                    type="button"
                    onClick={() => selectSegment(seg)}
                    className="block text-left text-muted hover:text-ink cursor-pointer"
                  >
                    {seg}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold text-ink">House</div>
                <button
                  type="button"
                  onClick={() => selectSegment('All', 'grid')}
                  className="block text-left text-muted hover:text-ink cursor-pointer"
                >
                  All Pieces Grid
                </button>
                <button
                  type="button"
                  onClick={() => scrollToHomeSection('collections')}
                  className="block text-left text-muted hover:text-ink cursor-pointer"
                >
                  Collections
                </button>
                <button
                  type="button"
                  onClick={() => scrollToHomeSection('lookbook')}
                  className="block text-left text-muted hover:text-ink cursor-pointer"
                >
                  Lookbook
                </button>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="block text-left text-muted hover:text-ink cursor-pointer"
                >
                  Size Guide (XS–XXL)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEnquiryModalState({
                      open: true,
                      summary: 'General Contact & Enquiry — JIMI / Jimoh Inspires',
                      initialMessage: '',
                    })
                  }
                  className="block text-left text-muted hover:text-ink cursor-pointer"
                >
                  Direct Enquiry
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold text-ink">Connect</div>
                <a
                  href={`mailto:${BRAND_INFO.contactEmail}`}
                  className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{BRAND_INFO.contactEmail}</span>
                </a>
                <a
                  href={BRAND_INFO.social.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-muted hover:text-ink"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={BRAND_INFO.social.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-muted hover:text-ink"
                >
                  <span>TikTok</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={BRAND_INFO.social.whatsappBaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp Studio</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6 text-xs text-muted">
            <span>© 2027 {BRAND_INFO.brandName} · {BRAND_INFO.parentBrand}. All rights reserved.</span>
            <button
              type="button"
              onClick={() => {
                window.location.hash = 'studio-admin';
                setActiveView('admin');
              }}
              aria-label="Owner Studio Access"
              className="text-[11px] text-muted/60 transition-colors hover:text-ink cursor-pointer"
            >
              Studio Access
            </button>
          </div>
        </div>
      </footer>

      {/* DRAWERS & MODALS */}
      <ShortlistDrawer
        open={shortlistOpen}
        items={shortlist}
        products={products}
        currentUser={currentUser}
        onSignIn={() => void signInWithGoogle().catch(() => {})}
        onSignOut={() => void signOutAccount().catch(() => {})}
        onClose={() => setShortlistOpen(false)}
        onUpdateQty={updateShortlistQty}
        onRemoveItem={removeShortlistItem}
        onClear={() => setShortlist([])}
        onSelectProduct={openProductDetail}
        onEnquireShortlist={openShortlistEnquiry}
      />

      <WishlistDrawer
        open={wishlistOpen}
        wishlistIds={wishlistIds}
        products={products}
        currentUser={currentUser}
        onSignIn={() => void signInWithGoogle().catch(() => {})}
        onSignOut={() => void signOutAccount().catch(() => {})}
        onClose={() => setWishlistOpen(false)}
        onToggleWishlist={toggleWishlist}
        onSelectProduct={openProductDetail}
      />

      <EnquiryModal
        open={enquiryModalState.open}
        initialSummary={enquiryModalState.summary}
        initialMessage={enquiryModalState.initialMessage}
        onClose={() => setEnquiryModalState((prev) => ({ ...prev, open: false }))}
        onSubmitEnquiry={handleSaveEnquiry}
      />

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
      />

      <LookbookModal
        entry={activeLookbookEntry}
        products={products}
        onClose={() => setActiveLookbookEntry(null)}
        onSelectProduct={openProductDetail}
      />

      <CompareModal
        open={compareOpen}
        compareIds={compareIds}
        allProducts={products}
        onClose={() => setCompareOpen(false)}
        onAddCompare={addCompareId}
        onRemoveCompare={removeCompareId}
        onClearCompare={clearCompare}
        onSelectProduct={openProductDetail}
        onAddToShortlist={addToShortlist}
      />

      <AiConciergeModal
        open={aiConciergeOpen}
        onClose={() => setAiConciergeOpen(false)}
        products={products}
        onSelectProduct={openProductDetail}
      />
    </div>
  );
}
