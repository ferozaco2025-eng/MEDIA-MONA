# MEDIA MONA

Website downloader interface untuk tautan Instagram dan TikTok, dibuat dengan Next.js App Router.

## Fitur
- Desain modern minimalis dan responsif.
- Deteksi tautan Instagram/TikTok di browser dan server.
- Endpoint backend `/api/download`.
- Integrasi penyedia media melalui environment variables.
- Tidak menyimpan URL atau file pengguna ke database.
- Impor ZIP arsip Instagram dilakukan langsung di browser menggunakan JSZip; file tidak dikirim ke server.
- Impor foto/video TikTok yang telah disimpan pengguna dari aplikasi TikTok.

## Penting: aktifkan penyedia media
Aplikasi ini sengaja tidak mengandung scraper atau bypass login/watermark. Untuk mengaktifkan unduhan, siapkan penyedia API yang berwenang memproses konten sesuai ketentuan Instagram/TikTok dan hak pemilik konten.

Atur dua environment variables di hosting:
- `MEDIA_PROVIDER_URL`: HTTPS endpoint API penyedia.
- `MEDIA_PROVIDER_API_KEY`: API key rahasia (jangan pernah memasukkan key ke kode frontend).

Backend mengirim request POST dengan header `Authorization: Bearer <API_KEY>` dan JSON:
```json
{
  "url": "https://www.tiktok.com/@creator/video/123",
  "platform": "TikTok"
}
```

Penyedia API diharapkan mengembalikan JSON:
```json
{
  "title": "Judul konten",
  "thumbnail": "https://cdn.example.com/preview.jpg",
  "mediaType": "Video",
  "downloadUrl": "https://cdn.example.com/media.mp4"
}
```

`downloadUrl` harus berupa URL HTTP/HTTPS yang dapat diakses pengguna. Periksa ketentuan, lisensi, privasi, keamanan, dan kebijakan retensi dari penyedia API sebelum menggunakannya. Untuk Instagram, fitur Story dan konten privat tidak boleh diasumsikan tersedia; gunakan hanya akses resmi dan konten yang pengguna berhak unduh.

## Jalankan secara lokal
Persyaratan: Node.js 20.9 atau lebih baru.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka http://localhost:3000.

Tanpa konfigurasi provider, halaman dan validasi tautan tetap berjalan; API akan menampilkan pesan bahwa provider belum dikonfigurasi. Untuk akun Instagram Personal, gunakan bagian Impor Arsip Instagram dengan ZIP ekspor resmi. Untuk TikTok, simpan konten sendiri melalui aplikasi lalu impor file. Fitur tempel tautan belum bisa mengambil file secara otomatis tanpa API/provider yang sah.

## Build produksi
```bash
npm run build
npm start
```

## Deploy ke Vercel
1. Buat repository GitHub dan unggah seluruh isi folder proyek.
2. Masuk ke Vercel, pilih **Add New → Project**, lalu impor repository.
3. Framework akan terdeteksi sebagai Next.js. Gunakan perintah build default `npm run build`.
4. Tambahkan `MEDIA_PROVIDER_URL` dan `MEDIA_PROVIDER_API_KEY` pada **Settings → Environment Variables**.
5. Deploy. Setelah deploy, uji URL Instagram/TikTok yang publik dan memang diizinkan untuk diproses.
6. Hubungkan domain sendiri melalui **Settings → Domains** bila sudah tersedia.

## Catatan produksi
- Tambahkan rate limiting/WAF di depan endpoint untuk mencegah penyalahgunaan dan biaya API tak terkendali.
- Pantau kuota provider dan jangan pernah mengekspos API key di client.
- Terapkan kebijakan privasi, syarat penggunaan, mekanisme laporan/takedown, serta pembatasan usia bila diwajibkan.
- Jangan menjanjikan unduhan konten privat atau akses Story tanpa otorisasi.
