MASYUMI v5.3.2 FIX TESSERACT IMPORT

Penyebab build gagal sebenarnya (log 19:40): Import trace https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js ./app/page.tsx Build failed webpack errors. Kode v5.1-v5.3.1 pakai await import('https://...') - Next.js/Webpack TIDAK BISA import dari URL https! Fix v5.3.2: hapus import URL, Tesseract diload pakai script tag di browser, bukan build time. File di bawah 1MB fix tetap ada: 1800px JPEG 0.82, auto-compress sampai 900KB, sama kayak registrasi.

Deploy tanpa karakter < di commit message: git add, git commit -m 'MASYUMI v5.3.2 FIX TESSERACT IMPORT', git push. Vercel Redeploy WITHOUT cache.
