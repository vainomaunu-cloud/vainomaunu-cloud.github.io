(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const listEl = $("list");
  const infoEl = $("info");
  const artEl = $("art");
  const screenEl = artEl.parentElement;
  const screenNoEl = $("screenNo");
  const namePlateEl = $("namePlate");
  const speakBtn = $("speakBtn");
  const cardBtn = $("cardBtn");
  const cardDialog = $("cardDialog");
  const cardImg = $("cardImg");

  // ----- Build the slots: drawn Pokémon + a few "???" places waiting for new drawings
  const drawn = [...POKEMONIT].sort((a, b) => a.numero - b.numero);
  const highest = drawn.length ? drawn[drawn.length - 1].numero : 0;
  const slotCount = Math.max(6, highest + 2);
  const slots = [];
  for (let n = 1; n <= slotCount; n++) {
    slots.push(drawn.find((p) => p.numero === n) || { numero: n, tuntematon: true });
  }

  let current = -1;

  const pad = (n) => String(n).padStart(3, "0");
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ----- List
  $("listCount").textContent = drawn.length + " drawn";
  listEl.innerHTML = slots
    .map((p, i) => {
      const thumb = p.tuntematon
        ? '<span class="thumb-unknown">?</span>'
        : `<img src="${esc(p.kuva)}" alt="" loading="lazy">`;
      return `<li><button class="entry${p.tuntematon ? " is-unknown" : ""}" type="button" data-index="${i}">
          <span class="arrow">▶</span>
          <span class="thumb">${thumb}</span>
          <span class="no">No.${pad(p.numero)}</span>
          <span class="name">${p.tuntematon ? "?????" : esc(p.nimi)}</span>
        </button></li>`;
    })
    .join("");

  listEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".entry");
    if (!btn) return;
    select(Number(btn.dataset.index));
    if (window.matchMedia("(max-width: 860px)").matches) {
      screenEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  // ----- Info screen
  function typeBadge(name) {
    const t = TYYPIT[name] || {};
    const icon = t.ikoni ? `<img src="${esc(t.ikoni)}" alt="">` : "";
    return `<span class="type${icon ? " has-icon" : ""}" style="--type-color:${esc(t.vari || "#777")}">${icon}<span>${esc(name)}</span></span>`;
  }

  function statBlock(label, stat) {
    if (!stat || !stat.nimi) return "";
    return `<section class="stat">
        <h3 class="label">${label}</h3>
        <p class="stat-name">${esc(stat.nimi)}</p>
        ${stat.selitys ? `<p>${esc(stat.selitys)}</p>` : ""}
      </section>`;
  }

  function renderInfo(p) {
    if (p.tuntematon) {
      return `<div class="info-head"><span class="info-no">No.${pad(p.numero)}</span><h2>?????</h2></div>
        <p class="empty-note">No data.</p>
        <p class="empty-note">This Pokémon has not been drawn yet!</p>`;
    }
    const kuvaus = Array.isArray(p.kuvaus) ? p.kuvaus : p.kuvaus ? [p.kuvaus] : [];
    return `<div class="info-head"><span class="info-no">No.${pad(p.numero)}</span><h2>${esc(p.nimi)}</h2></div>
      <div class="types">${(p.tyypit || []).map(typeBadge).join("")}</div>
      ${kuvaus.length ? `<h3 class="label">Pokédex entry</h3>
      <div class="entry-text">${kuvaus.map((t) => `<p>${esc(t)}</p>`).join("")}</div>` : ""}
      ${statBlock("Ability", p.kyky)}
      ${statBlock("Signature move", p.erikoisliike)}`;
  }

  function renderArt(p) {
    artEl.innerHTML = p.tuntematon
      ? '<span class="unknown">?</span>'
      : `<img src="${esc(p.kuva)}" alt="${esc(p.nimi)}">`;
  }

  function restart(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // let the animation play again
    el.classList.add(cls);
  }

  // ----- Select a slot
  function select(i) {
    if (!slots.length) return;
    i = (i + slots.length) % slots.length;
    const p = slots[i];
    const changed = i !== current;
    current = i;
    stopSpeaking();

    listEl.querySelectorAll(".entry").forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
    const active = listEl.querySelector(`.entry[data-index="${i}"]`);
    if (active) active.scrollIntoView({ block: "nearest" });

    screenNoEl.textContent = "No." + pad(p.numero);
    namePlateEl.textContent = p.tuntematon ? "?????" : p.nimi;
    infoEl.innerHTML = renderInfo(p);
    infoEl.scrollTop = 0;
    renderArt(p);
    cardBtn.disabled = !p.kortti;

    if (changed) {
      restart(artEl, "reveal");
      restart(screenEl, "flash");
      restart(infoEl, "fade");
      restart(document.body, "blink");
    }

    const hash = "#" + pad(p.numero);
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }

  // ----- Browsing: d-pad and arrow keys
  document.querySelectorAll(".dpad [data-step]").forEach((b) =>
    b.addEventListener("click", () => select(current + Number(b.dataset.step)))
  );

  document.addEventListener("keydown", (e) => {
    if (cardDialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    select(current + step);
    const active = listEl.querySelector(`.entry[data-index="${current}"]`);
    if (active && listEl.contains(document.activeElement)) active.focus();
  });

  // ----- Read aloud
  const canSpeak = "speechSynthesis" in window;
  if (!canSpeak) speakBtn.hidden = true;

  function stopSpeaking() {
    if (canSpeak) speechSynthesis.cancel();
    document.body.classList.remove("speaking");
  }

  function speechText(p) {
    if (p.tuntematon) return `Number ${p.numero}. No data. This Pokémon has not been drawn yet.`;
    const parts = [p.nimi + "."];
    if (p.tyypit && p.tyypit.length) parts.push(p.tyypit.join(" and ") + " type.");
    if (p.kuvaus) parts.push([].concat(p.kuvaus).join(" "));
    if (p.kyky) parts.push(`Ability: ${p.kyky.nimi}. ${p.kyky.selitys || ""}`);
    if (p.erikoisliike) parts.push(`Signature move: ${p.erikoisliike.nimi}. ${p.erikoisliike.selitys || ""}`);
    return parts.join(" ");
  }

  speakBtn.addEventListener("click", () => {
    if (!canSpeak) return;
    if (document.body.classList.contains("speaking")) {
      stopSpeaking();
      return;
    }
    const u = new SpeechSynthesisUtterance(speechText(slots[current]));
    u.lang = "en-US";
    u.rate = 0.95;
    u.pitch = 0.9;
    const voice = speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => document.body.classList.remove("speaking");
    speechSynthesis.cancel();
    document.body.classList.add("speaking");
    speechSynthesis.speak(u);
  });

  // ----- Original card
  cardBtn.addEventListener("click", () => {
    const p = slots[current];
    if (!p || !p.kortti) return;
    cardImg.src = p.kortti;
    cardImg.alt = p.nimi + " card";
    cardDialog.showModal();
  });
  $("dialogClose").addEventListener("click", () => cardDialog.close());
  cardDialog.addEventListener("click", (e) => {
    if (e.target === cardDialog) cardDialog.close();
  });

  // ----- Start: from the address (#001) or the first drawn Pokémon
  function fromHash() {
    const n = parseInt(location.hash.slice(1), 10);
    const i = slots.findIndex((p) => p.numero === n);
    if (i >= 0) return i;
    const first = slots.findIndex((p) => !p.tuntematon);
    return first >= 0 ? first : 0;
  }
  window.addEventListener("hashchange", () => select(fromHash()));
  select(fromHash());
})();
