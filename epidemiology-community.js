/* Epidemiology and Community Diagnosis content is loaded only through the membership-gated database RPC. */
(() => {
 const secureHost=document.getElementById("epidemiologyView");
 if(!secureHost || secureHost.dataset.secureContentLoader==="1") return;
 secureHost.dataset.secureContentLoader="1";
 async function fetchSecureContent(){
  const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
  const {data:{session}}=await client.auth.getSession();
  if(!session){secureHost.innerHTML='<div class="notice">कृपया Login गर्नुहोस्। यो सामग्री पढ्न सक्रिय Free Trial वा Premium सदस्यता आवश्यक छ।</div>';return null;}
  const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"Epidemiology and Community Diagnosis",p_content_type:null});
  if(error)throw error;
  if(!data||!data.length){secureHost.innerHTML='<div class="notice">Free Trial समाप्त भएको छ वा Premium सदस्यता सक्रिय छैन। सामग्री पढ्न Membership / Premium लिनुहोस्।</div>';return null;}
  const noteRows=data.filter(r=>r.content_type==="note");
  const notes=noteRows.filter(r=>(r.content_data||{}).category!=="Guide").map(r=>{const d=r.content_data||{};return [d.title||"",d.english||"",d.nepali||""];});
  const guideRow=noteRows.find(r=>(r.content_data||{}).category==="Guide");
  const guide=guideRow?guideRow.content_data:{title:"Epidemiology and Community Diagnosis",notes:[],points:[],tricks:[]};
  guide.notes=notes.map(n=>({title:n[0],en:n[1],ne:n[2]}));
  const toQ=r=>{const d=r.content_data||{};return [d.question||"",d.translation||"",d.options||[],Number(d.correctIndex)||0,d.explanation||"",d.nepaliExplanation||""];};
  const practiceQuestions=data.filter(r=>r.content_type==="mcq").map(toQ);
  const mockBankQuestions=data.filter(r=>r.content_type==="mock").map(toQ);
  if(!practiceQuestions.length||!mockBankQuestions.length){secureHost.innerHTML='<div class="notice">यो विषयको सामग्री अपूर्ण छ। कृपया पछि पुनः प्रयास गर्नुहोस्।</div>';return null;}
  return {notes,epidemiologyGuide:guide,practiceQuestions,mockBankQuestions};
 }
 function startSecureContent(){
  fetchSecureContent().then(data=>{
   if(!data)return;
   initializeContent(data);
  }).catch(err=>{
   console.error("Secure Epidemiology and Community Diagnosis content load failed",err);
   secureHost.innerHTML='<div class="notice">सामग्री सुरक्षित रूपमा लोड हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।</div>';
  });
 }
 function initializeContent({notes,epidemiologyGuide,practiceQuestions,mockBankQuestions}){
const root=document.getElementById("epidemiologyView"); if(!root)return;
 const countBadge=root.querySelector(".section-head .pill");if(countBadge)countBadge.textContent=practiceQuestions.length+" MCQs";
let pi=0,answers={},mock=[],ma={},mi=0,timer=null,remaining=mock.length*60;
root.innerHTML='<button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button><div class="section-head"><div><p class="eyebrow">MODULE 10 • BILINGUAL LEARNING</p><h2>Epidemiology and Community Diagnosis</h2></div><span class="pill">35 MCQs</span></div><p class="muted">Epidemiology, disease frequency, transmission, study designs, screening, community assessment and health programme planning.</p><div class="feature-grid module-actions"><button class="feature-card" data-ec="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>११ वटा विषय</small></button><button class="feature-card" data-ec="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>१३ अभ्यास प्रश्न</small></button><button class="feature-card" data-ec="mock"><span class="feature-icon">⏱️</span><b>Mock Test</b><small>१७ प्रश्न • १७ मिनेट</small></button></div><div class="toolbar"><label for="ecLanguage">Question language</label><select id="ecLanguage"><option value="both">English + नेपाली</option><option value="en">English only</option><option value="ne">नेपाली मात्र</option></select></div><div id="ecNotes" class="op-panel hidden"><div id="ecStudyGuide"></div></div><div id="ecPractice" class="op-panel hidden"><div class="section-head"><h2>MCQ Practice</h2><span class="pill" id="ecCount"></span></div><div id="ecQuestion"></div></div><div id="ecMock" class="op-panel hidden"><h2>Epidemiology and Community Diagnosis Mock Test</h2><p class="muted">१७ प्रश्न • १७ मिनेट • प्रत्येक प्रश्नको १ अंक</p><div id="ecMockIntro" class="notice"><p>परीक्षा सुरु गरेपछि समय गणना हुन्छ। अन्त्यमा नतिजा र उत्तर समीक्षा देखाइनेछ।</p><button class="primary" id="ecStart">Start Mock Test</button></div><div id="ecMockArea"></div></div><p class="disclaimer">यो स्वतन्त्र शैक्षिक अभ्यास सामग्री हो; आधिकारिक NHPC प्रश्नपत्र होइन। हालको आधिकारिक पाठ्यक्रम र विश्वसनीय सार्वजनिक स्वास्थ्य निर्देशिकासँग मिलाएर अध्ययन गर्नुहोस्।</p>';
const $=s=>root.querySelector(s);
if(window.DHPNStudyGuide)$("#ecStudyGuide").innerHTML=window.DHPNStudyGuide.render(epidemiologyGuide);
function panel(n){root.querySelectorAll(".op-panel").forEach(x=>x.classList.add("hidden"));const target=$("#ec"+n[0].toUpperCase()+n.slice(1));target.classList.remove("hidden");target.style.scrollMarginTop="90px";target.scrollIntoView({behavior:"smooth",block:"start"});}
root.querySelectorAll("[data-ec]").forEach(b=>b.addEventListener("click",()=>{panel(b.dataset.ec);if(b.dataset.ec==="practice")renderPractice()}));
function bilingual(q){const m=$("#ecLanguage").value;return (m==="ne"?"":'<h3>'+q[0]+'</h3>')+(m==="en"?"":'<p class="translation">'+q[1]+'</p>')}
function renderPractice(){const q=practiceQuestions[pi],a=answers[pi];$("#ecCount").textContent=(pi+1)+" / "+practiceQuestions.length;$("#ecQuestion").innerHTML='<article class="question"><div class="qtop"><span>EPIDEMIOLOGY • MCQ '+(pi+1)+'</span><span>'+(a===undefined?"Not answered":"Answered")+'</span></div>'+bilingual(q)+'<div class="options">'+q[2].map((o,i)=>'<button class="option '+(a!==undefined&&i===q[3]?"correct":a===i?"wrong":"")+'" data-eca="'+i+'" '+(a!==undefined?"disabled":"")+'>'+String.fromCharCode(65+i)+'. '+o+'</button>').join("")+'</div>'+(a!==undefined?'<div class="feedback '+(a===q[3]?"good":"bad")+'"><b>'+(a===q[3]?"Correct!":"Correct answer: "+q[2][q[3]])+'</b><br>'+q[4]+'<br><br>'+q[5]+'</div>':'')+'<div class="nextrow"><button class="smallbtn" id="ecPrev" '+(pi===0?"disabled":"")+' >Previous</button><button class="smallbtn" id="ecNext">'+(pi===practiceQuestions.length-1?"Restart":"Next question")+'</button></div></article>';root.querySelectorAll("[data-eca]").forEach(b=>b.addEventListener("click",()=>{if(answers[pi]!==undefined)return;answers[pi]=Number(b.dataset.eca);window.DHPNProgress.recordMCQ("Epidemiology and Community Diagnosis",practiceQuestions[pi],answers[pi]);renderPractice()}));$("#ecPrev").addEventListener("click",()=>{pi=Math.max(0,pi-1);renderPractice()});$("#ecNext").addEventListener("click",()=>{if(pi===practiceQuestions.length-1){pi=0;answers={}}else pi++;renderPractice()})}
$("#ecLanguage").addEventListener("change",()=>{if(!$("#ecPractice").classList.contains("hidden"))renderPractice();if(!$("#ecMock").classList.contains("hidden")&&mock.length)renderMock()});
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
$("#ecStart").addEventListener("click",()=>{clearInterval(timer);mock=shuffle(mockBankQuestions).slice(0,Math.min(100,mockBankQuestions.length));ma={};mi=0;remaining=mock.length*60;$("#ecMockIntro").classList.add("hidden");renderMock();timer=setInterval(()=>{remaining--;const t=$("#ecTimer");if(t)t.textContent=Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0");if(remaining<=0)finish()},1000)});
function renderMock(){if(mi>=mock.length){finish();return}const q=mock[mi];$("#ecMockArea").innerHTML='<div class="qtop"><span>QUESTION '+(mi+1)+' OF '+mock.length+'</span><span class="timer" id="ecTimer">'+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,"0")+'</span></div><article class="question">'+bilingual(q)+'<div class="options">'+q[2].map((o,i)=>'<button class="option '+(ma[mi]!==undefined&&i===q[3]?"correct":ma[mi]===i&&i!==q[3]?"wrong":"")+'" data-ecm="'+i+'">'+String.fromCharCode(65+i)+'. '+o+'</button>').join("")+'</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="ecMockNext">Next</button></div></article>';root.querySelectorAll("[data-ecm]").forEach(b=>b.addEventListener("click",()=>{ma[mi]=Number(b.dataset.ecm);root.querySelectorAll("[data-ecm]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.ecm)===q[3]);x.classList.toggle("wrong",Number(x.dataset.ecm)===ma[mi]&&ma[mi]!==q[3])})}));$("#ecMockNext").addEventListener("click",()=>{mi++;renderMock()})}
function finish(){clearInterval(timer);const score=mock.reduce((s,q,i)=>s+(ma[i]===q[3]?1:0),0);window.DHPNProgress.recordMock("Epidemiology and Community Diagnosis",score,mock.length);$("#ecMockArea").innerHTML='<div class="result"><p>MOCK TEST COMPLETED</p><strong>'+score+'/'+mock.length+'</strong><b>'+(Math.round(score/mock.length*100))+'%</b><p>'+(score>=Math.ceil(mock.length*.8)?"Excellent effort!":score>=Math.ceil(mock.length*.5)?"Good attempt. Review the notes.":"Keep practising and revise the notes.")+'</p><button class="primary" id="ecReview">Review answers</button> <button class="secondary" id="ecAgain">Try again</button></div><div id="ecReviewList"></div>';$("#ecReview").addEventListener("click",()=>{$("#ecReviewList").innerHTML=mock.map((q,i)=>'<article class="note"><h3>'+(i+1)+'. '+q[0]+'</h3><p>Your answer: '+(ma[i]===undefined?"Not answered":q[2][ma[i]])+'</p><p><b>Correct: '+q[2][q[3]]+'</b></p><p>'+q[4]+' '+q[5]+'</p></article>').join("")});$("#ecAgain").addEventListener("click",()=>{$("#ecMockIntro").classList.remove("hidden");$("#ecMockArea").innerHTML=""})}

  if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank([practiceQuestions, mockBankQuestions]);
 }
 window.addEventListener("dhpn-auth-changed",startSecureContent);
 startSecureContent();
})();