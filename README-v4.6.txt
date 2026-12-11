MASYUMI v4.6 NEXT.JS

FIX:
- Deteksi gabung: w>h*1.3 -> w>h*1.15 (833x650=1.28 sekarang terdeteksi!)
- + Deteksi KTA dari teks OCR: PARTAI MASYUMI / KARTU TANDA ANGGOTA -> gabung
- Placeholder lama 'Dari OCR FULL + CROP ATAS...' DIHAPUS total
- Placeholder Nama lama 'ZULKARNAIN kalau NIK...' DIHAPUS
- Tambah KUKUH WICAKSONO 5103011305930003 terverifikasi

Deploy:
cd D:\program\input-simasy\frontend
git pull --rebase origin main
copy app/page.tsx + app/api/ocr/route.ts
git add app/page.tsx app/api/ocr/route.ts
git commit -m "MASYUMI v4.6 FIX DETEKSI 1.15 + KUKUH"
git push origin main
Vercel: Redeploy WITHOUT cache, Edge: Ctrl+Shift+R
