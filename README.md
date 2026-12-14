# 🎧 Dashboard Segmentasi Performa Lagu Populer Spotify Indonesia

Dashboard analitik interaktif berbasis web untuk segmentasi performa lagu pada tangga lagu mingguan Spotify Indonesia (*Spotify Weekly Charts*). Proyek ini dikembangkan menggunakan pendekatan *Unsupervised Machine Learning* (**K-Means Clustering**) dan reduksi dimensi **Principal Component Analysis (PCA)** untuk mengidentifikasi pola siklus hidup lagu, daya tahan, serta dominasi tangga lagu.

---

## 👥 Profil Tim Pengembang
* **Mata Kuliah:** Data Mining
* **Proyek:** Final Project (FP)
* **Kelompok:** Kelompok 3

---

## 📌 Ringkasan Eksekutif & Karakteristik Data
* **Sumber Data:** Spotify Indonesia Weekly Charts (scraping dari **Kworb.net**)
* **Total Lagu yang Dianalisis:** 3.900 entri lagu (`3.860` pasangan unik Artis–Judul)
* **Total Musisi / Artis:** 1.226 Artis
* **Eksperimen Pemodelan:** 20 konfigurasi ($k=2..6$) membandingkan **K-Means (`k-means++`)** dan **Agglomerative Clustering** (`ward`, `complete`, `average`)
* **Model Klastering Terpilih:** **K-Means ($k=3$)**
  * *Silhouette Score:* **0,4856** (unggul atas Agglomerative Ward `0,4670` dengan tingkat kesepakatan silang **91,33%**)
  * *Davies-Bouldin Index (DBI):* **0,7090**
* **Implementasi Visualisasi:** Dashboard Web Interaktif **HTML5 / CSS / JavaScript** (pengganti Streamlit atas persetujuan dosen pengampu), memuat 100% data aktual hasil ekspor Python, dilengkapi audio preview 30 detik & sebaran 1.226 artis.
* **Dokumentasi Audit & Bahan Laporan (BAB I–V):** [`docs/README.md`](docs/README.md)
* **Dokumentasi Pengerjaan Teknis (2 Model, 20 Eksperimen, & Implementasi):** [`docs/DOKUMENTASI_PENGERJAAN.md`](docs/DOKUMENTASI_PENGERJAAN.md)
* **Fitur Utama yang Digunakan:**
  1. `Weeks on Chart`: Durasi daya tahan lagu bertahan di tangga lagu mingguan.
  2. `Peak Rank`: Posisi peringkat tertinggi yang pernah dicapai oleh lagu.
  3. `Top 10 Share`: Proporsi/frekuensi kemunculan lagu di zona 10 besar tangga lagu.

---

## 🎯 Hasil Segmentasi Klaster & Rekomendasi Bisnis

| Klaster | Nama Segmen | Jumlah Lagu | Proporsi (%) | Median Weeks | Median Peak | Median Top 10 | Karakteristik & Rekomendasi Strategi |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **0** | **Moderate Catalog Gold** | 1,840 | 47.18% | 24 mg | #41 | 0.0% | **Evergreen Pop:** Lagu pop berkualitas stabil dengan daya tahan tinggi. **Strategi:** Maksimalkan penempatan pada playlist harian/santai (*Lofi, Acoustic, Chill*) serta monetisasi jangka panjang. |
| **1** | **Chart Dominators** | 261 | 6.69% | 61 mg | #2 | 21.35% | **Mega Hits:** Penguasa pasar dengan sirkulasi radio dan tangga lagu masif. **Strategi:** Kampanye pemasaran 360 derajat, tur konser, *brand endorsement* premium, dan jangkar playlist editorial. |
| **2** | **Viral Transient** | 1,799 | 46.13% | 2 mg | #140 | 0.0% | **Hits Musiman/Pendatang Baru:** Lagu dengan siklus hidup pendek yang dipicu tren sesaat. **Strategi:** Rilis cepat konten turunan (*remix, acoustic, live session*) dan konversi pendengar tren menjadi *loyal fans*. |

---

## ✨ Fitur Utama Dashboard
1. **Desain Hibrida Modern (Spotify Desktop + Pulse Bento Grid):**
   * Tata letak responsif 3-kolom (Sidebar Navigasi, Main Stage, dan Dynamic Music Inspector Panel).
   * Mini Player Bar ala Spotify Desktop di bagian bawah.
2. **Sistem Tema Ganda (Dark Mode & Light Mode):**
   * *Dark Mode:* Dominasi warna Spotify Dark (`#090A0A`, `#121212`, `#181818`) dengan aksen Spotify Green (`#1ED760`).
   * *Light Mode:* Kanvas modern `#F5F7F6` dengan kartu putih bersih dan *airy mesh gradient*.
   * Preferensi tema disimpan secara persisten di `localStorage`.
3. **4 Tab Konten Interaktif:**
   * **1. Ringkasan & EDA:** Visualisasi distribusi metrik tangga lagu dan komposisi klaster (*Chart.js*).
   * **2. Komparasi Model:** Evaluasi metrik $k=2$ sampai $k=8$, pembanding Hierarchical Clustering, serta kurva *Elbow* dan *Silhouette*.
   * **3. Hasil Segmentasi:** Scatter plot 2D PCA (*interactive dots*) dan kartu profil strategi bisnis musik.
   * **4. Eksplorasi Lagu:** Tabel *tracklist* interaktif dengan filter pencarian real-time, filter klaster, pengurutan, dan paginasi.
4. **Interactive Music Inspector:**
   * Menampilkan piringan vinyl berputar secara langsung saat pengguna mengeklik baris lagu di tabel atau kartu klaster.

---

## 📁 Struktur Direktori Proyek

```text
Dashboard_ClusteringSpotify03/
├── index.html                                        # Antarmuka utama dashboard
├── css/
│   └── custom.css                                    # Desain sistem, variabel CSS, tema & animasi
├── js/
│   └── app.js                                        # Logika fetch JSON, filter, sort & render Chart.js
├── data/
│   └── dashboard_data.json                           # Data hasil ekspor pemodelan Google Colab
├── dashboard_data.json                               # Berkas data root fallback
├── docs/
│   ├── README.md                                     # Audit panduan resmi & bahan laporan BAB I–V
│   └── DOKUMENTASI_PENGERJAAN.md                     # Alur pengerjaan, 20 uji model & implementasi web
├── evaluasi_model.csv                                # Hasil metrik evaluasi 20 model (k=2..6)
├── evaluasi_model.json                               # JSON hasil evaluasi k-means & hierarchical
├── hasil_label_klaster_spotify.csv                   # Dataset lengkap dengan label klaster & PCA
├── Profil_Klaster_dan_Strategi_Bisnis_Spotify.docx   # Laporan interpretasi strategi musik Bab IV
└── README.md                                         # Dokumentasi proyek
```

---

## 🚀 Panduan Menjalankan

Aplikasi ini dibangun menggunakan arsitektur antarmuka murni (**HTML5, Tailwind CSS, Vanilla JavaScript, Chart.js**), sehingga tidak memerlukan kompilasi rumit (*zero build setup*).

### Menggunakan Python Local Server (Direkomendasikan)
Buka terminal pada direktori proyek, lalu jalankan:
```bash
python -m http.server 8000
```
Buka peramban Anda di [http://localhost:8000](http://localhost:8000).

### Menggunakan Ekstensi VS Code
1. Buka folder proyek di Visual Studio Code.
2. Klik kanan pada `index.html` dan pilih **"Open with Live Server"**.
