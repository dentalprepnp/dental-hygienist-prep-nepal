/* Food and Nutrition content is loaded only through the membership-gated database RPC. */
(() => {
 const secureHost=document.getElementById("foodNutritionView");
 if(!secureHost || secureHost.dataset.secureContentLoader==="1") return;
 secureHost.dataset.secureContentLoader="1";
 async function fetchSecureContent(){
  const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
  const {data:{session}}=await client.auth.getSession();
  if(!session){secureHost.innerHTML='<div class="notice">कृपया Login गर्नुहोस्। यो सामग्री पढ्न सक्रिय Free Trial वा Premium सदस्यता आवश्यक छ।</div>';return null;}
  const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"Food and Nutrition",p_content_type:null});
  if(error)throw error;
  if(!data||!data.length){secureHost.innerHTML='<div class="notice">Free Trial समाप्त भएको छ वा Premium सदस्यता सक्रिय छैन। सामग्री पढ्न Membership / Premium लिनुहोस्।</div>';return null;}
  const noteRows=data.filter(r=>r.content_type==="note");
  const notes=noteRows.filter(r=>(r.content_data||{}).category!=="Guide").map(r=>{const d=r.content_data||{};return [d.title||"",d.english||"",d.nepali||""];});
  const guideRow=noteRows.find(r=>(r.content_data||{}).category==="Guide");
  const guide=guideRow?guideRow.content_data:{title:"Food and Nutrition",notes:[],points:[],tricks:[]};
  guide.notes=notes.map(n=>({title:n[0],en:n[1],ne:n[2]}));
  const toQ=r=>{const d=r.content_data||{};return [d.question||"",d.translation||"",d.options||[],Number(d.correctIndex)||0,d.explanation||"",d.nepaliExplanation||""];};
  const practiceQuestions=data.filter(r=>r.content_type==="mcq").map(toQ);
  const mockBankQuestions=data.filter(r=>r.content_type==="mock").map(toQ);
  if(!practiceQuestions.length||!mockBankQuestions.length){secureHost.innerHTML='<div class="notice">यो विषयको सामग्री अपूर्ण छ। कृपया पछि पुनः प्रयास गर्नुहोस्।</div>';return null;}
  return {notes,foodGuide:guide,practiceQuestions,mockBankQuestions};
 }
 function startSecureContent(){
  fetchSecureContent().then(data=>{
   if(!data)return;
   initializeContent(data);
  }).catch(err=>{
   console.error("Secure Food and Nutrition content load failed",err);
   secureHost.innerHTML='<div class="notice">सामग्री सुरक्षित रूपमा लोड हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।</div>';
  });
 }
 function initializeContent({notes,foodGuide,practiceQuestions,mockBankQuestions}){
const root=document.getElementById("foodNutritionView"); if(!root)return;
 const countBadge=root.querySelector(".section-head .pill");if(countBadge)countBadge.textContent=practiceQuestions.length+" MCQs";
let pi=0,answers={},mock=[],ma={},mi=0,timer=null,remaining=mock.length*60;
root.innerHTML='<button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button><div class="section-head"><div><p class="eyebrow">MODULE 09 • BILINGUAL LEARNING</p><h2>Food and Nutrition</h2></div><span class="pill">35 MCQs</span></div><p class="muted">Nutrients, balanced diet, deficiency diseases, malnutrition र nutrition को oral health सँग सम्बन्ध।</p><div class="feature-grid module-actions"><button class="feature-card" data-fn="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>११ वटा विषय</small></button><button class="feature-card" data-fn="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>१३ अभ्यास प्रश्न</small></button><button class="feature-card" data-fn="mock"><span class="feature-icon">⏱️</span><b>Mock Test</b><small>१७ प्रश्न • १७ मिनेट</small></button></div><div class="toolbar"><label for="fnLanguage">Question language</label><select id="fnLanguage"><option value="both">English + नेपाली</option><option value="en">English only</option><option value="ne">नेपाली मात्र</option></select></div><div id="fnNotes" class="op-panel hidden"><div id="fnStudyGuide"></div></div><div id="fnPractice" class="op-panel hidden"><div class="section-head"><h2>MCQ Practice</h2><span class="pill" id="fnCount"></span></div><div id="fnQuestion"></div></div><div id="fnMock" class="op-panel hidden"><h2>Food and Nutrition Mock Test</h2><p class="muted">१७ प्रश्न • १७ मिनेट • प्रत्येक प्रश्नको १ अंक</p><div id="fnMockIntro" class="notice"><p>परीक्षा सुरु गरेपछि समय गणना हुन्छ। अन्त्यमा नतिजा र उत्तर समीक्षा देखाइनेछ।</p><button class="primary" id="fnStart">Start Mock Test</button></div><div id="fnMockArea"></div></div><p class="disclaimer">यो स्वतन्त्र शैक्षिक अभ्यास सामग्री हो; आधिकारिक NHPC प्रश्नपत्र होइन। पोषणसम्बन्धी सल्लाह व्यक्तिको उमेर, स्वास्थ्य अवस्था र आवश्यकताअनुसार फरक हुन सक्छ।</p>';
const $=s=>root.querySelector(s);
if(window.DHPNStudyGuide)$("#fnStudyGuide").innerHTML=window.DHPNStudyGuide.render(foodGuide);
function panel(n){root.querySelectorAll(".op-panel").forEach(x=>x.classList.add("hidden"));const target=$("#fn"+n[0].toUpperCase()+n.slice(1));target.classList.remove("hidden");target.style.scrollMarginTop="90px";target.scrollIntoView({behavior:"smooth",block:"start"});}
root.querySelectorAll("[data-fn]").forEach(b=>b.addEventListener("click",()=>{panel(b.dataset.fn);if(b.dataset.fn==="practice")renderPractice()}));
function bilingual(q){const m=$("#fnLanguage").value;return (m==="ne"?"":'<h3>'+q[0]+'</h3>')+(m==="en"?"":'<p class="translation">'+q[1]+'</p>')}
function renderPractice(){const q=practiceQuestions[pi],a=answers[pi];$("#fnCount").textContent=(pi+1)+" / "+practiceQuestions.length;$("#fnQuestion").innerHTML='<article class="question"><div class="qtop"><span>FOOD & NUTRITION • MCQ '+(pi+1)+'</span><span>'+(a===undefined?"Not answered":"Answered")+'</span></div>'+bilingual(q)+'<div class="options">'+q[2].map((o,i)=>'<button class="option '+(a!==undefined&&i===q[3]?"correct":a===i?"wrong":"")+'" data-fna="'+i+'" '+(a!==undefined?"disabled":"")+'>'+String.fromCharCode(65+i)+'. '+o+'</button>').join("")+'</div>'+(a!==undefined?'<div class="feedback '+(a===q[3]?"good":"bad")+'"><b>'+(a===q[3]?"Correct!":"Correct answer: "+q[2][q[3]])+'</b><br>'+q[4]+'<br><br>'+q[5]+'</div>':'')+'<div class="nextrow"><button class="smallbtn" id="fnPrev" '+(pi===0?"disabled":"")+' >Previous</button><button class="smallbtn" id="fnNext">'+(pi===practiceQuestions.length-1?"Restart":"Next question")+'</button></div></article>';
root.querySelectorAll("[data-fna]").forEach(b=>b.addEventListener("click",()=>{if(answers[pi]!==undefined)return;answers[pi]=Number(b.dataset.fna);window.DHPNProgress.recordMCQ("Food and Nutrition",practiceQuestions[pi],answers[pi]);renderPractice()}));$("#fnPrev").addEventListener("click",()=>{pi=Math.max(0,pi-1);renderPractice()});$("#fnNext").addEventListener("click",()=>{if(pi===practiceQuestions.length-1){pi=0;answers={}}else pi++;renderPractice()})}
$("#fnLanguage").addEventListener("change",()=>{if(!$("#fnPractice").classList.contains("hidden"))renderPractice();if(!$("#fnMock").classList.contains("hidden")&&mock.length)renderMock()});
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
$("#fnStart").addEventListener("click",()=>{clearInterval(timer);mock=shuffle(mockBankQuestions).slice(0,Math.min(100,mockBankQuestions.length));ma={};mi=0;remaining=mock.length*60;$("#fnMockIntro").classList.add("hidden");renderMock();timer=setInterval(()=>{remaining--;const t=$("#fnTimer");if(t)t.textContent=Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0");if(remaining<=0)finish()},1000)});
function renderMock(){if(mi>=mock.length){finish();return}const q=mock[mi];$("#fnMockArea").innerHTML='<div class="qtop"><span>QUESTION '+(mi+1)+' OF '+mock.length+'</span><span class="timer" id="fnTimer">'+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,"0")+'</span></div><article class="question">'+bilingual(q)+'<div class="options">'+q[2].map((o,i)=>'<button class="option '+(ma[mi]===i?"correct":"")+'" data-fnm="'+i+'">'+String.fromCharCode(65+i)+'. '+o+'</button>').join("")+'</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="fnMockNext">'+(mi===mock.length-1?"Submit test":"Next")+'</button></div></article>';root.querySelectorAll("[data-fnm]").forEach(b=>b.addEventListener("click",()=>{ma[mi]=Number(b.dataset.fnm);root.querySelectorAll("[data-fnm]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.fnm)===q[3]);x.classList.toggle("wrong",Number(x.dataset.fnm)===ma[mi]&&ma[mi]!==q[3])})}));$("#fnMockNext").addEventListener("click",()=>{mi++;renderMock()})}
function finish(){clearInterval(timer);const score=mock.reduce((s,q,i)=>s+(ma[i]===q[3]?1:0),0);window.DHPNProgress.recordMock("Food and Nutrition",score,mock.length);$("#fnMockArea").innerHTML='<div class="result"><p>MOCK TEST COMPLETED</p><strong>'+score+'/'+mock.length+'</strong><b>'+(Math.round(score/mock.length*100))+'%</b><p>'+(score>=Math.ceil(mock.length*.8)?"Excellent effort!":score>=Math.ceil(mock.length*.5)?"Good attempt. Review the notes.":"Keep practising and revise the notes.")+'</p><button class="primary" id="fnReview">Review answers</button> <button class="secondary" id="fnAgain">Try again</button></div><div id="fnReviewList"></div>';$("#fnReview").addEventListener("click",()=>{$("#fnReviewList").innerHTML=mock.map((q,i)=>'<article class="note"><h3>'+(i+1)+'. '+q[0]+'</h3><p>Your answer: '+(ma[i]===undefined?"Not answered":q[2][ma[i]])+'</p><p><b>Correct: '+q[2][q[3]]+'</b></p><p>'+q[4]+' '+q[5]+'</p></article>').join("")});$("#fnAgain").addEventListener("click",()=>{$("#fnMockIntro").classList.remove("hidden");$("#fnMockArea").innerHTML=""})}

  if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank([practiceQuestions, mockBankQuestions]);
 }
 window.addEventListener("dhpn-auth-changed",startSecureContent);
 startSecureContent();
})();