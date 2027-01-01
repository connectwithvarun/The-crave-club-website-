import React from "react";

interface CraveLogoProps {
  variant?: "nav" | "hero" | "dark" | "mono-black" | "mono-cream";
  className?: string;
}

/**
 * Original custom wordmark for THE CRAVE CLUB.
 * Heavy condensed uppercase poster proportions with crisp cream/red/black contrast.
 */
export function CraveLogo({ variant = "nav", className = "" }: CraveLogoProps) {
  if (variant === "hero") {
    return (
      <div className={`flex flex-col items-center select-none ${className}`}>
        <span
          className="font-display text-[#FFF9E7] tracking-[0.04em] leading-none mb-1 sm:mb-2"
          style={{
            fontSize: "clamp(1.6rem, 4.2vw, 3.6rem)",
            WebkitTextStroke: "1.5px rgba(0,0,0,0.08)",
          }}
        >
          THE
        </span>
        <h1
          className="font-display text-[#FFF9E7] text-center uppercase leading-[0.84] tracking-[-0.02em]"
          style={{
            fontSize: "clamp(4.1rem, 15.5vw, 13.5rem)",
            textShadow: "0 6px 0 rgba(0,0,0,0.16)",
          }}
        >
          CRAVE CLUB
        </h1>
      </div>
    );
  }

  if (variant === "mono-black") {
    return (
      <span
        className={`font-display inline-flex items-center tracking-tight text-[#000000] uppercase leading-none ${className}`}
      >
        CRAVE CLUB
      </span>
    );
  }

  if (variant === "mono-cream") {
    return (
      <span
        className={`font-display inline-flex items-center tracking-tight text-[#FFF9E7] uppercase leading-none ${className}`}
      >
        CRAVE CLUB
      </span>
    );
  }

  // Default compact floating navbar logo: cream letters with bright red outline/glow
  return (
    <span className={`inline-flex items-center gap-1.5 select-none ${className}`}>
      <svg
        viewBox="0 0 218 46"
        className="h-8 sm:h-9 w-auto"
        role="img"
        aria-label="THE CRAVE CLUB"
      >
        <text
          x="109"
          y="36"
          textAnchor="middle"
          fontFamily="var(--font-display), Anton, Impact, sans-serif"
          fontSize="36"
          letterSpacing="0.5"
          fill="#FFF9E7"
          stroke="#D51519"
          strokeWidth="7"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        >
          CRAVE CLUB
        </text>
      </svg>
    </span>
  );
}
