/* Dental Materials, Instruments and Assisting — Module 03 */
(() => {
let notes=[], practiceQuestions=[], mockBankQuestions=[];
const root=document.getElementById("dentalMaterialsView"); if(!root)return;
let pi=0, answers={}, mock=[], ma={}, mi=0, timer=null, remaining=mock.length*60;
root.innerHTML=`
<button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button><div class="section-head"><div><p class="eyebrow">MODULE 03 • BILINGUAL LEARNING</p><h2>Dental Materials, Instruments and Assisting</h2></div><span class="pill">35 MCQs</span></div>
<p class="muted">Dental materials, hand instruments, rotary instruments, chairside assisting र infection control सम्बन्धी अध्ययन सामग्री।</p>
<div class="feature-grid module-actions"><button class="feature-card" data-dm="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>११ वटा विषय</small></button><button class="feature-card" data-dm="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>१३ अभ्यास प्रश्न</small></button><button class="feature-card" data-dm="mock"><span class="feature-icon">⏱️</span><b>Mock Test</b><small>१७ प्रश्न • १७ मिनेट</small></button></div>
<div class="toolbar"><label for="dmLanguage">Question language</label><select id="dmLanguage"><option value="both">English + नेपाली</option><option value="en">English only</option><option value="ne">नेपाली मात्र</option></select></div>
<div id="dmNotes" class="op-panel hidden"><h2>Dental Materials • Complete Study Guide</h2>
<div id="dmStudyGuide"></div><div class="notes-list">${notes.map(n=>`<article class="note"><h3>${n[0]}</h3><p>${n[1]}</p><p class="np">${n[2]}</p></article>`).join("")}</div></div>
<div id="dmPractice" class="op-panel hidden"><div class="section-head"><h2>MCQ Practice</h2><span class="pill" id="dmCount"></span></div><div id="dmQuestion"></div></div>
<div id="dmMock" class="op-panel hidden"><h2>Dental Materials Mock Test</h2><p class="muted">१७ प्रश्न • १७ मिनेट • प्रत्येक प्रश्नको १ अंक</p><div id="dmMockIntro" class="notice"><p>परीक्षा सुरु गरेपछि समय गणना हुन्छ। अन्त्यमा नतिजा र उत्तर समीक्षा देखाइनेछ।</p><button class="primary" id="dmStart">Start Mock Test</button></div><div id="dmMockArea"></div></div>
<p class="disclaimer">यो स्वतन्त्र शैक्षिक अभ्यास सामग्री हो; आधिकारिक NHPC प्रश्नपत्र होइन। हालको आधिकारिक पाठ्यक्रम र निर्माता निर्देशनसँग मिलाएर अध्ययन गर्नुहोस्।</p>`;
const $=s=>root.querySelector(s);
let guideData=null;
const guideHost=$("#dmStudyGuide");

function panel(n){root.querySelectorAll(".op-panel").forEach(x=>x.classList.add("hidden"));const target=$("#dm"+n[0].toUpperCase()+n.slice(1));target.classList.remove("hidden");target.style.scrollMarginTop="90px";target.scrollIntoView({behavior:"smooth",block:"start"});}
root.querySelectorAll("[data-dm]").forEach(b=>b.addEventListener("click",()=>{panel(b.dataset.dm);if(b.dataset.dm==="practice")renderPractice()}));
function bilingual(q){const m=$("#dmLanguage").value;return `${m==="en"?"":`<h3>${q[0]}</h3>`}${m==="ne"?"":`<p class="translation">${q[1]}</p>`}`}
function renderPractice(){const q=practiceQuestions[pi],a=answers[pi];$("#dmCount").textContent=`${pi+1} / ${practiceQuestions.length}`;$("#dmQuestion").innerHTML=`<article class="question"><div class="qtop"><span>DENTAL MATERIALS • MCQ ${pi+1}</span><span>${a===undefined?"Not answered":"Answered"}</span></div>${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${a!==undefined&&i===q[3]?"correct":a===i?"wrong":""}" data-dma="${i}" ${a!==undefined?"disabled":""}>${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>${a!==undefined?`<div class="feedback ${a===q[3]?"good":"bad"}"><b>${a===q[3]?"Correct!":"Correct answer: "+q[2][q[3]]}</b>${q[4]}<br><br>${q[5]}</div>`:""}<div class="nextrow"><button class="smallbtn" id="dmPrev" ${pi===0?"disabled":""}>Previous</button><button class="smallbtn" id="dmNext">${pi===practiceQuestions.length-1?"Restart":"Next question"}</button></div></article>`;root.querySelectorAll("[data-dma]").forEach(b=>b.addEventListener("click",()=>{if(answers[pi]!==undefined)return;answers[pi]=Number(b.dataset.dma);window.DHPNProgress.recordMCQ("Dental Materials, Instruments and Assisting",practiceQuestions[pi],answers[pi]);renderPractice()}));$("#dmPrev").addEventListener("click",()=>{pi=Math.max(0,pi-1);renderPractice()});$("#dmNext").addEventListener("click",()=>{pi=pi===practiceQuestions.length-1?0:pi+1;renderPractice()})}
$("#dmLanguage").addEventListener("change",()=>{if(!$("#dmPractice").classList.contains("hidden"))renderPractice();if(!$("#dmMock").classList.contains("hidden")&&mock.length)renderMock()});
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
$("#dmStart").addEventListener("click",()=>{clearInterval(timer);mock=shuffle(mockBankQuestions).slice(0,Math.min(100,mockBankQuestions.length));ma={};mi=0;remaining=mock.length*60;$("#dmMockIntro").classList.add("hidden");renderMock();timer=setInterval(()=>{remaining--;const t=$("#dmTimer");if(t)t.textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}`;if(remaining<=0)finish()},1000)});
function renderMock(){if(mi>=mock.length){finish();return}const q=mock[mi];$("#dmMockArea").innerHTML=`<div class="qtop"><span>QUESTION ${mi+1} OF ${mock.length}</span><span class="timer" id="dmTimer">${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}</span></div><article class="question">${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${ma[mi]!==undefined&&i===q[3]?"correct":ma[mi]===i&&i!==q[3]?"wrong":""}" data-dmm="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="dmMockNext">Next</button></div></article>`;root.querySelectorAll("[data-dmm]").forEach(b=>b.addEventListener("click",()=>{ma[mi]=Number(b.dataset.dmm);root.querySelectorAll("[data-dmm]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.dmm)===q[3]);x.classList.toggle("wrong",Number(x.dataset.dmm)===ma[mi]&&ma[mi]!==q[3])})}));$("#dmMockNext").addEventListener("click",()=>{mi++;renderMock()})}
function finish(){clearInterval(timer);const score=mock.reduce((s,q,i)=>s+(ma[i]===q[3]?1:0),0);
    window.DHPNProgress.recordMock("Dental Materials, Instruments and Assisting",score,mock.length);$("#dmMockArea").innerHTML=`<div class="result"><p>MOCK TEST COMPLETED</p><strong>${score}/${mock.length}</strong><b>${Math.round(score/mock.length*100)}%</b><p>${score>=Math.ceil(mock.length*.8)?"Excellent effort!":score>=Math.ceil(mock.length*.5)?"Good attempt. Review the notes.":"Keep practising and revise the notes."}</p><button class="primary" id="dmReview">Review answers</button> <button class="secondary" id="dmAgain">Try again</button></div><div id="dmReviewList"></div>`;$("#dmReview").addEventListener("click",()=>{$("#dmReviewList").innerHTML=mock.map((q,i)=>`<article class="note"><h3>${i+1}. ${q[0]}</h3><p>Your answer: ${ma[i]===undefined?"Not answered":q[2][ma[i]]}</p><p><b>Correct: ${q[2][q[3]]}</b></p><p>${q[4]} ${q[5]}</p></article>`).join("")});$("#dmAgain").addEventListener("click",()=>{$("#dmMockIntro").classList.remove("hidden");$("#dmMockArea").innerHTML=""})}

async function loadSecureDentalMaterials(){
  notes=[];practiceQuestions=[];mockBankQuestions=[];guideData=null;
  const show=(message)=>{const g=$("#dmStudyGuide"),n=$("#dmNotes .notes-list"),q=$("#dmQuestion"),m=$("#dmMockArea");if(g)g.textContent=message;if(n)n.textContent=message;if(q)q.textContent=message;if(m)m.textContent=message;};
  show("सुरक्षित सामग्री Database बाट लोड हुँदैछ...");
  try{
   const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
   const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
   const {data:{session},error:sessionError}=await client.auth.getSession();if(sessionError)throw sessionError;
   if(!session?.user){show("सामग्री हेर्न पहिले Login गर्नुहोस्।");return;}
   const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"Dental Materials, Instruments and Assisting",p_content_type:null});
   if(error)throw error;
   if(!Array.isArray(data)||!data.length){show("Dental Materials सामग्री खोल्न Active Trial वा Premium Membership आवश्यक छ।");return;}
   const rows=[...data].sort((a,b)=>(Number(a.display_order)||0)-(Number(b.display_order)||0));
   const noteRows=rows.filter(x=>x.content_type==="note").map(x=>x.content_data||{});
   const guideRow=noteRows.find(x=>x.guideData);guideData=guideRow?.guideData||null;
   notes=noteRows.filter(x=>!x.guideData).map(x=>[x.title||"",x.english||"",x.nepali||""]);
   const mapQ=x=>{const d=x.content_data||{};return [d.question||"",d.translation||"",Array.isArray(d.options)?d.options:[],Number(d.correctIndex),d.explanation||"",d.explanationNe||""];};
   practiceQuestions=rows.filter(x=>x.content_type==="mcq").map(mapQ).filter(q=>q[0]&&q[2].length>=2&&Number.isInteger(q[3])&&q[3]>=0&&q[3]<q[2].length);
   mockBankQuestions=rows.filter(x=>x.content_type==="mock").map(mapQ).filter(q=>q[0]&&q[2].length>=2&&Number.isInteger(q[3])&&q[3]>=0&&q[3]<q[2].length);
   if(guideData){guideData.notes=notes.map(n=>({title:n[0],en:n[1],ne:n[2]}));if(window.DHPNStudyGuide)$("#dmStudyGuide").innerHTML=window.DHPNStudyGuide.render(guideData);}
   $("#dmNotes .notes-list").innerHTML=notes.map(n=>'<article class="note"><h3>'+n[0]+'</h3><p>'+n[1]+'</p><p class="np">'+n[2]+'</p></article>').join("");
   window.DHPNRandomizeQuestionBank?.([practiceQuestions,mockBankQuestions]);
   pi=0;answers={};mock=[];ma={};mi=0;
   const set=(sel,value)=>{const el=$(sel);if(el)el.textContent=value;};
   set('button[data-dm="notes"] small',notes.length+" वटा विषय");
   set('button[data-dm="practice"] small',practiceQuestions.length+" अभ्यास प्रश्न");
   set('button[data-dm="mock"] small',mockBankQuestions.length+" प्रश्न • "+mockBankQuestions.length+" मिनेट");
   set('.section-head .pill',String(practiceQuestions.length+mockBankQuestions.length)+" MCQs");
   const mockIntro=$("#dmMock .muted");if(mockIntro)mockIntro.textContent=mockBankQuestions.length+" प्रश्न • "+mockBankQuestions.length+" मिनेट • प्रत्येक प्रश्नको १ अंक";
   if($("#dmPractice")&&!$("#dmPractice").classList.contains("hidden"))renderPractice();
   if(!guideData)show("Study guide उपलब्ध छैन।");
  }catch(error){console.error("Secure Dental Materials content:",error);show("सुरक्षित सामग्री लोड हुन सकेन। Internet, Login र Membership जाँच गर्नुहोस्।");}
}
window.addEventListener("dhpn-auth-changed",loadSecureDentalMaterials);
loadSecureDentalMaterials();
    if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank([practiceQuestions, mockBankQuestions]);
})();