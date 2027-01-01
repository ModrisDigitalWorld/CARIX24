// "use client";

// import { useState, useEffect, useRef } from "react";
// import Link from "next/link";
// import {
//   ChevronLeft,
//   ChevronRight,
//   Pause,
//   Play,
//   ShieldCheck,
//   Zap,
//   Handshake,
//   Search,
// } from "lucide-react";

// const SLIDES = [
//   {
//     id: 1,
//     badge: "100% Verified Listings",
//     icon: ShieldCheck,
//     title: "Buy and sell certified used cars with confidence",
//     subtitle:
//       "Every listing is reviewed. Every deal is coordinated by our team. No contact details shared.",
//     image:
//       "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1800&q=80",
//     overlay: "from-slate-950/85 via-slate-900/60 to-slate-950/75",
//     highlight: "200+ Point Inspection",
//   },
//   {
//     id: 2,
//     badge: "Go Electric",
//     icon: Zap,
//     title: "Drive the future with certified pre-owned EVs",
//     subtitle:
//       "Battery-health tested electric vehicles with transparent pricing and warranty options.",
//     image:
//       "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1800&q=80",
//     overlay: "from-emerald-950/85 via-slate-900/60 to-slate-950/80",
//     highlight: "Verified Battery Health",
//   },
//   {
//     id: 3,
//     badge: "Zero Spam Selling",
//     icon: Handshake,
//     title: "Sell your car without endless calls or haggling",
//     subtitle:
//       "Get a fair valuation and let our team handle inspections, buyers, and paperwork end-to-end.",
//     image:
//       "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=80",
//     overlay: "from-indigo-950/85 via-slate-900/60 to-slate-950/80",
//     highlight: "Same-Day Valuation",
//   },
// ];

// const AUTO_SLIDE_MS = 4500;

// export default function HeroSection() {
//   const [current, setCurrent] = useState(0);
//   const [autoPlay, setAutoPlay] = useState(true);
//   const [progressKey, setProgressKey] = useState(0);
//   const touchStartX = useRef<number | null>(null);

//   const goTo = (index: number) => {
//     const wrapped = (index + SLIDES.length) % SLIDES.length;
//     setCurrent(wrapped);
//     setProgressKey((k) => k + 1);
//   };

//   const nextSlide = () => goTo(current + 1);
//   const prevSlide = () => goTo(current - 1);

//   // Guaranteed auto-slide loop (resets timer whenever user manually changes slide)
//   useEffect(() => {
//     if (!autoPlay) return;

//     const id = window.setInterval(() => {
//       setCurrent((prev) => (prev + 1) % SLIDES.length);
//       setProgressKey((k) => k + 1);
//     }, AUTO_SLIDE_MS);

//     return () => window.clearInterval(id);
//   }, [autoPlay, progressKey]);

//   // Resume cleanly when returning to the tab
//   useEffect(() => {
//     const onVisibility = () => {
//       if (document.visibilityState === "visible" && autoPlay) {
//         setProgressKey((k) => k + 1);
//       }
//     };
//     document.addEventListener("visibilitychange", onVisibility);
//     return () => document.removeEventListener("visibilitychange", onVisibility);
//   }, [autoPlay]);

//   const chipClass =
//     "rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/25";

//   const activeSlide = SLIDES[current];
//   const ActiveIcon = activeSlide.icon;

//   return (
//     <section
//       className="relative isolate min-h-[540px] w-full overflow-hidden bg-slate-950 md:min-h-[600px]"
//       aria-roledescription="carousel"
//       aria-label="Featured highlights"
//       onTouchStart={(e) => {
//         touchStartX.current = e.touches[0]?.clientX ?? null;
//       }}
//       onTouchEnd={(e) => {
//         if (touchStartX.current === null) return;
//         const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
//         if (Math.abs(delta) > 50) {
//           delta < 0 ? nextSlide() : prevSlide();
//         }
//         touchStartX.current = null;
//       }}
//     >
//       {/* Horizontal Sliding Background Track */}
//       <div
//         className="absolute inset-0 -z-10 flex h-full w-full transition-transform duration-700 ease-in-out"
//         style={{ transform: `translateX(-${current * 100}%)` }}
//       >
//         {SLIDES.map((slide) => (
//           <div key={slide.id} className="relative h-full w-full shrink-0">
//             <img
//               src={slide.image}
//               alt={slide.title}
//               className="h-full w-full object-cover object-center"
//             />
//             <div
//               className={`absolute inset-0 bg-gradient-to-b ${slide.overlay}`}
//             />
//           </div>
//         ))}
//       </div>

//       {/* Main Content */}
//       <div className="relative mx-auto flex min-h-[540px] max-w-7xl flex-col items-center justify-center px-4 py-16 text-center text-white md:min-h-[600px]">
//         {/* Sliding Copy */}
//         <div className="w-full max-w-3xl overflow-hidden">
//           <div
//             className="flex transition-transform duration-700 ease-in-out"
//             style={{ transform: `translateX(-${current * 100}%)` }}
//           >
//             {SLIDES.map((slide) => {
//               const Icon = slide.icon;
//               return (
//                 <div
//                   key={slide.id}
//                   className="flex w-full shrink-0 flex-col items-center justify-center px-2"
//                 >
//                   <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-white/95 backdrop-blur-md">
//                     <Icon className="h-3.5 w-3.5 text-brand" />
//                     {slide.badge}
//                     <span className="h-1 w-1 rounded-full bg-white/40" />
//                     <span className="text-white/80">{slide.highlight}</span>
//                   </span>

//                   <h1 className="text-3xl font-bold tracking-tight sm:text-5xl md:leading-[1.1]">
//                     {slide.title}
//                   </h1>

//                   <p className="mx-auto mt-4 max-w-2xl text-base text-slate-200 sm:text-lg">
//                     {slide.subtitle}
//                   </p>
//                 </div>
//               );
//             })}
//           </div>
//         </div>

//         {/* Search Form */}
//         <form
//           action="/buy-cars"
//           role="search"
//           className="mx-auto mt-8 flex w-full max-w-xl items-center gap-2 rounded-full border border-white/20 bg-white/95 p-1.5 shadow-2xl shadow-black/30 backdrop-blur-md transition focus-within:ring-2 focus-within:ring-brand"
//         >
//           <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
//           <input
//             name="q"
//             type="search"
//             placeholder="Search by brand or model..."
//             aria-label="Search cars"
//             className="w-full flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none sm:text-base"
//           />
//           <button
//             type="submit"
//             className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark sm:text-base"
//           >
//             Search
//           </button>
//         </form>

//         {/* Quick Action Chips */}
//         <div className="mt-6 flex flex-wrap justify-center gap-2.5">
//           <Link href="/buy-cars" className={chipClass}>
//             Buy car
//           </Link>
//           <Link href="/buy-cars?fuel=electric" className={chipClass}>
//             Explore EVs
//           </Link>
//           <Link href="/sell-car" className={chipClass}>
//             Sell car
//           </Link>
//         </div>

//         {/* Slider Controls + Progress Indicators */}
//         <div className="mt-10 flex items-center gap-3">
//           <button
//             type="button"
//             onClick={prevSlide}
//             aria-label="Previous slide"
//             className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/25"
//           >
//             <ChevronLeft className="h-4 w-4" />
//           </button>

//           <div
//             className="flex items-center gap-2"
//             role="tablist"
//             aria-label="Slide selector"
//           >
//             {SLIDES.map((slide, idx) => {
//               const active = idx === current;
//               return (
//                 <button
//                   key={slide.id}
//                   type="button"
//                   role="tab"
//                   aria-selected={active}
//                   aria-label={`Go to slide ${idx + 1}: ${slide.badge}`}
//                   onClick={() => goTo(idx)}
//                   className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${
//                     active
//                       ? "w-12 bg-white/30"
//                       : "w-2.5 bg-white/40 hover:bg-white/60"
//                   }`}
//                 >
//                   {active && autoPlay && (
//                     <span
//                       key={progressKey}
//                       className="block h-full w-full origin-left bg-brand hero-progress"
//                       style={{ animationDuration: `${AUTO_SLIDE_MS}ms` }}
//                     />
//                   )}
//                 </button>
//               );
//             })}
//           </div>

//           <button
//             type="button"
//             onClick={nextSlide}
//             aria-label="Next slide"
//             className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/25"
//           >
//             <ChevronRight className="h-4 w-4" />
//           </button>

//           <button
//             type="button"
//             onClick={() => setAutoPlay((v) => !v)}
//             aria-label={autoPlay ? "Pause auto-slide" : "Resume auto-slide"}
//             className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/25"
//           >
//             {autoPlay ? (
//               <Pause className="h-3.5 w-3.5" />
//             ) : (
//               <Play className="h-3.5 w-3.5" />
//             )}
//           </button>
//         </div>

//         {/* Screen-reader / subtle active indicator */}
//         <span className="sr-only">
//           Slide {current + 1} of {SLIDES.length}: {activeSlide.title}
//           <ActiveIcon className="hidden" />
//         </span>
//       </div>

//       <style jsx>{`
//         .hero-progress {
//           animation-name: heroSlideProgress;
//           animation-timing-function: linear;
//           animation-fill-mode: forwards;
//         }
//         @keyframes heroSlideProgress {
//           from {
//             transform: scaleX(0);
//           }
//           to {
//             transform: scaleX(1);
//           }
//         }
//       `}</style>
//     </section>
//   );
// }



"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ShieldCheck,
  Zap,
  Handshake,
  Search,
  ArrowUpRight,
} from "lucide-react";

const SLIDES = [
  {
    id: 1,
    badge: "100% Verified Listings",
    icon: ShieldCheck,
    title: "Buy and sell certified used cars with confidence",
    subtitle:
      "Every listing is reviewed. Every deal is coordinated by our team. No contact details shared.",
    image:
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1800&q=80",
    highlight: "200+ Point Inspection",
  },
  {
    id: 2,
    badge: "Go Electric",
    icon: Zap,
    title: "Drive the future with certified pre-owned EVs",
    subtitle:
      "Battery-health tested electric vehicles with transparent pricing and warranty options.",
    image:
      "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1800&q=80",
    highlight: "Verified Battery Health",
  },
  {
    id: 3,
    badge: "Zero Spam Selling",
    icon: Handshake,
    title: "Sell your car without endless calls or haggling",
    subtitle:
      "Get a fair valuation and let our team handle inspections, buyers, and paperwork end-to-end.",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=80",
    highlight: "Same-Day Valuation",
  },
];

const AUTO_SLIDE_MS = 4500;

export default function HeroSection() {
  const [current, setCurrent] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [progressKey, setProgressKey] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const goTo = (index: number) => {
    const wrapped = (index + SLIDES.length) % SLIDES.length;
    setCurrent(wrapped);
    setProgressKey((k) => k + 1);
  };

  const nextSlide = () => goTo(current + 1);
  const prevSlide = () => goTo(current - 1);

  useEffect(() => {
    if (!autoPlay) return;

    const id = window.setInterval(() => {
      setCurrent((prev) => (prev + 1) % SLIDES.length);
      setProgressKey((k) => k + 1);
    }, AUTO_SLIDE_MS);

    return () => window.clearInterval(id);
  }, [autoPlay, progressKey]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && autoPlay) {
        setProgressKey((k) => k + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [autoPlay]);

  const chipClass =
    "inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/55 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:border-white/40 hover:bg-slate-900/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

  const ctrlBtnClass =
    "flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-950/55 text-white backdrop-blur-md transition hover:border-white/40 hover:bg-slate-900/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

  const activeSlide = SLIDES[current];

  return (
    <section
      className="relative isolate min-h-[540px] w-full overflow-hidden bg-slate-950 md:min-h-[600px]"
      aria-roledescription="carousel"
      aria-label="Featured highlights"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (Math.abs(delta) > 50) {
          delta < 0 ? nextSlide() : prevSlide();
        }
        touchStartX.current = null;
      }}
    >
      {/* Background Photo Track */}
      <div
        className="absolute inset-0 -z-10 flex h-full w-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {SLIDES.map((slide) => (
          <div key={slide.id} className="relative h-full w-full shrink-0">
            <img
              src={slide.image}
              alt={slide.title}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-slate-950/90" />
          </div>
        ))}
      </div>

      {/* Foreground Content */}
      <div className="relative mx-auto flex min-h-[540px] max-w-7xl flex-col items-center justify-center px-4 py-16 text-center text-white sm:px-6 md:min-h-[600px]">
        {/* Sliding Copy */}
        <div className="w-full max-w-3xl overflow-hidden">
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {SLIDES.map((slide) => {
              const Icon = slide.icon;
              return (
                <div
                  key={slide.id}
                  className="flex w-full shrink-0 flex-col items-center justify-center px-2"
                >
                  {/* <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/60 px-4 py-1.5 text-xs font-medium tracking-wide text-slate-100 backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-brand" />
                    <Icon className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>{slide.badge}</span>
                    <span className="text-white/30" aria-hidden="true">
                      •
                    </span>
                    <span className="text-slate-300">{slide.highlight}</span>
                  </div> */}

                  <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl md:leading-[1.1]">
                    {slide.title}
                  </h1>

                  <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                    {slide.subtitle}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Search Bar */}
        <form
          action="/buy-cars"
          role="search"
          className="mx-auto mt-8 flex w-full max-w-xl items-center gap-2 rounded-2xl border border-white/15 bg-white p-1.5 shadow-2xl shadow-black/40 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/25 sm:rounded-full"
        >
          <Search
            className="ml-3.5 h-5 w-5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <input
            name="q"
            type="search"
            placeholder="Search by brand, model, or city..."
            aria-label="Search cars"
            className="w-full flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none sm:text-base"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:rounded-full sm:px-6 sm:text-base"
          >
            Search
          </button>
        </form>

        {/* Quick Action Chips */}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link href="/buy-cars" className={chipClass}>
            Buy car
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          </Link>
          <Link href="/buy-cars?fuel=electric" className={chipClass}>
            Explore EVs
          </Link>
          <Link href="/sell-car" className={chipClass}>
            Sell car
          </Link>
        </div>

        {/* Slider Controls + Progress Dots */}
        <div className="mt-10 flex items-center gap-3">
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous slide"
            className={ctrlBtnClass}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/50 px-3 py-2 backdrop-blur-md"
            role="tablist"
            aria-label="Slide selector"
          >
            {SLIDES.map((slide, idx) => {
              const active = idx === current;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to slide ${idx + 1}: ${slide.badge}`}
                  onClick={() => goTo(idx)}
                  className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    active
                      ? "w-12 bg-white/25"
                      : "w-2.5 bg-white/40 hover:bg-white/65"
                  }`}
                >
                  {active && (
                    <span
                      key={progressKey}
                      className={`block h-full w-full origin-left bg-brand hero-progress ${
                        autoPlay ? "is-playing" : "is-paused"
                      }`}
                      style={{ animationDuration: `${AUTO_SLIDE_MS}ms` }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next slide"
            className={ctrlBtnClass}
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            aria-label={autoPlay ? "Pause auto-slide" : "Resume auto-slide"}
            aria-pressed={!autoPlay}
            className={ctrlBtnClass}
          >
            {autoPlay ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <span className="sr-only" aria-live="polite">
          Slide {current + 1} of {SLIDES.length}: {activeSlide.title}
        </span>
      </div>

      <style jsx>{`
        .hero-progress {
          animation-name: heroSlideProgress;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
        }
        .hero-progress.is-playing {
          animation-play-state: running;
        }
        .hero-progress.is-paused {
          animation-play-state: paused;
        }
        @keyframes heroSlideProgress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-progress {
            animation: none;
            transform: scaleX(1);
          }
        }
      `}</style>
    </section>
  );
}