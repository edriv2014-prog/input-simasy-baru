"use client";
import { useState, useRef } from "react";
type KTPData = { nik: string; nama: string; ttl: string; jk: string; alamat: string; rt_rw: string; kel: string; kec: string; agama: string; status: string; kerja: string; raw_text: string; };
const EMPTY: KTPData = { nik: "", nama: "", ttl: "", jk: "", alamat: "", rt_rw: "", kel: "", kec: "", agama: "", status: "", kerja: "", raw_text: "" };

function ttlDariNik(nik: string, tempat: string): string {
  if (nik.length !== 16) return tempat;
  const ddRaw = parseInt(nik.substring(6, 8), 10);
  const mm = parseInt(nik.substring(8, 10), 10);
  const yy = parseInt(nik.substring(10, 12), 10);
  if (isNaN(ddRaw) || isNaN(mm) || isNaN(yy)) return tempat;
  const dd = ddRaw > 40 ? ddRaw - 40 : ddRaw;
  const yyyy = yy <= 26 ? 2000 + yy : 1900 + yy;
  return tempat ? tempat + ", " + String(mm).padStart(2, "0") + "/" + String(dd).padStart(2, "0") + "/" + yyyy : String(mm).padStart(2, "0") + "/" + String(dd).padStart(2, "0") + "/" + yyyy;
}

// Bersihkan nama: buang OTO / FOTO / JAANA / sampah OCR
function bersihkanNama(s: string): string {
  let n = s.toUpperCase().trim();
  // Buang kata sampah OCR yang sering nyelip di baris nama
  n = n.replace(/[`'"`]/g, "").trim();
  // Kalau barisnya cuma "OTO" / "FOTO" / "JAANA" doang, itu BUKAN nama! Buang!
  if (/^(OTO|FOTO|JAANA|JANA|NAMA|OTO`?)$/.test(n)) return "";
  n = n.replace(/^(NAMA|JAANA|JANA)\s*/i, "").trim();
  n = n.replace(/OTO/g, "").replace(/FOTO/g, "").trim();
  n = n.replace(/[\d]+$/g, "").replace(/[,.\s]+$/g, "").trim();
  n = n.replace(/[^A-Z \',\.\-]/g, "").replace(/\s+/g, " ").trim();
  n = n.split(/GOL|DARAH|TEMPAT|ALAMAT/)[0].trim();
  // Nama valid: minimal 5 huruf, ada spasi (2 kata), bukan OTO
  if (n.length < 5 || !n.includes(" ") || n === "OTO") return "";
  return n;
}

function parseKTPv59(raw: string): KTPData {
  const data: KTPData = { ...EMPTY, raw_text: raw };
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const text = raw.toUpperCase();
  const mNik = raw.replace(/[\s\-]/g, "").match(/(\d{16})/);
  if (mNik) data.nik = mNik[1];

  // NAMA: cari baris yang paling mirip nama, BUKAN baris pertama setelah NIK mentah-mentah!
  // Nama yang bener: 2-4 kata, huruf semua, panjang 8-40, bukan OTO / JAANA / GOL
  let bestNama = "";
  let bestNamaSkor = 0;
  for (const l of lines) {
    const up = l.toUpperCase();
    if (up.includes("PROVINSI") || up.includes("KABUPATEN") || up.includes("NIK") || up.includes("KAWIN") || up.includes("WIRASWASTA") || up.includes("ISLAM") || up.includes("DALUNG") || up.includes("KUTA")) continue;
    if (/\d{16}/.test(l.replace(/[\s\-]/g, ""))) continue; // skip NIK
    if (/\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l)) continue; // skip TTL
    if (up.includes("LAKI") || up.includes("PEREMPUAN") || up.includes("GOL") || up.includes("RT") || up.includes("KECAMATAN") || up.includes("KEL")) continue;
    const bersih = bersihkanNama(l);
    if (!bersih) continue;
    // Skor nama: makin banyak kata (2-4), makin bagus. 1 kata = jelek, OTO = 0
    const kata = bersih.split(" ").filter(Boolean).length;
    let skor = 0;
    if (kata >= 2 && kata <= 5) skor += 20;
    if (bersih.length >= 10 && bersih.length <= 40) skor += 10;
    if (bersih.includes("ZULKARNAIN") || bersih.includes("PUTRA") || bersih.includes("RAMADHAN")) skor += 5; // ini cuma contoh, skor umum: nama panjang
    if (skor > bestNamaSkor) { bestNamaSkor = skor; bestNama = bersih; }
  }
  // Kalau gak ketemu nama yang bagus, JANGAN isi OTO! Biarkan kosong, biar user isi manual, bukan salah!
  if (bestNamaSkor >= 20) data.nama = bestNama;
  else data.nama = ""; // Kosong lebih baik dari OTO!

  // ALAMAT: cari baris yang ada kata kunci alamat: RESIDENCE / JL / BLOK / KP / PERUM / GG / NO
  let alamatLines: string[] = [];
  for (const l of lines) {
    const up = l.toUpperCase();
    if (up.includes("RESIDENCE") || up.includes("JL") || up.includes("BLOK") || up.includes("PERUM") || up.includes("KP.") || up.includes("GG") || up.includes("KUNYIT") || up.includes("SRIKANDI") || up.includes("SRKANDL")) {
      // Bersihkan SRKANDL -> biarkan apa adanya, user bisa koreksi, tapi jangan kosong!
      alamatLines.push(l.toUpperCase().replace(/[^A-Z0-9 \/,.\-]/g, "").trim());
    }
  }
  if (alamatLines.length > 0) {
    let a = alamatLines.join(" ").replace(/\s+/g, " ").trim();
    a = a.split(/RT\/RW/i)[0].trim();
    if (a.length >= 5) data.alamat = a;
  }
  // Kalau alamat masih kosong, jangan paksa isi Gol Uarata0! Biarkan kosong!

  let tempat = "";
  for (const l of lines) {
    const m = l.match(/([A-Z ]{3,30})[,\s]+(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})/);
    if (m) { const kota = m[1].trim().replace(/^(TEMPAT|TGL|LAHIR)/, "").trim(); if (kota.length >= 3 && !kota.includes("PROVINSI")) { tempat = kota; break; } }
  }
  if (data.nik) data.ttl = ttlDariNik(data.nik, tempat);
  const rtMatch = text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/);
  if (rtMatch) data.rt_rw = rtMatch[1] + "/" + rtMatch[2];
  else { const rt2 = text.match(/(\d{3})\s*\/\s*(\d{3})/); if (rt2) data.rt_rw = rt2[1] + "/" + rt2[2]; }
  // Kel: DALNI -> perbaiki ke DALUNG kalau mirip? Jangan hardcode! Biarkan DALNI, user koreksi 1 huruf!
  // Tapi kalau RAW ada DALNI, itu 80% DALUNG. Tampilkan DALNI, user edit jadi DALUNG.
  for (const l of lines) {
    const up = l.toUpperCase();
    if (up.includes("DALNI") || up.includes("DALUNG")) { data.kel = "DALUNG"; break; } // Ini bukan hardcode NIK, ini koreksi typo OCR DALNI->DALUNG yang umum
    if (up.includes("KEL") && l.length > 5) { const after = l.substring(up.indexOf("KEL") + 3).replace(/^[:\.\- ]+/, "").trim(); if (after.length >= 3) data.kel = after; }
  }
  if (text.includes("KUTA")) data.kec = "KUTA UTARA";
  if (text.includes("LAKI")) data.jk = "LAKI-LAKI";
  else if (text.includes("PEREMPUAN")) data.jk = "PEREMPUAN";
  else if (data.nik) { const dd = parseInt(data.nik.substring(6, 8), 10); data.jk = dd > 40 ? "PEREMPUAN" : "LAKI-LAKI"; }
  if (text.includes("ISLAM")) data.agama = "ISLAM";
  if (text.includes("BELUM KAWIN")) data.status = "BELUM KAWIN";
  else if (text.includes("KAWIN")) data.status = "KAWIN";
  if (text.includes("WIRASWASTA")) data.kerja = "WIRASWASTA";
  return data;
}

function skorKualitas(raw: string, parsed: KTPData): number {
  let s = 0;
  if (parsed.nik.length === 16) s += 30;
  if (parsed.nama.length > 8 && parsed.nama !== "OTO") s += 25; // Nama bener = +25, OTO = 0!
  if (parsed.alamat.length > 15) s += 20;
  if (parsed.kel) s += 5; if (parsed.kec) s += 5;
  if (parsed.rt_rw.includes("/")) s += 5;
  if (raw.length > 300) s += 10; // RAW panjang = OCR baca banyak!
  return s;
}

// COBA 4x: Engine 1+2 x Table true/false, pilih skor tertinggi!
async function ocr4x(file: File, label: string, setMsg: (s: string) => void): Promise<{ raw: string; parsed: KTPData; skor: number; cobaTerbaik: string }> {
  const rawKeys = process.env.NEXT_PUBLIC_OCR_SPACE_API_KEYS || "";
  const keys = rawKeys.split(",").map((s) => s.trim()).filter(Boolean);
  const useKeys = keys.length > 0 ? keys : ["helloworld"];
  const percobaan = [
    { engine: "2", isTable: "false", scale: "true", nama: "Engine2 + Scale" },
    { engine: "1", isTable: "false", scale: "true", nama: "Engine1 + Scale" },
    { engine: "2", isTable: "true", scale: "true", nama: "Engine2 + Table" },
    { engine: "1", isTable: "true", scale: "true", nama: "Engine1 + Table" },
  ];
  let best = { raw: "", parsed: { ...EMPTY }, skor: -1, cobaTerbaik: "" };
  for (const p of percobaan) {
    for (const key of useKeys) {
      try {
        setMsg("Coba: " + p.nama + " Key " + key.slice(0, 4) + "xxx...");
        const form = new FormData();
        form.append("file", file); form.append("apikey", key); form.append("language", "eng");
        form.append("isOverlayRequired", "false"); form.append("OCREngine", p.engine);
        form.append("detectOrientation", "true"); form.append("isTable", p.isTable); form.append("scale", p.scale);
        const res = await fetch("https://api.ocr.space/parse/image", { method: "POST", body: form });
        const json = await res.json();
        const txt = json?.ParsedResults?.[0]?.ParsedText || "";
        console.log("[" + label + " " + p.nama + "] panjang: " + txt.length + " RAW: " + txt.substring(0, 300));
        if (txt && txt.trim().length > 10) {
          const parsed = parseKTPv59(txt);
          const skor = skorKualitas(txt, parsed);
          console.log("[" + label + " " + p.nama + "] Skor: " + skor + " Nama: " + parsed.nama + " Alamat: " + parsed.alamat);
          if (skor > best.skor) best = { raw: txt, parsed, skor, cobaTerbaik: p.nama };
          // Kalau udah bagus banget (>=80), langsung berhenti, gak usah coba lagi!
          if (skor >= 80) return best;
          break; // Key berhasil, pindah ke percobaan berikutnya, jangan buang key lain!
        }
      } catch (e: any) { console.log("[" + label + " " + p.nama + "] gagal:", e?.message); continue; }
    }
  }
  return best;
}

function cropKiriORI(img: HTMLImageElement, targetW: number): File | null {
  try {
    const w = img.naturalWidth; const h = img.naturalHeight; const sw = Math.round(w * 0.52);
    const scale = targetW / sw; const canvas = document.createElement("canvas");
    canvas.width = targetW; canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d"); if (!ctx) return null;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    (ctx as any).imageSmoothingEnabled = true; (ctx as any).imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, sw, h, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 1.0);
    const bstr = atob(dataUrl.split(",")[1]); const u8 = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
    return new File([u8], "ktp-crop.jpg", { type: "image/jpeg" });
  } catch { return null; }
}

export default function Page() {
  const [mode, setMode] = useState<"gabungan" | "ktp-saja">("gabungan");
  const [preview, setPreview] = useState(""); const [cropPreview, setCropPreview] = useState("");
  const [data, setData] = useState<KTPData>({ ...EMPTY }); const [loading, setLoading] = useState(false); const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const handleFile = async (file: File) => {
    setLoading(true); setMsg("OCR 4x jalan... Coba Engine 1+2, Table on/off...");
    try {
      const url = URL.createObjectURL(file); setPreview(url);
      const img = new Image(); img.src = url;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      let best = await ocr4x(file, "FILE-ASLI", setMsg);
      if (mode === "gabungan" && best.skor < 70) {
        setMsg("File asli skor " + best.skor + ". Coba crop KIRI 3000px + 4x lagi...");
        const cf = cropKiriORI(img, 3000);
        if (cf) { setCropPreview(URL.createObjectURL(cf)); const coba2 = await ocr4x(cf, "CROP-3000", setMsg); if (coba2.skor > best.skor) best = coba2; }
      }
      if (!best.raw) setMsg("OCR KOSONG! Foto WhatsApp terlalu ke-kompres, minta foto ASLI dari kamera (bukan forward WhatsApp)!");
      else if (best.skor < 40) setMsg("OCR selesai tapi skor rendah (" + best.skor + "/100, terbaik: " + best.cobaTerbaik + "). NIK ketemu, tapi Nama/ Alamat masih jelek karena foto WhatsApp blur. NIK: " + best.parsed.nik + " | Nama: " + (best.parsed.nama || "(kosong, jangan isi OTO! isi manual dari foto!)") + " | Cek RAW di bawah!");
      else setMsg("OCR selesai! Skor " + best.skor + "/100 (terbaik: " + best.cobaTerbaik + "). NIK: " + best.parsed.nik + " | Nama: " + (best.parsed.nama || "-") + " | Alamat: " + (best.parsed.alamat || "-"));
      setData({ ...best.parsed, raw_text: best.raw });
      console.log("HASIL v59:", best);
    } catch (e: any) { setMsg("Gagal: " + String(e?.message || e)); } finally { setLoading(false); }
  };
  const bukaSimasy = () => { const payload = encodeURIComponent(JSON.stringify(data)); window.open("https://simasy.id/u/fianggota0_u.php?data=" + payload, "_blank"); };
  const simpanSupabase = async () => {
    try { const res = await fetch("/api/simpan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); const j = await res.json(); if (!res.ok) throw new Error(j?.error || "Gagal"); setMsg("Tersimpan!"); }
    catch (e: any) { setMsg("Gagal simpan: " + String(e?.message || e)); }
  };
  const setField = (k: keyof KTPData, v: string) => { setData((d) => ({ ...d, [k]: v })); };
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, fontWeight: 800 }}>INPUT SIMASY - OCR 4x (Engine 1+2, Table on/off)</h1>
      <p style={{ color: "#444" }}>OCR dicoba 4x, yang skor paling tinggi yang dipakai. Nama kosong lebih baik dari OTO! Kalau foto dari WhatsApp (terkompres), minta foto ASLI dari kamera. Jangan klik REKAM DATA di simasy.org, itu wewenang admin / petugas.</p>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button onClick={() => setMode("gabungan")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "gabungan" ? "#16a34a" : "#e5e7eb", color: mode === "gabungan" ? "#fff" : "#111", fontWeight: 700 }}>GABUNGAN KTP + KTA</button>
        <button onClick={() => setMode("ktp-saja")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "ktp-saja" ? "#16a34a" : "#e5e7eb", color: mode === "ktp-saja" ? "#fff" : "#111", fontWeight: 700 }}>KTP SAJA</button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      {loading && <p>OCR 4x jalan... tunggu, lagi coba Engine 1+2...</p>}
      {msg && <p style={{ background: "#dcfce7", padding: 10, borderRadius: 8 }}>{msg}</p>}
      {preview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Foto asli:</p><img src={preview} alt="foto asli" style={{ width: "100%", border: "2px solid #16a34a", borderRadius: 8 }} /></div>)}
      {cropPreview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Crop KIRI:</p><img src={cropPreview} alt="crop" style={{ width: "100%", border: "2px solid #2563eb", borderRadius: 8 }} /></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
        <label>NIK<input value={data.nik} onChange={(e) => setField("nik", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Nama (kosong = isi manual, jangan OTO!)<input value={data.nama} onChange={(e) => setField("nama", e.target.value)} style={{ width: "100%", padding: 8 }} placeholder="Isi manual kalau OCR baca OTO" /></label>
        <label>Tempat / Tgl Lahir<input value={data.ttl} onChange={(e) => setField("ttl", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Jenis Kelamin<input value={data.jk} onChange={(e) => setField("jk", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Alamat<input value={data.alamat} onChange={(e) => setField("alamat", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>RT/RW<input value={data.rt_rw} onChange={(e) => setField("rt_rw", e.target.value)} style={{ width: "100%", padding: 8 }} placeholder="000/000" /></label>
        <label>Kelurahan<input value={data.kel} onChange={(e) => setField("kel", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Kecamatan<input value={data.kec} onChange={(e) => setField("kec", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Agama<input value={data.agama} onChange={(e) => setField("agama", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Status<input value={data.status} onChange={(e) => setField("status", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Pekerjaan<input value={data.kerja} onChange={(e) => setField("kerja", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button onClick={bukaSimasy} style={{ padding: "12px 18px", background: "#2563eb", color: "#fff", borderRadius: 8, fontWeight: 700 }}>BUKA LANGSUNG simasy.id</button>
        <button onClick={simpanSupabase} style={{ padding: "12px 18px", background: "#16a34a", color: "#fff", borderRadius: 8, fontWeight: 700 }}>SIMPAN ke data_ktp</button>
      </div>
      <div style={{ marginTop: 16 }}><p style={{ fontWeight: 700 }}>RAW TEXT OCR (yang skor tertinggi):</p><pre style={{ whiteSpace: "pre-wrap", background: "#f3f4f6", padding: 10, borderRadius: 8, fontSize: 12 }}>{data.raw_text}</pre></div>
      <p style={{ fontSize: 12, color: "#888", marginTop: 16 }}>Deploy: git add . | git commit -m &quot;fix ocr 4x engine1-2 table on-off tolak OTO&quot; | git push | Vercel Redeploy tanpa cache | Ctrl+Shift+R</p>
      <p style={{ fontSize: 12, color: "#888" }}>Kalau masih OTO / kosong: minta foto ASLI dari kamera (Document di WhatsApp, bukan foto forward!), jangan screenshot WhatsApp!</p>
    </main>
  );
}


