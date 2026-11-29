/* DHA Dental Hygienist preparation module. Original educational practice content, not official exam questions. */
(() => {
 const root=document.getElementById("dhaView"); if(!root || root.dataset.ready==="1") return; root.dataset.ready="1";
 let notes=[],qs=[],topicQuestionSets=[],expandedTopicQuestions=[],competencyTopics=[];
 let dhaPracticeTopicSets=[],dhaMockTopicSets=[],dhaPracticeBank=[],dhaMockBank=[],allDhaQuestions=[];
 let activeTopic="All",practiceQuestions=[],practice=0,answered={},mock=[],mi=0,ma={},timer=null,left=0;
 async function loadSecureDHA(){
  try{
   const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
   const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
   const {data:{session}}=await client.auth.getSession();
   if(!session){root.querySelectorAll(".dha-panel").forEach(p=>p.innerHTML='<div class="notice">कृपया Login गर्नुहोस्। DHA सामग्री पढ्न सक्रिय Free Trial वा Premium सदस्यता आवश्यक छ।</div>');return;}
   const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"DHA",p_subject:"DHA – Dental Hygienist",p_content_type:null});
   if(error)throw error;
   const rows=data||[];
   if(!rows.length){root.querySelectorAll(".dha-panel").forEach(p=>p.innerHTML='<div class="notice">Free Trial समाप्त भएको छ वा Premium सदस्यता सक्रिय छैन। DHA सामग्री पढ्न Membership / Premium लिनुहोस्।</div>');return;}
   const noteRows=rows.filter(r=>r.content_type==="note").map(r=>r.content_data||{});
   notes=noteRows.filter(x=>x.category==="Study Notes").map(x=>[x.title,x.en,x.ne]);
   competencyTopics=noteRows.filter(x=>x.category==="Competency").map(x=>[x.title,x.subtitle,x.en,x.ne,x.clinicalPoint]);
   const toQ=x=>[x.question,x.translation,x.options,x.correctIndex,x.explanation,x.nepaliExplanation];
   const mcqRows=rows.filter(r=>r.content_type==="mcq").map(r=>r.content_data||{});
   const mockRows=rows.filter(r=>r.content_type==="mock").map(r=>r.content_data||{});
   qs=mcqRows.filter(x=>x.topic==="Core Knowledge").map(toQ);
   topicQuestionSets=mcqRows.filter(x=>x.topic!=="Core Knowledge").map(x=>({topic:x.topic,q:toQ(x)}));
   expandedTopicQuestions=[];
   dhaPracticeTopicSets=topicQuestionSets;
   dhaMockTopicSets=mockRows.map(x=>({topic:x.topic,q:toQ(x)}));
   dhaPracticeBank=qs.concat(dhaPracticeTopicSets.map(x=>x.q));
   dhaMockBank=dhaMockTopicSets.map(x=>x.q);
   allDhaQuestions=qs.concat(dhaPracticeTopicSets.map(x=>x.q),dhaMockBank);
   practiceQuestions=dhaPracticeBank;practice=0;answered={};mock=[];mi=0;ma={};left=0;
   if(window.DHPNRandomizeQuestionBank)window.DHPNRandomizeQuestionBank([dhaPracticeBank,dhaMockBank]);
   const topicGrid=root.querySelector(".dha-topic-grid");
   if(topicGrid)topicGrid.innerHTML=competencyTopics.map((t,i)=>'<button type="button" class="topic-card dha-topic-card" data-topic="'+i+'"><b>'+t[0]+'</b><small>'+t[1]+'</small><span>विस्तारमा पढ्नुहोस् →</span></button>').join("");
   const actionNotes=root.querySelector('[data-dha="notes"] small');if(actionNotes)actionNotes.textContent=notes.length+" Notes";
   const actionPractice=root.querySelector('[data-dha="practice"] small');if(actionPractice)actionPractice.textContent=dhaPracticeBank.length+" अभ्यास प्रश्न";
   const actionMock=root.querySelector('[data-dha="mock"] small');if(actionMock)actionMock.textContent=dhaMockBank.length+" प्रश्न • "+dhaMockBank.length+" मिनेट";
   const mockIntro=root.querySelector("#dhaMockIntro");if(mockIntro)mockIntro.querySelector("p").textContent="उत्तर अन्तिममा जाँचिनेछ। यो छोटो अभ्यास परीक्षा हो।";
   const mockHeading=root.querySelector("#dhaMock .muted");if(mockHeading)mockHeading.textContent=dhaMockBank.length+" प्रश्न • "+dhaMockBank.length+" मिनेट • प्रत्येक प्रश्न १ अंक";
   const guideHost=root.querySelector("#dhaStudyGuide");
   if(guideHost){
    const guide={title:"DHA Dental Hygienist • Complete Study Guide",notes:notes.map(n=>({title:n[0],en:n[1],ne:n[2]})),points:competencyTopics.map(t=>({title:t[0],en:t[2],ne:t[3]}))};
  if(window.DHPNStudyGuide)guideHost.innerHTML=window.DHPNStudyGuide.render(guide);
    else guideHost.innerHTML=notes.map(n=>'<article class="note"><h3>'+n[0]+'</h3><p>'+n[1]+'</p><p class="np">'+n[2]+'</p></article>').join("");
   }
   const detail=root.querySelector("#dhaTopicDetail");if(detail)detail.classList.add("hidden");
   const status=root.querySelector("#dhaCount");if(status)status.textContent="1 / "+practiceQuestions.length;
   if(root.querySelector("#dhaQuestion"))drawPractice();
  }catch(err){
   console.error("Secure DHA content load failed",err);
   root.querySelectorAll(".dha-panel").forEach(p=>p.innerHTML='<div class="notice">DHA सामग्री सुरक्षित रूपमा लोड हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।</div>');
  }
 }

 root.innerHTML=`
 <button class="module-back" type="button" data-back-subjects>← सबै विषयहरूमा फर्कनुहोस्</button>
 <div class="exam-heading"><span class="track-icon">🌍</span><div><p class="eyebrow">DUBAI HEALTH AUTHORITY • ALLIED HEALTH</p><h2>DHA – Dental Hygienist</h2><p class="muted">CBT preparation • Exam code DEN5141</p></div></div>
 <div class="dha-facts"><div><b>150</b><small>Questions</small></div><div><b>3 Hours</b><small>Official duration</small></div><div><b>55%</b><small>Official pass score</small></div><div><b>MCQ</b><small>Exam format</small></div></div>
 <div class="notice"><b>महत्त्वपूर्ण:</b><p>यो अभ्यास मोड्युल हो। तलको १० प्रश्नको mock test वास्तविक DHA को १५० प्रश्न/३ घण्टाको परीक्षा होइन। DHA ले परीक्षा ढाँचा वा पास अंक परिवर्तन गर्न सक्छ; आवेदनअघि हालको निर्देशिका जाँच्नुहोस्।</p></div>

 <section class="dha-competencies"><h3>१२ मुख्य अध्ययन क्षेत्र — विस्तृत विवरण</h3><p class="muted">कुनै विषय छान्नुहोस्। English notes, नेपाली व्याख्या र clinical point खुल्नेछ।</p><div class="topic-grid dha-topic-grid">${competencyTopics.map((t,i)=>`<button type="button" class="topic-card dha-topic-card" data-topic="${i}"><b>${t[0]}</b><small>${t[1]}</small><span>विस्तारमा पढ्नुहोस् →</span></button>`).join("")}</div><article id="dhaTopicDetail" class="dha-topic-detail hidden" aria-live="polite"></article></section>
 <div class="feature-grid dha-actions module-actions"><button class="feature-card" data-dha="notes"><span class="feature-icon">📘</span><b>Study Notes</b><small>१३ Notes</small></button><button class="feature-card" data-dha="practice"><span class="feature-icon">📝</span><b>MCQ Practice</b><small>५० अभ्यास प्रश्न</small></button><button class="feature-card" data-dha="mock"><span class="feature-icon">⏱️</span><b>Practice Mock</b><small>१० प्रश्न • १० मिनेट</small></button></div>
 <div id="dhaNotes" class="dha-panel hidden"><h3>Complete DHA Study Guide</h3><div id="dhaStudyGuide"></div></div>
 <div id="dhaPractice" class="dha-panel hidden"><div class="section-head"><h3>MCQ Practice</h3><span class="pill" id="dhaCount"></span></div><p class="muted">विषय छानेर अभ्यास गर्नुहोस् वा सबै प्रश्न एकैपटक अभ्यास गर्नुहोस्।</p><div class="dha-mcq-filters" id="dhaMcqFilters"></div><div id="dhaQuestion"></div></div>
 <div id="dhaMock" class="dha-panel hidden"><h3>DHA Practice Mock Test</h3><p class="muted">${dhaMockBank.length} प्रश्न • ${dhaMockBank.length} मिनेट • प्रत्येक प्रश्न १ अंक</p><div id="dhaMockIntro" class="notice"><p>उत्तर अन्तिममा जाँचिनेछ। यो छोटो अभ्यास परीक्षा हो।</p><button class="primary" id="dhaStart">Start Practice Test</button></div><div id="dhaMockArea"></div></div>
 <p class="disclaimer">Original educational practice material; not official DHA questions or a guarantee of exam content.</p>`;

 const dhaGuideHost=root.querySelector("#dhaStudyGuide");
 if(dhaGuideHost){
  const guide={title:"DHA Dental Hygienist • Complete Study Guide",notes:[],points:[]};
  if(window.DHPNStudyGuide) dhaGuideHost.innerHTML=window.DHPNStudyGuide.render(guide);
  else dhaGuideHost.innerHTML=notes.map(n=>"<article class=\"note\"><h3>"+n[0]+"</h3><p>"+n[1]+"</p><p class=\"np\">"+n[2]+"</p></article>").join("");
 }
 root.addEventListener("click",e=>{const card=e.target.closest("[data-topic]");if(card){const t=competencyTopics[Number(card.dataset.topic)],detail=$("#dhaTopicDetail");detail.innerHTML=`<div class="dha-detail-head"><div><p class="eyebrow">DHA CORE COMPETENCY</p><h3>${t[0]}</h3></div><button type="button" class="smallbtn" id="dhaCloseTopic">बन्द गर्नुहोस् ✕</button></div><p><b>${t[1]}</b></p><h4>English Study Notes</h4><ul>${t[2].split("; ").map(x=>`<li>${x}</li>`).join("")}</ul><h4>नेपाली व्याख्या</h4><p class="np">${t[3]}</p><div class="notice"><b>${t[4]}</b></div>`;detail.classList.remove("hidden");root.querySelectorAll("[data-topic]").forEach(x=>x.classList.toggle("active",x===card));detail.scrollIntoView({behavior:"smooth",block:"start"});return;}if(e.target.closest("#dhaCloseTopic")){$("#dhaTopicDetail").classList.add("hidden");root.querySelectorAll("[data-topic]").forEach(x=>x.classList.remove("active"));}});
 const $=s=>root.querySelector(s);
 function panel(n){root.querySelectorAll(".dha-panel").forEach(x=>x.classList.add("hidden"));$("#dha"+n[0].toUpperCase()+n.slice(1)).classList.remove("hidden");if(n==="practice"){setupTopicFilters();drawPractice()}}
 root.querySelectorAll("[data-dha]").forEach(b=>b.addEventListener("click",()=>panel(b.dataset.dha)));
 function drawPractice(){if(!practiceQuestions.length){$("#dhaQuestion").innerHTML='<div class="notice">DHA सामग्री लोड हुँदैछ…</div>';return;}const q=practiceQuestions[practice],a=answered[activeTopic+"-"+practice];$("#dhaCount").textContent=(practice+1)+" / "+practiceQuestions.length;$("#dhaQuestion").innerHTML=`<article class="question"><div class="qtop"><span>DHA STUDY • QUESTION ${practice+1}</span><span>${a===undefined?"Not answered":"Answered"}</span></div><h3>${q[0]}</h3><p class="translation">${q[1]}</p><div class="options">${q[2].map((o,i)=>`<button class="option ${a!==undefined&&i===q[3]?"correct":a===i?"wrong":""}" data-dha-answer="${i}" ${a!==undefined?"disabled":""}>${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>${a!==undefined?`<div class="feedback ${a===q[3]?"good":"bad"}"><b>${a===q[3]?"Correct!":"Correct answer: "+q[2][q[3]]}</b>${q[4]}<br><br>${q[5]}</div>`:""}<div class="nextrow"><button class="smallbtn" id="dhaPrev" ${practice===0?"disabled":""}>Previous</button><button class="smallbtn" id="dhaNext">${practice===practiceQuestions.length-1?"Restart":"Next question"}</button></div></article>`;
 root.querySelectorAll("[data-dha-answer]").forEach(b=>b.addEventListener("click",()=>{if(answered[activeTopic+"-"+practice]!==undefined)return;answered[activeTopic+"-"+practice]=Number(b.dataset.dhaAnswer);if(window.DHPNProgress?.recordMCQ)window.DHPNProgress.recordMCQ("DHA – Dental Hygienist",q,answered[activeTopic+"-"+practice]);drawPractice()}));
 $("#dhaPrev").addEventListener("click",()=>{practice=Math.max(0,practice-1);drawPractice()});$("#dhaNext").addEventListener("click",()=>{practice=practice===practiceQuestions.length-1?0:practice+1;drawPractice()});
 }
 function setupTopicFilters(){const names=["All",...competencyTopics.map(t=>t[0].replace(/^\\d+\\. /,""))];$("#dhaMcqFilters").innerHTML=names.map((n,i)=>`<button type="button" class="smallbtn ${i===0?"active":""}" data-mcq-topic="${i===0?"All":n}">${i===0?"सबै विषय":n}</button>`).join("");$("#dhaMcqFilters").addEventListener("click",e=>{const b=e.target.closest("[data-mcq-topic]");if(!b)return;activeTopic=b.dataset.mcqTopic;practiceQuestions=activeTopic==="All"?dhaPracticeBank:dhaPracticeTopicSets.filter(x=>x.topic===activeTopic).map(x=>x.q);practice=0;$("#dhaMcqFilters").querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b));drawPractice()})}

 function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
 $("#dhaStart").addEventListener("click",()=>{clearInterval(timer);mock=shuffle(dhaMockBank).slice(0,Math.min(100,dhaMockBank.length));mi=0;ma={};left=mock.length*60;$("#dhaMockIntro").classList.add("hidden");drawMock();timer=setInterval(()=>{left--;if(left<=0)finishMock();else{const t=$("#dhaTimer");if(t)t.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0")}},1000)});
 function drawMock(){if(mi>=mock.length){finishMock();return}const q=mock[mi];$("#dhaMockArea").innerHTML=`<div class="qtop"><span>QUESTION ${mi+1} / ${mock.length}</span><span class="timer" id="dhaTimer">${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}</span></div><article class="question"><h3>${q[0]}</h3><p class="translation">${q[1]}</p><div class="options">${q[2].map((o,i)=>`<button class="option ${ma[mi]!==undefined&&i===q[3]?"correct":ma[mi]===i&&i!==q[3]?"wrong":""}" data-dha-mock="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div><div class="nextrow"><span class="muted">Choose one answer</span><button class="smallbtn" id="dhaMockNext">Next</button></div></article>`;
 root.querySelectorAll("[data-dha-mock]").forEach(b=>b.addEventListener("click",()=>{ma[mi]=Number(b.dataset.dhaMock);root.querySelectorAll("[data-dha-mock]").forEach(x=>{x.classList.toggle("correct",Number(x.dataset.dhaMock)===q[3]);x.classList.toggle("wrong",Number(x.dataset.dhaMock)===ma[mi]&&ma[mi]!==q[3])})}));$("#dhaMockNext").addEventListener("click",()=>{mi++;drawMock()});
 }
 function finishMock(){if(!timer && $("#dhaMockArea").dataset.finished==="1")return;clearInterval(timer);timer=null;$("#dhaMockArea").dataset.finished="1";const score=mock.reduce((s,q,i)=>s+(ma[i]===q[3]?1:0),0);if(window.DHPNProgress?.recordMock)window.DHPNProgress.recordMock("DHA – Dental Hygienist",score,mock.length);$("#dhaMockArea").innerHTML=`<div class="result"><p>PRACTICE TEST COMPLETED</p><strong>${score}/${mock.length}</strong><b>${Math.round(score/mock.length*100)}%</b><p>यो १० प्रश्नको अभ्यास नतिजा हो, आधिकारिक DHA pass/fail होइन।</p><button class="primary" id="dhaReview">Review answers</button> <button class="secondary" id="dhaAgain">Try again</button></div><div id="dhaReviewList"></div>`;$("#dhaReview").addEventListener("click",()=>{$("#dhaReviewList").innerHTML=mock.map((q,i)=>`<article class="note"><h3>${i+1}. ${q[0]}</h3><p>Your answer: ${ma[i]===undefined?"Not answered":q[2][ma[i]]}</p><p><b>Correct: ${q[2][q[3]]}</b></p><p>${q[4]} ${q[5]}</p></article>`).join("")});$("#dhaAgain").addEventListener("click",()=>{$("#dhaMockArea").innerHTML="";$("#dhaMockArea").dataset.finished="0";$("#dhaMockIntro").classList.remove("hidden")})}

  window.addEventListener("dhpn-auth-changed",loadSecureDHA);\n loadSecureDHA();
})();