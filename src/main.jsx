import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const TYPES = ["Ders planı / etkinlik planı","Yazılı sınav ve soru taslağı","Zümre toplantısı gündem ve karar taslağı","BEP amaç ve destek planı","Veli bilgilendirme yazısı","Resmî yazı / dilekçe taslağı","Ölçme-değerlendirme ve rubrik","Diğer eğitim belgesi"];
const STARTERS = [
 {title:"Ders planı",type:TYPES[0],text:"7. sınıf Matematik dersi için kesirlerle işlemler konusunda 40 dakikalık, öğrenci etkinlikleri ve ölçme adımları içeren bir ders planı hazırla."},
 {title:"Yazılı sınav",type:TYPES[1],text:"6. sınıf Matematik dersi için doğal sayılar ve çarpanlar konularından açık uçlu 8 soruluk sınav taslağı ve ayrı cevap anahtarı hazırla."},
 {title:"Zümre kararı",type:TYPES[2],text:"Matematik zümresi dönem başı toplantısında görüşülebilecek gündem başlıkları ve öneri niteliğinde karar taslakları hazırla."},
 {title:"Veli yazısı",type:TYPES[4],text:"Öğrencilerin kitap okuma alışkanlığı kazanması için velilere gönderilecek nazik ve anlaşılır bir bilgilendirme yazısı hazırla."}
];
function App(){
 const [type,setType]=useState(TYPES[0]),[grade,setGrade]=useState(""),[branch,setBranch]=useState("Matematik"),[topic,setTopic]=useState(""),[instruction,setInstruction]=useState(""),[answer,setAnswer]=useState(""),[sources,setSources]=useState([]),[examYear,setExamYear]=useState("2026-2027"),[term,setTerm]=useState("1. dönem"),[examNo,setExamNo]=useState("1. yazılı"),[scenario,setScenario]=useState(""),[instructionSource,setInstructionSource]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem("yazili-asistani-arsiv")||"[]")}catch{return[]}});
 const isExam=type==="Yazılı sınav ve soru taslağı";
 const prompt=useMemo(()=>["Belge türü: "+type,"Sınıf / kademe: "+(grade.trim()||"Belirtilmedi"),"Ders / alan: "+(branch.trim()||"Belirtilmedi"),"Konu: "+(topic.trim()||"Belirtilmedi"),...(type==="Yazılı sınav ve soru taslağı"?["Eğitim öğretim yılı: "+examYear,"Dönem: "+term,"Sınav: "+examNo,"Resmî tabloda zümrenin seçtiği senaryo numarası: "+(scenario.trim()||"Belirtilmedi; senaryo numarası uydurma veya kendin seçme."),"Resmî kaynak / zümre tablosu: "+(instructionSource.trim()||"Belirtilmedi; resmî MEB/ÖDSGM/il MEM kaynağını doğrula, doğrulanamazsa sınav taslağı üretme.")]:[]), "Öğretmenin talebi: "+instruction.trim()].join("\n"),[type,grade,branch,topic,instruction,examYear,term,examNo,scenario,instructionSource]);
 async function generate(e){
  e.preventDefault();setError("");setNotice("");
  if(!instruction.trim()){setError("Lütfen hazırlamak istediğiniz belgeyi veya talimatı yazın.");return;}
  if(isExam&&!instructionSource.trim()){setError("Yazılı sınav için resmî MEB/ÖDSGM/İl MEM konu-soru dağılım tablosunun bağlantısını veya tam kaynak bilgisini girin. Kaynak olmadan senaryo numarası doğrulanamaz.");return;}
  setBusy(true);setAnswer("");setSources([]);
  try{const r=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Taslak oluşturulamadı.");if(typeof d.text!=="string"||!d.text.trim())throw new Error("Yapay zekâ boş yanıt verdi.");setAnswer(d.text);setSources(Array.isArray(d.sources)?d.sources:[]);}
  catch(e){setError(e.message||"Sunucuya bağlanılamadı.");}finally{setBusy(false);}
 }
 function saveDraft(){if(!answer.trim())return;const item={id:Date.now(),title:answer.split("\n").find(x=>x.trim())?.slice(0,90)||type,date:new Date().toLocaleString("tr-TR"),type,text:answer};const next=[item,...saved].slice(0,30);setSaved(next);try{localStorage.setItem("yazili-asistani-arsiv",JSON.stringify(next));setNotice("Taslak bu tarayıcıda arşivlendi.");}catch{setNotice("Tarayıcı alanı dolu; taslak arşivlenemedi.");}}
 async function copy(){try{await navigator.clipboard.writeText(answer);setNotice("Metin panoya kopyalandı.");}catch{setNotice("Kopyalama izni verilmedi.");}}
 function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function downloadWord(){const html='<!doctype html><html><head><meta charset="utf-8"></head><body><h2>'+escapeHtml(type)+'</h2><pre style="white-space:pre-wrap;font:12pt Times New Roman">'+escapeHtml(answer)+'</pre></body></html>';const blob=new Blob([html],{type:"application/msword"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="Yazili-Asistani-Taslak.doc";a.click();URL.revokeObjectURL(url);}
 function printDoc(){const w=window.open("","_blank");if(!w){setNotice("Açılır pencere engellendi.");return;}w.document.write('<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Belge taslağı</title><style>body{font:12pt/1.65 Times New Roman,serif;margin:2.5cm}pre{white-space:pre-wrap;font:inherit}</style></head><body><pre>'+escapeHtml(answer)+'</pre></body></html>');w.document.close();w.print();}
 function removeSaved(id){const next=saved.filter(x=>x.id!==id);setSaved(next);localStorage.setItem("yazili-asistani-arsiv",JSON.stringify(next));}
 return <div className="app-shell">
  <header className="topbar"><a className="brand" href="#"><span className="brand-mark">Y</span><span>Yazılı Asistanı<small>Öğretmen çalışma alanı</small></span></a><span className="top-note">MEB uyumlu sınav ve belge taslakları</span></header>
  <main className="layout">
   <section className="intro"><div className="eyebrow">EĞİTİM İÇİN YAPAY ZEKÂ</div><h1>Fikirlerinizi düzenli<br/><em>belgelere dönüştürün.</em></h1><p>Ders planı, sınav, zümre kararı, BEP ve veli yazısı için düzenlenebilir ilk taslaklar hazırlayın.</p><div className="intro-points"><span>01 · Talebinizi tanımlayın</span><span>02 · Taslağı gözden geçirin</span><span>03 · Word veya PDF olarak alın</span></div></section>
   <section className="workspace">
    <form className="panel form-panel" onSubmit={generate}>
     <div className="panel-heading"><div><div className="eyebrow">YENİ ÇALIŞMA</div><h2>Belge hazırlama</h2></div><span className="secure">Güvenli sunucu bağlantısı</span></div>
     <label className="field"><span>Belge türü</span><select value={type} onChange={e=>setType(e.target.value)}>{TYPES.map(x=><option key={x}>{x}</option>)}</select></label>
     <div className="field-grid"><label className="field"><span>Sınıf / kademe</span><input value={grade} onChange={e=>setGrade(e.target.value)} placeholder="Örn. 7. sınıf"/></label><label className="field"><span>Ders / alan</span><input value={branch} onChange={e=>setBranch(e.target.value)} placeholder="Örn. Matematik"/></label></div>
     <label className="field"><span>Konu</span><input value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Belgenin konusu"/></label>
     {isExam&&<div className="exam-settings"><div className="exam-heading">MEB yazılı sınav ölçütleri</div><div className="field-grid"><label className="field"><span>Eğitim öğretim yılı</span><select value={examYear} onChange={e=>setExamYear(e.target.value)}><option>2026-2027</option><option>2025-2026</option></select></label><label className="field"><span>Dönem</span><select value={term} onChange={e=>setTerm(e.target.value)}><option>1. dönem</option><option>2. dönem</option></select></label></div><div className="field-grid"><label className="field"><span>Yazılı</span><select value={examNo} onChange={e=>setExamNo(e.target.value)}><option>1. yazılı</option><option>2. yazılı</option></select></label><label className="field"><span>Zümrenin seçtiği senaryo numarası</span><input value={scenario} onChange={e=>setScenario(e.target.value)} placeholder="Örn. 2 (resmî tablodan)"/></label></div><label className="field"><span>Resmî MEB konu-soru dağılım tablosu / kaynak bağlantısı *</span><input required={isExam} value={instructionSource} onChange={e=>setInstructionSource(e.target.value)} placeholder="MEB / ÖDSGM / İl MEM PDF veya XLSX bağlantısı"/></label><p className="exam-hint">Senaryo sayısı sınıf, ders, dönem ve yayımlanan resmî tabloya göre değişebilir. Bu uygulama artık 1–10 arasında hazır senaryo varsaymaz. Kaynak ve zümre seçimi doğrulanmadan sınav oluşturulmaz.</p></div>}
     <label className="field"><span>Talimatınız</span><textarea rows="5" maxLength={4000} value={instruction} onChange={e=>setInstruction(e.target.value)} placeholder="Nasıl bir belge hazırlamamı istersiniz? Hedef, süre, kapsam ve özel koşulları yazabilirsiniz."/><small className="counter">{instruction.length}/4000</small></label>
     <div className="starter-area"><span className="starter-label">Hızlı başlangıç</span><div className="starter-list">{STARTERS.map(s=><button type="button" key={s.title} onClick={()=>{setType(s.type);setInstruction(s.text);setError("");}}>{s.title}<span>↗</span></button>)}</div></div>
     {error&&<div className="alert" role="alert">{error}</div>}
     <button className="primary" disabled={busy}>{busy?<><span className="spinner"/>Taslak hazırlanıyor…</>:"Taslak oluştur"}<span>→</span></button>
     <p className="privacy">Öğrenci adı, T.C. kimlik numarası, sağlık bilgisi veya başka kişisel veri girmeyin.</p>
    </form>
    <section className="panel result-panel"><div className="panel-heading"><div><div className="eyebrow">ÇALIŞMA ALANI</div><h2>Oluşturulan taslak</h2></div>{answer&&<span className="result-state">Hazır</span>}</div>
     {answer?<><div className="result-toolbar"><button onClick={copy}>Kopyala</button><button onClick={downloadWord}>Word indir</button><button onClick={printDoc}>PDF / Yazdır</button><button onClick={saveDraft}>Arşivle</button></div><article className="document" aria-live="polite">{answer}</article></>:<div className="empty"><div className="empty-icon">✳</div><h3>Henüz bir taslak yok</h3><p>Belge türünü seçin, talimatınızı yazın ve “Taslak oluştur” düğmesine basın.</p></div>}
     {notice&&<p className="notice" role="status">{notice}</p>}{sources.length>0&&<div className="source-list"><strong>Kontrol edilen kaynaklar</strong>{sources.map((s,i)=><a key={i} href={s.uri} target="_blank" rel="noreferrer">{s.title||s.uri}</a>)}</div>}<div className="disclaimer"><strong>Hatırlatma</strong><p>Üretilen içerik çalışma taslağıdır; resmî belge veya mevzuat görüşü değildir. Güncel bilgileri resmî kaynaklardan kontrol edin.</p></div>
    </section>
   </section>
   <section className="archive panel"><div className="panel-heading"><div><div className="eyebrow">BU CİHAZDA</div><h2>Son taslaklar</h2></div><span className="archive-count">{saved.length}/30</span></div>
    {saved.length?saved.map(item=><div className="archive-row" key={item.id}><button className="archive-open" onClick={()=>{setAnswer(item.text);setType(item.type);window.scrollTo({top:document.querySelector(".result-panel").offsetTop-20,behavior:"smooth"});}}><strong>{item.title}</strong><small>{item.type} · {item.date}</small></button><button className="remove" onClick={()=>removeSaved(item.id)}>Sil</button></div>):<p className="archive-empty">Arşivlediğiniz taslaklar yalnızca bu tarayıcıda saklanır.</p>}
   </section>
  </main><footer>Yazılı Asistanı <span>·</span> Öğretmenin kontrolü ve son düzenlemesi esastır.</footer>
 </div>;
}
createRoot(document.getElementById("root")).render(<App/>);
