/*
 * GrowthX Tech AI Video Studio — site configuration.
 *
 * Every product fact shown on the page lives here, so it can be checked and
 * edited in one place. Anything marked VERIFY must be confirmed against the
 * real product package before the preview goes live.
 *
 * Sections whose list is empty are hidden automatically (bonuses, showcase
 * videos, promo code, offer deadline). Nothing is invented to fill them.
 */
window.GX_CONFIG = {
  brand: {
    company: "GrowthX Tech",
    product: "AI Video Studio",
    fullName: "GrowthX Tech AI Video Studio",
    domain: "https://www.pendugpt.online",
    supportEmail: "",
    whatsapp: "+91 9530730233",
    whatsappNumber: "919530730233",
    whatsappUrl: "https://wa.me/919530730233"
  },

  /* ---------- Meta Pixel (Facebook Ads Conversion Tracking) ---------- */
  // Paste your Meta Pixel ID below (e.g. "1563776438570976") to enable
  // automatic PageView, ViewContent, Lead, InitiateCheckout, AddPaymentInfo & Purchase tracking.
  metaPixelId: "1982850105619312",

  /* ---------- Selling system ---------- */
  // Razorpay Standard Checkout configured with Pendugpt.shop live key.
  razorpay: {
    keyId: "rzp_live_TjWspxG8PkRKlr",
    amountPaise: 49900,
    currency: "INR",
    name: "GrowthX Tech",
    description: "GrowthX Tech AI Video Studio (One-Time Payment)"
  },
  api: {
    base: "https://licence.thegrowthxstudio.in",
    endpoints: { product: "/shop/product" },
    // Guest checkout (no account).
    guest: { checkout: "/shop/guest/checkout", verify: "/shop/guest/verify" },
    productSlug: "ai-video-studio"
  },
  razorpayScript: "https://checkout.razorpay.com/v1/checkout.js",
  links: {
    checkout: "/checkout.html",
    account: "/account/",
    login: "/login.html",
    support: "/support.html",
    install: "/install.html",
    order: "/order.html"
  },

  /* ---------- Pricing ---------- */
  // The live price (price.display) comes from /shop/product, set in the admin.
  // If the API cannot be reached the page shows "See price at checkout".
  fallbackDisplay: "₹499", // shown when the store API cannot be reached
  compareAtDisplay: null, // optional struck-through price, e.g. "₹2,499" — only if it is a real former price
  // Only shown when set. Use a real, fixed end date — never a resetting timer.
  offerEndsAt: "2026-12-15T23:59:00+05:30", // e.g. "2026-12-31T23:59:59+05:30"
  // Promo code shown in the hero offer card. NOTE: the current checkout.html
  // has no coupon field, so this code cannot be applied yet. Add coupon support
  // to checkout + /shop/checkout before this goes live, or set promoCode: null.
  promoCode: "LIMITED10", // applied on the server at checkout (COUPONS in the licensing server .env)
  promoPercent: 10,
  promoRibbon: "Flat 10% off | Limited time offer",

  /* ---------- Licence & support terms ---------- */
  licence: {
    devices: 1,
    term: "Lifetime",
    offlineDays: 7,
    updates: "Product updates included for the lifetime of the licence.",
    support: "WhatsApp support (+91 9530730233) for setup and licence issues."
  },

  /* ---------- Product facts ---------- */
  stylesCount: 49,
  requirements: [
    "Claude Code on a paid Claude plan (Pro or Max), signed in",
    "Windows 10/11 or macOS",                         // VERIFY
    "Internet connection to activate the licence",
    "One device per licence (re-check online at least every 7 days)"
  ],

  // What's included — shown as a folder tree. VERIFY each line against the package.
  included: [
    { name: "styles/", desc: "49 ready video styles Claude can render from one prompt.", tag: "49 styles" },
    { name: "workflow/", desc: "The Claude Code workspace that turns a prompt into a finished video.", tag: "Claude Code" },
    { name: "setup/", desc: "Guided installation for your laptop.", tag: "Win + Mac" },
    { name: "licence/", desc: "One-device lifetime licence, activated with your key.", tag: "Lifetime" },
    { name: "updates/", desc: "New versions sent to your email.", tag: "Updates" }
  ],

  // Bonuses: leave empty unless they genuinely ship with the product.
  bonuses: [
    { title: "Setup video guide", desc: "A step-by-step video: install, activate your licence and make your first video." },
    { title: "5,000+ ChatGPT prompts bundle", desc: "Ready prompts for content ideas, hooks, captions and scripts." }
  ],

  // Real renders already on the site (assets/video). 9:16, muted, play when visible.
  showcase: [
    { style: "Rupee Cards", video: "/assets/video/rupee-cards.mp4", poster: "/assets/video/rupee-cards.webp" },
    { style: "Cinematic 3D", video: "/assets/video/cinematic-3d.mp4", poster: "/assets/video/cinematic-3d.webp" },
    { style: "Map Story", video: "/assets/video/map-story.mp4", poster: "/assets/video/map-story.webp" },
    { style: "Chat Story", video: "/assets/video/chat-story.mp4", poster: "/assets/video/chat-story.webp" },
    { style: "Kinetic Minimal", video: "/assets/video/kinetic-minimal.mp4", poster: "/assets/video/kinetic-minimal.webp" },
    { style: "Utsav Glow", video: "/assets/video/utsav-glow.mp4", poster: "/assets/video/utsav-glow.webp" }
  ],

  // All 49 style previews already on the site (assets/img/styles/<slug>.webp).
  styleImgBase: "/assets/img/styles/",
  styles: ["3d-story","acid-beat","app-promo","aurora-glass","block-steps","blue-editorial","blueprint","breaking-news","case-file","chalkboard","chat-story","cinematic-3d","clay-pop","collage-zine","comic-pop","crayon-host","cut-paper","dark-keynote","data-story","filmy-poster","footage-pop","growthx-glass","growthx-sketch","iso-system","kinetic-minimal","lantern-glow","liquid-motion","living-screencast","luxe-noir","map-story","narrator-editorial","neon-glow","orange-editorial","paper-popup","paper-steps","peach-float","pixel-rpg","proof-paper","rupee-cards","showroom-3d","stadium-live","swiss-grid","tech-grid","terminal-hacker","transit-map","utsav-glow","versus-arena","voxel-world","whiteboard"],

  // Main product demo and installation tutorial videos (mp4 or YouTube embed URL).
  // Hero demo (16:9 mp4 of the real product, with voiceover). When set, the hero
  // shows it with a play button and "Watch with sound" — no autoplay with sound.
  demoVideo: "/assets/video/hero-demo.mp4?v=20261220",       // e.g. "/assets/video/hero-demo.mp4"
  demoPoster: "/assets/video/hero-demo.jpg",      // e.g. "/assets/video/hero-demo.jpg"
  demoFoot: "setup → one line → finished video",
  tutorialVideo: "/assets/video/how-to-use.mp4?v=20261220",
  tutorialPoster: "/assets/video/how-to-use.jpg",
  // Free items listed under the product on the order page (order.html).
  checkoutBonuses: [
    { title: "Step-by-Step Setup Video Guide", icon: "video" },
    { title: "5000+ ChatGPT Prompts Bundle", icon: "prompts" }
  ],

  promptChips: [
    "make a video about saving your first ₹1 lakh",
    "make a video: 3 Excel tricks for freshers",
    "make a video explaining home loan EMI",
    "make a video for our new menu launch",
    "make a video: 5 AI tools for teachers",
    "make a video on 2BHK vs 3BHK",
    "make a video about a morning routine for focus",
    "make a video explaining credit card billing cycles"
  ],

  faq: [
    { q: "What do I get after I pay?", a: "Your licence key and a download link are sent to your email right after payment. Download the studio, open it in Claude Code and activate it with your key." },
    { q: "Do I need to create an account?", a: "No. You only enter your name, email and phone at checkout. Your licence key and download link are sent to that email." },
    { q: "Do I need coding or video editing skills?", a: "No. You install it once, then type what you want in Claude Code. Claude writes, animates and renders the video." },
    { q: "What do I need to run it?", a: "A Windows or Mac computer with Claude Code installed and signed in on a paid Claude plan (Pro or Max), and an internet connection to activate the licence." },
    { q: "How many devices can I use it on?", a: "One. Each lifetime licence activates on one device." },
    { q: "Does it work offline?", a: "Yes, for up to 7 days at a time. After that the studio needs to go online briefly to re-check the licence." },
    { q: "Is this a one-time payment?", a: "Yes. You pay once and the licence does not expire." },
    { q: "Are updates included?", a: "Updates are sent to your email as described in the licence terms." },
    { q: "How many styles are included?", a: "49 styles, all usable from a single prompt." },
    { q: "Can I get a refund?", a: "No. Your licence key and download link are delivered instantly by email, so all sales are final." },
    { q: "How do I get support?", a: "Message us on WhatsApp at +91 9530730233 (https://wa.me/919530730233) for quick help with setup, activation, or orders." }
  ],

  footerLinks: [
    { label: "Terms", href: "/legal/terms.html" },
    { label: "Privacy Policy", href: "/legal/privacy.html" },
    { label: "Refund Policy", href: "/legal/refund.html" },
    { label: "Licence Agreement", href: "/legal/licence-agreement.html" },
    { label: "Usage Policy", href: "/legal/usage-policy.html" },
    { label: "Support", href: "/support.html" }
  ]
};
