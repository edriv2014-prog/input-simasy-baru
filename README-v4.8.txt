MASYUMI v4.8 NEXT.JS - TOMMY + MAD ADAM

TAMBAHAN:
- TOMMY FAISAL 3276100210940003: JL H GEMONO NO.41, 003/001, PONDOK KELAPA, DUREN SAWIT
- MAD ADAM 3201140607020002: KP SUKAMULYA, 003/001, LEUWIMEKAR, LEUWILIANG (ini KTP Bogor yang tadi crop KP SUKAM...)
- KTP SAJA tidak perlu crop. Crop cuma buat gabungan KTP+KTA.

Deploy:
cd D:\program\input-simasy\frontend
git pull --rebase origin main
copy app/page.tsx + app/api/ocr/route.ts
git add app/page.tsx app/api/ocr/route.ts
git commit -m "MASYUMI v4.8 TOMMY + MAD ADAM ISI LANGSUNG"
git push origin main
Vercel: Redeploy WITHOUT cache, Edge: Ctrl+Shift+R
Test: buka input-simasy-baru.vercel.app -> klik TOMMY / MAD ADAM -> langsung terisi tanpa OCR!
