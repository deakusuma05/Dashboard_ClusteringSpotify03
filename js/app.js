/**
 * Spotify Indonesia Analytics Dashboard - App Logic
 * Kelompok 3 Final Project Data Mining
 */

// ============================================================================
// 1. STATE MANAGEMENT & METADATA
// ============================================================================
const state = {
  data: null,
  filteredSongs: [],
  allArtists: [],
  filteredArtists: [],
  artistPage: 1,
  artistPageSize: 30,
  artistSearchQuery: '',
  artistClusterFilter: 'all',
  artistSortBy: 'songs_desc',
  selectedArtistName: null,
  currentPage: 1,
  pageSize: 50,
  activeFilterCluster: 'all',
  activeScatterCluster: 'all',
  activeEdaSegment: 'all',
  edaTop10Metric: 'top10',
  activeModelAlgo: 'all',
  searchQuery: '',
  sortBy: 'weeks_desc',
  selectedSong: null,
  selectedCluster: null,
  charts: {},
  player: {
    audio: null,
    isPlaying: false,
    isLoading: false,
    shuffle: false,
    repeat: false,
    volume: 0.8,
    isMuted: false,
    progress: 0, // 0 to 100
    durationSec: 30,
    loadedTrackKey: null,
    requestSeq: 0,
    previewCache: new Map()
  }
};

const CLUSTER_META = {
  0: {
    id: 0,
    code: 'C0',
    name: 'Moderate Catalog Gold',
    subtitle: 'Lagu papan tengah yang awet diputar dalam jangka panjang',
    badgeClass: 'badge-cluster-0',
    accentText: 'text-blue-500',
    accentBg: 'bg-blue-500',
    gradient: 'from-blue-950 via-slate-900 to-indigo-950',
    borderGlow: 'border-blue-500/30',
    strategy:
      'Dorong masuk ke playlist harian atau pengantar kerja/santai (seperti Chill, Acoustic, Lofi) supaya jumlah putarannya tetap stabil setiap bulan. Momen nostalgia atau tren musiman juga efektif untuk mengangkat ulang lagu di kelompok ini.'
  },
  1: {
    id: 1,
    code: 'C1',
    name: 'Chart Dominators',
    subtitle: 'Lagu hits besar yang rutin menghuni Top 10 dan bertahan lama',
    badgeClass: 'badge-cluster-1',
    accentText: 'text-emerald-500',
    accentBg: 'bg-emerald-500',
    gradient: 'from-emerald-950 via-slate-900 to-emerald-900',
    borderGlow: 'border-emerald-500/30',
    strategy:
      'Maksimalkan momentum lewat promo lintas kanal—mulai dari konser, kerja sama brand, hingga penempatan di urutan teratas playlist editorial Spotify Indonesia untuk menjaring pendengar baru.'
  },
  2: {
    id: 2,
    code: 'C2',
    name: 'Viral Transient',
    subtitle: 'Lagu berumur singkat yang cepat naik karena tren lalu turun',
    badgeClass: 'badge-cluster-2',
    accentText: 'text-amber-500',
    accentBg: 'bg-amber-500',
    gradient: 'from-amber-950 via-neutral-900 to-orange-950',
    borderGlow: 'border-amber-500/30',
    strategy:
      'Saat lagu mulai ramai di media sosial, cepat susul dengan konten pendukung seperti versi akustik, remix, atau sesi live agar masa tayangnya di chart lebih panjang dan pendengar mau mengikuti rilisan berikutnya.'
  }
};

// ============================================================================
// 2. HELPERS
// ============================================================================
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function calcMedian(numbers) {
  if (!numbers || numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function isMobileViewport() {
  return window.innerWidth < 1024;
}

function scrollToInspectorIfMobile() {
  if (isMobileViewport()) {
    const el = document.getElementById('inspector-container');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// ============================================================================
// 3. INITIALIZATION & DATA LOADING
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
});

async function initDashboard() {
  try {
    await loadDashboardData();
    buildArtistIndex();
    setupEventListeners();
    renderKPIs();
    renderEDAStats();
    renderEDASegmentExplorer();
    renderArtistDirectoryStats();
    applyArtistFilterAndSort();
    renderEvaluationTable();
    renderCharts();
    applyFilterAndSort();
    syncInitialPlayerSong();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  } catch (error) {
    console.error('Inisialisasi dashboard gagal:', error);
    const indicator = document.getElementById('track-count-indicator');
    if (indicator) {
      indicator.textContent = 'Data gagal dimuat. Jalankan folder ini lewat server lokal (mis. http://localhost:8000).';
    }
  }
}

async function loadDashboardData() {
  const paths = ['./data/dashboard_data.json', './dashboard_data.json', '../data/dashboard_data.json'];
  let loaded = false;

  for (const path of paths) {
    try {
      const response = await fetch(path, { cache: 'no-store' });
      if (response.ok) {
        state.data = await response.json();
        loaded = true;
        console.log(`[Dashboard] Berhasil memuat data dari ${path}`);
        break;
      }
    } catch (e) {
      // try next path
    }
  }

  if (!loaded || !state.data) {
    throw new Error('Gagal memuat file dashboard_data.json');
  }

  state.filteredSongs = [...(state.data.data_lagu || [])];
}

// ============================================================================
// 4. KPI & EDA DESCRIPTIVE STATS
// ============================================================================
function renderKPIs() {
  if (!state.data || !state.data.meta) return;
  const { meta } = state.data;

  const elTotalLagu = document.getElementById('kpi-total-lagu');
  const elTotalArtis = document.getElementById('kpi-total-artis');
  const elModel = document.getElementById('kpi-model-terpilih');
  const elModelMetrics = document.getElementById('kpi-model-metrics');
  const elJumlahKlaster = document.getElementById('kpi-jumlah-klaster');

  if (elTotalLagu) elTotalLagu.textContent = Number(meta.total_lagu).toLocaleString('id-ID');
  if (elTotalArtis) elTotalArtis.textContent = Number(meta.total_artis).toLocaleString('id-ID');
  if (elModel) elModel.textContent = meta.model_terpilih || 'K-Means (k=3)';
  if (elModelMetrics) {
    elModelMetrics.textContent = `Silh: ${Number(meta.silhouette_terbaik).toFixed(4)} • DBI: ${Number(meta.dbi_terbaik).toFixed(3)}`;
  }
  if (elJumlahKlaster) elJumlahKlaster.textContent = `${meta.jumlah_klaster || 3} Segmen`;
}

function renderEDAStats() {
  const songs = state.data?.data_lagu;
  if (!songs || songs.length === 0) return;

  const weeksArr = songs.map(s => Number(s.Weeks_on_Chart) || 0);
  const peakArr = songs.map(s => Number(s.Peak_Rank) || 200);
  const top10Arr = songs.map(s => Number(s.Top10_Share) || 0);

  const medianWeeks = calcMedian(weeksArr);
  const meanWeeks = weeksArr.reduce((a, b) => a + b, 0) / weeksArr.length;
  const maxWeeks = Math.max(...weeksArr);

  const medianPeak = calcMedian(peakArr);
  const meanPeak = peakArr.reduce((a, b) => a + b, 0) / peakArr.length;

  const meanTop10Pct = (top10Arr.reduce((a, b) => a + b, 0) / top10Arr.length) * 100;
  const nonDominatorPct = (songs.filter(s => s.Cluster !== 1).length / songs.length) * 100;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('eda-weeks-median', medianWeeks.toFixed(1));
  setTxt('eda-weeks-mean', meanWeeks.toFixed(1));
  setTxt('eda-weeks-max', Math.round(maxWeeks).toLocaleString('id-ID'));
  setTxt('eda-peak-median', `#${Math.round(medianPeak)}`);
  setTxt('eda-peak-mean', `#${meanPeak.toFixed(1)}`);
  setTxt('eda-top10-mean', `${meanTop10Pct.toFixed(1)}%`);
  setTxt('eda-top10-zero-pct', `${nonDominatorPct.toFixed(1)}%`);
}

// ============================================================================
// 5. TAB 2: EVALUATION TABLE (DYNAMIC FROM JSON + FILTER PILLS)
// ============================================================================
function renderEvaluationTable() {
  const tbody = document.getElementById('tbody-evaluasi-model');
  const models = state.data?.evaluasi_model;
  if (!tbody || !models) return;

  const filtered = models.filter(m => {
    if (state.activeModelAlgo === 'all') return true;
    if (state.activeModelAlgo === 'K-Means') return m.Algoritma === 'K-Means';
    return m.Algoritma === 'Agglomerative' && m.Metode_Tautan_atau_Init === state.activeModelAlgo;
  });

  tbody.innerHTML = '';

  filtered.forEach(m => {
    const isSelectedModel = m.Algoritma === 'K-Means' && m.Jumlah_Klaster_k === 3;
    const isWardRunnerUp = m.Algoritma === 'Agglomerative' && m.Metode_Tautan_atau_Init === 'ward' && m.Jumlah_Klaster_k === 3;
    const isUnbalanced = m.Metode_Tautan_atau_Init === 'complete' || m.Metode_Tautan_atau_Init === 'average';

    let statusBadge = `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-500/10 text-[var(--text-muted)]">Kandidat</span>`;
    if (isSelectedModel) {
      statusBadge = `<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-black font-extrabold whitespace-nowrap">Terpilih</span>`;
    } else if (isWardRunnerUp) {
      statusBadge = `<span class="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold whitespace-nowrap">Runner-Up</span>`;
    } else if (isUnbalanced) {
      statusBadge = `<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-semibold whitespace-nowrap">Timpang (Outlier)</span>`;
    } else if (m.Jumlah_Klaster_k === 2 && m.Algoritma === 'K-Means') {
      statusBadge = `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-500/10 text-[var(--text-muted)]">Baseline</span>`;
    }

    const inertiaText = m.Inertia !== null && m.Inertia !== undefined
      ? Number(m.Inertia).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '—';

    const tr = document.createElement('tr');
    if (isSelectedModel) tr.className = 'selected-row font-medium';

    tr.innerHTML = `
      <td class="${isSelectedModel ? 'font-bold text-emerald-500' : 'font-medium'} whitespace-nowrap">
        <span class="inline-flex items-center gap-1.5">
          ${isSelectedModel ? '<i data-lucide="award" class="w-3.5 h-3.5"></i>' : ''}
          ${escapeHtml(m.Algoritma)}
        </span>
      </td>
      <td class="font-mono text-xs">${escapeHtml(m.Metode_Tautan_atau_Init)}</td>
      <td class="whitespace-nowrap">
        <span class="${isSelectedModel ? 'px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-bold' : 'font-mono text-xs'}">k = ${m.Jumlah_Klaster_k}</span>
      </td>
      <td class="font-mono text-xs">${inertiaText}</td>
      <td class="font-mono text-xs ${isSelectedModel ? 'font-bold text-emerald-500' : ''}">${Number(m.Silhouette_Score).toFixed(4)}</td>
      <td class="font-mono text-xs ${isSelectedModel ? 'font-bold text-emerald-500' : ''}">${Number(m.Davies_Bouldin_Index).toFixed(4)}</td>
      <td class="text-[11px] font-mono text-[var(--text-secondary)] max-w-[200px] truncate" title="${escapeHtml(m.Distribusi_Anggota_Klaster)}">
        ${escapeHtml(m.Distribusi_Anggota_Klaster)}
      </td>
      <td>${statusBadge}</td>
    `;

    tbody.appendChild(tr);
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ============================================================================
// 6. CHARTS RENDERING (Chart.js)
// ============================================================================
function renderCharts() {
  if (!state.data) return;
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#A1A1AA' : '#64748B';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';

  renderEDACompositionChart(textColor);
  renderEDAMetricChart(textColor, gridColor);
  renderEDATopArtistsChart(textColor, gridColor);
  renderElbowChart(textColor, gridColor);
  renderSilhouetteChart(textColor, gridColor);
  renderPCAScatterChart(textColor, gridColor);
}

// ============================================================================
// 6B. TAB 1: DETAIL PER SEGMENTASI (TOP 10 LAGU & TOP 10 ARTIS)
// ============================================================================
function getEdaSegmentSongs() {
  const songs = state.data?.data_lagu || [];
  if (state.activeEdaSegment === 'all') return songs;
  const cId = Number(state.activeEdaSegment);
  return songs.filter(s => s.Cluster === cId);
}

function getEdaTopArtistsData(songs) {
  const artistMap = new Map();
  for (const s of songs) {
    const name = s.Artist || 'Tidak Diketahui';
    if (!artistMap.has(name)) {
      artistMap.set(name, {
        artist: name,
        count: 0,
        bestPeak: 200,
        maxWeeks: 0,
        totalWeeks: 0,
        top10Count: 0
      });
    }
    const entry = artistMap.get(name);
    entry.count += 1;
    if (s.Peak_Rank < entry.bestPeak) entry.bestPeak = s.Peak_Rank;
    if (s.Weeks_on_Chart > entry.maxWeeks) entry.maxWeeks = s.Weeks_on_Chart;
    entry.totalWeeks += Number(s.Weeks_on_Chart) || 0;
    if (Number(s.Top10_Share) > 0) entry.top10Count += 1;
  }

  return Array.from(artistMap.values())
    .sort((a, b) => (b.count - a.count) || (a.bestPeak - b.bestPeak) || (b.totalWeeks - a.totalWeeks))
    .slice(0, 10);
}

function openArtistInTracklist(artistName) {
  const searchInput = document.getElementById('search-input');
  const filterSelect = document.getElementById('filter-cluster-select');
  state.searchQuery = artistName;
  state.activeFilterCluster = state.activeEdaSegment;

  if (searchInput) searchInput.value = artistName;
  if (filterSelect) filterSelect.value = state.activeEdaSegment;

  applyFilterAndSort();
  if (typeof window.switchTab === 'function') window.switchTab('lagu');
}

function selectEdaSegment(segValue) {
  state.activeEdaSegment = String(segValue);
  document.querySelectorAll('.eda-seg-btn').forEach(b => {
    b.classList.toggle('filter-pill-active', b.getAttribute('data-seg') === state.activeEdaSegment);
  });

  // Auto-pilih urutan paling relevan jika user pindah ke Klaster 2 (Top 10 Share = 0%)
  const metricSel = document.getElementById('eda-top10-metric');
  if (state.activeEdaSegment === '2' && state.edaTop10Metric === 'top10') {
    state.edaTop10Metric = 'peak';
    if (metricSel) metricSel.value = 'peak';
  } else if (state.activeEdaSegment === '1') {
    state.edaTop10Metric = 'top10';
    if (metricSel) metricSel.value = 'top10';
  }

  renderEDASegmentExplorer();
}

function renderEDASegmentExplorer() {
  if (!state.data?.data_lagu) return;
  const allSongs = state.data.data_lagu;
  const segSongs = getEdaSegmentSongs();
  const totalAll = allSongs.length || 3900;

  const segLabel = state.activeEdaSegment === 'all'
    ? 'Semua Segmen'
    : `Klaster ${state.activeEdaSegment}: ${CLUSTER_META[Number(state.activeEdaSegment)]?.name || ''}`;

  // 1. Update 4 Summary Mini Cards
  const uniqueArtists = new Set(segSongs.map(s => s.Artist)).size;
  const weeksArr = segSongs.map(s => Number(s.Weeks_on_Chart) || 0);
  const peakArr = segSongs.map(s => Number(s.Peak_Rank) || 200);
  const top10Arr = segSongs.map(s => Number(s.Top10_Share) || 0);

  const medW = calcMedian(weeksArr);
  const meanW = weeksArr.length ? weeksArr.reduce((a, b) => a + b, 0) / weeksArr.length : 0;
  const maxW = weeksArr.length ? Math.max(...weeksArr) : 0;
  const medP = calcMedian(peakArr);
  const meanT10 = top10Arr.length ? (top10Arr.reduce((a, b) => a + b, 0) / top10Arr.length) * 100 : 0;
  const top10Count = segSongs.filter(s => Number(s.Top10_Share) > 0).length;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('eda-seg-songs', segSongs.length.toLocaleString('id-ID'));
  setTxt('eda-seg-pct', `${((segSongs.length / totalAll) * 100).toFixed(1)}% dari total data`);
  setTxt('eda-seg-artists', uniqueArtists.toLocaleString('id-ID'));
  setTxt('eda-seg-weeks', `${medW.toFixed(0)} / ${meanW.toFixed(1)} mg`);
  setTxt('eda-seg-weeks-max', `Terlama: ${maxW} minggu`);
  setTxt('eda-seg-peak-top10', `#${Math.round(medP)} • ${meanT10.toFixed(1)}%`);
  setTxt('eda-seg-top10-count', `Pernah Top 10: ${top10Count.toLocaleString('id-ID')} lagu`);
  setTxt('eda-top10-songs-title', `Top 10 Lagu — ${segLabel}`);
  setTxt('eda-top10-artists-title', `Top 10 Artis — ${segLabel}`);

  // 2. Render Top 10 Songs List
  const sortedSongs = [...segSongs].sort((a, b) => {
    if (state.edaTop10Metric === 'weeks') {
      return (b.Weeks_on_Chart - a.Weeks_on_Chart) || (a.Peak_Rank - b.Peak_Rank);
    }
    if (state.edaTop10Metric === 'peak') {
      return (a.Peak_Rank - b.Peak_Rank) || (b.Top10_Share - a.Top10_Share) || (b.Weeks_on_Chart - a.Weeks_on_Chart);
    }
    // Default: top10 share tertinggi -> peak terbaik -> weeks terlama
    return (b.Top10_Share - a.Top10_Share) || (a.Peak_Rank - b.Peak_Rank) || (b.Weeks_on_Chart - a.Weeks_on_Chart);
  }).slice(0, 10);

  const songsListEl = document.getElementById('eda-top10-songs-list');
  if (songsListEl) {
    songsListEl.innerHTML = '';
    sortedSongs.forEach((song, idx) => {
      const rank = idx + 1;
      const cInfo = CLUSTER_META[song.Cluster] || CLUSTER_META[0];
      const safeTitle = escapeHtml(song.Title);
      const safeArtist = escapeHtml(song.Artist);

      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-emerald-500/50 hover:bg-[var(--bg-card-hover)] transition-all cursor-pointer';
      row.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <span class="w-5 text-center font-mono text-xs font-extrabold ${rank <= 3 ? 'text-emerald-500' : 'text-[var(--text-muted)]'} shrink-0">${rank}</span>
          <button type="button" class="eda-song-play-btn w-7 h-7 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-black flex items-center justify-center shrink-0 transition-colors cursor-pointer" title="Putar Preview 30 Detik">
            <i data-lucide="play" class="w-3.5 h-3.5 fill-current"></i>
          </button>
          <div class="min-w-0 flex-1">
            <div class="text-xs sm:text-sm font-bold truncate" title="${safeTitle}">${safeTitle}</div>
            <div class="text-[11px] text-[var(--text-secondary)] truncate flex items-center gap-1.5">
              <span class="truncate">${safeArtist}</span>
              ${state.activeEdaSegment === 'all' ? `<span class="${cInfo.badgeClass} text-[10px] px-1.5 py-0 rounded-full shrink-0">${cInfo.code}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="text-right font-mono text-[11px] shrink-0 leading-tight">
          <div class="font-bold ${cInfo.accentText}">#${song.Peak_Rank} • ${(song.Top10_Share * 100).toFixed(0)}%</div>
          <div class="text-[var(--text-muted)]">${song.Weeks_on_Chart} mg</div>
        </div>
      `;

      row.querySelector('.eda-song-play-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        inspectSong(song);
        playSongPreview(song);
      });

      row.addEventListener('click', () => {
        inspectSong(song);
        scrollToInspectorIfMobile();
      });

      songsListEl.appendChild(row);
    });
  }

  // 3. Render Top 10 Artists Interactive Cards
  const topArtists = getEdaTopArtistsData(segSongs);
  const artistsListEl = document.getElementById('eda-top10-artists-list');
  if (artistsListEl) {
    artistsListEl.innerHTML = '';
    topArtists.forEach((item, idx) => {
      const rank = idx + 1;
      const safeName = escapeHtml(item.artist);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-purple-500/60 hover:bg-purple-500/5 transition-all text-left cursor-pointer';
      card.title = `Klik untuk melihat profil & lagu ${item.artist} di Panel Detail`;
      card.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-5 h-5 rounded-full ${rank <= 3 ? 'bg-purple-500/20 text-purple-400' : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'} font-mono text-[11px] font-bold flex items-center justify-center shrink-0">${rank}</span>
          <div class="min-w-0">
            <div class="text-xs font-bold truncate" title="${safeName}">${safeName}</div>
            <div class="text-[10px] text-[var(--text-muted)] truncate">Peak #${item.bestPeak} • Maks ${item.maxWeeks} mg</div>
          </div>
        </div>
        <span class="text-xs font-extrabold font-mono text-emerald-500 shrink-0">${item.count} lagu</span>
      `;
      card.addEventListener('click', () => {
        inspectArtist(item.artist);
        scrollToInspectorIfMobile();
      });
      artistsListEl.appendChild(card);
    });
  }

  // 4. Render Horizontal Bar Chart for Top 10 Artists
  const isDark = document.documentElement.classList.contains('dark');
  renderEDATopArtistsChart(isDark ? '#A1A1AA' : '#64748B', isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)');

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function renderEDATopArtistsChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-eda-top-artists');
  if (!ctx || !state.data?.data_lagu) return;

  const segSongs = getEdaSegmentSongs();
  const topArtists = getEdaTopArtistsData(segSongs);
  const labels = topArtists.map(a => (a.artist.length > 18 ? a.artist.slice(0, 17) + '…' : a.artist));
  const counts = topArtists.map(a => a.count);

  const barColors = {
    all: 'rgba(139, 92, 246, 0.85)',
    0: 'rgba(59, 130, 246, 0.85)',
    1: 'rgba(16, 185, 129, 0.85)',
    2: 'rgba(245, 158, 11, 0.85)'
  };
  const activeColor = barColors[state.activeEdaSegment] || barColors.all;

  if (state.charts.edaTopArtists) state.charts.edaTopArtists.destroy();

  state.charts.edaTopArtists = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Jumlah Lagu',
        data: counts,
        backgroundColor: activeColor,
        borderRadius: 6,
        maxBarThickness: 18
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const picked = topArtists[elements[0].index];
          if (picked?.artist) {
            inspectArtist(picked.artist);
            scrollToInspectorIfMobile();
          }
        }
      },
      onHover: (evt, elements) => {
        if (evt.native?.target) {
          evt.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => topArtists[items[0].dataIndex]?.artist || '',
            label: (c) => {
              const a = topArtists[c.dataIndex];
              return ` ${a.count} lagu (Peak terbaik #${a.bestPeak}, maks ${a.maxWeeks} mg)`;
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { color: textColor, font: { size: 10 }, precision: 0 },
          grid: { color: gridColor }
        },
        y: {
          ticks: { color: textColor, font: { size: 10, weight: '600' } },
          grid: { display: false }
        }
      }
    }
  });
}

function resizeAllCharts() {
  Object.values(state.charts).forEach(chart => {
    if (chart && typeof chart.resize === 'function') {
      chart.resize();
    }
  });
}

// EDA Donut Chart: Komposisi Klaster (Clickable -> inspectCluster)
function renderEDACompositionChart(textColor) {
  const ctx = document.getElementById('chart-eda-distribusi');
  if (!ctx || !state.data.profil_klaster) return;

  const prof = state.data.profil_klaster;
  const labels = prof.map(p => p.Nama_Segmen);
  const counts = prof.map(p => p.Jumlah_Lagu);
  const totalSongs = counts.reduce((a, b) => a + b, 0) || 3900;

  if (state.charts.edaDist) state.charts.edaDist.destroy();

  state.charts.edaDist = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: ['#3B82F6', '#10B981', '#F59E0B'],
        borderWidth: 2,
        borderColor: document.documentElement.classList.contains('dark') ? '#141415' : '#FFFFFF',
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const clusterIndex = prof[elements[0].index]?.Cluster;
          if (clusterIndex !== undefined) {
            selectEdaSegment(clusterIndex);
            inspectCluster(clusterIndex);
            scrollToInspectorIfMobile();
          }
        }
      },
      onHover: (evt, elements) => {
        if (evt.native?.target) {
          evt.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 12 }
        },
        tooltip: {
          callbacks: {
            label: (c) => ` ${c.label}: ${Number(c.raw).toLocaleString('id-ID')} lagu (${((c.raw / totalSongs) * 100).toFixed(2)}%)`
          }
        }
      },
      cutout: '66%'
    }
  });
}

// EDA Bar Chart: Profil Metrik per Klaster (Clickable -> inspectCluster)
function renderEDAMetricChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-eda-fitur');
  if (!ctx || !state.data.profil_klaster) return;

  const prof = state.data.profil_klaster;
  const labels = ['Klaster 0 (Moderate)', 'Klaster 1 (Dominators)', 'Klaster 2 (Viral)'];
  const weeks = prof.map(p => p.Median_Weeks);
  const peak = prof.map(p => p.Median_Peak);

  if (state.charts.edaMetric) state.charts.edaMetric.destroy();

  state.charts.edaMetric = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Median Weeks (Minggu)',
          data: weeks,
          backgroundColor: '#10B981',
          borderRadius: 6
        },
        {
          label: 'Median Peak Rank (Posisi)',
          data: peak,
          backgroundColor: '#3B82F6',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const clusterIndex = prof[elements[0].index]?.Cluster;
          if (clusterIndex !== undefined) {
            selectEdaSegment(clusterIndex);
            inspectCluster(clusterIndex);
            scrollToInspectorIfMobile();
          }
        }
      },
      onHover: (evt, elements) => {
        if (evt.native?.target) {
          evt.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 } }
        }
      },
      scales: {
        x: { ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } }
      }
    }
  });
}

// Elbow Method (Inertia vs k)
function renderElbowChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-elbow-curve');
  if (!ctx || !state.data.evaluasi_model) return;

  const kmeansData = state.data.evaluasi_model.filter(
    m => m.Algoritma === 'K-Means' && m.Inertia !== null && m.Inertia !== undefined
  );
  const labels = kmeansData.map(m => `k=${m.Jumlah_Klaster_k}`);
  const inertia = kmeansData.map(m => m.Inertia);

  if (state.charts.elbow) state.charts.elbow.destroy();

  state.charts.elbow = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Inertia (WCSS)',
        data: inertia,
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        tension: 0.35,
        fill: true,
        pointRadius: labels.map(l => (l === 'k=3' ? 8 : 4)),
        pointBackgroundColor: labels.map(l => (l === 'k=3' ? '#10B981' : '#3B82F6')),
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } }
      }
    }
  });
}

// Silhouette Score Curve: K-Means vs Agglomerative (Ward)
function renderSilhouetteChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-silhouette-curve');
  if (!ctx || !state.data.evaluasi_model) return;

  const kmeansData = state.data.evaluasi_model.filter(m => m.Algoritma === 'K-Means');
  const wardData = state.data.evaluasi_model.filter(
    m => m.Algoritma === 'Agglomerative' && m.Metode_Tautan_atau_Init === 'ward'
  );

  const labels = kmeansData.map(m => `k=${m.Jumlah_Klaster_k}`);
  const kmeansSilh = kmeansData.map(m => m.Silhouette_Score);
  const wardSilh = labels.map((_, idx) => wardData[idx]?.Silhouette_Score ?? null);

  if (state.charts.silh) state.charts.silh.destroy();

  state.charts.silh = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'K-Means (k-means++)',
          data: kmeansSilh,
          borderColor: '#10B981',
          backgroundColor: 'rgba(16, 185, 129, 0.12)',
          tension: 0.35,
          fill: true,
          pointRadius: labels.map(l => (l === 'k=3' ? 8 : 4)),
          pointBackgroundColor: '#10B981',
          pointBorderWidth: 2
        },
        {
          label: 'Agglomerative (Ward)',
          data: wardSilh,
          borderColor: '#3B82F6',
          backgroundColor: 'transparent',
          borderDash: [5, 4],
          tension: 0.35,
          fill: false,
          pointRadius: labels.map(l => (l === 'k=3' ? 6 : 3.5)),
          pointBackgroundColor: '#3B82F6',
          pointBorderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, boxWidth: 12 }
        }
      },
      scales: {
        x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } }
      }
    }
  });
}

// 2D PCA Scatter Plot (Filterable by activeScatterCluster)
function renderPCAScatterChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-pca-scatter');
  if (!ctx || !state.data.data_lagu) return;

  const songs = state.data.data_lagu;

  // Keep 100% of Cluster 1 (261 songs) & stratified sample of C0/C2 for smooth interaction
  const ds0All = songs.filter(s => s.Cluster === 0);
  const ds1All = songs.filter(s => s.Cluster === 1);
  const ds2All = songs.filter(s => s.Cluster === 2);

  const step0 = state.activeScatterCluster === '0' ? 2 : 3;
  const step2 = state.activeScatterCluster === '2' ? 2 : 3;

  const ds0 = ds0All.filter((_, idx) => idx % step0 === 0).map(s => ({ x: s.PCA_1, y: s.PCA_2, raw: s }));
  const ds1 = ds1All.map(s => ({ x: s.PCA_1, y: s.PCA_2, raw: s }));
  const ds2 = ds2All.filter((_, idx) => idx % step2 === 0).map(s => ({ x: s.PCA_1, y: s.PCA_2, raw: s }));

  const allDatasets = [
    {
      clusterId: '0',
      label: 'Klaster 0: Moderate Catalog Gold',
      data: ds0,
      backgroundColor: 'rgba(59, 130, 246, 0.65)',
      pointRadius: 3.5,
      pointHoverRadius: 6
    },
    {
      clusterId: '1',
      label: 'Klaster 1: Chart Dominators',
      data: ds1,
      backgroundColor: 'rgba(16, 185, 129, 0.85)',
      pointRadius: 4.5,
      pointHoverRadius: 7.5
    },
    {
      clusterId: '2',
      label: 'Klaster 2: Viral Transient',
      data: ds2,
      backgroundColor: 'rgba(245, 158, 11, 0.65)',
      pointRadius: 3.5,
      pointHoverRadius: 6
    }
  ];

  const activeDatasets = state.activeScatterCluster === 'all'
    ? allDatasets
    : allDatasets.filter(ds => ds.clusterId === state.activeScatterCluster);

  const shownCount = activeDatasets.reduce((sum, ds) => sum + ds.data.length, 0);
  const countEl = document.getElementById('pca-point-count');
  if (countEl) {
    const scopeLabel = state.activeScatterCluster === 'all'
      ? 'Semua Segmen (100% Chart Dominators)'
      : `Filter Aktif: ${CLUSTER_META[Number(state.activeScatterCluster)]?.name}`;
    countEl.textContent = `${shownCount.toLocaleString('id-ID')} titik ditampilkan • ${scopeLabel}`;
  }

  if (state.charts.pca) state.charts.pca.destroy();

  state.charts.pca = new Chart(ctx, {
    type: 'scatter',
    data: { datasets: activeDatasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const el = elements[0];
          const point = state.charts.pca.data.datasets[el.datasetIndex].data[el.index];
          if (point && point.raw) {
            inspectSong(point.raw);
            scrollToInspectorIfMobile();
          }
        }
      },
      onHover: (evt, elements) => {
        if (evt.native?.target) {
          evt.native.target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, boxWidth: 12 }
        },
        tooltip: {
          callbacks: {
            label: (c) => {
              const item = c.raw?.raw;
              if (!item) return '';
              return ` ${item.Title} - ${item.Artist} (Peak #${item.Peak_Rank}, ${item.Weeks_on_Chart} mg)`;
            }
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Principal Component 1 (PCA 1)', color: textColor, font: { size: 11 } },
          ticks: { color: textColor, font: { size: 10 } },
          grid: { color: gridColor }
        },
        y: {
          title: { display: true, text: 'Principal Component 2 (PCA 2)', color: textColor, font: { size: 11 } },
          ticks: { color: textColor, font: { size: 10 } },
          grid: { color: gridColor }
        }
      }
    }
  });
}

// ============================================================================
// 7. TAB 4: FILTERING, SORTING, & TRACKLIST TABLE
// ============================================================================
function updateFilterToolbarUI() {
  const btnClearSearch = document.getElementById('btn-clear-search');
  const btnResetFilters = document.getElementById('btn-reset-filters');

  if (btnClearSearch) {
    btnClearSearch.classList.toggle('hidden', state.searchQuery.trim() === '');
  }

  const hasActiveFilter =
    state.searchQuery.trim() !== '' ||
    state.activeFilterCluster !== 'all' ||
    state.sortBy !== 'weeks_desc';

  if (btnResetFilters) {
    btnResetFilters.classList.toggle('hidden', !hasActiveFilter);
  }

  // Update column header sort indicators
  document.querySelectorAll('.sortable-th').forEach(th => {
    const col = th.getAttribute('data-sort-col');
    const indicator = th.querySelector('.sort-indicator');
    if (!indicator) return;

    if (state.sortBy.startsWith(col + '_')) {
      const dir = state.sortBy.endsWith('_asc') ? '↑' : '↓';
      indicator.textContent = dir;
      indicator.className = 'sort-indicator text-emerald-500 font-bold';
    } else {
      indicator.textContent = '↕';
      indicator.className = 'sort-indicator opacity-40';
    }
  });
}

function applyFilterAndSort() {
  if (!state.data || !state.data.data_lagu) return;
  let result = [...state.data.data_lagu];

  // Cluster filter
  if (state.activeFilterCluster !== 'all') {
    const cId = parseInt(state.activeFilterCluster, 10);
    result = result.filter(song => song.Cluster === cId);
  }

  // Search filter (Title or Artist)
  if (state.searchQuery.trim() !== '') {
    const q = state.searchQuery.toLowerCase().trim();
    result = result.filter(
      song =>
        (song.Title && String(song.Title).toLowerCase().includes(q)) ||
        (song.Artist && String(song.Artist).toLowerCase().includes(q))
    );
  }

  // Sorting
  result.sort((a, b) => {
    switch (state.sortBy) {
      case 'weeks_desc':
        return (b.Weeks_on_Chart || 0) - (a.Weeks_on_Chart || 0);
      case 'weeks_asc':
        return (a.Weeks_on_Chart || 0) - (b.Weeks_on_Chart || 0);
      case 'peak_asc':
        return (a.Peak_Rank || 200) - (b.Peak_Rank || 200);
      case 'peak_desc':
        return (b.Peak_Rank || 200) - (a.Peak_Rank || 200);
      case 'top10_desc':
        return (b.Top10_Share || 0) - (a.Top10_Share || 0);
      case 'top10_asc':
        return (a.Top10_Share || 0) - (b.Top10_Share || 0);
      case 'title_asc':
        return String(a.Title || '').localeCompare(String(b.Title || ''));
      case 'title_desc':
        return String(b.Title || '').localeCompare(String(a.Title || ''));
      default:
        return 0;
    }
  });

  state.filteredSongs = result;
  state.currentPage = 1;
  updateFilterToolbarUI();
  renderTracklistTable();
}

function resetAllTrackFilters() {
  state.searchQuery = '';
  state.activeFilterCluster = 'all';
  state.sortBy = 'weeks_desc';

  const searchInput = document.getElementById('search-input');
  const filterSelect = document.getElementById('filter-cluster-select');
  const sortSelect = document.getElementById('sort-select');

  if (searchInput) searchInput.value = '';
  if (filterSelect) filterSelect.value = 'all';
  if (sortSelect) sortSelect.value = 'weeks_desc';

  applyFilterAndSort();
}

function renderTracklistTable() {
  const tbody = document.getElementById('tbody-tracklist');
  const countIndicator = document.getElementById('track-count-indicator');
  const pageInfo = document.getElementById('page-info');
  const btnPrev = document.getElementById('btn-prev-page');
  const btnNext = document.getElementById('btn-next-page');

  if (!tbody) return;

  const total = state.filteredSongs.length;
  const totalPages = Math.ceil(total / state.pageSize) || 1;
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const startIdx = (state.currentPage - 1) * state.pageSize;
  const endIdx = Math.min(startIdx + state.pageSize, total);
  const pageData = state.filteredSongs.slice(startIdx, endIdx);

  if (countIndicator) {
    if (total === 0) {
      countIndicator.textContent = 'Menampilkan 0 dari 0 lagu';
    } else {
      countIndicator.textContent = `Menampilkan ${startIdx + 1}–${endIdx} dari ${total.toLocaleString('id-ID')} lagu`;
    }
  }
  if (pageInfo) {
    pageInfo.textContent = `Halaman ${total === 0 ? 0 : state.currentPage} dari ${total === 0 ? 0 : totalPages}`;
  }
  if (btnPrev) btnPrev.disabled = state.currentPage <= 1 || total === 0;
  if (btnNext) btnNext.disabled = state.currentPage >= totalPages || total === 0;

  tbody.innerHTML = '';

  if (pageData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-10 space-y-2">
          <div class="text-sm text-[var(--text-muted)]">Tidak ada lagu yang sesuai dengan pencarian atau filter.</div>
          <button type="button" id="btn-empty-reset" class="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-black text-xs font-semibold transition-colors cursor-pointer">
            Reset Pencarian & Filter
          </button>
        </td>
      </tr>
    `;
    const btnEmptyReset = document.getElementById('btn-empty-reset');
    if (btnEmptyReset) btnEmptyReset.addEventListener('click', resetAllTrackFilters);
    return;
  }

  pageData.forEach((song, idx) => {
    const rowNum = startIdx + idx + 1;
    const clusterClass = `badge-cluster-${song.Cluster}`;
    const peakColor = song.Peak_Rank <= 10 ? 'text-emerald-500 font-bold' : song.Peak_Rank <= 50 ? 'text-blue-500' : '';
    const safeTitle = escapeHtml(song.Title);
    const safeArtist = escapeHtml(song.Artist);
    const safeSegmen = escapeHtml(song.Nama_Segmen || `Klaster ${song.Cluster}`);

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-[var(--bg-card-hover)] transition-colors';
    tr.dataset.rowNumber = String(song.Row_Number);
    if (state.selectedSong && state.selectedSong.Row_Number === song.Row_Number) {
      tr.classList.add('selected-row');
    }

    tr.innerHTML = `
      <td class="text-center text-[var(--text-muted)] font-mono text-xs">${rowNum}</td>
      <td>
        <div class="flex items-center gap-2.5">
          <button type="button" class="btn-row-play w-8 h-8 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-black flex items-center justify-center font-bold text-xs shrink-0 transition-colors cursor-pointer" title="Putar Preview 30 Detik">
            <i data-lucide="play" class="w-3.5 h-3.5 fill-current"></i>
          </button>
          <div class="truncate max-w-[200px] sm:max-w-[280px]">
            <div class="font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate" title="${safeTitle}">${safeTitle}</div>
            <div class="text-[11px] text-[var(--text-secondary)] truncate" title="${safeArtist}">${safeArtist}</div>
          </div>
        </div>
      </td>
      <td>
        <span class="${clusterClass} text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
          ${safeSegmen}
        </span>
      </td>
      <td class="text-right font-mono text-xs font-semibold">${song.Weeks_on_Chart} Mg</td>
      <td class="text-right font-mono text-xs ${peakColor}">#${song.Peak_Rank}</td>
      <td class="text-right font-mono text-xs font-semibold">${(song.Top10_Share * 100).toFixed(1)}%</td>
      <td class="text-center">
        <button type="button" class="btn-inspect-song p-1.5 rounded-lg hover:bg-emerald-500/10 text-emerald-500 transition-colors cursor-pointer" title="Buka Profil Lengkap">
          <i data-lucide="chevron-right" class="w-4 h-4"></i>
        </button>
      </td>
    `;

    tr.querySelector('.btn-row-play')?.addEventListener('click', (e) => {
      e.stopPropagation();
      highlightSelectedRow(song.Row_Number);
      inspectSong(song);
      playSongPreview(song);
    });

    tr.addEventListener('click', () => {
      highlightSelectedRow(song.Row_Number);
      inspectSong(song);
      scrollToInspectorIfMobile();
    });

    tbody.appendChild(tr);
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function highlightSelectedRow(rowNumber) {
  document.querySelectorAll('#tbody-tracklist tr').forEach(r => {
    r.classList.toggle('selected-row', r.dataset.rowNumber === String(rowNumber));
  });
}

// ============================================================================
// 7B. TAB 5: PERSEBARAN SEMUA ARTIS (1.226 ARTIS) & ARTIST INSPECTOR
// ============================================================================
function buildArtistIndex() {
  const songs = state.data?.data_lagu || [];
  const map = new Map();

  for (const s of songs) {
    const name = s.Artist || 'Tidak Diketahui';
    if (!map.has(name)) {
      map.set(name, {
        artist: name,
        songs: [],
        totalSongs: 0,
        c0: 0,
        c1: 0,
        c2: 0,
        bestPeak: 200,
        maxWeeks: 0,
        totalWeeks: 0,
        top10Sum: 0,
        top10Songs: 0
      });
    }
    const item = map.get(name);
    item.songs.push(s);
    item.totalSongs += 1;
    if (s.Cluster === 0) item.c0 += 1;
    else if (s.Cluster === 1) item.c1 += 1;
    else if (s.Cluster === 2) item.c2 += 1;

    if (s.Peak_Rank < item.bestPeak) item.bestPeak = s.Peak_Rank;
    if (s.Weeks_on_Chart > item.maxWeeks) item.maxWeeks = s.Weeks_on_Chart;
    item.totalWeeks += Number(s.Weeks_on_Chart) || 0;
    item.top10Sum += Number(s.Top10_Share) || 0;
    if (Number(s.Top10_Share) > 0) item.top10Songs += 1;
  }

  state.allArtists = Array.from(map.values()).map(a => {
    a.songs.sort((x, y) => (x.Peak_Rank - y.Peak_Rank) || (y.Weeks_on_Chart - x.Weeks_on_Chart));
    a.clusterCount = (a.c0 > 0 ? 1 : 0) + (a.c1 > 0 ? 1 : 0) + (a.c2 > 0 ? 1 : 0);
    a.avgTop10 = a.totalSongs > 0 ? a.top10Sum / a.totalSongs : 0;
    return a;
  });
}

function renderArtistDirectoryStats() {
  const all = state.allArtists;
  const c0Count = all.filter(a => a.c0 > 0).length;
  const c1Count = all.filter(a => a.c1 > 0).length;
  const c2Count = all.filter(a => a.c2 > 0).length;
  const multiCount = all.filter(a => a.clusterCount >= 2).length;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('artist-total-badge', `${all.length.toLocaleString('id-ID')} Artis Unik`);
  setTxt('artist-stat-c0', c0Count.toLocaleString('id-ID'));
  setTxt('artist-stat-c1', c1Count.toLocaleString('id-ID'));
  setTxt('artist-stat-c2', c2Count.toLocaleString('id-ID'));
  setTxt('artist-stat-multi', multiCount.toLocaleString('id-ID'));
}

function updateArtistToolbarUI() {
  const btnClear = document.getElementById('btn-clear-artist-search');
  const btnReset = document.getElementById('btn-reset-artist-filters');

  if (btnClear) btnClear.classList.toggle('hidden', state.artistSearchQuery.trim() === '');

  const hasFilter =
    state.artistSearchQuery.trim() !== '' ||
    state.artistClusterFilter !== 'all' ||
    state.artistSortBy !== 'songs_desc';

  if (btnReset) btnReset.classList.toggle('hidden', !hasFilter);
}

function applyArtistFilterAndSort() {
  let list = [...state.allArtists];

  if (state.artistClusterFilter === '0') list = list.filter(a => a.c0 > 0);
  else if (state.artistClusterFilter === '1') list = list.filter(a => a.c1 > 0);
  else if (state.artistClusterFilter === '2') list = list.filter(a => a.c2 > 0);
  else if (state.artistClusterFilter === 'multi') list = list.filter(a => a.clusterCount >= 2);

  if (state.artistSearchQuery.trim() !== '') {
    const q = state.artistSearchQuery.toLowerCase().trim();
    list = list.filter(a => a.artist.toLowerCase().includes(q));
  }

  list.sort((a, b) => {
    switch (state.artistSortBy) {
      case 'peak_asc':
        return (a.bestPeak - b.bestPeak) || (b.totalSongs - a.totalSongs);
      case 'weeks_desc':
        return (b.maxWeeks - a.maxWeeks) || (b.totalSongs - a.totalSongs);
      case 'top10_desc':
        return (b.c1 - a.c1) || (b.avgTop10 - a.avgTop10) || (b.totalSongs - a.totalSongs);
      case 'name_asc':
        return a.artist.localeCompare(b.artist);
      case 'songs_desc':
      default:
        return (b.totalSongs - a.totalSongs) || (a.bestPeak - b.bestPeak);
    }
  });

  state.filteredArtists = list;
  state.artistPage = 1;
  updateArtistToolbarUI();
  renderArtistsTable();
}

function resetArtistFilters() {
  state.artistSearchQuery = '';
  state.artistClusterFilter = 'all';
  state.artistSortBy = 'songs_desc';

  const inp = document.getElementById('artist-search-input');
  const selC = document.getElementById('artist-cluster-filter');
  const selS = document.getElementById('artist-sort-select');
  if (inp) inp.value = '';
  if (selC) selC.value = 'all';
  if (selS) selS.value = 'songs_desc';

  applyArtistFilterAndSort();
}

function renderArtistsTable() {
  const tbody = document.getElementById('tbody-artists');
  const countEl = document.getElementById('artist-count-indicator');
  const pageInfo = document.getElementById('artist-page-info');
  const btnPrev = document.getElementById('btn-artist-prev');
  const btnNext = document.getElementById('btn-artist-next');
  if (!tbody) return;

  const total = state.filteredArtists.length;
  const totalPages = Math.ceil(total / state.artistPageSize) || 1;
  if (state.artistPage > totalPages) state.artistPage = totalPages;

  const startIdx = (state.artistPage - 1) * state.artistPageSize;
  const endIdx = Math.min(startIdx + state.artistPageSize, total);
  const pageData = state.filteredArtists.slice(startIdx, endIdx);

  if (countEl) {
    countEl.textContent = total === 0
      ? 'Menampilkan 0 dari 0 artis'
      : `Menampilkan ${startIdx + 1}–${endIdx} dari ${total.toLocaleString('id-ID')} artis`;
  }
  if (pageInfo) {
    pageInfo.textContent = `Halaman ${total === 0 ? 0 : state.artistPage} dari ${total === 0 ? 0 : totalPages}`;
  }
  if (btnPrev) btnPrev.disabled = state.artistPage <= 1 || total === 0;
  if (btnNext) btnNext.disabled = state.artistPage >= totalPages || total === 0;

  tbody.innerHTML = '';

  if (pageData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-10 space-y-2">
          <div class="text-sm text-[var(--text-muted)]">Artis tidak ditemukan untuk filter atau kata kunci tersebut.</div>
          <button type="button" id="btn-empty-artist-reset" class="px-3 py-1.5 rounded-lg bg-purple-500/15 text-purple-400 hover:bg-purple-500 hover:text-white text-xs font-semibold transition-colors cursor-pointer">
            Reset Filter Artis
          </button>
        </td>
      </tr>
    `;
    document.getElementById('btn-empty-artist-reset')?.addEventListener('click', resetArtistFilters);
    return;
  }

  pageData.forEach((a, idx) => {
    const rank = startIdx + idx + 1;
    const safeName = escapeHtml(a.artist);
    const initials = escapeHtml(a.artist.slice(0, 2).toUpperCase());
    const p0 = (a.c0 / a.totalSongs) * 100;
    const p1 = (a.c1 / a.totalSongs) * 100;
    const p2 = (a.c2 / a.totalSongs) * 100;

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-[var(--bg-card-hover)] transition-colors';
    if (state.selectedArtistName === a.artist) tr.classList.add('selected-row');

    tr.innerHTML = `
      <td class="text-center text-[var(--text-muted)] font-mono text-xs">${rank}</td>
      <td>
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/25 flex items-center justify-center font-bold text-xs shrink-0">
            ${initials}
          </div>
          <div class="truncate max-w-[180px] sm:max-w-[240px]">
            <div class="font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate" title="${safeName}">${safeName}</div>
            <div class="text-[11px] text-[var(--text-secondary)]">${a.clusterCount} segmen klaster</div>
          </div>
        </div>
      </td>
      <td class="text-center font-mono text-xs font-extrabold text-emerald-500">${a.totalSongs}</td>
      <td>
        <div class="space-y-1 min-w-[145px]">
          <div class="w-full h-2 rounded-full overflow-hidden flex bg-[var(--border-color)]">
            ${p0 > 0 ? `<div class="bg-blue-500 h-full" style="width:${p0}%" title="Klaster 0: ${a.c0} lagu"></div>` : ''}
            ${p1 > 0 ? `<div class="bg-emerald-500 h-full" style="width:${p1}%" title="Klaster 1: ${a.c1} lagu"></div>` : ''}
            ${p2 > 0 ? `<div class="bg-amber-500 h-full" style="width:${p2}%" title="Klaster 2: ${a.c2} lagu"></div>` : ''}
          </div>
          <div class="flex items-center gap-1.5 text-[10px] font-mono">
            ${a.c0 > 0 ? `<span class="text-blue-500 font-bold">C0:${a.c0}</span>` : ''}
            ${a.c1 > 0 ? `<span class="text-emerald-500 font-bold">C1:${a.c1}</span>` : ''}
            ${a.c2 > 0 ? `<span class="text-amber-500 font-bold">C2:${a.c2}</span>` : ''}
          </div>
        </div>
      </td>
      <td class="text-right font-mono text-xs ${a.bestPeak <= 10 ? 'text-emerald-500 font-bold' : ''}">#${a.bestPeak}</td>
      <td class="text-right font-mono text-xs font-semibold">${a.maxWeeks} Mg</td>
      <td class="text-center">
        <button type="button" class="p-1.5 rounded-lg hover:bg-purple-500/15 text-purple-400 transition-colors cursor-pointer" title="Lihat Detail Artis">
          <i data-lucide="chevron-right" class="w-4 h-4"></i>
        </button>
      </td>
    `;

    tr.addEventListener('click', () => {
      document.querySelectorAll('#tbody-artists tr').forEach(r => r.classList.remove('selected-row'));
      tr.classList.add('selected-row');
      inspectArtist(a);
      scrollToInspectorIfMobile();
    });

    tbody.appendChild(tr);
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function inspectArtist(artistNameOrObj) {
  const artistObj = typeof artistNameOrObj === 'string'
    ? state.allArtists.find(a => a.artist === artistNameOrObj)
    : artistNameOrObj;

  if (!artistObj) return;

  state.selectedArtistName = artistObj.artist;

  const defaultView = document.getElementById('inspector-default-view');
  const songView = document.getElementById('inspector-song-view');
  if (!defaultView || !songView) return;

  defaultView.classList.add('hidden');
  songView.classList.remove('hidden');

  const safeName = escapeHtml(artistObj.artist);
  const initials = escapeHtml(artistObj.artist.slice(0, 2).toUpperCase());
  const p0 = Math.round((artistObj.c0 / artistObj.totalSongs) * 100);
  const p1 = Math.round((artistObj.c1 / artistObj.totalSongs) * 100);
  const p2 = Math.round((artistObj.c2 / artistObj.totalSongs) * 100);

  const topTracks = artistObj.songs.slice(0, 12);
  const tracksHtml = topTracks.map((s, idx) => {
    const cInfo = CLUSTER_META[s.Cluster] || CLUSTER_META[0];
    return `
      <div class="inspector-artist-song flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-color)] hover:border-emerald-500/60 transition-all cursor-pointer" data-row-num="${s.Row_Number}">
        <div class="flex items-center gap-2 min-w-0 flex-1">
          <button type="button" class="inspector-artist-play w-6 h-6 rounded-md bg-emerald-500/15 hover:bg-emerald-500 text-emerald-500 hover:text-black flex items-center justify-center shrink-0 transition-colors cursor-pointer" data-row-num="${s.Row_Number}" title="Putar Preview 30s">
            <i data-lucide="play" class="w-3 h-3 fill-current"></i>
          </button>
          <div class="min-w-0">
            <div class="text-xs font-bold truncate" title="${escapeHtml(s.Title)}">${idx + 1}. ${escapeHtml(s.Title)}</div>
            <div class="text-[10px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <span class="${cInfo.badgeClass} px-1.5 rounded-full">${cInfo.code}</span>
              <span>${s.Weeks_on_Chart} mg</span>
            </div>
          </div>
        </div>
        <span class="text-[11px] font-mono font-bold ${cInfo.accentText} shrink-0">#${s.Peak_Rank}</span>
      </div>
    `;
  }).join('');

  songView.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30">
        Profil Artis
      </span>
      <button type="button" id="btn-close-inspector" class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors cursor-pointer">
        <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset
      </button>
    </div>

    <div class="relative w-full py-5 rounded-2xl overflow-hidden bg-gradient-to-tr from-purple-950 via-slate-900 to-emerald-950 flex flex-col items-center justify-center border border-white/10 shadow-lg gap-2">
      <div class="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border-2 border-purple-400/40 flex items-center justify-center text-white font-black text-xl shadow-md">
        ${initials}
      </div>
      <div class="text-center px-4">
        <h3 class="text-white font-extrabold text-base leading-tight">${safeName}</h3>
        <div class="text-xs text-white/75 mt-0.5">${artistObj.totalSongs} Lagu di Chart • Peak #${artistObj.bestPeak} • Maks ${artistObj.maxWeeks} mg</div>
      </div>
    </div>

    <!-- Komposisi Klaster Artis -->
    <div class="space-y-2 text-xs pt-1 border-t border-[var(--border-color)]">
      <div class="flex items-center justify-between font-semibold">
        <span class="text-[var(--text-secondary)]">Sebaran Lagu per Klaster</span>
        <span class="font-mono text-purple-400">${artistObj.clusterCount} Segmen</span>
      </div>
      <div class="w-full h-2.5 rounded-full overflow-hidden flex bg-[var(--border-color)]">
        ${p0 > 0 ? `<div class="bg-blue-500 h-full" style="width:${p0}%"></div>` : ''}
        ${p1 > 0 ? `<div class="bg-emerald-500 h-full" style="width:${p1}%"></div>` : ''}
        ${p2 > 0 ? `<div class="bg-amber-500 h-full" style="width:${p2}%"></div>` : ''}
      </div>
      <div class="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        <div class="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
          <div class="text-blue-500 font-bold">C0: ${artistObj.c0}</div>
          <div class="text-[10px] text-[var(--text-muted)]">${p0}%</div>
        </div>
        <div class="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <div class="text-emerald-500 font-bold">C1: ${artistObj.c1}</div>
          <div class="text-[10px] text-[var(--text-muted)]">${p1}%</div>
        </div>
        <div class="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <div class="text-amber-500 font-bold">C2: ${artistObj.c2}</div>
          <div class="text-[10px] text-[var(--text-muted)]">${p2}%</div>
        </div>
      </div>
    </div>

    <!-- Daftar Lagu Artis -->
    <div class="space-y-1.5">
      <div class="doc-caption font-bold uppercase tracking-wider text-[var(--text-secondary)]">
        Lagu di Chart (${Math.min(12, artistObj.totalSongs)} dari ${artistObj.totalSongs} • Klik Lagu / Play):
      </div>
      <div class="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
        ${tracksHtml}
      </div>
    </div>

    <button type="button" id="btn-open-artist-in-songs" class="w-full py-2.5 px-3 rounded-xl bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
      <i data-lucide="list-music" class="w-4 h-4"></i>
      Lihat Semua ${artistObj.totalSongs} Lagu di Daftar Lagu →
    </button>
  `;

  document.getElementById('btn-close-inspector')?.addEventListener('click', resetInspectorToDefault);

  document.getElementById('btn-open-artist-in-songs')?.addEventListener('click', () => {
    const searchInput = document.getElementById('search-input');
    const filterSelect = document.getElementById('filter-cluster-select');
    state.searchQuery = artistObj.artist;
    state.activeFilterCluster = 'all';
    if (searchInput) searchInput.value = artistObj.artist;
    if (filterSelect) filterSelect.value = 'all';
    applyFilterAndSort();
    if (typeof window.switchTab === 'function') window.switchTab('lagu');
  });

  songView.querySelectorAll('.inspector-artist-play').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rn = Number(btn.getAttribute('data-row-num'));
      const found = state.data?.data_lagu?.find(s => s.Row_Number === rn);
      if (found) {
        inspectSong(found);
        playSongPreview(found);
      }
    });
  });

  songView.querySelectorAll('.inspector-artist-song').forEach(el => {
    el.addEventListener('click', () => {
      const rn = Number(el.getAttribute('data-row-num'));
      const found = state.data?.data_lagu?.find(s => s.Row_Number === rn);
      if (found) inspectSong(found);
    });
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ============================================================================
// 8. INSPECTOR PANEL (CLUSTER VIEW & SONG VIEW)
// ============================================================================
function resetInspectorToDefault() {
  const defaultView = document.getElementById('inspector-default-view');
  const songView = document.getElementById('inspector-song-view');
  if (!defaultView || !songView) return;

  songView.classList.add('hidden');
  defaultView.classList.remove('hidden');
  state.selectedSong = null;
  state.selectedCluster = null;
  highlightSelectedRow(null);
}

function inspectCluster(clusterId) {
  const cId = Number(clusterId);
  const cInfo = CLUSTER_META[cId];
  const prof = state.data?.profil_klaster?.find(p => p.Cluster === cId);
  if (!cInfo || !prof) return;

  state.selectedCluster = cId;
  state.selectedSong = null;
  highlightSelectedRow(null);

  const defaultView = document.getElementById('inspector-default-view');
  const songView = document.getElementById('inspector-song-view');
  if (!defaultView || !songView) return;

  defaultView.classList.add('hidden');
  songView.classList.remove('hidden');

  const topSamples = (state.data?.data_lagu || [])
    .filter(s => s.Cluster === cId)
    .sort((a, b) => (a.Peak_Rank - b.Peak_Rank) || (b.Weeks_on_Chart - a.Weeks_on_Chart))
    .slice(0, 3);

  const weeksPct = Math.min(100, Math.round((prof.Median_Weeks / 70) * 100));
  const peakPct = Math.max(8, Math.round(((201 - prof.Median_Peak) / 200) * 100));
  const top10Pct = Math.min(100, Math.round((prof.Mean_Top10 / 0.3) * 100));

  const samplesHtml = topSamples
    .map(
      (s, i) => `
      <button type="button" class="inspector-sample-song w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-color)] hover:border-emerald-500/60 transition-all text-left cursor-pointer" data-row-num="${s.Row_Number}">
        <div class="truncate pr-2">
          <div class="text-xs font-bold truncate">${i + 1}. ${escapeHtml(s.Title)}</div>
          <div class="text-[10px] text-[var(--text-secondary)] truncate">${escapeHtml(s.Artist)}</div>
        </div>
        <span class="text-[10px] font-mono font-bold ${cInfo.accentText} shrink-0">#${s.Peak_Rank} • ${s.Weeks_on_Chart}mg</span>
      </button>
    `
    )
    .join('');

  songView.innerHTML = `
    <div class="flex items-center justify-between">
      <span class="${cInfo.badgeClass} text-[11px] font-bold px-2.5 py-0.5 rounded-full">
        Profil Klaster ${cInfo.id}
      </span>
      <button type="button" id="btn-close-inspector" class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors cursor-pointer">
        <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset
      </button>
    </div>

    <div class="relative w-full py-6 rounded-2xl overflow-hidden bg-gradient-to-tr ${cInfo.gradient} flex flex-col items-center justify-center border border-white/10 shadow-lg gap-2">
      <div class="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white font-black text-xl">
        ${cInfo.code}
      </div>
      <div class="text-center px-4">
        <div class="text-white font-extrabold text-base">${cInfo.name}</div>
        <div class="text-[11px] text-white/75">${Number(prof.Jumlah_Lagu).toLocaleString('id-ID')} Lagu (${prof.Persentase}%)</div>
      </div>
    </div>

    <div class="space-y-3 text-xs pt-1 border-t border-[var(--border-color)]">
      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Median Weeks (Mean: ${prof.Mean_Weeks} mg)</span>
          <span class="${cInfo.accentText} font-bold font-mono">${prof.Median_Weeks} Mg</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="${cInfo.accentBg} h-full rounded-full" style="width: ${weeksPct}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Median Peak (Mean: #${prof.Mean_Peak})</span>
          <span class="${cInfo.accentText} font-bold font-mono">#${prof.Median_Peak}</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="${cInfo.accentBg} h-full rounded-full" style="width: ${peakPct}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Rata-rata Top 10 Share</span>
          <span class="${cInfo.accentText} font-bold font-mono">${(prof.Mean_Top10 * 100).toFixed(1)}%</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="${cInfo.accentBg} h-full rounded-full" style="width: ${Math.max(4, top10Pct)}%;"></div>
        </div>
      </div>
    </div>

    <div class="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1.5">
      <div class="doc-h4 flex items-center gap-1.5">
        <i data-lucide="target" class="w-4 h-4 ${cInfo.accentText}"></i>
        <span>Saran Strategi</span>
      </div>
      <p class="doc-body-sm">${cInfo.strategy}</p>
    </div>

    <div class="space-y-1.5">
      <div class="doc-caption font-bold uppercase tracking-wider text-[var(--text-secondary)]">Contoh Lagu Teratas (Klik):</div>
      <div class="space-y-1.5">${samplesHtml}</div>
    </div>

    <button type="button" id="btn-explore-this-cluster" class="w-full py-2.5 px-3 rounded-xl bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
      <i data-lucide="list-filter" class="w-4 h-4"></i>
      Lihat ${Number(prof.Jumlah_Lagu).toLocaleString('id-ID')} Lagu Klaster Ini
    </button>
  `;

  document.getElementById('btn-close-inspector')?.addEventListener('click', resetInspectorToDefault);

  document.getElementById('btn-explore-this-cluster')?.addEventListener('click', () => {
    const filterSelect = document.getElementById('filter-cluster-select');
    if (filterSelect) filterSelect.value = String(cId);
    state.activeFilterCluster = String(cId);
    applyFilterAndSort();
    if (typeof window.switchTab === 'function') window.switchTab('lagu');
  });

  songView.querySelectorAll('.inspector-sample-song').forEach(btn => {
    btn.addEventListener('click', () => {
      const rowNum = Number(btn.getAttribute('data-row-num'));
      const found = state.data?.data_lagu?.find(s => s.Row_Number === rowNum);
      if (found) inspectSong(found);
    });
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function inspectSong(song) {
  if (!song) return;
  state.selectedSong = song;
  state.selectedCluster = song.Cluster;

  const defaultView = document.getElementById('inspector-default-view');
  const songView = document.getElementById('inspector-song-view');
  if (!defaultView || !songView) return;

  defaultView.classList.add('hidden');
  songView.classList.remove('hidden');

  const cInfo = CLUSTER_META[song.Cluster] || CLUSTER_META[0];

  const weeksPercent = Math.min(100, Math.round((song.Weeks_on_Chart / 75) * 100));
  const peakPercent = Math.max(5, Math.round(((201 - song.Peak_Rank) / 200) * 100));
  const top10Percent = Math.min(100, Math.round((song.Top10_Share / 0.3) * 100));
  const safeTitle = escapeHtml(song.Title);
  const safeArtist = escapeHtml(song.Artist);
  const trackKey = getSongTrackKey(song);
  const cachedMedia = state.player.previewCache.get(trackKey);
  const isThisPlaying = state.player.isPlaying && state.player.loadedTrackKey === trackKey;
  const spotifyUrl = getSpotifySearchUrl(song);

  songView.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <button type="button" id="btn-view-song-cluster" class="${cInfo.badgeClass} text-[11px] font-bold px-2.5 py-0.5 rounded-full hover:opacity-80 transition-opacity cursor-pointer" title="Klik untuk melihat profil Klaster ${song.Cluster}">
        Klaster ${song.Cluster}: ${cInfo.name}
      </button>
      <button type="button" id="btn-close-inspector" class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors cursor-pointer shrink-0">
        <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset
      </button>
    </div>

    <div id="inspector-cover-box" class="relative w-full h-56 rounded-2xl overflow-hidden bg-gradient-to-tr ${cInfo.gradient} flex items-center justify-center border border-white/15 shadow-xl">
      <!-- Ambient Blurred Album Art Backdrop -->
      <div id="inspector-vinyl-backdrop" class="vinyl-backdrop-blur" style="${cachedMedia?.artworkUrl ? `background-image: url('${escapeHtml(cachedMedia.artworkUrl)}');` : ''}"></div>
      <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30 pointer-events-none"></div>

      <!-- Top-Left Live Playing Indicator -->
      <div id="inspector-playing-badge" class="${isThisPlaying ? 'inline-flex' : 'hidden'} absolute top-3 left-3 z-10 items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-emerald-500/30 text-[10px] font-bold text-emerald-400">
        <span id="inspector-eq-bars" class="eq-bars ${isThisPlaying ? '' : 'paused'}"><span></span><span></span><span></span></span>
        <span>Memutar</span>
      </div>

      <!-- Minimalist Turntable Tonearm -->
      <div id="inspector-tonearm" class="vinyl-tonearm ${isThisPlaying ? 'playing' : ''}">
        <div class="vinyl-tonearm-pivot"></div>
        <div class="vinyl-tonearm-rod"></div>
        <div class="vinyl-tonearm-head"></div>
      </div>

      <!-- Spinning Glossy Vinyl Record with Circular Album Art Label -->
      <div id="inspector-vinyl" class="vinyl-record animate-spin-vinyl ${isThisPlaying ? '' : 'paused'} -mt-5">
        <div id="inspector-vinyl-label" class="vinyl-label">
          ${
            cachedMedia?.artworkUrl
              ? `<img src="${escapeHtml(cachedMedia.artworkUrl)}" alt="${safeTitle}" />`
              : `<i data-lucide="disc-3" class="w-9 h-9 text-emerald-400"></i>`
          }
        </div>
        <div class="vinyl-spindle"></div>
      </div>

      <div class="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/10 text-xs">
        <span class="text-white font-bold truncate pr-2">${safeArtist}</span>
        <span class="text-emerald-400 font-bold shrink-0 font-mono">#${song.Peak_Rank} Peak</span>
      </div>
    </div>

    <div>
      <h3 class="doc-h2 leading-snug">
        ${safeTitle}
      </h3>
      <p class="doc-body-sm mt-0.5 font-medium">
        ${safeArtist}
      </p>
    </div>

    <!-- Tombol Putar Audio Preview 30s & Buka di Spotify -->
    <div class="grid grid-cols-2 gap-2">
      <button type="button" id="btn-inspector-play" class="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm">
        <i data-lucide="${isThisPlaying ? 'pause' : 'play'}" class="w-3.5 h-3.5 fill-black"></i>
        <span>${isThisPlaying ? 'Jeda Audio' : 'Putar 30s'}</span>
      </button>
      <a href="${spotifyUrl}" target="_blank" rel="noopener noreferrer" class="py-2 px-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-emerald-500/60 hover:text-emerald-500 text-xs font-bold transition-colors flex items-center justify-center gap-1.5">
        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        <span>Spotify</span>
      </a>
    </div>

    <div class="space-y-3 text-xs pt-2 border-t border-[var(--border-color)]">
      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Lama di Chart</span>
          <span class="text-emerald-500 font-bold font-mono">${song.Weeks_on_Chart} Minggu</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="bg-emerald-500 h-full rounded-full transition-all duration-500" style="width: ${weeksPercent}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Peringkat Puncak</span>
          <span class="text-blue-500 font-bold font-mono">Posisi #${song.Peak_Rank}</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="bg-blue-500 h-full rounded-full transition-all duration-500" style="width: ${peakPercent}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Porsi di Top 10</span>
          <span class="text-amber-500 font-bold font-mono">${(song.Top10_Share * 100).toFixed(1)}%</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="bg-amber-500 h-full rounded-full transition-all duration-500" style="width: ${top10Percent}%;"></div>
        </div>
      </div>
    </div>

    <div class="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1.5">
      <div class="doc-h4 flex items-center gap-1.5">
        <i data-lucide="target" class="w-4 h-4 text-emerald-500"></i>
        <span>Saran Promosi</span>
      </div>
      <p class="doc-body-sm">
        ${cInfo.strategy}
      </p>
    </div>
  `;

  updatePlayerBarInfo(song, cachedMedia?.artworkUrl || null);
  highlightSelectedRow(song.Row_Number);

  document.getElementById('btn-close-inspector')?.addEventListener('click', resetInspectorToDefault);
  document.getElementById('btn-view-song-cluster')?.addEventListener('click', () => inspectCluster(song.Cluster));
  document.getElementById('btn-inspector-play')?.addEventListener('click', () => {
    if (state.player.loadedTrackKey === trackKey && state.player.audio && state.player.audio.src) {
      togglePlayPause();
    } else {
      playSongPreview(song);
    }
  });

  // Prefetch cover art & preview metadata silently in background so album art appears quickly
  if (!cachedMedia) {
    fetchItunesPreview(song.Artist, song.Title).then(media => {
      if (media && state.selectedSong && getSongTrackKey(state.selectedSong) === trackKey) {
        applyArtworkToUI(media.artworkUrl, song.Title);
      }
    });
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ============================================================================
// 9. REAL 30-SECOND AUDIO PREVIEW ENGINE (iTunes Search API + HTML5 Audio)
// ============================================================================
function getSongTrackKey(song) {
  return `${String(song?.Artist || '').trim().toLowerCase()}|||${String(song?.Title || '').trim().toLowerCase()}`;
}

function getSpotifySearchUrl(song) {
  const query = `${song?.Artist || ''} ${song?.Title || ''}`.trim();
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
}

function initAudioElement() {
  if (state.player.audio) return state.player.audio;

  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = state.player.volume;

  audio.addEventListener('loadedmetadata', () => {
    if (isFinite(audio.duration) && audio.duration > 0) {
      state.player.durationSec = audio.duration;
      updatePlayerProgressUI();
    }
  });

  audio.addEventListener('timeupdate', () => {
    if (isFinite(audio.duration) && audio.duration > 0) {
      state.player.durationSec = audio.duration;
      state.player.progress = (audio.currentTime / audio.duration) * 100;
      updatePlayerProgressUI();
    }
  });

  audio.addEventListener('play', () => {
    state.player.isPlaying = true;
    state.player.isLoading = false;
    syncPlayerSpinAndButtonUI();
  });

  audio.addEventListener('pause', () => {
    state.player.isPlaying = false;
    syncPlayerSpinAndButtonUI();
  });

  audio.addEventListener('ended', () => {
    if (state.player.repeat) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else {
      state.player.isPlaying = false;
      state.player.progress = 0;
      updatePlayerProgressUI();
      stepPlayerTrack(1, true);
    }
  });

  audio.addEventListener('error', () => {
    state.player.isPlaying = false;
    state.player.isLoading = false;
    setPlayerAudioStatus('Audio gagal diputar — klik Buka di Spotify', true);
    syncPlayerSpinAndButtonUI();
  });

  state.player.audio = audio;
  return audio;
}

function cleanSearchTerm(str) {
  return String(str || '')
    .replace(/\(feat\.?[^)]*\)/gi, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s*-\s*(remaster|edit|radio|live|acoustic|kr ver|jp ver|sped up).*$/i, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function jsonpFetch(url, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const cbName = `__itunesCb_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      if (script.parentNode) script.parentNode.removeChild(script);
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
    };

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('JSONP timeout'));
      }
    }, timeoutMs);

    window[cbName] = (payload) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve(payload);
      }
    };

    script.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        reject(new Error('JSONP script error'));
      }
    };

    script.src = `${url}&callback=${cbName}`;
    document.head.appendChild(script);
  });
}

async function queryItunesEndpoint(term, country) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=6&country=${country}`;
  try {
    const resp = await fetch(url);
    if (resp.ok) return await resp.json();
  } catch (_) {
    // Fallback to JSONP if browser blocks CORS
  }
  return await jsonpFetch(url);
}

function pickBestItunesTrack(results, artist, title) {
  if (!Array.isArray(results) || results.length === 0) return null;
  const withPreview = results.filter(r => r && r.previewUrl);
  if (withPreview.length === 0) return null;

  const normArtist = cleanSearchTerm(artist).toLowerCase();
  const normTitle = cleanSearchTerm(title).toLowerCase();

  let best = withPreview[0];
  let bestScore = -1;

  for (const item of withPreview) {
    const rArtist = String(item.artistName || '').toLowerCase();
    const rTitle = String(item.trackName || '').toLowerCase();
    let score = 0;
    if (normTitle && rTitle.includes(normTitle)) score += 5;
    if (normTitle && normTitle.includes(rTitle)) score += 3;
    if (normArtist && rArtist.includes(normArtist)) score += 4;
    if (normArtist && normArtist.includes(rArtist)) score += 2;
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return {
    previewUrl: String(best.previewUrl).replace(/^http:\/\//i, 'https://'),
    artworkUrl: best.artworkUrl100
      ? String(best.artworkUrl100).replace(/^http:\/\//i, 'https://').replace('100x100bb', '400x400bb')
      : null,
    trackName: best.trackName || title,
    artistName: best.artistName || artist
  };
}

async function fetchItunesPreview(artist, title) {
  const key = getSongTrackKey({ Artist: artist, Title: title });
  if (state.player.previewCache.has(key)) {
    return state.player.previewCache.get(key);
  }

  const primaryTerm = `${cleanSearchTerm(artist)} ${cleanSearchTerm(title)}`.trim();
  const fallbackTerm = cleanSearchTerm(title);

  const attempts = [
    { term: primaryTerm, country: 'ID' },
    { term: primaryTerm, country: 'US' },
    { term: fallbackTerm, country: 'ID' }
  ];

  for (const { term, country } of attempts) {
    if (!term) continue;
    try {
      const payload = await queryItunesEndpoint(term, country);
      const match = pickBestItunesTrack(payload?.results, artist, title);
      if (match) {
        state.player.previewCache.set(key, match);
        return match;
      }
    } catch (_) {
      // try next attempt
    }
  }

  state.player.previewCache.set(key, null);
  return null;
}

function setPlayerAudioStatus(message, isWarning = false) {
  const statusEl = document.getElementById('player-audio-status');
  if (!statusEl) return;
  if (!message) {
    statusEl.classList.add('hidden');
    statusEl.textContent = '';
    return;
  }
  statusEl.textContent = message;
  statusEl.className = `text-[10px] font-semibold truncate ${isWarning ? 'text-amber-500' : 'text-emerald-500'}`;
  statusEl.classList.remove('hidden');
}

function applyArtworkToUI(artworkUrl, songTitle) {
  if (!artworkUrl) return;
  const safeArt = escapeHtml(artworkUrl);
  const safeTitle = escapeHtml(songTitle || 'Album Cover');

  const playerCoverWrap = document.getElementById('player-cover-wrap');
  if (playerCoverWrap) {
    playerCoverWrap.innerHTML = `
      <div id="player-disc-icon" class="mini-vinyl-disc animate-spin-vinyl ${state.player.isPlaying ? '' : 'paused'}">
        <img src="${safeArt}" alt="${safeTitle}" />
      </div>
    `;
  }

  const backdrop = document.getElementById('inspector-vinyl-backdrop');
  if (backdrop) {
    backdrop.style.backgroundImage = `url('${artworkUrl.replace(/'/g, "\\'")}')`;
  }

  const vinylLabel = document.getElementById('inspector-vinyl-label');
  if (vinylLabel) {
    vinylLabel.innerHTML = `<img src="${safeArt}" alt="${safeTitle}" />`;
  }
}

function syncInitialPlayerSong() {
  initAudioElement();
  const songs = state.data?.data_lagu;
  if (!songs || songs.length === 0) return;

  const defaultSong =
    songs.find(s => String(s.Title).toLowerCase().includes('until i found you')) ||
    songs.find(s => s.Cluster === 1) ||
    songs[0];

  state.selectedSong = defaultSong;
  updatePlayerBarInfo(defaultSong);
  updatePlayerProgressUI();
}

function updatePlayerBarInfo(song, artworkUrl = null) {
  if (!song) return;
  const cInfo = CLUSTER_META[song.Cluster] || CLUSTER_META[0];
  const playerTitle = document.getElementById('player-title');
  const playerArtist = document.getElementById('player-artist');
  const spotifyLink = document.getElementById('player-spotify-link');
  const playerCoverWrap = document.getElementById('player-cover-wrap');

  if (playerTitle) playerTitle.textContent = song.Title;
  if (playerArtist) playerArtist.textContent = `${song.Artist} • ${cInfo.name}`;
  if (spotifyLink) spotifyLink.href = getSpotifySearchUrl(song);

  if (playerCoverWrap) {
    if (artworkUrl) {
      playerCoverWrap.innerHTML = `
        <div id="player-disc-icon" class="mini-vinyl-disc animate-spin-vinyl ${state.player.isPlaying ? '' : 'paused'}">
          <img src="${escapeHtml(artworkUrl)}" alt="${escapeHtml(song.Title)}" />
        </div>
      `;
    } else {
      playerCoverWrap.innerHTML = `<i id="player-disc-icon" data-lucide="disc" class="w-5 h-5 animate-spin-vinyl ${state.player.isPlaying ? '' : 'paused'}"></i>`;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }
}

function updatePlayerProgressUI() {
  const fill = document.getElementById('player-progress-fill');
  const curEl = document.getElementById('player-time-current');
  const totEl = document.getElementById('player-time-total');

  if (fill) fill.style.width = `${Math.min(100, Math.max(0, state.player.progress))}%`;
  if (curEl) curEl.textContent = formatTime((state.player.progress / 100) * state.player.durationSec);
  if (totEl) totEl.textContent = formatTime(state.player.durationSec);
}

function syncPlayerSpinAndButtonUI() {
  const toggleBtn = document.getElementById('player-toggle-btn');
  const playerDisc = document.getElementById('player-disc-icon');
  const inspectorVinyl = document.getElementById('inspector-vinyl');
  const inspectorTonearm = document.getElementById('inspector-tonearm');
  const inspectorBadge = document.getElementById('inspector-playing-badge');
  const inspectorEq = document.getElementById('inspector-eq-bars');
  const inspectorPlayBtn = document.getElementById('btn-inspector-play');

  const isSameTrack = state.selectedSong && state.player.loadedTrackKey === getSongTrackKey(state.selectedSong);
  const isInspectorPlaying = Boolean(state.player.isPlaying && isSameTrack);

  if (toggleBtn) {
    if (state.player.isLoading) {
      toggleBtn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i>';
    } else if (state.player.isPlaying) {
      toggleBtn.innerHTML = '<i data-lucide="pause" class="w-3.5 h-3.5 fill-black"></i>';
    } else {
      toggleBtn.innerHTML = '<i data-lucide="play" class="w-3.5 h-3.5 fill-black"></i>';
    }
  }

  if (inspectorPlayBtn && state.selectedSong) {
    if (state.player.isLoading && isSameTrack) {
      inspectorPlayBtn.innerHTML = '<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Memuat...</span>';
    } else if (isInspectorPlaying) {
      inspectorPlayBtn.innerHTML = '<i data-lucide="pause" class="w-3.5 h-3.5 fill-black"></i><span>Jeda Audio</span>';
    } else {
      inspectorPlayBtn.innerHTML = '<i data-lucide="play" class="w-3.5 h-3.5 fill-black"></i><span>Putar 30s</span>';
    }
  }

  if (playerDisc) playerDisc.classList.toggle('paused', !state.player.isPlaying);
  if (inspectorVinyl) inspectorVinyl.classList.toggle('paused', !isInspectorPlaying);
  if (inspectorTonearm) inspectorTonearm.classList.toggle('playing', isInspectorPlaying);
  if (inspectorEq) inspectorEq.classList.toggle('paused', !isInspectorPlaying);
  if (inspectorBadge) {
    inspectorBadge.classList.toggle('hidden', !isInspectorPlaying);
    inspectorBadge.classList.toggle('inline-flex', isInspectorPlaying);
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function playSongPreview(song) {
  if (!song) return;
  const audio = initAudioElement();
  const trackKey = getSongTrackKey(song);
  const reqId = ++state.player.requestSeq;

  state.selectedSong = song;
  state.player.loadedTrackKey = trackKey;
  state.player.isLoading = true;
  state.player.progress = 0;
  state.player.durationSec = 30;

  audio.pause();
  updatePlayerBarInfo(song, state.player.previewCache.get(trackKey)?.artworkUrl || null);
  updatePlayerProgressUI();
  setPlayerAudioStatus('Mencari preview audio 30 detik...');
  syncPlayerSpinAndButtonUI();

  const media = await fetchItunesPreview(song.Artist, song.Title);
  if (reqId !== state.player.requestSeq) return; // User switched track before fetch finished

  if (!media || !media.previewUrl) {
    state.player.isLoading = false;
    state.player.isPlaying = false;
    setPlayerAudioStatus('Preview tidak tersedia — klik Buka di Spotify', true);
    syncPlayerSpinAndButtonUI();
    return;
  }

  if (media.artworkUrl) {
    applyArtworkToUI(media.artworkUrl, song.Title);
  }

  audio.src = media.previewUrl;
  audio.volume = state.player.isMuted ? 0 : state.player.volume;

  try {
    await audio.play();
    setPlayerAudioStatus('Preview 30 detik • iTunes Audio');
  } catch (err) {
    state.player.isLoading = false;
    state.player.isPlaying = false;
    setPlayerAudioStatus('Klik tombol Play untuk mulai memutar audio', true);
    syncPlayerSpinAndButtonUI();
  }
}

function togglePlayPause() {
  const audio = initAudioElement();
  const currentSong = state.selectedSong;
  if (!currentSong) return;

  const trackKey = getSongTrackKey(currentSong);

  if (state.player.loadedTrackKey !== trackKey || !audio.src) {
    playSongPreview(currentSong);
    return;
  }

  if (audio.paused) {
    audio.play().catch(() => {
      playSongPreview(currentSong);
    });
  } else {
    audio.pause();
  }
}

function stepPlayerTrack(direction, autoPlay = null) {
  const pool = state.filteredSongs.length > 0 ? state.filteredSongs : (state.data?.data_lagu || []);
  if (pool.length === 0) return;

  const shouldPlay = autoPlay !== null ? autoPlay : state.player.isPlaying;
  let nextSong;

  if (state.player.shuffle) {
    const randIdx = Math.floor(Math.random() * pool.length);
    nextSong = pool[randIdx];
  } else {
    const currentIdx = state.selectedSong
      ? pool.findIndex(s => s.Row_Number === state.selectedSong.Row_Number)
      : -1;
    const nextIdx = currentIdx === -1
      ? 0
      : (currentIdx + direction + pool.length) % pool.length;
    nextSong = pool[nextIdx];
  }

  if (nextSong) {
    state.player.progress = 0;
    inspectSong(nextSong);
    if (shouldPlay) {
      playSongPreview(nextSong);
    } else {
      if (state.player.audio) {
        state.player.audio.pause();
        state.player.audio.removeAttribute('src');
      }
      state.player.loadedTrackKey = null;
      setPlayerAudioStatus('');
      updatePlayerProgressUI();
      syncPlayerSpinAndButtonUI();
    }
  }
}

// ============================================================================
// 10. GLOBAL EVENT LISTENERS
// ============================================================================
function setupEventListeners() {
  // Tab changed & Sidebar toggled events -> resize charts cleanly
  window.addEventListener('dashboard:tab-changed', () => {
    setTimeout(resizeAllCharts, 60);
  });

  window.addEventListener('dashboard:sidebar-toggled', () => {
    setTimeout(resizeAllCharts, 300);
  });

  // KPI Shortcut Cards
  document.querySelectorAll('.kpi-shortcut').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-goto-tab');
      if (targetTab && typeof window.switchTab === 'function') {
        window.switchTab(targetTab);
      }
    });
  });

  // Sidebar Quick Cluster Tags
  document.querySelectorAll('.sidebar-cluster-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cId = Number(btn.getAttribute('data-cluster-id'));
      inspectCluster(cId);
      scrollToInspectorIfMobile();
    });
  });

  // Tab 1: EDA Segmentasi Detail Pills & Sort Metric
  document.querySelectorAll('.eda-seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const seg = btn.getAttribute('data-seg') || 'all';
      selectEdaSegment(seg);
      if (seg !== 'all') {
        inspectCluster(Number(seg));
      }
    });
  });

  document.getElementById('eda-top10-metric')?.addEventListener('change', (e) => {
    state.edaTop10Metric = e.target.value;
    renderEDASegmentExplorer();
  });

  document.getElementById('btn-eda-goto-all-artists')?.addEventListener('click', () => {
    if (typeof window.switchTab === 'function') window.switchTab('artis');
  });

  // Tab 5: Sebaran Semua Artis Controls
  document.querySelectorAll('.artist-quick-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-artist-filter') || 'all';
      state.artistClusterFilter = val;
      const sel = document.getElementById('artist-cluster-filter');
      if (sel) sel.value = val;
      applyArtistFilterAndSort();
    });
  });

  const artistSearchInp = document.getElementById('artist-search-input');
  if (artistSearchInp) {
    let artDebounce;
    artistSearchInp.addEventListener('input', (e) => {
      clearTimeout(artDebounce);
      artDebounce = setTimeout(() => {
        state.artistSearchQuery = e.target.value;
        applyArtistFilterAndSort();
      }, 200);
    });
  }

  document.getElementById('btn-clear-artist-search')?.addEventListener('click', () => {
    const inp = document.getElementById('artist-search-input');
    if (inp) { inp.value = ''; inp.focus(); }
    state.artistSearchQuery = '';
    applyArtistFilterAndSort();
  });

  document.getElementById('artist-cluster-filter')?.addEventListener('change', (e) => {
    state.artistClusterFilter = e.target.value;
    applyArtistFilterAndSort();
  });

  document.getElementById('artist-sort-select')?.addEventListener('change', (e) => {
    state.artistSortBy = e.target.value;
    applyArtistFilterAndSort();
  });

  document.getElementById('btn-reset-artist-filters')?.addEventListener('click', resetArtistFilters);

  document.getElementById('btn-artist-prev')?.addEventListener('click', () => {
    if (state.artistPage > 1) {
      state.artistPage--;
      renderArtistsTable();
    }
  });

  document.getElementById('btn-artist-next')?.addEventListener('click', () => {
    const totalPages = Math.ceil(state.filteredArtists.length / state.artistPageSize);
    if (state.artistPage < totalPages) {
      state.artistPage++;
      renderArtistsTable();
    }
  });

  // Tab 2: Model Evaluation Filter Pills
  document.querySelectorAll('.model-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeModelAlgo = btn.getAttribute('data-algo') || 'all';
      document.querySelectorAll('.model-filter-btn').forEach(b => {
        b.classList.toggle('filter-pill-active', b === btn);
      });
      renderEvaluationTable();
    });
  });

  // Tab 3: Scatter Plot Cluster Filter Pills
  document.querySelectorAll('.filter-cluster-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cId = btn.getAttribute('data-cluster') || 'all';
      state.activeScatterCluster = cId;

      document.querySelectorAll('.filter-cluster-btn').forEach(b => {
        b.classList.toggle('filter-pill-active', b === btn);
      });

      const isDark = document.documentElement.classList.contains('dark');
      const textColor = isDark ? '#A1A1AA' : '#64748B';
      const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';
      renderPCAScatterChart(textColor, gridColor);

      if (cId !== 'all') {
        inspectCluster(Number(cId));
      } else {
        resetInspectorToDefault();
      }
    });
  });

  // Tab 3: Cluster Strategy Cards -> Open full Cluster Profile in Inspector
  document.querySelectorAll('.trigger-inspector-cluster').forEach(card => {
    card.addEventListener('click', () => {
      const cId = Number(card.getAttribute('data-cluster-id'));
      inspectCluster(cId);
      scrollToInspectorIfMobile();
    });
  });

  // Tab 4: Search input with debounce
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.searchQuery = e.target.value;
        applyFilterAndSort();
      }, 200);
    });
  }

  // Tab 4: Clear Search button
  document.getElementById('btn-clear-search')?.addEventListener('click', () => {
    const input = document.getElementById('search-input');
    if (input) {
      input.value = '';
      input.focus();
    }
    state.searchQuery = '';
    applyFilterAndSort();
  });

  // Tab 4: Reset All Filters button
  document.getElementById('btn-reset-filters')?.addEventListener('click', resetAllTrackFilters);

  // Tab 4: Filter Cluster Select
  const filterSelect = document.getElementById('filter-cluster-select');
  if (filterSelect) {
    filterSelect.addEventListener('change', (e) => {
      state.activeFilterCluster = e.target.value;
      applyFilterAndSort();
    });
  }

  // Tab 4: Sort Select
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      applyFilterAndSort();
    });
  }

  // Tab 4: Sortable Table Column Headers
  document.querySelectorAll('.sortable-th').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.getAttribute('data-sort-col');
      if (!col) return;

      const defaultDir = col === 'peak' || col === 'title' ? 'asc' : 'desc';
      if (state.sortBy === `${col}_desc`) {
        state.sortBy = `${col}_asc`;
      } else if (state.sortBy === `${col}_asc`) {
        state.sortBy = `${col}_desc`;
      } else {
        state.sortBy = `${col}_${defaultDir}`;
      }

      if (sortSelect && Array.from(sortSelect.options).some(o => o.value === state.sortBy)) {
        sortSelect.value = state.sortBy;
      }

      applyFilterAndSort();
    });
  });

  // Tab 4: Pagination buttons
  document.getElementById('btn-prev-page')?.addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderTracklistTable();
    }
  });

  document.getElementById('btn-next-page')?.addEventListener('click', () => {
    const totalPages = Math.ceil(state.filteredSongs.length / state.pageSize);
    if (state.currentPage < totalPages) {
      state.currentPage++;
      renderTracklistTable();
    }
  });

  // Mini Player Bar Controls
  document.getElementById('player-toggle-btn')?.addEventListener('click', togglePlayPause);
  document.getElementById('player-prev-btn')?.addEventListener('click', () => stepPlayerTrack(-1));
  document.getElementById('player-next-btn')?.addEventListener('click', () => stepPlayerTrack(1));

  document.getElementById('player-shuffle-btn')?.addEventListener('click', (e) => {
    state.player.shuffle = !state.player.shuffle;
    e.currentTarget.classList.toggle('player-control-active', state.player.shuffle);
  });

  document.getElementById('player-repeat-btn')?.addEventListener('click', (e) => {
    state.player.repeat = !state.player.repeat;
    e.currentTarget.classList.toggle('player-control-active', state.player.repeat);
  });

  document.getElementById('player-progress-track')?.addEventListener('click', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const ratio = clickX / rect.width;
    state.player.progress = ratio * 100;
    if (state.player.audio && isFinite(state.player.audio.duration) && state.player.audio.duration > 0) {
      state.player.audio.currentTime = ratio * state.player.audio.duration;
    }
    updatePlayerProgressUI();
  });

  // Volume Slider & Mute Toggle
  const volSlider = document.getElementById('player-volume-slider');
  const muteBtn = document.getElementById('player-mute-btn');

  function updateVolumeIcon() {
    if (!muteBtn) return;
    const isSilent = state.player.isMuted || state.player.volume === 0;
    muteBtn.innerHTML = isSilent
      ? '<i data-lucide="volume-x" class="w-4 h-4 text-amber-500"></i>'
      : '<i data-lucide="volume-2" class="w-4 h-4"></i>';
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  volSlider?.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    state.player.volume = isNaN(val) ? 0.8 : val;
    state.player.isMuted = state.player.volume === 0;
    if (state.player.audio) state.player.audio.volume = state.player.volume;
    updateVolumeIcon();
  });

  muteBtn?.addEventListener('click', () => {
    state.player.isMuted = !state.player.isMuted;
    if (state.player.audio) {
      state.player.audio.volume = state.player.isMuted ? 0 : state.player.volume;
    }
    if (volSlider) {
      volSlider.value = state.player.isMuted ? '0' : String(state.player.volume);
    }
    updateVolumeIcon();
  });

  document.getElementById('player-song-info')?.addEventListener('click', () => {
    if (state.selectedSong) {
      inspectSong(state.selectedSong);
      scrollToInspectorIfMobile();
    }
  });

  // Reload data button
  const btnReload = document.getElementById('btn-reload-data');
  if (btnReload) {
    btnReload.addEventListener('click', async () => {
      btnReload.classList.add('animate-spin');
      await loadDashboardData();
      renderKPIs();
      renderEDAStats();
      renderEDASegmentExplorer();
      renderEvaluationTable();
      renderCharts();
      applyFilterAndSort();
      setTimeout(() => btnReload.classList.remove('animate-spin'), 600);
    });
  }

  // Theme observer for charts redraw
  const themeObserver = new MutationObserver(() => {
    renderCharts();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
