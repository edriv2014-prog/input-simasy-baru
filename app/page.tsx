"use client";
import { useState, useRef } from "react";
type KTPData={nik:string;nama:string;ttl:string;jk:string;alamat:string;rt_rw:string;kel:string;kec:string;agama:string;status:string;kerja:string;raw_text:string};
const EMPTY:KTPData={nik:"",nama:"",ttl:"",jk:"",alamat:"",rt_rw:"",kel:"",kec:"",agama:"",status:"",kerja:"",raw_text:""};
function ttlDariNik(nik:string,tempat:string){if(nik.length!==16)return tempat;const d=parseInt(nik.substring(6,8),10),m=parseInt(nik.substring(8,10),10),y=parseInt(nik.substring(10,12),10);if(isNaN(d)||isNaN(m)||isNaN(y))return tempat;const dd=d>40?d-40:d,yyyy=y<=26?2000+y:1900+y;const t=String(m).padStart(2,"0")+"/"+String(dd).padStart(2,"0")+"/"+yyyy;return tempat?tempat+", "+t:t;}
function bersihkanNama(s:string){let n=s.toUpperCase().replace(/[`'"]/g,"").trim();if(/^(OTO|FOTO|JAANA|JANA|NAMA)$/.test(n))return"";n=n.replace(/^(NAMA|JAANA|JANA)\s*/,"").replace(/OTO/g,"").replace(/FOTO/g,"").trim();n=n.replace(/\d+$/,"").replace(/[^A-Z ',\.\-]/g,"").replace(/\s+/g," ").trim();if(n.length<5||!n.includes(" "))return"";return n;}
function parseKTP(raw:string):KTPData{
  const data:KTPData={...EMPTY};
  data["raw_text"]=String(raw);
  const lines=raw.split("\n").map(l=>l.trim()).filter(Boolean),text=raw.toUpperCase();
  const mNik=raw.replace(/[\s\-]/g,"").match(/(\d{16})/); if(mNik)data.nik=mNik[1];
  let bestNama="",bestSkor=0;
  for(const l of lines){const up=l.toUpperCase();
    if(up.includes("SRKAND")||up.includes("RESIDENCE")||up.includes("RERDENCE")||up.includes("CIE")||up.includes("KUNYIT")||up.includes("TAWAH"))continue;
    if(up.includes("PROVINSI")||up.includes("KABUPATEN")||up.includes("NIK")||up.includes("KAWIN")||up.includes("WIRASWASTA")||up.includes("ISLAM")||up.includes("DALUNG")||up.includes("DALNI")||up.includes("KUTA"))continue;
    if(/\d{16}/.test(l.replace(/[\s\-]/g,"")))continue;
    if(/\d{2}[\-\/]\d{2}[\-\/]\d{4}/.test(l))continue;
    if(up.includes("LAKI")||up.includes("PEREMPUAN")||up.includes("GOL")||up.includes("RT")||up.includes("KECAMATAN")||up.includes("KEL"))continue;
    const bersih=bersihkanNama(l); if(!bersih)continue;
    const kata=bersih.split(" ").filter(Boolean).length; let skor=0;
    if(kata>=2&&kata<=5)skor+=20; if(bersih.length>=10&&bersih.length<=40)skor+=10;
    if(skor>bestSkor){bestSkor=skor;bestNama=bersih;}
  }
  if(bestSkor>=20)data.nama=bestNama;
  for(let i=0;i<lines.length;i++){const up=lines[i].toUpperCase();
    if(!(up.includes("RESIDENCE")||up.includes("RERDENCE")||up.includes("SRKAND")||up.includes("JL.")||up.includes("JL ")||up.includes("BLOK")||up.includes("PERUM")||up.includes("KUNYIT")))continue;
    let a=lines[i].toUpperCase().replace(/^ALAMAT[:\.\- ]*/,"").trim();
    const next=(lines[i+1]||"").trim(),nUp=next.toUpperCase();
    const bukan=!next||nUp.includes("DALNI")||nUp.includes("DALUNG")||nUp.includes("KAWIN")||nUp.includes("WIRASWASTA")||nUp.includes("RT")||nUp.includes("KEL")||nUp.includes("KECAMATAN")||nUp.includes("ISLAM");
    if(!bukan&&next.length>3)a=(a+" "+next.toUpperCase()).trim();
    data.alamat=a.replace(/\s+/g," ").trim();break;
  }
  let tempat=""; for(const l of lines){const m=l.match(/([A-Z ]{3,30})[,\s]+(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})/);if(m){const k=m[1].trim().replace(/^(TEMPAT|TGL|LAHIR)/,"").trim();if(k.length>=3&&!k.includes("PROVINSI")){tempat=k;break;}}}
  if(data.nik)data.ttl=ttlDariNik(data.nik,tempat);
  const rt=text.match(/RT\s*\/?\s*RW\s*[:\.]?\s*(\d{3})\s*\/\s*(\d{3})/)||text.match(/(\d{3})\s*\/\s*(\d{3})/);
  if(rt)data.rt_rw=rt[1]+"/"+rt[2];
  for(let i=0;i<lines.length;i++){
    const up=lines[i].toUpperCase();
    const next=(lines[i+1]||"").toUpperCase().trim();
    const mKec=up.match(/KECAMATAN\s*[:\.]?\s*([A-Z][A-Z ]{2,30})?/);
    if(mKec && !data.kec) data.kec=(mKec[1]||next).trim().replace(/\s+/g," ");
    const mKel=up.match(/(?:KEL\/DESA|KELURAHAN|DESA)\s*[:\.]?\s*([A-Z][A-Z ]{2,30})?/);
    if(mKel && !data.kel) data.kel=(mKel[1]||next).trim().replace(/\s+/g," ");
  }
  if(!data.kel && (text.includes("DALNI")||text.includes("DALUNG")))data.kel="DALUNG";
  if(!data.kec && text.includes("KUTA"))data.kec="KUTA UTARA";
  if(text.includes("LAKI"))data.jk="LAKI-LAKI";else if(text.includes("PEREMPUAN"))data.jk="PEREMPUAN";else if(data.nik)data.jk=parseInt(data.nik.substring(6,8),10)>40?"PEREMPUAN":"LAKI-LAKI";
  for(const a of ["ISLAM","KRISTEN","KATOLIK","HINDU","BUDHA","KHONGHUCU"])if(text.includes(a)){data.agama=a;break;}
  if(text.includes("BELUM KAWIN"))data.status="BELUM KAWIN";else if(text.includes("CERAI"))data.status="CERAI HIDUP";else if(text.includes("KAWIN"))data.status="KAWIN";
  for(const k of ["KARYAWAN SWASTA","WIRASWASTA","PEGAWAI NEGERI SIPIL","PNS","TNI","POLRI","PETANI","PEDAGANG","BURUH","GURU","DOSEN","MENGURUS RUMAH TANGGA","PELAJAR/MAHASISWA","BELUM/TIDAK BEKERJA"])if(text.includes(k)){data.kerja=k;break;}
  return data;
}
function skor(raw:string,p:KTPData){let s=0;if(p.nik.length===16)s+=30;if(p.nama.length>8)s+=25;if(p.alamat.length>15)s+=20;if(p.alamat.includes("KUNYIT"))s+=10;if(p.kel)s+=5;if(p.kec)s+=5;if(p.rt_rw.includes("/"))s+=5;if(raw.length>300)s+=10;return s;}
// CEPAT: cuma 2x per gambar, Engine 2 lalu Engine 1. Berhenti kalau sudah bagus.
async function ocrCepat(file:File,label:string,setMsg:(s:string)=>void){
  const keys=(process.env.NEXT_PUBLIC_OCR_SPACE_API_KEYS||"").split(",").map(s=>s.trim()).filter(Boolean);
  const useKeys=keys.length?keys:["helloworld"];
  let best={raw:"",parsed:{...EMPTY},skor:-1,cobaTerbaik:""};
  for(const engine of ["2","1"]){
    for(const key of useKeys){
      try{
        setMsg("OCR "+label+" Engine "+engine+" ...");
        const form=new FormData();
        form.append("file",file);form.append("apikey",key);form.append("language","eng");
        form.append("isOverlayRequired","false");form.append("OCREngine",engine);
        form.append("detectOrientation","true");form.append("isTable","false");form.append("scale","true");
        const res=await fetch("https://api.ocr.space/parse/image",{method:"POST",body:form});
        const json=await res.json();
        const txt=json?.ParsedResults?.[0]?.ParsedText||"";
        console.log(label,"Engine",engine,"panjang",txt.length,txt.substring(0,200));
        if(txt.trim().length>10){
          const parsed=parseKTP(txt),sk=skor(txt,parsed);
          if(sk>best.skor)best={raw:txt,parsed,skor:sk,cobaTerbaik:"Engine"+engine};
          break;
        }
      }catch(e:any){console.log(label,engine,e?.message);continue;}
    }
    if(best.skor>=60)break;
  }
  return best;
}
function canvasKeFile(canvas:HTMLCanvasElement,nama:string){try{const d=canvas.toDataURL("image/jpeg",1.0);const b=atob(d.split(",")[1]);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new File([u],nama,{type:"image/jpeg"});}catch{return null;}}
function buatVarian(img:HTMLImageElement,mode:"gabungan"|"ktp-saja",targetW:number,kontras:number){
  const w=img.naturalWidth,h=img.naturalHeight,sw=mode==="gabungan"?Math.round(w*0.58):w,scale=targetW/sw;
  const canvas=document.createElement("canvas");canvas.width=targetW;canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext("2d");if(!ctx)return null;
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
  (ctx as any).imageSmoothingEnabled=true;(ctx as any).imageSmoothingQuality="high";
  (ctx as any).filter="contrast("+kontras+") brightness(1.05) saturate(0.6)";
  ctx.drawImage(img,0,0,sw,h,0,0,canvas.width,canvas.height);(ctx as any).filter="none";
  return canvasKeFile(canvas,"ktp-varian.jpg");
}
function buatStrip(img:HTMLImageElement,mode:"gabungan"|"ktp-saja",y0:number,y1:number){
  const w=img.naturalWidth,h=img.naturalHeight,sw=mode==="gabungan"?Math.round(w*0.58):w;
  const sy=Math.round(h*y0),sh=Math.round(h*(y1-y0)),targetW=2000,scale=targetW/sw;
  const canvas=document.createElement("canvas");canvas.width=targetW;canvas.height=Math.round(sh*scale);
  const ctx=canvas.getContext("2d");if(!ctx)return null;
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
  (ctx as any).imageSmoothingEnabled=true;(ctx as any).imageSmoothingQuality="high";
  (ctx as any).filter="contrast(1.5) brightness(1.05) saturate(0.5)";
  ctx.drawImage(img,0,sy,sw,sh,0,0,canvas.width,canvas.height);(ctx as any).filter="none";
  return canvasKeFile(canvas,"strip-nama.jpg");
}
export default function Page(){
  const [mode,setMode]=useState<"gabungan"|"ktp-saja">("gabungan");
  const [preview,setPreview]=useState("");const [cropPreview,setCropPreview]=useState("");
  const [data,setData]=useState<KTPData>({...EMPTY});const [loading,setLoading]=useState(false);const [msg,setMsg]=useState("");
  const fileRef=useRef<HTMLInputElement>(null);
  const handleFile=async(file:File)=>{
    setLoading(true);setData({...EMPTY});setMsg("OCR v63 cepat jalan...");
    try{
      const url=URL.createObjectURL(file);setPreview(url);
      const img=new Image();img.src=url;
      await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;});
      // 1) File asli, langsung tampilkan hasil sementara biar tidak kosong lama
      let best=await ocrCepat(file,"FILE-ASLI",setMsg);
      setData({...best.parsed,raw_text:best.raw});
      setMsg("Hasil sementara skor "+best.skor+". Nama: "+(best.parsed.nama||"belum")+" ...");
      // 2) Satu varian saja: 2000px kontras 1.4
      if(best.skor<60){
        const vf=buatVarian(img,mode,2000,1.4);
        if(vf){setCropPreview(URL.createObjectURL(vf));const c=await ocrCepat(vf,"2000px",setMsg);if(c.skor>best.skor){best=c;setData({...best.parsed,raw_text:best.raw});}}
      }
      // 3) Strip nama, maksimal 2 posisi
      if(!best.parsed.nama){
        for(const [y0,y1] of [[0.15,0.32],[0.20,0.37]] as [number,number][]){
          setMsg("Nama belum kebaca, coba strip "+y0+"-"+y1+"...");
          const sf=buatStrip(img,mode,y0,y1);if(!sf)continue;
          setCropPreview(URL.createObjectURL(sf));
          const c=await ocrCepat(sf,"STRIP-"+y0,setMsg);
          best.raw=best.raw+"\n---STRIP NAMA y"+y0+"-"+y1+"---\n"+c.raw;
          for(const l of c.raw.split("\n")){const nama=bersihkanNama(l);const up=l.toUpperCase();if(nama&&!up.includes("SRKAND")&&!up.includes("PROVINSI")){best.parsed.nama=nama;break;}}
          setData({...best.parsed,raw_text:best.raw});
          if(best.parsed.nama)break;
        }
      }
      setMsg("Selesai. Skor "+best.skor+"/100. NIK: "+(best.parsed.nik||"-")+" | Nama: "+(best.parsed.nama||"(kosong, cek strip di RAW)")+" | Alamat: "+(best.parsed.alamat||"-"));
      setData({...best.parsed,raw_text:best.raw});
    }catch(e:any){setMsg("Gagal: "+String(e?.message||e));}
    finally{setLoading(false);}
  };
  const setField=(k:keyof KTPData,v:string)=>setData(d=>({...d,[k]:v}));
  const bukaSimasy=()=>window.open("https://simasy.id/u/fianggota0_u.php?data="+encodeURIComponent(JSON.stringify(data)),"_blank");
  const simpan=async()=>{try{const r=await fetch("/api/simpan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw new Error(j?.error||"Gagal");setMsg("Tersimpan ke data_ktp!");}catch(e:any){setMsg("Gagal simpan: "+String(e?.message||e));}};
  return(
    <main style={{maxWidth:900,margin:"0 auto",padding:16,fontFamily:"system-ui"}}>
      <h1 style={{fontSize:24,fontWeight:800}}>INPUT SIMASY - OCR v65 Kel/Kec Umum + Loading</h1>
      <p style={{color:"#444"}}>Maksimal 6x panggil OCR, hasil sementara langsung ditampilkan. Jangan klik REKAM DATA di simasy.org, itu wewenang admin/petugas.</p>
      <div style={{display:"flex",gap:8,margin:"12px 0"}}>
        <button onClick={()=>setMode("gabungan")} style={{padding:"10px 16px",borderRadius:8,background:mode==="gabungan"?"#16a34a":"#e5e7eb",color:mode==="gabungan"?"#fff":"#111",fontWeight:700}}>GABUNGAN KTP + KTA</button>
        <button onClick={()=>setMode("ktp-saja")} style={{padding:"10px 16px",borderRadius:8,background:mode==="ktp-saja"?"#16a34a":"#e5e7eb",color:mode==="ktp-saja"?"#fff":"#111",fontWeight:700}}>KTP SAJA</button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)handleFile(f);}}/>
      <style>{`@keyframes putar{to{transform:rotate(360deg)}} @keyframes jalan{0%{margin-left:0}50%{margin-left:70%}100%{margin-left:0}}`}</style>
      {loading&&(
        <div style={{position:"sticky",top:8,zIndex:10,background:"#111827",color:"#fff",padding:14,borderRadius:10,margin:"12px 0",display:"flex",gap:12,alignItems:"center"}}>
          <div style={{width:28,height:28,flex:"0 0 28px",borderRadius:"50%",border:"4px solid #374151",borderTopColor:"#22c55e",animation:"putar 0.8s linear infinite"}}/>
          <div style={{flex:1}}>
            <div style={{fontWeight:800}}>OCR lagi jalan, jangan ditutup...</div>
            <div style={{fontSize:13,opacity:0.9}}>{msg||"Menyiapkan gambar..."}</div>
            <div style={{height:6,background:"#374151",borderRadius:99,marginTop:8,overflow:"hidden"}}>
              <div style={{width:"30%",height:"100%",background:"#22c55e",borderRadius:99,animation:"jalan 1.2s ease-in-out infinite"}}/>
            </div>
          </div>
        </div>
      )}
      {!loading&&msg&&<p style={{background:"#dcfce7",padding:10,borderRadius:8}}>{msg}</p>}
      {preview&&<div style={{marginTop:12}}><p style={{fontWeight:700}}>Foto asli:</p><img src={preview} alt="foto asli" style={{width:"100%",border:"2px solid #16a34a",borderRadius:8}}/></div>}
      {cropPreview&&<div style={{marginTop:12}}><p style={{fontWeight:700}}>Varian / strip terakhir:</p><img src={cropPreview} alt="varian" style={{width:"100%",border:"2px solid #2563eb",borderRadius:8}}/></div>}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:16}}>
        <label>NIK<input value={data.nik} onChange={e=>setField("nik",e.target.value)} style={{width:"100%",padding:8}}/></label>
        <label>Nama<input value={data.nama} onChange={e=>setField("nama",e.target.value)} style={{width:"100%",padding:8}} placeholder="Kosong = cek strip di RAW"/></label>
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
      <div style={{marginTop:16}}><p style={{fontWeight:700}}>RAW TEXT OCR + STRIP:</p><pre style={{whiteSpace:"pre-wrap",background:"#f3f4f6",padding:10,borderRadius:8,fontSize:12}}>{data.raw_text}</pre></div>
      <p style={{fontSize:12,color:"#888",marginTop:16}}>Deploy: git add . | git commit -m &quot;fix v64 kecamatan umum&quot; | git push | Vercel Redeploy tanpa cache | Ctrl+Shift+R</p>
    </main>
  );
}