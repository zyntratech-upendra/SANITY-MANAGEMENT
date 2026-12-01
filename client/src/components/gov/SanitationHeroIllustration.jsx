import React from 'react';
import { Wind, Droplets } from 'lucide-react';

/**
 * Studio-Grade Smart Restroom & Sanitation Hero Showcase
 * Crisp flat-3D isometric artwork + responsive multi-language live HUD pills
 */
export default function SanitationHeroIllustration({
  className = 'w-full max-w-lg h-auto',
}) {
  return (
    <div className={`relative select-none flex flex-col items-center justify-center ${className}`}>
      {/* Decorative soft radial glow behind the visual showcase */}
      <div className="absolute -inset-2 bg-gradient-to-tr from-emerald-100/70 via-teal-50/50 to-sky-100/60 rounded-[2rem] -z-10 blur-2xl" />

      {/* Studio Isometric Artwork Frame */}
      <div className="relative w-full bg-white rounded-3xl border border-emerald-200/80 shadow-xl shadow-emerald-950/5 p-3 sm:p-4 overflow-hidden group">
        {/* Top Live Node Chip */}
        <div className="flex items-center justify-between gap-2 mb-2 px-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-black uppercase tracking-wider text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>Live IoT Complex</span>
          </span>
          <span
            className="text-[10px] font-extrabold text-slate-400 tracking-wide notranslate"
            translate="no"
          >
            NODE #04
          </span>
        </div>

        {/* High-craft Isometric Illustration (pure white background blended cleanly) */}
        <div className="relative flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-slate-50/40 to-white">
          <img
            src="/illustrations/hero_smart_sanitation.jpg"
            alt="Sanity Management Smart Restroom & Public Sanitation Complex"
            className="w-full h-auto max-h-[280px] sm:max-h-[330px] object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.03]"
            loading="eager"
          />
        </div>

        {/* Responsive Multi-Language Live Telemetry HUD (zero overflow in all 31 languages) */}
        <div className="mt-3 grid grid-cols-1 xs:grid-cols-2 gap-2">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-emerald-50/85 border border-emerald-200/80 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Wind className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 leading-tight break-words">
                Odor Telemetry
              </span>
              <span className="block text-[11px] sm:text-xs font-black text-slate-800 leading-tight mt-0.5 break-words">
                <span className="notranslate" translate="no">8 PPM</span> • Fresh Air
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-sky-50/85 border border-sky-200/80 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Droplets className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-sky-700 leading-tight break-words">
                Water Reserve
              </span>
              <span className="block text-[11px] sm:text-xs font-black text-slate-800 leading-tight mt-0.5 break-words">
                <span className="notranslate" translate="no">96%</span> • Full Pressure
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Official Civic Badge with Live Animated Verification */}
      <div className="mt-3 sm:mt-4 max-w-full flex flex-wrap items-center justify-center gap-2 bg-white/95 border border-emerald-300/90 px-3.5 py-2 rounded-2xl shadow-sm text-xs font-bold text-slate-800 backdrop-blur-xs text-center">
        <img
          src="/illustrations/sanitation_cleaning.gif"
          alt="Hygiene Verified"
          className="w-6 h-6 rounded-lg object-cover shrink-0"
        />
        <span className="text-[10px] sm:text-[11px] font-black uppercase text-emerald-800 tracking-wide">
          Smart Restroom Hygiene
        </span>
        <span className="text-slate-300 hidden xs:inline">•</span>
        <span className="text-[10px] sm:text-[11px] font-bold text-slate-600">
          IoT Telemetry &amp; QR Feedback
        </span>
      </div>
    </div>
  );
}
