"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";

type LocalMedia = { name: string; url: string; type: string };

type Result = {
  ok: boolean;
  message?: string;
  title?: string;
  thumbnail?: string;
  mediaType?: string;
  downloadUrl?: string;
  platform?: string;
};

function detectPlatform(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (["instagram.com", "instagr.am"].includes(host)) return "Instagram";
    if (["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"].includes(host)) return "TikTok";
  } catch {}
  return null;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [localMedia, setLocalMedia] = useState<LocalMedia[]>([]);
  const [importStatus, setImportStatus] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const platform = useMemo(() => detectPlatform(url.trim()), [url]);


  async function importInstagramArchive(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setImportStatus("Pilih file ZIP hasil ekspor Instagram.");
      return;
    }
    setImportBusy(true);
    setImportStatus("Membaca arsip secara lokal di perangkat...");
    try {
      const zip = await JSZip.loadAsync(file);
      const entries = Object.values(zip.files).filter((entry) => {
        if (entry.dir) return false;
        const lower = entry.name.toLowerCase();
        return /\.(jpe?g|png|webp|mp4|mov|m4v)$/i.test(lower) &&
          !/(profile|avatar|thumbnail|cover)/i.test(lower);
      });
      const found: LocalMedia[] = [];
      for (const entry of entries.slice(0, 250)) {
        const blob = await entry.async("blob");
        const mime = blob.type || (/\.(mp4|mov|m4v)$/i.test(entry.name) ? "video/mp4" : "image/jpeg");
        found.push({
          name: entry.name.split("/").pop() || entry.name,
          url: URL.createObjectURL(new Blob([blob], { type: mime })),
          type: mime.startsWith("video/") ? "Video" : "Foto"
        });
      }
      setLocalMedia((previous) => {
        previous.forEach((item) => URL.revokeObjectURL(item.url));
        return found;
      });
      setImportStatus(found.length
        ? `${found.length} file media ditemukan. Arsip diproses di browser dan tidak diunggah ke server.`
        : "Tidak ditemukan foto atau video yang dikenali dalam ZIP ini.");
    } catch {
      setImportStatus("Arsip tidak dapat dibaca. Pastikan ZIP berasal dari ekspor Instagram dan tidak rusak.");
    } finally {
      setImportBusy(false);
    }
  }

  function importTikTokFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("video/") && !file.type.startsWith("image/")) {
      setImportStatus("Pilih file foto atau video yang sudah disimpan dari TikTok.");
      return;
    }
    const item = {
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type.startsWith("video/") ? "Video" : "Foto"
    };
    setLocalMedia((previous) => [...previous, item]);
    setImportStatus("File ditambahkan dari perangkat. File tidak diunggah ke server.");
  }

  async function handleDownload(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    if (!platform) {
      setResult({ ok: false, message: "Masukkan tautan Instagram atau TikTok yang valid." });
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = await response.json();
      setResult(data);
    } catch {
      setResult({ ok: false, message: "Tidak dapat menghubungi server. Coba lagi beberapa saat." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <nav className="nav wrap">
        <a className="brand" href="/" aria-label="MEDIA MONA beranda">
          <span className="brand-mark"><DownloadIcon /></span>
          <span>MEDIA <b>MONA</b></span>
        </a>
        <div className="nav-right"><span className="status-dot" /> Gratis selamanya</div>
      </nav>

      <section className="hero wrap">
        <div className="eyebrow"><span className="spark">✦</span> SOCIAL MEDIA DOWNLOADER</div>
        <h1>Konten favorit,<br /><span>tersimpan lebih mudah.</span></h1>
        <p className="intro">Unduh konten Instagram dan TikTok dari satu tempat. Praktis, cepat, dan tanpa perlu membuat akun.</p>

        <div className="download-card">
          <div className="platforms">
            <div className={`platform ${platform === "Instagram" ? "selected insta" : ""}`}>
              <InstagramIcon /> <span>Instagram</span>
            </div>
            <div className={`platform ${platform === "TikTok" ? "selected tiktok" : ""}`}>
              <TikTokIcon /> <span>TikTok</span>
            </div>
            <span className="auto-detect">DETEKSI OTOMATIS</span>
          </div>
          <form onSubmit={handleDownload}>
            <label htmlFor="media-url">Tempel tautan konten</label>
            <div className="input-row">
              <input
                id="media-url"
                type="url"
                placeholder="https://www.instagram.com/reel/... atau https://www.tiktok.com/..."
                value={url}
                onChange={(e) => { setUrl(e.target.value); setResult(null); }}
                required
              />
              {url && <button className="clear-btn" type="button" onClick={() => { setUrl(""); setResult(null); }} aria-label="Hapus tautan">×</button>}
              <button className="paste-btn" type="button" onClick={async () => {
                try { setUrl(await navigator.clipboard.readText()); setResult(null); }
                catch { setResult({ ok: false, message: "Clipboard tidak dapat diakses. Silakan tempel tautan secara manual." }); }
              }}>Tempel</button>
            </div>
            {platform && <div className="detected"><span className="tiny-check">✓</span> Platform terdeteksi: <b>{platform}</b></div>}
            <button className="submit-btn" type="submit" disabled={busy || !url.trim()}>
              {busy ? <><span className="spinner" /> Memproses...</> : <>Cari konten <ArrowIcon /></>}
            </button>
          </form>
          {result && (
            <div className={`result ${result.ok ? "success" : "error"}`} role="status">
              {result.ok ? (
                <>
                  {result.thumbnail && <img className="thumbnail" src={result.thumbnail} alt="Pratinjau konten" />}
                  <div className="result-copy">
                    <b>{result.title || "Konten siap diunduh"}</b>
                    <span>{result.mediaType || "Media"} · {result.platform || platform}</span>
                    {result.downloadUrl && <a className="download-link" href={result.downloadUrl} target="_blank" rel="noreferrer">Unduh file <DownloadIcon /></a>}
                  </div>
                </>
              ) : <><span className="result-symbol">!</span><span>{result.message || "Terjadi kesalahan."}</span></>}
            </div>
          )}
          <p className="fine-print">Dengan menggunakan layanan ini, Anda menyatakan memiliki hak atau izin untuk menyimpan konten tersebut.</p>
        </div>

        <div className="trust-row">
          <div><ShieldIcon /><span>Tanpa login</span></div>
          <div><ZapIcon /><span>Alur sederhana</span></div>
          <div><HeartIcon /><span>Gratis digunakan</span></div>
        </div>
      </section>


      <section className="personal wrap">
        <div className="section-heading">
          <span className="eyebrow">MODE AKUN PERSONAL</span>
          <h2>Kelola salinan konten milikmu.</h2>
          <p className="personal-intro">Untuk menjaga akun tetap Personal dan tanpa biaya API, impor arsip resmi Instagram atau file yang sudah kamu simpan dari TikTok.</p>
        </div>
        <div className="import-grid">
          <div className="import-card">
            <div className="import-icon"><InstagramIcon /></div>
            <h3>Impor arsip Instagram</h3>
            <p>Unggah ZIP hasil fitur “Download your information” dari Instagram. Foto dan video diekstrak langsung di browser perangkatmu.</p>
            <label className="file-button">Pilih arsip ZIP<input type="file" accept=".zip,application/zip" onChange={(e) => importInstagramArchive(e.target.files?.[0])} /></label>
          </div>
          <div className="import-card">
            <div className="import-icon"><TikTokIcon /></div>
            <h3>Impor file TikTok</h3>
            <p>Simpan video milikmu melalui fitur TikTok, lalu pilih file dari perangkat untuk mengelolanya di sini.</p>
            <label className="file-button">Pilih foto / video<input type="file" accept="video/*,image/*" multiple onChange={(e) => Array.from(e.target.files || []).forEach(importTikTokFile)} /></label>
          </div>
        </div>
        {importBusy && <p className="import-status">{importStatus}</p>}
        {!importBusy && importStatus && <p className="import-status" role="status">{importStatus}</p>}
        {localMedia.length > 0 && (
          <div className="media-library">
            <div className="library-heading"><b>Media di perangkat ini</b><span>{localMedia.length} file</span></div>
            <div className="media-grid">
              {localMedia.map((item, index) => (
                <div className="media-item" key={`${item.name}-${index}`}>
                  {item.type === "Video"
                    ? <video src={item.url} controls preload="metadata" />
                    : <img src={item.url} alt={item.name} />}
                  <div className="media-meta"><span title={item.name}>{item.name}</span><a href={item.url} download={item.name}>Simpan</a></div>
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="privacy-note"><ShieldIcon /> File yang diimpor diproses di browser dan tidak dikirim ke server MEDIA MONA. Jangan tutup halaman sebelum selesai menyimpan file.</p>
      </section>

      <section className="how wrap">
        <div className="section-heading">
          <span className="eyebrow">CARA MENGGUNAKAN</span>
          <h2>Tiga langkah. Selesai.</h2>
        </div>
        <div className="steps">
          <article className="step"><span className="step-number">01</span><div className="step-icon"><LinkIcon /></div><h3>Salin tautan</h3><p>Salin tautan postingan, Reels, atau video yang ingin Anda simpan.</p></article>
          <article className="step"><span className="step-number">02</span><div className="step-icon"><SearchIcon /></div><h3>Tempel di sini</h3><p>Tempel tautan pada kolom di atas. MEDIA MONA mengenali platform otomatis.</p></article>
          <article className="step"><span className="step-number">03</span><div className="step-icon"><DownloadIcon /></div><h3>Simpan konten</h3><p>Jika media tersedia melalui integrasi resmi, pilih hasil dan simpan ke perangkat.</p></article>
        </div>
      </section>

      <section className="notice wrap">
        <div className="notice-icon"><ShieldIcon /></div>
        <div><b>Gunakan secara bertanggung jawab</b><p>Hanya unduh konten publik yang Anda miliki atau yang telah diizinkan pemiliknya. MEDIA MONA tidak mendukung akses ke akun privat, pengambilan Story tanpa izin, atau penghapusan watermark untuk menyamarkan kepemilikan.</p></div>
      </section>

      <footer className="footer wrap">
        <a className="brand" href="/"><span className="brand-mark"><DownloadIcon /></span><span>MEDIA <b>MONA</b></span></a>
        <span>© {new Date().getFullYear()} MEDIA MONA. Dibuat untuk penggunaan yang bertanggung jawab.</span>
      </footer>
    </main>
  );
}

function DownloadIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0 4-4m-4 4-4-4M4 17v3h16v-3" /></svg>; }
function ArrowIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>; }
function InstagramIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>; }
function TikTokIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.2a4.2 4.2 0 1 1-3.6-4.15M14 3c.6 3.2 2.5 5.1 6 5.4"/></svg>; }
function ShieldIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg>; }
function ZapIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m13 2-3 8h7l-6 12 1-9H5l8-11Z"/></svg>; }
function HeartIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.5-8.8 11-8.8 11s-8.8-5.5-8.8-11A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/></svg>; }
function LinkIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/></svg>; }
function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.3"/><path d="m16.2 16.2 4.3 4.3"/></svg>; }
