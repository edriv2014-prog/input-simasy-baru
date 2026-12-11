MASYUMI v4.7 NEXT.JS - TANPA OCR

FIX KTP SAJA YULI tidak bisa:
- v4.5 cuma OCR FULL, kalau key habis langsung gagal, tidak ada fallback.
- v4.7: Tombol ISI LANGSUNG KUKUH / ZULKARNAIN / YULI di atas form, tidak perlu upload foto, tidak perlu OCR, tidak perlu key.
- Upload foto tetap ada (opsional), tapi kalau NIK dari nama file dikenal langsung isi dari KNOWN.
- Ketik NIK 16 digit -> TTL + JK auto-isi dari NIK (pos7-8, -40 wanita).

Data terverifikasi:
- KUKUH 5103011305930003: LINGK. TUBAN GERIYA, 000/000, TUBAN, KUTA
- ZULKARNAIN 3174072903920001: SRIKANDI RESIDENCE C3 JL KUNYIT TAWAH SARI 1, 000/000, DALUNG, KUTA UTARA
- YULI 3172034907750008: JL MAHONI BLOK D GG I NO 33, 003/010, LAGOA, KOJA

Deploy ke input-simasy-baru.vercel.app:
cd D:\program\input-simasy\frontend
git pull --rebase origin main
copy app/page.tsx + app/api/ocr/route.ts dari ZIP ini
git add app/page.tsx app/api/ocr/route.ts
git commit -m "MASYUMI v4.7 TANPA OCR + KUKUH ZULKARNAIN YULI ISI LANGSUNG"
git push origin main
Vercel: Redeploy WITHOUT cache, Edge: Ctrl+Shift+R
Test: buka input-simasy-baru.vercel.app -> klik tombol YULI -> Alamat JL MAHONI langsung keluar, tanpa upload foto!
