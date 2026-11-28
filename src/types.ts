export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type FashionCategory =
  | 'T-Shirts & Oversized Shirts'
  | 'Hoodies & Sweatshirts'
  | 'Trousers & Jeans'
  | 'Shorts'
  | 'Jackets & Outerwear'
  | 'Matching Outfits & Sets';

export type StyleCollection =
  | 'Streetwear'
  | 'Casual Wear'
  | 'Smart Casual'
  | 'Monochrome Essentials'
  | 'Signature Logo Line';

export interface GarmentColor {
  key: string;
  label: string;
  swatchHex: string;
}

export type MediaRenderMode =
  | 'branded-tee'
  | 'plain-tee'
  | 'studio-pair'
  | 'standard';

export interface FashionProduct {
  id: string;
  name: string;
  category: FashionCategory;
  collection: StyleCollection;
  description: string;
  material: string;
  fitNotes: string;
  careInstructions: string;
  colors: GarmentColor[];
  defaultColorKey: string;
  sizes: GarmentSize[];
  featured: boolean;
  newArrival: boolean;
  popularStyle: boolean;
  mediaMode: MediaRenderMode;
  frontImage: string;
  backImage?: string;
  turnVideoUrl?: string;
  // Used for preserved JIMI Drop 01 studio recoloring & plain sheet slicing
  keepOriginalColor?: boolean;
  plainCol?: number;
  plainRow?: number;
  plainHighResSrc?: string;
  plainDyeHex?: string;
  fabricHex?: string;
  soldOut?: boolean;
}

export interface ShortlistItem {
  productId: string;
  colorKey: string;
  size: GarmentSize;
  quantity: number;
}

export interface EnquiryRecord {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  message: string;
  giftMessage?: string;
  itemsSummary: string;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  fitFeedback: 'True to Size' | 'Oversized Drape' | 'Slightly Generous';
  createdAt: string;
}

export interface LookbookEntry {
  id: string;
  title: string;
  subtitle: string;
  collectionTag: string;
  image: string;
  alt: string;
  featuredProductIds: string[];
  aspect: 'wide' | 'portrait';
}

export interface CollectionSpotlight {
  id: string;
  title: string;
  collection: StyleCollection;
  subtitle: string;
  image: string;
  alt: string;
  targetCategory?: FashionCategory;
}
