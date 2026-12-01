
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function getPlatform(raw: string): "Instagram" | "TikTok" | null {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (["instagram.com", "instagr.am"].includes(host)) return "Instagram";
    if (["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"].includes(host)) return "TikTok";
  } catch {}
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";

    if (!rawUrl || rawUrl.length > 2048) {
      return NextResponse.json({ ok: false, message: "Tautan tidak valid." }, { status: 400 });
    }

    const platform = getPlatform(rawUrl);
    if (!platform) {
      return NextResponse.json({ ok: false, message: "Tautan harus berasal dari Instagram atau TikTok." }, { status: 400 });
    }

    const providerUrl = process.env.MEDIA_PROVIDER_URL;
    const apiKey = process.env.MEDIA_PROVIDER_API_KEY;

    if (!providerUrl || !apiKey) {
      return NextResponse.json({
        ok: false,
        platform,
        message: "Backend MEDIA MONA sudah menerima tautan, tetapi layanan pemroses media belum dikonfigurasi. Tambahkan MEDIA_PROVIDER_URL dan MEDIA_PROVIDER_API_KEY dari penyedia API yang sah di pengaturan hosting."
      }, { status: 503 });
    }

    let endpoint: URL;
    try {
      endpoint = new URL(providerUrl);
      if (endpoint.protocol !== "https:") throw new Error("HTTPS required");
    } catch {
      return NextResponse.json({ ok: false, message: "Konfigurasi penyedia API tidak valid." }, { status: 500 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const providerResponse = await fetch(endpoint.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({ url: rawUrl, platform }),
        signal: controller.signal,
        cache: "no-store"
      });

      if (!providerResponse.ok) {
        return NextResponse.json({ ok: false, message: "Penyedia media tidak dapat memproses tautan ini. Periksa kembali tautan atau coba lagi nanti." }, { status: 502 });
      }

      const data = await providerResponse.json();
      const downloadUrl = typeof data.downloadUrl === "string" ? data.downloadUrl : "";

      if (!downloadUrl) {
        return NextResponse.json({ ok: false, message: "Media tidak tersedia atau penyedia tidak mengembalikan tautan unduhan." }, { status: 404 });
      }

      let safeDownload: URL;
      try {
        safeDownload = new URL(downloadUrl);
        if (!["https:", "http:"].includes(safeDownload.protocol)) throw new Error("Invalid protocol");
      } catch {
        return NextResponse.json({ ok: false, message: "Tautan hasil dari penyedia tidak valid." }, { status: 502 });
      }

      return NextResponse.json({
        ok: true,
        platform,
        title: typeof data.title === "string" ? data.title.slice(0, 300) : "Konten siap diunduh",
        thumbnail: typeof data.thumbnail === "string" ? data.thumbnail : undefined,
        mediaType: typeof data.mediaType === "string" ? data.mediaType : "Media",
        downloadUrl: safeDownload.toString()
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return NextResponse.json({ ok: false, message: "Permintaan tidak dapat diproses." }, { status: 500 });
  }
}
  
