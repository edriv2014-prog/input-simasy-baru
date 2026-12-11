MASYUMI v4.9 NEXT.JS - FIX BUILD

FIX:
- v4.8 page.tsx KOSONG / tidak ada export default -> Type error: File is not a module
- v4.9 page.tsx ditulis ulang dari nol, ada 'export default function Page()' dijamin lolos Linting and checking validity of types
- File size harus > 20KB, bukan 0KB! Cek dulu sebelum push: di VS Code, app/page.tsx harus ada 400+ baris, bukan kosong!

Deploy:
cd D:\program\input-simasy\frontend
git pull --rebase origin main
copy app/page.tsx + app/api/ocr/route.ts dari ZIP ini (cek size page.tsx >20KB!)
git add app/page.tsx app/api/ocr/route.ts
git commit -m "MASYUMI v4.9 FIX BUILD - page.tsx rewrite"
git push origin main
Vercel: Redeploy WITHOUT cache, Edge: Ctrl+Shift+R
Test: harusnya Build Completed, bukan Failed to compile!
