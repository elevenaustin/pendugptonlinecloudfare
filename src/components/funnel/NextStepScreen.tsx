import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Ban,
  Check,
  Code2,
  FileCheck,
  Flame,
  Globe,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { RazorpayCheckoutDialog, type CheckoutTier } from "@/components/funnel/RazorpayCheckoutDialog";
import { LiveEnrollmentToast } from "@/components/funnel/LiveEnrollmentToast";
import { StudentReviewsMarquee } from "@/components/funnel/StudentReviewsMarquee";
import { BrandLogo } from "@/components/common/BrandLogo";
import { SiteFooter } from "@/components/common/SiteFooter";
import { track } from "@/lib/analytics";
import { NextStepSkeleton } from "@/components/common/Skeleton";
import { loadRazorpayScript } from "@/lib/razorpay";
import { useServerFn } from "@tanstack/react-start";
import { verifyNextStepAccess } from "@/lib/video.functions";

export function NextStepScreen() {
  const navigate = useNavigate();
  const verifyAccess = useServerFn(verifyNextStepAccess);
  const { recorded } = siteConfig.courses;

  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [selectedTier, setSelectedTier] = useState<CheckoutTier | null>(null);

  // Strict Server-Side Funnel Guard: Verify genuine 95% completion against Supabase
  useEffect(() => {
    let isCancelled = false;

    async function checkAuthorization() {
      try {
        const reg = JSON.parse(localStorage.getItem(siteConfig.video.registrationKey) || "null");
        if (!reg || !reg.registered) {
          if (!isCancelled) {
            setIsAuthorized(false);
            navigate({ to: "/" });
          }
          return;
        }

        // Central Server Authorization Check: query Supabase public.leads for genuine 95% completion
        let serverAuth = await verifyAccess({
          data: {
            registrationId: reg.registrationId || null,
            phone: reg.whatsapp || null,
          },
        });

        // Eliminate latency race condition: if the user just completed and redirected,
        // retry once after 800ms before rejecting to allow Supabase write to finish
        if (!serverAuth?.authorized) {
          const isRecentlyCompleted =
            localStorage.getItem(siteConfig.video.completionKey) === "true";
          if (isRecentlyCompleted) {
            await new Promise((resolve) => setTimeout(resolve, 800));
            if (isCancelled) return;
            serverAuth = await verifyAccess({
              data: {
                registrationId: reg.registrationId || null,
                phone: reg.whatsapp || null,
              },
            });
          }
        }

        if (isCancelled) return;

        if (serverAuth?.authorized) {
          setIsAuthorized(true);
          setIsMounted(true);
          loadRazorpayScript().catch(() => {});
        } else {
          console.warn(
            "[Security] Access to /classfeesecrettunnel denied by server policy:",
            serverAuth?.reason,
          );
          // Purge fraudulent or stale completion keys from localStorage
          try {
            localStorage.removeItem(siteConfig.video.completionKey);
            localStorage.removeItem("pendugpt_secret_bypass");
          } catch {}
          setIsAuthorized(false);
          navigate({ to: "/training" });
        }
      } catch (err) {
        console.warn("[Security] Server verification exception:", err);
        if (!isCancelled) {
          setIsAuthorized(false);
          navigate({ to: "/training" });
        }
      }
    }

    checkAuthorization();

    return () => {
      isCancelled = true;
    };
  }, [navigate, verifyAccess]);

  const handleEnroll = (tier: CheckoutTier) => {
    track("next_step_enroll_click", { course: tier });
    setSelectedTier(tier);
  };

  if (!isMounted || !isAuthorized) {
    return <NextStepSkeleton />;
  }

  return (
    <div className="min-h-screen flex flex-col justify-between text-foreground selection:bg-[#00F076] selection:text-black bg-[#020604]">
      {/* Dynamic Purchase Popups */}
      <LiveEnrollmentToast />

      <div className="w-full flex-1 flex flex-col justify-between px-4 py-4 sm:py-6">
        {/* Header */}
        <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between py-2 border-b border-white/5">
          <BrandLogo size="md" />

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00F076]/40 bg-[#072416] px-3.5 py-1.5 text-xs font-semibold text-[#00F076] shadow-[0_0_15px_rgba(0,240,118,0.2)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00F076]" />
              <span>Verified Student Offer</span>
            </span>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="relative z-10 mx-auto w-full max-w-5xl py-8 sm:py-12 animate-reveal">
          <div className="space-y-10 sm:space-y-14">
            {/* Top Section Header */}
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00F076]/40 bg-[#072416] px-4 py-1.5 text-xs font-bold text-[#00F076] shadow-[0_0_20px_rgba(0,240,118,0.25)] mb-3">
                <Flame className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                <span>Limited Batch Enrollment Open</span>
              </div>
              <h1 className="font-display font-extrabold italic text-3xl sm:text-4xl md:text-5xl text-white tracking-tight leading-tight">
                Enroll in the <span className="text-[#00F076]">AI Website Masterclass</span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/80 font-medium max-w-2xl mx-auto leading-relaxed">
                Flat one-time fee for the whole class. Zero recurring subscriptions. Instant 24/7 lifetime access.
              </p>
            </div>

            {/* ================= MASTERCLASS PRICING CARD ================= */}
            <div className="max-w-xl mx-auto items-stretch font-sans">
              <div className="relative flex flex-col justify-between rounded-[28px] sm:rounded-[36px] border-2 border-[#00F076]/60 bg-gradient-to-b from-[#082215]/95 via-[#04120a]/98 to-[#020704] p-6 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.9),0_0_45px_rgba(0,240,118,0.22)] backdrop-blur-2xl transition-all">
                {/* Glowing ambient halo behind badge */}
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-48 sm:w-64 h-14 sm:h-20 bg-[#00F076]/25 blur-xl rounded-full pointer-events-none" />

                {/* Clean Top Ribbon Badge */}
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap flex items-center gap-1.5 rounded-full bg-[#00F076] px-4 py-1 text-[10px] sm:text-[11.5px] font-black uppercase tracking-wider text-black shadow-[0_0_20px_rgba(0,240,118,0.95)] ring-1 ring-white/40">
                  <span className="text-[11px] sm:text-xs">✦</span>
                  <span>⭐ SPECIAL BATCH OFFER • 58% OFF</span>
                </div>

                <div>
                  {/* Header Info */}
                  <div className="flex items-center justify-between mt-1 sm:mt-2">
                    <div>
                      <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-[#00F076]">
                        FULL ENROLLMENT ACCESS
                      </span>
                      <h2 className="font-display font-extrabold italic text-2xl sm:text-3xl text-white mt-0.5 leading-tight">
                        {recorded.name}
                      </h2>
                    </div>
                    <span className="rounded-full border border-red-500/40 bg-red-950/60 px-3 py-1 text-[10px] sm:text-xs font-black uppercase tracking-wider text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.25)] shrink-0">
                      {recorded.discount}
                    </span>
                  </div>

                  {/* Price Block: Real Price Slashed with a Vivid Red Line */}
                  <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4 sm:p-5 shadow-inner">
                    {/* Slashed Real Price Row */}
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">
                        Previous Class Price:
                      </span>
                      <div className="relative inline-flex items-center">
                        <span className="font-mono font-bold text-lg sm:text-xl text-zinc-400 line-through decoration-red-500 decoration-[2.5px] sm:decoration-[3px]">
                          {recorded.originalPrice}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-950/40 px-2 py-0.5 text-[10px] font-bold text-red-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                        Save ₹3,500 Today
                      </span>
                    </div>

                    {/* Big Flat Fee Price for the Whole Class */}
                    <div className="mt-2.5 flex items-baseline gap-3 flex-wrap">
                      <span className="font-display font-black text-4xl sm:text-5xl md:text-6xl text-white tracking-tight drop-shadow-[0_0_25px_rgba(0,240,118,0.35)]">
                        {recorded.price}
                      </span>
                      <span className="text-[11px] sm:text-xs font-bold text-[#00F076] bg-[#00F076]/15 px-3 py-1 rounded-full border border-[#00F076]/30">
                        for the whole class
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs font-bold text-[#00F076]">
                      {recorded.priceNote}
                    </p>
                  </div>

                  {/* Details section */}
                  <p className="mt-4 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {recorded.desc}
                  </p>

                  {/* Verified Inclusions Header */}
                  <div className="mt-5 sm:mt-6 flex items-center gap-1.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#00F076]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#00F076]" />
                    <span>EVERYTHING INCLUDED IN YOUR ENROLLMENT:</span>
                  </div>

                  {/* Feature Highlights Grid */}
                  <div className="mt-3 space-y-2.5">
                    {recorded.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 sm:gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 sm:p-3 hover:border-[#00F076]/30 transition-colors"
                      >
                        <div className="h-5 w-5 rounded-full bg-[#072416] border border-[#00F076] flex items-center justify-center shrink-0 text-[#00F076] mt-0.5 shadow-[0_0_8px_rgba(0,240,118,0.4)]">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </div>
                        <span className="text-xs sm:text-[13px] text-zinc-200 font-medium leading-snug">
                          {feat}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CTA Button */}
                <div className="mt-6 sm:mt-8 pt-4 sm:pt-5 border-t border-white/10">
                  <button
                    onClick={() => handleEnroll("recorded")}
                    className="group relative flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#00F076] via-[#33f88f] to-[#00d668] py-4 sm:py-4.5 px-6 text-sm sm:text-base font-display font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(0,240,118,0.7)] transition-all duration-200 hover:shadow-[0_0_45px_rgba(0,240,118,0.95)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    <Zap className="h-5 w-5 fill-black text-black shrink-0" />
                    <span>Enroll Now — Flat {recorded.price} for the whole class</span>
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1 shrink-0" />
                  </button>
                  <div className="mt-2.5 flex items-center justify-center gap-2 text-center text-[10.5px] sm:text-xs text-zinc-400">
                    <Lock className="h-3.5 w-3.5 text-[#00F076]" />
                    <span>Instant Lifetime Access • Safe &amp; Encrypted Razorpay Checkout</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ================= INCLUDED IN MASTERCLASS (CORE VALUE PILLARS) ================= */}
            <div className="max-w-4xl mx-auto rounded-3xl border border-white/10 bg-gradient-to-b from-[#06180e]/90 via-[#030d07]/95 to-[#020604] p-6 sm:p-9 shadow-2xl">
              <div className="text-center max-w-2xl mx-auto mb-8">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00F076]/30 bg-[#072416] px-3.5 py-1 text-xs font-bold text-[#00F076] mb-2">
                  <Sparkles className="h-3.5 w-3.5" /> Full Masterclass Package
                </span>
                <h3 className="font-display font-extrabold italic text-2xl sm:text-3xl text-white">
                  Everything Included in <span className="text-[#00F076]">PenduGPT</span>
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-white/70">
                  Every single step from zero coding knowledge to launching published websites and closing clients.
                </p>
              </div>

              <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {/* Pillar 1: Free Domain & Free Cloud Hosting */}
                <div className="rounded-2xl border border-white/10 bg-[#040e08] p-4.5 hover:border-[#00F076]/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="h-10 w-10 rounded-xl bg-[#072416] border border-[#00F076]/40 flex items-center justify-center text-[#00F076] mb-3 shadow-[0_0_15px_rgba(0,240,118,0.2)]">
                      <Globe className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      Free Domain & Cloud Hosting Setup
                    </h4>
                    <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
                      Deploy live websites on global cloud infrastructure with custom domains (.com / .in) and automated SSL with ₹0 monthly server fees.
                    </p>
                  </div>
                  <span className="mt-3 text-[11px] font-bold text-[#00F076]">
                    ✓ Save ₹1,500+/mo hosting costs
                  </span>
                </div>

                {/* Pillar 2: No Need to Buy Paid AI Tools */}
                <div className="rounded-2xl border border-white/10 bg-[#040e08] p-4.5 hover:border-[#00F076]/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="h-10 w-10 rounded-xl bg-[#072416] border border-[#00F076]/40 flex items-center justify-center text-[#00F076] mb-3 shadow-[0_0_15px_rgba(0,240,118,0.2)]">
                      <Ban className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      Zero Paid AI Tool Subscriptions
                    </h4>
                    <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
                      No need to buy expensive third-party builders. We teach a 100% free toolchain that creates agency-grade results.
                    </p>
                  </div>
                  <span className="mt-3 text-[11px] font-bold text-[#00F076]">
                    ✓ Save ₹10,000+/mo tool bills
                  </span>
                </div>

                {/* Pillar 3: 100+ High-Quality Prompt Templates */}
                <div className="rounded-2xl border border-white/10 bg-[#040e08] p-4.5 hover:border-[#00F076]/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="h-10 w-10 rounded-xl bg-[#072416] border border-[#00F076]/40 flex items-center justify-center text-[#00F076] mb-3 shadow-[0_0_15px_rgba(0,240,118,0.2)]">
                      <Code2 className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      100+ High-Ticket Prompt Vault
                    </h4>
                    <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
                      Copy-paste prompt formulas for dark-mode luxury aesthetics, hero sections, pricing tables, and fast responsive menus.
                    </p>
                  </div>
                  <span className="mt-3 text-[11px] font-bold text-[#00F076]">
                    ✓ Copy-paste prompt formulas
                  </span>
                </div>

                {/* Pillar 4: How to Find High-Paying Clients */}
                <div className="rounded-2xl border border-white/10 bg-[#040e08] p-4.5 hover:border-[#00F076]/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="h-10 w-10 rounded-xl bg-[#072416] border border-[#00F076]/40 flex items-center justify-center text-[#00F076] mb-3 shadow-[0_0_15px_rgba(0,240,118,0.2)]">
                      <Target className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      How to Find High-Paying Clients
                    </h4>
                    <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
                      Discover the exact niches (clinics, boutiques, restaurants, real estate, NRI businesses) that urgently need websites.
                    </p>
                  </div>
                  <span className="mt-3 text-[11px] font-bold text-[#00F076]">
                    ✓ High-ticket niche roadmap
                  </span>
                </div>

                {/* Pillar 5: How to Cold Outreach Them */}
                <div className="rounded-2xl border border-white/10 bg-[#040e08] p-4.5 hover:border-[#00F076]/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="h-10 w-10 rounded-xl bg-[#072416] border border-[#00F076]/40 flex items-center justify-center text-[#00F076] mb-3 shadow-[0_0_15px_rgba(0,240,118,0.2)]">
                      <Send className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      Cold Outreach Scripts (WhatsApp & IG)
                    </h4>
                    <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
                      Proven WhatsApp messages, Instagram DM scripts, and Cold Email templates that achieve high response rates.
                    </p>
                  </div>
                  <span className="mt-3 text-[11px] font-bold text-[#00F076]">
                    ✓ High-converting DM templates
                  </span>
                </div>

                {/* Pillar 6: How to Deal with Clients & Contracts */}
                <div className="rounded-2xl border border-white/10 bg-[#040e08] p-4.5 hover:border-[#00F076]/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="h-10 w-10 rounded-xl bg-[#072416] border border-[#00F076]/40 flex items-center justify-center text-[#00F076] mb-3 shadow-[0_0_15px_rgba(0,240,118,0.2)]">
                      <FileCheck className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-sm text-white">
                      Client Dealing, Contracts & Handover
                    </h4>
                    <p className="mt-1.5 text-xs text-white/70 leading-relaxed">
                      Price negotiation, objection handling, closing deals professionally, and ready client contract and invoice templates.
                    </p>
                  </div>
                  <span className="mt-3 text-[11px] font-bold text-[#00F076]">
                    ✓ Ready legal contracts included
                  </span>
                </div>
              </div>
            </div>

            {/* Trust & Guarantee Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-4xl mx-auto">
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#05110a] p-3 text-left">
                <ShieldCheck className="h-5 w-5 text-[#00F076] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">100% Verified</p>
                  <p className="text-[10px] text-white/50">Safe & Secure Payment</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#05110a] p-3 text-left">
                <Zap className="h-5 w-5 text-[#00F076] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">Instant Access</p>
                  <p className="text-[10px] text-white/50">Zero Waiting Time</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#05110a] p-3 text-left">
                <MessageSquare className="h-5 w-5 text-[#00F076] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">Mentor Support</p>
                  <p className="text-[10px] text-white/50">WhatsApp Doubt Help</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#05110a] p-3 text-left">
                <Globe className="h-5 w-5 text-[#00F076] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">Lifetime Access</p>
                  <p className="text-[10px] text-white/50">Free Future Updates</p>
                </div>
              </div>
            </div>

            {/* Student Reviews Marquee */}
            <div>
              <StudentReviewsMarquee />
            </div>
          </div>
        </main>
      </div>

      {/* Complete Footer */}
      <SiteFooter />

      {/* Razorpay Payment & Verification Dialog */}
      <RazorpayCheckoutDialog tier={selectedTier} onClose={() => setSelectedTier(null)} />
    </div>
  );
}
