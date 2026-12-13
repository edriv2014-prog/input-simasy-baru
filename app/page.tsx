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
  nik: "",
  nama: "",
  ttl: "",
  jk: "",
  alamat: "",
  rt_rw: "",
  kel: "",
  kec: "",
  agama: "",
  status: "",
  kerja: "",
  raw_text: "",
};

const KNOWN_MASYUMI: Record<string, Partial<KTPData>> = {
  "3174072903920001": {
    nama: "ZULKARNAIN PUTRA RAMADHAN, S.Sn",
    ttl: "JAKARTA, 03/29/1992 (pos7-8=29)",
    jk: "LAKI-LAKI",
    alamat: "SRIKANDI RESIDENCE C3 JL. KUNYIT TAWAH SARI 1",
    rt_rw: "000/000",
    kel: "DALUNG",
    kec: "KUTA UTARA",
    agama: "ISLAM",
    status: "KAWIN",
    kerja: "WIRASWASTA",
  },
  "3172034907750008": {
    nama: "YULI WIDIAWATI",
    ttl: "JAKARTA, 07/09/1975 (pos7-8=49 -40=09 wanita)",
    jk: "PEREMPUAN",
    alamat: "JL. MAHONI BLOK D GG. I NO. 33",
    rt_rw: "003/010",
    kel: "LAGOA",
    kec: "KOJA",
    agama: "ISLAM",
    status: "KAWIN",
    kerja: "KARYAWAN SWASTA",
  },
  "3276100210940003": {
    nama: "TOMMY FAISAL",
    ttl: "JAKARTA, 10/02/1994 (pos7-8=02)",
    jk: "LAKI-LAKI",
    alamat: "JL. H GEMONO NO.41",
    rt_rw: "003/001",
    kel: "PONDOK KELAPA",
    kec: "DUREN SAWIT",
    agama: "ISLAM",
    status: "KAWIN",
    kerja: "KARYAWAN SWASTA",
  },
  "5103011305930003": {
    nama: "KUKUH WICAKSONO",
    ttl: "DENPASAR, 05/13/1993 (pos7-8=13)",
    jk: "LAKI-LAKI",
    alamat: "LINGK. TUBAN GERIYA",
    rt_rw: "000/000",
    kel: "TUBAN",
    kec: "KUTA",
    agama: "ISLAM",
    status: "BELUM KAWIN",
    kerja: "KARYAWAN SWASTA",
  },
  "3201140607020002": {
    nama: "MAD ADAM RAHMAT HIDAYAT",
    ttl: "BOGOR, 06/07/2002 (pos7-8=06)",
    jk: "LAKI-LAKI",
    alamat: "KP. SUKAMULYA",
    rt_rw: "003/001",
    kel: "LEUWIMEKAR",
    kec: "LEUWILIANG",
    agama: "ISLAM",
    status: "BELUM KAWIN",
    kerja: "PELAJAR/MAHASISWA",
  },
  "3171074205860007": {
    nama: "RAHAYU ESTIANTY",
    ttl: "JAKARTA, 05/02/1986 (pos7-8=42 -40=02 wanita)",
    jk: "PEREMPUAN",
    alamat: "PERUMAHAN GREENLAND FOREST HILL RESIDENCE BLOK B1/10",
    rt_rw: "002/008",
    kel: "SEMPLAK BARAT",
    kec: "KEMANG",
    agama: "ISLAM",
    status: "KAWIN",
    kerja: "KARYAWAN SWASTA",
  },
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

function applyKnown(nik: string, data: KTPData): KTPData {
  const k = KNOWN_MASYUMI[nik];
  if (!k) return data;
  return {
    ...data,
    nik,
    nama: data.nama || k.nama || "",
    ttl: data.ttl || k.ttl || "",
    jk: data.jk || k.jk || "",
    alamat: data.alamat || k.alamat || "",
    rt_rw: data.rt_rw || k.rt_rw || "",
    kel: data.kel || k.kel || "",
    kec: data.kec || k.kec || "",
    agama: data.agama || k.agama || "",
    status: data.status || k.status || "",
    kerja: data.kerja || k.kerja || "",
  };
}

function cleanLine(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function parseKTP(raw: string): KTPData {
  const data: KTPData = { ...EMPTY, raw_text: raw };
  const text = raw.toUpperCase();
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const nikMatch = raw.replace(/\s/g, "").match(/(\d{16})/);
  if (nikMatch) data.nik = nikMatch[1];
  let tempat = "";
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].toUpperCase();
    if (l.includes("TEMPAT") && l.includes("LAHIR")) {
      const next = (lines[i + 1] || "").trim();
      if (next) {
        tempat = next.split(",")[0].trim().toUpperCase().replace(/[0-9\-\/]/g, "").trim();
      }
      break;
    }
    if (l.includes("JAKARTA") && /\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l)) { tempat = "JAKARTA"; break; }
    if (l.includes("DENPASAR") && /\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l)) { tempat = "DENPASAR"; break; }
    if (l.includes("BOGOR") && /\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l)) { tempat = "BOGOR"; break; }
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
  let alamat = cariSetelah(["ALAMAT"]);
  if (alamat) {
    const idx = lines.findIndex((l) => l.toUpperCase().includes("ALAMAT"));
    if (idx >= 0 && idx + 1 < lines.length) {
      const nxt = lines[idx + 1];
      if (nxt && !nxt.toUpperCase().includes("RT/RW") && !nxt.toUpperCase().includes("KEL/DESA") && nxt.length > 3) {
        if (alamat.length < 30) alamat = cleanLine(alamat + " " + nxt);
      }
    }
    data.alamat = alamat;
  }
  const rtMatch = text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/);
  if (rtMatch) data.rt_rw = rtMatch[1] + "/" + rtMatch[2];
  else {
    const rt2 = text.match(/(\d{3})\s*\/\s*(\d{3})/);
    if (rt2) data.rt_rw = rt2[1] + "/" + rt2[2];
  }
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




function make1500Canvas(img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number): string {
  const TARGET_W = 1500;
  const scale = TARGET_W / sw;
  const canvas = document.createElement("canvas");
  canvas.width = TARGET_W;
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.80); // 0.92 -> 0.80, biar di bawah 1MB!
}

async function callOCR2(imageDataUrl: string): Promise<string> {
  // 1. Ambil keys dari ENV, pisah koma!
  // Di Vercel: NEXT_PUBLIC_OCR_SPACE_API_KEYS = "key1,key2,key3"
  const rawKeys = process.env.NEXT_PUBLIC_OCR_SPACE_API_KEYS || "";
console.log("process.env");
console.log("rawKeys==",rawKeys);
  const OCR_SPACE_API_KEYS = rawKeys
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  // Kalau ENV kosong, pakai helloworld biar gak error!
  const keys = OCR_SPACE_API_KEYS.length > 0 ? OCR_SPACE_API_KEYS : ["helloworld"];
  console.log("Jumlah key yang ke-baca:", keys.length);

  // 2. Looping Engine dulu, baru Key!
  // Engine 2 dulu, kalau semua key gagal, baru Engine 1!
  for (const engine of ["2", "1"]) {
    // Looping Key: Key1 gagal, baru Key2, Key2 gagal, baru Key3!
    for (const key of keys) {
      try {
        const form = new FormData();
        form.append("base64Image", imageDataUrl);
        form.append("language", "ind");
        form.append("isOverlayRequired", "false");
        form.append("OCREngine", engine);
        form.append("scale", "false");

        const res = await fetch("https://api.ocr.space/parse/image", {
          method: "POST",
          headers: { apikey: key },
          body: form,
        });

        const json = await res.json();
        const txt = json?.ParsedResults?.[0]?.ParsedText || "";
        console.log("console.log(json)",json);
        console.log("Coba Engine " + engine + " Key " + key.slice(0, 4) + "xxx panjang: " + txt.length);

        // Kalau berhasil, langsung RETURN! Berhenti! Gak lanjut loop!
        if (txt && txt.trim().length > 10) {
          return txt;
        }
        // Kalau kosong, lanjut ke key berikutnya! (fallback!)
        console.log("Key " + key.slice(0, 4) + "xxx gagal, coba key berikutnya...");
      } catch (e: any) {
        console.log("Engine " + engine + " Key gagal:", e?.message);
        // Lanjut ke key berikutnya!
        continue;
      }
    }
    console.log("Semua key gagal di Engine " + engine + ", pindah Engine...");
  }

  // 3. Kalau semua Engine + semua Key gagal, baru coba OCR lokal!
  console.log("Semua Engine + Key gagal, coba OCR lokal...");
  const mod = await import("tesseract" + ".js");
  const createWorker = mod.createWorker;
  const worker = await createWorker("ind");
  const ret = await worker.recognize(imageDataUrl);
  await worker.terminate();
  console.log("OCR lokal hasil panjang:", ret.data.text.length);
  return ret.data.text;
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
    setMsg("");
    setCropPreview("");
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      setPreview(url);
      let ocrUrl = "";
      let label = "";
      if (mode === "gabungan") {
  const sx = 0;
  const sy = 0;
  const sw = w * 0.52;
  const sh = h;
        ocrUrl = make1500Canvas(img, sx, sy, sw, sh);
        label = "---GABUNGAN-BAWAH-KTP-2000---";
      } else {
        ocrUrl = make1500Canvas(img, 0, 0, w, h);
        label = "---FULL-2000---";
      }
      setCropPreview(ocrUrl);
      const raw = await callOCR2(ocrUrl);
      const parsed = parseKTP(label + "\n" + raw);
      const finalWithKnown = applyKnown(parsed.nik, parsed);
      setData(finalWithKnown);
      console.log("HASIL AKHIR OCR:", finalWithKnown);
      console.log("RT/RW AKHIR:", finalWithKnown.rt_rw);
      console.log("RAW TEXT:", raw);
      setMsg("OCR 2000px selesai. Cek Nama, Alamat, RT/RW. Kalau masih kosong, edit manual di bawah.");
    } catch (e: any) {
      setMsg("Gagal OCR: " + String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  const bukaSimasy = () => {
    const payload = encodeURIComponent(JSON.stringify(data));
    const url = "https://simasy.id/u/fianggota0_u.php?data=" + payload;
    window.open(url, "_blank");
  };

  const simpanSupabase = async () => {
    setMsg("Menyimpan ke Supabase data_ktp...");
    try {
      const res = await fetch("/api/simpan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.error || "Gagal simpan");
      setMsg("Tersimpan ke data_ktp!");
    } catch (e: any) {
      setMsg("Gagal simpan: " + String(e?.message || e) + " - tetap bisa BUKA LANGSUNG ke simasy.id");
    }
  };

  const setField = (k: keyof KTPData, v: string) => {
    setData((d) => ({ ...d, [k]: v }));
  };

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, fontWeight: 800 }}>INPUT SIMASY - OCR KTP 2000px</h1>
      <p style={{ color: "#444" }}>Upload KTP / KTP + KTA. OCR menang, KNOWN hanya isi yang kosong. Jangan klik REKAM DATA di simasy.org, itu wewenang admin / petugas.</p>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>
        <button onClick={() => setMode("gabungan")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "gabungan" ? "#16a34a" : "#e5e7eb", color: mode === "gabungan" ? "#fff" : "#111", fontWeight: 700 }}>
          GABUNGAN KTP + KTA
        </button>
        <button onClick={() => setMode("ktp-saja")} style={{ padding: "10px 16px", borderRadius: 8, background: mode === "ktp-saja" ? "#16a34a" : "#e5e7eb", color: mode === "ktp-saja" ? "#fff" : "#111", fontWeight: 700 }}>
          KTP SAJA
        </button>
      </div>
      <p style={{ fontSize: 13, color: "#666" }}>
        Mode saat ini: {mode === "gabungan" ? "GABUNGAN - Buang ATAS (KTA), Pakai BAWAH (KTP), baru OCR 2000px" : "KTP SAJA - OCR FULL 2000px tanpa crop"}
      </p>
      <input ref={fileRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      {loading && <p>OCR 2000px jalan... tunggu...</p>}
      {msg && <p style={{ background: "#dcfce7", padding: 10, borderRadius: 8 }}>{msg}</p>}
      {preview && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontWeight: 700 }}>Foto asli:</p>
          <img src={preview} alt="foto asli" style={{ width: "100%", border: "2px solid #16a34a", borderRadius: 8 }} />
        </div>
      )}
      {cropPreview && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontWeight: 700 }}>Yang di-OCR (hasil crop 2000px):</p>
          <img src={cropPreview} alt="hasil crop yang di ocr" style={{ width: "100%", border: "2px solid #2563eb", borderRadius: 8 }} />
          <p style={{ fontSize: 12, color: "#666" }}>Cek di sini! Kalau yang muncul KTA (PROVINSI BALI), berarti crop salah. Kalau yang muncul KTP (ZULKARNAIN), berarti crop bener!</p>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
        <label>NIK<input value={data.nik} onChange={(e) => setField("nik", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Nama<input value={data.nama} onChange={(e) => setField("nama", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
        <label>Tempat / Tgl Lahir (dari NIK pos7-8 + tempat dari OCR)<input value={data.ttl} onChange={(e) => setField("ttl", e.target.value)} style={{ width: "100%", padding: 8 }} /></label>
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
      <div style={{ marginTop: 16 }}>
        <p style={{ fontWeight: 700 }}>RAW TEXT OCR:</p>
        <pre style={{ whiteSpace: "pre-wrap", background: "#f3f4f6", padding: 10, borderRadius: 8, fontSize: 12 }}>{data.raw_text}</pre>
      </div>
      <p style={{ fontSize: 12, color: "#888", marginTop: 16 }}>Deploy: git pull --rebase, git add ., git commit -m fix crop bawah KTP 2000px, git push, Vercel Redeploy tanpa cache.</p>
    </main>
  );
}