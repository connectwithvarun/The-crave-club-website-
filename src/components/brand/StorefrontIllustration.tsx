import React from "react";

interface StorefrontIllustrationProps {
  className?: string;
  signText?: string;
}

/**
 * Original hand-drawn black-and-cream retro café storefront illustration
 * with vintage striped awnings, brickwork, signage, smiling burger mascot,
 * and floating red-line clouds inspired by retro fast-food posters.
 */
export function StorefrontIllustration({
  className = "",
  signText = "CRAVE CLUB",
}: StorefrontIllustrationProps) {
  return (
    <svg
      viewBox="0 0 900 470"
      className={`w-full h-auto select-none ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Hand-drawn retro The Crave Club storefront illustration with burger mascot"
    >
      {/* Left retro hand-drawn cloud */}
      <g stroke="#000000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.72">
        <path d="M58 205 C50 205 46 196 52 190 C50 176 68 170 76 179 C84 166 108 168 112 183 C124 183 128 205 112 205 Z" />
        <path d="M135 232 C128 232 126 223 132 219 C132 210 144 206 150 213 C158 204 176 207 177 219 C185 220 185 232 174 232 Z" />
        <path d="M14 272 H68" />
        <path d="M40 282 H88" />
      </g>

      {/* Right retro hand-drawn cloud */}
      <g stroke="#000000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.72">
        <path d="M745 190 C735 190 732 178 740 172 C740 156 762 152 770 164 C782 148 814 152 817 170 C834 170 838 190 818 190 Z" />
        <path d="M768 242 H826" />
        <path d="M792 254 H862" />
      </g>

      {/* Ground sparkle stars & grass tufts */}
      <g fill="#000000">
        <path d="M150 388 L154 374 L158 388 L164 380 L160 392 Z" />
        <path d="M740 392 L746 376 L750 390 L758 382 L754 396 Z" />
      </g>

      {/* Original smiling Burger Mascot peeking above the rooftop sign */}
      <g transform="translate(388, 12) rotate(-5, 62, 65)">
        {/* Mascot shadow outline */}
        <path
          d="M14 68 C14 26 110 26 110 68 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Sesame seeds */}
        <ellipse cx="40" cy="43" rx="3.2" ry="1.8" transform="rotate(-20 40 43)" fill="#000000" />
        <ellipse cx="62" cy="36" rx="3.2" ry="1.8" transform="rotate(10 62 36)" fill="#000000" />
        <ellipse cx="83" cy="44" rx="3.2" ry="1.8" transform="rotate(24 83 44)" fill="#000000" />
        <ellipse cx="52" cy="50" rx="2.6" ry="1.5" fill="#000000" />
        <ellipse cx="75" cy="51" rx="2.6" ry="1.5" fill="#000000" />
        {/* Happy cartoon eyes & big grin */}
        <path d="M40 59 Q46 53 52 59" stroke="#000000" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M72 59 Q78 53 84 59" stroke="#000000" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M47 64 Q62 76 77 64" stroke="#000000" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        {/* Wavy lettuce layer */}
        <path
          d="M10 73 C22 65 34 81 46 72 C58 63 68 81 80 72 C92 63 102 80 114 73 C118 76 116 83 108 83 L16 83 C8 83 6 76 10 73 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        {/* Melting cheese drip */}
        <path
          d="M14 82 H110 V89 L94 98 L82 88 L64 100 L48 88 L30 97 L14 89 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Thick patty */}
        <rect
          x="12"
          y="91"
          width="100"
          height="16"
          rx="8"
          fill="#000000"
          stroke="#000000"
          strokeWidth="3"
        />
        <line x1="26" y1="98" x2="36" y2="98" stroke="#FFF9E7" strokeWidth="2" strokeLinecap="round" />
        <line x1="56" y1="100" x2="68" y2="100" stroke="#FFF9E7" strokeWidth="2" strokeLinecap="round" />
        <line x1="84" y1="97" x2="96" y2="97" stroke="#FFF9E7" strokeWidth="2" strokeLinecap="round" />
        {/* Bottom bun */}
        <path
          d="M16 106 H108 C110 122 98 128 62 128 C26 128 14 122 16 106 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Main Building Left Side Wall (perspective brick wall) */}
      <path
        d="M180 220 L278 190 L278 415 L180 405 Z"
        fill="#FFF9E7"
        stroke="#000000"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* Perspective roof lip left */}
      <path
        d="M168 214 L278 176 L278 196 L168 228 Z"
        fill="#FFF9E7"
        stroke="#000000"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Main Building Front Facade */}
      <path
        d="M278 190 L702 222 L702 425 L278 415 Z"
        fill="#FFF9E7"
        stroke="#000000"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* Front roof cornice */}
      <path
        d="M278 176 L716 210 L716 229 L278 196 Z"
        fill="#FFF9E7"
        stroke="#000000"
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* Hand-drawn brick lines on left wall */}
      <g stroke="#000000" strokeWidth="2.4" strokeLinecap="round">
        <path d="M192 238 L266 216" />
        <path d="M192 260 L226 250" />
        <path d="M238 246 L266 238" />
        <path d="M192 350 L220 342" />
        <path d="M234 338 L268 329" />
        <path d="M192 374 L268 354" />
        <path d="M198 394 L228 386" />
        <path d="M244 382 L268 375" />
      </g>

      {/* Hand-drawn brick accents on front facade */}
      <g stroke="#000000" strokeWidth="2.4" strokeLinecap="round">
        <path d="M294 218 H326" />
        <path d="M342 222 H380" />
        <path d="M312 236 H356" />
        <path d="M620 236 L678 240" />
        <path d="M636 254 L690 258" />
        <path d="M610 272 L652 275" />
        <path d="M292 374 H316" />
        <path d="M662 380 H692" />
      </g>

      {/* Giant Rooftop Retro Signage Box */}
      <g>
        {/* 3D depth side */}
        <path
          d="M292 108 L322 96 L322 192 L292 184 Z"
          fill="#000000"
          stroke="#000000"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M296 116 L316 108 L316 184 L296 178 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="2.5"
        />
        {/* Main Sign Face */}
        <path
          d="M322 96 L628 128 L628 214 L322 192 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M332 106 L618 136 L618 204 L332 184 Z"
          fill="none"
          stroke="#000000"
          strokeWidth="2.5"
        />
        {/* Bold Signage Text */}
        <text
          x="475"
          y="174"
          textAnchor="middle"
          fontFamily="var(--font-display), Anton, Impact, sans-serif"
          fontSize="60"
          letterSpacing="1"
          fill="#000000"
          transform="skewY(5.6) translate(-18, -44)"
        >
          {signText}
        </text>
      </g>

      {/* Left Side Striped Awning */}
      <g>
        <path
          d="M170 296 L262 252 L262 292 L170 330 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path d="M188 287 L188 323" stroke="#000000" strokeWidth="10" />
        <path d="M214 275 L214 311" stroke="#000000" strokeWidth="10" />
        <path d="M240 262 L240 299" stroke="#000000" strokeWidth="10" />
        {/* Side Window */}
        <path
          d="M194 328 L256 304 L256 372 L194 388 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <line x1="210" y1="336" x2="226" y2="356" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="224" y1="328" x2="238" y2="346" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Front Double Windows & Center Doors */}
      {/* Left front window */}
      <rect x="304" y="310" width="114" height="90" fill="#FFF9E7" stroke="#000000" strokeWidth="4.5" />
      <line x1="324" y1="326" x2="366" y2="372" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="344" y1="324" x2="386" y2="370" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />

      {/* Center Double Door */}
      <rect x="434" y="318" width="106" height="98" fill="#FFF9E7" stroke="#000000" strokeWidth="4.5" />
      <line x1="487" y1="318" x2="487" y2="416" stroke="#000000" strokeWidth="4" />
      <rect x="444" y="330" width="33" height="50" fill="none" stroke="#000000" strokeWidth="3" />
      <rect x="497" y="330" width="33" height="50" fill="none" stroke="#000000" strokeWidth="3" />
      <circle cx="477" cy="378" r="3.5" fill="#000000" />
      <circle cx="497" cy="378" r="3.5" fill="#000000" />

      {/* Right front window */}
      <rect x="556" y="316" width="122" height="92" fill="#FFF9E7" stroke="#000000" strokeWidth="4.5" />
      <line x1="582" y1="334" x2="626" y2="380" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="604" y1="330" x2="644" y2="374" stroke="#000000" strokeWidth="2.5" strokeLinecap="round" />

      {/* Vintage Front Striped Awning */}
      <g>
        <path
          d="M294 252 L696 276 L712 320 L270 304 Z"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Alternating thick black stripes */}
        <path d="M312 253 L340 255 L322 306 L290 305 Z" fill="#000000" />
        <path d="M368 256 L396 258 L384 308 L352 307 Z" fill="#000000" />
        <path d="M424 260 L452 262 L446 310 L414 309 Z" fill="#000000" />
        <path d="M480 263 L508 265 L508 313 L476 311 Z" fill="#000000" />
        <path d="M536 266 L564 268 L570 315 L538 314 Z" fill="#000000" />
        <path d="M592 270 L620 272 L632 317 L600 316 Z" fill="#000000" />
        <path d="M648 273 L676 275 L694 319 L662 318 Z" fill="#000000" />
        {/* Scalloped awning valence */}
        <path
          d="M270 304 C282 324 306 324 318 306 C330 326 354 326 366 307 C378 327 402 327 414 309 C426 329 450 329 462 311 C474 331 498 331 510 313 C522 333 546 333 558 315 C570 335 594 335 606 316 C618 336 642 336 654 318 C666 338 690 338 712 320"
          fill="#FFF9E7"
          stroke="#000000"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
