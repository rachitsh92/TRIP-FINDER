(function () {
  const state = { budget: "20-30", month: new Date().getMonth() + 1, noSticker: false, nonstopOnly: false, sort: "fare-asc", group: true, regions: new Set() };

  const $ = (id) => document.getElementById(id);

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

  function renderControls() {
    $("budgets").innerHTML = BUDGETS.map(
      (b) => `<button class="opt" role="radio" aria-checked="${b.id === state.budget}" data-budget="${b.id}">${b.label}</button>`
    ).join("");
    $("months").innerHTML = MONTHS.map(
      (m, i) => `<button class="opt" role="radio" aria-checked="${i + 1 === state.month}" data-month="${i + 1}">${m}</button>`
    ).join("");
    $("budgetVal").textContent = BUDGETS.find((b) => b.id === state.budget).short;
    $("monthVal").textContent = MONTHS_FULL[state.month - 1];
    $("notes").innerHTML = PRE_TRAVEL_NOTES.map((n) => `<li>${esc(n)}</li>`).join("");
  }

  function fitsBudget(d, b) {
    return d.min <= b.hi && d.max >= b.lo; // fare range overlaps the chosen band
  }
  function isNonstop(d) { return /nonstop/i.test(d.stops); }

  function card(d, b, inSeason) {
    const cheapInBand = d.min >= b.lo && d.min <= b.hi;
    const visaTag = { free: ["good", "Visa-free / on arrival"], evisa: ["", "Online e-visa"], sticker: ["warn", "Visa in advance"] }[d.visa];
    const fareTag = d.min > b.hi
      ? '<span class="tag terra">Above your budget</span>'
      : cheapInBand
      ? '<span class="tag good">Fares start in your budget</span>'
      : d.max < b.lo
      ? '<span class="tag good">Often below your budget</span>'
      : '<span class="tag warn">Only upper-end fares fit</span>';
    return `
    <article class="card ${inSeason ? "" : "dim"}">
      <h4><span class="flag">${d.flag}</span>${esc(d.name)}</h4>
      <div class="fare">${inr(d.min)} – ${inr(d.max)} <small>return from BLR</small></div>
      <div class="tags">
        ${fareTag}
        <span class="tag ${isNonstop(d) ? "good" : ""}">${esc(d.stops)}</span>
        <span class="tag ${visaTag[0]}">${visaTag[1]}</span>
        ${inSeason ? '<span class="tag good">In season</span>' : '<span class="tag terra">Off-peak month</span>'}
      </div>
      <dl>
        <dt>Flight time</dt><dd>${esc(d.time)}</dd>
        <dt>Entry</dt><dd>${esc(d.entry)}</dd>
        <dt>Best season</dt><dd>${esc(d.seasonText)}</dd>
      </dl>
      ${d.note ? `<div class="note">${esc(d.note)}</div>` : ""}
      <div class="places"><b>Top places:</b> ${d.places.map(esc).join(" · ")}</div>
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

  function setCount(n) { $("count").innerHTML = `${n} destination${n === 1 ? "" : "s"}`; }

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
    const mName = MONTHS_FULL[state.month - 1];
    renderRegions(null);
    setCount(hits.length);
    $("summary").innerHTML = hits.length
      ? `<strong>${hits.length}</strong> match${hits.length === 1 ? "" : "es"} for “${esc(q)}” (region filter ignored while searching). Tags compare each with your budget (<strong>${b.label}</strong>) and <strong>${mName}</strong>.`
      : "";
    $("results").innerHTML = hits.length
      ? gridFor(hits, b, (d) => d.best.includes(state.month))
      : `<div class="empty">Nothing matches “${esc(q)}”. This guide covers 49 destinations from Bengaluru. Try a country, a city or a landmark.</div>`;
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
    setCount(pool.length);
    const good = pool.filter((d) => d.best.includes(state.month)).sort(byFare);
    const off = pool.filter((d) => !d.best.includes(state.month)).sort(byFare);

    $("summary").innerHTML = `For a budget of <strong>${b.label}</strong> in <strong>${MONTHS_FULL[state.month - 1]}</strong>: <strong>${good.length}</strong> destination${good.length === 1 ? "" : "s"} in season${off.length ? `, plus ${off.length} more possible outside peak season` : ""}.`;

    let html = "";
    if (good.length) {
      html += `<h3 class="group-title">Best fits for ${MONTHS_FULL[state.month - 1]}</h3>
        <p class="group-sub">In budget and in their best season. Use "Sort by" above to reorder.</p>
        ${gridFor(good, b, () => true)}`;
    } else {
      html += `<div class="empty">No in-season destinations match this budget and month${state.noSticker || state.nonstopOnly ? " with your filters" : ""}. Try a different month or a higher budget band.</div>`;
    }
    if (off.length) {
      html += `<h3 class="group-title">Possible, but not at their best</h3>
        <p class="group-sub">These fit your budget, but ${MONTHS_FULL[state.month - 1]} is outside their recommended season (expect heat, rain, cold or crowds).</p>
        ${gridFor(off, b, () => false)}`;
    }
    $("results").innerHTML = html;
  }

  function syncUrl() {
    const p = new URLSearchParams({ budget: state.budget, month: state.month });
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
  // Layout toggle (segmented control)
  document.querySelectorAll(".seg button").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.group = btn.dataset.view === "group";
      document.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderResults();
    })
  );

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

  // Popovers for Budget / Month / Region: one open at a time; Esc or outside click closes.
  function closePops(except) {
    document.querySelectorAll(".pop").forEach((p) => {
      if (p === except) return;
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
  $("budgets").addEventListener("click", () => closePops());
  $("months").addEventListener("click", () => closePops());
  $("clearRegions").addEventListener("click", () => { state.regions.clear(); renderResults(); });

  update();
})();
