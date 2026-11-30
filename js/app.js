/**
 * Spotify Indonesia Analytics Dashboard - App Logic
 * Kelompok 3 Final Project Data Mining
 */

// State Management
const state = {
  data: null,
  filteredSongs: [],
  currentPage: 1,
  pageSize: 50,
  activeFilterCluster: 'all',
  searchQuery: '',
  sortBy: 'weeks_desc',
  selectedSong: null,
  charts: {}
};

// Colors mapping
const CLUSTER_COLORS = {
  0: { bg: 'rgba(59, 130, 246, 0.75)', border: '#3B82F6', label: 'Moderate Catalog Gold' },
  1: { bg: 'rgba(16, 185, 129, 0.85)', border: '#10B981', label: 'Chart Dominators' },
  2: { bg: 'rgba(245, 158, 11, 0.75)', border: '#F59E0B', label: 'Viral Transient' }
};

// Initializer
document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
});

async function initDashboard() {
  try {
    await loadDashboardData();
    setupEventListeners();
    renderKPIs();
    renderCharts();
    applyFilterAndSort();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  } catch (error) {
    console.error('Inisialisasi dashboard gagal:', error);
  }
}

// 1. Fetch JSON Data with Multi-path Fallback
async function loadDashboardData() {
  const paths = ['./data/dashboard_data.json', './dashboard_data.json', '../data/dashboard_data.json'];
  let loaded = false;

  for (const path of paths) {
    try {
      const response = await fetch(path);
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

// 2. Render KPI Summary Cards
function renderKPIs() {
  if (!state.data || !state.data.meta) return;
  const { meta } = state.data;

  const elTotalLagu = document.getElementById('kpi-total-lagu');
  const elTotalArtis = document.getElementById('kpi-total-artis');
  const elModel = document.getElementById('kpi-model-terpilih');
  const elJumlahKlaster = document.getElementById('kpi-jumlah-klaster');

  if (elTotalLagu) elTotalLagu.textContent = Number(meta.total_lagu).toLocaleString('id-ID');
  if (elTotalArtis) elTotalArtis.textContent = Number(meta.total_artis).toLocaleString('id-ID');
  if (elModel) elModel.textContent = meta.model_terpilih || 'K-Means (k=3)';
  if (elJumlahKlaster) elJumlahKlaster.textContent = `${meta.jumlah_klaster || 3} Segmen`;
}

// 3. Render All Interactive Charts
function renderCharts() {
  if (!state.data) return;
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#A1A1AA' : '#64748B';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';

  renderEDACompositionChart(textColor);
  renderEDAMetricChart(textColor, gridColor);
  renderElbowChart(textColor, gridColor);
  renderSilhouetteChart(textColor, gridColor);
  renderPCAScatterChart(textColor, gridColor);
}

// EDA Donut Chart: Komposisi Klaster
function renderEDACompositionChart(textColor) {
  const ctx = document.getElementById('chart-eda-distribusi');
  if (!ctx || !state.data.profil_klaster) return;

  const prof = state.data.profil_klaster;
  const labels = prof.map(p => p.Nama_Segmen);
  const counts = prof.map(p => p.Jumlah_Lagu);

  if (state.charts.edaDist) state.charts.edaDist.destroy();

  state.charts.edaDist = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: counts,
        backgroundColor: ['#3B82F6', '#10B981', '#F59E0B'],
        borderWidth: 2,
        borderColor: document.documentElement.classList.contains('dark') ? '#141415' : '#FFFFFF'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, padding: 12 }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${ctx.raw} lagu (${((ctx.raw / 3900) * 100).toFixed(1)}%)`
          }
        }
      },
      cutout: '68%'
    }
  });
}

// EDA Bar Chart: Profil Metrik per Klaster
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
      labels: labels,
      datasets: [
        {
          label: 'Median Weeks (Daya Tahan)',
          data: weeks,
          backgroundColor: '#10B981',
          borderRadius: 6
        },
        {
          label: 'Median Peak Rank (Peringkat Terbaik)',
          data: peak,
          backgroundColor: '#3B82F6',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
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

  const kmeansData = state.data.evaluasi_model.filter(m => m.Algoritma === 'K-Means' && m.Inertia !== null && m.Inertia !== undefined);
  const labels = kmeansData.map(m => `k=${m.Jumlah_Klaster_k}`);
  const inertia = kmeansData.map(m => m.Inertia);

  if (state.charts.elbow) state.charts.elbow.destroy();

  state.charts.elbow = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Inertia (Within-Cluster Sum of Squares)',
        data: inertia,
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.35,
        fill: true,
        pointRadius: labels.map(l => l === 'k=3' ? 8 : 4),
        pointBackgroundColor: labels.map(l => l === 'k=3' ? '#10B981' : '#3B82F6'),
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

// Silhouette Score Curve
function renderSilhouetteChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-silhouette-curve');
  if (!ctx || !state.data.evaluasi_model) return;

  const kmeansData = state.data.evaluasi_model.filter(m => m.Algoritma === 'K-Means' && m.Silhouette_Score !== null);
  const labels = kmeansData.map(m => `k=${m.Jumlah_Klaster_k}`);
  const silh = kmeansData.map(m => m.Silhouette_Score);

  if (state.charts.silh) state.charts.silh.destroy();

  state.charts.silh = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Silhouette Score',
        data: silh,
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.35,
        fill: true,
        pointRadius: labels.map(l => l === 'k=3' ? 8 : 4),
        pointBackgroundColor: labels.map(l => l === 'k=3' ? '#10B981' : '#3B82F6'),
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

// 2D PCA Scatter Plot
function renderPCAScatterChart(textColor, gridColor) {
  const ctx = document.getElementById('chart-pca-scatter');
  if (!ctx || !state.data.data_lagu) return;

  const songs = state.data.data_lagu;
  // Subsample for fast, fluid rendering in browser (up to 900 points)
  const sampledSongs = songs.filter((_, idx) => idx % 4 === 0);

  const ds0 = sampledSongs.filter(s => s.Cluster === 0).map(s => ({ x: s.PCA_1, y: s.PCA_2, raw: s }));
  const ds1 = sampledSongs.filter(s => s.Cluster === 1).map(s => ({ x: s.PCA_1, y: s.PCA_2, raw: s }));
  const ds2 = sampledSongs.filter(s => s.Cluster === 2).map(s => ({ x: s.PCA_1, y: s.PCA_2, raw: s }));

  if (state.charts.pca) state.charts.pca.destroy();

  state.charts.pca = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Klaster 0: Moderate Catalog Gold',
          data: ds0,
          backgroundColor: 'rgba(59, 130, 246, 0.65)',
          pointRadius: 3.5,
          pointHoverRadius: 6
        },
        {
          label: 'Klaster 1: Chart Dominators',
          data: ds1,
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          pointRadius: 5,
          pointHoverRadius: 8
        },
        {
          label: 'Klaster 2: Viral Transient',
          data: ds2,
          backgroundColor: 'rgba(245, 158, 11, 0.6)',
          pointRadius: 3.5,
          pointHoverRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const el = elements[0];
          const point = state.charts.pca.data.datasets[el.datasetIndex].data[el.index];
          if (point && point.raw) {
            inspectSong(point.raw);
          }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 }, boxWidth: 12 }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const item = ctx.raw.raw;
              if (!item) return '';
              return ` ${item.Title} - ${item.Artist} (${item.Nama_Segmen})`;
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

// 4. Filtering, Sorting, & Tracklist Table Rendering
function applyFilterAndSort() {
  if (!state.data || !state.data.data_lagu) return;
  let result = [...state.data.data_lagu];

  // Cluster filter
  if (state.activeFilterCluster !== 'all') {
    const cId = parseInt(state.activeFilterCluster, 10);
    result = result.filter(song => song.Cluster === cId);
  }

  // Search filter
  if (state.searchQuery.trim() !== '') {
    const q = state.searchQuery.toLowerCase().trim();
    result = result.filter(song => 
      (song.Title && song.Title.toLowerCase().includes(q)) ||
      (song.Artist && song.Artist.toLowerCase().includes(q))
    );
  }

  // Sorting
  result.sort((a, b) => {
    switch (state.sortBy) {
      case 'weeks_desc':
        return (b.Weeks_on_Chart || 0) - (a.Weeks_on_Chart || 0);
      case 'peak_asc':
        return (a.Peak_Rank || 200) - (b.Peak_Rank || 200);
      case 'top10_desc':
        return (b.Top10_Share || 0) - (a.Top10_Share || 0);
      case 'title_asc':
        return (a.Title || '').localeCompare(b.Title || '');
      default:
        return 0;
    }
  });

  state.filteredSongs = result;
  state.currentPage = 1;
  renderTracklistTable();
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
  const startIdx = (state.currentPage - 1) * state.pageSize;
  const endIdx = Math.min(startIdx + state.pageSize, total);
  const pageData = state.filteredSongs.slice(startIdx, endIdx);

  if (countIndicator) {
    countIndicator.textContent = `Menampilkan ${startIdx + 1}–${endIdx} dari ${total.toLocaleString('id-ID')} lagu`;
  }
  if (pageInfo) {
    pageInfo.textContent = `Halaman ${state.currentPage} dari ${totalPages}`;
  }
  if (btnPrev) btnPrev.disabled = state.currentPage <= 1;
  if (btnNext) btnNext.disabled = state.currentPage >= totalPages;

  tbody.innerHTML = '';

  if (pageData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-8 text-sm text-[var(--text-muted)]">
          Tidak ada lagu yang sesuai dengan pencarian atau filter.
        </td>
      </tr>
    `;
    return;
  }

  pageData.forEach((song, idx) => {
    const rowNum = startIdx + idx + 1;
    const clusterClass = `badge-cluster-${song.Cluster}`;
    const peakColor = song.Peak_Rank <= 10 ? 'text-emerald-500 font-bold' : (song.Peak_Rank <= 50 ? 'text-blue-500' : '');

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-[var(--bg-card-hover)] transition-colors';
    if (state.selectedSong && state.selectedSong.Row_Number === song.Row_Number) {
      tr.classList.add('selected-row');
    }

    tr.innerHTML = `
      <td class="text-center text-[var(--text-muted)] font-mono text-xs">${rowNum}</td>
      <td>
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-xs shrink-0">
            <i data-lucide="music" class="w-4 h-4"></i>
          </div>
          <div class="truncate max-w-[200px] sm:max-w-[280px]">
            <div class="font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate" title="${song.Title}">${song.Title}</div>
            <div class="text-[11px] text-[var(--text-secondary)] truncate" title="${song.Artist}">${song.Artist}</div>
          </div>
        </div>
      </td>
      <td>
        <span class="${clusterClass} text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
          ${song.Nama_Segmen || `Klaster ${song.Cluster}`}
        </span>
      </td>
      <td class="text-right font-mono text-xs font-semibold">${song.Weeks_on_Chart} Mg</td>
      <td class="text-right font-mono text-xs ${peakColor}">#${song.Peak_Rank}</td>
      <td class="text-right font-mono text-xs font-semibold">${(song.Top10_Share * 100).toFixed(1)}%</td>
      <td class="text-center">
        <button class="btn-inspect-song p-1.5 rounded-lg hover:bg-emerald-500/10 text-emerald-500 transition-colors" title="Buka Profil Lengkap">
          <i data-lucide="chevron-right" class="w-4 h-4"></i>
        </button>
      </td>
    `;

    tr.addEventListener('click', () => {
      document.querySelectorAll('#tbody-tracklist tr').forEach(r => r.classList.remove('selected-row'));
      tr.classList.add('selected-row');
      inspectSong(song);
    });

    tbody.appendChild(tr);
  });

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// 5. Inspector Panel Dynamic Updater
function inspectSong(song) {
  state.selectedSong = song;

  const defaultView = document.getElementById('inspector-default-view');
  const songView = document.getElementById('inspector-song-view');
  if (!defaultView || !songView) return;

  defaultView.classList.add('hidden');
  songView.classList.remove('hidden');

  const clusterMeta = {
    0: {
      name: 'Moderate Catalog Gold',
      badgeClass: 'badge-cluster-0',
      strategy: 'Evergreen Playlists: Tempatkan pada playlist Lofi/Acoustic/Chill untuk kontinuitas streaming jangka panjang.'
    },
    1: {
      name: 'Chart Dominators',
      badgeClass: 'badge-cluster-1',
      strategy: '360° Omnichannel Push: Wajib didukung endorsement premium, konser, dan menjadi jangkar playlist editorial utama.'
    },
    2: {
      name: 'Viral Transient',
      badgeClass: 'badge-cluster-2',
      strategy: 'Rapid Derivative Content: Segera rilis live session, remix, atau versi akustik untuk memperpanjang siklus hidup lagu.'
    }
  };

  const cInfo = clusterMeta[song.Cluster] || clusterMeta[0];

  // Calculate percentage gauges
  const weeksPercent = Math.min(100, Math.round((song.Weeks_on_Chart / 75) * 100));
  const peakPercent = Math.max(5, Math.round(((201 - song.Peak_Rank) / 200) * 100));
  const top10Percent = Math.min(100, Math.round((song.Top10_Share / 0.3) * 100));

  songView.innerHTML = `
    <!-- Top Action & Reset -->
    <div class="flex items-center justify-between">
      <span class="${cInfo.badgeClass} text-[11px] font-bold px-2.5 py-0.5 rounded-full">
        Klaster ${song.Cluster}: ${cInfo.name}
      </span>
      <button id="btn-close-inspector" class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors">
        <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset
      </button>
    </div>

    <!-- Vinyl Disc Showcase -->
    <div class="relative w-full aspect-square rounded-2xl overflow-hidden bg-gradient-to-tr from-slate-900 via-neutral-900 to-emerald-950 flex items-center justify-center border border-white/10 shadow-lg">
      <div class="w-40 h-40 rounded-full border-4 border-emerald-500/20 flex items-center justify-center animate-spin-slow">
        <div class="w-24 h-24 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center">
          <i data-lucide="disc-3" class="w-12 h-12 text-emerald-400"></i>
        </div>
      </div>

      <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-md border border-white/10 text-xs">
        <span class="text-white font-bold truncate">${song.Artist}</span>
        <span class="text-emerald-400 font-bold shrink-0 font-mono">#${song.Peak_Rank} Peak</span>
      </div>
    </div>

    <!-- Title & Artist -->
    <div>
      <h4 class="text-lg font-black tracking-tight leading-snug text-[var(--text-primary)]">
        ${song.Title}
      </h4>
      <p class="text-xs text-[var(--text-secondary)] mt-0.5 font-medium">
        ${song.Artist}
      </p>
    </div>

    <!-- Metrics Progress Bars -->
    <div class="space-y-3 text-xs pt-2 border-t border-[var(--border-color)]">
      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Daya Tahan di Chart</span>
          <span class="text-emerald-500 font-bold font-mono">${song.Weeks_on_Chart} Minggu</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="bg-emerald-500 h-full rounded-full transition-all duration-500" style="width: ${weeksPercent}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Peringkat Puncak (Peak)</span>
          <span class="text-blue-500 font-bold font-mono">Peringkat #${song.Peak_Rank}</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="bg-blue-500 h-full rounded-full transition-all duration-500" style="width: ${peakPercent}%;"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between font-semibold mb-1">
          <span class="text-[var(--text-secondary)]">Dominasi Top 10 Share</span>
          <span class="text-amber-500 font-bold font-mono">${(song.Top10_Share * 100).toFixed(1)}%</span>
        </div>
        <div class="w-full bg-[var(--border-color)] h-2 rounded-full overflow-hidden">
          <div class="bg-amber-500 h-full rounded-full transition-all duration-500" style="width: ${top10Percent}%;"></div>
        </div>
      </div>
    </div>

    <!-- Business Strategy Card -->
    <div class="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1.5 text-xs">
      <div class="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
        <i data-lucide="target" class="w-4 h-4 text-emerald-500"></i>
        <span>Rekomendasi Bisnis & Promosi</span>
      </div>
      <p class="text-[11px] text-[var(--text-secondary)] leading-relaxed">
        ${cInfo.strategy}
      </p>
    </div>
  `;

  // Update Mini Player Bar
  const playerTitle = document.getElementById('player-title');
  const playerArtist = document.getElementById('player-artist');
  if (playerTitle) playerTitle.textContent = song.Title;
  if (playerArtist) playerArtist.textContent = `${song.Artist} • ${cInfo.name}`;

  // Bind close / reset button
  const btnClose = document.getElementById('btn-close-inspector');
  if (btnClose) {
    btnClose.addEventListener('click', () => {
      songView.classList.add('hidden');
      defaultView.classList.remove('hidden');
      state.selectedSong = null;
      document.querySelectorAll('#tbody-tracklist tr').forEach(r => r.classList.remove('selected-row'));
    });
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// 6. Setup All Global Event Listeners
function setupEventListeners() {
  // Search input with debounce
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.searchQuery = e.target.value;
        applyFilterAndSort();
      }, 250);
    });
  }

  // Filter Cluster Select
  const filterSelect = document.getElementById('filter-cluster-select');
  if (filterSelect) {
    filterSelect.addEventListener('change', (e) => {
      state.activeFilterCluster = e.target.value;
      applyFilterAndSort();
    });
  }

  // Sort Select
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      applyFilterAndSort();
    });
  }

  // Pagination buttons
  const btnPrev = document.getElementById('btn-prev-page');
  const btnNext = document.getElementById('btn-next-page');

  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      if (state.currentPage > 1) {
        state.currentPage--;
        renderTracklistTable();
      }
    });
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      const totalPages = Math.ceil(state.filteredSongs.length / state.pageSize);
      if (state.currentPage < totalPages) {
        state.currentPage++;
        renderTracklistTable();
      }
    });
  }

  // Scatter plot cluster pill filters
  document.querySelectorAll('.filter-cluster-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cId = btn.getAttribute('data-cluster');
      if (filterSelect) {
        filterSelect.value = cId;
      }
      state.activeFilterCluster = cId;
      applyFilterAndSort();
    });
  });

  // Cluster Strategy Card Click triggers Inspector
  document.querySelectorAll('.trigger-inspector-cluster').forEach(card => {
    card.addEventListener('click', () => {
      const cId = parseInt(card.getAttribute('data-cluster-id'), 10);
      if (filterSelect) filterSelect.value = cId.toString();
      state.activeFilterCluster = cId.toString();
      applyFilterAndSort();

      // Find first song of this cluster to inspect
      if (state.data && state.data.data_lagu) {
        const sampleSong = state.data.data_lagu.find(s => s.Cluster === cId);
        if (sampleSong) inspectSong(sampleSong);
      }
    });
  });

  // Reload data button
  const btnReload = document.getElementById('btn-reload-data');
  if (btnReload) {
    btnReload.addEventListener('click', async () => {
      btnReload.classList.add('animate-spin');
      await loadDashboardData();
      renderKPIs();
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
