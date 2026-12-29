"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Check } from "lucide-react";

export interface City {
  name: string;
  slug: string;
}

interface LocationMenuProps {
  cities: City[];
  defaultLabel?: string;
  className?: string;
}

export default function LocationMenu({
  cities,
  defaultLabel = "Location",
  className = "",
}: LocationMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const activeCity = cities.find((c) => pathname === `/used-cars/${c.slug}`);
  const label = activeCity?.name ?? defaultLabel;

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-white/25  px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:border-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 text-white/85 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-52 origin-top-right overflow-hidden rounded-2xl border border-white/15  p-1.5 text-white shadow-2xl backdrop-blur-md"
        >
          {cities.map((c) => {
            const isSelected = activeCity?.slug === c.slug;
            return (
              <Link
                key={c.slug}
                href={`/used-cars/${c.slug}`}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-sm transition ${
                  isSelected
                    ? "bg-white/15 font-semibold text-white"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span>{c.name}</span>
                {isSelected && <Check className="h-4 w-4 text-white" />}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}