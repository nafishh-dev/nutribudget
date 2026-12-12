# NutriBudget — GitHub Copilot Workspace Instructions

## 1. Gambaran Proyek & Tech Stack
NutriBudget adalah aplikasi web monorepo untuk pelacakan makronutrien harian, serat (`fiber`), efisiensi biaya protein (`protein_per_1k` dalam g protein / Rp 1.000 dan `cost_per_protein` dalam Rp/g), serta analitik berat badan dan pengeluaran.
- **Backend (`backend/`):** Laravel 12, PHP 8.3+, Laravel Sanctum (`auth:sanctum` Bearer Token), MySQL 8 (Laragon port `3306`).
- **Frontend (`frontend/`):** React 19, Vite, Tailwind CSS, Recharts, Axios, `lucide-react`.
- **Lingkungan Terminal:** Git Bash (MINGW64) di Windows dengan Laragon MySQL port `3306`. Gunakan operator `&&` untuk merangkai perintah berurutan (misalnya `cd backend && php artisan test`)..

## 2. Batasan Keamanan & Kebersihan Workspace
- **Dilarang membaca atau memodifikasi:** `.env`, `backend/vendor/`, `frontend/node_modules/`, `frontend/dist/`, `backend/storage/`, dan file migrasi database lama yang sudah berjalan.
- **Migrasi Database:** Selalu buat file migrasi baru (`php artisan make:migration`) untuk perubahan skema; jangan pernah mengedit file migrasi yang sudah ada.
- **Zero Dependency Bloat:** Jangan menambahkan package baru ke `composer.json` atau `package.json` tanpa persetujuan eksplisit. Manfaatkan library yang sudah terpasang (`lucide-react`, Recharts, Carbon).
- **Minimal Diff:** Hanya ubah baris yang relevan dengan tugas. Hindari duplikasi route di `routes/api.php` atau import yang tidak terpakai.

## 3. Standar Arsitektur Backend (`backend/`)
- **Thin Controllers:** Controller di `app/Http/Controllers/Api/` hanya bertugas menerima request tervalidasi, memanggil Service, dan mengembalikan `JsonResponse`. Dilarang menulis validasi inline atau query Eloquent kompleks di dalam Controller.
- **Validasi Input & Proteksi Anti-IDOR:**
  - Selalu gunakan kelas `FormRequest` khusus di `app/Http/Requests/` sehingga input tidak valid otomatis mengembalikan HTTP `422`.
  - Lakukan normalisasi nilai default (misalnya `fiber` ke `0`) di `prepareForValidation()`. Khusus `Update*Request`, hanya ubah field ke default jika key tersebut benar-benar dikirim (`$this->has('fiber')`) dan bernilai kosong/`null` agar *partial update* tidak menimpa data lama.
  - Wajib terapkan pengecekan kepemilikan resource pada `authorize()` atau policy: pastikan `$resource->user_id !== null && $resource->user_id === $this->user()?->id` dan kembalikan HTTP `403` jika tidak berhak.
- **Invariant Snapshot & Agregasi (`app/Services/`):**
  - Pisahkan kalkulasi ke kelas `Service` (`DailyLogService`, `SmartAdvisorService`, `BudgetOptimizerService`). Gunakan agregasi SQL (`COALESCE(SUM(...), 0)`), tangani pembagian nol (*division by zero*), dan gunakan `DB::transaction()` untuk operasi tulis multi-tabel.
  - `meal_items` menyimpan *snapshot* historis nutrisi (`calories`, `protein`, `carbs`, `fat`, `fiber`, `cost`). Selalu gunakan akses *null-safe* (`$mealItem->foodItem?->...`) dengan fallback ke nilai `meal_items` yang tersimpan karena relasi `food_item_id` memakai `nullOnDelete()`.
  - `daily_logs` menyimpan *snapshot* target harian (`target_budget`, `target_calories`, `target_protein`, `target_carbs`, `target_fat`). Pembaruan target profil user hanya boleh menyinkronkan baris `daily_logs` dengan `log_date >= today`, tanpa mengubah riwayat masa lalu.
- **Kontrak Respons JSON:** Endpoint baru wajib mengikuti format standar:
  ```json
  {
    "message": "Pesan ringkas berbahasa Indonesia.",
    "data": {}
  }
  ```

## 4. Standar Antarmuka Frontend (`frontend/`) — Swiss Monochrome Flat UI
- **Estetika Visual:** Terapkan gaya *flat monochrome* tegas (`zinc`, `neutral`, `black`, `white`) dengan border solid `1px` (`border-zinc-200` atau `border-zinc-900`).
- **Larangan Styling:** **DILARANG** menggunakan gradasi warna (`bg-gradient-*`), *drop shadow* tebal, atau *glassmorphism* dekoratif. Gunakan warna aksen semantik (merah, kuning/amber, hijau) hanya untuk peringatan batas anggaran atau status tercapainya target makro.
- **Tipografi & Form Input:**
  - Gunakan class `font-mono-num` pada seluruh nominal Rupiah (`Rp`), gram makro (`g`), kalori (`kkal`), tanggal, dan rasio efisiensi (`g protein / Rp 1.000`).
  - Elemen `<input>` yang memiliki ikon di sisi kiri **wajib** memakai class `!pl-10` agar teks input tidak bertumpuk dengan ikon.
- **Performa:** Gunakan `useDebounce` untuk input pencarian dan `useMemo` untuk transformasi data grafik Recharts.

## 5. Verifikasi Wajib Sebelum Menyelesaikan Tugas
1. Jalankan `php artisan test` di dalam `backend/` (termasuk pengujian skenario sukses, validasi `422`, dan isolasi anti-IDOR `403`) dan pastikan 100% test lulus.
2. Jalankan `npm run build` di dalam `frontend/` dan pastikan build Vite selesai tanpa error.