/* eslint-disable react-hooks/set-state-in-effect */
// src/components/Footer.tsx
"use client";

import { useEffect, useState } from "react";

export function Footer() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="bg-[#171717] text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div className="max-w-md space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-[#171717]">
                HS
              </span>
              <span className="text-lg font-bold tracking-tight">
                HotSpots Beauty
              </span>
            </div>
            <p className="text-sm leading-relaxed text-neutral-400">
              HotSpots is a beauty marketplace designed to connect clients with
              trusted beauty professionals making beauty services easy to book
              and businesses easy to run.
            </p>
          </div>
          <div className="text-xs text-neutral-400">
            <p>24/7 Customer Support • Verified Professionals</p>
            <p className="mt-1">© {year} HotSpots Beauty</p>
          </div>
        </div>
      </div>
    </footer>
  );
}