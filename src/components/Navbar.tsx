"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#F3E6E2] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6A042D] text-xs font-extrabold tracking-tight text-white">
            HS
          </span>
          <span className="text-base font-bold tracking-tight text-[#1F1A1C]">
            HotSpots Beauty
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          <Link
            href="/#services"
            className="text-sm font-medium text-[#4B4044] transition hover:text-[#6A042D]"
          >
            Explore Services
          </Link>
          <Link
            href="/#how-it-works"
            className="text-sm font-medium text-[#4B4044] transition hover:text-[#6A042D]"
          >
            How It Works
          </Link>
          <Link
            href="/#services"
            className="rounded-lg bg-[#6A042D] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#520322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] focus-visible:ring-offset-2"
          >
            Book Your Glow
          </Link>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#1F1A1C] hover:bg-[#FDF0F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer (matches screenshot 2) */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t border-[#F3E6E2] bg-white px-4 pb-6 pt-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-md py-2 text-sm font-semibold text-[#6A042D] underline underline-offset-4"
            >
              Home
            </Link>
            <Link
              href="/#services"
              onClick={() => setMobileOpen(false)}
              className="rounded-md py-2 text-sm font-medium text-[#3B3034]"
            >
              Browse Services
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-md py-2 text-sm font-medium text-[#3B3034]"
            >
              How It Works
            </Link>
            <Link
              href="/#services"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#6A042D] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Book Now
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}