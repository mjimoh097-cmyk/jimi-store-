import lookbookGroupImg from './assets/images/jimi_lookbook_group_1795736909180.jpg';
import lookbookWhiteImg from './assets/images/jimi_lookbook_white_models_1795736910319.jpg';
import lookbookAfricanImg from './assets/images/jimi_lookbook_african_models_1795736910406.jpg';

// ============================================================================
// EASY-TO-EDIT JIMI DROP 01 CONFIGURATION
// Edit brand copy, prices, Paystack links, social URLs, waitlist endpoint,
// pre-order availability, and sold-out flags in this single file.
// ============================================================================

export type Currency = 'NGN' | 'USD';
export type TeeSize = 'S' | 'M' | 'L' | 'XL';
export type TeeEdition = 'branded' | 'plain';

export interface ProductConfig {
  id: string;
  colorKey: string;
  edition: TeeEdition;
  editionLabel: string;
  name: string;
  colorLabel: string;
  colorDescription: string;
  swatchHex: string;
  fabricHex: string;
  keepOriginalColor?: boolean;
  plainCol?: number;
  plainRow?: number;
  plainHighResSrc?: string;
  plainDyeHex?: string;
  priceNGN: number;
  priceUSD: number;
  paystackLink: string;
  soldOut: boolean;
}

export interface LookbookEntry {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  alt: string;
  featuredProductIds: string[];
  aspect: 'wide' | 'portrait';
}

export const DROP_CONFIG = {
  brandName: 'JIMI',
  tagline: 'Soft. Oversized. Yours.',
  dropName: 'Drop 01',

  // Set preOrdersOpen to false to lock all Pre-order buttons as "COMING SOON"
  preOrdersOpen: true,
  heroEyebrow: 'NEW ARRIVALS · DROP 01 · LIMITED PIECES',
  heroHookTitle: '10 Everyday & Bold Colors. 2 Iconic Cuts. 1 Drop.',
  heroHookCopy:
    'Built from heavyweight 280gsm combed cotton with dropped shoulders and boxy drape. Available in 10 colors—classic Black, White, Navy & Olive alongside bold statement shades—in both JIMI Logo and Plain cuts.',
  heroHighlights: [
    { value: '280 GSM', label: 'Heavyweight Cotton' },
    { value: '2 Editions', label: 'JIMI Logo & Plain' },
    { value: '10 Colors', label: 'Classic to Bold' },
  ],

  // Studio product sheets & uploaded motion reels
  brandedReferenceImage: '/assets/aistudio/image_4f5fa25e.png',
  plainSheetImage: '/assets/aistudio/Screenshot_2026-11-12_024309_1d945cce.png',
  plainBrownHighResImage: '/assets/aistudio/Brown_Oversized_T-Shirt_Mockup_Views_f7fe6477.png',
  teaserVideoUrl: '/assets/aistudio/jimi_drop01_teaser_v2__1__13c278b1.mp4',
  brandedTurnVideoUrl: '/assets/aistudio/jimi_red_tee_3d_turn_1a3784c2.mp4',
  plainTurnVideoUrl: '/assets/aistudio/jimi_plain_tees_3d_turn_eee04fad.mp4',
  ceoPortraitImage: '/assets/aistudio/JIMI_CEO_Outdoor_Selfie_fcf6af32.png',
  ceoCaption: 'JIMI — Founder & CEO wearing Drop 01 Espresso Brown (Oversized Cut)',

  // Waitlist form endpoint (replace with your Google Forms or Formspree URL)
  waitlistFormUrl: 'https://formspree.io/f/YOUR_FORM_ID',
  waitlistHeadline: 'Be First. Wear First.',
  waitlistSupportText: 'Get early access before Drop 01 opens.',
  waitlistSuccessMessage:
    "You're on the list. Early access will hit your inbox before Drop 01 opens.",

  // About JIMI brand story
  aboutTitle: 'About JIMI',
  aboutParagraphs: [
    "JIMI is more than a T-shirt. It's a statement of simplicity, comfort, and confidence.",
    'Designed for everyday expression—whether you rock the clean plain cut or the signature JIMI chest mark.',
  ],

  // Sample Lookbook — Worn by White & African models + Founder & CEO
  lookbookTitle: 'Worn in the Real World',
  lookbookSubtitle:
    'Drop 01 sample looks across every colorway—featuring the Founder & CEO alongside White and African streetwear models.',
  lookbookEntries: [
    {
      id: 'group-campaign',
      title: 'Drop 01 · The Full Lineup',
      subtitle: 'All six 280gsm boxy cuts—worn by our CEO and global community.',
      badge: 'Full Cast',
      image: lookbookGroupImg,
      alt: 'Diverse group of White and African models plus the JIMI CEO wearing Red, Purple, Brown, Pink, Lilac, and Sand oversized JIMI t-shirts',
      featuredProductIds: [
        'branded-red',
        'branded-purple',
        'branded-brown',
        'branded-pink',
        'branded-lilac',
        'branded-sand',
      ],
      aspect: 'wide',
    },
    {
      id: 'ceo-outdoor',
      title: 'Founder & CEO · Daily Wear',
      subtitle: 'Real-world drape in Espresso Brown with crisp JIMI chest mark.',
      badge: 'Founder & CEO',
      image: '/assets/aistudio/JIMI_CEO_Outdoor_Selfie_fcf6af32.png',
      alt: 'JIMI Founder and CEO wearing the Espresso Brown oversized JIMI t-shirt outdoors',
      featuredProductIds: ['branded-brown', 'plain-brown'],
      aspect: 'portrait',
    },
    {
      id: 'white-models',
      title: 'Gallery Fit · Purple & Lilac',
      subtitle: 'White streetwear duo styled in Royal Purple and Soft Lilac.',
      badge: 'Look 02',
      image: lookbookWhiteImg,
      alt: 'White man and woman wearing Royal Purple and Soft Lilac oversized JIMI t-shirts in a daylight studio',
      featuredProductIds: ['branded-purple', 'branded-lilac'],
      aspect: 'portrait',
    },
    {
      id: 'african-models',
      title: 'Courtyard Fit · Pink & Red',
      subtitle: 'African streetwear duo styled in Fuchsia Pink and Crimson Red.',
      badge: 'Look 03',
      image: lookbookAfricanImg,
      alt: 'African woman and man wearing Fuchsia Pink and Crimson Red oversized JIMI t-shirts in an outdoor courtyard',
      featuredProductIds: ['branded-pink', 'branded-red'],
      aspect: 'portrait',
    },
  ] as LookbookEntry[],

  // Footer links & brand notes
  social: {
    instagramUrl: 'https://instagram.com/jimi.wear',
    tiktokUrl: 'https://tiktok.com/@jimi.wear',
    whatsappUrl:
      'https://wa.me/2348000000000?text=Hi%20JIMI%2C%20I%20have%20a%20question%20about%20Drop%2001.',
  },
  footerNote: 'Limited pieces only',
  copyrightText: '© 2027 JIMI. All rights reserved.',

  // Available sizes & measurement chart (inches)
  sizes: ['S', 'M', 'L', 'XL'] as TeeSize[],
  sizeGuideNote:
    'Boxy dropped-shoulder silhouette in 280gsm combed cotton. Take your regular size for an intentional oversized drape.',
  sizeGuide: [
    { size: 'S' as TeeSize, chestIn: 44, lengthIn: 27.5, shoulderIn: 21.5 },
    { size: 'M' as TeeSize, chestIn: 46, lengthIn: 28.5, shoulderIn: 22.5 },
    { size: 'L' as TeeSize, chestIn: 48, lengthIn: 29.5, shoulderIn: 23.5 },
    { size: 'XL' as TeeSize, chestIn: 51, lengthIn: 30.5, shoulderIn: 24.5 },
  ],

  // Drop 01 — 20 Oversized Tees (10 JIMI Logo Branded + 10 Clean Plain Essentials)
  // Set soldOut: true on any item to mark it "Sold Out"
  products: [
    // === BRANDED EDITION (JIMI Chest Print — 10 Colors) ===
    {
      id: 'branded-red',
      colorKey: 'red',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Red',
      colorLabel: 'Crimson Red',
      colorDescription:
        'Heavyweight 280gsm crimson cotton with thick ribbed crew collar and signature black JIMI chest print.',
      swatchHex: '#C61C29',
      fabricHex: '#C61C29',
      keepOriginalColor: true,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-red',
      soldOut: false,
    },
    {
      id: 'branded-black',
      colorKey: 'black',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Black',
      colorLabel: 'Jet Black',
      colorDescription:
        'Essential washed-black 280gsm combed cotton with tonal black JIMI chest print—our #1 daily staple.',
      swatchHex: '#18191D',
      fabricHex: '#2B2D32',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-black',
      soldOut: false,
    },
    {
      id: 'branded-white',
      colorKey: 'white',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — White',
      colorLabel: 'Chalk White',
      colorDescription:
        'Crisp off-white heavyweight jersey with high-contrast black JIMI chest print and structured crew collar.',
      swatchHex: '#F2F0EB',
      fabricHex: '#ECEAE4',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-white',
      soldOut: false,
    },
    {
      id: 'branded-navy',
      colorKey: 'navy',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Navy',
      colorLabel: 'Midnight Navy',
      colorDescription:
        'Deep everyday midnight navy cotton wash with dropped shoulders and clean black JIMI chest mark.',
      swatchHex: '#1D2C4D',
      fabricHex: '#23365E',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-navy',
      soldOut: false,
    },
    {
      id: 'branded-olive',
      colorKey: 'olive',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Olive',
      colorLabel: 'Army Olive',
      colorDescription:
        'Earthy utilitarian olive green in 280gsm cotton with signature black JIMI chest branding.',
      swatchHex: '#4B573C',
      fabricHex: '#526142',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-olive',
      soldOut: false,
    },
    {
      id: 'branded-brown',
      colorKey: 'brown',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Brown',
      colorLabel: 'Espresso Brown',
      colorDescription:
        'Warm cocoa-umber heavyweight cotton with JIMI chest print—the Founder & CEO signature colorway.',
      swatchHex: '#684330',
      fabricHex: '#724934',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-brown',
      soldOut: false,
    },
    {
      id: 'branded-purple',
      colorKey: 'purple',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Purple',
      colorLabel: 'Royal Purple',
      colorDescription:
        'Deep indigo-violet cotton wash with dropped shoulders and crisp black JIMI chest print.',
      swatchHex: '#4F249E',
      fabricHex: '#5A2BB8',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-purple',
      soldOut: false,
    },
    {
      id: 'branded-pink',
      colorKey: 'pink',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Pink',
      colorLabel: 'Fuchsia Pink',
      colorDescription:
        'Bold hot magenta-pink dye engineered for crisp color depth and bold chest contrast.',
      swatchHex: '#DF1D74',
      fabricHex: '#E4237D',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-pink',
      soldOut: false,
    },
    {
      id: 'branded-lilac',
      colorKey: 'lilac',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Lilac',
      colorLabel: 'Soft Lilac',
      colorDescription:
        'Muted mauve-lilac jersey with structured dropped-shoulder cut and black JIMI mark.',
      swatchHex: '#AD86A8',
      fabricHex: '#BD96B9',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-lilac',
      soldOut: false,
    },
    {
      id: 'branded-sand',
      colorKey: 'sand',
      edition: 'branded',
      editionLabel: 'JIMI Logo',
      name: 'JIMI Logo Tee — Sand',
      colorLabel: 'Desert Sand',
      colorDescription:
        'Warm camel-sand neutral cut with subtle black JIMI chest branding for daily rotation.',
      swatchHex: '#D6B488',
      fabricHex: '#DCBB90',
      keepOriginalColor: false,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-branded-sand',
      soldOut: false,
    },

    // === PLAIN ESSENTIALS EDITION (Unbranded — No Chest Print — 10 Colors) ===
    {
      id: 'plain-red',
      colorKey: 'red',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Red',
      colorLabel: 'Crimson Red',
      colorDescription:
        'Unbranded plain oversized tee in vibrant crimson red—pure silhouette, zero external logos.',
      swatchHex: '#C61C29',
      fabricHex: '#C61C29',
      plainCol: 0,
      plainRow: 0,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-red',
      soldOut: false,
    },
    {
      id: 'plain-black',
      colorKey: 'black',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Black',
      colorLabel: 'Jet Black',
      colorDescription:
        'Clean unbranded jet-black oversized tee in heavyweight 280gsm cotton—ultimate everyday staple.',
      swatchHex: '#18191D',
      fabricHex: '#26282D',
      plainCol: 0,
      plainRow: 0,
      plainDyeHex: '#26282D',
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-black',
      soldOut: false,
    },
    {
      id: 'plain-white',
      colorKey: 'white',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — White',
      colorLabel: 'Chalk White',
      colorDescription:
        'Classic crisp unbranded chalk-white boxy tee with thick ribbed collar and zero external prints.',
      swatchHex: '#F2F0EB',
      fabricHex: '#ECEAE4',
      plainCol: 0,
      plainRow: 0,
      plainDyeHex: '#ECEAE4',
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-white',
      soldOut: false,
    },
    {
      id: 'plain-navy',
      colorKey: 'navy',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Navy',
      colorLabel: 'Midnight Navy',
      colorDescription:
        'Clean solid midnight navy unbranded cut—effortless pairing with denim, cargos, or shorts.',
      swatchHex: '#1D2C4D',
      fabricHex: '#23365E',
      plainCol: 0,
      plainRow: 0,
      plainDyeHex: '#23365E',
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-navy',
      soldOut: false,
    },
    {
      id: 'plain-olive',
      colorKey: 'olive',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Olive',
      colorLabel: 'Army Olive',
      colorDescription:
        'Muted earth-toned army olive plain tee—relaxed streetwear drape with zero branding.',
      swatchHex: '#4B573C',
      fabricHex: '#526142',
      plainCol: 0,
      plainRow: 0,
      plainDyeHex: '#526142',
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-olive',
      soldOut: false,
    },
    {
      id: 'plain-brown',
      colorKey: 'brown',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Brown',
      colorLabel: 'Espresso Brown',
      colorDescription:
        'Pure heavyweight 280gsm plain oversized tee in rich espresso brown—clean front and back.',
      swatchHex: '#684330',
      fabricHex: '#724934',
      plainCol: 2,
      plainRow: 0,
      plainHighResSrc: '/assets/aistudio/Brown_Oversized_T-Shirt_Mockup_Views_f7fe6477.png',
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-brown',
      soldOut: false,
    },
    {
      id: 'plain-purple',
      colorKey: 'purple',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Purple',
      colorLabel: 'Royal Purple',
      colorDescription:
        'Minimalist plain oversized tee in deep royal purple with thick ribbed crew neckline.',
      swatchHex: '#4F249E',
      fabricHex: '#5A2BB8',
      plainCol: 1,
      plainRow: 0,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-purple',
      soldOut: false,
    },
    {
      id: 'plain-pink',
      colorKey: 'pink',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Pink',
      colorLabel: 'Fuchsia Pink',
      colorDescription:
        'Clean unbranded oversized tee in crisp fuchsia pink with relaxed dropped sleeves.',
      swatchHex: '#DF1D74',
      fabricHex: '#E4237D',
      plainCol: 0,
      plainRow: 1,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-pink',
      soldOut: false,
    },
    {
      id: 'plain-lilac',
      colorKey: 'lilac',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Lilac',
      colorLabel: 'Soft Lilac',
      colorDescription:
        'Effortless plain boxy tee in soft lilac cotton with tonal double-needle hem stitching.',
      swatchHex: '#AD86A8',
      fabricHex: '#BD96B9',
      plainCol: 1,
      plainRow: 1,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-lilac',
      soldOut: false,
    },
    {
      id: 'plain-sand',
      colorKey: 'sand',
      edition: 'plain',
      editionLabel: 'Plain Cut',
      name: 'JIMI Plain Tee — Sand',
      colorLabel: 'Desert Sand',
      colorDescription:
        'Clean everyday plain oversized tee in warm desert sand—soft, minimal, and versatile.',
      swatchHex: '#D6B488',
      fabricHex: '#DCBB90',
      plainCol: 2,
      plainRow: 1,
      priceNGN: 5000,
      priceUSD: 5,
      paystackLink: 'https://paystack.com/pay/jimi-drop01-plain-sand',
      soldOut: false,
    },
  ] as ProductConfig[],
};
