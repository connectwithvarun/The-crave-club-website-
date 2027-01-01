const primarySite = "https://theecraveclub.netlify.app";

function publicOrigin(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.port || url.username || url.password) return;
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
        /\.(localhost|local|internal|invalid|test|example)$/.test(url.hostname) ||
        url.hostname.includes("--") && url.hostname.endsWith(".netlify.app")) return;
    if (["the-crave-club-gurugram.netlify.app", "your-domain.com", "example.com"].includes(url.hostname)) return;
    return "https://" + url.hostname;
  } catch {
    return;
  }
}

export function resolveSiteOrigin(netlifyUrl?: string, configuredUrl?: string) {
  return publicOrigin(netlifyUrl) ?? publicOrigin(configuredUrl) ?? primarySite;
}
