/* Dental Public Health and Community Dentistry content is loaded only through the membership-gated database RPC. */
(() => {
 const secureHost=document.getElementById("dentalPublicHealthView");
 if(!secureHost || secureHost.dataset.secureContentLoader==="1") return;
 secureHost.dataset.secureContentLoader="1";
 async function fetchSecureContent(){
  const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
  const {data:{session}}=await client.auth.getSession();
  if(!session){secureHost.innerHTML='<div class="notice">कृपया Login गर्नुहोस्। यो सामग्री पढ्न सक्रिय Free Trial वा Premium सदस्यता आवश्यक छ।</div>';return null;}
  const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"Dental Public Health and Community Dentistry",p_content_type:null});
  if(error)throw error;
  if(!data||!data.length){secureHost.innerHTML='<div class="notice">Free Trial समाप्त भएको छ वा Premium सदस्यता सक्रिय छैन। सामग्री पढ्न Membership / Premium लिनुहोस्।</div>';return null;}
  const noteRows=data.filter(r=>r.content_type==="note");
  const notes=noteRows.filter(r=>(r.content_data||{}).category!=="Guide").map(r=>{const d=r.content_data||{};return [d.title||"",d.english||"",d.nepali||""];});
  const guideRow=noteRows.find(r=>(r.content_data||{}).category==="Guide");
  const guideData=guideRow?guideRow.content_data:{title:"Dental Public Health and Community Dentistry",notes:[],points:[],tricks:[]};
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
   console.error("Secure Dental Public Health and Community Dentistry content load failed",err);
   secureHost.innerHTML='<div class="notice">सामग्री सुरक्षित रूपमा लोड हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।</div>';
  });
 }
 function initializeContent({notes,guideData,practiceQuestions,mockBankQuestions,questions}){
const root=document.getElementById("dentalPublicHealthView"); if(!root)return;
 const countBadge=root.querySelector(".section-head .pill");if(countBadge)countBadge.textContent=practiceQuestions.length+" MCQs";
let pi=0, answers={}, mock=[], ma={}, mi=0, timer=null, remaining=mock.length*60;
root.innerHTML=`
<button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button><div class="section-head"><div><p class="eyebrow">MODULE 05 • BILINGUAL LEARNING</p><h2>Dental Public Health and Community Dentistry</h2></div><span class="pill">35 MCQs</span></div>
<p class="muted">Oral health education, prevention, epidemiology, fluoride, community surveys र school dental health सम्बन्धी अध्ययन सामग्री।</p>
<div class="feature-grid module-actions"><button class="feature-card" data-dph="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>११ वटा विषय</small></button><button class="feature-card" data-dph="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>१३ अभ्यास प्रश्न</small></button><button class="feature-card" data-dph="mock"><span class="feature-icon">⏱️</span><b>Mock Test</b><small>१७ प्रश्न • १७ मिनेट</small></button></div>
<div class="toolbar"><label for="dphLanguage">Question language</label><select id="dphLanguage"><option value="both">English + नेपाली</option><option value="en">English only</option><option value="ne">नेपाली मात्र</option></select></div>
<div id="dphNotes" class="op-panel hidden"><h2>Dental Public Health & Community Dentistry • Complete Study Guide</h2><div id="dphNotesGuide"></div></div>
<div id="dphPractice" class="op-panel hidden"><div class="section-head"><h2>MCQ Practice</h2><span class="pill" id="dphCount"></span></div><div id="dphQuestion"></div></div>
<div id="dphMock" class="op-panel hidden"><h2>Dental Public Health Mock Test</h2><p class="muted">१७ प्रश्न • १७ मिनेट • प्रत्येक प्रश्नको १ अंक</p><div id="dphMockIntro" class="notice"><p>परीक्षा सुरु गरेपछि समय गणना हुन्छ। अन्त्यमा नतिजा र उत्तर समीक्षा देखाइनेछ।</p><button class="primary" id="dphStart">Start Mock Test</button></div><div id="dphMockArea"></div></div>
<p class="disclaimer">यो स्वतन्त्र शैक्षिक अभ्यास सामग्री हो; आधिकारिक NHPC प्रश्नपत्र होइन। स्थानीय राष्ट्रिय निर्देशिका र हालको आधिकारिक पाठ्यक्रमसँग मिलाएर अध्ययन गर्नुहोस्।</p>`;

 const guideHost=root.querySelector("#dphNotesGuide");
 if(guideHost){
  if(window.DHPNStudyGuide)guideHost.innerHTML=window.DHPNStudyGuide.render(guideData);
  else guideHost.innerHTML=notes.map(n=>'<article class="note"><h3>'+n[0]+'</h3><p>'+n[1]+'</p><p class="np">'+n[2]+'</p></article>').join("");
 }
 const $=s=>root.querySelector(s);
function panel(n){root.querySelectorAll(".op-panel").forEach(x=>x.classList.add("hidden"));$("#dph"+n[0].toUpperCase()+n.slice(1)).classList.remove("hidden")}
root.querySelectorAll("[data-dph]").forEach(b=>b.addEventListener("click",()=>{panel(b.dataset.dph);if(b.dataset.dph==="practice")renderPractice()}));
function bilingual(q){const m=$("#dphLanguage").value;return `${m==="ne"?"":`<h3>${q[0]}</h3>`}${m==="en"?"":`<p class="translation">${q[1]}</p>`}`}
function renderPractice(){const q=practiceQuestions[pi],a=answers[pi];$("#dphCount").textContent=`${pi+1} / ${practiceQuestions.length}`;$("#dphQuestion").innerHTML=`<article class="question"><div class="qtop"><span>DENTAL PUBLIC HEALTH • MCQ ${pi+1}</span><span>${a===undefined?"Not answered":"Answered"}</span></div>${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${a!==undefined&&i===q[3]?"correct":a===i?"wrong":""}" data-dpha="${i}" ${a!==undefined?"disabled":""}>${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>${a!==undefined?`<div class="feedback ${a===q[3]?"good":"bad"}"><b>${a===q[3]?"Correct!":"Correct answer: "+q[2][q[3]]}</b>${q[4]}<br><br>${q[5]}</div>`:""}<div class="nextrow"><button class="smallbtn" id="dphPrev" ${pi===0?"disabled":""}>Previous</button><button class="smallbtn" id="dphNext">${pi===practiceQuestions.length-1?"Restart":"Next question"}</button></div></article>`;root.querySelectorAll("[data-dpha]").forEach(b=>b.addEventListener("click",()=>{if(answers[pi]!==undefined)return;answers[pi]=Number(b.dataset.dpha);window.DHPNProgress.recordMCQ("Dental Public Health and Community Dentistry",practiceQuestions[pi],answers[pi]);renderPractice()}));$("#dphPrev").addEventListener("click",()=>{pi=Math.max(0,pi-1);renderPractice()});$("#dphNext").addEventListener("click",()=>{pi=pi===practiceQuestions.length-1?0:pi+1;renderPractice()})}
$("#dphLanguage").addEventListener("change",()=>{if(!$("#dphPractice").classList.contains("hidden"))renderPractice();if(!$("#dphMock").classList.contains("hidden")&&mock.length)renderMock()});
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
$("#dphStart").addEventListener("click",()=>{clearInterval(timer);mock=shuffle(mockBankQuestions).slice(0,Math.min(100,mockBankQuestions.length));ma={};mi=0;remaining=mock.length*60;$("#dphMockIntro").classList.add("hidden");renderMock();timer=setInterval(()=>{remaining--;const t=$("#dphTimer");if(t)t.textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}`;if(remaining<=0)finish()},1000)});
function renderMock(){if(mi>=mock.length){finish();return}const q=mock[mi];$("#dphMockArea").innerHTML=`<div class="qtop"><span>QUESTION ${mi+1} OF ${mock.length}</span><span class="timer" id="dphTimer">${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}</span></div><article class="question">${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${ma[mi]!==undefined&&i===q[3]?"correct":ma[mi]===i&&i!==q[3]?"wrong":""}" data-dphm="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="dphMockNext">Next</button></div></article>`;root.querySelectorAll("[data-dphm]").forEach(b=>b.addEventListener("click",()=>{ma[mi]=Number(b.dataset.dphm);root.querySelectorAll("[data-dphm]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.dphm)===q[3]);x.classList.toggle("wrong",Number(x.dataset.dphm)===ma[mi]&&ma[mi]!==q[3])})}));$("#dphMockNext").addEventListener("click",()=>{mi++;renderMock()})}
function finish(){clearInterval(timer);const score=mock.reduce((s,q,i)=>s+(ma[i]===q[3]?1:0),0);
    window.DHPNProgress.recordMock("Dental Public Health and Community Dentistry",score,mock.length);$("#dphMockArea").innerHTML=`<div class="result"><p>MOCK TEST COMPLETED</p><strong>${score}/${mock.length}</strong><b>${Math.round(score/mock.length*100)}%</b><p>${score>=Math.ceil(mock.length*.8)?"Excellent effort!":score>=Math.ceil(mock.length*.5)?"Good attempt. Review the notes.":"Keep practising and revise the notes."}</p><button class="primary" id="dphReview">Review answers</button> <button class="secondary" id="dphAgain">Try again</button></div><div id="dphReviewList"></div>`;$("#dphReview").addEventListener("click",()=>{$("#dphReviewList").innerHTML=mock.map((q,i)=>`<article class="note"><h3>${i+1}. ${q[0]}</h3><p>Your answer: ${ma[i]===undefined?"Not answered":q[2][ma[i]]}</p><p><b>Correct: ${q[2][q[3]]}</b></p><p>${q[4]} ${q[5]}</p></article>`).join("")});$("#dphAgain").addEventListener("click",()=>{$("#dphMockIntro").classList.remove("hidden");$("#dphMockArea").innerHTML=""})}

  if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank([practiceQuestions, mockBankQuestions]);
 }
 window.addEventListener("dhpn-auth-changed",startSecureContent);
 startSecureContent();
})();