# NutriBudget — GitHub Copilot Workspace Instructions

## 1. Gambaran Proyek & Tech Stack
NutriBudget adalah aplikasi web monorepo untuk pelacakan makronutrien harian, efisiensi biaya protein (`protein_per_10k`), dan analitik berat badan/pengeluaran.
- **Backend (`backend/`):** Laravel 12, PHP 8.3+, Laravel Sanctum (`auth:sanctum`), MySQL 8.
- **Frontend (`frontend/`):** React 19, Vite, Tailwind CSS, Recharts, Axios, `lucide-react`.

## 2. Batasan Keamanan & Kebersihan Workspace
- **Dilarang membaca atau memodifikasi:** `.env`, `backend/vendor/`, `frontend/node_modules/`, dan file migrasi database lama yang sudah berjalan.
- **Zero Dependency Bloat:** Jangan menambahkan package baru ke `composer.json` atau `package.json` tanpa persetujuan eksplisit. Manfaatkan library yang sudah terpasang (`lucide-react`, Recharts, Carbon).
- **Minimal Diff:** Hanya ubah baris yang relevan dengan tugas. Hindari duplikasi route di `routes/api.php` atau import yang tidak terpakai.

## 3. Standar Arsitektur Backend (`backend/`)
- **Thin Controllers:** Controller di `app/Http/Controllers/Api/` hanya bertugas menerima request tervalidasi, memanggil Service, dan mengembalikan `JsonResponse`. Dilarang menulis validasi inline atau query Eloquent kompleks di dalam Controller.
- **Validasi Input:** Selalu gunakan kelas `FormRequest` khusus di `app/Http/Requests/` sehingga input tidak valid otomatis mengembalikan HTTP `422`.
- **Business Logic & Query:** Pisahkan kalkulasi dan agregasi database ke kelas `Service` di `app/Services/`. Gunakan agregasi SQL (`COUNT`, `SUM`) untuk mencegah N+1 query dan selalu tangani pembagian nol (*division by zero*). Gunakan `DB::transaction()` untuk operasi tulis multi-tabel.
- **Kontrak Respons JSON:** Endpoint baru wajib mengikuti format standar:
  ```json
  {
    "message": "Pesan ringkas berbahasa Indonesia.",
    "data": {}
  }