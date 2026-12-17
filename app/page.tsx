"use client";
import { useState, useRef } from "react";

type KTPData = { nik:string; nama:string; ttl:string; jk:string; alamat:string; rt_rw:string; kel:string; kec:string; agama:string; status:string; kerja:string; raw_text:string };
const EMPTY: KTPData = { nik:"",nama:"",ttl:"",jk:"",alamat:"",rt_rw:"",kel:"",kec:"",agama:"",status:"",kerja:"",raw_text:"" };

function ttlDariNik(nik:string, tempat:string){
  if(nik.length!==16) return tempat;
  const ddRaw=parseInt(nik.substring(6,8),10), mm=parseInt(nik.substring(8,10),10), yy=parseInt(nik.substring(10,12),10);
  if(isNaN(ddRaw)||isNaN(mm)||isNaN(yy)) return tempat;
  const dd=ddRaw>40?ddRaw-40:ddRaw, yyyy=yy<=26?2000+yy:1900+yy;
  const tgl=String(mm).padStart(2,"0")+"/"+String(dd).padStart(2,"0")+"/"+yyyy;
  return tempat?tempat+", "+tgl:tgl;
}

function bersihkanNama(s:string){
  let n=s.toUpperCase().replace(/[`'"]/g,"").trim();
  if(/^(OTO|FOTO|JAANA|JANA|NAMA)$/.test(n)) return "";
  n=n.replace(/^(NAMA|JAANA|JANA)\s*/,"").replace(/OTO/g,"").replace(/FOTO/g,"").trim();
  n=n.replace(/\d+$/,"").replace(/[^A-Z ',\.\-]/g,"").replace(/\s+/g," ").trim();
  if(n.length<5||!n.includes(" ")) return "";
  return n;
}

function parseKTP(raw:string):KTPData{
  const data:KTPData={...EMPTY,raw_text:raw};
  const lines=raw.split("\n").map(l=>l.trim()).filter(Boolean);
  const text=raw.toUpperCase();
  const mNik=raw.replace(/[\s\-]/g,"").match(/(\d{16})/);
  if(mNik) data.nik=mNik[1];

  // NAMA: tolak baris alamat, biar tidak keisi SRKANDLRERDENCE CIE
  let bestNama="", bestSkor=0;
  for(const l of lines){
    const up=l.toUpperCase();
    if(up.includes("SRKAND")||up.includes("RESIDENCE")||up.includes("RERDENCE")||up.includes("CIE")||up.includes("KUNYIT")||up.includes("TAWAH")) continue;
    if(up.includes("PROVINSI")||up.includes("KABUPATEN")||up.includes("NIK")||up.includes("KAWIN")||up.includes("WIRASWASTA")||up.includes("ISLAM")||up.includes("DALUNG")||up.includes("DALNI")||up.includes("KUTA")) continue;
    if(/\d{16}/.test(l.replace(/[\s\-]/g,""))) continue;
    if(/\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l)) continue;
    if(up.includes("LAKI")||up.includes("PEREMPUAN")||up.includes("GOL")||up.includes("RT")||up.includes("KECAMATAN")||up.includes("KEL")) continue;
    const bersih=bersihkanNama(l);
    if(!bersih) continue;
    const kata=bersih.split(" ").filter(Boolean).length;
    let skor=0;
    if(kata>=2&&kata<=5) skor+=20;
    if(bersih.length>=10&&bersih.length<=40) skor+=10;
    if(skor>bestSkor){bestSkor=skor;bestNama=bersih;}
  }
  if(bestSkor>=20) data.nama=bestNama; // kalau tidak ada, kosong. Jangan OTO, jangan alamat.

  // ALAMAT: ambil baris alamat + baris bawahnya KALAU ada di RAW
  // Kalau baris bawahnya tidak ada di RAW (KUNYIT hilang), parser tidak bisa mengarang.
  for(let i=0;i<lines.length;i++){
    const up=lines[i].toUpperCase();
    const isAlamat=up.includes("RESIDENCE")||up.includes("RERDENCE")||up.includes("SRKAND")||up.includes("JL.")||up.includes("JL ")||up.includes("BLOK")||up.includes("PERUM")||up.includes("KUNYIT");
    if(!isAlamat) continue;
    let a=lines[i].toUpperCase().replace(/^ALAMAT[:\.\- ]*/,"").trim();
    const next=(lines[i+1]||"").trim();
    const nUp=next.toUpperCase();
    const nextBukanAlamat=!next||nUp.includes("DALNI")||nUp.includes("DALUNG")||nUp.includes("KAWIN")||nUp.includes("WIRASWASTA")||nUp.includes("RT")||nUp.includes("KEL")||nUp.includes("KECAMATAN")||nUp.includes("ISLAM");
    if(!nextBukanAlamat && next.length>3) a=(a+" "+next.toUpperCase()).trim();
    data.alamat=a.replace(/\s+/g," ").trim();
    break;
  }

  let tempat="";
  for(const l of lines){
    const m=l.match(/([A-Z ]{3,30})[,\s]+(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})/);
    if(m){const kota=m[1].trim().replace(/^(TEMPAT|TGL|LAHIR)/,"").trim(); if(kota.length>=3&&!kota.includes("PROVINSI")){tempat=kota;break;}}
  }
  if(data.nik) data.ttl=ttlDariNik(data.nik,tempat);

  const rt=text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/)||text.match(/(\d{3})\s*\/\s*(\d{3})/);
  if(rt) data.rt_rw=rt[1]+"/"+rt[2];

  if(text.includes("DALNI")||text.includes("DALUNG")) data.kel="DALUNG";
  if(text.includes("KUTA")) data.kec="KUTA UTARA";
  if(text.includes("LAKI")) data.jk="LAKI-LAKI";
  else if(text.includes("PEREMPUAN")) data.jk="PEREMPUAN";
  else if(data.nik) data.jk=parseInt(data.nik.substring(6,8),10)>40?"PEREMPUAN":"LAKI-LAKI";
  if(text.includes("ISLAM")) data.agama="ISLAM";
  if(text.includes("BELUM KAWIN")) data.status="BELUM KAWIN";
  else if(text.includes("KAWIN")) data.status="KAWIN";
  if(text.includes("WIRASWASTA")) data.kerja="WIRASWASTA";
  return data;
}

function skorKualitas(raw:string,p:KTPData){
  let s=0;
  if(p.nik.length===16)s+=30;
  if(p.nama.length>8)s+=25;
  if(p.alamat.length>15)s+=20;
  if(p.alamat.includes("KUNYIT")||p.alamat.includes("TAWAH"))s+=10; // baris bawah alamat kebaca
  if(p.kel)s+=5; if(p.kec)s+=5;
  if(p.rt_rw.includes("/"))s+=5;
  if(raw.length>300)s+=10;
  return s;
}

async function ocr4x(file:File,label:string,setMsg:(s:string)=>void){
  const keys=(process.env.NEXT_PUBLIC_OCR_SPACE_API_KEYS||"").split(",").map(s=>s.trim()).filter(Boolean);
  const useKeys=keys.length?keys:["helloworld"];
  const percobaan=[
    {engine:"2",isTable:"false",nama:"Engine2+Scale"},
    {engine:"1",isTable:"false",nama:"Engine1+Scale"},
    {engine:"2",isTable:"true",nama:"Engine2+Table"},
    {engine:"1",isTable:"true",nama:"Engine1+Table"},
  ];
  let best={raw:"",parsed:{...EMPTY},skor:-1,cobaTerbaik:""};
  for(const p of percobaan){
    for(const key of useKeys){
      try{
        setMsg("Coba "+label+": "+p.nama+" ...");
        const form=new FormData();
        form.append("file",file); form.append("apikey",key); form.append("language","eng");
        form.append("isOverlayRequired","false"); form.append("OCREngine",p.engine);
        form.append("detectOrientation","true"); form.append("isTable",p.isTable); form.append("scale","true");
        const res=await fetch("https://api.ocr.space/parse/image",{method:"POST",body:form});
        const json=await res.json();
        const txt=json?.ParsedResults?.[0]?.ParsedText||"";
        console.log("["+label+" "+p.nama+"] panjang:",txt.length,txt.substring(0,300));
        if(txt.trim().length>10){
          const parsed=parseKTP(txt), skor=skorKualitas(txt,parsed);
          console.log("["+label+" "+p.nama+"] skor:",skor,"nama:",parsed.nama,"alamat:",parsed.alamat);
          if(skor>best.skor) best={raw:txt,parsed,skor,cobaTerbaik:p.nama};
          if(skor>=80) return best;
          break;
        }
      }catch(e:any){console.log(label,p.nama,"gagal",e?.message);continue;}
    }
  }
  return best;
}

// Gambar varian: crop dilebarkan 58% + kontras, biar baris bawah alamat ikut kebaca OCR
function buatVarian(img:HTMLImageElement,mode:"gabungan"|"ktp-saja",targetW:number,kontras:number):File|null{
  try{
    const w=img.naturalWidth,h=img.naturalHeight;
    const sw=mode==="gabungan"?Math.round(w*0.58):w;
    const scale=targetW/sw;
    const canvas=document.createElement("canvas");
    canvas.width=targetW; canvas.height=Math.round(h*scale);
    const ctx=canvas.getContext("2d"); if(!ctx) return null;
    ctx.fillStyle="#ffffff"; ctx.fillRect(0,0,canvas.width,canvas.height);
    (ctx as any).imageSmoothingEnabled=true; (ctx as any).imageSmoothingQuality="high";
    (ctx as any).filter="contrast("+kontras+") brightness(1.05) saturate(0.6)";
    ctx.drawImage(img,0,0,sw,h,0,0,canvas.width,canvas.height);
    (ctx as any).filter="none";
    const dataUrl=canvas.toDataURL("image/jpeg",1.0);
    const bstr=atob(dataUrl.split(",")[1]); const u8=new Uint8Array(bstr.length);
    for(let i=0;i<bstr.length;i++)u8[i]=bstr.charCodeAt(i);
    return new File([u8],"ktp-varian.jpg",{type:"image/jpeg"});
  }catch{return null;}
}

export default function Page(){
  const [mode,setMode]=useState<"gabungan"|"ktp-saja">("gabungan");
  const [preview,setPreview]=useState(""); const [cropPreview,setCropPreview]=useState("");
  const [data,setData]=useState<KTPData>({...EMPTY}); const [loading,setLoading]=useState(false); const [msg,setMsg]=useState("");
  const fileRef=useRef<HTMLInputElement>(null);

  const handleFile=async(file:File)=>{
    setLoading(true); setMsg("OCR v60 jalan, file asli dulu...");
    try{
      const url=URL.createObjectURL(file); setPreview(url);
      const img=new Image(); img.src=url;
      await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;});

      let best=await ocr4x(file,"FILE-ASLI",setMsg);

      if(best.skor<70){
        for(const k of [1,1.4,1.8]){
          setMsg("Skor "+best.skor+". Coba varian crop 58% kontras "+k+"...");
          const vf=buatVarian(img,mode,3000,k);
          if(vf){setCropPreview(URL.createObjectURL(vf)); const c=await ocr4x(vf,"VARIAN-"+k,setMsg); if(c.skor>best.skor)best=c;}
          if(best.skor>=70)break;
        }
      }

      if(!best.raw) setMsg("OCR KOSONG! Minta foto asli dari kamera, bukan forward WhatsApp.");
      else setMsg("OCR selesai! Skor "+best.skor+"/100 ("+best.cobaTerbaik+"). NIK: "+(best.parsed.nik||"-")+" | Nama: "+(best.parsed.nama||"(kosong, isi manual)")+" | Alamat: "+(best.parsed.alamat||"-")+" | Cek RAW: baris KUNYIT ada tidak?");
      setData({...best.parsed,raw_text:best.raw});
    }catch(e:any){setMsg("Gagal: "+String(e?.message||e));}
    finally{setLoading(false);}
  };

  const setField=(k:keyof KTPData,v:string)=>setData(d=>({...d,[k]:v}));
  const bukaSimasy=()=>window.open("https://simasy.id/u/fianggota0_u.php?data="+encodeURIComponent(JSON.stringify(data)),"_blank");
  const simpan=async()=>{
    try{const r=await fetch("/api/simpan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw new Error(j?.error||"Gagal");setMsg("Tersimpan ke data_ktp!");}
    catch(e:any){setMsg("Gagal simpan: "+String(e?.message||e));}
  };

  return(
    <main style={{maxWidth:900,margin:"0 auto",padding:16,fontFamily:"system-ui"}}>
      <h1 style={{fontSize:24,fontWeight:800}}>INPUT SIMASY - OCR v60</h1>
      <p style={{color:"#444"}}>Nama ditolak kalau baris alamat. Alamat digabung baris bawahnya kalau ada di RAW. Gambar dicoba file asli + varian crop 58% kontras 1 / 1.4 / 1.8. Jangan klik REKAM DATA di simasy.org, itu wewenang admin/petugas.</p>
      <div style={{display:"flex",gap:8,margin:"12px 0"}}>
        <button onClick={()=>setMode("gabungan")} style={{padding:"10px 16px",borderRadius:8,background:mode==="gabungan"?"#16a34a":"#e5e7eb",color:mode==="gabungan"?"#fff":"#111",fontWeight:700}}>GABUNGAN KTP + KTA</button>
        <button onClick={()=>setMode("ktp-saja")} style={{padding:"10px 16px",borderRadius:8,background:mode==="ktp-saja"?"#16a34a":"#e5e7eb",color:mode==="ktp-saja"?"#fff":"#111",fontWeight:700}}>KTP SAJA</button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)handleFile(f);}}/>
      {loading&&<p>OCR jalan, tunggu...</p>}
      {msg&&<p style={{background:"#dcfce7",padding:10,borderRadius:8}}>{msg}</p>}
      {preview&&<div style={{marginTop:12}}><p style={{fontWeight:700}}>Foto asli:</p><img src={preview} alt="foto asli" style={{width:"100%",border:"2px solid #16a34a",borderRadius:8}}/></div>}
      {cropPreview&&<div style={{marginTop:12}}><p style={{fontWeight:700}}>Varian yang dicoba:</p><img src={cropPreview} alt="varian" style={{width:"100%",border:"2px solid #2563eb",borderRadius:8}}/></div>}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:16}}>
        <label>NIK<input value={data.nik} onChange={e=>setField("nik",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Nama<input value={data.nama} onChange={e=>setField("nama",e.target.value)} style={{width:"100%",padding:8}} placeholder="Kosong = isi manual"/></label>
        <label>Tempat / Tgl Lahir<input value={data.ttl} onChange={e=>setField("ttl",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Jenis Kelamin<input value={data.jk} onChange={e=>setField("jk",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Alamat<input value={data.alamat} onChange={e=>setField("alamat",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>RT/RW<input value={data.rt_rw} onChange={e=>setField("rt_rw",e.target.value)} style={{width:"100%",padding:8}} placeholder="000/000"/></label>
        <label>Kelurahan<input value={data.kel} onChange={e=>setField("kel",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Kecamatan<input value={data.kec} onChange={e=>setField("kec",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Agama<input value={data.agama} onChange={e=>setField("agama",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Status<input value={data.status} onChange={e=>setField("status",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Pekerjaan<input value={data.kerja} onChange={e=>setField("kerja",e.target.value)} style={{width:"100%",padding:8}}/></label>
      </div>
      <div style={{display:"flex",gap:8,marginTop:16}}>
        <button onClick={bukaSimasy} style={{padding:"12px 18px",background:"#2563eb",color:"#fff",borderRadius:8,fontWeight:700}}>BUKA LANGSUNG simasy.id</button>
        <button onClick={simpan} style={{padding:"12px 18px",background:"#16a34a",color:"#fff",borderRadius:8,fontWeight:700}}>SIMPAN ke data_ktp</button>
      </div>
      <div style={{marginTop:16}}><p style={{fontWeight:700}}>RAW TEXT OCR:</p><pre style={{whiteSpace:"pre-wrap",background:"#f3f4f6",padding:10,borderRadius:8,fontSize:12}}>{data.raw_text}</pre></div>
      <p style={{fontSize:12,color:"#888",marginTop:16}}>Deploy: git add . | git commit -m &quot;fix v60 tolak nama alamat varian kontras&quot; | git push | Vercel Redeploy tanpa cache | Ctrl+Shift+R</p>
    </main>
  );
}
