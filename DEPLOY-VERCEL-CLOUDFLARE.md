# Panduan Hosting Catatan di Vercel (Dengan Fitur Scan Struk)

Aplikasi **Catatan** sudah dilengkapi **Vercel Serverless Functions** (`api/scan-receipt.ts` & `api/health.ts`) serta konfigurasi `vercel.json` sehingga **Dashboard, Firebase, PWA, dan fitur Scan Struk Pembelian** berjalan penuh di Vercel.

---

## 1. Deploy ke Vercel (Lewat GitHub — Paling Praktis)

1. Ekstrak file `anggafinance-source.zip` lalu upload / push seluruh isinya (termasuk folder `api/`, `shared/`, `src/`, `public/`, `vercel.json`, `package.json`) ke repository GitHub Anda.
2. Buka **[vercel.com](https://vercel.com)** → **Add New… → Project** → pilih repository GitHub Anda (**Import**).
3. Biarkan pengaturan build sesuai deteksi otomatis (atau pastikan):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Sebelum atau sesudah klik **Deploy**, buka **Environment Variables** pada proyek tersebut lalu tambahkan:
   - **Key**: `GEMINI_API_KEY`
   - **Value**: API key Gemini Anda dari `https://aistudio.google.com/apikey`
   - **Environments**: centang `Production`, `Preview`, dan `Development`.
5. Jika `GEMINI_API_KEY` ditambahkan setelah deploy pertama, buka tab **Deployments** → klik menu titik tiga (`...`) pada deployment terakhir → **Redeploy**.

*(Alternatif lewat terminal laptop: jalankan `npx vercel --prod` dan tambahkan secret lewat `npx vercel env add GEMINI_API_KEY`.)*

---

## 2. Pengaturan Wajib Firebase (`catatan-angga`)

Agar **Masuk dengan Google** dan penyimpanan Cloud berjalan di domain Vercel Anda:
1. Buka **Firebase Console** → project `catatan-angga`.
2. Di **Authentication → Sign-in method**, pastikan provider **Google** aktif.
3. Di **Authentication → Settings → Authorized domains**, klik **Add domain** lalu masukkan domain Vercel Anda (contoh: `uangangan.vercel.app`).
4. Di **Firestore Database → Rules**, pastikan `firestore.rules` terbaru sudah dipublikasikan.

---

## 3. Cek Setelah Online

- Buka `https://<domain-anda>.vercel.app/api/health` → harus menampilkan `{"ok":true,"platform":"vercel"}`.
- Buka halaman utama, coba login Google atau Mode Tamu, muat ulang halaman di tab mana pun, dan uji fitur **Scan Struk**.
