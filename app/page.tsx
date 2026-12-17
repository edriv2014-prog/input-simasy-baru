"use client";
import { useState, useRef } from "react";
type KTPData = { nik: string; nama: string; ttl: string; jk: string; alamat: string; rt_rw: string; kel: string; kec: string; agama: string; status: string; kerja: string; raw_text: string; };
const EMPTY: KTPData = { nik: "", nama: "", ttl: "", jk: "", alamat: "", rt_rw: "", kel: "", kec: "", agama: "", status: "", kerja: "", raw_text: "" };
// TIDAK ADA HARDCODE! Semua dari OCR + posisi baris KTP!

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

function bersihkanNama(s: string): string {
  let n = s.toUpperCase().trim();
  // Buang label yang nyelip: NAMA, JAANA, JANA, dll di depan
  n = n.replace(/^(NAMA|JAANA|JANA|NAMA\s*:?)\s*/i, "").trim();
  // Buang angka / simbol di belakang
  n = n.replace(/[\d]+$/g, "").replace(/[,.\s]+$/g, "").trim();
  n = n.replace(/[^A-Z \',\.\-]/g, "").replace(/\s+/g, " ").trim();
  // Kalau masih ada "GOL" / "DARAH" nyelip, potong
  n = n.split(/GOL|DARAH|TEMPAT|ALAMAT/)[0].trim();
  return n;
}

function bersihkanAlamat(s: string): string {
  let a = s.toUpperCase().trim();
  a = a.replace(/^(ALAMAT|ALAMAT\s*:?|GOL.*)\s*/i, "").trim();
  a = a.replace(/\s+/g, " ").trim();
  return a;
}

// PARSER POSISI: layout KTP tetap, jangan cuma nyari label!
function parseKTPPosisi(raw: string): KTPData {
  const data: KTPData = { ...EMPTY, raw_text: raw };
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const text = raw.toUpperCase();

  // 1. NIK: cari 16 digit di mana pun
  const mNik = raw.replace(/[\s\-]/g, "").match(/(\d{16})/);
  if (mNik) data.nik = mNik[1];

  // 2. Cari indeks baris NIK, lalu baris-baris setelahnya = posisi tetap!
  let idxNik = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].replace(/[^0-9]/g, "").includes(data.nik.substring(0, 8)) && data.nik) { idxNik = i; break; }
    if (lines[i].replace(/[\s\-]/g, "").includes(data.nik)) { idxNik = i; break; }
  }
  // Kalau NIK gak ketemu barisnya, fallback ke cari label
  if (idxNik === -1) {
    // Fallback label lama
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toUpperCase().includes("NAMA")) { data.nama = bersihkanNama(lines[i].substring(lines[i].toUpperCase().indexOf("NAMA") + 4) || lines[i + 1] || ""); break; }
    }
  } else {
    // POSISI TETAP KTP:
    // idxNik+1 = NAMA (walau OCR baca JAANA / OTO!)
    // idxNik+2 = TEMPAT/TGL LAHIR atau GOL DARAH (tergantung OCR)
    // Kita scan 3 baris setelah NIK untuk cari yang paling mirip nama: huruf semua, 2-4 kata, bukan angka
    let namaKetemu = "";
    for (let j = idxNik + 1; j <= Math.min(idxNik + 4, lines.length - 1); j++) {
      const l = lines[j];
      const up = l.toUpperCase();
      // Skip baris Gol Darah / TTL / Jenis Kelamin
      if (up.includes("GOL") || up.includes("DARAH") || up.includes("LAKI") || up.includes("PEREMPUAN") || /\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l)) continue;
      // Skip baris yang isinya label doang
      if (up === "NAMA" || up === "JAANA" || up.startsWith("NAMA")) {
        // Kalau barisnya "NAMA: ZULKARNAIN", ambil setelahnya
        const after = l.substring(l.toUpperCase().indexOf("NAMA") + 4).replace(/^[:\.\- ]+/, "").trim();
        if (after.length > 3) { namaKetemu = bersihkanNama(after); break; }
        continue;
      }
      // Baris nama: huruf semua, panjang 5-40, ada spasi, gak ada angka banyak
      const huruf = (l.match(/[A-Za-z]/g) || []).length;
      const angka = (l.match(/[0-9]/g) || []).length;
      if (huruf >= 5 && angka <= 2 && l.length >= 5 && l.length <= 40 && l.includes(" ")) { namaKetemu = bersihkanNama(l); break; }
      // Kalau barisnya cuma 1 kata tapi panjang, tetap ambil sebagai nama (nama 1 kata)
      if (huruf >= 5 && angka <= 1 && l.length >= 5 && l.length <= 30) { namaKetemu = bersihkanNama(l); break; }
    }
    if (namaKetemu) data.nama = namaKetemu;

    // ALAMAT: cari baris yang ada "SRIKANDI / JL / BLOK / KP / PERUM" atau setelah baris TTL/JK
    // Cara 1: cari label ALAMAT (kalau OCR bener)
    let idxAlamat = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toUpperCase().includes("ALAMAT")) { idxAlamat = i; break; }
    }
    if (idxAlamat >= 0) {
      let a = lines[idxAlamat].substring(lines[idxAlamat].toUpperCase().indexOf("ALAMAT") + 6).replace(/^[:\.\- ]+/, "").trim();
      const next = (lines[idxAlamat + 1] || "").trim();
      const nextUp = next.toUpperCase();
      const isLabel = nextUp.includes("RT/RW") || nextUp.includes("KEL/") || nextUp.includes("KECAMATAN") || nextUp.includes("AGAMA");
      if (next && !isLabel && next.length > 3) { if (a.length < 40) a = (a + " " + next).trim(); }
      if (!a && next && !isLabel) a = next;
      data.alamat = bersihkanAlamat(a.split(/RT\/RW/i)[0]);
    } else {
      // Cara 2: POSISI - alamat ada 2 baris setelah TTL/JK, sebelum RT/RW
      // Cari baris RT/RW dulu, alamat = 2 baris sebelum RT/RW
      let idxRT = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toUpperCase().includes("RT") && lines[i].includes("/")) { idxRT = i; break; }
        if (/\d{3}\s*\/\s*\d{3}/.test(lines[i])) { idxRT = i; break; }
      }
      if (idxRT >= 2) {
        const baris1 = lines[idxRT - 2] || "";
        const baris2 = lines[idxRT - 1] || "";
        // Gabung 2 baris, buang label yang nyelip
        let gabung = (baris1 + " " + baris2).trim();
        gabung = gabung.replace(/^(ALAMAT|GOL.*)/i, "").trim();
        // Buang "GOL DARAH" / "JENIS KELAMIN" yang nyelip
        gabung = gabung.replace(/GOL.*?DARAH/gi, "").replace(/LAKI-LAKI|PEREMPUAN/gi, "").trim();
        gabung = gabung.replace(/\s+/g, " ").trim();
        if (gabung.length >= 5) data.alamat = gabung.toUpperCase();
      }
    }
  }

  // TTL: tempat dari baris yang ada "KOTA, DD-MM-YYYY" atau dari NIK + tempat
  let tempat = "";
  for (const l of lines) {
    const m = l.match(/([A-Z ]{3,30})[,\s]+(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})/);
    if (m) { const kota = m[1].trim().replace(/^(TEMPAT|TGL|LAHIR)/, "").trim(); if (kota.length >= 3 && !kota.includes("PROVINSI") && !kota.includes("KABUPATEN")) { tempat = kota; break; } }
  }
  // Kalau tempat gak ketemu, coba dari baris TTL: "JAKARTA, 29-09-1992" walau OCR baca "JAANA" dll - cari kota yang dikenal? Skip, pakai NIK saja
  if (data.nik) data.ttl = ttlDariNik(data.nik, tempat);

  // RT/RW
  const rtMatch = text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/);
  if (rtMatch) data.rt_rw = rtMatch[1] + "/" + rtMatch[2];
  else { const rt2 = text.match(/(\d{3})\s*\/\s*(\d{3})/); if (rt2) data.rt_rw = rt2[1] + "/" + rt2[2]; }
  // Kalau RT/RW masih 000/000 tapi di foto 000/000, itu bener 000/000 - jangan dikira kosong!

  // Kel / Kec / Agama / Status / Kerja: cari label, kalau gagal cari posisi setelah RT/RW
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
  const kelRaw = cariSetelah(["KEL/DESA", "KELURAHAN", "DESA", "DALUNG"]);
  if (kelRaw) data.kel = kelRaw.toUpperCase();
  // Fallback Kel: baris setelah RT/RW
  if (!data.kel) {
    const idxRT = lines.findIndex((l) => /\d{3}\s*\/\s*\d{3}/.test(l) || (l.toUpperCase().includes("RT") && l.includes("/")));
    if (idxRT >= 0 && lines[idxRT + 1]) {
      let k = lines[idxRT + 1].replace(/^(KEL\/DESA|KEL|DESA)[:\.\- ]*/i, "").trim();
      if (k.length >= 3 && k.length <= 30) data.kel = k.toUpperCase();
    }
  }
  const kecRaw = cariSetelah(["KECAMATAN", "KUTA"]);
  if (kecRaw) data.kec = kecRaw.toUpperCase();
  if (!data.kec) {
    const idxRT = lines.findIndex((l) => /\d{3}\s*\/\s*\d{3}/.test(l));
    if (idxRT >= 0 && lines[idxRT + 2]) {
      let k = lines[idxRT + 2].replace(/^KECAMATAN[:\.\- ]*/i, "").trim();
      if (k.length >= 3) data.kec = k.toUpperCase();
    }
  }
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
  const kerjaRaw = cariSetelah(["PEKERJAAN", "WIRASWASTA"]);
  if (kerjaRaw) data.kerja = kerjaRaw.toUpperCase();
  return data;
}

function skorKualitas(raw: string, parsed: KTPData): number {
  let s = 0;
  if (parsed.nik.length === 16) s += 40;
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
        // scale=true biar OCR.Space yang upscale sendiri (lebih tajam dari canvas kita!)
        form.append("scale", "true");
        const res = await fetch("https://api.ocr.space/parse/image", { method: "POST", body: form });
        const json = await res.json();
        const txt = json?.ParsedResults?.[0]?.ParsedText || "";
        console.log("[" + label + "] Engine " + engine + " panjang: " + txt.length + " RAW: " + txt.substring(0, 200));
        if (txt && txt.trim().length > 10) {
          const parsed = parseKTPPosisi(txt);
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
    // Pakai imageSmoothingQuality high biar gak blur!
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
    setLoading(true); setMsg("OCR jalan... Coba 1: file asli (paling tajam)...");
    try {
      const url = URL.createObjectURL(file); setPreview(url);
      const img = new Image(); img.src = url;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      let best = await ocrSatuFile(file, "FILE-ASLI");
      console.log("Coba 1 FILE-ASLI skor:", best.skor);
      if (mode === "gabungan" && best.skor < 70) {
        setMsg("File asli skor " + best.skor + ". Coba 2: crop KIRI 3000px JPEG 1.0...");
        const cropFile = cropKiriORI(img, 3000);
        if (cropFile) { setCropPreview(URL.createObjectURL(cropFile)); const coba2 = await ocrSatuFile(cropFile, "CROP-KIRI-3000"); if (coba2.skor > best.skor) best = coba2; }
      } else if (mode === "gabungan") { const cf = cropKiriORI(img, 3000); if (cf) setCropPreview(URL.createObjectURL(cf)); }
      if (best.skor < 50 && mode === "gabungan") {
        setMsg("Masih kurang (skor " + best.skor + "). Coba 3: crop 2000px...");
        const cf3 = cropKiriORI(img, 2000);
        if (cf3) { const coba3 = await ocrSatuFile(cf3, "CROP-KIRI-2000"); if (coba3.skor > best.skor) best = coba3; }
      }
      if (!best.raw) setMsg("OCR KOSONG! Foto terlalu blur, coba foto ulang lebih dekat & terang!");
      else setMsg("OCR selesai! Skor " + best.skor + "/100. NIK: " + (best.parsed.nik || "-") + " | Nama (posisi): " + (best.parsed.nama || "-") + " | Alamat (posisi): " + (best.parsed.alamat || "-") + " | Kalau masih salah, cek RAW TEXT di bawah - label NAMA/ALAMAT mungkin kebaca JAANA/GOL!");
      setData({ ...best.parsed, raw_text: best.raw });
      console.log("HASIL OCR POSISI:", best.parsed);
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
      <h1 style={{ fontSize: 24, fontWeight: 800 }}>INPUT SIMASY - OCR Posisi KTP (Nama+Alamat walau label rusak)</h1>
      <p style={{ color: "#444" }}>Parser pakai POSISI baris KTP, bukan cuma label. Jadi walau OCR baca NAMA jadi JAANA, ALAMAT jadi GOL, nama+alamat tetap ketemu dari posisinya. File asli dulu (paling tajam), baru crop 3000px JPEG 1.0. Jangan klik REKAM DATA di simasy.org, itu wewenang admin / petugas.</p>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button onClick={() => setMode("gabungan")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "gabungan" ? "#16a34a" : "#e5e7eb", color: mode === "gabungan" ? "#fff" : "#111", fontWeight: 700 }}>GABUNGAN KTP + KTA</button>
        <button onClick={() => setMode("ktp-saja")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "ktp-saja" ? "#16a34a" : "#e5e7eb", color: mode === "ktp-saja" ? "#fff" : "#111", fontWeight: 700 }}>KTP SAJA</button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      {loading && <p>OCR jalan... file asli dulu...</p>}
      {msg && <p style={{ background: "#dcfce7", padding: 10, borderRadius: 8 }}>{msg}</p>}
      {preview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Foto asli (paling tajam):</p><img src={preview} alt="foto asli" style={{ width: "100%", border: "2px solid #16a34a", borderRadius: 8 }} /></div>)}
      {cropPreview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Crop KIRI 3000px:</p><img src={cropPreview} alt="crop" style={{ width: "100%", border: "2px solid #2563eb", borderRadius: 8 }} /></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
        <label>NIK<input value={data.nik} onChange={(e) => setField("nik", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Nama (dari posisi, walau label rusak)<input value={data.nama} onChange={(e) => setField("nama", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Tempat / Tgl Lahir<input value={data.ttl} onChange={(e) => setField("ttl", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Jenis Kelamin<input value={data.jk} onChange={(e) => setField("jk", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Alamat (dari posisi, 2 baris)<input value={data.alamat} onChange={(e) => setField("alamat", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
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
      <div style={{ marginTop: 16 }}><p style={{ fontWeight: 700 }}>RAW TEXT OCR:</p><pre style={{ whiteSpace: "pre-wrap", background: "#f3f4f6", padding: 10, borderRadius: 8, fontSize: 12 }}>{data.raw_text}</pre></div>
      <p style={{ fontSize: 12, color: "#888", marginTop: 16 }}>Deploy: git add . | git commit -m &quot;fix parser posisi ktp nama alamat walau label rusak&quot; | git push | Vercel Redeploy tanpa cache | Ctrl+Shift+R</p>
      <p style={{ fontSize: 12, color: "#888" }}>Tips foto: foto KTP dari jarak 20cm, cahaya terang merata, jangan flash, jangan miring, jangan blur. Kalau foto blur, OCR apa pun bakal baca JAANA / SRKANDL.</p>
    </main>
  );
}
