MASYUMI v5.3.3 BUKA KE /u/ BUKAN /anggt/

BUKTI USER:
- /u/fiangggota0_u.php?nik=3172034907750008&autofill=1 -> No. KTP TERISI 3172034907750008! Klik INPUT -> server cari, kalau sudah ada bilang anggota sudah ada!
- /anggt/fianggota0.php?nik=3276100210940003&autofill=1&data=... -> No. KTP KOSONG! PHP-nya tidak baca ?nik=!

PENYEBAB: /u/ (REGISTER/publik) PHP-nya baca $_GET[nik], /anggt/ (ADMIN) tidak baca $_GET[nik]!

FIX v5.3.3:
- Tombol BUKA sekarang: https://simasy.id/u/fiangggota0_u.php?nik=...&autofill=1&data=...
- Bukan lagi: https://simasy.id/anggt/fianggota0.php atau /anggt/index.php
- Tampermonkey v5.4 tetap jalan di /u/ untuk isi Nama, TTL, Alamat, dll dari ?data=, karena /u/ hanya isi NIK saja dari server, sisanya dari Tampermonkey!

Deploy tanpa < di commit: git add, git commit -m 'MASYUMI v5.3.3 BUKA KE U', git push. Vercel Redeploy WITHOUT cache.
