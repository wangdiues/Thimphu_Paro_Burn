// Notebook library: language choice, menu, search (Ctrl+K), copy, enlarged figures, "On this page".
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const seen = (e) => e.getClientRects().length > 0;

  // Python / R / QGIS, kept between pages. A page without the chosen one shows Python and leaves the choice as it was.
  const setLang = (lang, keep = true) => {
    root.dataset.lang = lang;
    $$("[data-lang-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.langBtn === lang)));
    if (keep) try { localStorage.setItem("fire-code-language", lang); } catch { /* private window */ }
  };
  setLang($(`[data-lang-btn="${root.dataset.lang}"]`) ? root.dataset.lang : "py", false);
  $$("[data-lang-btn]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.langBtn === root.dataset.lang) return;
    const heads = $$("article h2, article h3"), view = heads.filter((h) => seen(h) && h.getBoundingClientRect().top < 180).pop();
    const y = b.getBoundingClientRect().top;
    setLang(b.dataset.langBtn);
    if (b.closest(".tabs")) { scrollBy({ top: b.getBoundingClientRect().top - y, behavior: "instant" }); return; }             // the tab stays under the pointer
    if (view && !seen(view)) {                                  // far down in a notebook: go to the section with the same number
      const number = (h) => h.textContent.match(/^(?:Step )?(\d+)/)?.[1], n = number(view);
      (heads.find((h) => n && seen(h) && number(h) === n) || $(".lang")).scrollIntoView();
    }
  }));
  const reveal = () => {                                        // a link into the other language's view switches to it
    let t = null; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* bad hash */ }
    const pane = t?.closest("[data-l]");
    if (pane && !seen(pane)) { setLang(pane.dataset.l === "code" ? "py" : pane.dataset.l); t.scrollIntoView(); }
  };
  addEventListener("hashchange", reveal); reveal();

  // Sidebar
  $$("[data-fold]").forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open)); document.getElementById(b.getAttribute("aria-controls")).classList.toggle("shut", !open);
  }));
  const side = $("#side"), menu = $("[data-menu]"), current = $("[aria-current]", side);
  const toCurrent = () => { if (current) side.scrollTop = Math.max(0, current.getBoundingClientRect().top - side.getBoundingClientRect().top + side.scrollTop - side.clientHeight / 2); };
  const showMenu = (open) => {
    side.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); document.body.style.overflow = open ? "hidden" : "";
    $("main").inert = open; if (open) toCurrent();
  };
  menu.addEventListener("click", () => showMenu(!side.classList.contains("open")));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && side.classList.contains("open")) { showMenu(false); menu.focus(); } });
  matchMedia("(min-width: 1001px)").addEventListener("change", () => showMenu(false));
  toCurrent();

  // Copy
  $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    const code = $("code", b.closest(".code"));
    try { await navigator.clipboard.writeText(code.textContent); b.textContent = "Copied"; }
    catch { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = "Press Ctrl+C"; }
    setTimeout(() => { b.textContent = "Copy"; }, 2000);
  }));

  // Enlarged figures
  const box = $(".lightbox");
  $$("[data-zoom]").forEach((b) => b.addEventListener("click", () => {
    const i = $("img", b), big = $("img", box);
    big.src = i.src; big.alt = i.alt; $("p", box).textContent = $("figcaption", b.parentElement).textContent; box.showModal();
  }));

  // Before and after
  $$("[data-compare]").forEach((t) => {
    const pair = $(".pair", t), slide = $("[data-slide]", t);
    const move = () => pair.style.setProperty("--at", slide.value + "%");
    slide.addEventListener("input", move); move();
    pair.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !e.buttons) return; const r = pair.getBoundingClientRect(); slide.value = 100 * (e.clientX - r.left) / r.width; move(); });
    pair.addEventListener("pointerdown", (e) => { e.preventDefault(); const r = pair.getBoundingClientRect(); slide.value = 100 * (e.clientX - r.left) / r.width; move(); });
    $$("[data-view]", t).forEach((b) => b.addEventListener("click", () => {
      $$("[data-view]", t).forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      $$("img", pair).forEach((i) => { i.src = `figures/explore_${b.dataset.view}_${i.dataset.when}.webp`; });
      $("[data-about-now]", t).textContent = b.dataset.about;
    }));
  });

  // Map of the study area: layers on one grid, moved and enlarged together
  $$("[data-map]").forEach((t) => {
    const view = $(".view", t), sheet = $(".sheet", t); let z = 1, x = 0, y = 0, from = null;
    const draw = () => {
      const w = view.clientWidth; z = Math.min(6, Math.max(1, z)); x = Math.min(0, Math.max(w * (1 - z), x)); y = Math.min(0, Math.max(w * (1 - z), y));
      sheet.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    };
    const zoom = (by, px = view.clientWidth / 2, py = px) => { const old = z; z = Math.min(6, Math.max(1, z * by)); x = px - (px - x) * z / old; y = py - (py - y) * z / old; draw(); };
    const burn = () => { const w = view.clientWidth; z = 2.2; x = w / 2 - .42 * w * z; y = w / 2 - .54 * w * z; draw(); };
    $$("[data-by]", t).forEach((b) => b.addEventListener("click", () => (+b.dataset.by ? zoom(+b.dataset.by) : burn())));
    $$("[data-layer]", t).forEach((c) => { const i = $(`[data-over="${c.dataset.layer}"]`, t), set = () => { i.hidden = !c.checked; }; c.addEventListener("change", set); set(); });
    $$("[data-base]", t).forEach((b) => b.addEventListener("click", () => { $$("[data-base]", t).forEach((o) => o.setAttribute("aria-pressed", String(o === b))); $("[data-ground]", t).src = `figures/${b.dataset.base}.webp`; }));
    view.addEventListener("pointerdown", (e) => { if (z === 1) return; e.preventDefault(); view.focus({ preventScroll: true }); view.setPointerCapture(e.pointerId); from = [e.clientX - x, e.clientY - y]; });
    view.addEventListener("pointermove", (e) => { if (from) { x = e.clientX - from[0]; y = e.clientY - from[1]; draw(); } });
    for (const n of ["pointerup", "pointercancel"]) view.addEventListener(n, () => { from = null; });
    view.addEventListener("keydown", (e) => {
      const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
      if (k && z > 1) { e.preventDefault(); x += k[0]; y += k[1]; draw(); } else if (e.key === "+" || e.key === "=") zoom(1.5); else if (e.key === "-") zoom(.667);
    });
    addEventListener("resize", draw); burn();
  });

  // Index calculator: the equations of the toolkit
  $$("[data-calc]").forEach((t) => {
    const v = (k) => Number($(`[data-in="${k}"]`, t).value), n = (a, b) => (a - b) / (a + b);
    const run = () => {
      const bad = $$("input", t).some((i) => !(Number(i.value) > 0 && Number(i.value) <= 1)), say = $("[data-say]", t);
      const b = n(v("before.nir"), v("before.swir2")), a = n(v("after.nir"), v("after.swir2")), d = b - a;
      const out = { ndvi0: n(v("before.nir"), v("before.red")), ndvi1: n(v("after.nir"), v("after.red")), nbr0: b, nbr1: a, dnbr: d, rdnbr: Math.abs(b) < .05 ? NaN : d / Math.sqrt(Math.abs(b) + 1e-6), rbr: d / (b + 1.001) };
      for (const k in out) $(`[data-out="${k}"]`, t).textContent = bad || !Number.isFinite(out[k]) ? "–" : out[k].toFixed(3);
      const c = Math.round(d * 1e6) / 1e6, name = c < -.1 ? "negative: greener or wetter than before" : c < .1 ? "unburned or little change" : c < .27 ? "low" : c < .44 ? "moderate-low" : c < .66 ? "moderate-high" : "high";
      say.textContent = bad ? "Enter a reflectance above 0 and up to 1 in every box." : `Provisional dNBR class: ${name}.${Math.abs(b) < .05 ? " RdNBR is left out, because NBR before the fire is too close to zero." : ""}`;
    };
    t.addEventListener("input", run); t.addEventListener("submit", (e) => e.preventDefault()); t.addEventListener("reset", () => setTimeout(run)); run();
  });

  // Threshold: the real dNBR of Mewang in steps of 0.01, read from a picture (red = dNBR x 100 + 100, 0 = no data; green = outline)
  $$("[data-threshold]").forEach((t) => {
    const canvas = $("canvas", t), slide = $("[data-limit]", t), g = canvas.getContext("2d"), w = 800;
    let data = null, line = null, wait = 0;
    const draw = () => {
      wait = 0; const cut = Math.round(slide.value * 100), z = g.createImageData(w, w), o = z.data; let all = 0, inside = 0;
      for (let i = 0, p = 0; p < w * w; p++, i += 4) {
        const v = data[i];
        if (line[p]) { o[i] = 255; o[i + 1] = 235; o[i + 2] = 59; o[i + 3] = 255; } else if (!v) { o[i] = 185; o[i + 1] = 222; o[i + 2] = 243; o[i + 3] = 255; }
        if (v && v >= cut + 100) { all++; if (data[i + 1]) inside++; if (!line[p]) { o[i] = 243; o[i + 1] = 107; o[i + 2] = 50; o[i + 3] = 255; } }
      }
      g.putImageData(z, 0, 0); $("[data-cut]", t).textContent = (cut / 100).toFixed(2);
      $("[data-say]", t).textContent = `At a limit of ${(cut / 100).toFixed(2)}, ${(all / 100).toFixed(1)} ha in the whole box pass, and ${(inside / 100).toFixed(1)} ha of them lie inside the outline.`;
    };
    const start = () => {
      const i = new Image(); i.onload = () => {
        const c = document.createElement("canvas"); c.width = c.height = w; const k = c.getContext("2d", { willReadFrequently: true }); k.drawImage(i, 0, 0);
        data = k.getImageData(0, 0, w, w).data; line = new Uint8Array(w * w);
        for (let p = w; p < w * w - w; p++) if (data[4 * p + 1] && !(data[4 * p - 3] && data[4 * p + 5] && data[4 * (p - w) + 1] && data[4 * (p + w) + 1])) line[p] = 1;
        draw();
      }; i.src = "figures/explore_dnbr.webp";
    };
    slide.addEventListener("input", () => { if (data && !wait) wait = requestAnimationFrame(draw); });
    new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: "400px" }).observe(t);
  });

  // Knowledge checks
  $$("[data-q]").forEach((q) => q.addEventListener("change", (e) => {
    const say = $("[data-say]", q), yes = "right" in e.target.dataset;
    say.className = "say " + (yes ? "yes" : "no"); say.textContent = yes ? "Correct. " + say.dataset.why : "Not quite. Try another answer.";
  }));

  // Search. The index is loaded the first time it is needed.
  const dialog = $(".search"), input = $("#q"), hits = $(".hits"), list = $(".results");
  let index = null;
  const load = () => index ??= new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = "assets/search-index.js"; s.onload = () => ok(window.NOTEBOOK_SEARCH); s.onerror = no; document.head.append(s);
  });
  const open = () => {
    if (!dialog.open) dialog.showModal(); input.focus(); input.select();
    load().then(run, () => { hits.textContent = "The search index could not be loaded."; index = null; });
  };
  const paint = (el, text, words) => {
    const low = text.toLowerCase(); let pos = 0;
    for (;;) {
      let at = -1, len = 0;
      for (const w of words) { const i = low.indexOf(w, pos); if (i >= 0 && (at < 0 || i < at || (i === at && w.length > len))) { at = i; len = w.length; } }
      if (at < 0) break;
      const m = document.createElement("mark"); m.textContent = text.slice(at, at + len); el.append(text.slice(pos, at), m); pos = at + len;
    }
    el.append(text.slice(pos));
  };
  const make = (tag, text = "") => { const e = document.createElement(tag); e.textContent = text; return e; };
  async function run() {
    const data = await load(), words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean), phrase = words.join(" ");
    list.replaceChildren();
    if (!words.length) { hits.textContent = "Type a word. Results open at the matching section."; return; }
    const starts = words.map((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    const found = [];
    for (const e of data) {
      const h = e.h.toLowerCase(), p = e.p.toLowerCase(), x = e.x.toLowerCase(); let score = 0;
      if (!words.every((w) => h.includes(w) || p.includes(w) || x.includes(w))) continue;
      words.forEach((w, i) => { const pts = (t, a, b) => (starts[i].test(t) ? a : t.includes(w) ? b : 0); score += pts(h, 9, 3) + pts(p, 6, 2) + pts(x, 2, 1); });
      if (h.includes(phrase) || p.includes(phrase)) score += 8;
      if (!e.h) score += 2;
      if (e.l && e.l !== root.dataset.lang) score -= 3;
      found.push([score, e]);
    }
    found.sort((a, b) => b[0] - a[0]);
    hits.textContent = found.length ? `${found.length} ${found.length === 1 ? "section" : "sections"} found${found.length > 30 ? ", best 30 shown" : ""}` : "Nothing found. Try a shorter word.";
    for (const [, e] of found.slice(0, 30)) {
      const li = make("li"), a = make("a"), b = make("b"), t = make("small"), low = e.x.toLowerCase();
      a.href = e.u; paint(b, e.h || e.p, words); a.append(b);
      if (e.h) a.append(make("small", e.p + ({ r: " · R", py: " · Python", qgis: " · QGIS" }[e.l] ?? "")));
      const at = Math.min(...words.map((w) => low.indexOf(w)).filter((i) => i >= 0), 1e9), from = at > 1e8 ? 0 : Math.max(0, at - 50);
      paint(t, (from ? "… " : "") + e.x.slice(from, from + 150) + (e.x.length > from + 150 ? " …" : ""), words);
      a.append(t); a.addEventListener("click", () => dialog.close()); li.append(a); list.append(li);
    }
    list.scrollTop = 0;
  }
  input.addEventListener("input", run);
  $("[data-search]").addEventListener("click", open);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") { e.preventDefault(); if (!box.open) open(); return; }
    if (!dialog.open) return;
    const all = $$("a", list), i = all.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = i + (e.key === "ArrowDown" ? 1 : -1); (n < 0 ? input : all[Math.min(n, all.length - 1)] ?? input).focus(); }
    else if (e.key === "Enter" && document.activeElement === input && all[0]) { e.preventDefault(); all[0].click(); }
  });
  for (const d of [dialog, box]) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
})();
