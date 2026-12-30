// Runs on Reddit thread pages. When the popup asks, reads the open thread from Reddit in this
// browser, as the person looking at it. Nothing is read until "Send to Squawkers" is pressed.
function flatten(children, depth, parentId, out) {
  for (const child of children || []) {
    if (child.kind !== "t1" || !child.data) continue;
    const data = child.data;
    out.push({
      id: String(data.id),
      parentId,
      depth,
      body: String(data.body || ""),
      score: Number(data.score) || 0,
      createdUtc: typeof data.created_utc === "number" ? data.created_utc : null,
    });
    if (data.replies && data.replies.data) flatten(data.replies.data.children, depth + 1, String(data.id), out);
  }
}

async function readThread() {
  const match = /^\/r\/[^/]+\/comments\/([a-z0-9]+)/i.exec(location.pathname);
  if (!match) throw new Error("Open a Reddit post first.");
  const response = await fetch(`/comments/${match[1]}.json?limit=300&raw_json=1`, { credentials: "include" });
  if (!response.ok) throw new Error("Reddit did not hand over this post. Reload the page and try again.");
  const [postListing, commentListing] = await response.json();
  const post = postListing.data.children[0].data;
  const comments = [];
  flatten(commentListing.data.children, 0, null, comments);
  return {
    redditId: String(post.id).toLowerCase(),
    title: String(post.title || ""),
    body: String(post.selftext || ""),
    permalink: `https://www.reddit.com${post.permalink}`,
    comments: comments.slice(0, 600),
  };
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type !== "read-thread") return false;
  readThread().then(
    (thread) => respond({ ok: true, thread }),
    (error) => respond({ ok: false, error: error.message }),
  );
  return true;
});
