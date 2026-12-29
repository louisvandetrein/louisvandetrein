let alleStations = [];
let geroosterdeStations = [];
let totaalRanks = 0;
let map = null;
const markers = {};

// Helper om de TikTok/Instagram linkjes netjes op te bouwen
function buildSocialLinks(station) {
  const links = [];
  if (station.tiktok) {
    links.push(`<a href="${station.tiktok}" target="_blank">TikTok</a>`);
  }
  if (station.instagram) {
    links.push(`<a href="${station.instagram}" target="_blank">Instagram</a>`);
  }
  return links.join(" · ");
}

async function loadData() {
  try {
    const [alleRes, geroosterdRes] = await Promise.all([
      fetch("data/alle-stations.json"),
      fetch("data/stations.json")
    ]);

    alleStations = await alleRes.json();
    const rawStations = await geroosterdRes.json();

    // Sorteer op score (hoogste eerst), bij gelijke stand alfabetisch
    geroosterdeStations = rawStations.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.naam.localeCompare(b.naam);
    });

    // Geef elk station zijn rang (dense ranking: 1, 2, 2, 3, 3, 4, 5)
    let huidigeRank = 0;
    geroosterdeStations.forEach((station, index) => {
      if (index === 0 || station.score !== geroosterdeStations[index - 1].score) {
        huidigeRank++;
      }
      station.rank = huidigeRank;
    });
    totaalRanks = huidigeRank;

    vulAutocomplete();
    initMap();
    renderRanking();
  } catch (err) {
    console.error("Fout bij het laden van de JSON-bestanden:", err);
  }
}

function vulAutocomplete() {
  const datalist = document.getElementById("stations-datalist");
  if (!datalist) return;
  datalist.innerHTML = alleStations
    .map(station => `<option value="${station}"></option>`)
    .join("");
}

function initMap() {
  const mapEl = document.getElementById("stations-map");
  if (!mapEl) return;

  map = L.map("stations-map").setView([50.85, 4.35], 8);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap"
  }).addTo(map);

  geroosterdeStations.forEach(station => {
    const marker = L.marker([station.lat, station.lng])
      .addTo(map)
      .bindPopup(`
        <strong>#${station.rank} ${station.naam}</strong><br>
        Score: ${station.score}/35<br>
        ${buildSocialLinks(station)}
      `);

    markers[station.naam] = marker;
  });
}

function renderRanking() {
  const list = document.getElementById("ranking-list");
  if (!list) return;

  list.innerHTML = geroosterdeStations
    .map(station => `
      <li class="ranking-item">
        <div class="ranking-left">
          <span class="ranking-pos">#${station.rank}</span>
          <div>
            <div class="ranking-name">${station.naam}</div>
            <div class="ranking-links">${buildSocialLinks(station)}</div>
          </div>
        </div>
        <span class="ranking-score">${station.score}/35</span>
      </li>
    `)
    .join("");
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-content").forEach(content => {
    content.classList.toggle("active", content.id === tabId);
  });

  if (tabId === "map-view" && map) {
    setTimeout(() => map.invalidateSize(), 100);
  }
}

function handleSearch() {
  const input = document.getElementById("station-search");
  const resultBox = document.getElementById("search-result");
  const query = input.value.trim().toLowerCase();

  if (query.length < 2) {
    resultBox.classList.add("hidden");
    return;
  }

  const match =
    alleStations.find(s => s.toLowerCase() === query) ||
    alleStations.find(s => s.toLowerCase().includes(query));

  if (!match) {
    resultBox.innerHTML = `<p class="result-meta">Geen station gevonden met "${input.value}".</p>`;
    resultBox.classList.remove("hidden");
    return;
  }

  const station = geroosterdeStations.find(s => s.naam === match);

  if (station) {
    resultBox.innerHTML = `
      <div class="result-title">${station.naam}</div>
      <div class="result-meta">
        Score: <strong>${station.score}/35</strong>
      </div>
      <span class="result-badge badge-ranked">#${station.rank} van ${totaalRanks} (${geroosterdeStations.length} stations)</span><br>
      <div class="result-link">${buildSocialLinks(station)}</div>
    `;

    if (map && markers[station.naam]) {
      switchTab("map-view");
      map.setView([station.lat, station.lng], 12);
      markers[station.naam].openPopup();
    }
  } else {
    resultBox.innerHTML = `
      <div class="result-title">${match}</div>
      <span class="result-badge badge-pending">Station nog niet geroosterd</span>
    `;
  }

  resultBox.classList.remove("hidden");
}

async function loadGear() {
  try {
    const res = await fetch("data/gear.json");
    const items = await res.json();
    const grid = document.getElementById("gear-grid");
    if (!grid) return;

    grid.innerHTML = items
      .map(
        item => `
        <a href="${item.url}" target="_blank" class="gear-card">
          <div>
            <div class="gear-category">${item.categorie}</div>
            <div class="gear-name">${item.naam}</div>
          </div>
          <span class="gear-cta">Bekijk →</span>
        </a>
      `
      )
      .join("");
  } catch (err) {
    console.error("Fout bij het laden van gear.json:", err);
  }
}

// Event listeners
const searchInput = document.getElementById("station-search");
if (searchInput) {
  searchInput.addEventListener("input", handleSearch);
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

// Start alles
loadData();
loadGear();

async function loadUitstappen() {
  const grid = document.getElementById("uitstappen-grid");
  if (!grid) return;

  try {
    const res = await fetch("data/uitstappen.json");
    const uitstappen = await res.json();

    grid.innerHTML = uitstappen
      .map(item => {
        const links = [];
        if (item.tiktok) links.push(`<a href="${item.tiktok}" target="_blank" rel="noopener">TikTok</a>`);
        if (item.instagram) links.push(`<a href="${item.instagram}" target="_blank" rel="noopener">Instagram</a>`);
        if (item.website) links.push(`<a href="${item.website}" target="_blank" rel="noopener">Website →</a>`);

        const adBadge = item.advertentie
          ? `<span class="ad-badge">Advertentie</span>`
          : "";

        return `
          <article class="uitstap-card">
            <div class="uitstap-meta">
              <span class="uitstap-station">🚆 ${item.station}</span>
              ${item.loopafstand ? `<span class="uitstap-walk">🚶 ${item.loopafstand}</span>` : ""}
              ${adBadge}
            </div>
            <h2>${item.naam} <small>(${item.stad})</small></h2>
            <p>${item.beschrijving}</p>
            <div class="uitstap-links">${links.join(" · ")}</div>
          </article>
        `;
      })
      .join("");
  } catch (err) {
    console.error("Fout bij het laden van uitstappen.json:", err);
  }
}

loadUitstappen();

// Zwevende Ko-fi overlay-widget inladen
function loadKofiWidget() {
  const kofiScript = document.createElement("script");
  kofiScript.src = "https://storage.ko-fi.com/cdn/scripts/overlay-widget.js";
  kofiScript.onload = function () {
    if (typeof kofiWidgetOverlay !== "undefined") {
      kofiWidgetOverlay.draw("louisvandetrein", {
        "type": "floating-chat",
        "floating-chat.donateButton.text": "Steun me",
        "floating-chat.donateButton.background-color": "#FCA311",
        "floating-chat.donateButton.text-color": "#000000"
      });
    }
  };
  document.body.appendChild(kofiScript);
}

loadKofiWidget();