// Bhasha Bridge - CodeAlpha AI Internship, Task 1
// [code, naam, speech locale, tesseract code]
const LANGS=[["en","English","en-US","eng"],["hi","Hindi","hi-IN","hin"],["bn","Bengali","bn-IN","ben"],["ta","Tamil","ta-IN","tam"],["te","Telugu","te-IN","tel"],["mr","Marathi","mr-IN","mar"],["gu","Gujarati","gu-IN","guj"],["kn","Kannada","kn-IN","kan"],["ml","Malayalam","ml-IN","mal"],["pa","Punjabi","pa-IN","pan"],["ur","Urdu","ur-PK","urd"],["ne","Nepali","ne-NP","nep"],["es","Spanish","es-ES","spa"],["fr","French","fr-FR","fra"],["de","German","de-DE","deu"],["it","Italian","it-IT","ita"],["pt","Portuguese","pt-PT","por"],["ru","Russian","ru-RU","rus"],["ja","Japanese","ja-JP","jpn"],["ko","Korean","ko-KR","kor"],["zh-CN","Chinese","zh-CN","chi_sim"],["ar","Arabic","ar-SA","ara"],["tr","Turkish","tr-TR","tur"],["nl","Dutch","nl-NL","nld"],["pl","Polish","pl-PL","pol"],["sv","Swedish","sv-SE","swe"],["th","Thai","th-TH","tha"],["vi","Vietnamese","vi-VN","vie"],["id","Indonesian","id-ID","ind"],["el","Greek","el-GR","ell"],["he","Hebrew","he-IL","heb"],["uk","Ukrainian","uk-UA","ukr"],["fa","Persian","fa-IR","fas"],["sw","Swahili","sw-KE","swa"]];

const $=s=>document.querySelector(s);
const ic=n=>`<svg class="i"><use href="#${n}"/></svg>`;
const by=c=>LANGS.find(l=>l[0]===c)||LANGS[0];
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const src=$("#src"),tgt=$("#tgt"),inp=$("#inp"),out=$("#out");

src.innerHTML='<option value="auto">Detect language</option>'+LANGS.map(l=>`<option value="${l[0]}">${l[1]}</option>`).join("");
tgt.innerHTML=LANGS.map(l=>`<option value="${l[0]}">${l[1]}</option>`).join("");
src.value="auto";tgt.value="hi";
document.querySelectorAll("[data-ic]").forEach(b=>b.insertAdjacentHTML("afterbegin",ic(b.dataset.ic)));
$(".big").innerHTML=ic("img");

let tt;
function toast(m,err){const t=$("#toast");t.textContent=m;t.className="toast show"+(err?" err":"");clearTimeout(tt);tt=setTimeout(()=>t.className="toast",2400)}

// ---- tabs ----
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{
  document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("on",x===b));
  $("#tText").hidden=b.dataset.tab!=="text";
  $("#tPhoto").hidden=b.dataset.tab!=="photo";
});

// ---- API (MyMemory). Google Translate use karna ho toh sirf yeh function badlo ----
async function callApi(q,from,to,signal){
  const url=`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${encodeURIComponent(from+"|"+to)}`;
  const r=await fetch(url,{signal});
  if(!r.ok)throw new Error("Server error "+r.status);
  const d=await r.json();
  if(+d.responseStatus!==200)throw new Error(d.responseDetails||"Translation failed");
  return d;
}

// ---- text translation ----
let last={q:"",out:"",from:"en"},ctrl,deb;
async function translate(){
  const q=inp.value.trim();
  $("#tRes").hidden=true;
  if(!q){out.textContent="";last.out="";$("#trust").hidden=true;$("#detected").textContent="";return}
  if(src.value===tgt.value){out.textContent=q;return}
  ctrl&&ctrl.abort();ctrl=new AbortController();
  out.classList.add("busy");
  try{
    const d=await callApi(q,src.value==="auto"?"Autodetect":src.value,tgt.value,ctrl.signal);
    const t=d.responseData.translatedText;
    let code=src.value;
    if(code==="auto"){
      const m=(d.matches||[]).find(x=>x.source);
      const p=m&&m.source.split("-")[0];
      const f=LANGS.find(l=>l[0].split("-")[0]===p);
      code=f?f[0]:"en";
      $("#detected").textContent="Detected: "+by(code)[1];
    }else $("#detected").textContent="";
    last={q,out:t,from:code};
    out.textContent=t;out.classList.remove("pop");void out.offsetWidth;out.classList.add("pop");
    $("#trust").hidden=false;
    saveHist(q,t,by(code)[1],by(tgt.value)[1]);
  }catch(e){
    if(e.name!=="AbortError"){out.textContent="";toast(e.message||"Translation failed",true)}
  }finally{out.classList.remove("busy")}
}
inp.oninput=()=>{$("#count").textContent=inp.value.length+" / 500";clearTimeout(deb);deb=setTimeout(translate,700)};
inp.onkeydown=e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){clearTimeout(deb);translate()}};
src.onchange=tgt.onchange=()=>{if(inp.value.trim())translate()};
$("#swap").onclick=()=>{
  const s=src.value==="auto"?last.from:src.value;
  src.value=tgt.value;tgt.value=s;
  if(last.out){inp.value=last.out;$("#count").textContent=inp.value.length+" / 500"}
  translate();
};
$("#clear").onclick=()=>{inp.value="";$("#count").textContent="0 / 500";translate();inp.focus()};

// ---- copy, listen, mic ----
$("#copy").onclick=async()=>{
  if(!last.out)return toast("Nothing to copy yet",true);
  try{await navigator.clipboard.writeText(last.out);toast("Copied")}catch{toast("Copy not allowed here",true)}
};
function speak(text,lang){
  if(!("speechSynthesis" in window))return toast("Speech not supported in this browser",true);
  if(!text)return toast("Nothing to read yet",true);
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=.95;speechSynthesis.speak(u);
}
$("#listen").onclick=()=>speak(last.out,by(tgt.value)[2]);
$("#listenSrc").onclick=()=>speak(inp.value.trim(),by(src.value==="auto"?last.from:src.value)[2]);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null; // mic: dobara dabane par band ho jata hai
const say=(m,err)=>{$("#detected").textContent=m;if(err)toast(m,true)}; // status input box ke upar dikhta hai
$("#mic").onclick=async()=>{
  if(!SR)return say("Voice input works in Chrome or Edge only",true);
  if(rec){rec.stop();return}
  const b=$("#mic");
  // pehle mic permission maango, taaki Chrome ka Allow popup aaye aur asli error pata chale
  try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop())}
  catch(err){console.log("mic error:",err);return say(err.name==="NotFoundError"?"No microphone found. Plug one in or check Windows sound settings.":"Mic is blocked. Click the lock icon in the address bar, allow Microphone, then reload.",true)}
  rec=new SR();rec.lang=by(src.value==="auto"?"en":src.value)[2];rec.interimResults=true;
  rec.onstart=()=>{b.classList.add("live");say("Starting mic…")};
  rec.onaudiostart=()=>say("Mic is on. Speak now…");
  rec.onspeechstart=()=>say("Hearing you…");
  rec.onresult=e=>{
    let t="";for(const r of e.results)t+=r[0].transcript;
    inp.value=t.slice(0,500);$("#count").textContent=inp.value.length+" / 500";
    clearTimeout(deb);deb=setTimeout(translate,500);
  };
  rec.onerror=e=>{
    console.log("speech error:",e.error);
    const msg={"not-allowed":"Mic is blocked. Allow Microphone in the address bar.","service-not-allowed":"Mic is blocked. Allow Microphone in the address bar.","no-speech":"Didn't hear anything. Check your mic and try again.","audio-capture":"No microphone found.","network":"Voice input needs an internet connection."};
    say(msg[e.error]||"Mic error: "+e.error,true);
  };
  rec.onend=()=>{b.classList.remove("live");rec=null;if(/^(Mic is on|Hearing|Starting)/.test($("#detected").textContent))$("#detected").textContent=""};
  try{rec.start()}catch(err){rec=null;say("Couldn't start the mic: "+err.message,true)}
};

// ---- Trust check: translate back and compare ----
function bigrams(s){
  s=s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const m=new Map();
  for(let i=0;i<s.length-1;i++){const g=s.slice(i,i+2);m.set(g,(m.get(g)||0)+1)}
  return m;
}
function dice(a,b){ // 0-100, Dice coefficient on letter pairs
  const A=bigrams(a),B=bigrams(b);let hit=0,ta=0,tb=0;
  A.forEach(v=>ta+=v);B.forEach(v=>tb+=v);
  A.forEach((v,k)=>{if(B.has(k))hit+=Math.min(v,B.get(k))});
  return ta+tb?Math.round(2*hit/(ta+tb)*100):0;
}
$("#checkBtn").onclick=async()=>{
  if(!last.out)return;
  const btn=$("#checkBtn"),lbl=btn.querySelector("span");
  btn.disabled=true;lbl.textContent="Checking…";
  try{
    const d=await callApi(last.out,tgt.value,last.from);
    const back=d.responseData.translatedText;
    const score=dice(last.q,back);
    const words=s=>s.toLowerCase().match(/\p{L}+/gu)||[];
    const inBack=new Set(words(back));
    const changed=[...new Set(words(last.q).filter(w=>!inBack.has(w)))].slice(0,6);
    const [label,col]=score>=80?["Reliable","--ok"]:score>=55?["Mostly fine","--warn"]:["Risky, try simpler words","--bad"];
    $("#tScore").textContent=score+"% match";
    $("#tLabel").textContent=label;$("#tLabel").style.color=`var(${col})`;
    $("#tBar").style.setProperty("--c",`var(${col})`);
    $("#tBar").style.width="0";
    $("#tBack").innerHTML="<span class='note'>Back in "+esc(by(last.from)[1])+":</span> "+esc(back);
    $("#tWords").textContent=changed.length&&score<100?"Words that didn't survive: "+changed.join(", "):"";
    $("#tRes").hidden=false;
    requestAnimationFrame(()=>$("#tBar").style.width=score+"%");
  }catch(e){toast(e.message||"Check failed",true)}
  finally{btn.disabled=false;lbl.textContent="Check accuracy"}
};

// ---- Photo mode: OCR + translated text on top of the photo ----
const pic=$("#pic"),stage=$("#stage"),status=$("#status");
let allText="";
function scaleOverlay(){if(pic.naturalWidth)stage.style.setProperty("--u",stage.clientWidth/pic.naturalWidth)}
addEventListener("resize",scaleOverlay);
$("#file").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  stage.querySelectorAll(".ov").forEach(n=>n.remove());
  $("#lines").innerHTML="";$("#copyAll").hidden=true;
  pic.src=URL.createObjectURL(f);await pic.decode();
  stage.hidden=false;scaleOverlay();
  try{
    status.textContent="Loading text reader…";
    const lang=by(src.value==="auto"?"en":src.value)[3];
    const {data}=await Tesseract.recognize(f,lang,{logger:m=>{
      if(m.status==="recognizing text")status.textContent="Reading text… "+Math.round(m.progress*100)+"%";
    }});
    const lines=data.lines.filter(l=>l.confidence>55&&l.text.trim().length>1).slice(0,12);
    if(!lines.length){status.textContent="No readable text found. Check the language above or use a clearer photo.";return}
    status.textContent="Translating "+lines.length+" lines…";
    const from=src.value==="auto"?"en":src.value;
    const res=await Promise.all(lines.map(l=>callApi(l.text.trim().slice(0,300),from,tgt.value)
      .then(d=>d.responseData.translatedText).catch(()=>l.text.trim())));
    lines.forEach((l,i)=>{
      const b=l.bbox,h=b.y1-b.y0,o=document.createElement("div");
      o.className="ov";o.textContent=res[i];
      o.style.cssText=`left:calc(var(--u)*${b.x0}px);top:calc(var(--u)*${b.y0}px);min-width:calc(var(--u)*${b.x1-b.x0}px);min-height:calc(var(--u)*${h}px);font-size:calc(var(--u)*${h*.72}px)`;
      stage.append(o);
    });
    $("#lines").innerHTML=lines.map((l,i)=>`<div class="ln"><small>${esc(l.text.trim())}</small>${esc(res[i])}</div>`).join("");
    allText=res.join("\n");$("#copyAll").hidden=false;status.textContent="";
  }catch(err){status.textContent="Couldn't finish. Check your internet connection and try again."}
};
$("#copyAll").onclick=async()=>{try{await navigator.clipboard.writeText(allText);toast("Copied")}catch{toast("Copy not allowed here",true)}};

// ---- history (starred items stay on top) ----
let H=[];try{H=JSON.parse(localStorage.getItem("bb_hist")||"[]")}catch{}
const persist=()=>{try{localStorage.setItem("bb_hist",JSON.stringify(H))}catch{}};
function saveHist(a,b,f,t){
  const o=H.find(x=>x.a===a&&x.t===t);H=H.filter(x=>x!==o);
  H.unshift({a,b,f,t,s:o?o.s:0});
  H=[...H.filter(x=>x.s),...H.filter(x=>!x.s).slice(0,7)];
  persist();drawHist();
}
function drawHist(){
  $("#hist").innerHTML=H.length?H.map((h,i)=>`<div class="item" data-i="${i}"><div><small>${esc(h.f)}</small><b>${esc(h.a)}</b></div><div><small>${esc(h.t)}</small><b>${esc(h.b)}</b></div><button class="ib star${h.s?" on":""}" data-s="${i}" aria-label="Star">${ic("star")}</button></div>`).join(""):'<div class="empty">Nothing here yet.</div>';
}
$("#hist").onclick=e=>{
  const st=e.target.closest(".star");
  if(st){const h=H[st.dataset.s];h.s=h.s?0:1;H=[...H.filter(x=>x.s),...H.filter(x=>!x.s)];persist();drawHist();return}
  const it=e.target.closest(".item");if(!it)return;
  const h=H[it.dataset.i];inp.value=h.a;$("#count").textContent=h.a.length+" / 500";
  out.textContent=h.b;last.out=h.b;scrollTo({top:0,behavior:"smooth"});
};
$("#clearHist").onclick=()=>{H=[];persist();drawHist()};
drawHist();
