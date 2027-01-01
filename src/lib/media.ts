import type { MediaAssetRecord, WebsiteSectionRecord } from "@/types/database";

export const collections = ["food","categories","lifestyle","hero","offers","logos","menu_artwork","packaging"] as const;
export const maxBytes = 8 * 1024 * 1024;

export type Photo = Pick<MediaAssetRecord, "id" | "filename" | "collection" | "alt_text" | "public_url"> & {
  updated_at?: string;
  bundled?: boolean;
};

export const originals: Photo[] = [
  ["crave-monster-burger.jpg", "Crave Monster Burger"],
  ["crave-loaded-fries.jpg", "Crave Loaded Fries"],
  ["crave-monster-shake.jpg", "Crave Monster Shake"],
  ["crave-sunset-cooler.jpg", "Crave Sunset Cooler"],
  ["category-pizza.jpg", "Stone-Baked Pizza"],
  ["category-momos.jpg", "Tandoori Momos"],
].map(([filename, alt_text]) => ({
  id: filename, filename, alt_text, public_url: "/images/" + filename,
  collection: filename.startsWith("category") ? "categories" : "food", bundled: true,
}));

export const placements = [
  { section: "collage", key: "left", label: "Collage · left", original: originals[0], alt: "Crave Monster Burger cutout" },
  { section: "collage", key: "center", label: "Collage · center", original: originals[4], alt: "Cheesy Pizza cutout" },
  { section: "collage", key: "right", label: "Collage · right", original: originals[3], alt: "Crave Sunset Cooler cutout" },
  { section: "about", key: "photo", label: "About the brand", original: originals[2], alt: "Crave Monster Shake" },
];

export function homePhoto(section: WebsiteSectionRecord | undefined, placement: typeof placements[number]) {
  const url = section?.published_content?.[placement.key + "_image_url"];
  const alt = section?.published_content?.[placement.key + "_image_alt"];
  return {
    src: typeof url === "string" && url ? url : placement.original.public_url,
    alt: typeof alt === "string" && alt ? alt : placement.alt,
  };
}

export type Target = {
  table: "categories" | "menu_items" | "website_sections";
  id: string;
  label: string;
  url: string | null;
  key?: string;
  updated_at?: string;
};

export function photoPatch(target: Target, photo: Photo, content?: Record<string, unknown>) {
  if (target.table !== "website_sections") return { image_url: photo.public_url };
  if (!target.key || !content) throw new Error("Missing homepage section");
  return {
    published_content: {
      ...content,
      [target.key + "_image_url"]: photo.public_url,
      [target.key + "_image_alt"]: photo.alt_text || photo.filename,
    },
    published_at: new Date().toISOString(),
  };
}
