/* Oral Pathology and Microbiology module for Dental Hygienist Prep Nepal */
(() => {
  let notes=[], practiceQuestions=[], mockBankQuestions=[], guideData=null;
  const root = document.getElementById("oralPathView");
  if (!root) return;
  let practiceIndex = 0, answers = {}, mockSet = [], mockAnswers = {}, mockIndex = 0, timer = null, remaining = 600;
  root.innerHTML = `
    <button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button><div class="section-head"><div><p class="eyebrow">MODULE 02 • BILINGUAL LEARNING</p><h2>Oral Pathology and Microbiology</h2></div><span class="pill">35 MCQs</span></div>
    <p class="muted">मुखका रोग, oral microorganisms, संक्रमण र रोकथामसम्बन्धी अध्ययन सामग्री।</p>
    <div class="feature-grid module-actions"><button class="feature-card" data-op="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>११ वटा विषय</small></button><button class="feature-card" data-op="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>१३ अभ्यास प्रश्न</small></button><button class="feature-card" data-op="mock"><span class="feature-icon">⏱️</span><b>Mock Test</b><small>१७ प्रश्न • १७ मिनेट</small></button></div>
<div class="toolbar"><label for="opLanguage">Question language</label><select id="opLanguage"><option value="both">English + नेपाली</option><option value="en">English only</option><option value="ne">नेपाली मात्र</option></select></div>
    <div id="opNotes" class="op-panel hidden"><div id="opStudyGuide"></div></div>
    <div id="opPractice" class="op-panel hidden"><div class="section-head"><h2>MCQ Practice</h2><span class="pill" id="opCount"></span></div><div id="opQuestion"></div></div>
    <div id="opMock" class="op-panel hidden"><h2>Oral Pathology Mock Test</h2><p class="muted">१७ प्रश्न • १७ मिनेट • प्रत्येक प्रश्नको १ अंक</p><div id="opMockIntro" class="notice"><p>परीक्षा सुरु गरेपछि समय गणना हुन्छ। अन्त्यमा नतिजा र उत्तर समीक्षा देखाइनेछ।</p><button class="primary" id="opStartMock">Start Mock Test</button></div><div id="opMockArea"></div></div>
    <p class="disclaimer">यो स्वतन्त्र शैक्षिक अभ्यास सामग्री हो; आधिकारिक NHPC प्रश्नपत्र होइन। हालको आधिकारिक पाठ्यक्रम र clinical guidelines सँग मिलाएर अध्ययन गर्नुहोस्।</p>`;
  const $ = s => root.querySelector(s);

  function panel(name){root.querySelectorAll(".op-panel").forEach(p=>p.classList.add("hidden"));const target=$("#op"+name[0].toUpperCase()+name.slice(1));target.classList.remove("hidden");target.style.scrollMarginTop="90px";target.scrollIntoView({behavior:"smooth",block:"start"});}
  root.querySelectorAll("[data-op]").forEach(b=>b.addEventListener("click",()=>{panel(b.dataset.op);if(b.dataset.op==="practice")renderPractice()}));
  function bilingual(q){const mode=$("#opLanguage").value;return `${mode==="ne"?"":`<h3>${q[0]}</h3>`}${mode==="en"?"":`<p class="translation">${q[1]}</p>`}`;}
  function renderPractice(){
    const q=practiceQuestions[practiceIndex], chosen=answers[practiceIndex];
    $("#opCount").textContent=`${practiceIndex+1} / ${practiceQuestions.length}`;
    $("#opQuestion").innerHTML=`<article class="question"><div class="qtop"><span>ORAL PATHOLOGY • MCQ ${practiceIndex+1}</span><span>${chosen===undefined?"Not answered":"Answered"}</span></div>${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${chosen!==undefined&&i===q[3]?"correct":chosen===i?"wrong":""}" data-op-answer="${i}" ${chosen!==undefined?"disabled":""}>${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>${chosen!==undefined?`<div class="feedback ${chosen===q[3]?"good":"bad"}"><b>${chosen===q[3]?"Correct!":"Correct answer: "+q[2][q[3]]}</b>${q[4]}<br><br>${q[5]}</div>`:""}<div class="nextrow"><button class="smallbtn" id="opPrev" ${practiceIndex===0?"disabled":""}>Previous</button><button class="smallbtn" id="opNext">${practiceIndex===practiceQuestions.length-1?"Restart":"Next question"}</button></div></article>`;
    root.querySelectorAll("[data-op-answer]").forEach(b=>b.addEventListener("click",()=>{if(answers[practiceIndex]!==undefined)return;answers[practiceIndex]=Number(b.dataset.opAnswer);window.DHPNProgress.recordMCQ("Oral Pathology and Microbiology",practiceQuestions[practiceIndex],answers[practiceIndex]);renderPractice()}));
    $("#opPrev").addEventListener("click",()=>{practiceIndex=Math.max(0,practiceIndex-1);renderPractice()});
    $("#opNext").addEventListener("click",()=>{practiceIndex=practiceIndex===practiceQuestions.length-1?0:practiceIndex+1;renderPractice()});
  }
  $("#opLanguage").addEventListener("change",()=>{if(!$("#opPractice").classList.contains("hidden"))renderPractice();if(!$("#opMock").classList.contains("hidden")&&mockSet.length)renderMock()});
  function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
  $("#opStartMock").addEventListener("click",startMock);
  function startMock(){clearInterval(timer);mockSet=shuffle(mockBankQuestions).slice(0,Math.min(100,mockBankQuestions.length));mockAnswers={};mockIndex=0;remaining=mockSet.length*60;$("#opMockIntro").classList.add("hidden");renderMock();timer=setInterval(()=>{remaining--;const t=$("#opTimer");if(t)t.textContent=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}`;if(remaining<=0)finishMock()},1000)}
  function renderMock(){
    if(mockIndex>=mockSet.length){finishMock();return}
    const q=mockSet[mockIndex];
    $("#opMockArea").innerHTML=`<div class="qtop"><span>QUESTION ${mockIndex+1} OF ${mockSet.length}</span><span class="timer" id="opTimer">${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}</span></div><article class="question">${bilingual(q)}<div class="options">${q[2].map((o,i)=>`<button class="option ${mockAnswers[mockIndex]!==undefined&&i===q[3]?"correct":mockAnswers[mockIndex]===i&&i!==q[3]?"wrong":""}" data-op-mock="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="opMockNext">Next</button></div></article>`;
    root.querySelectorAll("[data-op-mock]").forEach(b=>b.addEventListener("click",()=>{mockAnswers[mockIndex]=Number(b.dataset.opMock);root.querySelectorAll("[data-op-mock]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.opMock)===q[3]);x.classList.toggle("wrong",Number(x.dataset.opMock)===mockAnswers[mockIndex]&&mockAnswers[mockIndex]!==q[3])})}));
    $("#opMockNext").addEventListener("click",()=>{mockIndex++;renderMock()});
  }
  function finishMock(){clearInterval(timer);const score=mockSet.reduce((s,q,i)=>s+(mockAnswers[i]===q[3]?1:0),0);
    window.DHPNProgress.recordMock("Oral Pathology and Microbiology",score,mockSet.length);$("#opMockArea").innerHTML=`<div class="result"><p>MOCK TEST COMPLETED</p><strong>${score}/${mockSet.length}</strong><b>${Math.round(score/mockSet.length*100)}%</b><p>${score>=Math.ceil(mockSet.length*.8)?"Excellent effort!":score>=Math.ceil(mockSet.length*.5)?"Good attempt. Review the notes.":"Keep practising and revise the notes."}</p><button class="primary" id="opReview">Review answers</button> <button class="secondary" id="opAgain">Try again</button></div><div id="opReviewList"></div>`;$("#opReview").addEventListener("click",()=>{$("#opReviewList").innerHTML=mockSet.map((q,i)=>`<article class="note"><h3>${i+1}. ${q[0]}</h3><p>Your answer: ${mockAnswers[i]===undefined?"Not answered":q[2][mockAnswers[i]]}</p><p><b>Correct: ${q[2][q[3]]}</b></p><p>${q[4]} ${q[5]}</p></article>`).join("")});$("#opAgain").addEventListener("click",()=>{$("#opMockIntro").classList.remove("hidden");$("#opMockArea").innerHTML=""})}

  async function loadSecureOralPathology(){
    notes=[];practiceQuestions=[];mockBankQuestions=[];guideData=null;
    const show=(message)=>{const g=$("#opStudyGuide"),q=$("#opQuestion"),m=$("#opMockArea");if(g)g.textContent=message;if(q)q.textContent=message;if(m)m.textContent=message;};
    show("सुरक्षित सामग्री Database बाट लोड हुँदैछ...");
    try{
      const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
      const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError)throw sessionError;
      if(!session?.user){show("सामग्री हेर्न पहिले Login गर्नुहोस्।");return;}
      const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"Oral Pathology and Microbiology",p_content_type:null});
      if(error)throw error;
      if(!Array.isArray(data)||!data.length){show("Oral Pathology सामग्री खोल्न Active Trial वा Premium Membership आवश्यक छ।");return;}
      const rows=[...data].sort((a,b)=>(Number(a.display_order)||0)-(Number(b.display_order)||0));
      const noteRows=rows.filter(x=>x.content_type==="note").map(x=>x.content_data||{});
      const guideRow=noteRows.find(x=>x.guideData);
      guideData=guideRow?.guideData||null;
      notes=noteRows.filter(x=>!x.guideData).map(x=>[x.title||"",x.english||"",x.nepali||""]);
      const mapQ=x=>{const d=x.content_data||{};return [d.question||"",d.translation||"",Array.isArray(d.options)?d.options:[],Number(d.correctIndex),d.explanation||"",d.explanationNe||""];};
      practiceQuestions=rows.filter(x=>x.content_type==="mcq").map(mapQ).filter(q=>q[0]&&q[2].length>=2&&Number.isInteger(q[3])&&q[3]>=0&&q[3]<q[2].length);
      mockBankQuestions=rows.filter(x=>x.content_type==="mock").map(mapQ).filter(q=>q[0]&&q[2].length>=2&&Number.isInteger(q[3])&&q[3]>=0&&q[3]<q[2].length);
      if(guideData){guideData.notes=notes.map(n=>({title:n[0],en:n[1],ne:n[2]}));if(window.DHPNStudyGuide)$("#opStudyGuide").innerHTML=window.DHPNStudyGuide.render(guideData);}
      window.DHPNRandomizeQuestionBank?.([practiceQuestions,mockBankQuestions]);
      practiceIndex=0;answers={};mockSet=[];mockAnswers={};mockIndex=0;
      const counts={notes:notes.length,practice:practiceQuestions.length,mock:mockBankQuestions.length};
      const set=(sel,value)=>{const el=$(sel);if(el)el.textContent=value;};
      set('button[data-op="notes"] small',counts.notes+" वटा विषय");
      set('button[data-op="practice"] small',counts.practice+" अभ्यास प्रश्न");
      set('button[data-op="mock"] small',counts.mock+" प्रश्न • "+counts.mock+" मिनेट");
      set('.section-head .pill',String(counts.practice+counts.mock)+" MCQs");
      const mockIntro=$("#opMock .muted");if(mockIntro)mockIntro.textContent=counts.mock+" प्रश्न • "+counts.mock+" मिनेट • प्रत्येक प्रश्नको १ अंक";
      if($("#opPractice")&&!$("#opPractice").classList.contains("hidden"))renderPractice();
      if(!guideData)show("Study guide उपलब्ध छैन।");
    }catch(error){console.error("Secure Oral Pathology content:",error);show("सुरक्षित सामग्री लोड हुन सकेन। Internet, Login र Membership जाँच गर्नुहोस्।");}
  }
  window.addEventListener("dhpn-auth-changed",loadSecureOralPathology);
  loadSecureOralPathology();
    if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank([practiceQuestions, mockBankQuestions]);
})();