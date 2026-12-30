import { api, getConnection, parseCode, redditIdFromUrl, summaryFor } from "./shared.js";

const app = document.getElementById("app");

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of [].concat(children)) node.append(child);
  return node;
}

function openTab(url) {
  chrome.tabs.create({ url });
}

function renderConnect(message) {
  const input = el("textarea", { placeholder: "Paste your connection code here" });
  const error = el("p", { className: "error", textContent: message || "" });
  const button = el("button", { className: "squawk", textContent: "Connect" });
  button.onclick = async () => {
    const connection = parseCode(input.value);
    if (!connection) {
      error.textContent = "That code does not look right. Copy it again from the Squawkers website.";
      return;
    }
    const granted = await chrome.permissions.request({ origins: [`${new URL(connection.site).origin}/*`] });
    if (!granted) {
      error.textContent = "Allow the extension to reach your Squawkers website to connect.";
      return;
    }
    await chrome.storage.local.set({ connection });
    render();
  };
  app.replaceChildren(
    el("div", { className: "card" }, [
      el("strong", { textContent: "Connect to your account" }),
      el("p", {
        className: "muted",
        textContent: "On the Squawkers website, open Chrome extension at the bottom of any page, sign in and copy your connection code.",
      }),
      input,
      error,
      button,
    ]),
  );
}

function postRow(site, post) {
  const link = el("a", { className: "post row", href: "#" }, [
    el("span", { className: "title", textContent: post.title }),
    el("span", { className: "row" }, [
      ...(post.readers > 0 ? [el("span", { className: "live", textContent: String(post.readers) })] : []),
      ...(post.unread > 0 ? [el("span", { className: "count new", textContent: `${post.unread} new` })] : []),
      el("span", { className: "count", textContent: String(post.squawkCount) }),
    ]),
  ]);
  link.onclick = () => openTab(`${site}/post/${post.id}`);
  return link;
}

function redditCard(tab, summary) {
  const card = el("div", { className: "card" });
  const status = el("p", { className: "error" });
  if (!summary.redditImportEnabled) {
    const open = el("button", { textContent: "Post my work on Squawkers" });
    open.onclick = () => openTab(summary.site);
    card.append(
      el("strong", { textContent: "Get this work critiqued" }),
      el("p", { className: "muted", textContent: "Automatic Reddit imports are held until Reddit approves this app's access. Paste your own work on Squawkers and add this thread's link." }),
      open,
    );
    return card;
  }
  if (summary.current) {
    const refresh = el("button", { textContent: "Update Reddit comments" });
    refresh.onclick = () => send(tab, { category: "literature", confirmedOwn: true }, status, refresh);
    card.append(el("p", { className: "muted", textContent: "This Reddit post is on Squawkers." }), refresh, status);
    return card;
  }
  const category = el("select", {}, [
    el("option", { value: "literature", textContent: "Literature" }),
    el("option", { value: "mathematics", textContent: "Mathematics" }),
    el("option", { value: "gaming", textContent: "Gaming" }),
  ]);
  const own = el("input", { type: "checkbox" });
  const rules = el("input", { type: "checkbox" });
  const button = el("button", { className: "squawk", textContent: "Send to Squawkers", disabled: true });
  const update = () => (button.disabled = !(own.checked && rules.checked));
  own.onchange = update;
  rules.onchange = update;
  button.onclick = () => send(tab, { category: category.value, confirmedOwn: own.checked }, status, button);
  card.append(
    el("strong", { textContent: "Get this Reddit post critiqued" }),
    el("p", { className: "muted", textContent: "Creates a Squawkers post from it. Its Reddit comments show below the squawks." }),
    category,
    el("label", {}, [own, "This is my own post."]),
    el("label", {}, [rules, "I agree to critique rules: yell at the work, not the person."]),
    button,
    status,
  );
  return card;
}

async function send(tab, options, status, button) {
  button.disabled = true;
  status.textContent = "";
  try {
    const reply = await chrome.tabs.sendMessage(tab.id, { type: "read-thread" }).catch(() => null);
    if (!reply) throw new Error("Reload the Reddit page, then try again.");
    if (!reply.ok) throw new Error(reply.error);
    const result = await api("reddit", { method: "POST", body: JSON.stringify({ ...reply.thread, ...options }) });
    chrome.runtime.sendMessage({ type: "refresh" });
    openTab(result.url);
  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
}

async function render() {
  if (!(await getConnection())) return renderConnect();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let summary;
  try {
    summary = await summaryFor(tab?.url ?? "");
  } catch (error) {
    if (error.status === 401) {
      await chrome.storage.local.remove("connection");
      return renderConnect("Your connection ended. Paste a new code.");
    }
    app.replaceChildren(el("p", { className: "error", textContent: "Squawkers could not be reached. Try again in a moment." }));
    return;
  }
  const nodes = [];
  if (summary.current) {
    const open = el("button", { className: "squawk", textContent: "Open the critique" });
    open.onclick = () => openTab(`${summary.site}/post/${summary.current.id}`);
    nodes.push(
      el("div", { className: "card" }, [
        el("p", { className: "muted", textContent: "Squawks on this page" }),
        el("div", { className: "row" }, [
          el("span", { className: "title", textContent: summary.current.title }),
          el("span", { className: "count", textContent: String(summary.current.squawkCount) }),
        ]),
        ...(summary.current.readers > 0
          ? [el("span", { className: "live", textContent: `${summary.current.readers} reading now` })]
          : []),
        open,
      ]),
    );
  }
  if (redditIdFromUrl(tab?.url ?? "")) nodes.push(redditCard(tab, summary));
  nodes.push(el("h2", { textContent: "My work" }));
  if (summary.posts.length === 0) {
    nodes.push(el("p", { className: "muted", textContent: "Nothing posted yet. Post your work on Squawkers and new squawks show up here." }));
  } else {
    nodes.push(el("div", { className: "card" }, summary.posts.slice(0, 6).map((post) => postRow(summary.site, post))));
  }
  const site = el("button", { textContent: "Open Squawkers" });
  site.onclick = () => openTab(`${summary.site}/me`);
  const disconnect = el("button", { textContent: "Disconnect" });
  disconnect.onclick = async () => {
    await chrome.storage.local.remove("connection");
    render();
  };
  nodes.push(site, disconnect);
  app.replaceChildren(...nodes);
}

render();
