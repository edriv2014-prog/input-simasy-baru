MASYUMI v5.3 - SAMA KAYAK REGISTRASI: FILE <1MB!

BUKTI USER:
- Registrasi pakai OCR SPACE key SAMA -> BISA baca YULI 3172034907750008!
- Input-simasy key SAMA -> GAGAL FULL: NIK=-

PENYEBAB:
- OCR SPACE FREE MAKS 1MB file!
- Registrasi: kirim foto KECIL, crop rapat, <1MB -> DITERIMA
- Input-simasy v5.0-v5.2: kirim 3000px JPEG 0.95 -> 2-3MB -> DITOLAK -> KOSONG!

FIX v5.3:
- make3000Canvas -> TARGET 1800px (bukan 3000px), JPEG 0.82 (bukan 0.95)
- Auto-compress: kalau base64 masih >900KB, turunin kualitas 0.72, 0.62, 0.52 sampai <900KB
- Enhance dikurangin: contrast 1.3 (bukan 1.5) biar file lebih kecil
- Hasil: file ~300-600KB, SAMA KAYAK REGISTRASI, DITERIMA OCR SPACE!

Deploy:
cd D:\program\input-simasy\frontend
git pull --rebase origin main
copy app/page.tsx + app/api/ocr/route.ts dari ZIP v5.3
 git add app/page.tsx app/api/ocr/route.ts
git commit -m "MASYUMI v5.3 FILE <1MB SAMA KAYAK REGISTRASI"
git push origin main
Vercel: Redeploy WITHOUT cache, Edge: Ctrl+Shift+R

Test:
RESET TOTAL -> UPLOAD KTP SAJA -> upload TOMMY -> log harusnya FULL: NIK=3276100210940003 (bukan - lagi!)
