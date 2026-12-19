(function () {
  const state = { budget: "20-30", month: new Date().getMonth() + 1, noSticker: false, nonstopOnly: false, sort: "fare-asc", group: true, map: false, sel: null, regions: new Set(), open: new Set() };

  const $ = (id) => document.getElementById(id);

  // Hero stats from the data
  (function () {
    const fmt = (v) => (v >= 100000 ? (v / 100000).toFixed(1).replace(".0", "") + "L" : (v / 1000).toString().replace(/\.0$/, "") + "k");
    const mins = DESTINATIONS.map((d) => d.min), maxs = DESTINATIONS.map((d) => d.max);
    $("stats").innerHTML = [
      `<b>${DESTINATIONS.length}</b> destinations`,
      `<b>${REGIONS.length}</b> regions`,
      `Return fares <b>₹${fmt(Math.min(...mins))} – ₹${fmt(Math.max(...maxs))}</b>`,
    ].map((s) => `<li>${s}</li>`).join("");
  })();

  // Day / night mode. The saved choice wins; otherwise the page follows the system setting.
  const root = document.documentElement;
  function paintTheme() {
    const dark = root.getAttribute("data-theme") === "dark";
    $("themeLabel").textContent = dark ? "Day mode" : "Night mode";
    $("themeBtn").setAttribute("aria-label", dark ? "Switch to day mode" : "Switch to night mode");
  }
  $("themeBtn").addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    paintTheme();
  });
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
      let saved = null;
      try { saved = localStorage.getItem("theme"); } catch (err) {}
      if (!saved) { root.setAttribute("data-theme", e.matches ? "dark" : "light"); paintTheme(); }
    });
  }
  paintTheme();
  const inr = (n) => "₹" + n.toLocaleString("en-IN");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Read the initial selection from the URL (?budget=30-40&month=5) so results can be shared.
  const params = new URLSearchParams(location.search);
  if (BUDGETS.some((b) => b.id === params.get("budget"))) state.budget = params.get("budget");
  const pm = parseInt(params.get("month"), 10);
  if (pm >= 1 && pm <= 12) state.month = pm;
  else if (params.get("month") === "any") state.month = 0; // 0 = "Any month": show the best months instead

  if (params.get("view") === "map") state.map = true;

  function renderControls() {
    $("budgets").innerHTML = BUDGETS.map(
      (b) => `<button class="opt" role="radio" aria-checked="${b.id === state.budget}" data-budget="${b.id}">${b.label}</button>`
    ).join("");
    $("months").innerHTML =
      `<button class="opt any" role="radio" aria-checked="${state.month === 0}" data-month="0"><svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 2.5l1.9 4.6 4.9.4-3.7 3.2 1.1 4.8L10 12.9l-4.2 2.6 1.1-4.8L3.2 7.5l4.9-.4z" fill="currentColor"/></svg>Not sure? Find the best month</button>` +
      MONTHS.map((m, i) => `<button class="opt" role="radio" aria-checked="${i + 1 === state.month}" data-month="${i + 1}">${m}</button>`).join("");
    $("budgetVal").textContent = BUDGETS.find((b) => b.id === state.budget).short;
    $("monthVal").textContent = state.month ? MONTHS_FULL[state.month - 1] : "Any month";
    $("notes").innerHTML = PRE_TRAVEL_NOTES.map((n) => `<li>${esc(n)}</li>`).join("");
  }

  function fitsBudget(d, b) {
    // A band is a ceiling: ₹40–50k means "up to ₹50k". Anything whose lowest fare is at or
    // below the top of the band is shown, including cheaper destinations.
    return d.min <= b.hi;
  }
  function isNonstop(d) { return /nonstop/i.test(d.stops); }

  // Visual helpers for the cards
  const SCALE_MIN = 10000, SCALE_MAX = 125000;
  const pct = (v) => Math.max(0, Math.min(100, ((v - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100));
  function priceBar(d, b) {
    const l = pct(d.min), w = Math.max(3, pct(d.max) - l);
    const bl = 0, bw = pct(Math.min(b.hi, SCALE_MAX)); // shaded zone = everything up to the ceiling
    return `<span class="pbar" aria-hidden="true"><i class="pband" style="left:${bl}%;width:${bw}%"></i><i class="pfare" style="left:${l}%;width:${w}%"></i></span>`;
  }
  function monthStrip(d) {
    return `<span class="mstrip" role="img" aria-label="Best months: ${d.best.map((m) => MONTHS[m - 1]).join(", ")}">${"JFMAMJJASOND"
      .split("")
      .map((ch, i) => `<i class="${d.best.includes(i + 1) ? "on" : ""} ${i + 1 === state.month ? "cur" : ""}" title="${MONTHS[i]}">${ch}</i>`)
      .join("")}</span>`;
  }
  function timeShort(d) {
    const m = d.time.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*hr(?:\s*(\d+)\s*min)?/);
    if (!m) return "";
    return m[2] ? `${m[1]}–${m[2]}h` : `${m[1]}h${m[3] ? " " + m[3] + "m" : ""}`;
  }

  // "Apr–Oct", or "Nov–Feb, Jun" for several runs; handles the wrap-around across December.
  function monthRange(best) {
    const s = new Set(best);
    if (s.size === 12) return "Year-round";
    const runs = [];
    for (let m = 1; m <= 12; m++) {
      if (!s.has(m) || s.has(m === 1 ? 12 : m - 1)) continue;
      let e = m;
      while (s.has(e === 12 ? 1 : e + 1)) e = e === 12 ? 1 : e + 1;
      runs.push(e === m ? MONTHS[m - 1] : `${MONTHS[m - 1]}–${MONTHS[e - 1]}`);
    }
    return runs.slice(0, 2).join(", ");
  }

  function card(d, b, inSeason) {
    const visaTag = { free: ["good", "Visa-free / on arrival"], evisa: ["", "Online e-visa"], sticker: ["warn", "Visa in advance"] }[d.visa];
    const fareTag = d.max <= b.hi
      ? '<span class="tag good" title="The whole fare range is within your budget">In budget</span>'
      : '<span class="tag warn" title="Fares start within your budget, but the upper end goes above it">Lower fares fit</span>';
    const stopShort = /^nonstop\s*\//i.test(d.stops) ? "Nonstop or 1-stop" : isNonstop(d) ? "Nonstop" : "1-stop";
    const open = state.open.has(d.name);
    const id = "cd-" + d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return `
    <article class="card ${inSeason ? "" : "dim"} ${open ? "open" : ""}" data-name="${esc(d.name)}">
      <button type="button" class="card-head" aria-expanded="${open}" aria-controls="${id}">
        <span class="flag">${d.flag}</span>
        <span class="head-main">
          <span class="cname">${esc(d.name)}</span>
          <span class="fare">${inr(d.min)} – ${inr(d.max)}</span>
          ${priceBar(d, b)}
        </span>
        <span class="more" aria-hidden="true">
          <span class="more-label"><span class="l-closed">Details</span><span class="l-open">Hide</span></span>
          <span class="chevbox"><svg viewBox="0 0 20 20" width="14" height="14"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </span>
      </button>
      <div class="tags">
        ${fareTag}
        ${!state.month ? `<span class="tag good">Best: ${monthRange(d.best)}</span>` : inSeason ? '<span class="tag good">In season</span>' : '<span class="tag terra">Off-peak month</span>'}
        <span class="tag ${isNonstop(d) ? "good" : ""}">${stopShort}${timeShort(d) ? " · " + timeShort(d) : ""}</span>
        ${state.map ? "" : `<button type="button" class="tag maplink" data-showmap="${esc(d.name)}" aria-label="Show ${esc(d.name)} on the map"><svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path d="M10 17s5.5-5 5.5-9.2A5.5 5.5 0 0 0 4.5 7.8C4.5 12 10 17 10 17z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="7.8" r="1.9" fill="currentColor"/></svg>Map</button>`}
      </div>
      <div class="details" id="${id}">
        <div class="details-inner"><div class="details-body">
          <dl>
            <dt>Flight time</dt><dd>${esc(d.time)}</dd>
            <dt>Flights</dt><dd>${esc(d.stops)}</dd>
            <dt>Entry</dt><dd><span class="tag ${visaTag[0]}">${visaTag[1]}</span> ${esc(d.entry)}</dd>
            <dt>Best months</dt><dd>${monthStrip(d)}<span class="sdesc">${esc(d.seasonText)}</span><span class="legend">${state.month ? "Highlighted = best months · ringed = your month" : "Highlighted = best months"}</span></dd>
          </dl>
          ${d.note ? `<div class="note">${esc(d.note)}</div>` : ""}
          <div class="places"><b>Top places:</b> ${d.places.map(esc).join(" · ")}</div>
        </div></div>
      </div>
    </article>`;
  }

  // First flight-time figure in the text, in hours: "~1 hr 30 min" -> 1.5, "~5–8 hr" -> 5
  function hours(d) {
    const m = d.time.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*hr(?:\s*(\d+)\s*min)?/);
    return m ? +m[1] + (m[2] ? +m[2] / 60 : 0) : 99;
  }
  function sorter() {
    switch (state.sort) {
      case "fare-desc": return (x, y) => y.min - x.min;
      case "time-asc": return (x, y) => hours(x) - hours(y) || x.min - y.min;
      case "name": return (x, y) => x.name.localeCompare(y.name);
      default: return (x, y) => x.min - y.min;
    }
  }

  // The results bar carries the headline numbers; the longer sentence goes to screen readers only (#summary).
  function setCount(html, sr) {
    $("count").innerHTML = html;
    $("summary").textContent = sr;
    syncSummaryBar();
  }

  // Phones: after choosing, the filter panel folds into a one-line summary so results get the screen.
  function syncSummaryBar() {
    const q = $("q").value.trim();
    const parts = [BUDGETS.find((x) => x.id === state.budget).short, state.month ? MONTHS[state.month - 1] : "Any month", $("regionVal").textContent];
    if (q) parts.push(`“${q}”`);
    $("sbText").textContent = parts.join(" · ");
  }
  function setFiltersCollapsed(collapsed, scroll) {
    $("picker").classList.toggle("collapsed", collapsed);
    document.body.classList.toggle("filters-collapsed", collapsed);
    $("summaryBar").setAttribute("aria-expanded", String(!collapsed));
    measureStick();
    if (!scroll) return;
    if (collapsed) $("results").scrollIntoView({ behavior: "smooth", block: "start" });
    else $("picker").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  // The results bar sticks just under the (sticky) summary bar, so measure how tall that is.
  function measureStick() {
    requestAnimationFrame(() => document.body.style.setProperty("--stick", $("picker").offsetHeight + "px"));
  }
  window.addEventListener("resize", measureStick);
  $("summaryBar").addEventListener("click", () => setFiltersCollapsed(false, true));

  // Expand / collapse cards (state is kept by destination name, so it survives sorting and filtering).
  function setCard(c, open) {
    c.classList.toggle("open", open);
    c.querySelector(".card-head").setAttribute("aria-expanded", String(open));
    open ? state.open.add(c.dataset.name) : state.open.delete(c.dataset.name);
  }
  // ---------- Map view ----------
  // Dots for the matching destinations on a world map (MAP comes from map-data.js). It frames itself around the
  // results, supports +/−/fit buttons and dragging, and tapping a dot shows that destination's card underneath.
  let mapCtx = null, mapVB = null, mapAnim = 0;
  const NS = "http://www.w3.org/2000/svg";
  const clampVB = (v) => {
    v.w = Math.min(MAP.w, Math.max(110, v.w)); v.h = Math.min(MAP.h, v.h);
    v.x = Math.min(MAP.w - v.w, Math.max(0, v.x)); v.y = Math.min(MAP.h - v.h, Math.max(0, v.y));
    return v;
  };
  function mapHTML(items, b, inFn) {
    mapCtx = { items, b, inFn };
    const dots = items.slice().sort((p, q) => inFn(p) - inFn(q)).map((d) => {
      const [x, y] = MAP.xy[d.name];
      return `<g class="dot ${inFn(d) ? "on" : "off"}" data-name="${esc(d.name)}" data-x="${x}" data-y="${y}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${esc(d.name)}, ${inr(d.min)} to ${inr(d.max)}"><circle class="hit" r="12"/><circle class="halo" r="8"/><circle class="pt" r="5"/><title>${esc(d.name)} · ${inr(d.min)}–${inr(d.max)}</title></g>`;
    }).join("");
    const legend = state.month
      ? `<span><i class="lg on"></i>In season</span><span><i class="lg off"></i>Off-peak</span>`
      : `<span><i class="lg on"></i>Within your budget</span>`;
    return `<div class="mapwrap">
      <div class="mapbox" id="mapbox">
        <svg id="mapsvg" xmlns="${NS}" viewBox="0 0 ${MAP.w} ${MAP.h}" role="group" aria-label="World map of matching destinations">
          <path class="land" d="${MAP.land}"/>
          <path id="maparc" class="arc" d=""/>
          <g id="mapdots">${dots}</g>
          <g class="home" transform="translate(${MAP.blr[0]} ${MAP.blr[1]})"><circle class="hring" r="9"/><circle class="hpt" r="4"/><text class="hlabel" x="0" y="-12" text-anchor="middle">BLR</text></g>
        </svg>
        <div class="mapctl" role="group" aria-label="Map zoom">
          <button type="button" data-mz="in" aria-label="Zoom in">+</button>
          <button type="button" data-mz="out" aria-label="Zoom out">−</button>
          <button type="button" data-mz="fit" aria-label="Fit all results"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
        <div class="maplegend">${legend}</div>
      </div>
      <div id="mapcard" class="mapcard" aria-live="polite"></div>
    </div>`;
  }
  function mapPaint() {
    const svg = $("mapsvg"); if (!svg || !mapVB) return;
    svg.setAttribute("viewBox", `${mapVB.x} ${mapVB.y} ${mapVB.w} ${mapVB.h}`);
    const u = mapVB.w / svg.clientWidth; // viewBox units per screen pixel, so dots keep a steady on-screen size
    svg.querySelectorAll(".dot").forEach((g) => {
      const sel = g.classList.contains("sel");
      g.querySelector(".hit").setAttribute("r", 13 * u);
      g.querySelector(".halo").setAttribute("r", (sel ? 12 : 8.5) * u);
      g.querySelector(".pt").setAttribute("r", (sel ? 6.5 : 5) * u);
    });
    const hm = svg.querySelector(".home");
    hm.querySelector(".hring").setAttribute("r", 9 * u); hm.querySelector(".hpt").setAttribute("r", 4 * u);
    const t = hm.querySelector(".hlabel"); t.setAttribute("y", -12 * u); t.style.fontSize = 11 * u + "px";
    svg.querySelector(".arc").style.strokeDasharray = `${5 * u} ${5 * u}`;
  }
  function mapGo(to, instant) {
    cancelAnimationFrame(mapAnim);
    to = clampVB({ ...to });
    if (instant || !mapVB) { mapVB = to; return mapPaint(); }
    const from = { ...mapVB }, t0 = performance.now(), dur = 260;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      mapVB = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e };
      mapPaint();
      if (k < 1) mapAnim = requestAnimationFrame(step);
    };
    mapAnim = requestAnimationFrame(step);
  }
  function mapFit(instant) {
    const svg = $("mapsvg"); if (!svg || !mapCtx) return;
    const ratio = svg.clientWidth / svg.clientHeight || MAP.w / MAP.h;
    const pts = mapCtx.items.map((d) => MAP.xy[d.name]).concat([MAP.blr]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let w = Math.max((x1 - x0) * 1.22, 170), h = w / ratio;
    if ((y1 - y0) * 1.3 > h) { h = (y1 - y0) * 1.3; w = h * ratio; }
    if (w > MAP.w) { w = MAP.w; h = w / ratio; }
    mapGo({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h }, instant);
  }
  function mapZoom(f) {
    const v = mapVB, w = v.w * f, h = v.h * f;
    mapGo({ x: v.x + (v.w - w) / 2, y: v.y + (v.h - h) / 2, w, h });
  }
  // ---------- Place photos (top attractions slider) ----------
  // Photos are looked up in the visitor's browser from Wikipedia (free, no key). Until a photo arrives, or if it
  // can't be loaded, each tile shows a coloured placeholder with the place name, so the slider always looks right.
  const placeQuery = (p) => p.replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
  const hue = (s) => 160 + ([...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7) % 80);
  const photoCache = new Map();
  async function fetchPlacePhoto(place, d) {
    if (photoCache.has(place)) return photoCache.get(place);
    try { const raw = sessionStorage.getItem("pp:" + place); if (raw) { const v = JSON.parse(raw); photoCache.set(place, v); return v; } } catch (err) {}
    const country = d.name.replace(/\s*\(.*?\)/g, "");
    let q = placeQuery(place);
    if (q.split(" ").length <= 2 && !/[\/&]/.test(country)) q += " " + country; // "Penang" -> "Penang Malaysia"
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
    try {
      const url = "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&gsrsearch=" + encodeURIComponent(q) +
        "&prop=pageimages|info&piprop=thumbnail&pithumbsize=520&pilimit=4&inprop=url";
      const j = await (await fetch(url, { signal: ctl.signal })).json();
      const hit = Object.values((j.query && j.query.pages) || {}).sort((x, y) => x.index - y.index).find((x) => x.thumbnail);
      if (!hit) return null;
      const v = { src: hit.thumbnail.source, url: hit.fullurl, title: hit.title };
      photoCache.set(place, v);
      try { sessionStorage.setItem("pp:" + place, JSON.stringify(v)); } catch (err) {}
      return v;
    } catch (err) { return null; } finally { clearTimeout(timer); }
  }
  function galleryHTML(d) {
    return `<section class="gal" aria-label="Top places in ${esc(d.name)}">
      <div class="gal-head"><h4>Top places</h4><div class="gal-nav"><button type="button" data-gal="-1" aria-label="Previous places">‹</button><button type="button" data-gal="1" aria-label="Next places">›</button></div></div>
      <div class="gal-track" tabindex="0">${d.places.map((p) => `<a class="ptile loading" data-place="${esc(p)}" style="--h:${hue(p)}" target="_blank" rel="noopener noreferrer" href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(placeQuery(p))}"><span class="pt-name">${esc(p)}</span></a>`).join("")}</div>
      <p class="gal-credit">Photos from Wikipedia · tap a place to read more</p>
    </section>`;
  }
  function loadGallery(d) {
    document.querySelectorAll("#mapcard .ptile").forEach((tile) => {
      const place = tile.dataset.place;
      const local = typeof PLACE_PHOTOS !== "undefined" && PLACE_PHOTOS[place]; // bundled photo (see fetch-photos.mjs)
      (local ? Promise.resolve({ src: local.file, url: local.url }) : fetchPlacePhoto(place, d)).then((v) => {
        tile.classList.remove("loading");
        if (!v || !tile.isConnected) return;
        tile.href = v.url;
        if (local && local.credit) tile.title = local.credit;
        const img = new Image();
        img.alt = place; img.decoding = "async";
        img.onload = () => { tile.prepend(img); requestAnimationFrame(() => tile.classList.add("ready")); };
        img.src = v.src;
      });
    });
  }

  function mapSelect(name, recenter) {
    const svg = $("mapsvg"); if (!svg || !mapCtx) return;
    const d = mapCtx.items.find((x) => x.name === name);
    state.sel = d ? name : null;
    svg.querySelectorAll(".dot").forEach((g) => g.classList.toggle("sel", g.dataset.name === name));
    const g = d && svg.querySelector(`.dot[data-name="${CSS.escape(name)}"]`);
    if (g) g.parentNode.appendChild(g); // bring the selected dot to the front
    const arc = svg.querySelector(".arc");
    if (!d) {
      arc.setAttribute("d", "");
      $("mapcard").innerHTML = `<p class="maphint"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M10 17s5.5-5 5.5-9.2A5.5 5.5 0 0 0 4.5 7.8C4.5 12 10 17 10 17z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="7.8" r="1.9" fill="currentColor"/></svg>Tap a dot to see fares, entry rules and top places.</p>`;
      return mapPaint();
    }
    const [x, y] = MAP.xy[name], [bx, by] = MAP.blr;
    const dist = Math.hypot(x - bx, y - by);
    arc.setAttribute("d", `M${bx} ${by} Q${(x + bx) / 2} ${(y + by) / 2 - dist * 0.28} ${x} ${y}`);
    state.open.add(name);
    $("mapcard").innerHTML = galleryHTML(d) + card(d, mapCtx.b, mapCtx.inFn(d));
    loadGallery(d);
    mapPaint();
    // Only move the map if the dot is near an edge (or off-screen); otherwise leave the view alone.
    const mx = mapVB.w * 0.14, my = mapVB.h * 0.14;
    if (recenter && (x < mapVB.x + mx || x > mapVB.x + mapVB.w - mx || y < mapVB.y + my || y > mapVB.y + mapVB.h - my)) mapGo({ ...mapVB, x: x - mapVB.w / 2, y: y - mapVB.h / 2 });
    if (recenter && isMobile()) setTimeout(() => $("mapcard").scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
  }
  function showMap(items, b, inFn) {
    $("results").innerHTML = items.length
      ? mapHTML(items, b, inFn)
      : `<div class="empty"><div class="empty-ico">🧭</div><h4>Nothing to show on the map</h4><p>Try another month or budget, or remove a filter.</p></div>`;
    if (!items.length) return syncToggleAll();
    mapFit(true);
    mapSelect(state.sel && items.some((d) => d.name === state.sel) ? state.sel : null, false);
    syncToggleAll();
  }
  (function initMapEvents() {
    const res = $("results");
    let drag = null;
    res.addEventListener("click", (e) => {
      const gb = e.target.closest("[data-gal]");
      if (gb) { const tr = gb.closest(".gal").querySelector(".gal-track"); return tr.scrollBy({ left: tr.clientWidth * 0.8 * +gb.dataset.gal, behavior: "smooth" }); }
      const z = e.target.closest("[data-mz]");
      if (z) return z.dataset.mz === "fit" ? mapFit() : mapZoom(z.dataset.mz === "in" ? 0.55 : 1 / 0.55);
      const g = e.target.closest(".dot");
      if (g && !(drag && drag.moved)) return mapSelect(g.dataset.name, true);
      if (e.target.closest("#mapsvg") && !(drag && drag.moved)) mapSelect(null);
    });
    res.addEventListener("keydown", (e) => {
      const g = e.target.closest && e.target.closest(".dot");
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); mapSelect(g.dataset.name, true); }
    });
    res.addEventListener("pointerdown", (e) => {
      const svg = e.target.closest && e.target.closest("#mapsvg");
      if (!svg || e.button) return;
      drag = { x: e.clientX, y: e.clientY, vb: { ...mapVB }, moved: false, id: e.pointerId };
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const svg = $("mapsvg"); if (!svg) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true; svg.classList.add("grabbing");
      const k = drag.vb.w / svg.clientWidth;
      mapVB = clampVB({ ...drag.vb, x: drag.vb.x - dx * k, y: drag.vb.y - dy * k });
      mapPaint();
    });
    const end = () => { if (!drag) return; const s = $("mapsvg"); if (s) s.classList.remove("grabbing"); setTimeout(() => (drag = null), 0); };
    window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
    window.addEventListener("resize", () => { if (mapCtx && $("mapsvg")) mapFit(true); });
  })();

  function syncToggleAll() {
    const cards = [...document.querySelectorAll("#results .card")];
    const btn = $("toggleAll");
    btn.hidden = cards.length === 0;
    btn.textContent = cards.length && cards.every((c) => c.classList.contains("open")) ? "Collapse all" : "Expand all";
  }

  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // Renders cards, optionally split under region headings (fixed region order, chosen sort inside each).
  function gridFor(list, b, inSeason) {
    if (!state.group) return `<div class="grid">${list.map((d) => card(d, b, inSeason(d))).join("")}</div>`;
    return REGIONS.map((r) => {
      const items = list.filter((d) => d.region === r);
      return items.length
        ? `<h4 class="region-title">${esc(r)} <span>${items.length}</span></h4><div class="grid">${items.map((d) => card(d, b, inSeason(d))).join("")}</div>`
        : "";
    }).join("");
  }

  function renderRegions(counts) {
    const n = state.regions.size, first = [...state.regions][0];
    $("regionVal").textContent = n === 0 ? "All regions" : n === 1 ? first : `${n} regions`;
    $("regions").innerHTML = REGIONS.map(
      (r) => `<button class="opt chip" type="button" aria-pressed="${state.regions.has(r)}" data-region="${esc(r)}">${esc(r)}${counts ? `<small>${counts[r] || 0}</small>` : ""}</button>`
    ).join("");
  }

  function renderSearch(q) {
    const b = BUDGETS.find((x) => x.id === state.budget);
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const hay = (d) => norm([d.name, d.region, ...d.places].join(" "));
    const hits = DESTINATIONS.filter((d) => terms.every((t) => hay(d).includes(t))).sort(sorter());
    const mName = state.month ? MONTHS_FULL[state.month - 1] : "any month";
    renderRegions(null);
    setCount(
      hits.length ? `<strong>${hits.length}</strong> match${hits.length === 1 ? "" : "es"} <span>for “${esc(q)}”</span>` : "No matches",
      `${hits.length} match${hits.length === 1 ? "" : "es"} for ${q}. The region filter is ignored while searching; tags compare each with your budget and ${mName}.`
    );
    if (state.map) { showMap(hits, b, (d) => !state.month || d.best.includes(state.month)); return; }
    $("results").innerHTML = hits.length
      ? gridFor(hits, b, (d) => !state.month || d.best.includes(state.month))
      : `<div class="empty">Nothing matches “${esc(q)}”. This guide covers 49 destinations from Bengaluru. Try a country, a city or a landmark.</div>`;
    syncToggleAll();
  }

  // Nothing in season: offer one-tap ways forward (months that work, a nearby budget band).
  function emptyState(b) {
    const base = DESTINATIONS.filter((d) => (!state.noSticker || d.visa !== "sticker") && (!state.nonstopOnly || isNonstop(d)) && (!state.regions.size || state.regions.has(d.region)));
    const count = (band, m) => base.filter((d) => fitsBudget(d, band) && d.best.includes(m)).length;
    const months = MONTHS.map((n, i) => [i + 1, count(b, i + 1)]).filter((x) => x[1] > 0).slice(0, 8);
    const bands = BUDGETS.filter((x) => x.id !== b.id).map((x) => [x, count(x, state.month)]).filter((x) => x[1] > 0)
      .sort((p, q) => Math.abs(BUDGETS.indexOf(p[0]) - BUDGETS.indexOf(b)) - Math.abs(BUDGETS.indexOf(q[0]) - BUDGETS.indexOf(b))).slice(0, 2);
    const mFull = MONTHS_FULL[state.month - 1];
    return `<div class="empty">
      <div class="empty-ico">🧭</div>
      <h4>Nothing in season for ${mFull} at this budget</h4>
      <p>${state.noSticker || state.nonstopOnly || state.regions.size ? "Your filters are narrowing this down. " : ""}Here are quick ways to find something:</p>
      ${state.noSticker || state.nonstopOnly || state.regions.size ? `<div class="empty-row"><button type="button" class="opt" data-action="reset">Remove my filters</button></div>` : ""}
      ${bands.length ? `<div class="empty-row"><span class="lbl">Try another budget for ${mFull}</span>${bands.map(([x, n]) => `<button type="button" class="opt" data-budget="${x.id}">${x.label} · ${n}</button>`).join("")}</div>` : ""}
      ${months.length ? `<div class="empty-row"><span class="lbl">Or travel in a different month at ${b.short}</span>${months.map(([m, n]) => `<button type="button" class="opt" data-month="${m}">${MONTHS_FULL[m - 1]} · ${n}</button>`).join("")}</div>` : ""}
    </div>`;
  }

  // "Any month": rank the 12 months by how many destinations are in season, so the visitor can pick one.
  function bestMonthsPanel(pool, b) {
    const counts = MONTHS.map((n, i) => pool.filter((d) => d.best.includes(i + 1)).length);
    const max = Math.max(...counts, 1);
    const top = counts.map((c, i) => [c, i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, 3).filter((x) => x[0] > 0);
    const topSet = new Set(top.map((x) => x[1]));
    const cap = b.hi === Infinity ? "any budget" : "up to " + inr(b.hi);
    return `<section class="bm" aria-label="Best months for your budget">
      <div class="bm-head">
        <h3>Best months <span>for ${cap}</span></h3>
        <p>${top.length ? "Top picks: " + top.map(([c, i]) => `<b>${MONTHS_FULL[i]}</b> (${c})`).join(" · ") : "No matches with these filters."}</p>
      </div>
      <div class="bm-bars" role="group" aria-label="Pick a month to see what is in season">
        ${counts.map((c, i) => `<button type="button" class="opt mb ${topSet.has(i) ? "top" : ""}" data-month="${i + 1}" title="${MONTHS_FULL[i]}: ${c} in season" aria-label="${MONTHS_FULL[i]}: ${c} destinations in season">
          <em>${c}</em><i style="height:${Math.max(6, Math.round((c / max) * 100))}%"></i><span>${MONTHS[i]}</span></button>`).join("")}
      </div>
      <p class="bm-hint">Numbers show destinations in season within your budget. Tap a month to see them.</p>
    </section>`;
  }

  function renderResults() {
    const q = $("q").value.trim();
    $("clearQ").hidden = !q;
    if (q) return renderSearch(q);
    const b = BUDGETS.find((x) => x.id === state.budget);
    let pool = DESTINATIONS.filter((d) => fitsBudget(d, b));
    if (state.noSticker) pool = pool.filter((d) => d.visa !== "sticker");
    if (state.nonstopOnly) pool = pool.filter(isNonstop);

    const counts = {};
    pool.forEach((d) => (counts[d.region] = (counts[d.region] || 0) + 1));
    renderRegions(counts);
    if (state.regions.size) pool = pool.filter((d) => state.regions.has(d.region));
    const byFare = sorter();
    if (!state.month) {
      const all = pool.slice().sort(byFare);
      const bs = MONTHS.map((n, i) => pool.filter((d) => d.best.includes(i + 1)).length);
      const tm = bs.map((c, i) => [c, i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, 2).filter((x) => x[0] > 0);
      setCount(
        all.length ? `<strong>${all.length}</strong> destination${all.length === 1 ? "" : "s"}${tm.length ? ` <span>· best ${tm.map((x) => MONTHS[x[1]]).join(", ")}</span>` : ""}` : "No matches",
        `For a budget of ${b.label}, in any month: ${all.length} destination${all.length === 1 ? "" : "s"}. Best months: ${tm.map((x) => MONTHS_FULL[x[1]]).join(", ") || "none"}.`
      );
      if (state.map) { showMap(all, b, () => true); return; }
      $("results").innerHTML = all.length
        ? bestMonthsPanel(pool, b) + `<h3 class="group-title">All destinations in your budget</h3><p class="group-sub">Each card shows its best months.</p>${gridFor(all, b, () => true)}`
        : `<div class="empty"><div class="empty-ico">🧭</div><h4>No destinations match these filters</h4><p>Try removing a filter or choosing a higher budget.</p></div>`;
      syncToggleAll();
      return;
    }
    const good = pool.filter((d) => d.best.includes(state.month)).sort(byFare);
    const off = pool.filter((d) => !d.best.includes(state.month)).sort(byFare);

    setCount(
      good.length || off.length
        ? `<strong>${good.length}</strong> in season${off.length ? ` <span>· ${off.length} off-peak</span>` : ""}`
        : "No matches",
      `For a budget of ${b.label} in ${MONTHS_FULL[state.month - 1]}: ${good.length} destination${good.length === 1 ? "" : "s"} in season${off.length ? `, plus ${off.length} more possible outside peak season` : ""}.`
    );

    if (state.map) { showMap(good.concat(off), b, (d) => good.includes(d)); return; }
    let html = "";
    if (good.length) {
      html += `<h3 class="group-title">Best fits for ${MONTHS_FULL[state.month - 1]}</h3>
        <p class="group-sub">In budget and in their best season.</p>
        ${gridFor(good, b, () => true)}`;
    } else {
      html += emptyState(b);
    }
    if (off.length) {
      html += `<h3 class="group-title">Possible, but not at their best</h3>
        <p class="group-sub">Fit your budget, but ${MONTHS_FULL[state.month - 1]} is outside their best season (heat, rain, cold or crowds).</p>
        ${gridFor(off, b, () => false)}`;
    }
    $("results").innerHTML = html;
    syncToggleAll();
  }

  function syncUrl() {
    const p = new URLSearchParams({ budget: state.budget, month: state.month || "any" });
    if (state.map) p.set("view", "map");
    history.replaceState(null, "", "?" + p.toString());
  }

  function update() { renderControls(); renderResults(); syncUrl(); }

  document.addEventListener("click", (e) => {
    const rb = e.target.closest("button[data-region]");
    if (rb) {
      const r = rb.dataset.region;
      state.regions.has(r) ? state.regions.delete(r) : state.regions.add(r);
      return renderResults();
    }
    const t = e.target.closest("button.opt");
    if (!t) return;
    if (t.dataset.budget) state.budget = t.dataset.budget;
    if (t.dataset.month) state.month = parseInt(t.dataset.month, 10);
    update();
  });
  $("results").addEventListener("click", (e) => {
    const ml = e.target.closest("[data-showmap]");
    if (ml) { // "Map" link on a card: switch to the map with this destination selected
      state.sel = ml.dataset.showmap;
      setView("map");
      $("results").scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    if (e.target.closest("[data-action=reset]")) {
      state.regions.clear(); state.noSticker = false; state.nonstopOnly = false;
      $("noSticker").checked = false; $("nonstopOnly").checked = false;
      return renderResults();
    }
    const c = e.target.closest(".card");
    if (!c || e.target.closest(".details")) return; // clicking inside the details (to select text) doesn't collapse
    setCard(c, !c.classList.contains("open"));
    syncToggleAll();
  });
  $("toggleAll").addEventListener("click", () => {
    const cards = [...document.querySelectorAll("#results .card")];
    const openAll = !cards.every((c) => c.classList.contains("open"));
    cards.forEach((c) => setCard(c, openAll));
    syncToggleAll();
  });

  // Layout toggle (segmented control) and the floating Map / List pill share one switch.
  function setView(view) {
    state.group = view === "group";
    state.map = view === "map";
    $("toolbar").classList.toggle("is-map", state.map);
    document.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    if (state.map) { try { localStorage.setItem("mapSeen", "1"); } catch (err) {} document.body.classList.add("map-seen"); }
    paintFab();
    syncUrl();
    renderResults();
    if (state.map && isMobile()) $("results").scrollIntoView({ block: "start", behavior: "smooth" });
  }
  document.querySelectorAll(".seg button").forEach((btn) => btn.addEventListener("click", () => setView(btn.dataset.view)));
  function paintFab() {
    const f = $("mapFab"); if (!f) return;
    f.innerHTML = state.map
      ? `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 5.5h12M4 10h12M4 14.5h12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>Show list`
      : `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 17s5.5-5 5.5-9.2A5.5 5.5 0 0 0 4.5 7.8C4.5 12 10 17 10 17z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="7.8" r="1.9" fill="currentColor"/></svg>Show on map`;
  }
  $("mapFab").addEventListener("click", () => setView(state.map ? (state.group ? "group" : "list") : "map"));
  try { if (localStorage.getItem("mapSeen")) document.body.classList.add("map-seen"); } catch (err) {}
  paintFab();

  // Sort menu (custom listbox: click, arrow keys, Enter, Esc)
  const SORTS = [
    ["fare-asc", "Lowest fare", "Cheapest return first"],
    ["fare-desc", "Highest fare", "Most expensive first"],
    ["time-asc", "Shortest flight", "Closest to Bengaluru first"],
    ["name", "Name (A–Z)", "Alphabetical"],
  ];
  const sortBtn = $("sortBtn"), sortList = $("sortList");
  function drawSortMenu() {
    sortList.innerHTML = SORTS.map(
      ([v, l, s]) => `<li role="option" tabindex="-1" data-sort="${v}" aria-selected="${v === state.sort}"><span>${l}<small>${s}</small></span></li>`
    ).join("");
    $("sortLabel").textContent = SORTS.find((s) => s[0] === state.sort)[1];
  }
  function toggleMenu(open) {
    sortList.hidden = !open;
    sortBtn.setAttribute("aria-expanded", String(open));
    if (open) (sortList.querySelector('[aria-selected="true"]') || sortList.firstElementChild).focus();
  }
  function pickSort(v) { state.sort = v; drawSortMenu(); toggleMenu(false); sortBtn.focus(); renderResults(); }
  sortBtn.addEventListener("click", () => toggleMenu(sortList.hidden));
  sortList.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) pickSort(li.dataset.sort); });
  sortList.addEventListener("keydown", (e) => {
    const items = [...sortList.children], i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (i > -1) pickSort(items[i].dataset.sort); }
    else if (e.key === "Escape") { toggleMenu(false); sortBtn.focus(); }
    else if (e.key === "Tab") toggleMenu(false);
  });
  document.addEventListener("click", (e) => { if (!sortList.hidden && !e.target.closest(".menu")) toggleMenu(false); });
  drawSortMenu();
  $("q").addEventListener("input", renderResults);
  $("clearQ").addEventListener("click", () => { $("q").value = ""; renderResults(); $("q").focus(); });
  $("noSticker").addEventListener("change", (e) => { state.noSticker = e.target.checked; renderResults(); });
  $("nonstopOnly").addEventListener("change", (e) => { state.nonstopOnly = e.target.checked; renderResults(); });

  // ---- Phones: guided flow that folds the filters away on its own ----
  // Budget -> month popover opens by itself -> pick -> panel folds up and results scroll into view.
  const isMobile = () => window.matchMedia("(max-width: 820px)").matches;
  const touched = new Set();
  let regionDirty = false;
  let guided = null; // popover that was opened automatically by the guided flow
  let settle = null;
  function autoCollapse(delay) {
    clearTimeout(settle);
    if (!isMobile()) return;
    settle = setTimeout(() => {
      if (document.activeElement === $("q")) return; // still typing
      closePops();
      setFiltersCollapsed(true, true);
    }, delay);
  }
  function openPop(id) {
    const pop = $(id);
    closePops(pop);
    pop.hidden = false;
    pop.parentElement.querySelector(".fbtn").setAttribute("aria-expanded", "true");
  }
  function afterPick(which) {
    if (!isMobile()) return;
    touched.add(which);
    const other = which === "budget" ? "month" : "budget";
    if (touched.has(other)) autoCollapse(450);
    else setTimeout(() => { const id = other === "month" ? "pMonth" : "pBudget"; openPop(id); guided = id; }, 250);
  }

  // Popovers for Budget / Month / Region: one open at a time; Esc or outside click closes.
  function closePops(except) {
    document.querySelectorAll(".pop").forEach((p) => {
      if (p === except) return;
      if (p.id === "pRegion" && !p.hidden && regionDirty) { regionDirty = false; autoCollapse(250); }
      if (p.id === guided && !p.hidden) { guided = null; autoCollapse(250); } // closed without picking: take the default
      p.hidden = true;
      p.parentElement.querySelector(".fbtn").setAttribute("aria-expanded", "false");
    });
  }
  document.querySelectorAll(".fbtn").forEach((btn) =>
    btn.addEventListener("click", () => {
      const pop = btn.parentElement.querySelector(".pop");
      const open = pop.hidden;
      closePops(open ? pop : null);
      pop.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
    })
  );
  document.addEventListener("click", (e) => { if (!e.composedPath().some((el) => el.classList && el.classList.contains("field"))) closePops(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openPop = [...document.querySelectorAll(".pop")].find((p) => !p.hidden);
    if (openPop) { const b = openPop.parentElement.querySelector(".fbtn"); closePops(); b.focus(); }
  });
  // Budget and month are single choice, so close their popover after a pick (region stays open).
  $("budgets").addEventListener("click", (e) => { if (e.target.closest("button")) { closePops(); afterPick("budget"); } });
  $("months").addEventListener("click", (e) => { if (e.target.closest("button")) { closePops(); afterPick("month"); } });
  // Region (multi-select): fold up once the region popover is closed after a change. Switches and search fold up when you pause.
  $("regions").addEventListener("click", (e) => { if (e.target.closest("button")) regionDirty = true; });
  $("clearRegions").addEventListener("click", () => { regionDirty = true; });
  ["noSticker", "nonstopOnly"].forEach((id) => $(id).addEventListener("change", () => autoCollapse(1300)));
  $("q").addEventListener("change", () => { if ($("q").value.trim()) autoCollapse(200); });
  $("q").addEventListener("keydown", (e) => { if (e.key === "Enter") { $("q").blur(); autoCollapse(150); } });
  $("clearRegions").addEventListener("click", () => { state.regions.clear(); renderResults(); });

  if (state.map) {
    $("toolbar").classList.add("is-map");
    document.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === "map")));
  }
  update();
  // A shared link already carries the choices, so on phones go straight to the results.
  if (isMobile() && (params.has("budget") || params.has("month"))) { setFiltersCollapsed(true, false); touched.add("budget"); touched.add("month"); }
})();
