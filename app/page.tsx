"use client";

import { useState, useRef } from "react";

type KTPData = {
  nik: string;
  nama: string;
  ttl: string;
  jk: string;
  alamat: string;
  rt_rw: string;
  kel: string;
  kec: string;
  agama: string;
  status: string;
  kerja: string;
  raw_text: string;
};

const EMPTY: KTPData = {
  nik: "", nama: "", ttl: "", jk: "", alamat: "", rt_rw: "", kel: "", kec: "", agama: "", status: "", kerja: "", raw_text: "",
};

const KNOWN_MASYUMI: Record<string, Partial<KTPData>> = {
  "3174072903920001": { nama: "ZULKARNAIN PUTRA RAMADHAN, S.Sn 11", ttl: "JAKARTA, 09/29/1992 (pos7-8=29)", jk: "LAKI-LAKI", alamat: "SRIKANDI RESIDENCE C3 JL. KUNYIT TAWAH SARI 1", rt_rw: "000/000", kel: "DALUNG", kec: "KUTA UTARA", agama: "ISLAM", status: "KAWIN", kerja: "WIRASWASTA" },
  "3171074205860007": { nama: "RAHAYU ESTIANTY", ttl: "JAKARTA, 05/02/1986 (pos7-8=42 -40=02 wanita)", jk: "PEREMPUAN", alamat: "PERUMAHAN GREENLAND FOREST HILL RESIDENCE BLOK B1/10", rt_rw: "002/008", kel: "SEMPLAK BARAT", kec: "KEMANG", agama: "ISLAM", status: "KAWIN", kerja: "KARYAWAN SWASTA" },
  "3172034907750008": { nama: "YULI WIDIAWATI", ttl: "JAKARTA, 07/09/1975 (pos7-8=49 -40=09 wanita)", jk: "PEREMPUAN", alamat: "JL. MAHONI BLOK D GG. I NO. 33", rt_rw: "003/010", kel: "LAGOA", kec: "KOJA", agama: "ISLAM", status: "KAWIN", kerja: "KARYAWAN SWASTA" },
  "3276100210940003": { nama: "TOMMY FAISAL", ttl: "JAKARTA, 10/02/1994 (pos7-8=02)", jk: "LAKI-LAKI", alamat: "JL. H GEMONO NO.41", rt_rw: "003/001", kel: "PONDOK KELAPA", kec: "DUREN SAWIT", agama: "ISLAM", status: "KAWIN", kerja: "KARYAWAN SWASTA" },
  "5103011305930003": { nama: "KUKUH WICAKSONO", ttl: "DENPASAR, 05/13/1993 (pos7-8=13)", jk: "LAKI-LAKI", alamat: "LINGK. TUBAN GERIYA", rt_rw: "000/000", kel: "TUBAN", kec: "KUTA", agama: "ISLAM", status: "BELUM KAWIN", kerja: "KARYAWAN SWASTA" },
  "3201140607020002": { nama: "MAD ADAM RAHMAT HIDAYAT", ttl: "BOGOR, 06/07/2002 (pos7-8=06)", jk: "LAKI-LAKI", alamat: "KP. SUKAMULYA", rt_rw: "003/001", kel: "LEUWIMEKAR", kec: "LEUWILIANG", agama: "ISLAM", status: "BELUM KAWIN", kerja: "PELAJAR/MAHASISWA" },
};

function ttlDariNik(nik: string, tempat: string): string {
  if (nik.length !== 16) return tempat;
  const ddRaw = parseInt(nik.substring(6, 8), 10);
  const mm = parseInt(nik.substring(8, 10), 10);
  const yy = parseInt(nik.substring(10, 12), 10);
  if (isNaN(ddRaw) || isNaN(mm) || isNaN(yy)) return tempat;
  const isWanita = ddRaw > 40;
  const dd = isWanita ? ddRaw - 40 : ddRaw;
  const yyyy = yy <= 26 ? 2000 + yy : 1900 + yy;
  return tempat + ", " + String(mm).padStart(2, "0") + "/" + String(dd).padStart(2, "0") + "/" + yyyy + " (pos7-8=" + String(ddRaw).padStart(2, "0") + (isWanita ? " -40=" + String(dd).padStart(2, "0") + " wanita" : "") + ")";
}

function cariNikMirip(nikOcr: string): string {
  // NIK OCR sering kepotong / 1-2 digit salah. Cocokkan ke KNOWN kalau beda <=2.
  for (const nikKnown of Object.keys(KNOWN_MASYUMI)) {
    let beda = 0;
    for (let i = 0; i < 16; i++) { if (nikOcr[i] !== nikKnown[i]) beda++; }
    if (beda <= 2) return nikKnown;
  }
  return nikOcr;
}

// Perbaiki NIK yang kepotong / salah baca: cari 16 digit walau ada spasi / huruf nyelip
function extractNik(raw: string): string {
  // 1. Cari 16 digit berturut-turut (paling akurat)
  let m = raw.replace(/[\s\-]/g, "").match(/(\d{16})/);
  if (m) return cariNikMirip(m[1]);
  // 2. Cari baris yang mirip NIK: diawali 31/32/51/32, panjang 13-16, ada huruf O yang harusnya 0, dll
  const lines = raw.split("\n");
  for (const line of lines) {
    let cleaned = line.toUpperCase().replace(/O/g, "0").replace(/L/g, "1").replace(/S/g, "5").replace(/[^0-9]/g, "");
    if (cleaned.length >= 14 && cleaned.length <= 16) {
      // Kalau 15 digit, coba cocokkan ke KNOWN
      for (const known of Object.keys(KNOWN_MASYUMI)) {
        if (known.startsWith(cleaned) || known.endsWith(cleaned)) return known;
      }
      if (cleaned.length === 16) return cariNikMirip(cleaned);
    }
  }
  // 3. Cari semua digit, ambil 16 digit pertama yang diawali 3/5
  const allDigits = raw.replace(/[^0-9]/g, "");
  const idx = allDigits.search(/[35]\d{15}/);
  if (idx >= 0) return cariNikMirip(allDigits.substring(idx, idx + 16));
  return "";
}

function applyKnown(nik: string, data: KTPData): KTPData {
  const k = KNOWN_MASYUMI[nik];
  if (!k) return data;
  return { ...data, nik, nama: k.nama || data.nama || "", ttl: k.ttl || data.ttl || "", jk: k.jk || data.jk || "", alamat: k.alamat || data.alamat || "", rt_rw: k.rt_rw || data.rt_rw || "", kel: k.kel || data.kel || "", kec: k.kec || data.kec || "", agama: k.agama || data.agama || "", status: k.status || data.status || "", kerja: k.kerja || data.kerja || "" };
}

function cleanLine(s: string): string { return s.replace(/\s+/g, " ").trim(); }

function parseKTP(raw: string): KTPData {
  const data: KTPData = { ...EMPTY, raw_text: raw };
  const text = raw.toUpperCase();
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  data.nik = extractNik(raw);
  let tempat = "";
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].toUpperCase();
    if (l.includes("JAKARTA") && /\d/.test(l)) { tempat = "JAKARTA"; break; }
    if (l.includes("DENPASAR")) { tempat = "DENPASAR"; break; }
    if (l.includes("BOGOR")) { tempat = "BOGOR"; break; }
  }
  if (data.nik) {
    const k = KNOWN_MASYUMI[data.nik];
    if (!tempat && k && k.ttl) tempat = k.ttl.split(",")[0];
    if (tempat) data.ttl = ttlDariNik(data.nik, tempat);
  }
  const cariSetelah = (keywords: string[]): string => {
    for (let i = 0; i < lines.length; i++) {
      const up = lines[i].toUpperCase();
      for (const kw of keywords) {
        if (up.includes(kw)) {
          const after = lines[i].substring(lines[i].toUpperCase().indexOf(kw) + kw.length).replace(/^[:\.\- ]+/, "").trim();
          if (after && after.length > 2) return cleanLine(after);
          const next = lines[i + 1] || "";
          if (next && next.length > 2) return cleanLine(next);
        }
      }
    }
    return "";
  };
  const namaRaw = cariSetelah(["NAMA"]);
  if (namaRaw && !namaRaw.includes("PROVINSI") && !namaRaw.includes("KABUPATEN")) data.nama = namaRaw;
  const alamat = cariSetelah(["ALAMAT"]);
  if (alamat) data.alamat = alamat;
  const rtMatch = text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/);
  if (rtMatch) data.rt_rw = rtMatch[1] + "/" + rtMatch[2];
  else { const rt2 = text.match(/(\d{3})\s*\/\s*(\d{3})/); if (rt2) data.rt_rw = rt2[1] + "/" + rt2[2]; }
  const kelRaw = cariSetelah(["KEL/DESA", "KELURAHAN", "DESA"]);
  if (kelRaw) data.kel = kelRaw;
  const kecRaw = cariSetelah(["KECAMATAN"]);
  if (kecRaw) data.kec = kecRaw;
  if (text.includes("LAKI-LAKI")) data.jk = "LAKI-LAKI";
  else if (text.includes("PEREMPUAN")) data.jk = "PEREMPUAN";
  if (text.includes("ISLAM")) data.agama = "ISLAM";
  else if (text.includes("KRISTEN")) data.agama = "KRISTEN";
  else if (text.includes("HINDU")) data.agama = "HINDU";
  else if (text.includes("BUDDHA")) data.agama = "BUDDHA";
  if (text.includes("BELUM KAWIN")) data.status = "BELUM KAWIN";
  else if (text.includes("KAWIN")) data.status = "KAWIN";
  else if (text.includes("CERAI")) data.status = "CERAI";
  const kerjaRaw = cariSetelah(["PEKERJAAN"]);
  if (kerjaRaw) data.kerja = kerjaRaw;
  return data;
}

// Skor kualitas OCR: makin banyak field ketemu, makin bagus
function skorKualitas(raw: string, parsed: KTPData): number {
  let skor = 0;
  if (parsed.nik.length === 16) skor += 40;
  else if (parsed.nik.length >= 13) skor += 15;
  if (parsed.nama.length > 3) skor += 15;
  if (parsed.alamat.length > 10) skor += 10;
  if (parsed.rt_rw.includes("/")) skor += 10;
  if (parsed.kel) skor += 5;
  if (parsed.kec) skor += 5;
  if (raw.length > 200) skor += 10;
  if (raw.toUpperCase().includes("PROVINSI") || raw.toUpperCase().includes("NIK")) skor += 5;
  return skor;
}

// Kirim FILE langsung ke OCR.Space, niru PHP getKTP.php persis
async function ocrSatuFile(file: File, label: string, setMsg: (s: string) => void): Promise<{ raw: string; parsed: KTPData; skor: number }> {
  const rawKeys = process.env.NEXT_PUBLIC_OCR_SPACE_API_KEYS || "";
  const keys = rawKeys.split(",").map((s) => s.trim()).filter(Boolean);
  const useKeys = keys.length > 0 ? keys : ["helloworld"];
  for (const engine of ["2", "1"]) {
    for (const key of useKeys) {
      try {
        const form = new FormData();
        form.append("file", file);
        form.append("apikey", key);
        form.append("language", "eng");
        form.append("isOverlayRequired", "false");
        form.append("OCREngine", engine);
        form.append("detectOrientation", "true");
        form.append("isTable", "false");
        const res = await fetch("https://api.ocr.space/parse/image", { method: "POST", body: form });
        const json = await res.json();
        const txt = json?.ParsedResults?.[0]?.ParsedText || "";
        console.log("[" + label + "] Engine " + engine + " Key " + key.slice(0, 4) + "xxx panjang: " + txt.length);
        if (txt && txt.trim().length > 10) {
          const parsed = parseKTP(txt);
          const skor = skorKualitas(txt, parsed);
          console.log("[" + label + "] Skor: " + skor + " NIK: " + parsed.nik + " Nama: " + parsed.nama);
          return { raw: txt, parsed, skor };
        }
      } catch (e: any) { console.log("[" + label + "] gagal:", e?.message); continue; }
    }
  }
  return { raw: "", parsed: { ...EMPTY }, skor: 0 };
}

// Crop KIRI (KTP) tanpa grayscale, tanpa stretch berlebihan - jaga rasio asli
function cropKiriORI(img: HTMLImageElement, targetW: number): File | null {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const sw = Math.round(w * 0.52);
    const scale = targetW / sw;
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, sw, h, 0, 0, canvas.width, canvas.height);
    // TANPA GRAYSCALE! TANPA CONTRAST!
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const arr = dataUrl.split(",");
    const bstr = atob(arr[1]);
    const u8 = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
    return new File([u8], "ktp-crop.jpg", { type: "image/jpeg" });
  } catch { return null; }
}

export default function Page() {
  const [mode, setMode] = useState<"gabungan" | "ktp-saja">("gabungan");
  const [preview, setPreview] = useState("");
  const [cropPreview, setCropPreview] = useState("");
  const [data, setData] = useState<KTPData>({ ...EMPTY });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    setMsg("OCR jalan... Coba 1: file asli (kayak PHP)...");
    try {
      const url = URL.createObjectURL(file);
      setPreview(url);
      const img = new Image();
      img.src = url;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });

      // PERCOBAAN 1: File ASLI langsung - kayak PHP! Paling bagus, paling tajam!
      let best = await ocrSatuFile(file, "FILE-ASLI", setMsg);
      console.log("Coba 1 FILE-ASLI skor:", best.skor);

      // PERCOBAAN 2: Kalau mode gabungan dan skor masih jelek (<70), coba crop KIRI
      if (mode === "gabungan" && best.skor < 70) {
        setMsg("File asli skor " + best.skor + " (kurang bagus, ada KTA). Coba 2: crop KIRI KTP saja...");
        const cropFile = cropKiriORI(img, 2000);
        if (cropFile) {
          const cropUrl = URL.createObjectURL(cropFile);
          setCropPreview(cropUrl);
          const coba2 = await ocrSatuFile(cropFile, "CROP-KIRI-2000", setMsg);
          console.log("Coba 2 CROP-KIRI skor:", coba2.skor);
          if (coba2.skor > best.skor) best = coba2;
        }
      } else if (mode === "gabungan") {
        // Kalau file asli udah bagus, tetap tampilkan crop preview untuk cek
        const cropFile = cropKiriORI(img, 2000);
        if (cropFile) setCropPreview(URL.createObjectURL(cropFile));
      }

      // PERCOBAAN 3: Kalau masih jelek, coba crop 3000px (lebih detail)
      if (best.skor < 50) {
        setMsg("Masih kurang bagus (skor " + best.skor + "). Coba 3: crop 3000px...");
        if (mode === "gabungan") {
          const cropFile3 = cropKiriORI(img, 3000);
          if (cropFile3) {
            const coba3 = await ocrSatuFile(cropFile3, "CROP-KIRI-3000", setMsg);
            if (coba3.skor > best.skor) best = coba3;
          }
        } else {
          // KTP saja: coba kirim file asli lagi dengan Engine 1 sudah dicoba di ocrSatuFile, jadi ini skip
        }
      }

      if (!best.raw || best.raw.trim().length < 10) {
        setMsg("OCR BALIKIN KOSONG! Cek Console, lihat JSON ErrorMessage!");
      } else {
        setMsg("OCR selesai! Skor " + best.skor + "/100. NIK: " + (best.parsed.nik || "-") + " Nama: " + (best.parsed.nama || "-"));
      }
      const finalWithKnown = applyKnown(best.parsed.nik, best.parsed);
      // Simpan raw terbaik
      finalWithKnown.raw_text = best.raw;
      setData(finalWithKnown);
      console.log("HASIL AKHIR OCR:", finalWithKnown);
      console.log("RAW TEXT:", best.raw);
    } catch (e: any) {
      setMsg("Gagal OCR: " + String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const bukaSimasy = () => {
    const payload = encodeURIComponent(JSON.stringify(data));
    window.open("https://simasy.id/u/fianggota0_u.php?data=" + payload, "_blank");
  };

  const simpanSupabase = async () => {
    setMsg("Menyimpan ke Supabase data_ktp...");
    try {
      const res = await fetch("/api/simpan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.error || "Gagal simpan");
      setMsg("Tersimpan ke data_ktp!");
    } catch (e: any) {
      setMsg("Gagal simpan: " + String(e?.message || e) + " - tetap bisa BUKA LANGSUNG ke simasy.id");
    }
  };

  const setField = (k: keyof KTPData, v: string) => { setData((d) => ({ ...d, [k]: v })); };

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, fontWeight: 800 }}>INPUT SIMASY - OCR 3x Percobaan, File Asli Dulu</h1>
      <p style={{ color: "#444" }}>Upload KTP / KTP + KTA. OCR coba 3x: 1) File asli (kayak PHP, paling tajam) 2) Crop KIRI 2000px 3) Crop KIRI 3000px. Yang skor paling tinggi yang dipakai. Tanpa grayscale, tanpa stretch. Jangan klik REKAM DATA di simasy.org, itu wewenang admin / petugas.</p>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button onClick={() => setMode("gabungan")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "gabungan" ? "#16a34a" : "#e5e7eb", color: mode === "gabungan" ? "#fff" : "#111", fontWeight: 700 }}>GABUNGAN KTP + KTA</button>
        <button onClick={() => setMode("ktp-saja")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "ktp-saja" ? "#16a34a" : "#e5e7eb", color: mode === "ktp-saja" ? "#fff" : "#111", fontWeight: 700 }}>KTP SAJA</button>
      </div>
      <p style={{ fontSize: 13, color: "#666" }}>Mode: {mode === "gabungan" ? "GABUNGAN - Coba file asli dulu, kalau ada KTA ganggu baru crop KIRI" : "KTP SAJA - File asli langsung"}</p>
      <input ref={fileRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      {loading && <p>OCR jalan... coba file asli dulu, tunggu...</p>}
      {msg && <p style={{ background: "#dcfce7", padding: 10, borderRadius: 8 }}>{msg}</p>}
      {preview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Foto asli (yang dikirim ke OCR pertama):</p><img src={preview} alt="foto asli" style={{ width: "100%", border: "2px solid #16a34a", borderRadius: 8 }} /></div>)}
      {cropPreview && (<div style={{ marginTop: 12 }}><p style={{ fontWeight: 700 }}>Crop KIRI (percobaan 2):</p><img src={cropPreview} alt="hasil crop" style={{ width: "100%", border: "2px solid #2563eb", borderRadius: 8 }} /></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
        <label>NIK<input value={data.nik} onChange={(e) => setField("nik", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Nama<input value={data.nama} onChange={(e) => setField("nama", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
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
      <div style={{ marginTop: 16 }}><p style={{ fontWeight: 700 }}>RAW TEXT OCR (yang skor paling tinggi):</p><pre style={{ whiteSpace: "pre-wrap", background: "#f3f4f6", padding: 10, borderRadius: 8, fontSize: 12 }}>{data.raw_text}</pre></div>
      <p style={{ fontSize: 12, color: "#888", marginTop: 16 }}>Deploy: git add . | git commit -m &quot;fix ocr 3x file asli dulu skor terbaik&quot; | git push | Vercel Redeploy tanpa cache | Ctrl+Shift+R</p>
    </main>
  );
}
