// Apply the same destination policy to new offers and records already in the database.
export function promotionLink(value?: string | null) {
  const link = value?.trim();
  if (!link || link.includes("\\") || Array.from(link).some(c => c.charCodeAt(0) < 32)) return null;
  if (link.startsWith("/") && !link.startsWith("//")) return link;
  if (link.startsWith("#") && link.length > 1) return link;
  if (!/^https?:\/\//i.test(link)) return null;
  try {
    const url = new URL(link);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}
