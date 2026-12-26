import React, { useEffect, useMemo, useState } from "react";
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
 const [type,setType]=useState(TYPES[0]),[grade,setGrade]=useState(""),[branch,setBranch]=useState("Matematik"),[topic,setTopic]=useState(""),[instruction,setInstruction]=useState(""),[answer,setAnswer]=useState(""),[sources,setSources]=useState([]),[examYear,setExamYear]=useState("2026-2027"),[term,setTerm]=useState("1. dönem"),[examNo,setExamNo]=useState("1. yazılı"),[scenario,setScenario]=useState("Uygun senaryoyu öner"),[scenarioNumber,setScenarioNumber]=useState(""),[instructionSource,setInstructionSource]=useState(""),[officialSourceExcerpt,setOfficialSourceExcerpt]=useState(""),[scenarioOptions,setScenarioOptions]=useState([]),[scenarioStatus,setScenarioStatus]=useState(""),[scenarioLoading,setScenarioLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem("yazili-asistani-arsiv")||"[]")}catch{return[]}});
 const isExam=type==="Yazılı sınav ve soru taslağı";
 useEffect(()=>{if(!isExam||!grade.trim())return;let active=true;setAnswer("");setSources([]);setError("");setInstructionSource("");setOfficialSourceExcerpt("");setScenarioOptions([]);setScenarioLoading(true);setScenarioStatus("Resmî MEB senaryo tabloları aranıyor…");fetch(`/api/scenarios?year=${encodeURIComponent(examYear)}&term=${encodeURIComponent(term)}&grade=${encodeURIComponent(grade)}&branch=${encodeURIComponent(branch)}&exam=${encodeURIComponent(examNo)}`).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Resmî tablo bulunamadı.");if(!active)return;setScenarioOptions(Array.isArray(d.scenarios)?d.scenarios:[]);setScenarioStatus(d.message||"Resmî kaynak kontrol edildi.");if(d.sourceUrl)setInstructionSource(d.sourceUrl);if(d.sourceExcerpt)setOfficialSourceExcerpt(d.sourceExcerpt);}).catch(e=>{if(active){setScenarioOptions([]);setScenarioStatus(e.message||"Resmî kaynak şu an bulunamadı.");}}).finally(()=>{if(active)setScenarioLoading(false);});return()=>{active=false;};},[isExam,grade,branch,examYear,term,examNo]);
 useEffect(()=>{setAnswer("");setSources([]);setError("");},[scenario,scenarioNumber]);
 const prompt=useMemo(()=>["Belge türü: "+type,"Sınıf / kademe: "+(grade.trim()||"Belirtilmedi"),"Ders / alan: "+(branch.trim()||"Belirtilmedi"),"Konu: "+(topic.trim()||"Belirtilmedi"),...(type==="Yazılı sınav ve soru taslağı"?["Eğitim öğretim yılı: "+examYear,"Dönem: "+term,"Sınav: "+examNo,"Senaryo tercihi: "+(scenario==="Zümrenin seçtiği senaryo"?"Zümrenin seçtiği resmî senaryo numarası: "+scenarioNumber:"Resmî tabloda bulunan senaryolar arasından uygun olanı seç."),"Resmî kaynak / zümre tablosu: "+(instructionSource.trim()||"Resmî kaynak otomatik bulunamadı; senaryo uydurma.")]:[]), "Öğretmenin talebi: "+instruction.trim()].join("\n"),[type,grade,branch,topic,instruction,examYear,term,examNo,scenario,scenarioNumber,instructionSource]);
 async function generate(e){
  e.preventDefault();setError("");setNotice("");
  if(!instruction.trim()){setError("Lütfen hazırlamak istediğiniz belgeyi veya talimatı yazın.");return;}
  if(isExam&&scenarioLoading){setError("Resmî MEB tablosu yükleniyor. Lütfen yükleme tamamlandıktan sonra yeniden deneyin.");return;}if(isExam&&(!instructionSource.trim()||!officialSourceExcerpt.trim())){setError("Resmî MEB tablosu henüz alınamadı. Sınıf, ders, dönem ve yazılı seçimini kontrol edip tekrar deneyin.");return;}if(isExam&&scenario!=="Uygun senaryoyu öner"&&!scenarioNumber){setError("Lütfen resmî tabloda bulunan senaryo numaralarından birini seçin.");return;}
  setBusy(true);setAnswer("");setSources([]);
  try{const r=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,officialSourceUrl:isExam?instructionSource:"",officialSourceExcerpt:isExam?officialSourceExcerpt:""})});const d=await r.json().catch(()=>({}));if(!r.ok){const details=[d.providerStatus,d.providerMessage,d.retryAfter?("Tekrar deneme süresi: "+d.retryAfter):""].filter(Boolean).join(" · ");throw new Error((d.error||"Taslak oluşturulamadı.")+(details?"\n"+details:""));}if(typeof d.text!=="string"||!d.text.trim())throw new Error("Yapay zekâ boş yanıt verdi.");setAnswer(d.text);setSources(Array.isArray(d.sources)?d.sources:[]);}
  catch(e){setError(e.message||"Sunucuya bağlanılamadı.");}finally{setBusy(false);}
 }
 function saveDraft(){if(!answer.trim())return;const item={id:Date.now(),title:answer.split("\n").find(x=>x.trim())?.slice(0,90)||type,date:new Date().toLocaleString("tr-TR"),type,text:answer};const next=[item,...saved].slice(0,30);setSaved(next);try{localStorage.setItem("yazili-asistani-arsiv",JSON.stringify(next));setNotice("Taslak bu tarayıcıda arşivlendi.");}catch{setNotice("Tarayıcı alanı dolu; taslak arşivlenemedi.");}}
 async function copy(){try{await navigator.clipboard.writeText(answer);setNotice("Metin panoya kopyalandı.");}catch{setNotice("Kopyalama izni verilmedi.");}}
 function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function latexToHtml(raw){
  let x=String(raw).replace(/\\text\{([^{}]*)\}/g,"$1").replace(/\\mathrm\{([^{}]*)\}/g,"$1").replace(/\\mathbf\{([^{}]*)\}/g,"$1");
  for(let n=0;n<3;n++) x=x.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,"<span class=\"fraction\"><span>$1</span><span>$2</span></span>").replace(/\\sqrt\{([^{}]*)\}/g,"√<span class=\"radicand\">$1</span>");
  x=x.replace(/\\times|\\cdot/g,"×").replace(/\\div/g,"÷").replace(/\\leq|\\le/g,"≤").replace(/\\geq|\\ge/g,"≥").replace(/\\neq/g,"≠").replace(/\\pm/g,"±").replace(/\\approx/g,"≈").replace(/\\pi/g,"π").replace(/\\degree/g,"°").replace(/\\%/g,"%").replace(/\\,/g," ").replace(/\\;/g," ").replace(/\\!/g,"").replace(/\\left|\\right/g,"").replace(/\\[{}]/g,m=>m.slice(1));
  x=x.replace(/\^\{([^{}]*)\}/g,"<sup>$1</sup>").replace(/_\{([^{}]*)\}/g,"<sub>$1</sub>").replace(/\^([A-Za-z0-9])/g,"<sup>$1</sup>").replace(/_([A-Za-z0-9])/g,"<sub>$1</sub>");
  return x.replace(/\\\\/g," ");
 }
 function normalizeMathText(raw){
 return String(raw).replace(/\\text\{([^{}]*)\}/g,"$1").replace(/\\mathrm\{([^{}]*)\}/g,"$1").replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,"($1)/($2)").replace(/\\sqrt\{([^{}]*)\}/g,"√($1)").replace(/\\times|\\cdot/g,"×").replace(/\\div/g,"÷").replace(/\\leq|\\le/g,"≤").replace(/\\geq|\\ge/g,"≥").replace(/\\neq/g,"≠").replace(/\\pm/g,"±").replace(/\\approx/g,"≈").replace(/\\pi/g,"π").replace(/\\degree/g,"°").replace(/\\left|\\right/g,"").replace(/\\,/g," ").replace(/\\;/g," ").replace(/\\!/g,"").replace(/\\([{}])/g,"$1").replace(/\\([A-Za-z]+)/g,"$1");
}
function inlineMarkdown(raw){
  const math=[];let x=String(raw).replace(/\$([^$\n]+)\$|\\\((.+?)\\\)/g,(_,a,b)=>{const k=math.length;math.push('<span class="math">'+latexToHtml(escapeHtml(a||b))+'</span>');return "%%MATH"+k+"%%";});
  x=normalizeMathText(x);x=escapeHtml(x).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/__(.+?)__/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>").replace(/\[([^\]]+)\]\((https?:\/\/[^ )]+)\)/g,'<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  return x.replace(/%%MATH(\d+)%%/g,(_,i)=>math[Number(i)]||"");
 }
 function sanitizeSvg(source){
  let x=String(source).replace(/<\?xml[^>]*>/gi,"").replace(/<!DOCTYPE[^>]*>/gi,"").replace(/<!--[\s\S]*?-->/g,"");
  const tags=new Set(["svg","g","line","rect","circle","ellipse","polygon","polyline","path","text","title"]);
  const attrs=new Set(["xmlns","viewBox","width","height","x","y","x1","y1","x2","y2","cx","cy","r","rx","ry","points","d","fill","stroke","stroke-width","font-size","text-anchor","transform","role","aria-label"]);
  x=x.replace(/<\/?([a-zA-Z][\w:-]*)\b([^>]*)>/g,(whole,tag,rawAttrs)=>{
    const name=tag.toLowerCase();if(!tags.has(name))return "";
    if(whole.startsWith("</"))return "</"+name+">";
    let clean="";rawAttrs.replace(/([:\w-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g,(_,key,q,dq,sq,bare)=>{
      const value=dq??sq??bare??"";if(attrs.has(key)&&!/javascript:|data:|url\s*\(/i.test(value))clean+=" "+key+'="'+value.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"';return _;
    });
    return "<"+name+clean+">";
  });
  return x.includes("<svg")?'<div class="diagram">'+x+"</div>":"";
}
function renderMarkdown(raw){
  const lines=String(raw).replace(/\r/g,"").split("\n");let html="",para=[],list=[],table=[],code=[],inCode=false,codeType="";
  const flushPara=()=>{if(para.length){html+="<p>"+para.map(inlineMarkdown).join("<br>")+"</p>";para=[];}};
  const flushList=()=>{if(list.length){html+="<ul>"+list.map(x=>"<li>"+inlineMarkdown(x)+"</li>").join("")+"</ul>";list=[];}};
  const flushTable=()=>{if(table.length){const rows=table.filter(x=>! /^\s*\|?\s*:?-{3,}/.test(x));if(rows.length){html+="<table><tbody>"+rows.map((r,i)=>{const cells=r.trim().replace(/^\|/,"").replace(/\|$/,"").split("|");return "<tr>"+cells.map(c=>i===0?"<th>"+inlineMarkdown(c.trim())+"</th>":"<td>"+inlineMarkdown(c.trim())+"</td>").join("")+"</tr>";}).join("")+"</tbody></table>";}table=[];}};
  const flushCode=()=>{if(codeType.toLowerCase()==="svg")html+=sanitizeSvg(code.join("\n"));else html+="<pre><code>"+escapeHtml(code.join("\n"))+"</code></pre>";code=[];codeType="";};
  for(const line of lines){const t=line.trim();if(t.startsWith("\x60\x60\x60")){flushPara();flushList();flushTable();if(inCode){flushCode();inCode=false;}else{inCode=true;codeType=t.slice(3).trim();}continue;}if(inCode){code.push(line);continue;}if(!t){flushPara();flushList();flushTable();continue;}if(/^\[\[CEVAP_ALANI:(kisa|orta|uzun)\]\]$/i.test(t)){flushPara();flushList();flushTable();const size=t.match(/:(kisa|orta|uzun)/i)?.[1]?.toLowerCase()||"orta";html+='<div class="answer-space '+(size==="kisa"?"short":size==="uzun"?"long":"") +'"></div>';continue;}if(/^\[\[PUANLAMA:(.+)\]\]$/i.test(t)){flushPara();flushList();flushTable();html+='<div class="question-rubric"><strong>Bu sorunun puanlaması:</strong> '+inlineMarkdown(t.slice(11,-2))+'</div>';continue;}if(/^\|.*\|$/.test(t)){flushPara();flushList();table.push(t);continue;}flushTable();const h=t.match(/^(#{1,4})\s+(.+)$/);if(h){flushPara();flushList();const level=Math.min(h[1].length+1,5);html+="<h"+level+">"+inlineMarkdown(h[2])+"</h"+level+">";continue;}if(/^[-*]\s+/.test(t)){flushPara();list.push(t.replace(/^[-*]\s+/,""));continue;}if(/^\d+[.)]\s+/.test(t)){flushPara();list.push(t.replace(/^\d+[.)]\s+/,""));continue;}if(/^---+$/.test(t)){flushPara();flushList();html+="<hr>";continue;}flushList();para.push(t);}
  flushPara();flushList();flushTable();if(inCode)flushCode();return html;
}
function documentHtml(){return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>body{font:11pt/1.6 Arial,sans-serif;color:#222;margin:2cm}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:10pt}th,td{border:1px solid #777;padding:6px;text-align:left}th{background:#edf2ee}.math{font-family:"Cambria Math",serif;white-space:nowrap}.fraction{display:inline-flex;vertical-align:middle;flex-direction:column;text-align:center;line-height:1.05;margin:0 2px}.fraction span:first-child{border-bottom:1px solid;padding:0 3px}.fraction span:last-child{padding:1px 3px}sup,sub{font-size:.75em}</style></head><body>'+renderMarkdown(answer)+'</body></html>';}
 function downloadWord(){const blob=new Blob([documentHtml()],{type:"application/msword"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="Yazili-Asistani-Taslak.doc";a.click();URL.revokeObjectURL(url);}
 function printDoc(){const w=window.open("","_blank");if(!w){setNotice("Açılır pencere engellendi.");return;}w.document.write(documentHtml());w.document.close();w.focus();w.print();}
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
     {isExam&&<div className="exam-settings"><div className="exam-heading">MEB yazılı sınav ölçütleri</div><div className="field-grid"><label className="field"><span>Eğitim öğretim yılı</span><select value={examYear} onChange={e=>setExamYear(e.target.value)}><option>2026-2027</option><option>2025-2026</option></select></label><label className="field"><span>Dönem</span><select value={term} onChange={e=>setTerm(e.target.value)}><option>1. dönem</option><option>2. dönem</option></select></label></div><div className="field-grid"><label className="field"><span>Yazılı</span><select value={examNo} onChange={e=>setExamNo(e.target.value)}><option>1. yazılı</option><option>2. yazılı</option></select></label><label className="field"><span>Senaryo seçimi</span><select value={scenario} onChange={e=>setScenario(e.target.value)}><option>Uygun senaryoyu öner</option><option>Zümrenin seçtiği senaryo</option></select></label></div>{scenario==="Zümrenin seçtiği senaryo"&&<label className="field"><span>Senaryo numarası</span><input value={scenarioNumber} onChange={e=>setScenarioNumber(e.target.value)} placeholder="Resmî tabloda yazan numara"/></label>}<div className="field"><span>Resmî MEB senaryo tablosu</span><div className="exam-hint">{scenarioLoading?"Resmî MEB/ÖDSGM kaynakları otomatik taranıyor…":scenarioStatus||"Sınıf ve ders seçildiğinde resmî tablo otomatik aranır."}</div>{scenarioOptions.length>0&&<div className="scenario-options">{scenarioOptions.map((s,i)=><label key={s.id||i}><input type="radio" name="scenario-choice" checked={scenarioNumber===String(s.number)} onChange={()=>setScenarioNumber(String(s.number))}/><span>{s.label||`Senaryo ${s.number}`}</span></label>)}</div>}{instructionSource&&<small><a href={instructionSource} target="_blank" rel="noreferrer">Bulunan resmî MEB tablosunu görüntüle</a></small>}</div></div>}
     <label className="field"><span>Talimatınız</span><textarea rows="5" maxLength={4000} value={instruction} onChange={e=>setInstruction(e.target.value)} placeholder="Nasıl bir belge hazırlamamı istersiniz? Hedef, süre, kapsam ve özel koşulları yazabilirsiniz."/><small className="counter">{instruction.length}/4000</small></label>
     <div className="starter-area"><span className="starter-label">Hızlı başlangıç</span><div className="starter-list">{STARTERS.map(s=><button type="button" key={s.title} onClick={()=>{setType(s.type);setInstruction(s.text);setError("");}}>{s.title}<span>↗</span></button>)}</div></div>
     {error&&<div className="alert" role="alert">{error}</div>}
     <button className="primary" disabled={busy}>{busy?<><span className="spinner"/>Taslak hazırlanıyor…</>:"Taslak oluştur"}<span>→</span></button>
     <p className="privacy">Öğrenci adı, T.C. kimlik numarası, sağlık bilgisi veya başka kişisel veri girmeyin.</p>
    </form>
    <section className="panel result-panel"><div className="panel-heading"><div><div className="eyebrow">ÇALIŞMA ALANI</div><h2>Oluşturulan taslak</h2></div>{answer&&<span className="result-state">Hazır</span>}</div>
     {answer?<><div className="result-toolbar"><button onClick={copy}>Kopyala</button><button onClick={downloadWord}>Word indir</button><button onClick={printDoc}>PDF / Yazdır</button><button onClick={saveDraft}>Arşivle</button></div><article className="document" aria-live="polite" dangerouslySetInnerHTML={{__html:renderMarkdown(answer)}}/></>:<div className="empty"><div className="empty-icon">✳</div><h3>Henüz bir taslak yok</h3><p>Belge türünü seçin, talimatınızı yazın ve “Taslak oluştur” düğmesine basın.</p></div>}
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
