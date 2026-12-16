(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const listEl = $("list");
  const cardEl = $("card");
  const evoEl = $("evo");
  const namePlateEl = $("namePlate");
  const speakBtn = $("speakBtn");
  const cardBtn = $("cardBtn");
  const cardDialog = $("cardDialog");
  const cardImg = $("cardImg");

  // ----- Slots: drawn Pokémon + a few "???" places waiting for new drawings
  const drawn = [...POKEMONIT].sort((a, b) => a.numero - b.numero);
  const highest = drawn.length ? drawn[drawn.length - 1].numero : 0;
  const slotCount = Math.max(6, highest + 2);
  const slots = [];
  for (let n = 1; n <= slotCount; n++) {
    slots.push(drawn.find((p) => p.numero === n) || { numero: n, tuntematon: true });
  }
  const byName = (name) =>
    drawn.find((p) => p.nimi.toLowerCase() === String(name || "").toLowerCase());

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
    if (window.matchMedia("(max-width: 900px)").matches) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // ----- The card on the screen (same layout as the drawn cards)
  function typeIcon(name) {
    const t = TYYPIT[name] || {};
    const pic = t.ikoni
      ? `<img src="${esc(t.ikoni)}" alt="">`
      : `<span class="type-dot" style="--type-color:${esc(t.vari || "#888")}"></span>`;
    return `<span class="type" title="${esc(name)}">${pic}<span class="type-name">${esc(name)}</span></span>`;
  }

  function statBlock(label, stat) {
    if (!stat || !stat.nimi) return "";
    return `<div class="stat">
        <p class="stat-title">${label}:<b>${esc(stat.nimi)}</b></p>
        ${stat.selitys ? `<p>${esc(stat.selitys)}</p>` : ""}
      </div>`;
  }

  function renderCard(p) {
    const no = `<span class="card-no">No.${pad(p.numero)}</span>`;
    if (p.tuntematon) {
      return `${no}
        <h2 class="card-name">?????</h2>
        <div class="card-text"><p>No data.</p><p>This Pokémon has not been drawn yet!</p></div>
        <div class="card-art"><span class="unknown">?</span></div>`;
    }
    const kuvaus = [].concat(p.kuvaus || []);
    return `${no}
      <h2 class="card-name">${esc(p.nimi)}</h2>
      <div class="card-text">${kuvaus.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
      <div class="card-types">${(p.tyypit || []).map(typeIcon).join("")}</div>
      <div class="card-stats">${statBlock("ability", p.kyky)}${statBlock("signature move", p.erikoisliike)}</div>
      <div class="card-art"><img src="${esc(p.kuva)}" alt="${esc(p.nimi)}"></div>`;
  }

  // ----- Evolution chain
  function chainFor(p) {
    let root = p;
    const seen = new Set([p]);
    for (;;) {
      const before = drawn.find((q) => byName(q.kehittyy) === root);
      if (!before || seen.has(before)) break;
      seen.add(before);
      root = before;
    }
    const chain = [root];
    let step = root;
    while (step.kehittyy) {
      const next = byName(step.kehittyy);
      if (!next || chain.includes(next)) {
        chain.push({ tuntematon: true, nimi: step.kehittyy === "?" ? "?" : step.kehittyy });
        break;
      }
      chain.push(next);
      step = next;
    }
    return chain;
  }

  function renderEvo(p) {
    if (p.tuntematon) return '<span class="evo-none">?</span>';
    const chain = chainFor(p);
    if (chain.length < 2) return '<span class="evo-none">does not evolve</span>';
    return chain
      .map((q) => {
        if (q.tuntematon) {
          return `<span class="evo-step"><span class="evo-q">?</span><span>${q.nimi === "?" ? "???" : esc(q.nimi)}</span></span>`;
        }
        const i = slots.indexOf(q);
        return `<button class="evo-step${q === p ? " is-current" : ""}" type="button" data-index="${i}">
            <img src="${esc(q.kuva)}" alt=""><span>${esc(q.nimi)}</span></button>`;
      })
      .join('<span class="evo-arrow" aria-hidden="true">→</span>');
  }

  evoEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button.evo-step");
    if (btn) select(Number(btn.dataset.index));
  });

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

    namePlateEl.textContent = p.tuntematon ? "?????" : p.nimi;
    cardEl.innerHTML = renderCard(p);
    evoEl.innerHTML = renderEvo(p);
    cardBtn.disabled = !p.kortti;

    if (changed) {
      restart(cardEl, "reveal");
      restart(cardEl, "flash");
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
