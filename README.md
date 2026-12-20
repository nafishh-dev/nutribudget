# NutriBudget — Macronutrient & Protein Cost-Efficiency Tracker

NutriBudget adalah aplikasi pelacakan nutrisi harian yang menggabungkan pencatatan kalori dan makro dengan analisis efisiensi biaya protein. Pengguna dapat membandingkan bahan makanan berdasarkan **Rp per gram protein** (`cost_per_protein`) dan **gram protein per Rp 1.000** (`protein_per_1k`), sehingga keputusan belanja lebih mudah disesuaikan dengan target nutrisi maupun sisa anggaran.

Masalah utama yang diselesaikan NutriBudget adalah sulitnya mengelola kebutuhan protein, kalori, dan biaya makanan secara bersamaan. NutriBudget menyajikan telemetri harian, rekomendasi bahan makanan paling hemat, serta riwayat konsumsi dan berat badan dalam satu alur kerja yang konsisten.

## Fitur Utama

- **Daily Macro & Budget Telemetry + Inline Serving Adjustment**
  - Pantau kalori, protein, karbohidrat, lemak, dan biaya harian secara real time.
  - Sesuaikan jumlah porsi langsung pada item makan tanpa meninggalkan halaman harian.

- **Protein Cost-Efficiency Ranking**
  - Urutkan katalog makanan berdasarkan `protein_per_1k` untuk melihat gram protein yang diperoleh per Rp 1.000.
  - Gunakan `cost_per_protein` untuk membandingkan biaya rupiah yang dibutuhkan per gram protein.

- **Smart Macro-Budget Advisor**
  - Rekomendasikan bahan makanan paling hemat protein berdasarkan sisa protein, sisa kalori, dan sisa anggaran harian.
  - Hitung porsi yang disarankan, perolehan protein, kalori tambahan, serta perkiraan biaya.

- **Copy Previous Day's Meals**
  - Salin menu hari sebelumnya melalui endpoint `copy-from`.
  - Item hasil penyalinan mempertahankan nama makanan historis dan membuat snapshot numerik baru berdasarkan harga terkini pada saat penyalinan.

- **Historical Snapshot Integrity & 14-Day Recharts Analytics**
  - Harian menyimpan target dan agregat historis sehingga perubahan target pengguna tidak mengubah catatan masa lalu.
  - Visualisasikan tren pengeluaran, berat badan, kalori, dan makro hingga 14 hari menggunakan Recharts.

## Tech Stack

| Area | Teknologi |
| --- | --- |
| Backend | Laravel Framework 13.45.0 (Composer constraint: `^13.17`), PHP 8.3+, Laravel Sanctum |
| Database | SQLite (default `backend/.env.example`) atau MySQL 8 |
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Charts | Recharts |
| HTTP Client | Axios |
| Testing | PHPUnit |

## Architecture & Performance Highlights

- **Service-layer recalculation:** `DailyLogService` menjadi sumber tunggal untuk menghitung ulang total kalori, makro, dan biaya harian setelah item berubah.
- **SQL aggregation:** Analitik ringkasan menggunakan agregasi SQL untuk total, rata-rata, dan perbandingan biaya per protein.
- **Historical snapshots:** `daily_logs` menyimpan target harian pada saat log dibuat dan `meal_items` menyimpan nilai nutrisi serta harga yang dihitung pada item tersebut.
- **Composite indexing:** Migrasi tambahan membuat indeks gabungan pada `food_items(is_public, user_id)` untuk mempercepat pencarian katalog milik pengguna dan katalog publik.
- **Debounced search:** Katalog makanan menunda permintaan pencarian selama 300 ms agar pengurangan beban request dan API tetap responsif.
- **Sanctum authentication:** Endpoint aplikasi dilindungi bearer token dengan route autentikasi Laravel Sanctum.

## Ringkasan Skema Database

| Tabel | Peran |
| --- | --- |
| `users` | Akun pengguna, target kalori/makro/budget harian, serta berat saat ini dan target berat. |
| `food_items` | Katalog makanan publik atau milik pengguna, nutrisi per porsi, harga, satuan, dan kategori. |
| `daily_logs` | Target dan snapshot agregat harian untuk satu pengguna pada satu tanggal. |
| `meals` | Pengelompokan makan, misalnya sarapan, makan siang, makan malam, atau snack. |
| `meal_items` | Makanan yang ditambahkan ke meal beserta porsi, nutrisi, biaya, dan snapshot nama makanan. |
| `weight_logs` | Catatan berat harian per pengguna beserta tanggal dan catatan opsional. |

Relasi utama:

- `users` memiliki banyak `daily_logs`, `food_items`, `meals`, dan `weight_logs`.
- `daily_logs` memiliki banyak `meals`.
- `meals` memiliki banyak `meal_items`.
- `meal_items` terhubung ke `food_items` secara opsional untuk melacak sumber katalog.

## Struktur API Utama

API backend tersedia di `/api` dan dilindungi Sanctum, kecuali route register dan login.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| `POST` | `/api/register` | Registrasi pengguna |
| `POST` | `/api/login` | Login dan penerbitan token |
| `GET` | `/api/daily-logs/{date}` | Ambil atau buat snapshot log harian |
| `GET` | `/api/daily-logs/{date}/advisor` | Dapatkan rekomendasi Smart Macro-Budget Advisor |
| `POST` | `/api/daily-logs/{date}/copy-from` | Salin menu dari tanggal lain |
| `POST` | `/api/meals/items` | Tambah makanan ke meal |
| `PATCH` | `/api/meal-items/{mealItem}` | Perbarui porsi item secara inline |
| `DELETE` | `/api/meals/items/{mealItem}` | Hapus item makanan |
| `GET` | `/api/food-items` | Cari dan urutkan katalog makanan |
| `GET` | `/api/analytics/summary?days=14` | Ambil ringkasan dan tren analitik |
| `GET/POST` | `/api/weight-logs` | Ambil atau catat berat badan |

## Local Setup

### Prasyarat

- PHP 8.3+
- Composer
- Node.js 20+
- npm
- MySQL 8 (opsional; proyek dapat menggunakan SQLite)
- Laragon, XAMPP, atau environment PHP lokal

### 1. Kloning dan Masuk ke Direktori

```bash
git clone https://github.com/nafishh-dev/nutribudget.git
cd nutribudget
```

### 2. Setup Backend (Laravel)

```bash
cd backend
composer install
copy .env.example .env
php artisan key:generate
```

#### Opsi A: SQLite (paling cepat untuk development)

Pastikan konfigurasi berikut ada pada `backend/.env`:

```dotenv
DB_CONNECTION=sqlite
APP_TIMEZONE=Asia/Jakarta
SESSION_DRIVER=database
QUEUE_CONNECTION=database
```

Nilai tersebut mengikuti `backend/.env.example`. SQLite menggunakan file `backend/database/database.sqlite`; buat file tersebut jika belum tersedia:

```bash
type nul > database\database.sqlite
```

Kemudian jalankan migrasi dan seeder:

```bash
php artisan migrate --seed
```

#### Opsi B: MySQL 8

Buat database kosong, lalu atur koneksi lokal di `backend/.env` (jangan commit nilai lokal atau kredensial):

```dotenv
DB_CONNECTION=mysql
```

Isi `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` sesuai konfigurasi lokal. Kemudian jalankan migrasi dan seeder:

```bash
php artisan migrate --seed
```

Seeder akan membuat data demo beserta riwayat makanan dan berat badan. Jika autentikasi demo bermasalah setelah menjalankan seeder parsial, sinkronkan ulang pengguna demo dengan:

```bash
php artisan db:seed
```

#### Jalankan Backend

```bash
php artisan serve
```

Backend akan tersedia pada `http://127.0.0.1:8000`; seluruh API berada di bawah `/api`.

### 3. Setup Frontend (React)

Buka terminal baru:

```bash
cd frontend
npm install
```

Konfigurasi URL backend secara opsional melalui `.env.local`:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Nama variabel ini sesuai `frontend/.env.example`. Untuk produksi, atur URL API backend lengkap dengan HTTPS dan akhiran `/api`.

Jalankan development server:

```bash
npm run dev
```

Buka URL Vite yang ditampilkan terminal, biasanya `http://localhost:5173`.

Untuk memeriksa dan membangun versi produksi:

```bash
npm run lint
npm run build
npm run preview
```

### Akun Demo

| Field | Nilai |
| --- | --- |
| Email | `demo@nutribudget.test` |
| Password | `password` |

## Screenshots

Letakkan tangkapan layar pada direktori `docs/screenshots/` lalu gunakan gambar berikut:

### Dashboard Harian

![Dashboard Harian](docs/screenshots/dashboard.png)

### Katalog dan Efisiensi Protein

![Katalog Makanan](docs/screenshots/food-catalog.png)

### Smart Macro-Budget Advisor

![Target](docs/screenshots/target.png)

### Analytics dan Riwayat

![Analytics](docs/screenshots/analytics.png)
