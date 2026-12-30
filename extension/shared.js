// Shared by the background worker and the popup.
export function redditIdFromUrl(url) {
  const match = /^https:\/\/[a-z.]*reddit\.com\/r\/[^/]+\/comments\/([a-z0-9]+)/i.exec(url || "");
  return match ? match[1].toLowerCase() : null;
}

// Same rule the website uses, so a page matches the link saved with a post.
export function normalizeUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^(www|old|new)\.reddit\.com$/, "www.reddit.com");
  if (host === "docs.google.com") {
    const doc = /^\/(document|spreadsheets|presentation)\/d\/([^/]+)/.exec(url.pathname);
    if (doc) return `https://docs.google.com/${doc[1]}/d/${doc[2]}`;
  }
  if (host === "www.reddit.com") {
    const id = /\/comments\/([a-z0-9]+)/i.exec(url.pathname);
    if (id) return `https://www.reddit.com/comments/${id[1].toLowerCase()}`;
  }
  return `https://${host}${url.pathname.replace(/\/+$/, "")}`;
}

export function parseCode(code) {
  try {
    const data = JSON.parse(atob(code.trim()));
    if (typeof data.site !== "string" || !/^https?:\/\//.test(data.site)) return null;
    if (typeof data.token !== "string" || !/^sqk_[0-9a-f]{64}$/.test(data.token)) return null;
    return { site: data.site.replace(/\/+$/, ""), token: data.token };
  } catch {
    return null;
  }
}

export async function getConnection() {
  const { connection } = await chrome.storage.local.get("connection");
  return connection || null;
}

export async function api(path, options = {}) {
  const connection = await getConnection();
  if (!connection) throw new Error("Not connected");
  const response = await fetch(`${connection.site}/api/public/extension/${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${connection.token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Squawkers could not be reached.");
    error.status = response.status;
    throw error;
  }
  return data;
}

// The page's own post is sent to Squawkers only for Reddit threads; other pages are matched here,
// against the links saved with your posts, so the pages you visit are never sent anywhere.
export async function summaryFor(tabUrl) {
  const redditId = redditIdFromUrl(tabUrl);
  const query = redditId ? `?url=${encodeURIComponent(`https://www.reddit.com/comments/${redditId}`)}` : "";
  const summary = await api(`summary${query}`);
  if (!summary.current && tabUrl) {
    const here = normalizeUrl(tabUrl);
    const own = here && summary.posts.find((post) => post.sourceUrl === here);
    if (own) summary.current = { id: own.id, title: own.title, squawkCount: own.squawkCount, readers: own.readers };
  }
  return summary;
}
