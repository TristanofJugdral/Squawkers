import { getConnection, summaryFor } from "./shared.js";

// Draws the Squawkers icon with the squawk count bottom-right and the green reader light top-right.
function drawIcon(size, count, live, dimmed) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const u = size / 64;
  ctx.globalAlpha = dimmed ? 0.45 : 1;
  ctx.fillStyle = "#1b1f2a";
  ctx.beginPath();
  ctx.roundRect(2 * u, 2 * u, 60 * u, 60 * u, 12 * u);
  ctx.fill();
  ctx.fillStyle = "#35c46a";
  fillPath(ctx, "M22 54c-6-14-4-34 12-40 12-4 20 6 18 16-2 12-12 14-12 24z", u);
  ctx.fillStyle = "#ff7a1a";
  fillPath(ctx, "M40 12c-4-6-12-6-16-2 6 0 10 2 12 6z", u);
  fillPath(ctx, "M48 26c8 0 10 6 6 12-2 3-6 3-8 0 3-1 4-4 2-6z", u);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(40 * u, 24 * u, 6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b1f2a";
  ctx.beginPath();
  ctx.arc(41.5 * u, 24 * u, 2.6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (live) {
    ctx.fillStyle = "#22c55e";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.arc(52 * u, 12 * u, 9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (count > 0) {
    const text = count > 99 ? "99+" : String(count);
    const width = (text.length > 1 ? 36 : 26) * u;
    ctx.fillStyle = "#ff7a1a";
    ctx.strokeStyle = "#1b1f2a";
    ctx.lineWidth = 2.5 * u;
    ctx.beginPath();
    ctx.roundRect(size - width - 1 * u, size - 27 * u, width, 26 * u, 8 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1b1f2a";
    ctx.font = `bold ${(text.length > 2 ? 15 : 20) * u}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, size - width / 2 - 1 * u, size - 13 * u);
  }
  return ctx.getImageData(0, 0, size, size);
}

function fillPath(ctx, path, u) {
  ctx.save();
  ctx.scale(u, u);
  ctx.fill(new Path2D(path));
  ctx.restore();
}

function setIcon(count, live, dimmed, title) {
  chrome.action.setIcon({
    imageData: { 32: drawIcon(32, count, live, dimmed), 64: drawIcon(64, count, live, dimmed) },
  });
  chrome.action.setTitle({ title });
}

async function refresh() {
  if (!(await getConnection())) {
    setIcon(0, false, true, "Squawkers: click to connect");
    return;
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const summary = await summaryFor(tab?.url ?? "");
    // On a page linked to a post the icon shows that post; elsewhere, what is new across your work.
    const count = summary.current ? summary.current.squawkCount : summary.unread;
    const live = summary.current ? summary.current.readers > 0 : summary.readers > 0;
    const title = summary.current
      ? `Squawkers: ${summary.current.squawkCount} squawks on this page`
      : summary.unread > 0
        ? `Squawkers: ${summary.unread} new`
        : "Squawkers: nothing new";
    setIcon(count, live, false, title);
  } catch (error) {
    if (error.status === 401) await chrome.storage.local.remove("connection");
    setIcon(0, false, true, "Squawkers: could not check for squawks");
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("refresh", { periodInMinutes: 1 });
  refresh();
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create("refresh", { periodInMinutes: 1 });
  refresh();
});
chrome.alarms.onAlarm.addListener(refresh);
chrome.tabs.onActivated.addListener(refresh);
chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (tab.active && (change.url || change.status === "complete")) refresh();
});
chrome.storage.onChanged.addListener((changes) => {
  if (changes.connection) refresh();
});
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "refresh") refresh();
});
