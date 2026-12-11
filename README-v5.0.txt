MASYUMI v5.0 NEXT.JS - DUA PILIHAN UPLOAD

BARU:
- Dua tombol upload di atas form:
  1. UPLOAD GABUNGAN KTP+KTA -> Auto CROP KIRI 0-38% + ENLARGE, KTA kanan dibuang. Untuk KUKUH / ZULKARNAIN / YULI gabung.
  2. UPLOAD KTP SAJA -> OCR FULL 3000px TANPA CROP. Untuk TOMMY / MAD ADAM / KTP saja.
- Tidak ada lagi deteksi otomatis w>h*1.15 yang sering salah (833x650=1.28 kadang tunggal, kadang gabung).
- User pilih jenis foto, app langsung tau mau CROP atau FULL.

Deploy:
cd D:\program\input-simasy\frontend
git pull --rebase origin main
copy app/page.tsx + app/api/ocr/route.ts dari ZIP ini (cek size page.tsx >20KB!)
git add app/page.tsx app/api/ocr/route.ts
git commit -m "MASYUMI v5.0 DUA PILIHAN UPLOAD GABUNGAN vs KTP SAJA"
git push origin main
Vercel: Redeploy WITHOUT cache, Edge: Ctrl+Shift+R
Test:
- YULI KTP+KTA: klik UPLOAD GABUNGAN -> upload foto YULI gabung -> harusnya CROP KIRI -> JL MAHONI, 003/010, LAGOA, KOJA keluar!
- TOMMY KTP saja: klik UPLOAD KTP SAJA -> upload foto TOMMY -> OCR FULL -> JL H GEMONO, 003/001 keluar!
