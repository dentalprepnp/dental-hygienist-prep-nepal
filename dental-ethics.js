/* Dental Ethics and Practice Management content is loaded only through the membership-gated database RPC. */
(() => {
 const secureHost=document.getElementById("dentalEthicsView");
 if(!secureHost || secureHost.dataset.secureContentLoader==="1") return;
 secureHost.dataset.secureContentLoader="1";
 async function fetchSecureContent(){
  const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
  const {data:{session}}=await client.auth.getSession();
  if(!session){secureHost.innerHTML='<div class="notice">कृपया Login गर्नुहोस्। यो सामग्री पढ्न सक्रिय Free Trial वा Premium सदस्यता आवश्यक छ।</div>';return null;}
  const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"Dental Ethics and Practice Management",p_content_type:null});
  if(error)throw error;
  if(!data||!data.length){secureHost.innerHTML='<div class="notice">Free Trial समाप्त भएको छ वा Premium सदस्यता सक्रिय छैन। सामग्री पढ्न Membership / Premium लिनुहोस्।</div>';return null;}
  const noteRows=data.filter(r=>r.content_type==="note");
  const notes=noteRows.filter(r=>(r.content_data||{}).category!=="Guide").map(r=>{const d=r.content_data||{};return [d.title||"",d.english||"",d.nepali||""];});
  const guideRow=noteRows.find(r=>(r.content_data||{}).category==="Guide");
  const guideData=guideRow?guideRow.content_data:{title:"Dental Ethics and Practice Management",notes:[],points:[],tricks:[]};
  guideData.notes=notes.map(n=>({title:n[0],en:n[1],ne:n[2]}));
  const toQ=r=>{const d=r.content_data||{};return [d.question||"",d.translation||"",d.options||[],Number(d.correctIndex)||0,d.explanation||"",d.nepaliExplanation||""];};
  const practiceQuestions=data.filter(r=>r.content_type==="mcq").map(toQ);
  const mockBankQuestions=data.filter(r=>r.content_type==="mock").map(toQ);
  if(!practiceQuestions.length||!mockBankQuestions.length){secureHost.innerHTML='<div class="notice">यो विषयको सामग्री अपूर्ण छ। कृपया पछि पुनः प्रयास गर्नुहोस्।</div>';return null;}
  const questions=[...practiceQuestions,...mockBankQuestions];
  return {notes,guideData,practiceQuestions,mockBankQuestions,questions};
 }
 function startSecureContent(){
  fetchSecureContent().then(data=>{if(data)initializeContent(data);}).catch(err=>{
   console.error("Secure Dental Ethics and Practice Management content load failed",err);
   secureHost.innerHTML='<div class="notice">सामग्री सुरक्षित रूपमा लोड हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।</div>';
  });
 }
 function initializeContent({notes,guideData,practiceQuestions,mockBankQuestions,questions}){
const root=document.getElementById("dentalEthicsView"); if(!root)return;
 const countBadge=root.querySelector(".section-head .pill");if(countBadge)countBadge.textContent=practiceQuestions.length+" MCQs";
let pi=0, answers={}, mock=[], ma={}, mi=0, timer=null, remaining=mock.length*60;
root.innerHTML=`
<button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button><div class="section-head"><div><p class="eyebrow">MODULE 08 • BILINGUAL LEARNING</p><h2>Dental Ethics and Practice Management</h2></div><span class="pill">40 MCQs</span></div>
<p class="muted">Professional ethics, informed consent, confidentiality, patient communication, records, scope of practice र clinic management सम्बन्धी अध्ययन सामग्री।</p>
<div class="feature-grid module-actions"><button class="feature-card" data-de="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>११ वटा विषय</small></button><button class="feature-card" data-de="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>१३ अभ्यास प्रश्न</small></button><button class="feature-card" data-de="mock"><span class="feature-icon">⏱️</span><b>Mock Test</b><small>१२ प्रश्न • १२ मिनेट</small></button></div>
<div class="toolbar"><label for="deLanguage">Question language</label><select id="deLanguage"><option value="both">English + नेपाली</option><option value="en">English only</option><option value="ne">नेपाली मात्र</option></select></div>
<div id="deNotes" class="op-panel hidden"><h2>Dental Ethics & Practice Management • Complete Study Guide</h2><div id="deNotesGuide"></div></div>
<div id="dePractice" class="op-panel hidden"><div class="section-head"><h2>MCQ Practice</h2><span class="pill" id="deCount"></span></div><div id="deQuestion"></div></div>
<div id="deMock" class="op-panel hidden"><h2>Dental Ethics Mock Test</h2><p class="muted">१२ प्रश्न • १२ मिनेट • प्रत्येक प्रश्नको १ अंक</p><div id="deMockIntro" class="notice"><p>परीक्षा सुरु गरेपछि समय गणना हुन्छ। अन्त्यमा नतिजा र उत्तर समीक्षा देखाइनेछ।</p><button class="primary" id="deStart">Start Mock Test</button></div><div id="deMockArea"></div></div>
<p class="disclaimer">यो स्वतन्त्र शैक्षिक अभ्यास सामग्री हो; आधिकारिक NHPC प्रश्नपत्र वा कानुनी सल्लाह होइन। वास्तविक अभ्यासमा लागू कानून, NHPC का हालका निर्देशन, संस्थाको नीति र आफ्नो professional scope पालना गर्नुहोस्।</p>`;

 const guideHost=root.querySelector("#deNotesGuide");
 if(guideHost){
  if(window.DHPNStudyGuide)guideHost.innerHTML=window.DHPNStudyGuide.render(guideData);
  else guideHost.innerHTML=notes.map(n=>'<article class="note"><h3>'+n[0]+'</h3><p>'+n[1]+'</p><p class="np">'+n[2]+'</p></article>').join("");
 }
 const $=s=>root.querySelector(s);
function panel(n){root.querySelectorAll(".op-panel").forEach(x=>x.classList.add("hidden"));const target=$("#de"+n[0].toUpperCase()+n.slice(1));target.classList.remove("hidden");target.style.scrollMarginTop="90px";target.scrollIntoView({behavior:"smooth",block:"start"});}
root.querySelectorAll("[data-de]").forEach(b=>b.addEventListener("click",()=>{panel(b.dataset.de);if(b.dataset.de==="practice")renderPractice()}));
function bilingual(q){const m=$("#deLanguage").value;return `${m==="ne"?"":`<h3>${q[0]}</h3>`}${m==="en"?"":`<p class="translation">${q[1]}</p>`}`}
function renderPractice(){const q=practiceQuestions[pi],a=answers[pi];$("#deCount").textContent=`${pi+1} / ${practiceQuestions.length}`;$("#deQuestion").innerHTML=`<article class="question"><div class="qtop"><span>DENTAL ETHICS • MCQ ${pi+1}</span><span>${a===undefined?"Not answered":"Answered"}</span></div>${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${a!==undefined&&i===q[3]?"correct":a===i?"wrong":""}" data-dea="${i}" ${a!==undefined?"disabled":""}>${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>${a!==undefined?`<div class="feedback ${a===q[3]?"good":"bad"}"><b>${a===q[3]?"Correct!":"Correct answer: "+q[2][q[3]]}</b><br>${q[4]}<br><br>${q[5]}</div>`:""}<div class="nextrow"><button class="smallbtn" id="dePrev" ${pi===0?"disabled":""}>Previous</button><button class="smallbtn" id="deNext">${pi===practiceQuestions.length-1?"Restart":"Next question"}</button></div></article>`;root.querySelectorAll("[data-dea]").forEach(b=>b.addEventListener("click",()=>{if(answers[pi]!==undefined)return;answers[pi]=Number(b.dataset.dea);window.DHPNProgress.recordMCQ("Dental Ethics and Practice Management",practiceQuestions[pi],answers[pi]);renderPractice()}));$("#dePrev").addEventListener("click",()=>{pi=Math.max(0,pi-1);renderPractice()});$("#deNext").addEventListener("click",()=>{if(pi===practiceQuestions.length-1){pi=0;answers={}}else pi++;renderPractice()})}
$("#deLanguage").addEventListener("change",()=>{if(!$("#dePractice").classList.contains("hidden"))renderPractice();if(!$("#deMock").classList.contains("hidden")&&mock.length)renderMock()});
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
$("#deStart").addEventListener("click",()=>{clearInterval(timer);mock=shuffle(mockBankQuestions).slice(0,Math.min(100,mockBankQuestions.length));ma={};mi=0;remaining=mock.length*60;$("#deMockIntro").classList.add("hidden");renderMock();timer=setInterval(()=>{remaining--;const t=$("#deTimer");if(t)t.textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}`;if(remaining<=0)finish()},1000)});
function renderMock(){if(mi>=mock.length){finish();return}const q=mock[mi];$("#deMockArea").innerHTML=`<div class="qtop"><span>QUESTION ${mi+1} OF ${mock.length}</span><span class="timer" id="deTimer">${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}</span></div><article class="question">${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${ma[mi]!==undefined&&i===q[3]?"correct":ma[mi]===i&&i!==q[3]?"wrong":""}" data-dem="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="deMockNext">Next</button></div></article>`;root.querySelectorAll("[data-dem]").forEach(b=>b.addEventListener("click",()=>{ma[mi]=Number(b.dataset.dem);root.querySelectorAll("[data-dem]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.dem)===q[3]);x.classList.toggle("wrong",Number(x.dataset.dem)===ma[mi]&&ma[mi]!==q[3])})}));$("#deMockNext").addEventListener("click",()=>{mi++;renderMock()})}
function finish(){clearInterval(timer);const score=mock.reduce((s,q,i)=>s+(ma[i]===q[3]?1:0),0);
    window.DHPNProgress.recordMock("Dental Ethics and Practice Management",score,mock.length);$("#deMockArea").innerHTML=`<div class="result"><p>MOCK TEST COMPLETED</p><strong>${score}/${mock.length}</strong><b>${Math.round(score/mock.length*100)}%</b><p>${score>=Math.ceil(mock.length*.8)?"Excellent effort!":score>=Math.ceil(mock.length*.5)?"Good attempt. Review the notes.":"Keep practising and revise the notes."}</p><button class="primary" id="deReview">Review answers</button> <button class="secondary" id="deAgain">Try again</button></div><div id="deReviewList"></div>`;$("#deReview").addEventListener("click",()=>{$("#deReviewList").innerHTML=mock.map((q,i)=>`<article class="note"><h3>${i+1}. ${q[0]}</h3><p>Your answer: ${ma[i]===undefined?"Not answered":q[2][ma[i]]}</p><p><b>Correct: ${q[2][q[3]]}</b></p><p>${q[4]} ${q[5]}</p></article>`).join("")});$("#deAgain").addEventListener("click",()=>{$("#deMockIntro").classList.remove("hidden");$("#deMockArea").innerHTML=""})}

  if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank(questions);
 }
 window.addEventListener("dhpn-auth-changed",startSecureContent);
 startSecureContent();
})();