# Audit Proyek & Dokumentasi Penyusunan Laporan (BAB I–V)
**Final Project Data Mining — Kelompok 3**  
**Judul Proyek:** Komparasi K-Means dan Agglomerative Hierarchical Clustering dalam Segmentasi Performa Lagu Populer pada Tangga Lagu Spotify Indonesia

---

## 1. Ringkasan Eksekutif Audit Terhadap Panduan Resmi FP Data Mining

Dokumen ini disusun sebagai hasil audit teknis terhadap seluruh berkas pada repositori `FPDATMIN_KELOMPOK3_CLUSTERING` dengan mengacu langsung pada **Ringkasan Panduan FP Data Mining (Desember 2026)**, sekaligus menjadi **acuan utama penyusunan Laporan Akhir (BAB I–V)** dan persiapan presentasi.

> **Dokumentasi Terkait:** Lihat alur pengerjaan teknis lengkap, tabel seluruh 20 eksperimen model (`K-Means`, `Agglomerative Ward`, `Complete`, `Average`), alasan seleksi model, serta implementasinya pada fitur web di [`DOKUMENTASI_PENGERJAAN.md`](DOKUMENTASI_PENGERJAAN.md).

> **Catatan Persetujuan Teknologi Visualisasi:**  
> Peralihan implementasi dashboard interaktif dari **Streamlit** ke **HTML5 + Tailwind CSS + Vanilla JavaScript (Chart.js)** telah **dikonfirmasi dan disetujui oleh dosen pengampu**. Seluruh visualisasi tetap bersumber 100% dari hasil ekspor pemodelan Python (`dashboard_data.json` & `evaluasi_model.json`) tanpa angka dummy.

---

## 2. Audit Matriks Penilaian & Kesiapan Luaran (100 Poin)

| No | Komponen Penilaian | Bobot | Status Audit Saat Ini | Bukti / Berkas Terkait | Tindak Lanjut yang Masih Diperlukan |
| :-: | :--- | :-: | :--- | :--- | :--- |
| 1 | Perumusan kasus, masalah, tujuan, task | 10 | **Siap (bahan lengkap)** | Bagian BAB I di dokumen ini | Susun ke laporan PDF akhir & sesuaikan gaya penulisan kampus |
| 2 | Dataset & Data Understanding | 15 | **Perlu lengkapi raw CSV** | `hasil_label_klaster_spotify.csv` (3.900 baris, 1.226 artis) | **Wajib lampirkan dataset mentah hasil scraping Kworb (sebelum cleaning)** + bukti jumlah baris sebelum/sesudah cleaning |
| 3 | Data Preparation | 15 | **Perlu lampirkan `.ipynb`** | Formula `Top10_Share = Weeks_Top10 / Weeks_on_Chart` terverifikasi (0 mismatch) | **Wajib sertakan notebook Python (`.ipynb`)** yang memuat proses cleaning, penanganan duplikat/missing value, dan scaling |
| 4 | Modeling / Proses Data Mining | 15 | **Sangat Baik** | `evaluasi_model.csv` & `evaluasi_model.json` (20 eksperimen: K-Means + Agglomerative Ward/Complete/Average, $k=2..6$) | Pastikan kode modeling di `.ipynb` persis menghasilkan angka di `evaluasi_model.csv` |
| 5 | Evaluation / Validation | 10 | **Sangat Baik** | Silhouette Score, Davies-Bouldin Index (DBI), Inertia, distribusi anggota, & *crosstab agreement* 91,33% | Jelaskan secara eksplisit mengapa Complete & Average ditolak meski Silhouette-nya lebih tinggi (efek outlier/distribusi timpang) |
| 6 | Pembahasan & Interpretasi | 10 | **Sangat Baik** | `Profil_Klaster_dan_Strategi_Bisnis_Spotify.docx` + analisis outlier & PCA di dokumen ini | Gabungkan draf BAB IV `.docx` dengan analisis outlier hijau, duplikat Track ID, & keterbatasan PCA |
| 7 | Visualisasi EDA & Hasil Akhir | 10 | **Siap (Disetujui HTML/CSS/JS)** | `index.html`, `css/custom.css`, `js/app.js`, `data/dashboard_data.json` | Aktifkan **GitHub Pages** agar ada tautan publik aktif untuk dimasukkan ke PDF Link Dashboard |
| 8 | Kesimpulan & Saran | 5 | **Siap (bahan lengkap)** | Bagian BAB V di dokumen ini | Pastikan tiap poin kesimpulan menjawab langsung rumusan masalah di BAB I |
| 9 | Kualitas Laporan | 5 | **Dalam penyusunan** | Draf baru mencakup BAB IV (`.docx`) | Gabungkan seluruh BAB I–V ke PDF yang rapi dan konsisten angkanya |
| 10 | Kelengkapan Dataset, Python, Link | 5 | **Perlu dilengkapi** | Repositori web & CSV hasil sudah ada | Kumpulkan 4 luaran resmi dengan format penamaan `FP-DM-[KELAS]-03-...` |
| | **TOTAL** | **100** | | | |

---

## 3. Hasil Audit Teknis Data, Model, & Dashboard

### 3.1. Audit Konsistensi Berkas & Rekonsiliasi Jumlah Data (3.900 vs 3.895)
Seluruh berkas output yang ada di repositori saat ini telah diaudit menggunakan skrip verifikasi otomatis:
* **`hasil_label_klaster_spotify.csv`:** **3.900 baris**, 0 sel kosong (*missing value* = 0), 9 kolom (`Row_Number`, `Artist`, `Title`, `Weeks_on_Chart`, `Weeks_Top10`, `Peak_Rank`, `Top10_Share`, `Cluster_KMeans`, `Cluster_Agglomerative`).
* **`data/dashboard_data.json` & `dashboard_data.json`:** Identik 100% (`3.900` lagu, `1.226` artis unik, `20` baris evaluasi model, `3` profil klaster).
* **`evaluasi_model.csv` & `evaluasi_model.json`:** Identik 100% (`20` skenario eksperimen; total anggota pada K-Means $k=3$ adalah `1.840 + 261 + 1.799 = 3.900`).
* **`Profil_Klaster_dan_Strategi_Bisnis_Spotify.docx`:** Konsisten menyebut total `3.900` lagu (`1.840`, `261`, `1.799`).
* **Verifikasi Formula Fitur:** Cek ulang `Top10_Share == Weeks_Top10 / Weeks_on_Chart` pada seluruh 3.900 baris menghasilkan **0 ketidaksesuaian** (toleransi `< 0,01`).

> **Tindakan Wajib untuk Rekonsiliasi Laporan:**  
> Panduan mencatat riwayat lama pernah menyebut angka **3.895 entri**, sedangkan seluruh output aktual saat ini adalah **3.900 entri**. Sebelum menyerahkan laporan PDF, pastikan seluruh BAB I–V dan notebook Colab final **menggunakan satu angka final yang terverifikasi (3.900 entri)** serta menuliskan dengan transparan jumlah baris mentah sebelum *cleaning* dan jumlah baris yang dibuang (jika ada).

### 3.2. Temuan Kualitas Data: Duplikat `(Artist, Title)` & Encoding Karakter
Hasil audit mendeteksi dua hal penting yang sangat bernilai untuk dibahas secara jujur di **BAB III (Data Preparation)** dan **BAB IV (Pembahasan)**:
1. **39 Pasangan `(Artist, Title)` Muncul Lebih dari Satu Kali (40 baris ekstra; 3.860 pasangan unik dari 3.900 baris):**
   * Contoh nyata:
     * *Pamungkas – To the Bone*: muncul 2x (`341 mg, Peak #1, Klaster 0` vs `2 mg, Peak #187, Klaster 2`).
     * *Stephen Sanchez – Until I Found You*: muncul 2x (`79 mg, Peak #9, Klaster 0` vs `63 mg, Peak #4, Klaster 1`).
     * *BTS – Butter*: muncul 2x (`57 mg, Peak #1, Klaster 1` vs `7 mg, Peak #28, Klaster 0`).
     * *Nadhif Basalamah – kota ini tak sama tanpamu*: muncul 2x (`52 mg, Peak #1, Klaster 1` vs `28 mg, Peak #16, Klaster 0`).
   * **Penjelasan Domain:** Pada sumber **Kworb Spotify Charts**, satu lagu dapat memiliki lebih dari satu **Spotify Track ID** (misalnya versi *single*, *album*, *deluxe*, *edit*, atau *re-release*), sehingga dicatat sebagai entri chart terpisah. Jadi ini bukan duplikasi baris identik, melainkan perbedaan entri rilis. Dalam penelitian ini, unit observasi adalah **entri lagu pada tangga lagu (track-level chart entry)**, dan penyatuan berbasis judul/artis dicatat sebagai saran pengembangan di BAB V.
2. **Karakter Non-ASCII Minor:** Ditemukan sedikit teks artis dengan isu encoding UTF-8/Latin-1 dari hasil scraping (contoh: `eÅ„au - Sesi Potret`). Disarankan melakukan normalisasi encoding (`utf-8`) pada tahap pembersihan teks di notebook apabila melakukan *re-run*.

### 3.3. Audit Perbandingan Model & Validasi Silang (K-Means vs Agglomerative)
Dari 20 eksperimen pada rentang $k = 2..6$:
* **Mengapa Agglomerative `complete` dan `average` ditolak meski Silhouette-nya tinggi (0,56–0,81)?**  
  Keduanya mengalami *chaining/outlier isolation*: pada $k=3$, `complete` menghasilkan sebaran `C0: 174 | C1: 11 | C2: 3.715` (95,3% lagu menumpuk di satu klaster) dan `average` menghasilkan `C0: 3.873 | C1: 11 | C2: 16` (99,3% lagu di satu klaster). Nilai Silhouette tinggi semata-mata karena 11–16 lagu ekstrem dipisahkan dari populasi utama, sehingga tidak layak untuk segmentasi bisnis.
* **Head-to-Head Model Sehat ($k=3$): K-Means vs Agglomerative `ward`:**
  * **K-Means (`k-means++`, $k=3$):** Silhouette = **0,4856** (lebih tinggi), DBI = **0,7090**, Inertia = **3.903,00**, Distribusi = `C0: 1.840 | C1: 261 | C2: 1.799`.
  * **Agglomerative (`ward`, $k=3$):** Silhouette = **0,4670**, DBI = **0,6984** (selisih tipis 0,0106), Distribusi = `C0: 2.178 | C1: 1.491 | C2: 231`.
* **Validasi Kesepakatan Antar Algoritma (*Cross-Algorithm Agreement*):**  
  Tabulasi silang antara label `Cluster_KMeans` dan `Cluster_Agglomerative` (Ward, $k=3$) pada `hasil_label_klaster_spotify.csv`:

| K-Means ($k=3$) \ Agglomerative Ward ($k=3$) | Agg C0 (Moderate) | Agg C1 (Viral) | Agg C2 (Dominators) | Total K-Means |
| :--- | :---: | :---: | :---: | :---: |
| **K-Means C0 (Moderate Catalog Gold)** | **1.840** | 0 | 0 | **1.840** |
| **K-Means C1 (Chart Dominators)** | 30 | 0 | **231** | **261** |
| **K-Means C2 (Viral Transient)** | 308 | **1.491** | 0 | **1.799** |
| **Total Agglomerative Ward** | **2.178** | **1.491** | **231** | **3.900** |

  * Tingkat kesepakatan sejalan (*aligned agreement*): **3.562 / 3.900 = 91,33%**. Ini membuktikan bahwa struktur 3 segmen benar-benar kokoh di dalam data, bukan kebetulan satu algoritma saja.

### 3.4. Audit Outlier Ekstrem & Proyeksi PCA 2D
* **Klarifikasi Titik Hijau Ekstrem (Kandidat Outlier, Bukan Noise):**  
  Pada sebaran PCA 2D, titik-titik hijau (Klaster 1) yang menjauh di sisi `PCA_2` tinggi (`7,6` hingga `11,32`) merupakan lagu dengan **`Top10_Share` sangat ekstrem (75%–100%)**:
  * *Faris Adam – Stecu* (`Weeks=1`, `Peak=#3`, `Top10_Share=100%`, `PCA=(-5,46; 11,32)`) — lagu baru debut langsung di Top 3 sehingga rasionya 1/1 = 100%.
  * *Taylor Swift – ME!* (`Weeks=3`, `Peak=#6`, `Top10_Share=100%`, `PCA=(-5,75; 11,14)`).
  * *Sam Smith – Too Good At Goodbyes - Edit* (`Weeks=8`, `Peak=#1`, `Top10_Share=100%`, `PCA=(-6,18; 10,89)`).
  * *Tulus – Teh Hijau* (`Weeks=22`, `Peak=#1`, `Top10_Share=95,5%`, `PCA=(-6,37; 10,11)`).
  * *BLACKPINK – DDU-DU DDU-DU - KR Ver.* (`Weeks=30`, `Peak=#1`, `Top10_Share=86,7%`, `PCA=(-6,03; 9,03)`).
  * **Kesimpulan Audit:** Titik-titik tersebut adalah fenomena nyata tangga lagu (*genuine high-impact releases* dan efek penyebut kecil pada rasio `Top10_Share`), sehingga tepat untuk **dipertahankan (tidak dihapus)** dan dijelaskan pada BAB IV.
* **Klarifikasi PCA:**  
  * PCA 2D (`PCA_1` dan `PCA_2`) hanya digunakan untuk **visualisasi sebaran di bidang 2 dimensi**, **bukan** sebagai akurasi model klastering dan harus dipastikan di notebook apakah input model adalah 3 fitur terstandarisasi asli (bukan komponen PCA).
  * Varians `PCA_1` = `1,9712` dan `PCA_2` = `0,7825` (jumlah = `2,7537` dari total varians `3,00` pada 3 fitur terstandarisasi, atau **~91,79%**; verifikasi angka eksak `pca.explained_variance_ratio_` langsung dari notebook Colab final).
  * Adanya sedikit area berdekatan di batas PCA 2D tidak otomatis berarti tumpang tindih di ruang fitur 3D asli karena proyeksi 3D → 2D selalu menyisakan ~8–12% varians yang tidak terproyeksi.

### 3.5. Audit Dashboard HTML/CSS/JS
* Seluruh 4 tab (Ringkasan & EDA, Perbandingan Model, Hasil Klaster, Daftar Lagu) memuat data riil dari `data/dashboard_data.json` tanpa angka dummy.
* Seluruh kontrol interaktif telah diverifikasi aktif (52 ID DOM cocok, 39 tombol terhubung event listener, 0 error sintaks JS): Bilah Sisi (*fixed sidebar* tidak ikut ter-scroll & bisa buka/tutup), filter pencarian & reset, sort kolom, paginasi, filter algoritma 20 model, filter klaster PCA 2D, Panel Detail lagu/klaster yang bisa di-scroll penuh, serta Mini Player interaktif.

---

## 4. Kerangka & Bahan Lengkap Laporan Akhir (BAB I – BAB V)

Bagian berikut disusun sesuai struktur **Poin 6 Panduan Resmi** agar dapat langsung dijadikan kerangka penulisan laporan PDF (`FP-DM-[KELAS]-03-REPORT.pdf`).

### BAB I — Pendahuluan
1. **Latar Belakang:** Pertumbuhan konsumsi musik digital di Indonesia menjadikan tangga lagu mingguan Spotify Indonesia (*Spotify Weekly Charts*) sebagai indikator utama kinerja komersial lagu. Namun, setiap lagu memiliki pola siklus hidup yang sangat berbeda—sebagian hanya viral sesaat, sebagian awet di papan tengah, dan sebagian kecil mendominasi Top 10 selama berbulan-bulan. Tanpa pengelompokan berbasis data, label rekaman, musisi independen, dan kurator playlist kesulitan mengalokasikan anggaran promosi secara tepat sasaran.
2. **Rumusan Masalah:**
   * Bagaimana karakteristik distribusi performa lagu populer pada tangga lagu mingguan Spotify Indonesia berdasarkan durasi bertahan (*Weeks on Chart*), posisi puncak (*Peak Rank*), dan porsi dominasi 10 besar (*Top 10 Share*)?
   * Algoritma manakah yang memberikan hasil segmentasi terbaik antara **K-Means** dan **Agglomerative Hierarchical Clustering** berdasarkan metrik evaluasi internal (*Silhouette Score*, *Davies-Bouldin Index*) dan kelayakan distribusi klaster?
   * Bagaimana profil tiap segmen lagu yang terbentuk serta implikasi strategi bisnis musik yang tepat untuk masing-masing segmen?
3. **Tujuan Penelitian:** Menjawab ketiga rumusan masalah di atas melalui implementasi *Cluster Analysis* mengikuti kerangka CRISP-DM serta menyajikan hasilnya dalam dashboard analitik interaktif.
4. **Batasan Masalah:**
   * Data bersumber dari arsip tangga lagu mingguan Spotify Indonesia yang diperoleh melalui scraping situs **Kworb.net** (`3.900` entri lagu dari `1.226` artis).
   * Fitur klastering dibatasi pada 3 indikator performa tangga lagu (`Weeks_on_Chart`, `Peak_Rank`, `Top10_Share`), tanpa fitur audio (*danceability/energy*) maupun data demografi pendengar.
   * Unit analisis adalah entri lagu di chart (sehingga versi rilis berbeda dari judul yang sama dapat muncul sebagai entri terpisah).

### BAB II — Metodologi (Kerangka CRISP-DM)
1. **Business Understanding:** Mendefinisikan kebutuhan segmentasi katalog tangga lagu untuk mendukung keputusan promosi, penempatan playlist, dan manajemen siklus hidup lagu.
2. **Data Understanding:** Mengaudit sumber scraping Kworb, tipe data, rentang nilai, kemiringan distribusi (*skewness*), keberadaan *missing value*, dan identifikasi entri duplikat/ekstrem.
3. **Data Preparation:**
   * Pembersihan data (*cleaning*) dan verifikasi nilai numerik.
   * Rekayasa fitur (*feature engineering*): membentuk `Top10_Share = Weeks_Top10 / Weeks_on_Chart` untuk menangkap intensitas dominasi Top 10 secara proporsional terhadap lama tayang.
   * Transformasi & penskalaan fitur (*scaling*) agar perbedaan rentang nilai (`Weeks_on_Chart` 1–557, `Peak_Rank` 1–200, `Top10_Share` 0–1) tidak membiaskan perhitungan jarak Euclidean.
   * Catatan penting: **Peak Rank** bersifat terbalik (*lower is better*: `#1` lebih baik daripada `#200`).
4. **Modeling:** Melakukan komparasi sistematis antara dua keluarga algoritma klastering pada $k = 2$ sampai $k = 6$:
   * **K-Means** (`init='k-means++'`) — algoritma berbasis partisi dan centroid.
   * **Agglomerative Hierarchical Clustering** dengan 3 metode tautan (**`ward`**, **`complete`**, **`average`**) — algoritma hierarkis *bottom-up*.
5. **Evaluation:** Membandingkan model berdasarkan **Silhouette Score** ($\uparrow$), **Davies-Bouldin Index / DBI** ($\downarrow$), **Elbow Method / Inertia** (khusus K-Means), **keseimbangan distribusi klaster**, dan **stabilitas lintas algoritma**.
6. **Deployment:** Mengekspor hasil pemodelan Python ke format JSON/CSV dan menyajikannya melalui **Web Dashboard Interaktif (HTML5, CSS/Tailwind, JavaScript/Chart.js)** sesuai persetujuan dosen pengampu.

### BAB III — Hasil
#### 3.1. Ringkasan Statistik Deskriptif Data (N = 3.900 Lagu, 1.226 Artis)
| Fitur | Minimum | Median | Rata-rata | Maksimum | Karakteristik Distribusi |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `Weeks_on_Chart` | 1 | 9,0 | 28,56 | 557 | Sangat miring ke kanan (*right-skewed*); mayoritas lagu berumur pendek, sebagian katalog abadi hingga >500 minggu (*Payung Teduh*, *Tulus*, *Sheila On 7*). |
| `Weeks_Top10` | 0 | 0,0 | 1,43 | 78 | Terkonsentrasi di angka 0; mayoritas lagu tidak pernah masuk Top 10. |
| `Peak_Rank` | #1 | #81 | #85,95 | #200 | Tersebar merata dari #1 hingga #200 (semakin kecil semakin baik). |
| `Top10_Share` | 0,00% | 0,00% | 2,11% | 100,00% | Sangat terpusat di 0%; hanya 12,0% lagu (`468/3.900`) yang pernah mencicipi Top 10, dan hanya 6,69% yang mendominasi (Klaster 1). |

#### 3.2. Ringkasan Hasil Uji 20 Konfigurasi Model (Ringkasan Utama)
| Algoritma | Metode | $k$ | Inertia | Silhouette ($\uparrow$) | DBI ($\downarrow$) | Distribusi Anggota | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **K-Means** | `k-means++` | 2 | 6.428,82 | 0,4556 | 0,8789 | C0: 1.803 \| C1: 2.097 | Baseline |
| **K-Means** | **`k-means++`** | **3** | **3.903,00** | **0,4856** | **0,7090** | **C0: 1.840 \| C1: 261 \| C2: 1.799** | **Terpilih** |
| **K-Means** | `k-means++` | 4 | 2.930,72 | 0,4172 | 0,8150 | C0: 1.024 \| C1: 1.287 \| C2: 1.359 \| C3: 230 | Kandidat |
| **K-Means** | `k-means++` | 5 | 2.154,50 | 0,4261 | 0,7425 | C0: 1.306 \| C1: 26 \| C2: 1.044 \| C3: 1.244 \| C4: 280 | Kandidat |
| **K-Means** | `k-means++` | 6 | 1.803,36 | 0,3772 | 0,8115 | C0: 1.019 \| C1: 642 \| C2: 26 \| C3: 1.003 \| C4: 267 \| C5: 943 | Kandidat |
| Agglomerative | `ward` | 2 | — | 0,4221 | 0,8082 | C0: 2.409 \| C1: 1.491 | Pembanding |
| **Agglomerative** | **`ward`** | **3** | **—** | **0,4670** | **0,6984** | **C0: 2.178 \| C1: 1.491 \| C2: 231** | **Runner-Up** |
| Agglomerative | `ward` | 4 | — | 0,4017 | 0,8490 | C0: 231 \| C1: 1.491 \| C2: 1.318 \| C3: 860 | Pembanding |
| Agglomerative | `complete` | 3 | — | 0,5608 | 0,5121 | C0: 174 \| C1: 11 \| C2: 3.715 | Timpang (Outlier) |
| Agglomerative | `average` | 3 | — | 0,7016 | 0,5115 | C0: 3.873 \| C1: 11 \| C2: 16 | Timpang (Outlier) |

*(Tabel lengkap 20 baris tersedia pada `evaluasi_model.csv` dan dapat difilter langsung di Tab 2 Dashboard).*

#### 3.3. Profil Statistik 3 Klaster Terpilih (K-Means, $k=3$)
| Klaster | Nama Segmen | Jumlah Lagu | Proporsi | Weeks (Med / Mean / Range) | Peak Rank (Med / Mean / Range) | Top 10 Share (Med / Mean / Range) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **0** | **Moderate Catalog Gold** | 1.840 | 47,18% | 24,0 / 46,60 (2–557) | #41 / #45,79 (#1–#156) | 0,00% / 0,74% (0–14,29%) |
| **1** | **Chart Dominators** | 261 | 6,69% | 61,0 / 72,82 (1–348) | #2 / #3,03 (#1–#9) | 21,35% / 26,29% (11,59–100%) |
| **2** | **Viral Transient** | 1.799 | 46,13% | 2,0 / 3,70 (1–30) | #140 / #139,06 (#43–#200) | 0,00% / 0,00% (0–0%) |

### BAB IV — Pembahasan
Poin kunci yang wajib ditekankan pada BAB IV (tidak sekadar mengulang tabel BAB III):
1. **Makna Bisnis di Balik Struktur 3 Segmen:** Pasar Spotify Indonesia sangat terpolarisasi menjadi dua massa besar yang hampir seimbang—katalog jangka panjang papan tengah (`47,18%`) dan lagu berumur pendek (`46,13%`)—serta satu puncak sempit berisi `6,69%` mega-hits penguasa Top 10.
2. **Perbandingan K-Means vs Agglomerative:**
   * Nilai metrik internal yang tinggi tidak otomatis berarti model terbaik secara bisnis (dibuktikan oleh `complete` & `average` yang hanya mengisolasi 11–16 lagu ekstrem).
   * K-Means ($k=3$) dan Agglomerative Ward ($k=3$) sepakat pada **91,33%** data, mengonfirmasi keandalan pola 3 klaster. K-Means dipilih karena unggul pada Silhouette Score (`0,4856` vs `0,4670`), patahan Elbow yang tegas di $k=3$, serta memiliki centroid eksplisit sehingga mudah memprediksi segmen lagu baru.
3. **Analisis Outlier Hijau (Klaster 1):** Lagu dengan `Top10_Share` 80%–100% (seperti *Stecu*, *ME!*, *Teh Hijau*, *DDU-DU DDU-DU*) bukan noise melainkan rilis berdampak tinggi atau lagu baru yang langsung debut di Top 10 (`Weeks` kecil → rasio 100%).
4. **Keterbatasan PCA 2D & Karakteristik Data Kworb:**
   * Proyeksi PCA 2D hanya untuk visualisasi; batas berdekatan antar titik di 2D bukan bukti gagalnya pemisahan pada ruang 3 fitur asli.
   * Adanya 39 pasangan `(Artist, Title)` ganda mencerminkan struktur Track ID berbeda di Spotify/Kworb (*single* vs *album/edit*), bukan duplikasi error sistem.
5. **Implikasi Strategi Industri Musik:**
   * **Klaster 0 (*Moderate Catalog Gold*):** Optimalkan penempatan pada playlist harian/mood (*Chill, Acoustic, Lofi*) dan aktivasi ulang di momen nostalgia untuk menjaga pendapatan royalti pasif jangka panjang.
   * **Klaster 1 (*Chart Dominators*):** Fokuskan investasi promo skala besar, tur konser, kerja sama brand komersial, dan jadikan jangkar playlist editorial utama.
   * **Klaster 2 (*Viral Transient*):** Tangkap momentum tren secara cepat lewat rilisan konten turunan (*remix, live session, acoustic*) untuk memperpanjang umur chart dan mengonversi pendengar tren menjadi pengikut tetap artis.

### BAB V — Kesimpulan & Saran
* **Kesimpulan:**
  1. Performa 3.900 lagu Spotify Indonesia menunjukkan ketimpangan tinggi antara daya tahan, posisi puncak, dan penguasaan Top 10, membentuk tiga profil perilaku yang jelas.
  2. **K-Means ($k=3$)** merupakan model terbaik dibandingkan Agglomerative (`ward`, `complete`, `average`) dengan Silhouette **0,4856**, DBI **0,7090**, sebaran proporsional (`47,18%`, `6,69%`, `46,13%`), dan konsistensi silang **91,33%** terhadap Agglomerative Ward.
  3. Ketiga segmen (*Moderate Catalog Gold*, *Chart Dominators*, *Viral Transient*) membutuhkan pendekatan promosi dan pengelolaan katalog yang berbeda, sebagaimana divisualisasikan pada dashboard interaktif.
* **Saran:**
  1. Menambahkan fitur audio Spotify (*energy, valence, tempo, genre*) atau data tren media sosial pada penelitian lanjutan agar segmentasi dapat menghubungkan performa tangga lagu dengan karakteristik musikal.
  2. Melakukan agregasi rilis berdasarkan pasangan unik `Artist + Title` (atau kanonikalisasi Track ID) jika analisis lanjutan difokuskan pada performa karya secara agregat, bukan per entri rilis.
  3. Melakukan pembaruan data scraping secara berkala untuk memantau perpindahan lagu dari Klaster 2 (*Viral Transient*) menuju Klaster 0 atau Klaster 1 dari waktu ke waktu.

---

## 5. Checklist Pra-Pengumpulan & Penamaan Berkas Resmi

Format penamaan resmi dari panduan:  
`FP-DM-[KELAS]-[NO. KELOMPOK]-[JENIS LUARAN]`  
*(Ganti `[KELAS]` dengan kelas aktual, misal `A` / `B` / `C`, dan nomor kelompok `03`)*

| Status | Jenis Luaran | Contoh Nama File Pengumpulan | Keterangan Audit |
| :-: | :--- | :--- | :--- |
| `[ ]` | Laporan Akhir PDF (BAB I–V) | `FP-DM-[KELAS]-03-REPORT.pdf` | Gabungkan seluruh BAB I–V (gunakan bahan bagian 4 di atas + tangkapan layar grafik/dashboard) |
| `[ ]` | Dataset Mentah (Sebelum Cleaning) | `FP-DM-[KELAS]-03-DATASET.csv` | **Wajib ambil dari hasil scraping Kworb asli sebelum cleaning** (jangan hanya CSV berlabel!) |
| `[ ]` | Kode Program Python | `FP-DM-[KELAS]-03-KODEPROGRAM.ipynb` | Unduh notebook Colab final yang memuat scraping/loading, EDA, cleaning, scaling, K-Means, Agglomerative, PCA, & ekspor JSON |
| `[ ]` | PDF Link Dashboard | `FP-DM-[KELAS]-03-LINKDASHBOARD.pdf` | Isi dengan URL live dashboard (GitHub Pages), tautan repositori GitHub, dan catatan persetujuan dosen beralih dari Streamlit ke HTML/CSS/JS |
| `[x]` | Sumber Scraping Dicantumkan | — | Kworb.net — Spotify Indonesia Weekly Charts (sudah tercantum di dashboard & dokumentasi) |
| `[x]` | Komparasi K-Means & Agglomerative | `evaluasi_model.csv` / `.json` | 20 eksperimen ($k=2..6$) dengan Silhouette & DBI aktual |
| `[x]` | Audit Dashboard Tanpa Angka Dummy | `index.html`, `js/app.js`, `data/dashboard_data.json` | 100% angka dimuat dari JSON hasil pemodelan Python |
| `[x]` | Konfirmasi Pengganti Streamlit | — | Sudah dikonfirmasi diperbolehkan menggunakan HTML/CSS/JS |

### Cara Cepat Mengaktifkan Link Publik Dashboard (GitHub Pages)
Agar tautan dashboard bisa dibuka langsung oleh dosen melalui PDF link:
1. Buka repositori GitHub: `https://github.com/deakusuma05/Dashboard_ClusteringSpotify03`
2. Masuk ke menu **Settings → Pages**.
3. Pada bagian **Build and deployment → Source**, pilih **Deploy from a branch**, lalu pilih branch **`main`** dan folder **`/ (root)`**, kemudian klik **Save**.
4. Tunggu 1–2 menit hingga muncul URL aktif:  
   `https://deakusuma05.github.io/Dashboard_ClusteringSpotify03/`
5. Uji tautan tersebut di browser, lalu cantumkan ke dalam file PDF Link Dashboard.
