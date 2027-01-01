import { NextResponse } from "next/server";
import { currentPublication, getStoredPdf } from "@/lib/pdf-publication";
import { jsPDF } from "jspdf";
import { getPublicSiteData } from "@/lib/data";
import { formatINRPlain } from "@/lib/format";
import type { MenuItemRecord } from "@/types/database";

export const dynamic = "force-dynamic";

const RED = [213, 21, 25] as const;     // #D51519 exact sampled
const CREAM = [255, 249, 231] as const; // #FFF9E7 exact sampled
const BLACK = [0, 0, 0] as const;       // #000000 exact sampled

function drawPageFrame(doc: jsPDF, pageNum: number, title: string, subtitle: string, tagline: string) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Warm cream background
  doc.setFillColor(...CREAM);
  doc.rect(0, 0, w, h, "F");

  // Outer poster border
  doc.setDrawColor(...BLACK);
  doc.setLineWidth(1.2);
  doc.rect(6, 6, w - 12, h - 12);

  // Red top banner
  doc.setFillColor(...RED);
  doc.rect(6, 6, w - 12, 34, "F");

  // Top bar pill
  doc.setFillColor(...BLACK);
  doc.roundedRect(14, 11, 56, 8, 2, 2, "F");
  doc.setTextColor(...CREAM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("THE CRAVE CLUB", 42, 16.5, { align: "center" });

  // Page number badge
  doc.setFillColor(...CREAM);
  doc.roundedRect(w - 38, 11, 24, 8, 2, 2, "F");
  doc.setTextColor(...RED);
  doc.setFontSize(9);
  doc.text(`PAGE 0${pageNum}`, w - 26, 16.5, { align: "center" });

  // Page Heading
  doc.setTextColor(...CREAM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(title.toUpperCase(), w / 2, 29, { align: "center" });

  doc.setFontSize(9);
  doc.text(subtitle.toUpperCase(), w / 2, 35.5, { align: "center" });

  // Bottom footer bar
  doc.setFillColor(...BLACK);
  doc.rect(6, h - 18, w - 12, 12, "F");
  doc.setTextColor(...CREAM);
  doc.setFontSize(8.5);
  doc.text(tagline, 14, h - 10.5);
  doc.text("GURUGRAM, HARYANA • ALL PRICES IN INR", w - 14, h - 10.5, { align: "right" });
}

function renderItemsBlock(
  doc: jsPDF,
  heading: string,
  items: MenuItemRecord[],
  startY: number,
  pageNumRef: { current: number },
  pageTitle: string,
  tagline: string
): number {
  const w = doc.internal.pageSize.getWidth();
  let y = startY;

  if (y > 245) {
    doc.addPage();
    pageNumRef.current += 1;
    drawPageFrame(doc, pageNumRef.current, pageTitle, "CONTINUED", tagline);
    y = 50;
  }

  // Category section ribbon
  doc.setFillColor(...BLACK);
  doc.roundedRect(14, y, w - 28, 9, 1.5, 1.5, "F");
  doc.setTextColor(...CREAM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(heading.toUpperCase(), 19, y + 6.2);
  y += 14;

  for (const item of items) {
    if (y > 258) {
      doc.addPage();
      pageNumRef.current += 1;
      drawPageFrame(doc, pageNumRef.current, pageTitle, "CONTINUED", tagline);
      y = 50;
    }

    // Dietary square dot
    const isVeg = item.dietary === "veg";
    doc.setDrawColor(isVeg ? 21 : 213, isVeg ? 128 : 21, isVeg ? 61 : 25);
    doc.setLineWidth(0.5);
    doc.rect(15, y - 3.2, 3.6, 3.6);
    doc.setFillColor(isVeg ? 21 : 213, isVeg ? 128 : 21, isVeg ? 61 : 25);
    doc.circle(16.8, y - 1.4, 0.9, "F");

    // Name + Price
    doc.setTextColor(...BLACK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const sigTag = item.is_signature ? " ★" : "";
    const soldTag = !item.is_available ? " (SOLD OUT)" : "";
    doc.text(`${item.name}${sigTag}${soldTag}`, 21, y);

    doc.setTextColor(...RED);
    doc.text(formatINRPlain(item.promo_price_paise ?? item.price_paise), w - 15, y, {
      align: "right",
    });

    y += 4.6;

    // Description
    if (item.short_description) {
      doc.setTextColor(55, 55, 55);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      const lines = doc.splitTextToSize(item.short_description, w - 42);
      doc.text(lines, 21, y);
      y += lines.length * 3.8;
    }

    // Variants line
    if (item.variants && item.variants.length > 0) {
      doc.setTextColor(...BLACK);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      const variantText = item.variants
        .map((v) => `${v.name}: ${formatINRPlain(v.price_paise)}`)
        .join("  |  ");
      doc.text(variantText, 21, y + 0.5);
      y += 4.2;
    }

    // Subtle dashed separator
    doc.setDrawColor(210, 195, 165);
    doc.setLineWidth(0.25);
    doc.line(15, y + 1.5, w - 15, y + 1.5);
    y += 6.5;
  }

  return y + 4;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const inline = searchParams.get("inline") === "1";

  // Keep all existing public links and fall back to the generated menu on storage outages.
  const publication = await currentPublication().catch(() => null);
  if (publication?.path) {
    const file = await getStoredPdf(publication.path).catch(() => null);
    if (file) {
      return new NextResponse(file, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": (inline ? "inline" : "attachment") + '; filename="' + publication.filename + '"',
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    if (searchParams.get("studio") === "1") {
      return new NextResponse("Custom PDF unavailable. Public downloads are using the automatic menu.", { status: 503 });
    }
  }

  const data = await getPublicSiteData().catch(() => null);
  if (!data) {
    return new NextResponse("Menu temporarily unavailable. Please try again.", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "30" },
    });
  }
  const { brand, categories, menuItems, combos, addonGroups } = data;
  const catSlugById = new Map(categories.map((c) => [c.id, c.slug]));
  const itemsBySlug = (slug: string) =>
    menuItems.filter((item) => catSlugById.get(item.category_id) === slug);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageNumRef = { current: 1 };

  // PAGE 01 — FEED YOUR CRAVINGS (Burgers & Fries)
  drawPageFrame(doc, 1, "FEED YOUR CRAVINGS", "Burgers & Loaded Fries", brand.tagline);
  let y = 50;
  y = renderItemsBlock(doc, "The Bun Club — Burgers", itemsBySlug("the-bun-club"), y, pageNumRef, "FEED YOUR CRAVINGS", brand.tagline);
  y = renderItemsBlock(doc, "The Fry Club — Fries", itemsBySlug("the-fry-club"), y, pageNumRef, "FEED YOUR CRAVINGS", brand.tagline);
  const burgerAddons = addonGroups.find((g) => g.name.toLowerCase().includes("meal"));
  if (burgerAddons && burgerAddons.addons?.length && y < 260) {
    doc.setFillColor(...RED);
    doc.roundedRect(14, y, 182, 13, 2, 2, "F");
    doc.setTextColor(...CREAM);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(
      `MAKE IT A MEAL: ${burgerAddons.addons.map((a) => `${a.name} (+${formatINRPlain(a.price_paise)})`).join("  •  ")}`,
      105,
      y + 8,
      { align: "center" }
    );
  }

  // PAGE 02 — SLICE & SPICE (Pizza & Momos)
  doc.addPage();
  pageNumRef.current = 2;
  drawPageFrame(doc, 2, "SLICE & SPICE", "Stone-Baked Pizzas & Momos", brand.tagline);
  y = 50;
  y = renderItemsBlock(doc, "The Slice Club — Pizzas (7\" / 10\")", itemsBySlug("the-slice-club"), y, pageNumRef, "SLICE & SPICE", brand.tagline);
  renderItemsBlock(doc, "The Momo Club — Steamed, Kurkure & Tandoori", itemsBySlug("the-momo-club"), y, pageNumRef, "SLICE & SPICE", brand.tagline);

  // PAGE 03 — BITE INTO HAPPINESS (Pasta, Sandwiches & Wraps)
  doc.addPage();
  pageNumRef.current = 3;
  drawPageFrame(doc, 3, "BITE INTO HAPPINESS", "Pasta, Sandwiches & Wraps", brand.tagline);
  y = 50;
  y = renderItemsBlock(doc, "The Pasta Club", itemsBySlug("the-pasta-club"), y, pageNumRef, "BITE INTO HAPPINESS", brand.tagline);
  const pastaAddons = addonGroups.find((g) => g.name.toLowerCase().includes("pasta"));
  if (pastaAddons && pastaAddons.addons?.length && y < 255) {
    doc.setFillColor(...BLACK);
    doc.roundedRect(14, y - 2, 182, 11, 2, 2, "F");
    doc.setTextColor(...CREAM);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(
      `PASTA ADD-ONS: ${pastaAddons.addons.map((a) => `${a.name} (+${formatINRPlain(a.price_paise)})`).join("  •  ")}`,
      105,
      y + 4.8,
      { align: "center" }
    );
    y += 14;
  }
  renderItemsBlock(doc, "The Snack Club — Sandwiches & Wraps", itemsBySlug("the-snack-club"), y, pageNumRef, "BITE INTO HAPPINESS", brand.tagline);

  // PAGE 04 — SIP HAPPENS (Coffee & Thick Shakes)
  doc.addPage();
  pageNumRef.current = 4;
  drawPageFrame(doc, 4, "SIP HAPPENS", "Hot & Cold Coffee, Thick Shakes", brand.tagline);
  y = 50;
  y = renderItemsBlock(doc, "The Brew Club — Coffee", itemsBySlug("the-brew-club"), y, pageNumRef, "SIP HAPPENS", brand.tagline);
  renderItemsBlock(doc, "The Shake Club — Thick Shakes", itemsBySlug("the-shake-club"), y, pageNumRef, "SIP HAPPENS", brand.tagline);

  // PAGE 05 — CHILL & INDULGE (Mocktails & Desserts)
  doc.addPage();
  pageNumRef.current = 5;
  drawPageFrame(doc, 5, "CHILL & INDULGE", "Mocktails, Coolers & Desserts", brand.tagline);
  y = 50;
  y = renderItemsBlock(doc, "The Chill Club — Coolers & Mocktails", itemsBySlug("the-chill-club"), y, pageNumRef, "CHILL & INDULGE", brand.tagline);
  renderItemsBlock(doc, "The Sweet Club — Desserts", itemsBySlug("the-sweet-club"), y, pageNumRef, "CHILL & INDULGE", brand.tagline);

  // PAGE 06 — JOIN THE CLUB (Combos & Signatures)
  doc.addPage();
  pageNumRef.current = 6;
  drawPageFrame(doc, 6, "JOIN THE CLUB", "The Crave Box Combos & Signatures", brand.tagline);
  y = 50;
  y = renderItemsBlock(
    doc,
    "The Club Exclusives — Signature Products",
    menuItems.filter((i) => i.is_signature),
    y,
    pageNumRef,
    "JOIN THE CLUB",
    brand.tagline
  );

  // Render Combos Block
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BLACK);
  doc.roundedRect(14, y, w - 28, 9, 1.5, 1.5, "F");
  doc.setTextColor(...CREAM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("THE CRAVE BOX — COMBO MEALS", 19, y + 6.2);
  y += 14;

  for (const combo of combos) {
    if (y > 260) {
      doc.addPage();
      pageNumRef.current += 1;
      drawPageFrame(doc, pageNumRef.current, "JOIN THE CLUB", "COMBOS CONTINUED", brand.tagline);
      y = 50;
    }
    doc.setFillColor(...CREAM);
    doc.setDrawColor(...BLACK);
    doc.setLineWidth(0.5);
    doc.roundedRect(15, y - 4, w - 30, 15, 1.5, 1.5, "FD");

    doc.setTextColor(...BLACK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(combo.name.toUpperCase(), 19, y + 1.5);

    doc.setTextColor(...RED);
    doc.text(formatINRPlain(combo.promo_price_paise ?? combo.price_paise), w - 19, y + 1.5, { align: "right" });

    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    const lines = doc.splitTextToSize(combo.description ?? "", w - 42);
    doc.text(lines[0] || "", 19, y + 7);
    y += 19;
  }

  const pdfBytes = doc.output("arraybuffer");

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="The-Crave-Club-Menu.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
