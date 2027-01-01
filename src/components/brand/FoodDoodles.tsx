import React from "react";

export function ScallopDivider({
  fill = "#FFF9E7",
  bg = "#D51519",
  flip = false,
  className = "",
}: {
  fill?: string;
  bg?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`w-full overflow-hidden leading-none ${flip ? "rotate-180" : ""} ${className}`}
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="w-full h-10 sm:h-14 md:h-16 block"
      >
        <path
          d="M0,72 L0,38 C22,38 24,10 42,10 C60,10 60,46 82,46 C104,46 106,12 128,12 C150,12 152,44 176,44 C200,44 202,6 226,6 C250,6 252,48 278,48 C304,48 308,14 332,14 C356,14 358,42 384,42 C410,42 414,8 438,8 C462,8 466,46 492,46 C518,46 520,12 546,12 C572,12 576,44 602,44 C628,44 630,6 656,6 C682,6 686,48 712,48 C738,48 742,14 768,14 C794,14 796,42 824,42 C852,42 854,8 880,8 C906,8 910,46 936,46 C962,46 966,12 992,12 C1018,12 1020,44 1048,44 C1076,44 1078,6 1104,6 C1130,6 1134,48 1160,48 C1186,48 1190,14 1216,14 C1242,14 1244,44 1272,44 C1300,44 1302,10 1328,10 C1354,10 1358,46 1384,46 C1410,46 1418,22 1440,22 L1440,72 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}

export function BurgerDoodle({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M10 30C10 14 54 14 54 30H10Z" fill="#FFF9E7" stroke="#000000" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="24" cy="21" r="2" fill="#000000" />
      <circle cx="34" cy="18" r="2" fill="#000000" />
      <circle cx="42" cy="23" r="2" fill="#000000" />
      <path d="M8 35C16 29 24 41 32 35C40 29 48 41 56 35" stroke="#D51519" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="9" y="40" width="46" height="8" rx="4" fill="#000000" />
      <path d="M12 49H52C52 56 44 58 32 58C20 58 12 56 12 49Z" fill="#FFF9E7" stroke="#000000" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function PizzaDoodle({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M12 18L54 12L30 56L12 18Z" fill="#FFF9E7" stroke="#000000" strokeWidth="4" strokeLinejoin="round" />
      <path d="M11 18L54 12" stroke="#D51519" strokeWidth="6" strokeLinecap="round" />
      <circle cx="28" cy="27" r="4" fill="#D51519" stroke="#000000" strokeWidth="2.5" />
      <circle cx="38" cy="24" r="3.5" fill="#D51519" stroke="#000000" strokeWidth="2.5" />
      <circle cx="31" cy="39" r="3.5" fill="#D51519" stroke="#000000" strokeWidth="2.5" />
    </svg>
  );
}

export function FriesDoodle({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="18" y="10" width="6" height="24" rx="2" transform="rotate(-12 18 10)" fill="#FFF9E7" stroke="#000000" strokeWidth="3.5" />
      <rect x="28" y="7" width="6" height="26" rx="2" fill="#FFF9E7" stroke="#000000" strokeWidth="3.5" />
      <rect x="39" y="11" width="6" height="24" rx="2" transform="rotate(14 39 11)" fill="#FFF9E7" stroke="#000000" strokeWidth="3.5" />
      <path d="M14 28L50 28L45 56H19L14 28Z" fill="#D51519" stroke="#000000" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="32" cy="42" r="5" fill="#FFF9E7" stroke="#000000" strokeWidth="2.5" />
    </svg>
  );
}

export function ShakeDoodle({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M36 22L44 6" stroke="#000000" strokeWidth="4" strokeLinecap="round" />
      <path d="M18 24C18 14 46 14 46 24Z" fill="#FFF9E7" stroke="#000000" strokeWidth="4" strokeLinejoin="round" />
      <path d="M16 24H48L43 56H21L16 24Z" fill="#D51519" stroke="#000000" strokeWidth="4" strokeLinejoin="round" />
      <line x1="19" y1="36" x2="45" y2="36" stroke="#FFF9E7" strokeWidth="3.5" />
    </svg>
  );
}

export function StarburstBadge({
  text,
  bg = "#000000",
  color = "#FFF9E7",
  className = "",
}: {
  text: string;
  bg?: string;
  color?: string;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 120 120" className="w-full h-full animate-spin-slow" aria-hidden="true">
        <path
          d="M60 2L69 20L88 11L87 31L108 32L96 49L114 60L96 71L108 88L87 89L88 109L69 100L60 118L51 100L32 109L33 89L12 88L24 71L6 60L24 49L12 32L33 31L32 11L51 20Z"
          fill={bg}
          stroke="#000000"
          strokeWidth="3"
        />
      </svg>
      <span
        className="font-display absolute text-center leading-[0.9] tracking-tight px-2"
        style={{ color, fontSize: "clamp(0.85rem, 1.3vw, 1.15rem)" }}
      >
        {text}
      </span>
    </div>
  );
}

export function HandArrow({
  className = "w-14 h-10",
  color = "#000000",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg viewBox="0 0 90 50" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 12C28 8 54 14 78 36"
        stroke={color}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M64 38L80 38L77 22"
        stroke={color}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DietaryDot({ dietary }: { dietary: "veg" | "non_veg" | "egg" }) {
  const color =
    dietary === "veg"
      ? "#15803D"
      : dietary === "non_veg"
      ? "#D51519"
      : "#B45309";
  const label =
    dietary === "veg" ? "Vegetarian" : dietary === "non_veg" ? "Non-Vegetarian" : "Contains Egg";

  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 rounded-[3px] border-[1.5px] shrink-0 bg-[#FFF9E7]"
      style={{ borderColor: color }}
      title={label}
      aria-label={label}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}
