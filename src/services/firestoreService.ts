import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  EnquiryRecord,
  FashionProduct,
  ProductReview,
  ShortlistItem,
} from '../types';

function clampStr(val: string | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `item-${Date.now()}`;
}

function toFirestoreProductPayload(
  product: FashionProduct,
  existingCreatedAt?: Timestamp
): Record<string, unknown> {
  const id = sanitizeId(product.id);
  const colors = product.colors.slice(0, 15).map((c) => ({
    key: sanitizeId(c.key).slice(0, 64),
    label: clampStr(c.label, 64) || 'Standard',
    swatchHex: clampStr(c.swatchHex, 16) || '#18191D',
  }));

  const allowedSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
  const sizes = product.sizes
    .filter((s) => allowedSizes.includes(s))
    .slice(0, 6);

  const payload: Record<string, unknown> = {
    id,
    name: clampStr(product.name, 160) || 'Untitled Garment',
    category: product.category,
    collection: product.collection,
    description: clampStr(product.description, 2000),
    material: clampStr(product.material, 400),
    fitNotes: clampStr(product.fitNotes, 400),
    careInstructions: clampStr(product.careInstructions, 400),
    colors:
      colors.length > 0
        ? colors
        : [{ key: 'black', label: 'Jet Black', swatchHex: '#18191D' }],
    defaultColorKey: clampStr(product.defaultColorKey, 64) || 'black',
    sizes: sizes.length > 0 ? sizes : ['M', 'L'],
    featured: Boolean(product.featured),
    newArrival: Boolean(product.newArrival),
    popularStyle: Boolean(product.popularStyle),
    mediaMode: product.mediaMode,
    frontImage: (product.frontImage ?? '').slice(0, 600000),
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (product.backImage) {
    payload.backImage = product.backImage.slice(0, 600000);
  }
  if (product.turnVideoUrl) {
    payload.turnVideoUrl = product.turnVideoUrl.slice(0, 500);
  }
  if (typeof product.keepOriginalColor === 'boolean') {
    payload.keepOriginalColor = product.keepOriginalColor;
  }
  if (typeof product.plainCol === 'number') {
    payload.plainCol = Math.min(10, Math.max(0, product.plainCol));
  }
  if (typeof product.plainRow === 'number') {
    payload.plainRow = Math.min(10, Math.max(0, product.plainRow));
  }
  if (product.plainHighResSrc) {
    payload.plainHighResSrc = product.plainHighResSrc.slice(0, 500);
  }
  if (product.plainDyeHex) {
    payload.plainDyeHex = product.plainDyeHex.slice(0, 16);
  }
  if (product.fabricHex) {
    payload.fabricHex = product.fabricHex.slice(0, 16);
  }
  if (typeof product.soldOut === 'boolean') {
    payload.soldOut = product.soldOut;
  }

  return payload;
}

export function subscribeCatalog(
  onCatalog: (products: FashionProduct[]) => void,
  onSyncError?: (err: unknown) => void
): Unsubscribe {
  const path = 'products';
  const ref = collection(db, path);
  return onSnapshot(
    ref,
    (snapshot) => {
      const items: FashionProduct[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          name: String(data.name ?? ''),
          category: data.category,
          collection: data.collection,
          description: String(data.description ?? ''),
          material: String(data.material ?? ''),
          fitNotes: String(data.fitNotes ?? ''),
          careInstructions: String(data.careInstructions ?? ''),
          colors: Array.isArray(data.colors) ? data.colors : [],
          defaultColorKey: String(data.defaultColorKey ?? 'black'),
          sizes: Array.isArray(data.sizes) ? data.sizes : ['M', 'L'],
          featured: Boolean(data.featured),
          newArrival: Boolean(data.newArrival),
          popularStyle: Boolean(data.popularStyle),
          mediaMode: data.mediaMode ?? 'standard',
          frontImage: String(data.frontImage ?? ''),
          backImage: data.backImage ? String(data.backImage) : undefined,
          turnVideoUrl: data.turnVideoUrl ? String(data.turnVideoUrl) : undefined,
          keepOriginalColor:
            typeof data.keepOriginalColor === 'boolean'
              ? data.keepOriginalColor
              : undefined,
          plainCol: typeof data.plainCol === 'number' ? data.plainCol : undefined,
          plainRow: typeof data.plainRow === 'number' ? data.plainRow : undefined,
          plainHighResSrc: data.plainHighResSrc
            ? String(data.plainHighResSrc)
            : undefined,
          plainDyeHex: data.plainDyeHex ? String(data.plainDyeHex) : undefined,
          fabricHex: data.fabricHex ? String(data.fabricHex) : undefined,
        } as FashionProduct;
      });
      onCatalog(items);
    },
    (error) => {
      if (onSyncError) onSyncError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveProductToFirestore(product: FashionProduct): Promise<void> {
  const id = sanitizeId(product.id);
  const docPath = `products/${id}`;
  const docRef = doc(db, 'products', id);
  try {
    const snap = await getDoc(docRef);
    const existingCreatedAt = snap.exists()
      ? (snap.data().createdAt as Timestamp | undefined)
      : undefined;
    const payload = toFirestoreProductPayload({ ...product, id }, existingCreatedAt);
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const id = sanitizeId(productId);
  const docPath = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function seedCatalogToFirestore(
  catalog: FashionProduct[]
): Promise<void> {
  const path = 'products';
  try {
    const existingSnap = await getDocs(collection(db, 'products'));
    const existingCreatedMap = new Map<string, Timestamp>();
    existingSnap.docs.forEach((d) => {
      const ts = d.data().createdAt as Timestamp | undefined;
      if (ts) existingCreatedMap.set(d.id, ts);
    });

    // Batch in chunks of 20 to stay well within Firestore batch size limits
    for (let i = 0; i < catalog.length; i += 20) {
      const batch = writeBatch(db);
      const slice = catalog.slice(i, i + 20);
      slice.forEach((product) => {
        const id = sanitizeId(product.id);
        const docRef = doc(db, 'products', id);
        const payload = toFirestoreProductPayload(
          { ...product, id },
          existingCreatedMap.get(id)
        );
        batch.set(docRef, payload);
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitEnquiryToFirestore(
  record: Omit<EnquiryRecord, 'id' | 'createdAt'>
): Promise<string> {
  const id = sanitizeId(`enq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `enquiries/${id}`;
  const payload: Record<string, unknown> = {
    customerName: clampStr(record.customerName, 120) || 'Visitor',
    customerEmail: clampStr(record.customerEmail, 160),
    message: clampStr(record.message, 1500) || 'Collection enquiry',
    itemsSummary: clampStr(record.itemsSummary, 2000) || 'General',
    createdAt: serverTimestamp(),
  };

  if (record.customerPhone && record.customerPhone.trim()) {
    payload.customerPhone = clampStr(record.customerPhone, 40);
  }
  if (record.giftMessage && record.giftMessage.trim()) {
    payload.giftMessage = clampStr(record.giftMessage, 1000);
  }

  try {
    await setDoc(doc(db, 'enquiries', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function submitRestockWaitlistToFirestore(
  productId: string,
  email: string
): Promise<void> {
  const id = sanitizeId(`restock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `restockWaitlist/${id}`;
  try {
    await setDoc(doc(db, 'restockWaitlist', id), {
      productId: sanitizeId(productId),
      email: clampStr(email.toLowerCase(), 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function submitNewsletterToFirestore(email: string): Promise<void> {
  const id = sanitizeId(`sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `newsletter/${id}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      email: clampStr(email.toLowerCase(), 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export function subscribeAdminEnquiries(
  onEnquiries: (records: EnquiryRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'enquiries';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: EnquiryRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          customerName: String(data.customerName ?? ''),
          customerEmail: String(data.customerEmail ?? ''),
          customerPhone: data.customerPhone ? String(data.customerPhone) : undefined,
          message: String(data.message ?? ''),
          giftMessage: data.giftMessage ? String(data.giftMessage) : undefined,
          itemsSummary: String(data.itemsSummary ?? ''),
          createdAt: ts ? ts.toDate().toISOString() : new Date().toISOString(),
        };
      });
      onEnquiries(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminNewsletter(
  onSubscribers: (emails: string[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'newsletter';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const emails = snap.docs
        .map((d) => String(d.data().email ?? ''))
        .filter(Boolean);
      onSubscribers(emails);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveUserWardrobeToFirestore(
  userId: string,
  wishlistIds: string[],
  shortlist: ShortlistItem[]
): Promise<void> {
  const uid = sanitizeId(userId);
  const docPath = `users/${uid}/private/wardrobe`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'wardrobe'), {
      wishlistIds: wishlistIds.slice(0, 50).map((w) => clampStr(w, 128)),
      shortlist: shortlist.slice(0, 50).map((s) => ({
        productId: clampStr(s.productId, 128),
        colorKey: clampStr(s.colorKey, 64),
        size: s.size,
        quantity: Math.min(10, Math.max(1, Number(s.quantity) || 1)),
      })),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function loadUserWardrobeFromFirestore(userId: string): Promise<{
  wishlistIds: string[];
  shortlist: ShortlistItem[];
} | null> {
  const uid = sanitizeId(userId);
  const docPath = `users/${uid}/private/wardrobe`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'wardrobe'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      wishlistIds: Array.isArray(data.wishlistIds) ? data.wishlistIds : [],
      shortlist: Array.isArray(data.shortlist) ? data.shortlist : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function checkAdminMembership(uid: string): Promise<boolean> {
  const cleanUid = sanitizeId(uid);
  const docPath = `admins/${cleanUid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', cleanUid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface ProductReviewInput {
  productId: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  fitFeedback: 'True to Size' | 'Oversized Drape' | 'Slightly Generous';
}

export async function submitProductReviewToFirestore(
  review: ProductReviewInput
): Promise<string> {
  const id = sanitizeId(`rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const docPath = `productReviews/${id}`;
  try {
    await setDoc(doc(db, 'productReviews', id), {
      productId: sanitizeId(review.productId),
      customerName: clampStr(review.customerName, 120) || 'Verified Client',
      rating: Math.min(5, Math.max(1, review.rating)),
      title: clampStr(review.title, 160) || 'Exceptional quality',
      comment: clampStr(review.comment, 1500),
      fitFeedback: review.fitFeedback || 'Oversized Drape',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export function subscribeProductReviews(
  productId: string,
  onReviews: (reviews: ProductReview[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'productReviews';
  const q = query(
    collection(db, path),
    where('productId', '==', sanitizeId(productId))
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ProductReview[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          productId: String(data.productId ?? ''),
          customerName: String(data.customerName ?? 'Verified Client'),
          rating: Number(data.rating ?? 5),
          title: String(data.title ?? ''),
          comment: String(data.comment ?? ''),
          fitFeedback: (data.fitFeedback as any) ?? 'Oversized Drape',
          createdAt: ts ? ts.toDate().toISOString() : new Date().toISOString(),
        };
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onReviews(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
