# Dokumentasi Pengerjaan Proyek (End-to-End)
**Final Project Data Mining — Kelompok 3**  
**Topik:** Komparasi K-Means dan Agglomerative Hierarchical Clustering dalam Segmentasi Performa Lagu Populer Spotify Indonesia

Dokumen ini mencatat secara kronologis dan teknis **seluruh tahapan pengerjaan proyek**—mulai dari pengolahan data, eksperimen **2 keluarga algoritma (K-Means dan Agglomerative dengan linkage Ward, Complete, dan Average)**, alasan ilmiah pemilihan model terbaik, hingga **bagaimana hasil model terpilih diimplementasikan ke dalam Web Dashboard publik**.

---

## 1. Alur Kerja Pengerjaan (End-to-End Pipeline)

```mermaid
flowchart LR
    A["1. Scraping Data\nKworb.net Spotify ID\n(3.900 lagu, 1.226 artis)"] --> B["2. Data Preparation\nCleaning, Top10_Share,\nScaling 3 Fitur Utama"]
    B --> C["3. Komparasi 2 Algoritma\n20 Skenario (k = 2..6)\nK-Means vs Agglomerative"]
    C --> D["4. Evaluasi & Seleksi\nSilhouette, DBI, Elbow,\nSebaran & Crosstab 91,33%"]
    D --> E["5. Model Terpilih\nK-Means (k = 3)\n+ PCA 2D Visualisasi"]
    E --> F["6. Ekspor & Deploy\ndashboard_data.json ->\nWeb HTML/CSS/JS (GitHub Pages)"]
```

---

## 2. Tahap Persiapan Data & Fitur Input Model

Sebelum masuk ke pemodelan, data tangga lagu mingguan Spotify Indonesia dari **Kworb.net** disiapkan menjadi **3.900 entri lagu** (`1.226` artis unik, `0` *missing value*) dengan **3 fitur perilaku inti**:

| Fitur | Rumus / Definisi | Rentang Aktual | Median / Mean | Peran pada Klastering |
| :--- | :--- | :---: | :---: | :--- |
| **`Weeks_on_Chart`** | Total minggu lagu bertahan di tangga lagu mingguan | 1 – 557 mg | 9,0 / 28,56 mg | Mengukur **daya tahan (longevity)** lagu di chart |
| **`Peak_Rank`** | Posisi peringkat tertinggi yang pernah diraih (*lower is better*) | #1 – #200 | #81 / #85,95 | Mengukur **puncak popularitas** lagu |
| **`Top10_Share`** | `Weeks_Top10 / Weeks_on_Chart` (proporsi minggu di Top 10) | 0% – 100% | 0,0% / 2,11% | Mengukur **intensitas dominasi** di papan elit Top 10 |

**Catatan Penting Tahap Persiapan:**
* **Scaling (Penskalaan Fitur):** Wajib dilakukan sebelum klastering karena skala ketiga fitur sangat timpang (`Weeks_on_Chart` hingga 557, `Peak_Rank` 1–200, sedangkan `Top10_Share` 0–1). Tanpa scaling, jarak Euclidean akan didominasi oleh variabel berangka besar.
* **Peran PCA 2D:** *Principal Component Analysis* (`PCA_1`, `PCA_2`) digunakan **khusus untuk memproyeksikan hasil klaster ke bidang 2D agar mudah divisualisasikan**, bukan sebagai ukuran akurasi model.

---

## 3. Eksperimen Komparasi 2 Keluarga Model (20 Skenario, $k = 2..6$)

Sesuai desain penelitian, kami membandingkan **dua keluarga algoritma klastering** dengan total **4 variasi konfigurasi** pada rentang jumlah klaster **$k = 2$ hingga $k = 6$** (total 20 eksperimen):

### 3.1. Karakteristik Algoritma yang Dibandingkan
1. **K-Means (`init = 'k-means++'`):**
   * Algoritma *partitional clustering* yang membagi data ke dalam $k$ klaster berdasarkan jarak Euclidean terdekat terhadap titik pusat (*centroid*) dengan tujuan meminimalkan *Inertia* (*Within-Cluster Sum of Squares*).
   * Inisialisasi `k-means++` dipakai agar penempatan centroid awal tersebar optimal dan hasil lebih stabil.
2. **Agglomerative Hierarchical Clustering (3 Metode Linkage):**
   * Algoritma hierarkis *bottom-up* yang awalnya menganggap tiap lagu sebagai klaster sendiri lalu menggabungkannya secara bertahap berdasarkan aturan jarak (*linkage*):
     * **`ward`:** Menggabungkan dua klaster yang menghasilkan kenaikan varians internal terkecil (cenderung membentuk klaster kompak dan seimbang).
     * **`complete` (*Complete Linkage / Farthest Neighbor*):** Mengukur jarak antar klaster berdasarkan dua titik **terjauh**.
     * **`average` (*Average Linkage / UPGMA*):** Mengukur jarak antar klaster berdasarkan **rata-rata jarak** seluruh pasangan titik antar klaster.

### 3.2. Tabel Lengkap Hasil Uji 20 Skenario (`evaluasi_model.json`)

| No | Algoritma | Init / Linkage | $k$ | Inertia | Silhouette ($\uparrow$) | DBI ($\downarrow$) | Distribusi Anggota Klaster | Penilaian |
| :-: | :--- | :---: | :-: | :---: | :---: | :---: | :--- | :--- |
| 1 | K-Means | `k-means++` | 2 | 6.428,82 | 0,4556 | 0,8789 | C0: 1.803 \| C1: 2.097 | Baseline (terlalu umum) |
| **2** | **K-Means** | **`k-means++`** | **3** | **3.903,00** | **0,4856** | **0,7090** | **C0: 1.840 \| C1: 261 \| C2: 1.799** | **TERPILIH (Terbaik & Seimbang)** |
| 3 | K-Means | `k-means++` | 4 | 2.930,72 | 0,4172 | 0,8150 | C0: 1.024 \| C1: 1.287 \| C2: 1.359 \| C3: 230 | Skor turun |
| 4 | K-Means | `k-means++` | 5 | 2.154,50 | 0,4261 | 0,7425 | C0: 1.306 \| C1: 26 \| C2: 1.044 \| C3: 1.244 \| C4: 280 | Mulai muncul klaster kecil (26) |
| 5 | K-Means | `k-means++` | 6 | 1.803,36 | 0,3772 | 0,8115 | C0: 1.019 \| C1: 642 \| C2: 26 \| C3: 1.003 \| C4: 267 \| C5: 943 | Over-segmented |
| 6 | Agglomerative | `ward` | 2 | — | 0,4221 | 0,8082 | C0: 2.409 \| C1: 1.491 | Terlalu umum |
| **7** | **Agglomerative** | **`ward`** | **3** | **—** | **0,4670** | **0,6984** | **C0: 2.178 \| C1: 1.491 \| C2: 231** | **Runner-Up (Sehat & Mirip K-Means)** |
| 8 | Agglomerative | `ward` | 4 | — | 0,4017 | 0,8490 | C0: 231 \| C1: 1.491 \| C2: 1.318 \| C3: 860 | Skor turun |
| 9 | Agglomerative | `ward` | 5 | — | 0,4068 | 0,7715 | C0: 1.491 \| C1: 860 \| C2: 1.318 \| C3: 27 \| C4: 204 | Mulai muncul klaster kecil (27) |
| 10 | Agglomerative | `ward` | 6 | — | 0,3349 | 0,8354 | C0: 1.318 \| C1: 860 \| C2: 729 \| C3: 27 \| C4: 204 \| C5: 762 | Over-segmented |
| 11 | Agglomerative | `complete` | 2 | — | 0,8132 | 0,2654 | C0: 3.889 \| **C1: 11** | **Ditolak (Isolasi 11 outlier)** |
| 12 | Agglomerative | `complete` | 3 | — | 0,5608 | 0,5121 | C0: 174 \| **C1: 11** \| C2: 3.715 | **Ditolak (95,3% menumpuk di 1 klaster)** |
| 13 | Agglomerative | `complete` | 4 | — | 0,5273 | 0,5717 | C0: 3.715 \| C1: 11 \| C2: 17 \| C3: 157 | **Ditolak (Timpang ekstrem)** |
| 14 | Agglomerative | `complete` | 5 | — | 0,4429 | 0,6635 | C0: 17 \| C1: 11 \| C2: 1.341 \| C3: 157 \| C4: 2.374 | **Ditolak (Timpang)** |
| 15 | Agglomerative | `complete` | 6 | — | 0,4417 | 0,7596 | C0: 11 \| C1: 2.374 \| C2: 1.341 \| C3: 157 \| C4: 11 \| C5: 6 | **Ditolak (Timpang)** |
| 16 | Agglomerative | `average` | 2 | — | 0,7637 | 0,4342 | **C0: 27** \| C1: 3.873 | **Ditolak (Isolasi 27 outlier)** |
| 17 | Agglomerative | `average` | 3 | — | 0,7016 | 0,5115 | C0: 3.873 \| **C1: 11** \| **C2: 16** | **Ditolak (99,3% menumpuk di 1 klaster)** |
| 18 | Agglomerative | `average` | 4 | — | 0,5153 | 0,5995 | C0: 11 \| C1: 3.648 \| C2: 16 \| C3: 225 | **Ditolak (Timpang ekstrem)** |
| 19 | Agglomerative | `average` | 5 | — | 0,5154 | 0,5295 | C0: 3.648 \| C1: 225 \| C2: 16 \| C3: 4 \| C4: 7 | **Ditolak (Timpang ekstrem)** |
| 20 | Agglomerative | `average` | 6 | — | 0,4524 | 0,5944 | C0: 16 \| C1: 225 \| C2: 1.794 \| C3: 4 \| C4: 7 \| C5: 1.854 | **Ditolak (Klaster mikro 4 & 7)** |

---

## 4. Proses Seleksi: Mengapa `K-Means (k=3)` yang Dipilih?

Pemilihan model tidak hanya melihat angka Silhouette tertinggi secara mentah, tetapi melalui **dua tahap penyaringan objektif**:

### Tahap 1 — Eliminasi Model Timpang (`Complete` & `Average`)
* Meskipun `Agglomerative (complete)` dan `Agglomerative (average)` mencatat Silhouette sangat tinggi (`0,56–0,81`) dan DBI rendah (`0,26–0,51`), pemeriksaan kolom **Distribusi Anggota Klaster** menunjukkan keduanya mengalami **bias isolasi outlier (*degenerate clustering*)**.
* Pada $k=3$, `average` menumpuk **3.873 lagu (99,3%)** dalam satu klaster dan hanya memisahkan 11 dan 16 lagu ekstrem (lagu yang punya `Top10_Share` 75%–100% seperti *Stecu*, *ME!*, *Teh Hijau*, *DDU-DU DDU-DU*).
* Secara bisnis industri musik, hasil seperti ini **tidak dapat dipakai** karena tidak membedakan lagu katalog awet (*evergreen*) dari lagu viral sesaat.

### Tahap 2 — Head-to-Head Model Sehat: `K-Means (k=3)` vs `Agglomerative Ward (k=3)`
Keduanya sama-sama membentuk 3 segmen yang proporsional dan bermakna, dengan perbandingan langsung sebagai berikut:

| Kriteria Evaluasi | **K-Means (`k-means++`, $k=3$)** ⭐ | Agglomerative (`ward`, $k=3$) |
| :--- | :---: | :---: |
| **Silhouette Score ($\uparrow$)** | **0,4856 (Lebih Unggul)** | 0,4670 |
| **Davies-Bouldin Index ($\downarrow$)** | 0,7090 (Sangat Baik) | **0,6984** (Selisih tipis 0,0106) |
| **Elbow / Inertia** | Patahan siku sangat tegas di **$k=3$** (`6.428 -> 3.903`) | Tidak memiliki metrik Inertia |
| **Proporsi Segmen** | **47,18% \| 6,69% \| 46,13%** (paling tajam memisahkan C0 & C2) | 55,85% \| 38,23% \| 5,92% |
| **Skalabilitas untuk Lagu Baru** | **Tinggi** — punya *centroid* eksplisit (`model.predict()`) | Rendah — harus hitung ulang matriks jarak $O(n^2)$ |
| **Validasi Silang (*Crosstab*)** | **Sepakat 91,33% (`3.562 / 3.900` lagu)** dengan Agglomerative Ward | — |

**Kesimpulan:** **`K-Means (k=3)`** dipilih sebagai **model final** karena unggul pada Silhouette Score di kategori model berdistribusi sehat, didukung titik *Elbow* yang jelas di $k=3$, tervalidasi silang sebesar **91,33%** oleh Agglomerative Ward, serta paling mudah diimplementasikan untuk klasifikasi segmen lagu baru.

---

## 5. Implementasi Model Terpilih (`K-Means k=3`) pada Produk Akhir

Setelah `K-Means (k=3)` ditetapkan sebagai model terpilih, seluruh hasil pemodelan diterapkan ke dalam dua bentuk luaran utama:

### 5.1. Ekspor Data Terstruktur dari Python ke JSON & CSV
1. **`hasil_label_klaster_spotify.csv`:** Menyimpan 3.900 baris data lagu lengkap dengan label kedua model pembanding (`Cluster_KMeans` dan `Cluster_Agglomerative`) agar hasil komparasi dapat diaudit langsung.
2. **`evaluasi_model.csv` & `evaluasi_model.json`:** Menyimpan seluruh 20 baris metrik pengujian (K-Means, Ward, Complete, Average).
3. **`data/dashboard_data.json`:** Berkas JSON terpadu berukuran ~1,1 MB berisi 4 blok data aktual:
   * `meta`: KPI ringkas (`total_lagu: 3900`, `total_artis: 1226`, `model_terpilih: "K-Means (k=3)"`, `silhouette_terbaik: 0.4856`, `dbi_terbaik: 0.709`).
   * `evaluasi_model`: 20 baris evaluasi model lengkap.
   * `profil_klaster`: Statistik agregat tiap segmen (jumlah lagu, persentase, mean/median Weeks, Peak, Top10).
   * `data_lagu`: Seluruh 3.900 lagu beserta label `Cluster`, `Nama_Segmen`, dan koordinat `PCA_1, PCA_2`.

### 5.2. Pemetaan Implementasi ke Fitur Web Dashboard (HTML5 + CSS + JS)
Peralihan visualisasi dari Streamlit ke **HTML5 + Tailwind CSS + Vanilla JavaScript (Chart.js)** telah mendapat persetujuan dosen pengampu. Seluruh komponen web memuat data langsung dari `data/dashboard_data.json`:

| Bagian Web Dashboard | Implementasi Model & Data yang Ditampilkan |
| :--- | :--- |
| **Bilah Sisi (Fixed Sidebar)** | Navigasi 5 halaman yang tetap terkunci saat di-scroll, tombol buka/tutup Bilah Sisi, info sumber Kworb & model `K-Means (k=3)`, serta pintasan 3 klaster. |
| **4 Kartu KPI Utama** | Pintasan interaktif: **Total Lagu (`3.900`)** → Tab 4, **Total Artis (`1.226`)** → Tab 5, **Model Dipakai (`K-Means k=3`)** → Tab 2, **Jumlah Klaster (`3 Segmen`)** → Tab 3. |
| **Tab 1 — Ringkasan & EDA** | Statistik deskriptif dinamis 3 fitur utama, grafik Donut & Bar perbandingan 3 klaster, serta **Eksplorasi Detail per Segmentasi: Top 10 Lagu & Top 10 Artis** (dengan filter segmen & grafik batang horizontal). |
| **Tab 2 — Perbandingan Model** | Transparansi penuh **seluruh 20 konfigurasi model** (filter `Semua`, `K-Means`, `Ward`, `Complete`, `Average`), **Grafik Elbow** (menandai patahan $k=3$), dan **Kurva Silhouette pembanding K-Means vs Agglomerative Ward**. |
| **Tab 3 — Hasil Klaster** | **Scatter Plot PCA 2D interaktif** (tampil 100% seluruh 261 titik *Chart Dominators* + filter klaster + klik titik langsung inspeksi lagu) serta 3 kartu profil & rekomendasi strategi bisnis (*Moderate Catalog Gold*, *Chart Dominators*, *Viral Transient*). |
| **Tab 4 — Daftar Lagu** | Tabel *tracklist* seluruh 3.900 lagu dengan pencarian judul/artis, filter klaster, sort klik-kolom, tombol reset, paginasi, dan tombol **Play 30 detik**. |
| **Tab 5 — Sebaran Artis** | Direktori seluruh **1.226 artis** lengkap dengan kartu sebaran artis per klaster (`725` di C0, `166` di C1, `827` di C2, serta artis lintas klaster), bar komposisi `C0/C1/C2` per artis, dan profil detail artis. |
| **Panel Detail (Kanan) & Mini Player** | Menampilkan profil klaster, profil artis, atau profil lagu dengan animasi **piringan hitam (vinyl turntable)**, cover album asli, jarum pemutar (*tonearm*), **audio preview 30 detik** (via iTunes Search API HTTPS), kontrol volume, dan tautan **Buka di Spotify**. |

---

## 6. Tahap Deployment & Riwayat Pengerjaan Repositori

* **Repositori GitHub:** `https://github.com/deakusuma05/Dashboard_ClusteringSpotify03`
* **Platform Deploy Publik:** **GitHub Pages** (`https://deakusuma05.github.io/Dashboard_ClusteringSpotify03/`) — HTTPS otomatis, gratis, tanpa *cold start/sleep*, dan seluruh aset statis + audio preview 30 detik berjalan langsung di sisi klien (*client-side*).

### Log Tonggak Pengerjaan (Commit Milestones)
1. **`02d5a8d`** — Inisialisasi kerangka web dashboard, tema Dark/Light Mode, ekspor `data/dashboard_data.json`, `evaluasi_model.csv/json`, `hasil_label_klaster_spotify.csv`, dan dokumen strategi BAB IV.
2. **`457786d`** — Audit menyeluruh terhadap Panduan Resmi FP Data Mining: perbaikan tabel 20 model dinamis, filter PCA 2D, kontrol Mini Player, Fixed Bilah Sisi, panel kanan scrollable, hierarki tipografi Heading Word, penyelarasan bahasa alami, serta pembuatan panduan laporan [`docs/README.md`](README.md).
3. **`78e6fc2`** — Implementasi audio preview 30 detik asli (iTunes Search API HTTPS + JSONP), animasi piringan vinyl turntable & cover album, fitur **Detail per Segmentasi (Top 10 Lagu & Artis)** di Tab EDA, serta halaman baru **Tab 5: Persebaran Seluruh 1.226 Artis** dengan profil detail artis.
