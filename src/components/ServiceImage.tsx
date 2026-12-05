"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

interface ServiceImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function ServiceImage({ src, alt, className = "" }: ServiceImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FDECE4] to-[#FDF0F4] text-[#6A042D] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="h-7 w-7 opacity-70" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
}