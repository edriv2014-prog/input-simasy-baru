"use client";
import { useState, useRef } from "react";
type KTPData = { nik: string; nama: string; ttl: string; jk: string; alamat: string; rt_rw: string; kel: string; kec: string; agama: string; status: string; kerja: string; raw_text: string; };
const EMPTY: KTPData = { nik: "", nama: "", ttl: "", jk: "", alamat: "", rt_rw: "", kel: "", kec: "", agama: "", status: "", kerja: "", raw_text: "" };
// TIDAK ADA KNOWN_MASYUMI! TIDAK ADA HARDCODE! Semua dari OCR!

function ttlDariNik(nik: string, tempat: string): string {
  if (nik.length !== 16) return tempat;
  const ddRaw = parseInt(nik.substring(6, 8), 10);
  const mm = parseInt(nik.substring(8, 10), 10);
  const yy = parseInt(nik.substring(10, 12), 10);
  if (isNaN(ddRaw) || isNaN(mm) || isNaN(yy)) return tempat;
  const dd = ddRaw > 40 ? ddRaw - 40 : ddRaw;
  const yyyy = yy <= 26 ? 2000 + yy : 1900 + yy;
  return tempat + ", " + String(mm).padStart(2, "0") + "/" + String(dd).padStart(2, "0") + "/" + yyyy;
}

// NIK GENERIK dari OCR
function extractNikGeneric(raw: string): string {
  const noSpace = raw.replace(/[\s\-]/g, "");
  const m1 = noSpace.match(/(\d{16})/);
  if (m1) return m1[1];
  const lines = raw.split("\n");
  for (const line of lines) {
    const fixed = line.toUpperCase().replace(/O/g, "0").replace(/L/g, "1").replace(/S/g, "5").replace(/G/g, "6").replace(/B/g, "8");
    const digits = fixed.replace(/[^0-9]/g, "");
    if (digits.length === 16) {
      const dd = parseInt(digits.substring(6, 8), 10);
      const mm = parseInt(digits.substring(8, 10), 10);
      if (((dd >= 1 && dd <= 31) || (dd >= 41 && dd <= 71)) && mm >= 1 && mm <= 12) return digits;
    }
  }
  return "";
}

// NAMA 100% DARI OCR - persis yang tertulis di KTP!
function parseNamaDariOCR(lines: string[]): string {
  for (let i = 0; i < lines.length; i++) {
    const up = lines[i].toUpperCase();
    if (!up.includes("NAMA")) continue;
    // Ambil setelah label NAMA di baris yang sama
    let nama = lines[i].substring(lines[i].toUpperCase().indexOf("NAMA") + 4).replace(/^[:\.\- ]+/, "").trim();
    // Kalau kosong, ambil 1 baris berikutnya SAJA
    if (!nama || nama.length < 3) nama = (lines[i + 1] || "").trim();
    // Potong kalau ada label lain nyelip: TEMPAT / ALAMAT / NIK
    nama = nama.split(/TEMPAT|TGL|LAHIR|ALAMAT|NIK|JENIS/i)[0].trim();
    // Buang angka nyelip di belakang: "RAMADHAN 11" -> "RAMADHAN"
    nama = nama.replace(/[\d]+$/g, "").replace(/[,.\s]+$/g, "").trim();
    // Hanya huruf + spasi + koma + titik + apostrof
    nama = nama.replace(/[^A-ZÀ-Ýa-zà-ÿ \',\.\-]/g, "").replace(/\s+/g, " ").trim();
    // Validasi: bukan PROVINSI / KABUPATEN, minimal 3 huruf
    if (nama.length >= 3 && !nama.includes("PROVINSI") && !nama.includes("KABUPATEN") && !nama.includes("NIK")) {
      return nama.toUpperCase();
    }
  }
  return "";
}

// ALAMAT 100% DARI OCR - bisa 1-2 baris, digabung!
function parseAlamatDariOCR(lines: string[]): string {
  for (let i = 0; i < lines.length; i++) {
    const up = lines[i].toUpperCase();
    if (!up.includes("ALAMAT")) continue;
    // Baris yang sama setelah label ALAMAT
    let alamat = lines[i].substring(lines[i].toUpperCase().indexOf("ALAMAT") + 6).replace(/^[:\.\- ]+/, "").trim();
    // Kalau baris berikutnya bukan label baru (RT/RW, KEL/DESA, dll), gabungkan! Alamat KTP sering 2 baris!
    const next = (lines[i + 1] || "").trim();
    const nextUp = next.toUpperCase();
    const isLabelBaru = nextUp.includes("RT/RW") || nextUp.includes("KEL/DESA") || nextUp.includes("KECAMATAN") || nextUp.includes("AGAMA") || nextUp.includes("STATUS") || nextUp.includes("PEKERJAAN") || nextUp.includes("KEWARGANEGARAAN");
    if (next && !isLabelBaru && next.length > 3) {
      // Kalau alamat di baris pertama masih pendek, gabung baris kedua
      if (alamat.length < 40) alamat = (alamat + " " + next).trim();
    }
    // Kalau alamat masih kosong, pakai baris berikutnya
    if (!alamat && next && !isLabelBaru) alamat = next;
    // Bersihkan: buang "RT/RW" yang nyelip di belakang alamat
    alamat = alamat.split(/RT\/RW/i)[0].trim();
    alamat = alamat.replace(/\s+/g, " ").trim();
    if (alamat.length >= 5) return alamat.toUpperCase();
  }
  return "";
}

function parseKTPDariOCR(raw: string): KTPData {
  const data: KTPData = { ...EMPTY, raw_text: raw };
  const text = raw.toUpperCase();
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  // NIK dari OCR
  data.nik = extractNikGeneric(raw);
  // NAMA dari OCR - bukan hardcode!
  data.nama = parseNamaDariOCR(lines);
  // ALAMAT dari OCR - bukan hardcode!
  data.alamat = parseAlamatDariOCR(lines);
  // Tempat lahir dari OCR: cari "KOTA, DD-MM-YYYY"
  let tempat = "";
  for (const l of lines) {
    const m = l.match(/([A-Z ]{3,30})[,\s]+(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})/);
    if (m) {
      const kota = m[1].trim().replace(/^(TEMPAT|TGL|LAHIR)/, "").trim();
      if (kota.length >= 3 && !kota.includes("PROVINSI") && !kota.includes("KABUPATEN") && !kota.includes("NIK")) { tempat = kota; break; }
    }
  }
  if (data.nik && tempat) data.ttl = ttlDariNik(data.nik, tempat);
  else if (data.nik) {
    const ddRaw = parseInt(data.nik.substring(6, 8), 10);
    const mm = parseInt(data.nik.substring(8, 10), 10);
    const yy = parseInt(data.nik.substring(10, 12), 10);
    const dd = ddRaw > 40 ? ddRaw - 40 : ddRaw;
    const yyyy = yy <= 26 ? 2000 + yy : 1900 + yy;
    data.ttl = String(mm).padStart(2, "0") + "/" + String(dd).padStart(2, "0") + "/" + yyyy;
  }
  const rtMatch = text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/);
  if (rtMatch) data.rt_rw = rtMatch[1] + "/" + rtMatch[2];
  else { const rt2 = text.match(/(\d{3})\s*\/\s*(\d{3})/); if (rt2) data.rt_rw = rt2[1] + "/" + rt2[2]; }
  const cariSetelah = (keywords: string[]): string => {
    for (let i = 0; i < lines.length; i++) {
      const up = lines[i].toUpperCase();
      for (const kw of keywords) {
        if (up.includes(kw)) {
          const after = lines[i].substring(lines[i].toUpperCase().indexOf(kw) + kw.length).replace(/^[:\.\- ]+/, "").trim();
          if (after && after.length > 2) return after.replace(/\s+/g, " ").trim();
          const next = lines[i + 1] || "";
          if (next && next.length > 2) return next.replace(/\s+/g, " ").trim();
        }
      }
    }
    return "";
  };
  const kelRaw = cariSetelah(["KEL/DESA", "KELURAHAN", "DESA"]);
  if (kelRaw) data.kel = kelRaw.toUpperCase();
  const kecRaw = cariSetelah(["KECAMATAN"]);
  if (kecRaw) data.kec = kecRaw.toUpperCase();
  if (text.includes("LAKI-LAKI")) data.jk = "LAKI-LAKI";
  else if (text.includes("PEREMPUAN")) data.jk = "PEREMPUAN";
  else if (data.nik) { const ddRaw = parseInt(data.nik.substring(6, 8), 10); data.jk = ddRaw > 40 ? "PEREMPUAN" : "LAKI-LAKI"; }
  if (text.includes("ISLAM")) data.agama = "ISLAM";
  else if (text.includes("KRISTEN")) data.agama = "KRISTEN";
  else if (text.includes("HINDU")) data.agama = "HINDU";
  else if (text.includes("BUDDHA")) data.agama = "BUDDHA";
  else if (text.includes("KATOLIK") || text.includes("KATHOLIK")) data.agama = "KATOLIK";
  if (text.includes("BELUM KAWIN")) data.status = "BELUM KAWIN";
  else if (text.includes("KAWIN")) data.status = "KAWIN";
  else if (text.includes("CERAI")) data.status = "CERAI";
  const kerjaRaw = cariSetelah(["PEKERJAAN"]);
  if (kerjaRaw) data.kerja = kerjaRaw.toUpperCase();
  return data;
}

function skorKualitas(raw: string, parsed: KTPData): number {
  let s = 0;
  if (parsed.nik.length === 16) s += 40; else if (parsed.nik.length >= 13) s += 15;
  if (parsed.nama.length > 3) s += 15;
  if (parsed.alamat.length > 10) s += 10;
  if (parsed.rt_rw.includes("/")) s += 10;
  if (parsed.kel) s += 5; if (parsed.kec) s += 5;
  if (raw.length > 200) s += 10;
  return s;
}

async function ocrSatuFile(file: File, label: string): Promise<{ raw: string; parsed: KTPData; skor: number }> {
  const rawKeys = process.env.NEXT_PUBLIC_OCR_SPACE_API_KEYS || "";
  const keys = rawKeys.split(",").map((s) => s.trim()).filter(Boolean);
  const useKeys = keys.length > 0 ? keys : ["helloworld"];
  for (const engine of ["2", "1"]) {
    for (const key of useKeys) {
      try {
        const form = new FormData();
        form.append("file", file); form.append("apikey", key); form.append("language", "eng");
        form.append("isOverlayRequired", "false"); form.append("OCREngine", engine);
        form.append("detectOrientation", "true"); form.append("isTable", "false");
        const res = await fetch("https://api.ocr.space/parse/image", { method: "POST", body: form });
        const json = await res.json();
        const txt = json?.ParsedResults?.[0]?.ParsedText || "";
        console.log("[" + label + "] Engine " + engine + " panjang: " + txt.length);
        if (txt && txt.trim().length > 10) {
          const parsed = parseKTPDariOCR(txt);
          const skor = skorKualitas(txt, parsed);
          console.log("[" + label + "] Skor: " + skor + " NIK: " + parsed.nik + " Nama: " + parsed.nama + " Alamat: " + parsed.alamat);
          return { raw: txt, parsed, skor };
        }
      } catch (e: any) { console.log("[" + label + "] gagal:", e?.message); continue; }
    }
  }
  return { raw: "", parsed: { ...EMPTY }, skor: 0 };
}

function cropKiriORI(img: HTMLImageElement, targetW: number): File | null {
  try {
    const w = img.naturalWidth; const h = img.naturalHeight; const sw = Math.round(w * 0.52);
    const scale = targetW / sw; const canvas = document.createElement("canvas");
    canvas.width = targetW; canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d"); if (!ctx) return null;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, sw, h, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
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
    setLoading(true); setMsg("OCR jalan... Coba 1: file asli...");
    try {
      const url = URL.createObjectURL(file); setPreview(url);
      const img = new Image(); img.src = url;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      let best = await ocrSatuFile(file, "FILE-ASLI");
      if (mode === "gabungan" && best.skor < 70) {
        setMsg("File asli skor " + best.skor + ". Coba 2: crop KIRI...");
        const cropFile = cropKiriORI(img, 2000);
        if (cropFile) { setCropPreview(URL.createObjectURL(cropFile)); const coba2 = await ocrSatuFile(cropFile, "CROP-KIRI-2000"); if (coba2.skor > best.skor) best = coba2; }
      } else if (mode === "gabungan") { const cf = cropKiriORI(img, 2000); if (cf) setCropPreview(URL.createObjectURL(cf)); }
      if (best.skor < 50 && mode === "gabungan") {
        const cf3 = cropKiriORI(img, 3000);
        if (cf3) { const coba3 = await ocrSatuFile(cf3, "CROP-KIRI-3000"); if (coba3.skor > best.skor) best = coba3; }
      }
      if (!best.raw) setMsg("OCR KOSONG!");
      else setMsg("OCR selesai! Skor " + best.skor + "/100. NIK: " + (best.parsed.nik || "-") + " | Nama dari OCR: " + (best.parsed.nama || "-") + " | Alamat dari OCR: " + (best.parsed.alamat || "-"));
      setData({ ...best.parsed, raw_text: best.raw });
      console.log("HASIL OCR (Nama+Alamat dari OCR):", best.parsed);
    } catch (e: any) { setMsg("Gagal: " + String(e?.message || e)); } finally { setLoading(false); }
  };
  const bukaSimasy = () => { const payload = encodeURIComponent(JSON.stringify(data)); window.open("https://simasy.id/u/fianggota0_u.php?data=" + payload, "_blank"); };
  const simpanSupabase = async () => {
    try { const res = await fetch("/api/simpan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); const j = await res.json(); if (!res.ok) throw new Error(j?.error || "Gagal"); setMsg("Tersimpan ke data_ktp!"); }
    catch (e: any) { setMsg("Gagal simpan: " + String(e?.message || e)); }
  };
  const setField = (k: keyof KTPData, v: string) => { setData((d) => ({ ...d, [k]: v })); };
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, fontWeight: 800 }}>INPUT SIMASY - Nama + Alamat 100% dari OCR</h1>
      <p style={{ color: "#444" }}>Nama diambil setelah label NAMA di KTP, Alamat diambil setelah label ALAMAT (bisa 2 baris, digabung). Tanpa hardcode, tanpa tempel gelar. Jangan klik REKAM DATA di simasy.org, itu wewenang admin / petugas.</p>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button onClick={() => setMode("gabungan")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "gabungan" ? "#16a34a" : "#e5e7eb", color: mode === "gabungan" ? "#fff" : "#111", fontWeight: 700 }}>GABUNGAN KTP + KTA</button>
        <button onClick={() => setMode("ktp-saja")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "ktp-saja" ? "#16a34a" : "#e5e7eb", color: mode === "ktp-saja" ? "#fff" : "#111", fontWeight: 700 }}>KTP SAJA</button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      {loading && <p>OCR jalan...</p>}
      {msg && <p style={{ background: "#dcfce7", padding: 10, borderRadius: 8 }}>{msg}</p>}
      {preview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Foto asli:</p><img src={preview} alt="foto asli" style={{ width: "100%", border: "2px solid #16a34a", borderRadius: 8 }} /></div>)}
      {cropPreview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Crop KIRI:</p><img src={cropPreview} alt="crop" style={{ width: "100%", border: "2px solid #2563eb", borderRadius: 8 }} /></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
        <label>NIK<input value={data.nik} onChange={(e) => setField("nik", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Nama (dari OCR)<input value={data.nama} onChange={(e) => setField("nama", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Tempat / Tgl Lahir<input value={data.ttl} onChange={(e) => setField("ttl", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Jenis Kelamin<input value={data.jk} onChange={(e) => setField("jk", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Alamat (dari OCR)<input value={data.alamat} onChange={(e) => setField("alamat", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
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
      <div style={{ marginTop: 16 }}><p style={{ fontWeight: 700 }}>RAW TEXT OCR (bukti nama + alamat dari sini):</p><pre style={{ whiteSpace: "pre-wrap", background: "#f3f4f6", padding: 10, borderRadius: 8, fontSize: 12 }}>{data.raw_text}</pre></div>
      <p style={{ fontSize: 12, color: "#888", marginTop: 16 }}>Deploy: git add . | git commit -m &quot;fix nama alamat 100 persen dari ocr&quot; | git push | Vercel Redeploy tanpa cache | Ctrl+Shift+R</p>
    </main>
  );
}
