/*
 * Postgres Internals Lab - tiny static "blog engine".
 *
 * To add a post: drop an HTML file in posts/ (copy an existing one) and add
 * an entry to POSTS below.  Everything else (header, sidebar, prev/next,
 * copy buttons, progress checkboxes) is filled in automatically.
 */
const POSTS = [
  { slug: "00-setup", title: "Setting up a debuggable Postgres", season: 1,
    blurb: "Build Postgres with debug symbols in WSL2, create a cluster, and get gdb ready.", minutes: 45 },
  { slug: "01-gdb-crash-course", title: "gdb crash course on a real backend", season: 1,
    blurb: "Attach to a live backend and step through boolin(), the function that turns 'yes' into true.", minutes: 40 },
  { slug: "02-life-of-a-connection", title: "Life of a connection", season: 1,
    blurb: "Postmaster, fork(), and the endless loop in PostgresMain() that waits for your queries.", minutes: 40 },
  { slug: "03-exec-simple-query", title: "Inside exec_simple_query()", season: 1,
    blurb: "Walk the whole pipeline (parse, analyze, rewrite, plan, execute) one breakpoint at a time.", minutes: 50 },
  { slug: "04-parse-trees-and-nodes", title: "Parse trees, Nodes and Lists", season: 1,
    blurb: "Poke at the raw parse tree in gdb and learn the Node/List conventions used everywhere.", minutes: 50 },
  { slug: "05-plan-time-vs-run-time", title: "When does 1 + 2 actually run?", season: 1,
    blurb: "Catch int4pl() in the planner and then in the executor, and learn the difference.", minutes: 40 },
];

const UPCOMING = [
  { title: "Parse analysis: from names to OIDs", blurb: "transformSelectStmt, range tables, and how the catalog is consulted." },
  { title: "Memory contexts: palloc without free", blurb: "MessageContext, PortalContext, and MemoryContextStats() in gdb." },
  { title: "The planner: paths, costs and plans", blurb: "Why your query picked a SeqScan; watching add_path() decide." },
  { title: "The executor: the Volcano model", blurb: "ExecProcNode, tuple slots, and pulling rows one at a time." },
  { title: "From SeqScan to a heap page", blurb: "heap_getnextslot, buffers, and pageinspect." },
  { title: "Errors: ereport and longjmp", blurb: "Break on errfinish and watch the stack unwind." },
];

(function () {
  const script = document.currentScript;
  const root = script.dataset.root || "./";
  const current = document.body.dataset.post || null;

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem("pglab:" + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem("pglab:" + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };

  /* ---- theme ---- */
  const savedTheme = store.get("theme");
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;

  /* ---- header ---- */
  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <div class="inner">
      <a class="brand" href="${root}index.html"><span class="logo">pg</span> Postgres Internals Lab</a>
      <nav>
        <a href="${root}index.html">Posts</a>
        <a href="${root}cheatsheet.html">gdb cheat sheet</a>
        <button class="theme-btn" type="button" title="Toggle theme">◐</button>
      </nav>
    </div>`;
  document.body.prepend(header);
  header.querySelector(".theme-btn").addEventListener("click", () => {
    const isDark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    store.set("theme", next);
  });

  const doneSet = () => new Set(store.get("done") || []);

  /* ---- experiment checkboxes ---- */
  function wireChecks() {
    document.querySelectorAll("label.check input[data-id]").forEach((box) => {
      const key = "check:" + box.dataset.id;
      box.checked = !!store.get(key);
      box.addEventListener("change", () => { store.set(key, box.checked); refreshPostDone(); });
    });
  }
  function refreshPostDone() {
    if (!current) return;
    const boxes = [...document.querySelectorAll("label.check input[data-id]")];
    const done = doneSet();
    if (boxes.length && boxes.every((b) => b.checked)) done.add(current); else done.delete(current);
    store.set("done", [...done]);
    renderSidebar();
  }

  /* ---- sidebar on posts ---- */
  function renderSidebar() {
    const side = document.querySelector(".sidebar .sticky");
    if (!side) return;
    const done = doneSet();
    side.innerHTML = `<h4>Season 1 · A simple query</h4><ol>` +
      POSTS.map((p, i) => `<li><a href="${p.slug}.html" class="${p.slug === current ? "current" : ""}">
        <span class="num">${String(i).padStart(2, "0")}</span><span>${p.title}</span>
        ${done.has(p.slug) ? '<span class="done-mark">✓</span>' : ""}</a></li>`).join("") +
      `</ol><h4>On this page</h4><ol>` +
      [...document.querySelectorAll("article h2[id]")].map((h) =>
        `<li><a href="#${h.id}">${h.textContent}</a></li>`).join("") + `</ol>`;
  }

  /* ---- prev / next ---- */
  function renderPostNav() {
    const idx = POSTS.findIndex((p) => p.slug === current);
    const nav = document.querySelector(".post-nav");
    if (idx < 0 || !nav) return;
    const prev = POSTS[idx - 1], next = POSTS[idx + 1];
    nav.innerHTML =
      (prev ? `<a class="prev" href="${prev.slug}.html"><small>← Previous</small>${prev.title}</a>` : "") +
      (next ? `<a class="next" href="${next.slug}.html"><small>Next →</small>${next.title}</a>`
            : `<a class="next" href="${root}index.html"><small>Done with the batch</small>Back to all posts</a>`);
  }

  /* ---- post meta line ---- */
  function renderMeta() {
    const p = POSTS.find((x) => x.slug === current);
    const el = document.querySelector(".post-meta");
    if (p && el) el.textContent = `Season ${p.season} · Lesson ${POSTS.indexOf(p)} · ~${p.minutes} min hands-on`;
  }

  /* ---- index page ---- */
  function renderIndex() {
    const list = document.getElementById("post-list");
    if (!list) return;
    const done = doneSet();
    list.innerHTML = POSTS.map((p, i) => `
      <a class="post-card" href="posts/${p.slug}.html">
        <div class="n">${String(i).padStart(2, "0")}</div>
        <div><h3>${p.title}</h3><p>${p.blurb}</p>
        <div class="meta">~${p.minutes} min ${done.has(p.slug) ? '· <span class="done">✓ completed</span>' : ""}</div></div>
      </a>`).join("");
    const soon = document.getElementById("upcoming-list");
    if (soon) soon.innerHTML = UPCOMING.map((p) => `
      <div class="post-card soon"><div class="n">··</div>
      <div><h3>${p.title}</h3><p>${p.blurb}</p><div class="meta">Not written yet</div></div></div>`).join("");
    const pct = Math.round((POSTS.filter((p) => done.has(p.slug)).length / POSTS.length) * 100);
    const bar = document.querySelector(".progress-bar span");
    if (bar) bar.style.width = pct + "%";
    const lbl = document.querySelector(".progress-label");
    if (lbl) lbl.textContent = `${pct}% of Season 1 completed (tick every experiment in a lesson to complete it)`;
  }

  /* ---- copy buttons ---- */
  function addCopyButtons() {
    document.querySelectorAll("pre").forEach((pre) => {
      if (pre.dataset.nocopy !== undefined) return;
      const btn = document.createElement("button");
      btn.className = "copy-btn"; btn.type = "button"; btn.textContent = "Copy";
      btn.addEventListener("click", () => {
        const clone = pre.cloneNode(true);
        clone.querySelectorAll(".p, .c, .out, .copy-btn").forEach((n) => n.remove());
        const text = clone.textContent.replace(/^\n+|\s+$/g, "");
        const done = () => { btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy"), 1200); };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
      });
      pre.appendChild(btn);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    wireChecks(); renderMeta(); renderSidebar(); renderPostNav(); renderIndex(); addCopyButtons();
    if (current) refreshPostDone();
  });
})();
