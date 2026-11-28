import campaignHeroImg from '../assets/images/jimi_campaign_hero_1795821722050.jpg';
import hoodieStudioImg from '../assets/images/jimi_hoodie_studio_1795821723214.jpg';
import sweatshirtStudioImg from '../assets/images/jimi_sweatshirt_studio_1795824626827.jpg';
import trousersStudioImg from '../assets/images/jimi_trousers_studio_1795821723579.jpg';
import denimStudioImg from '../assets/images/jimi_denim_studio_1795824628251.jpg';
import shortsStudioImg from '../assets/images/jimi_shorts_studio_1795824627629.jpg';
import jacketStudioImg from '../assets/images/jimi_jacket_studio_1795821723214.jpg';
import matchingSetImg from '../assets/images/jimi_matching_set_studio_1795821724879.jpg';
import smartCasualImg from '../assets/images/jimi_smart_casual_editorial_1795821725207.jpg';
import heroEditorialImg from '../assets/images/jimi_hero_editorial_1795734201686.jpg';
import lookbookGroupImg from '../assets/images/jimi_lookbook_group_1795736909180.jpg';
import lookbookWhiteImg from '../assets/images/jimi_lookbook_white_models_1795736910319.jpg';
import lookbookAfricanImg from '../assets/images/jimi_lookbook_african_models_1795736910406.jpg';

import {
  CollectionSpotlight,
  FashionCategory,
  FashionProduct,
  GarmentColor,
  GarmentSize,
  LookbookEntry,
  StyleCollection,
} from '../types';

export const ALL_SIZES: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const FASHION_CATEGORIES: FashionCategory[] = [
  'T-Shirts & Oversized Shirts',
  'Hoodies & Sweatshirts',
  'Trousers & Jeans',
  'Shorts',
  'Jackets & Outerwear',
  'Matching Outfits & Sets',
];

export const STYLE_COLLECTIONS: StyleCollection[] = [
  'Streetwear',
  'Casual Wear',
  'Smart Casual',
  'Monochrome Essentials',
  'Signature Logo Line',
];

export const STUDIO_MEDIA = {
  campaignHero: campaignHeroImg,
  heroEditorial: heroEditorialImg,
  smartCasualEditorial: smartCasualImg,
  matchingSetEditorial: matchingSetImg,
  brandedReferenceImage: '/assets/aistudio/image_4f5fa25e.png',
  plainSheetImage: '/assets/aistudio/Screenshot_2026-11-12_024309_1d945cce.png',
  plainBrownHighResImage: '/assets/aistudio/Brown_Oversized_T-Shirt_Mockup_Views_f7fe6477.png',
  teaserVideoUrl: '/assets/aistudio/jimi_drop01_teaser_v2__1__13c278b1.mp4',
  brandedTurnVideoUrl: '/assets/aistudio/jimi_red_tee_3d_turn_1a3784c2.mp4',
  plainTurnVideoUrl: '/assets/aistudio/jimi_plain_tees_3d_turn_eee04fad.mp4',
  ceoPortraitImage: '/assets/aistudio/JIMI_CEO_Outdoor_Selfie_fcf6af32.png',
};

export const BRAND_INFO = {
  brandName: 'JIMI',
  parentBrand: 'Jimoh Inspires',
  tagline: 'Soft. Oversized. Yours.',
  heroEyebrow: 'JIMOH INSPIRES · CONTEMPORARY FASHION HOUSE',
  heroTitle: 'Confidence in Form. Simplicity in Motion.',
  heroSubtitle:
    'Contemporary streetwear, tailored silhouettes, and elevated everyday essentials—crafted by JIMI under the creative direction of Jimoh Inspires.',
  contactEmail: 'jimohm028@gmail.com',
  whatsappNumber: '2348000000000',
  social: {
    instagramUrl: 'https://instagram.com/jimi.wear',
    tiktokUrl: 'https://tiktok.com/@jimi.wear',
    whatsappBaseUrl: 'https://wa.me/2348000000000',
  },
  aboutHeadline: 'Built for everyday confidence—crafted without noise.',
  aboutParagraphs: [
    'JIMI is the flagship contemporary fashion label by parent house Jimoh Inspires. Every silhouette is designed around confidence, quiet simplicity, enduring material quality, creative precision, and personal individuality.',
    'From 280gsm combed cotton oversized tees and 420gsm French terry hoodies and crewneck sweatshirts to pleated tailored trousers, selvedge denim, workwear jackets, and monochrome sets, each piece moves effortlessly between streetwear, casual wear, and smart-casual dressing.',
  ],
  philosophyPillars: [
    {
      title: 'Confidence',
      detail: 'Clean architectural silhouettes proportioned for effortless everyday presence.',
    },
    {
      title: 'Simplicity',
      detail: 'Restrained visual noise where fabric weight and drape do all the talking.',
    },
    {
      title: 'Material Quality',
      detail: 'Heavyweight 280–420gsm combed cottons, wool blends, and washed cotton canvas.',
    },
    {
      title: 'Individuality',
      detail: 'Curated colourways ranging from quiet monochrome neutrals to bold signature dyes.',
    },
  ],
  newsletterHeadline: 'Private Lookbooks & Future Releases',
  newsletterCopy:
    'Join the Jimoh Inspires journal for early previews, seasonal campaign notes, and release dates as JIMI prepares for retail launch.',
  defaultStudioPasscode: 'JIMI2027',
  sizeGuideNote:
    'Architectural dropped-shoulder and relaxed tailored proportions across XS to XXL. Take your standard size for an intentional contemporary drape.',
  sizeGuide: [
    { size: 'XS' as GarmentSize, chestIn: 42, lengthIn: 26.5, shoulderIn: 20.5, waistIn: 28 },
    { size: 'S' as GarmentSize, chestIn: 44, lengthIn: 27.5, shoulderIn: 21.5, waistIn: 30 },
    { size: 'M' as GarmentSize, chestIn: 46, lengthIn: 28.5, shoulderIn: 22.5, waistIn: 32 },
    { size: 'L' as GarmentSize, chestIn: 48, lengthIn: 29.5, shoulderIn: 23.5, waistIn: 34 },
    { size: 'XL' as GarmentSize, chestIn: 51, lengthIn: 30.5, shoulderIn: 24.5, waistIn: 36 },
    { size: 'XXL' as GarmentSize, chestIn: 54, lengthIn: 31.5, shoulderIn: 25.5, waistIn: 38 },
  ],
};

export const COLLECTION_SPOTLIGHTS: CollectionSpotlight[] = [
  {
    id: 'spotlight-streetwear',
    title: 'Streetwear Silhouettes',
    collection: 'Streetwear',
    subtitle: 'Heavyweight 280gsm oversized tees, 420gsm hoodies, and structured canvas outerwear.',
    image: lookbookGroupImg,
    alt: 'Models wearing JIMI oversized streetwear tees in six bold and neutral colorways',
    targetCategory: 'T-Shirts & Oversized Shirts',
  },
  {
    id: 'spotlight-smart-casual',
    title: 'Smart Casual Tailoring',
    collection: 'Smart Casual',
    subtitle: 'Relaxed wool-blend blazers layered over crisp cotton tees and wide-leg pleated trousers.',
    image: smartCasualImg,
    alt: 'Models styled in JIMI smart casual tailored blazers, chalk white tees, and pleated trousers',
    targetCategory: 'Trousers & Jeans',
  },
  {
    id: 'spotlight-sets',
    title: 'Matching Outfits & Sets',
    collection: 'Casual Wear',
    subtitle: 'Effortless monochrome overshirt sets and relaxed tailoring for warm-weather city wear.',
    image: matchingSetImg,
    alt: 'Model wearing JIMI desert sand matching overshirt and pleated shorts set',
    targetCategory: 'Matching Outfits & Sets',
  },
  {
    id: 'spotlight-essentials',
    title: 'Monochrome Essentials',
    collection: 'Monochrome Essentials',
    subtitle: 'Unbranded solid cuts in Chalk White, Jet Black, Navy, Olive, and Desert Sand.',
    image: heroEditorialImg,
    alt: 'Editorial portrait showcasing JIMI monochrome minimalist essentials',
    targetCategory: 'T-Shirts & Oversized Shirts',
  },
];

export const LOOKBOOK_ENTRIES: LookbookEntry[] = [
  {
    id: 'campaign-steps',
    title: 'Season One · Architectural Form',
    subtitle: 'Full house cast across tailored suits, wide trousers, and layered outerwear.',
    collectionTag: 'Jimoh Inspires Campaign',
    image: campaignHeroImg,
    alt: 'Diverse international cast wearing JIMI minimalist black, sand, and white tailored streetwear',
    featuredProductIds: ['trousers-pleated-charcoal', 'jacket-workwear-espresso', 'branded-black'],
    aspect: 'wide',
  },
  {
    id: 'ceo-outdoor',
    title: 'Founder & CEO · Daily Uniform',
    subtitle: 'Real-world wearability in Espresso Brown with the tonal JIMI chest mark.',
    collectionTag: 'Founder & CEO',
    image: '/assets/aistudio/JIMI_CEO_Outdoor_Selfie_fcf6af32.png',
    alt: 'JIMI Founder and CEO wearing the Espresso Brown oversized JIMI t-shirt outdoors',
    featuredProductIds: ['branded-brown', 'plain-brown'],
    aspect: 'portrait',
  },
  {
    id: 'white-models',
    title: 'Gallery Fit · Purple & Lilac',
    subtitle: 'Oversized streetwear pairings in Royal Purple and Soft Lilac.',
    collectionTag: 'Streetwear',
    image: lookbookWhiteImg,
    alt: 'Models wearing Royal Purple and Soft Lilac oversized JIMI t-shirts in a daylight studio',
    featuredProductIds: ['branded-purple', 'branded-lilac'],
    aspect: 'portrait',
  },
  {
    id: 'african-models',
    title: 'Courtyard Fit · Pink & Red',
    subtitle: 'Statement color expression in Fuchsia Pink and Crimson Red.',
    collectionTag: 'Signature Logo Line',
    image: lookbookAfricanImg,
    alt: 'Models wearing Fuchsia Pink and Crimson Red oversized JIMI t-shirts in an outdoor courtyard',
    featuredProductIds: ['branded-pink', 'branded-red'],
    aspect: 'portrait',
  },
];

const TEE_PALETTE_SPECS: Array<{
  colorKey: string;
  label: string;
  swatchHex: string;
  fabricHex: string;
  keepOriginalColor?: boolean;
  plainCol: number;
  plainRow: number;
  plainHighResSrc?: string;
  plainDyeHex?: string;
  note: string;
  featured?: boolean;
}> = [
  {
    colorKey: 'black',
    label: 'Jet Black',
    swatchHex: '#18191D',
    fabricHex: '#2B2D32',
    plainCol: 0,
    plainRow: 0,
    plainDyeHex: '#26282D',
    note: 'Deep washed-black cotton designed as an everyday architectural staple.',
    featured: true,
  },
  {
    colorKey: 'white',
    label: 'Chalk White',
    swatchHex: '#F2F0EB',
    fabricHex: '#ECEAE4',
    plainCol: 0,
    plainRow: 0,
    plainDyeHex: '#ECEAE4',
    note: 'Crisp warm chalk-white jersey ideal for layered smart-casual tailoring.',
    featured: true,
  },
  {
    colorKey: 'brown',
    label: 'Espresso Brown',
    swatchHex: '#684330',
    fabricHex: '#724934',
    plainCol: 2,
    plainRow: 0,
    plainHighResSrc: STUDIO_MEDIA.plainBrownHighResImage,
    note: 'Rich cocoa-umber dye—the Founder & CEO signature shade.',
    featured: true,
  },
  {
    colorKey: 'red',
    label: 'Crimson Red',
    swatchHex: '#C61C29',
    fabricHex: '#C61C29',
    keepOriginalColor: true,
    plainCol: 0,
    plainRow: 0,
    note: 'Saturated crimson cotton balanced by dropped shoulders and a thick ribbed neck.',
    featured: true,
  },
  {
    colorKey: 'navy',
    label: 'Midnight Navy',
    swatchHex: '#1D2C4D',
    fabricHex: '#23365E',
    plainCol: 0,
    plainRow: 0,
    plainDyeHex: '#23365E',
    note: 'Deep maritime navy cut that pairs effortlessly with tailored charcoal trousers.',
  },
  {
    colorKey: 'olive',
    label: 'Army Olive',
    swatchHex: '#4B573C',
    fabricHex: '#526142',
    plainCol: 0,
    plainRow: 0,
    plainDyeHex: '#526142',
    note: 'Muted earth-olive dye grounded in utilitarian streetwear tones.',
  },
  {
    colorKey: 'sand',
    label: 'Desert Sand',
    swatchHex: '#D6B488',
    fabricHex: '#DCBB90',
    plainCol: 2,
    plainRow: 1,
    note: 'Warm neutral camel-sand fabric for clean tonal layering.',
  },
  {
    colorKey: 'purple',
    label: 'Royal Purple',
    swatchHex: '#4F249E',
    fabricHex: '#5A2BB8',
    plainCol: 1,
    plainRow: 0,
    note: 'Indigo-violet garment dye offering bold depth without sacrificing clean structure.',
  },
  {
    colorKey: 'pink',
    label: 'Fuchsia Pink',
    swatchHex: '#DF1D74',
    fabricHex: '#E4237D',
    plainCol: 0,
    plainRow: 1,
    note: 'Expressive vibrant magenta jersey tailored in our signature boxy block.',
  },
  {
    colorKey: 'lilac',
    label: 'Soft Lilac',
    swatchHex: '#AD86A8',
    fabricHex: '#BD96B9',
    plainCol: 1,
    plainRow: 1,
    note: 'Refined muted mauve-lilac tone with soft brushed cotton handfeel.',
  },
];

const SHARED_TEE_COLORS: GarmentColor[] = TEE_PALETTE_SPECS.map((c) => ({
  key: c.colorKey,
  label: c.label,
  swatchHex: c.swatchHex,
}));

const BRANDED_TEES: FashionProduct[] = TEE_PALETTE_SPECS.map((spec) => ({
  id: `branded-${spec.colorKey}`,
  name: `JIMI Signature Logo Tee — ${spec.label}`,
  category: 'T-Shirts & Oversized Shirts',
  collection: 'Signature Logo Line',
  description: `Heavyweight 280gsm combed cotton oversized t-shirt featuring a thick ribbed crew collar, dropped shoulders, and crisp tonal-black JIMI chest mark. ${spec.note}`,
  material: '100% Combed Ring-Spun Cotton · 280 GSM Heavyweight Jersey',
  fitNotes: 'Boxy oversized drape with dropped shoulder seams and structured hem.',
  careInstructions: 'Machine wash cold inside-out. Lay flat or hang dry in shade.',
  colors: SHARED_TEE_COLORS,
  defaultColorKey: spec.colorKey,
  sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  featured: Boolean(spec.featured),
  newArrival: spec.colorKey === 'black' || spec.colorKey === 'red',
  popularStyle: spec.colorKey === 'brown' || spec.colorKey === 'black' || spec.colorKey === 'white',
  mediaMode: 'branded-tee',
  frontImage: STUDIO_MEDIA.brandedReferenceImage,
  turnVideoUrl: STUDIO_MEDIA.brandedTurnVideoUrl,
  keepOriginalColor: spec.keepOriginalColor,
  fabricHex: spec.fabricHex,
}));

const PLAIN_TEES: FashionProduct[] = TEE_PALETTE_SPECS.map((spec) => ({
  id: `plain-${spec.colorKey}`,
  name: `JIMI Monochrome Plain Tee — ${spec.label}`,
  category: 'T-Shirts & Oversized Shirts',
  collection: 'Monochrome Essentials',
  description: `Pure, unbranded minimalist oversized t-shirt cut from dense 280gsm cotton with zero exterior logos—engineered for effortless daily rotation or blazer layering. ${spec.note}`,
  material: '100% Combed Ring-Spun Cotton · 280 GSM Pre-Shrunk Jersey',
  fitNotes: 'Relaxed architectural cut with wide sleeves and high-ribbed collar.',
  careInstructions: 'Cold gentle wash with similar shades. Steam on low.',
  colors: SHARED_TEE_COLORS,
  defaultColorKey: spec.colorKey,
  sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  featured: spec.colorKey === 'white' || spec.colorKey === 'sand',
  newArrival: spec.colorKey === 'white' || spec.colorKey === 'navy',
  popularStyle: spec.colorKey === 'white' || spec.colorKey === 'sand',
  mediaMode: 'plain-tee',
  frontImage: STUDIO_MEDIA.plainSheetImage,
  turnVideoUrl: STUDIO_MEDIA.plainTurnVideoUrl,
  plainCol: spec.plainCol,
  plainRow: spec.plainRow,
  plainHighResSrc: spec.plainHighResSrc,
  plainDyeHex: spec.plainDyeHex,
  fabricHex: spec.fabricHex,
}));

const EXPANDED_WEARABLES: FashionProduct[] = [
  {
    id: 'hoodie-boxy-charcoal',
    name: 'JIMI 420gsm Boxy Hoodie — Washed Charcoal',
    category: 'Hoodies & Sweatshirts',
    collection: 'Streetwear',
    description:
      'Cut from substantial 420gsm French terry fleece with a double-lined structured hood, dropped shoulders, and clean tonal kangaroo pocket—built to hold architectural shape all day.',
    material: '100% Heavyweight Organic Cotton French Terry · 420 GSM',
    fitNotes: 'Slightly cropped boxy torso with generous sleeve volume.',
    careInstructions: 'Cold wash gentle cycle. Dry flat away from direct heat.',
    colors: [
      { key: 'charcoal', label: 'Washed Charcoal', swatchHex: '#252629' },
      { key: 'black', label: 'Jet Black', swatchHex: '#151619' },
      { key: 'espresso', label: 'Espresso Brown', swatchHex: '#5A3B2B' },
      { key: 'olive', label: 'Army Olive', swatchHex: '#4B573C' },
      { key: 'sand', label: 'Desert Sand', swatchHex: '#CBB18D' },
    ],
    defaultColorKey: 'charcoal',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: true,
    newArrival: true,
    popularStyle: true,
    mediaMode: 'studio-pair',
    frontImage: hoodieStudioImg,
  },
  {
    id: 'sweatshirt-crewneck-stone',
    name: 'JIMI 420gsm Crewneck Sweatshirt — Heather Stone',
    category: 'Hoodies & Sweatshirts',
    collection: 'Monochrome Essentials',
    description:
      'Heavyweight dropped-shoulder crewneck sweatshirt in brushed 420gsm loopback cotton with dense ribbed collar, cuffs, and waistband for clean everyday layering.',
    material: '100% Combed Heavyweight Loopback Cotton · 420 GSM',
    fitNotes: 'Relaxed dropped-shoulder silhouette with structured ribbed hem.',
    careInstructions: 'Machine wash cold gentle cycle. Lay flat to dry.',
    colors: [
      { key: 'stone', label: 'Heather Stone', swatchHex: '#ABA69E' },
      { key: 'black', label: 'Jet Black', swatchHex: '#18191D' },
      { key: 'navy', label: 'Midnight Navy', swatchHex: '#1D2C4D' },
      { key: 'olive', label: 'Army Olive', swatchHex: '#4B573C' },
      { key: 'espresso', label: 'Espresso Brown', swatchHex: '#5A3B2B' },
    ],
    defaultColorKey: 'stone',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: true,
    newArrival: true,
    popularStyle: true,
    mediaMode: 'studio-pair',
    frontImage: sweatshirtStudioImg,
  },
  {
    id: 'trousers-pleated-charcoal',
    name: 'Atelier Wide-Leg Pleated Trousers — Charcoal',
    category: 'Trousers & Jeans',
    collection: 'Smart Casual',
    description:
      'Double front-pleat tailored trousers in structured brushed cotton-wool twill with cuffed hems and clean horn-style back pocket closures. Bridges relaxed streetwear and sharp tailoring.',
    material: '68% Cotton Twill, 30% Fine Virgin Wool, 2% Elastane · 310 GSM',
    fitNotes: 'Mid-to-high rise with straight wide-leg drape from thigh to cuff.',
    careInstructions: 'Dry clean recommended or cold delicate hand wash.',
    colors: [
      { key: 'charcoal', label: 'Slate Charcoal', swatchHex: '#2E3033' },
      { key: 'black', label: 'Obsidian Black', swatchHex: '#141416' },
      { key: 'sand', label: 'Warm Taupe', swatchHex: '#A69888' },
      { key: 'navy', label: 'Midnight Navy', swatchHex: '#1D2C4D' },
    ],
    defaultColorKey: 'charcoal',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: true,
    newArrival: true,
    popularStyle: true,
    mediaMode: 'studio-pair',
    frontImage: trousersStudioImg,
  },
  {
    id: 'trousers-architectural-campaign',
    name: 'Architectural 14oz Selvedge Denim Jeans — Dark Indigo',
    category: 'Trousers & Jeans',
    collection: 'Casual Wear',
    description:
      'Full-length straight wide-leg 14oz selvedge denim with crisp turned cuff structure, tonal bartack stitching, and understated minimalist hardware.',
    material: '100% 14oz Japanese Selvedge Cotton Denim',
    fitNotes: 'Full-length relaxed straight cut with effortless shoe break.',
    careInstructions: 'Wash sparingly in cold water inside-out.',
    colors: [
      { key: 'indigo', label: 'Dark Indigo', swatchHex: '#232833' },
      { key: 'black', label: 'Washed Black', swatchHex: '#18191C' },
      { key: 'sand', label: 'Raw Ecru', swatchHex: '#DDD5C7' },
    ],
    defaultColorKey: 'indigo',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: false,
    newArrival: true,
    popularStyle: true,
    mediaMode: 'studio-pair',
    frontImage: denimStudioImg,
  },
  {
    id: 'shorts-pleated-sand',
    name: 'Tailored Pleated Chino Shorts — Desert Sand',
    category: 'Shorts',
    collection: 'Casual Wear',
    description:
      'High-waisted tailored knee-length shorts cut with crisp double front pleats, horn button tab closure, and side seam pockets—designed to pair cleanly with oversized JIMI tees.',
    material: '100% Brushed Heavyweight Cotton Twill · 275 GSM',
    fitNotes: 'Relaxed knee-length cut with clean tailored waist structure.',
    careInstructions: 'Machine wash cold gentle. Press lightly.',
    colors: [
      { key: 'sand', label: 'Desert Sand', swatchHex: '#B89468' },
      { key: 'black', label: 'Jet Black', swatchHex: '#18191D' },
      { key: 'navy', label: 'Midnight Navy', swatchHex: '#1D2C4D' },
      { key: 'olive', label: 'Army Olive', swatchHex: '#4B573C' },
    ],
    defaultColorKey: 'sand',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: false,
    newArrival: true,
    popularStyle: false,
    mediaMode: 'studio-pair',
    frontImage: shortsStudioImg,
  },
  {
    id: 'jacket-workwear-espresso',
    name: 'Structured Canvas Workwear Jacket — Espresso',
    category: 'Jackets & Outerwear',
    collection: 'Streetwear',
    description:
      'Cropped boxy overshirt-jacket crafted from brushed espresso cotton duck canvas with concealed snap placket, deep utility flap pockets, and crisp topstitched yoke.',
    material: '100% Brushed Heavyweight Cotton Canvas · 380 GSM',
    fitNotes: 'Structured boxy cut engineered for layering over 280gsm tees or hoodies.',
    careInstructions: 'Spot clean or gentle cold wash. Hang dry on wide hanger.',
    colors: [
      { key: 'espresso', label: 'Espresso Brown', swatchHex: '#3B2C24' },
      { key: 'black', label: 'Obsidian Black', swatchHex: '#18181A' },
      { key: 'olive', label: 'Field Olive', swatchHex: '#465038' },
      { key: 'sand', label: 'Warm Khaki', swatchHex: '#B89F7D' },
    ],
    defaultColorKey: 'espresso',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: true,
    newArrival: true,
    popularStyle: true,
    mediaMode: 'standard',
    frontImage: jacketStudioImg,
  },
  {
    id: 'set-monochrome-sand',
    name: 'Monochrome Overshirt & Pleated Shorts Set — Sand',
    category: 'Matching Outfits & Sets',
    collection: 'Casual Wear',
    description:
      'Coordinated two-piece warm weather ensemble pairing a relaxed camp-collar overshirt with belted knee-length pleated shorts in breathable cotton-linen slub.',
    material: '65% Combed Cotton, 35% European Linen · 240 GSM',
    fitNotes: 'Easy relaxed drape across both top and tailored knee-skimming shorts.',
    careInstructions: 'Cold gentle machine wash. Steam while damp.',
    colors: [
      { key: 'sand', label: 'Desert Sand', swatchHex: '#D1BC9B' },
      { key: 'white', label: 'Warm Ivory', swatchHex: '#EFECE3' },
      { key: 'olive', label: 'Muted Sage', swatchHex: '#7A816B' },
    ],
    defaultColorKey: 'sand',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: true,
    newArrival: true,
    popularStyle: false,
    mediaMode: 'standard',
    frontImage: matchingSetImg,
  },
  {
    id: 'set-smart-casual-suit',
    name: 'Jimoh Inspires Tailored Blazer & Trouser Set',
    category: 'Matching Outfits & Sets',
    collection: 'Smart Casual',
    description:
      'Relaxed single-breasted wool-blend blazer and matching full-length pleated trousers styled specifically over JIMI heavyweight crew tees for modern creative environments.',
    material: '70% Virgin Wool, 30% Tencel · Fully Lined',
    fitNotes: 'Soft unpadded shoulder with fluid architectural drape.',
    careInstructions: 'Professional dry clean only.',
    colors: [
      { key: 'black', label: 'Obsidian Black', swatchHex: '#151517' },
      { key: 'charcoal', label: 'Slate Charcoal', swatchHex: '#3A3D42' },
    ],
    defaultColorKey: 'black',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: true,
    newArrival: false,
    popularStyle: true,
    mediaMode: 'standard',
    frontImage: smartCasualImg,
    backImage: campaignHeroImg,
  },
  {
    id: 'jacket-blazer-obsidian',
    name: 'Relaxed Architectural Wool Blazer — Obsidian',
    category: 'Jackets & Outerwear',
    collection: 'Smart Casual',
    description:
      'Unstructured single-breasted tailoring engineered with clean notch lapels and an effortless everyday drape that elevates plain jersey tees immediately.',
    material: '75% Fine Wool, 25% Breathable Viscose · Cupro Lining',
    fitNotes: 'Relaxed contemporary fit; take your regular size.',
    careInstructions: 'Dry clean only. Steam vertically.',
    colors: [
      { key: 'black', label: 'Obsidian Black', swatchHex: '#151517' },
      { key: 'sand', label: 'Camel Sand', swatchHex: '#C5AC89' },
    ],
    defaultColorKey: 'black',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    featured: false,
    newArrival: false,
    popularStyle: true,
    mediaMode: 'standard',
    frontImage: smartCasualImg,
    backImage: campaignHeroImg,
  },
];

export const INITIAL_CATALOG: FashionProduct[] = [
  ...BRANDED_TEES,
  ...PLAIN_TEES,
  ...EXPANDED_WEARABLES,
];
