const FALLBACK_DATA_SOURCE = "data/cards.csv";
const SOURCE_CONFIG = "data/source.json";

const els = {
  gallery: document.getElementById("gallery"),
  emptyState: document.getElementById("empty-state"),
  resultCount: document.getElementById("result-count"),
  search: document.getElementById("search"),
  franchiseFilter: document.getElementById("franchise-filter"),
  statusFilter: document.getElementById("status-filter"),
  heroStats: document.getElementById("hero-stats"),
  modal: document.getElementById("card-modal"),
  modalContent: document.getElementById("modal-content"),
  closeModal: document.getElementById("close-modal")
};

let cards = [];

const clean = (value) => (value ?? "").trim();

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((h) => clean(h).toLowerCase());

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    const row = {};
    headers.forEach((header, i) => {
      row[header] = clean(values[i] || "");
    });
    return {
      id: row.id || `${row.franchise}-${row.card_number}-${Math.random().toString(36).slice(2, 8)}`,
      name: row.name,
      franchise: (row.franchise || "pokemon").toLowerCase(),
      set: row.set || "Unknown Set",
      card_number: row.card_number || "-",
      rarity: row.rarity || "Unknown",
      condition: row.condition || "Unlisted",
      price: row.price || "Ask",
      status: (row.status || "available").toLowerCase(),
      location: row.location || "Local pickup",
      image_url: row.image_url || "",
      note: row.note || ""
    };
  }).filter((card) => card.name && card.image_url);
}

function splitCsvLine(line) {
  const out = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      out.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  out.push(current);
  return out;
}

function cardBadge(label, type, value) {
  return `<span class="badge ${type} ${value}">${label}</span>`;
}

function cardMarkup(card, index) {
  return `
    <article class="card" style="animation-delay:${Math.min(index * 45, 420)}ms">
      <button type="button" data-id="${card.id}">
        <img src="${card.image_url}" alt="${card.name} card image" loading="lazy" />
        <div class="card-meta">
          <h3 class="card-name">${card.name}</h3>
          <p class="card-set">${card.set} - #${card.card_number}</p>
          <div class="badges">
            ${cardBadge(card.franchise === "one-piece" ? "One Piece" : "Pokemon", "franchise", card.franchise)}
            ${cardBadge(card.status[0].toUpperCase() + card.status.slice(1), "status", card.status)}
          </div>
        </div>
      </button>
    </article>
  `;
}

function renderStats(sourceCards) {
  const available = sourceCards.filter((c) => c.status === "available").length;
  const pokemon = sourceCards.filter((c) => c.franchise === "pokemon").length;
  const onePiece = sourceCards.filter((c) => c.franchise === "one-piece").length;

  els.heroStats.innerHTML = `
    <span>${sourceCards.length} Total Cards</span>
    <span>${available} Available</span>
    <span>${pokemon} Pokemon</span>
    <span>${onePiece} One Piece</span>
  `;
}

function applyFilters() {
  const q = els.search.value.trim().toLowerCase();
  const franchise = els.franchiseFilter.value;
  const status = els.statusFilter.value;

  const filtered = cards.filter((card) => {
    const matchQuery = !q || [card.name, card.set, card.rarity, card.note].join(" ").toLowerCase().includes(q);
    const matchFranchise = franchise === "all" || card.franchise === franchise;
    const matchStatus = status === "all" || card.status === status;
    return matchQuery && matchFranchise && matchStatus;
  });

  els.gallery.innerHTML = filtered.map(cardMarkup).join("");
  els.resultCount.textContent = `${filtered.length} shown`;
  els.emptyState.hidden = filtered.length !== 0;

  els.gallery.querySelectorAll("button[data-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = filtered.find((c) => c.id === button.dataset.id);
      if (card) openModal(card);
    });
  });
}

function openModal(card) {
  els.modalContent.innerHTML = `
    <section class="modal-grid">
      <img src="${card.image_url}" alt="${card.name} enlarged card image" />
      <div>
        <h3>${card.name}</h3>
        <div class="badges">
          ${cardBadge(card.franchise === "one-piece" ? "One Piece" : "Pokemon", "franchise", card.franchise)}
          ${cardBadge(card.status[0].toUpperCase() + card.status.slice(1), "status", card.status)}
        </div>
        <dl>
          <dt>Set</dt><dd>${card.set}</dd>
          <dt>Card #</dt><dd>${card.card_number}</dd>
          <dt>Rarity</dt><dd>${card.rarity}</dd>
          <dt>Condition</dt><dd>${card.condition}</dd>
          <dt>Price</dt><dd>${card.price}</dd>
          <dt>Pickup</dt><dd>${card.location}</dd>
        </dl>
        <p>${card.note || "No additional notes."}</p>
      </div>
    </section>
  `;
  if (!els.modal.open) {
    els.modal.showModal();
  }
}

async function resolveSourceUrl() {
  try {
    const response = await fetch(SOURCE_CONFIG, { cache: "no-store" });
    if (!response.ok) return FALLBACK_DATA_SOURCE;
    const config = await response.json();
    if (typeof config.csv_url === "string" && config.csv_url.trim().length > 0) {
      return config.csv_url.trim();
    }
  } catch (_) {
    // Intentionally silent: fallback source keeps gallery working.
  }
  return FALLBACK_DATA_SOURCE;
}

async function loadCards() {
  const sourceUrl = await resolveSourceUrl();
  const response = await fetch(sourceUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load ${sourceUrl}`);
  }
  const csv = await response.text();
  cards = parseCsv(csv);

  renderStats(cards);
  applyFilters();
}

function wireEvents() {
  [els.search, els.franchiseFilter, els.statusFilter].forEach((el) => {
    el.addEventListener("input", applyFilters);
    el.addEventListener("change", applyFilters);
  });

  els.closeModal.addEventListener("click", () => {
    if (els.modal.open) {
      els.modal.close();
    }
  });

  els.modal.addEventListener("click", (event) => {
    const rect = els.modal.getBoundingClientRect();
    const inside = rect.top <= event.clientY && event.clientY <= rect.bottom
      && rect.left <= event.clientX && event.clientX <= rect.right;
    if (!inside) {
      els.modal.close();
    }
  });
}

wireEvents();
loadCards().catch((error) => {
  els.gallery.innerHTML = "";
  els.resultCount.textContent = "0 shown";
  els.emptyState.hidden = false;
  els.emptyState.textContent = `Data failed to load: ${error.message}`;
});
