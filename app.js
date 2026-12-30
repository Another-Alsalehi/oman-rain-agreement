"use strict";

/* خريطة اتفاق المطر — عُمان
   Compares 3-day rain totals from 8 free global weather models (Open-Meteo,
   no API key) on a grid over Oman and shows where the models agree on rain. */

const MODELS = [
  { id: "ecmwf_ifs025", name: "ECMWF الأوروبي" },
  { id: "icon_seamless", name: "ICON الألماني" },
  { id: "gfs_seamless", name: "GFS الأمريكي" },
  { id: "meteofrance_seamless", name: "ARPEGE الفرنسي" },
  { id: "ukmo_seamless", name: "UKMO البريطاني" },
  { id: "jma_seamless", name: "JMA الياباني" },
  { id: "gem_seamless", name: "GEM الكندي" },
  { id: "cma_grapes_global", name: "CMA الصيني" },
];
const RAIN_THRESHOLD_MM = 1; // a model "expects rain" at >= 1 mm over 3 days

/* Rough outline of mainland Oman as [lon, lat] pairs, used only to place
   grid points on land. Musandam points are added manually below. */
const OMAN_POLYGON = [
  [52.05, 16.7], [54.05, 16.95], [55.1, 17.05], [55.9, 17.6],
  [57.7, 18.95], [58.9, 20.4], [59.85, 22.35], [59.1, 22.95],
  [58.55, 23.65], [57.7, 23.95], [56.75, 24.45], [56.35, 25.05],
  [56.05, 24.6], [55.75, 23.9], [55.65, 23.2], [55.1, 22.6],
  [53.5, 21.0], [52.0, 19.0],
];
const EXTRA_POINTS = [
  { lat: 26.2, lon: 56.25 }, // Khasab / Musandam
  { lat: 25.62, lon: 56.27 }, // Dibba
];

const PLACES = [
  ["مسقط", 23.61, 58.59], ["السيب", 23.67, 58.19], ["بركاء", 23.71, 57.89],
  ["الرستاق", 23.39, 57.42], ["نزوى", 22.93, 57.53], ["بهلاء", 22.96, 57.3],
  ["الحمراء", 23.12, 57.28], ["الجبل الأخضر", 23.07, 57.67], ["سمائل", 23.3, 57.98],
  ["إبراء", 22.69, 58.53], ["المضيبي", 22.55, 58.17], ["سناو", 22.72, 58.1],
  ["صور", 22.57, 59.53], ["جعلان بني بو علي", 22.01, 59.29], ["مصيرة", 20.67, 58.85],
  ["محوت", 20.96, 58.27], ["الدقم", 19.66, 57.7], ["هيما", 19.95, 56.28],
  ["أدم", 22.38, 57.53], ["عبري", 23.23, 56.51], ["ينقل", 23.59, 56.55],
  ["ضنك", 23.56, 56.25], ["البريمي", 24.25, 55.79], ["صحار", 24.35, 56.73],
  ["شناص", 24.74, 56.47], ["لوى", 24.52, 56.57], ["صحم", 24.16, 56.72],
  ["الخابورة", 23.97, 57.09], ["السويق", 23.85, 57.44], ["خصب", 26.18, 56.25],
  ["دبا", 25.62, 56.27], ["صلالة", 17.02, 54.09], ["طاقة", 17.04, 54.4],
  ["مرباط", 16.99, 54.69], ["سدح", 17.06, 55.06], ["ثمريت", 17.67, 54.03],
  ["رخيوت", 16.75, 53.42], ["ضلكوت", 16.7, 53.25], ["مقشن", 19.58, 54.09],
  ["شليم", 17.51, 55.67], ["الجازر", 18.55, 56.55], ["قريات", 23.27, 58.92],
  ["وادي بني خالد", 22.62, 59.1],
];

/* Radar-style colour scale for the agreement-weighted value (mm). */
const SCALE = [
  { min: 20, color: "#8b0000", label: "20+ مم" },
  { min: 10, color: "#e31a1c", label: "10 مم" },
  { min: 5, color: "#fd8d3c", label: "5 مم" },
  { min: 2.5, color: "#fecc5c", label: "2.5 مم" },
  { min: 1, color: "#41ab5d", label: "1 مم" },
  { min: 0.5, color: "#41b6c4", label: "0.5 مم" },
  { min: 0.1, color: "#225ea8", label: "0.1 مم" },
];
const AGREEMENT_COLORS = ["#5b6b82", "#225ea8", "#2c7fb8", "#41b6c4", "#41ab5d", "#a6d854", "#fecc5c", "#fd8d3c", "#e31a1c"];

function pointInPolygon(lon, lat, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function buildGrid() {
  const points = [];
  for (let lat = 16.7; lat <= 25.1; lat += 0.42) {
    for (let lon = 52.1; lon <= 59.9; lon += 0.45) {
      if (pointInPolygon(lon, lat, OMAN_POLYGON)) points.push({ lat, lon });
    }
  }
  return points.concat(EXTRA_POINTS);
}

function nearestPlace(lat, lon) {
  let best = null;
  let bestDist = Infinity;
  for (const [name, plat, plon] of PLACES) {
    const d = (plat - lat) ** 2 + (plon - lon) ** 2;
    if (d < bestDist) { bestDist = d; best = name; }
  }
  return bestDist < 0.35 ? best : "قرب " + best;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function fetchRain(points) {
  const results = [];
  const chunkSize = 60;
  for (let i = 0; i < points.length; i += chunkSize) {
    const chunk = points.slice(i, i + chunkSize);
    const params = new URLSearchParams({
      latitude: chunk.map((p) => p.lat.toFixed(3)).join(","),
      longitude: chunk.map((p) => p.lon.toFixed(3)).join(","),
      daily: "precipitation_sum",
      forecast_days: "3",
      timezone: "Asia/Muscat",
      models: MODELS.map((m) => m.id).join(","),
    });
    const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params);
    if (!response.ok) throw new Error("Open-Meteo HTTP " + response.status);
    const data = await response.json();
    const locations = Array.isArray(data) ? data : [data];
    locations.forEach((loc, idx) => {
      const point = chunk[idx];
      const perModel = MODELS.map((model) => {
        const daily = (loc.daily && loc.daily["precipitation_sum_" + model.id]) || [];
        const days = daily.map((v) => (typeof v === "number" ? v : null));
        const total = days.every((v) => v === null)
          ? null
          : days.reduce((sum, v) => sum + (v || 0), 0);
        return { model, days, total };
      });
      const totals = perModel.map((m) => m.total).filter((v) => v !== null);
      const agreement = totals.filter((v) => v >= RAIN_THRESHOLD_MM).length;
      const med = totals.length ? median(totals) : 0;
      results.push({
        ...point,
        place: nearestPlace(point.lat, point.lon),
        dates: (loc.daily && loc.daily.time) || [],
        perModel,
        reporting: totals.length,
        agreement,
        median: med,
        max: totals.length ? Math.max(...totals) : 0,
        // Agreement-weighted value driving the cloud layer: strong colour
        // needs both a meaningful amount and models agreeing on it.
        score: totals.length ? med * (agreement / totals.length) : 0,
      });
    });
  }
  return results;
}

/* ---------- Map ---------- */

const map = L.map("map").setView([21.5, 57.0], 6);
// Esri Dark Gray Canvas: free, no API key (CARTO basemaps now require one).
// Base and labels are separate layers; Esri tile path is {z}/{y}/{x}.
const ESRI_ATTRIBUTION =
  "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS User Community";
L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  { attribution: ESRI_ATTRIBUTION, maxZoom: 12 }
).addTo(map);
L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
  { maxZoom: 12 }
).addTo(map);

const pointsLayer = L.layerGroup();
let cloudCanvas = null;
let dataPoints = [];
let mode = "clouds"; // "clouds" | "points"
let selectedMarker = null;

function colorForScore(score) {
  for (const step of SCALE) if (score >= step.min) return step.color;
  return null;
}

/* Smooth interpolated cloud layer: inverse-distance weighting on a canvas
   stretched over the map, redrawn whenever the view moves. */
function drawClouds() {
  if (!cloudCanvas) {
    cloudCanvas = document.createElement("canvas");
    cloudCanvas.style.position = "absolute";
    cloudCanvas.style.inset = "0";
    cloudCanvas.style.pointerEvents = "none";
    cloudCanvas.style.zIndex = "450";
    map.getContainer().appendChild(cloudCanvas);
  }
  const size = map.getSize();
  cloudCanvas.width = size.x;
  cloudCanvas.height = size.y;
  cloudCanvas.style.display = mode === "clouds" ? "block" : "none";
  if (mode !== "clouds" || !dataPoints.length) return;

  const ctx = cloudCanvas.getContext("2d");
  const projected = dataPoints.map((p) => ({
    xy: map.latLngToContainerPoint([p.lat, p.lon]),
    score: p.score,
  }));
  const step = 6; // px between samples; canvas smoothing does the rest
  const radius = 90; // px influence radius
  const off = document.createElement("canvas");
  off.width = Math.ceil(size.x / step);
  off.height = Math.ceil(size.y / step);
  const offCtx = off.getContext("2d");

  for (let y = 0; y < off.height; y++) {
    for (let x = 0; x < off.width; x++) {
      const px = x * step;
      const py = y * step;
      let weightSum = 0;
      let valueSum = 0;
      for (const p of projected) {
        const dx = p.xy.x - px;
        const dy = p.xy.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 > radius * radius) continue;
        const w = 1 / (d2 + 60);
        weightSum += w;
        valueSum += w * p.score;
      }
      if (!weightSum) continue;
      const value = valueSum / weightSum;
      const color = colorForScore(value);
      if (!color) continue;
      offCtx.fillStyle = color;
      offCtx.globalAlpha = Math.min(0.85, 0.35 + value / 8);
      offCtx.fillRect(x, y, 1, 1);
    }
  }
  ctx.imageSmoothingEnabled = true;
  ctx.filter = "blur(6px)";
  ctx.drawImage(off, 0, 0, size.x, size.y);
  ctx.filter = "none";
}

function renderPoints() {
  pointsLayer.clearLayers();
  for (const p of dataPoints) {
    const marker = L.circleMarker([p.lat, p.lon], {
      radius: 5 + Math.min(11, p.median * 1.4),
      color: "#0b1220",
      weight: 1,
      fillColor: AGREEMENT_COLORS[Math.min(p.agreement, MODELS.length)],
      fillOpacity: 0.9,
    });
    marker.on("click", () => selectPoint(p, true));
    marker.addTo(pointsLayer);
  }
  if (mode === "points") pointsLayer.addTo(map);
  else map.removeLayer(pointsLayer);
}

function fmt(v) {
  return v === null || v === undefined ? "—" : v.toFixed(1);
}

function selectPoint(p, moveMap) {
  if (selectedMarker) map.removeLayer(selectedMarker);
  selectedMarker = L.circleMarker([p.lat, p.lon], {
    radius: 14, color: "#ffffff", weight: 2.5, fillOpacity: 0,
  }).addTo(map);
  if (moveMap) map.panTo([p.lat, p.lon]);

  document.getElementById("details").hidden = false;
  document.getElementById("details-title").textContent = p.place;
  document.getElementById("details-summary").textContent =
    `الاتفاق: ${p.agreement} من ${p.reporting} نماذج تتوقع ${RAIN_THRESHOLD_MM} مم أو أكثر — ` +
    `الوسيط ${fmt(p.median)} مم، وأعلى نموذج ${fmt(p.max)} مم خلال 3 أيام.`;
  const dayLabels = p.dates.map((d) =>
    new Date(d + "T00:00:00").toLocaleDateString("ar-OM", { weekday: "short", day: "numeric", month: "numeric" })
  );
  document.getElementById("details-days-head").textContent =
    "لكل يوم (مم)" + (dayLabels.length ? ": " + dayLabels.join("، ") : "");
  document.getElementById("details-body").innerHTML = p.perModel
    .map((m) =>
      `<tr><td>${m.model.name}</td><td><strong>${fmt(m.total)}</strong></td>` +
      m.days.map((d) => `<td>${fmt(d)}</td>`).join("") + "</tr>"
    )
    .join("");
  document.getElementById("details").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

map.on("click", (event) => {
  if (!dataPoints.length) return;
  let best = null;
  let bestDist = Infinity;
  for (const p of dataPoints) {
    const d = (p.lat - event.latlng.lat) ** 2 + (p.lon - event.latlng.lng) ** 2;
    if (d < bestDist) { bestDist = d; best = p; }
  }
  if (best) selectPoint(best, false);
});
map.on("move zoom resize", drawClouds);

function renderLegend() {
  const legend = document.getElementById("legend");
  if (mode === "clouds") {
    legend.innerHTML =
      "<span>قيمة الاتفاق المرجّحة:</span>" +
      [...SCALE].reverse()
        .map((s) => `<span><span class="swatch" style="background:${s.color}"></span>${s.label}</span>`)
        .join("");
  } else {
    legend.innerHTML =
      "<span>نماذج متفقة على المطر:</span>" +
      AGREEMENT_COLORS.map(
        (c, i) => `<span><span class="swatch" style="background:${c}"></span>${i} من ${MODELS.length}</span>`
      ).join("");
  }
}

function setMode(next) {
  mode = next;
  document.getElementById("btn-clouds").classList.toggle("active", mode === "clouds");
  document.getElementById("btn-points").classList.toggle("active", mode === "points");
  renderPoints();
  drawClouds();
  renderLegend();
}
document.getElementById("btn-clouds").addEventListener("click", () => setMode("clouds"));
document.getElementById("btn-points").addEventListener("click", () => setMode("points"));
document.getElementById("details-close").addEventListener("click", () => {
  document.getElementById("details").hidden = true;
  if (selectedMarker) map.removeLayer(selectedMarker);
});

function renderRanking() {
  const ranked = [...dataPoints]
    .sort((a, b) => b.agreement - a.agreement || b.median - a.median || b.max - a.max)
    .slice(0, 10);
  const seen = new Set();
  const items = [];
  for (const p of ranked) {
    if (seen.has(p.place)) continue;
    seen.add(p.place);
    items.push(p);
  }
  document.getElementById("ranking").innerHTML = items
    .map(
      (p, i) =>
        `<li><button type="button" data-rank="${i}">${p.place}</button> ` +
        `<span class="badge">اتفاق ${p.agreement}/${p.reporting} — وسيط ${fmt(p.median)} مم</span></li>`
    )
    .join("");
  document.querySelectorAll("#ranking button").forEach((btn) => {
    btn.addEventListener("click", () => selectPoint(items[Number(btn.dataset.rank)], true));
  });
}

async function load() {
  const errorBox = document.getElementById("error");
  errorBox.hidden = true;
  document.getElementById("updated").textContent = "جارٍ جلب البيانات…";
  try {
    dataPoints = await fetchRain(buildGrid());
    renderPoints();
    drawClouds();
    renderLegend();
    renderRanking();
    const now = new Date().toLocaleString("ar-OM", {
      timeZone: "Asia/Muscat", dateStyle: "medium", timeStyle: "short",
    });
    const wet = dataPoints.filter((p) => p.agreement > 0).length;
    document.getElementById("updated").textContent =
      `آخر تحديث: ${now} (بتوقيت مسقط) — ${dataPoints.length} نقطة × ${MODELS.length} نماذج` +
      (wet ? ` — ${wet} نقطة فيها اتفاق على مطر` : " — النماذج جافة حاليًا في كل النقاط");
  } catch (err) {
    document.getElementById("updated").textContent = "تعذّر جلب البيانات.";
    errorBox.hidden = false;
    errorBox.textContent =
      "حدث خطأ أثناء جلب بيانات Open-Meteo (" + err.message + "). جرّب زر التحديث بعد قليل.";
  }
}

document.getElementById("refresh").addEventListener("click", load);
load();
