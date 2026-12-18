(function () {
  const state = { budget: "20-30", month: new Date().getMonth() + 1, noSticker: false, nonstopOnly: false };

  const $ = (id) => document.getElementById(id);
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

  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  function renderSearch(q) {
    const b = BUDGETS.find((x) => x.id === state.budget);
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const hay = (d) => norm([d.name, d.region, ...d.places].join(" "));
    const hits = DESTINATIONS.filter((d) => terms.every((t) => hay(d).includes(t))).sort((x, y) => x.min - y.min);
    const mName = MONTHS_FULL[state.month - 1];
    $("summary").innerHTML = hits.length
      ? `<strong>${hits.length}</strong> match${hits.length === 1 ? "" : "es"} for “${esc(q)}”. Tags compare each with your budget (<strong>${b.label}</strong>) and <strong>${mName}</strong>.`
      : "";
    $("results").innerHTML = hits.length
      ? `<div class="grid">${hits.map((d) => card(d, b, d.best.includes(state.month))).join("")}</div>`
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

    const byFare = (x, y) => x.min - y.min;
    const good = pool.filter((d) => d.best.includes(state.month)).sort(byFare);
    const off = pool.filter((d) => !d.best.includes(state.month)).sort(byFare);

    $("summary").innerHTML = `For a budget of <strong>${b.label}</strong> in <strong>${MONTHS_FULL[state.month - 1]}</strong>: <strong>${good.length}</strong> destination${good.length === 1 ? "" : "s"} in season${off.length ? `, plus ${off.length} more possible outside peak season` : ""}.`;

    let html = "";
    if (good.length) {
      html += `<h3 class="group-title">Best fits for ${MONTHS_FULL[state.month - 1]}</h3>
        <p class="group-sub">In budget and in their best season. Sorted by lowest fare.</p>
        <div class="grid">${good.map((d) => card(d, b, true)).join("")}</div>`;
    } else {
      html += `<div class="empty">No in-season destinations match this budget and month${state.noSticker || state.nonstopOnly ? " with your filters" : ""}. Try a different month or a higher budget band.</div>`;
    }
    if (off.length) {
      html += `<h3 class="group-title">Possible, but not at their best</h3>
        <p class="group-sub">These fit your budget, but ${MONTHS_FULL[state.month - 1]} is outside their recommended season (expect heat, rain, cold or crowds).</p>
        <div class="grid">${off.map((d) => card(d, b, false)).join("")}</div>`;
    }
    $("results").innerHTML = html;
  }

  function syncUrl() {
    const p = new URLSearchParams({ budget: state.budget, month: state.month });
    history.replaceState(null, "", "?" + p.toString());
  }

  function update() { renderControls(); renderResults(); syncUrl(); }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button.opt");
    if (!t) return;
    if (t.dataset.budget) state.budget = t.dataset.budget;
    if (t.dataset.month) state.month = parseInt(t.dataset.month, 10);
    update();
  });
  $("q").addEventListener("input", renderResults);
  $("clearQ").addEventListener("click", () => { $("q").value = ""; renderResults(); $("q").focus(); });
  $("noSticker").addEventListener("change", (e) => { state.noSticker = e.target.checked; renderResults(); });
  $("nonstopOnly").addEventListener("change", (e) => { state.nonstopOnly = e.target.checked; renderResults(); });

  update();
})();
