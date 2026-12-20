/*
 * GrowthX Tech AI Video Studio: showcase content.
 * Load this file AFTER studio-config.js and BEFORE studio-showcase.js.
 *
 * Honesty rules built into the renderer:
 *  - A stat (views, followers, badge) or creator handle is shown ONLY when its
 *    value is filled in AND `verified: true` is set on that card.
 *  - Testimonials render ONLY when the array below has real entries.
 *  - The countdown renders ONLY when GX_CONFIG.offerEndsAt is a real future date.
 *  - Modules render from GX_CONFIG.included unless `modules` is filled here
 *    after checking the actual product ZIP.
 */
window.GX_SHOWCASE = {
  // Section 2: three showcase cards (owner's own videos)
  cards: [
    {
      video: "/assets/video/reel-before-after.mp4",
      poster: "/assets/video/reel-before-after.webp",
      title: "Before / After",
      desc: "A talking-head clip rebuilt as an animated explainer, scene by scene.",
      handle: null, views: null, followers: null, badge: null, verified: false
    },
    {
      video: "/assets/video/reel-sound.mp4",
      poster: "/assets/video/reel-sound.webp",
      title: "Sound design",
      desc: "Music and sound effects placed on every beat, mixed under the voice.",
      handle: null, views: null, followers: null, badge: null, verified: false
    },
    {
      video: "/assets/video/reel-animation-kit.mp4",
      poster: "/assets/video/reel-animation-kit.webp",
      title: "Animation kit",
      desc: "3D scenes, character moments and kinetic text in one vertical reel.",
      handle: null, views: null, followers: null, badge: null, verified: false
    }
  ],

  // Section 3: phone-frame gallery. Uses the existing style videos already on the server.
  // Fill `prompt` and `lang` with the exact prompt/language used, when you have them.
  gallery: [
    { video: "/assets/video/rupee-cards.mp4",     poster: "/assets/video/rupee-cards.webp",     style: "Rupee Cards",     category: "Finance", prompt: null, lang: null },
    { video: "/assets/video/cinematic-3d.mp4",    poster: "/assets/video/cinematic-3d.webp",    style: "Cinematic 3D",    category: "Style",   prompt: null, lang: null },
    { video: "/assets/video/map-story.mp4",       poster: "/assets/video/map-story.webp",       style: "Map Story",       category: "Style",   prompt: null, lang: null },
    { video: "/assets/video/chat-story.mp4",      poster: "/assets/video/chat-story.webp",      style: "Chat Story",      category: "Style",   prompt: null, lang: null },
    { video: "/assets/video/kinetic-minimal.mp4", poster: "/assets/video/kinetic-minimal.webp", style: "Kinetic Minimal", category: "Style",   prompt: null, lang: null },
    { video: "/assets/video/utsav-glow.mp4",      poster: "/assets/video/utsav-glow.webp",      style: "Utsav Glow",      category: "Festive", prompt: null, lang: null }
  ],

  // Section 4: leave null to use GX_CONFIG.included (current live list).
  // Replace with the real folder list ONLY after checking the product ZIP, e.g.
  // { name: "01_motion/", desc: "...", tag: "Motion" }
  modules: null,
  rootFolder: "ai-video-studio/",

  // Section 6: ONLY genuine reviews you supplied, with the customer's consent.
  // { quote: "...", name: "...", role: "...", rating: 5 }
  // Customer reviews: owner confirmed these are real buyers (8 Dec 2026).
  rating: { value: "5.0", label: "from 3 customer reviews" },
  testimonials: [
    { quote: "Honestly, ₹499 mein itna complete system expect nahi kiya tha. Script, AI voiceover, animations, captions aur music sab ek hi workflow mein! Reels create karna pehle ke comparison mein kaafi easier ho gaya.", name: "Anjali Verma", role: "Founder, CEO", rating: 5 },
    { quote: "I always had ideas for Instagram reels, but turning those ideas into properly animated videos was the difficult part. This system makes the entire process much more easier and now I do not have to do anything at all.", name: "Abhinav Kumar", role: "Content Creator", rating: 5 },
    { quote: "Har reel ke liye editor ko brief karna aur phir wait karna kaafi time-consuming tha. Ab khud different topics par reels create kar sakta hu. Especially captions aur animations are top notch.", name: "Aditya Verma", role: "Content Creator", rating: 5 }
  ],

  // Where each section goes on the live page (relative to existing section ids).
  // "replace" hides the old section and gives its id to the new one, so nav links keep working.
  // The hero already has the LIMITED10 offer card, so "offer" is not placed again.
  placement: [
    { key: "cards",    after: "#showcase",  id: "results" },
    { key: "gallery",  after: "#examples",  id: "gallery" },
    { key: "folder",   replace: "#included" },
    { key: "bonuses",  replace: "#bonuses" },
    { key: "tutorial", before: "#pricing",  id: "tutorial" },
    { key: "steps",    before: "#pricing",  id: "get-started" },
    { key: "reviews",  before: "#pricing",  id: "reviews" }
  ],

  // Section 8
  steps: [
    { n: "01", title: "Download the system", body: "After payment, your licence key and download link arrive by email and WhatsApp.", chip: "Instant" },
    { n: "02", title: "Install and activate in Claude Code", body: "Open the folder in Claude Code (needs a paid Claude plan, Pro or Max), follow the guided setup and activate your licence key once (needs internet).", chip: "One-time setup" },
    { n: "03", title: "Generate videos", body: "Type \"make a video about\" and your topic. Claude writes, voices, animates and renders it.", chip: "49 styles" }
  ]
};
