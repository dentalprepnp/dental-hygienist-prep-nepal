/* NHPC Dental Hygienist content is delivered only through the membership-gated database RPC. */
(() => {
 const secureHost=document.getElementById("nhpcMcqArea");
 if(!secureHost || secureHost.dataset.secureNhpcLoader==="1") return;
 secureHost.dataset.secureNhpcLoader="1";
 async function fetchSecureNHPC(){
  const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const client=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
  const {data:{session}}=await client.auth.getSession();
  if(!session){secureHost.innerHTML='<div class="notice">कृपया Login गर्नुहोस्। NHPC सामग्री पढ्न सक्रिय Free Trial वा Premium सदस्यता आवश्यक छ।</div>';return null;}
  const {data,error}=await client.rpc("get_learning_content_by_faculty",{p_faculty:"Dental Hygiene",p_subject:"NHPC Dental Hygienist",p_content_type:null});
  if(error)throw error;
  if(!data||!data.length){secureHost.innerHTML='<div class="notice">Free Trial समाप्त भएको छ वा Premium सदस्यता सक्रिय छैन। NHPC सामग्री पढ्न Membership / Premium लिनुहोस्।</div>';return null;}
  const bank=data.filter(r=>r.content_type==="mcq"||r.content_type==="mock").map(r=>{
   const d=r.content_data||{},q=[d.question||"",d.nepali_question||"",d.options||[],Number(d.answer_index)||0,d.explanation||"",d.nepali_explanation||""];
   if(d.clinical_example)q.push(d.clinical_example);
   return {topic:d.topic||"अन्य",q};
  });
  const grouped=new Map();
  data.filter(r=>r.content_type==="note").forEach(r=>{
   const d=r.content_data||{},topic=d.topic||"अन्य";
   if(!grouped.has(topic))grouped.set(topic,[]);
   grouped.get(topic).push([d.title||"",d.english||"",d.nepali||"",d.exam_focus||""]);
  });
  return {bank,nhpcNotes:[...grouped.entries()]};
 }
 function startSecureNHPC(){
  fetchSecureNHPC().then(data=>{
   if(!data)return;
   secureHost.dataset.secureNhpcInitialized="1";
   initializeNHPC(data);
  }).catch(err=>{
   console.error("Secure NHPC content load failed",err);
   secureHost.innerHTML='<div class="notice">NHPC सामग्री सुरक्षित रूपमा लोड हुन सकेन। कृपया पुनः प्रयास गर्नुहोस्।</div>';
  });
 }
 function initializeNHPC({bank,nhpcNotes}){
 // Map each question to the subject-wise marks in NHPC's 2023 second-revision syllabus.
 const assignBlueprintSubject=item=>{
  const t=item.topic,stem=String(item.q?.[0]||"");
  if(t==="Human Anatomy & Physiology")return "human";
  if(t==="Oral Anatomy & Physiology")return "oral";
  if(t==="Oral Pathology & Microbiology"||t==="Infection Prevention & Sterilization")return "path";
  if(t==="Dental Pharmacy & Pharmacology")return "pharm";
  if(t==="Basic Periodontology I")return "bpi";
  if(t==="Basic Periodontology II")return "bpii";
  if(t==="Dental Materials, Instruments & Assisting")return "materials";
  if(t==="Dental Radiography & Photography")return "radiography";
  if(t==="Basic Medical Procedure & First Aid"||t==="Medical Emergencies & First Aid")return "basicMedical";
  if(t==="Epidemiology & Community Diagnosis")return "epidemiology";
  if(t==="Food & Nutrition")return "nutrition";
  if(t==="Dental Public Health and Jurisprudence"){
   if(/herd protection|surveillance/i.test(stem))return "epidemiology";
   if(/school oral.health programme|community participation|primary aim of oral health education|example of health promotion/i.test(stem))return "healthEducation";
   if(/micro.plan|referral record|appointment register|equipment maintenance|stock rotation|FEFO|emergency contact|HMIS|stock management|supervision|sterilizer performance|sterilisation cycle|sterilization cycle|confidential|clinical record|patient refuses|informed consent|scope of practice|professional negligence|clinical incident|delegat/i.test(stem))return "officeManagement";
   return "dentalPublicHealth";
  }
  if(t==="Health, Environment and Health Education"){
   if(/water|latrine|food hygiene|clinical waste|used needles|ventilation|mosquito|vector|sanitation|waste|blood spill|surface|cross.contamination/i.test(stem))return "environmentalHealth";
   return "healthEducation";
  }
  return "supplemental";
 };
 // Remove exact duplicate stems before dividing the learning pools.
 const uniqueQuestionMap=new Map();
 bank.forEach(item=>{
  const stem=String(item.q?.[0]||"").trim().toLocaleLowerCase().replace(/\s+/g," ");
  if(stem&&!uniqueQuestionMap.has(stem))uniqueQuestionMap.set(stem,item);
 });
 bank.splice(0,bank.length,...uniqueQuestionMap.values());
 bank.forEach(item=>{item.examBlueprintSubject=assignBlueprintSubject(item);});

 // Keep a separate mock pool large enough for the 150-question syllabus blueprint.
 const blueprintMockMinimums={human:8,oral:7,path:8,pharm:7,bpi:18,bpii:20,materials:12,radiography:10,basicMedical:8,dentalPublicHealth:22,healthEducation:5,epidemiology:10,officeManagement:7,environmentalHealth:5,nutrition:3};
 const blueprintGroups=new Map();
 bank.forEach(item=>{
  const key=item.examBlueprintSubject||"supplemental";
  if(!blueprintGroups.has(key))blueprintGroups.set(key,[]);
  blueprintGroups.get(key).push(item);
 });
 const mcqBank=[],mockBank=[];
 blueprintGroups.forEach((items,key)=>{
  const mockCount=Math.min(Math.max(0,items.length-1),Math.max(Math.floor(items.length/2),blueprintMockMinimums[key]||0));
  items.forEach((item,index)=>{
   const goesToMock=Math.floor((index+1)*mockCount/items.length)>Math.floor(index*mockCount/items.length);
   (goesToMock?mockBank:mcqBank).push(item);
  });
 });
 const setNHPCFocused=focused=>{
  const view=document.getElementById("nhpcView");
  if(!view)return;
  [".notice","h3",".topic-grid",".module-actions",".nhpc-progress-panel",".disclaimer"].forEach(selector=>{
   view.querySelectorAll(":scope > "+selector).forEach(el=>{
    if(focused)el.style.setProperty("display","none","important");
    else el.style.removeProperty("display");
   });
  });
 };
 const root=document.getElementById("nhpcMcqArea");
 if(!root) return;
 let topic="सबै विषय",index=0,answers={};
 const topics=["सबै विषय","Human Anatomy & Physiology","Oral Anatomy & Physiology","Oral Pathology & Microbiology","Dental Pharmacy & Pharmacology","Basic Periodontology I","Basic Periodontology II","Dental Materials, Instruments & Assisting","Dental Radiography & Photography","Basic Medical Procedure & First Aid","Dental Public Health and Jurisprudence","Health, Environment and Health Education","Epidemiology & Community Diagnosis","Food & Nutrition","Infection Prevention & Sterilization","Medical Emergencies & First Aid"];
 const BOOKMARK_KEY="dhpn-nhpc-bookmarks";
 const readBookmarks=()=>{try{return JSON.parse(localStorage.getItem(BOOKMARK_KEY)||"[]")}catch(e){return []}};
 const writeBookmarks=rows=>{localStorage.setItem(BOOKMARK_KEY,JSON.stringify([...new Set(rows)]));window.dispatchEvent(new CustomEvent("dhpn:data-changed"));};
 let practiceMode="all",searchQuery="";
 const questionKey=item=>(item.topic||"अन्य")+"::"+item.q[0];
 const latestWrongKeys=()=>{
  let rows=[];try{rows=JSON.parse(localStorage.getItem("dhpn-mcq-history")||"[]")}catch(e){}
  const latest=new Map();
  rows.filter(r=>/nhpc/i.test(r.module||"")&&r.questionKey).forEach(r=>latest.set(r.questionKey,r));
  return [...latest.entries()].filter(([,r])=>!r.isCorrect).map(([key])=>key);
 };
 const filtered=()=>{
  let list=topic==="सबै विषय"?mcqBank:mcqBank.filter(x=>x.topic===topic);
  if(practiceMode==="wrong"){const keys=new Set(latestWrongKeys());list=list.filter(x=>keys.has(questionKey(x)));}
  if(practiceMode==="saved"){const keys=new Set(readBookmarks());list=list.filter(x=>keys.has(questionKey(x)));}
  if(searchQuery){const needle=searchQuery.toLocaleLowerCase();list=list.filter(item=>[item.topic,...item.q].filter(Boolean).join(" ").toLocaleLowerCase().includes(needle));}
  return list;
 };
 function finishPractice(list){
  const checked=list.filter(item=>answers[questionKey(item)]!==undefined);
  const correct=checked.filter(item=>answers[questionKey(item)]===item.q[3]).length;
  const wrong=checked.length-correct,unanswered=list.length-checked.length;
  root.innerHTML='<div class="revision-panel"><p class="eyebrow">NHPC MCQ PRACTICE • ANSWER REVIEW</p><h3>अभ्यासको उत्तर समीक्षा</h3><div class="revision-score">'+correct+' / '+list.length+'</div><p class="revision-summary">सही: '+correct+' • गलत: '+wrong+' • उत्तर नदिएको: '+unanswered+'</p><div class="revision-review">'+list.map((item,i)=>{const key=questionKey(item),chosen=answers[key],isCorrect=chosen===item.q[3],status=chosen===undefined?'review-unanswered':isCorrect?'review-correct':'review-wrong';return '<article class="answer-review '+status+'"><b>'+(i+1)+'. '+escapeRevisionText(item.q[0])+'</b><p>तपाईंको उत्तर: '+(chosen===undefined?'उत्तर नदिएको':escapeRevisionText(item.q[2][chosen]))+'</p><p><b>सही उत्तर: '+escapeRevisionText(item.q[2][item.q[3]])+'</b></p><p>'+escapeRevisionText(item.q[4]||'')+'</p><p>'+escapeRevisionText(item.q[5]||'')+'</p>'+(item.q[6]?'<p><b>Clinical example:</b> '+escapeRevisionText(item.q[6])+'</p>':'')+'<span class="pill">'+(chosen===undefined?'उत्तर छैन':isCorrect?'सही ✓':'गलत ✗')+'</span></article>';}).join('')+'</div><button type="button" class="smallbtn" id="nhpcReviewBack">MCQ अभ्यासमा फर्कनुहोस्</button></div>';
  root.querySelector("#nhpcReviewBack")?.addEventListener("click",show);
 }
 function render(){
  const list=filtered(),item=list[index];
  const wrongButton=root.querySelector('[data-practice-mode="wrong"]'),savedButton=root.querySelector('[data-practice-mode="saved"]');
  if(wrongButton)wrongButton.textContent="गलत उत्तर अभ्यास ("+latestWrongKeys().length+")";
  if(savedButton)savedButton.textContent="Bookmark ("+readBookmarks().length+")";
  if(!item){root.querySelector("#nhpcMcqCount").textContent="0 / 0";const message=searchQuery?"यो शब्दसँग मिल्ने प्रश्न भेटिएन। अर्को शब्द खोज्नुहोस्।":practiceMode==="wrong"?"अहिलेसम्म गलत उत्तर छैन।":practiceMode==="saved"?"अहिलेसम्म Bookmark गरिएको प्रश्न छैन।":"यस विषयमा प्रश्न उपलब्ध छैन।";root.querySelector("#nhpcQuestion").innerHTML=`<div class="notice"><b>${message}</b><p>खोज शब्द हटाएर वा सबै प्रश्नमा फर्किएर फेरि प्रयास गर्नुहोस्।</p><button type="button" class="smallbtn" id="nhpcReturnAll">सबै प्रश्न अभ्यास गर्नुहोस्</button></div>`;root.querySelector("#nhpcReturnAll")?.addEventListener("click",()=>{practiceMode="all";topic="सबै विषय";searchQuery="";index=0;const input=root.querySelector("#nhpcSearch");if(input)input.value="";root.querySelectorAll("[data-topic]").forEach(x=>x.classList.toggle("active",x.dataset.topic==="सबै विषय"));updateModeButtons();render()});return;}
  const q=item.q,key=questionKey(item),chosen=answers[key],saved=readBookmarks().includes(key);
  root.querySelector("#nhpcMcqCount").textContent=(index+1)+" / "+list.length;
  root.querySelector("#nhpcQuestion").innerHTML=`<article class="question"><div class="qtop"><span>NHPC PRACTICE • ${item.topic}</span><span>${chosen===undefined?"Not answered":"Answered"}</span></div><h3>${q[0]}</h3><p class="translation">${q[1]}</p><div class="nextrow"><button type="button" class="smallbtn" id="nhpcBookmark">${saved?"★ Bookmark हटाउनुहोस्":"☆ Bookmark गर्नुहोस्"}</button><span class="muted">${saved?"Saved":" "} </span></div><div class="options">${q[2].map((o,i)=>`<button class="option ${chosen!==undefined&&i===q[3]?"correct":chosen===i?"wrong":""}" data-answer="${i}" ${chosen!==undefined?"disabled":""}>${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>${chosen!==undefined?`<div class="feedback ${chosen===q[3]?"good":"bad"}"><b>${chosen===q[3]?"सही उत्तर!":"सही उत्तर: "+q[2][q[3]]}</b><p>${q[4]}</p><p>${q[5]}</p>${q[6]?`<p><b>Clinical example:</b> ${q[6]}</p>`:""}</div>`:""}<div class="nextrow"><button class="smallbtn" id="nhpcPrev" ${index===0?"disabled":""}>अघिल्लो</button><button class="smallbtn" id="nhpcNext">${index===list.length-1?"अन्तिम समीक्षा":"अर्को प्रश्न"}</button></div></article>`;
  root.querySelector("#nhpcBookmark").addEventListener("click",()=>{const rows=readBookmarks();writeBookmarks(saved?rows.filter(x=>x!==key):[...rows,key]);render()});
  root.querySelectorAll("[data-answer]").forEach(b=>b.addEventListener("click",()=>{if(answers[key]!==undefined)return;answers[key]=Number(b.dataset.answer);window.DHPNProgress?.recordNHPCQuestion?.(item,answers[key]);render()}));
  root.querySelector("#nhpcPrev").addEventListener("click",()=>{index=Math.max(0,index-1);render()});
  root.querySelector("#nhpcNext").addEventListener("click",()=>{if(index===list.length-1){finishPractice(list);return;}index++;render()});
 }
 function startRevisionTest(){
  const keys=new Set(latestWrongKeys());
  let pool=mcqBank.filter(item=>keys.has(questionKey(item)));
  if(!pool.length){
   root.innerHTML='<div class="revision-panel"><h3>🎉 अहिले गलत उत्तर बाँकी छैन</h3><p>नयाँ MCQ अभ्यास गर्नुहोस्। गलत उत्तर आएपछि यहाँ Revision Test तयार हुनेछ।</p><button type="button" class="smallbtn" id="revisionBack">MCQ अभ्यासमा फर्कनुहोस्</button></div>';
   root.querySelector("#revisionBack").addEventListener("click",show);return;
  }
  pool=pool.sort(()=>Math.random()-.5).slice(0,20);
  let pos=0,score=0,answers=[],selected=null;
  function finish(){
   const missed=answers.filter(x=>!x.correct);
   root.innerHTML='<div class="revision-panel"><p class="eyebrow">NHPC REVISION RESULT</p><h3>Revision Test पूरा भयो</h3><div class="revision-score">'+score+' / '+pool.length+'</div><p class="revision-summary">सही उत्तर: '+score+' • फेरि पढ्नुपर्ने: '+missed.length+'</p><div class="revision-review">'+(missed.length?missed.map(x=>'<article><b>'+escapeRevisionText(x.item.q[0])+'</b><p>सही उत्तर: '+escapeRevisionText(x.item.q[2][x.item.q[3]])+'</p></article>').join(""):'<p>उत्कृष्ट! यस टेस्टका सबै प्रश्न सही भए।</p>')+'</div><div class="nextrow"><button type="button" class="smallbtn" id="revisionAgain">बाँकी गलत प्रश्न फेरि टेस्ट</button><button type="button" class="smallbtn" id="revisionBack">MCQ अभ्यासमा फर्कनुहोस्</button></div></div>';
   root.querySelector("#revisionAgain").addEventListener("click",startRevisionTest);
   root.querySelector("#revisionBack").addEventListener("click",show);
  }
  function draw(){
   if(pos>=pool.length){finish();return;}
   const item=pool[pos],q=item.q;
   root.innerHTML='<div class="revision-panel"><div class="section-head"><div><p class="eyebrow">NHPC REVISION TEST</p><h3>पहिले गलत भएका प्रश्न</h3></div><span class="pill">'+(pos+1)+' / '+pool.length+'</span></div><div class="revision-progress"><i style="width:'+Math.round(pos/pool.length*100)+'%"></i></div><p class="muted">प्रश्न '+(pos+1)+' • '+escapeRevisionText(item.topic)+'</p><h3>'+escapeRevisionText(q[0])+'</h3><p class="translation">'+escapeRevisionText(q[1]||"")+'</p><div class="options">'+q[2].map((option,i)=>'<button type="button" class="option" data-revision-answer="'+i+'" '+(selected!==null?'disabled':'')+'>'+String.fromCharCode(65+i)+'. '+escapeRevisionText(option)+'</button>').join("")+'</div>'+(selected!==null?'<div class="feedback '+(selected===q[3]?'good':'bad')+'"><b>'+(selected===q[3]?'सही उत्तर!':'सही उत्तर: '+escapeRevisionText(q[2][q[3]]))+'</b><p>'+escapeRevisionText(q[4]||"")+'</p><p>'+escapeRevisionText(q[5]||"")+'</p></div><button type="button" class="smallbtn" id="revisionNext">'+(pos===pool.length-1?'नतिजा हेर्नुहोस्':'अर्को प्रश्न')+'</button>':'<p class="muted">एउटा उत्तर छान्नुहोस्। उत्तर दिएपछि व्याख्या देखिन्छ।</p>')+'</div>';
   root.querySelectorAll("[data-revision-answer]").forEach(button=>button.addEventListener("click",()=>{
    if(selected!==null)return;
    selected=Number(button.dataset.revisionAnswer);
    const correct=selected===q[3];if(correct)score++;
    answers.push({item,correct});
    window.DHPNProgress?.recordNHPCQuestion?.(item,selected);
    draw();
   }));
   root.querySelector("#revisionNext")?.addEventListener("click",()=>{pos++;selected=null;draw()});
  }
  draw();
 }
 function escapeRevisionText(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
 function updateModeButtons(){root.querySelectorAll("[data-practice-mode]").forEach(b=>b.classList.toggle("active",b.dataset.practiceMode===practiceMode));}
 function startDailyQuiz(){
  const today=new Date().toLocaleDateString("en-CA"),storageKey="dhpn-nhpc-daily-quiz";
  let history={};try{history=JSON.parse(localStorage.getItem(storageKey)||"{}")}catch(e){}
  const keyOf=item=>questionKey(item),pool=[...new Map(mcqBank.map(item=>[keyOf(item),item])).values()];
  if(pool.length<10){root.innerHTML='<div class="revision-panel"><h3>Daily Quiz</h3><p>दैनिक १० प्रश्नका लागि पर्याप्त MCQ छैन।</p><button class="smallbtn" id="dailyBack">MCQ मा फर्कनुहोस्</button></div>';root.querySelector("#dailyBack").addEventListener("click",show);return;}
  if(!Array.isArray(history[today])){
   const used=new Set(Object.entries(history).filter(([day])=>day!==today).flatMap(([,keys])=>Array.isArray(keys)?keys:[]));
   let fresh=pool.filter(item=>!used.has(keyOf(item)));
   if(fresh.length<10){history={};fresh=pool;}
   const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
   fresh.sort((a,b)=>hash(today+"|"+keyOf(a))-hash(today+"|"+keyOf(b)));
   history[today]=fresh.slice(0,10).map(keyOf);try{localStorage.setItem(storageKey,JSON.stringify(history))}catch(e){}
  }
  const byKey=new Map(pool.map(item=>[keyOf(item),item]));
  const questions=history[today].map(k=>byKey.get(k)).filter(Boolean);
  let pos=0,selected=null,answers=[];
  function finish(){
   const score=answers.filter(a=>a.correct).length;
   root.innerHTML='<div class="revision-panel"><p class="eyebrow">DAILY 10 MCQ • '+today+'</p><h3>आजको Daily Quiz पूरा भयो!</h3><div class="revision-score">'+score+' / 10</div><p class="revision-summary">सही: '+score+' • गलत: '+(10-score)+'</p><button type="button" class="smallbtn" id="dailyReview">सबै उत्तर समीक्षा गर्नुहोस्</button> <button type="button" class="smallbtn" id="dailyBack">MCQ मा फर्कनुहोस्</button><div id="dailyReviewList" class="revision-review"></div></div>';
   root.querySelector("#dailyReview").addEventListener("click",()=>{root.querySelector("#dailyReviewList").innerHTML=answers.map((a,i)=>'<article class="answer-review '+(a.correct?"review-correct":"review-wrong")+'"><b>'+(i+1)+'. '+escapeRevisionText(a.item.q[0])+'</b><p>तपाईंको उत्तर: '+escapeRevisionText(a.item.q[2][a.answer])+'</p><p><b>सही उत्तर: '+escapeRevisionText(a.item.q[2][a.item.q[3]])+'</b></p><p>'+escapeRevisionText(a.item.q[4]||"")+'</p><p>'+escapeRevisionText(a.item.q[5]||"")+'</p><span class="pill">'+(a.correct?"सही ✓":"गलत ✗")+'</span></article>').join("")});
   root.querySelector("#dailyBack").addEventListener("click",show);
  }
  function draw(){
   if(pos>=10){finish();return;}const item=questions[pos],q=item.q;
   root.innerHTML='<div class="revision-panel"><div class="section-head"><div><p class="eyebrow">DAILY 10 MCQ • '+today+'</p><h3>दैनिक अभ्यास</h3></div><span class="pill">'+(pos+1)+' / 10</span></div><div class="revision-progress"><i style="width:'+Math.round(pos/10*100)+'%"></i></div><p class="muted">'+escapeRevisionText(item.topic)+'</p><h3>'+escapeRevisionText(q[0])+'</h3><p class="translation">'+escapeRevisionText(q[1]||"")+'</p><div class="options">'+q[2].map((option,i)=>'<button type="button" class="option" data-daily-answer="'+i+'" '+(selected!==null?'disabled':'')+'>'+String.fromCharCode(65+i)+'. '+escapeRevisionText(option)+'</button>').join("")+'</div>'+(selected!==null?'<div class="feedback '+(selected===q[3]?'good':'bad')+'"><b>'+(selected===q[3]?'सही उत्तर!':'सही उत्तर: '+escapeRevisionText(q[2][q[3]]))+'</b><p>'+escapeRevisionText(q[4]||"")+'</p><p>'+escapeRevisionText(q[5]||"")+'</p></div><button type="button" class="smallbtn" id="dailyNext">'+(pos===9?'नतिजा हेर्नुहोस्':'अर्को प्रश्न')+'</button>':'<p class="muted">उत्तर छानेपछि सही उत्तर र व्याख्या देखिन्छ।</p>')+'</div>';
   root.querySelectorAll("[data-daily-answer]").forEach(b=>b.addEventListener("click",()=>{if(selected!==null)return;selected=Number(b.dataset.dailyAnswer);const correct=selected===q[3];answers.push({item,answer:selected,correct});window.DHPNProgress?.recordNHPCQuestion?.(item,selected);draw()}));
   root.querySelector("#dailyNext")?.addEventListener("click",()=>{pos++;selected=null;draw()});
  }draw();
 }
 function show(){
  root.innerHTML=`<div class="section-head"><div><p class="eyebrow">NHPC QUESTION BANK</p><h3>विषयगत MCQ अभ्यास</h3></div><span class="pill">${mcqBank.length} Questions</span></div><p class="muted">गलत भएका प्रश्न फेरि अभ्यास गर्नुहोस् र महत्त्वपूर्ण प्रश्न Bookmark गरेर राख्नुहोस्। उत्तर छानेपछि सही उत्तर र व्याख्या देखिन्छ।</p><div class="nextrow" style="flex-wrap:wrap;margin:12px 0"><button type="button" class="smallbtn revision-launch" id="startDailyQuiz">📅 Daily 10 MCQ</button><button type="button" class="smallbtn revision-launch" id="startRevisionTest">📝 Revision Test (${latestWrongKeys().length})</button><button type="button" class="smallbtn active" data-practice-mode="all">सबै प्रश्न</button><button type="button" class="smallbtn" data-practice-mode="wrong">गलत उत्तर अभ्यास (${latestWrongKeys().length})</button><button type="button" class="smallbtn" data-practice-mode="saved">Bookmark (${readBookmarks().length})</button></div><div class="nextrow" style="gap:8px;margin:12px 0"><input id="nhpcSearch" type="search" placeholder="प्रश्न, नेपाली अर्थ वा विकल्प खोज्नुहोस्..." aria-label="Search NHPC questions" style="flex:1;min-width:0;padding:12px;border:1px solid var(--line,#d1d5db);border-radius:10px;background:var(--card,#fff);color:inherit"><button type="button" class="smallbtn" id="nhpcClearSearch">हटाउनुहोस्</button></div><div class="dha-mcq-filters" id="nhpcFilters">${topics.map((t,i)=>`<button type="button" class="smallbtn ${i===0?"active":""}" data-topic="${t}">${i===0?"सबै विषय":t}</button>`).join("")}</div><div class="section-head"><span class="pill" id="nhpcMcqCount"></span></div><div id="nhpcQuestion"></div>`;
  root.querySelector("#nhpcSearch").addEventListener("input",e=>{searchQuery=e.target.value.trim();index=0;render()});
  root.querySelector("#nhpcClearSearch").addEventListener("click",()=>{searchQuery="";root.querySelector("#nhpcSearch").value="";index=0;render()});
  root.querySelector("#startDailyQuiz").addEventListener("click",startDailyQuiz);
  root.querySelector("#startRevisionTest").addEventListener("click",startRevisionTest);
  root.querySelectorAll("[data-practice-mode]").forEach(b=>b.addEventListener("click",()=>{practiceMode=b.dataset.practiceMode;topic="सबै विषय";searchQuery="";root.querySelector("#nhpcSearch").value="";index=0;root.querySelectorAll("[data-topic]").forEach(x=>x.classList.toggle("active",x.dataset.topic==="सबै विषय"));updateModeButtons();render()}));
  root.querySelector("#nhpcFilters").addEventListener("click",e=>{const b=e.target.closest("[data-topic]");if(!b)return;topic=b.dataset.topic;searchQuery="";root.querySelector("#nhpcSearch").value="";index=0;root.querySelectorAll("[data-topic]").forEach(x=>x.classList.toggle("active",x===b));render()});
  render();
 }
 document.getElementById("nhpcStartMcq")?.addEventListener("click",()=>{setNHPCFocused(true);root.classList.remove("hidden");document.getElementById("nhpcCloseMcq")?.classList.remove("hidden");show();root.scrollIntoView({behavior:"smooth",block:"start"})});
 document.getElementById("nhpcCloseMcq")?.addEventListener("click",()=>{root.classList.add("hidden");setNHPCFocused(false);document.getElementById("nhpcCloseMcq")?.classList.add("hidden")});


 // NHPC detailed bilingual study notes: independent learning resource.
const noteOrder=nhpcNotes.map(t=>t[0]);
 nhpcNotes.sort((a,b)=>noteOrder.indexOf(a[0])-noteOrder.indexOf(b[0]));
 for(let i=nhpcNotes.length-1;i>=0;i--){if(!nhpcNotes[i])nhpcNotes.splice(i,1);}



(()=>{const st=document.createElement("style");st.textContent=".nhpc-study-block{background:var(--white,#fff);border:1px solid var(--line,#dce6ed);border-radius:14px;padding:14px;margin:12px 0}.nhpc-study-block h3{margin:0 0 10px}.nhpc-study-block ul{padding-left:22px;margin:8px 0}.nhpc-study-block li{margin:7px 0;line-height:1.55}.nhpc-flow{display:grid;grid-template-columns:1fr;gap:6px;max-width:420px;margin:10px auto;text-align:center}.nhpc-flow span{background:#eaf5fb;border:1px solid #cfe4ef;border-radius:10px;padding:10px;font-weight:700}.nhpc-flow b{color:#28734f}";document.head.appendChild(st);})();
 const notesRoot=document.getElementById("nhpcNotesArea");
 function renderNhpcNotes(){
 setNHPCFocused(true);notesRoot.classList.remove("hidden");document.getElementById("nhpcCloseNotes")?.classList.remove("hidden");
 notesRoot.innerHTML='<h3>NHPC Dental Hygiene Notes</h3><input id="nhpcNotesSearch" type="search" placeholder="Notes खोज्नुहोस्"><div id="nhpcNotesFilters"></div><div id="nhpcNotesContent"></div>';
 const filters=notesRoot.querySelector("#nhpcNotesFilters"),content=notesRoot.querySelector("#nhpcNotesContent"),search=notesRoot.querySelector("#nhpcNotesSearch");
 const render=(items,title)=>{content.innerHTML='<h3>'+title+'</h3>'+items.map(n=>'<article class="nhpc-study-block"><h4>'+n[0]+'</h4><p>'+n[1]+'</p><p class="np">'+n[2]+'</p><p><b>Exam focus:</b> '+n[3]+'</p></article>').join("");};
 nhpcNotes.forEach(t=>{const button=document.createElement("button");button.type="button";button.className="smallbtn";button.dataset.notesTopic=t[0];button.textContent=t[0];button.addEventListener("click",()=>render(t[1],t[0]));filters.appendChild(button);});
 search.addEventListener("input",()=>{const q=search.value.trim().toLowerCase(),found=[];nhpcNotes.forEach(t=>t[1].forEach(n=>{if((t[0]+" "+n.join(" ")).toLowerCase().includes(q))found.push(n);}));render(found,q?"Search results":"All notes");});
 render(nhpcNotes[0][1],nhpcNotes[0][0]);notesRoot.scrollIntoView({behavior:"smooth",block:"start"});
}
document.getElementById("nhpcStartNotes")?.addEventListener("click",renderNhpcNotes);
 document.getElementById("nhpcCloseNotes")?.addEventListener("click",()=>{notesRoot.classList.add("hidden");setNHPCFocused(false);document.getElementById("nhpcCloseNotes")?.classList.add("hidden")});
 // Public topic launcher used by the NHPC subject directory.
 window.DHPNOpenNHPCWeakTopic=function(topic){document.getElementById("nhpcStartMcq")?.click();topic="सबै विषय";practiceMode="all";root.querySelectorAll("[data-topic]").forEach(x=>x.classList.toggle("active",x.dataset.topic==="सबै विषय"));const input=document.getElementById("nhpcSearch");if(input){input.value=topic;input.dispatchEvent(new Event("input",{bubbles:true}));}const area=document.getElementById("nhpcMcqArea");requestAnimationFrame(()=>area?.scrollIntoView({behavior:"auto",block:"start"}));};
 window.DHPNOpenNHPCStudyTopic=function(topic,mode){
  const view=document.getElementById("nhpcView");
  if(!view)return;
  document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
  view.classList.remove("hidden");
  document.body.classList.add("study-screen-open");
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab==="nhpc"));
  window.scrollTo({top:0,left:0,behavior:"auto"});
  if(mode==="practice"){
   document.getElementById("nhpcStartMcq")?.click();
   const filter=[...document.querySelectorAll("#nhpcFilters [data-topic]")].find(b=>b.dataset.topic===topic);
   filter?.click();
  }else{
   document.getElementById("nhpcStartNotes")?.click();
   const noteTopicAliases={"Basic Periodontology II":"Basic Periodontology II","Basic Medical Procedure & First Aid":"Medical Emergencies & First Aid","Health, Environment and Health Education":"Health, Environment and Health Education"};const wantedNoteTopic=noteTopicAliases[topic]||topic;const filter=[...document.querySelectorAll("#nhpcNotesFilters [data-notes-topic]")].find(b=>b.dataset.notesTopic===wantedNoteTopic);
   filter?.click();
  }
  const area=mode==="practice"?document.getElementById("nhpcMcqArea"):document.getElementById("nhpcNotesArea");
  if(area){
   const switchButton=document.createElement("button");
   switchButton.type="button";switchButton.className="smallbtn";
   switchButton.textContent=mode==="practice"?"यसै विषयका Notes पढ्नुहोस्":"यसै विषयका MCQ अभ्यास गर्नुहोस्";
   switchButton.addEventListener("click",()=>window.DHPNOpenNHPCStudyTopic(topic,mode==="practice"?"notes":"practice"));
   area.prepend(switchButton);
  }
  requestAnimationFrame(()=>{area?.scrollIntoView({behavior:"auto",block:"start"});});
 };
 // NHPC student progress summary, based on locally saved mock-test attempts.
 function renderNhpcProgress(){
  const box=document.getElementById("nhpcProgress");if(!box)return;
  let rows=[];try{rows=JSON.parse(localStorage.getItem("dhpn-mock-history")||"[]")}catch(e){}
  rows=rows.filter(r=>/nhpc|pcl in dental hygiene/i.test(r.module||"")).sort((a,b)=>String(a.date||"").localeCompare(String(b.date||"")));
  const avg=rows.length?Math.round(rows.reduce((s,r)=>s+(Number(r.percent)||0),0)/rows.length):0,best=rows.length?Math.max(...rows.map(r=>Number(r.percent)||0)):0,last=rows.length?rows[rows.length-1]:null;
  const recent=rows.slice(-8).reverse();
  const topicTotals={};rows.forEach(r=>Object.entries(r.topicStats||{}).forEach(([name,v])=>{if(!topicTotals[name])topicTotals[name]={right:0,total:0};topicTotals[name].right+=Number(v.right)||0;topicTotals[name].total+=Number(v.total)||0;}));
  const weak=Object.entries(topicTotals).filter(([,v])=>v.total).sort((a,b)=>a[1].right/a[1].total-b[1].right/b[1].total).slice(0,4);
  box.innerHTML=`<div class="progress-mini-grid"><article><small>Mock Attempts</small><strong>${rows.length}</strong></article><article><small>Average Score</small><strong>${avg}%</strong></article><article><small>Best Score</small><strong>${best}%</strong></article></div>
  <p class="muted">${last?"पछिल्लो अभ्यास: "+(Number(last.score)||0)+"/"+last.total+" ("+(Number(last.percent)||0)+"%) • "+new Date(last.date).toLocaleDateString():"अहिलेसम्म NHPC Mock Test को नतिजा छैन। पहिलो परीक्षा दिएपछि यहाँ प्रगति देखिन्छ।"}</p>
  ${rows.length>1?`<div class="progress-history"><b>पछिल्ला Mock नतिजा</b>${recent.map((r,i)=>`<div style="display:flex;align-items:center;gap:9px;margin:8px 0"><span style="min-width:78px;font-size:12px">${new Date(r.date).toLocaleDateString()}</span><span style="flex:1;background:var(--line,#e5e7eb);height:9px;border-radius:20px;overflow:hidden"><i style="display:block;width:${Math.max(0,Math.min(100,Number(r.percent)||0))}%;height:100%;background:var(--primary,#0284c7);border-radius:20px"></i></span><b style="min-width:42px;text-align:right">${Number(r.percent)||0}%</b></div>`).join("")}</div>`:""}
  ${weak.length?`<div class="weak-topic-summary"><b>धेरै अभ्यास गर्नुपर्ने विषय</b>${weak.map(([name,v])=>`<p style="margin:6px 0">${name}: ${v.right}/${v.total} सही (${Math.round(v.right/v.total*100)}%)</p>`).join("")}</div>`:""}
  ${rows.length?`<details style="margin-top:10px"><summary>सबै Mock इतिहास हेर्नुहोस् (${rows.length})</summary>${rows.slice().reverse().map(r=>`<p style="padding:8px 0;border-bottom:1px solid var(--line,#e5e7eb)"><b>${r.subject||"सबै विषय"}</b> — ${r.score}/${r.total} (${r.percent}%)<br><small>${new Date(r.date).toLocaleString()}</small></p>`).join("")}</details>`:""}`;
 }
 window.addEventListener("dhpn:mock-history-updated",renderNhpcProgress);
 renderNhpcProgress();
 // NHPC mock options: 25/75 mixed practice, 50/100/150 syllabus-weighted tests, or the complete question bank.
 const mockRoot=document.getElementById("nhpcFullMock");
 let mockSet=[],mockAt=0,mockPicked={},mockClock=null,mockSeconds=3600,mockDone=false,mockTarget=50,mockSubjectFilter="सबै विषय";
 const shuffleItems=a=>[...a].sort(()=>Math.random()-.5);

 const blueprintPlans={
  50:{human:3,oral:2,path:3,pharm:2,bpi:6,bpii:7,materials:4,radiography:3,basicMedical:2,dentalPublicHealth:8,healthEducation:2,epidemiology:3,officeManagement:2,environmentalHealth:2,nutrition:1},
  100:{human:5,oral:5,path:5,pharm:5,bpi:12,bpii:13,materials:8,radiography:7,basicMedical:5,dentalPublicHealth:15,healthEducation:3,epidemiology:7,officeManagement:5,environmentalHealth:3,nutrition:2},
  150:{human:8,oral:7,path:8,pharm:7,bpi:18,bpii:20,materials:12,radiography:10,basicMedical:8,dentalPublicHealth:22,healthEducation:5,epidemiology:10,officeManagement:7,environmentalHealth:5,nutrition:3}
 };
 const buildBlueprintMock=size=>{
  const plan=blueprintPlans[size];if(!plan)return shuffleItems(mockBank).slice(0,size);
  const selected=[];
  Object.entries(plan).forEach(([subject,count])=>{
   const pool=mockBank.filter(item=>item.examBlueprintSubject===subject);
   if(pool.length<count)throw new Error("NHPC blueprint pool short: "+subject+" needs "+count+", has "+pool.length);
   selected.push(...pool.slice(0,count));
  });
  return shuffleItems(selected);
 };

 function openNhpcMock(){
  clearInterval(mockClock);mockClock=null;mockSubjectFilter="सबै विषय";
  setNHPCFocused(true);
  document.getElementById("nhpcView")?.classList.add("nhpc-focused-mode");
  mockRoot.classList.remove("hidden");document.getElementById("nhpcCloseMock")?.classList.remove("hidden");
  document.getElementById("nhpcMcqArea")?.classList.add("hidden");document.getElementById("nhpcCloseMcq")?.classList.add("hidden");
  const total=mockBank.length;
  mockRoot.innerHTML=`<div class="section-head"><div><p class="eyebrow">PCL IN DENTAL HYGIENE • NHPC</p><h3>Mock Test छान्नुहोस्</h3></div><span class="pill">${total} प्रश्न उपलब्ध</span></div>
   <div class="notice"><b>आफ्नो परीक्षा अभ्यास छान्नुहोस्</b><p>समग्र NHPC Mock मा syllabus weight र विषयगत marks अनुसार प्रश्न छानिन्छन्। कुनै एउटा विषय छानेर छुट्टै अभ्यास पनि गर्न सकिन्छ।</p></div>
   <label for="nhpcMockSubject"><b>विषय छान्नुहोस्</b></label><select id="nhpcMockSubject" style="width:100%;margin:8px 0 14px;padding:12px;border-radius:10px">${topics.map(t=>`<option value="${t}">${t}</option>`).join("")}</select>
   <div class="feature-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
    <button class="feature-card" data-mock-size="10"><b>Quick Test</b><strong>१० प्रश्न</strong><small>६० मिनेट</small></button>
    <button class="feature-card" data-mock-size="25"><b>Quick Mock</b><strong>२५ प्रश्न</strong><small>६० मिनेट</small></button>
    <button class="feature-card" data-mock-size="50"><b>Mini Mock</b><strong>५० प्रश्न</strong><small>६० मिनेट</small></button>
    <button class="feature-card" id="dhShowSets"><b>१०० प्रश्नका Sets</b><strong>\${dhSetCount} Sets</strong><small>प्रत्येक Set • १०० अंक</small></button>
    <button class="feature-card" id="dhShowMCQSets"><b>MCQ Practice Set</b><strong>\${dhMCQSetCount} Sets</strong><small>१०० प्रश्न • उत्तर अभ्यास</small></button>
    <button class="feature-card" data-mock-size="150"><b>Advanced Mock</b><strong>१५० प्रश्न</strong><small>६० मिनेट</small></button>
    <button class="feature-card" data-mock-size="all"><b>Full Mock Bank</b><strong>सबै Mock प्रश्न</strong><small>Mock Bank का सबै प्रश्न</small></button>
   </div><p class="muted">विषयगत Mock मा छानिएको विषयका प्रश्न मात्र आउँछन्। प्रश्न संख्या उपलब्ध प्रश्नअनुसार सीमित हुन सक्छ। यो अभ्यास योजना हो, NHPC को आधिकारिक परीक्षा समय/प्रश्न संख्याको दाबी होइन।</p>`;
  mockRoot.scrollIntoView({behavior:"smooth",block:"start"});
  mockRoot.querySelector("#dhShowMCQSets")?.addEventListener("click",()=>{
   let p=mockRoot.querySelector("#dhMCQSetsPanel");if(!p){p=document.createElement("section");p.id="dhMCQSetsPanel";p.className="notice";mockRoot.appendChild(p);}
   p.innerHTML="<h3>MCQ Practice का १०० प्रश्नका Sets</h3><p>प्रत्येक Set मा १०० प्रश्न। बीचमा रोकेपछि Continue गर्न सकिन्छ।</p><div class='nextrow' id='dhMCQSetButtons' style='flex-wrap:wrap'></div><button type='button' class='primary' id='dhMCQResume'>अधुरो Set Continue</button>";
   const bs=p.querySelector("#dhMCQSetButtons");for(let x=1;x<=dhMCQSetCount;x++){const b=document.createElement("button");b.type="button";b.className="smallbtn";b.textContent="Set "+x;b.onclick=()=>dhStart(x,"mcq");bs.appendChild(b);}p.querySelector("#dhMCQResume").onclick=()=>{if(!dhResume())alert("अधुरो Set भेटिएन।");};p.scrollIntoView({behavior:"smooth",block:"start"});
  });
  mockRoot.querySelector("#dhShowSets")?.addEventListener("click",()=>{
   let p=mockRoot.querySelector("#dhSetsPanel");if(!p){p=document.createElement("section");p.id="dhSetsPanel";p.className="notice";mockRoot.appendChild(p);}
   p.innerHTML="<h3>१०० प्रश्नका Sets</h3><p>प्रत्येक Set मा १०० प्रश्न = १०० अंक। बीचमा रोकिएमा Continue गरेर त्यही प्रश्नबाट पढ्न सकिन्छ।</p><div class='nextrow' id='dhSetButtons' style='flex-wrap:wrap'></div><button type='button' class='primary' id='dhResumeSet'>अधुरो Set Continue</button>";
   const bs=p.querySelector("#dhSetButtons");for(let x=1;x<=dhSetCount;x++){const b=document.createElement("button");b.type="button";b.className="smallbtn";b.textContent="Set "+x;b.onclick=()=>dhStart(x);bs.appendChild(b);}
   p.querySelector("#dhResumeSet").onclick=()=>{if(!dhResume())alert("अधुरो Set भेटिएन।");};p.scrollIntoView({behavior:"smooth",block:"start"});
  });
  mockRoot.querySelector("#nhpcMockSubject").addEventListener("change",e=>{mockSubjectFilter=e.target.value;});
  mockRoot.querySelectorAll("[data-mock-size]").forEach(b=>b.addEventListener("click",()=>{mockTarget=b.dataset.mockSize==="all"?"all":Number(b.dataset.mockSize);beginNhpcMock()}));
 }
 function beginNhpcMock(){
  clearInterval(mockClock);
  const mockTopicBlueprintMap={"Human Anatomy & Physiology":["human"],"Oral Anatomy & Physiology":["oral"],"Oral Pathology & Microbiology":["path"],"Infection Prevention & Sterilization":["path"],"Dental Pharmacy & Pharmacology":["pharm"],"Basic Periodontology I":["bpi"],"Basic Periodontology II":["bpii"],"Dental Materials, Instruments & Assisting":["materials"],"Dental Radiography & Photography":["radiography"],"Basic Medical Procedure & First Aid":["basicMedical"],"Medical Emergencies & First Aid":["basicMedical"],"Dental Public Health and Jurisprudence":["dentalPublicHealth","officeManagement"],"Health, Environment and Health Education":["healthEducation","environmentalHealth"],"Epidemiology & Community Diagnosis":["epidemiology"],"Food & Nutrition":["nutrition"]};
  const selectedBlueprints=mockTopicBlueprintMap[mockSubjectFilter]||[];
  const pool=mockSubjectFilter==="सबै विषय"?mockBank:mockBank.filter(item=>selectedBlueprints.includes(item.examBlueprintSubject));
  if(!pool.length){alert("यस विषयमा अहिले प्रश्न उपलब्ध छैन।");return;}
  if(mockTarget==="all")mockSet=shuffleItems(pool);
  else if(mockSubjectFilter==="सबै विषय"&&[50,100,150].includes(mockTarget))mockSet=buildBlueprintMock(mockTarget);
  else mockSet=shuffleItems(pool).slice(0,Math.min(Number(mockTarget),pool.length));
  mockAt=0;mockPicked={};mockSeconds=60*60;mockDone=false;drawNhpcMock();
  mockClock=setInterval(()=>{mockSeconds--;const t=mockRoot.querySelector("#nhpcFullTimer");if(t)t.textContent=fmtNhpcTime();if(mockSeconds<=0)finishNhpcMock(true)},1000);
 }
 function fmtNhpcTime(){return Math.floor(mockSeconds/60)+":"+String(mockSeconds%60).padStart(2,"0")}
 function drawNhpcMock(){
  const total=mockSet.length,item=mockSet[mockAt],q=item.q,selected=mockPicked[mockAt];
  mockRoot.innerHTML=`<div class="section-head"><div><p class="eyebrow">PCL DENTAL HYGIENE MOCK TEST</p><h3>प्रश्न ${mockAt+1} / ${total}</h3></div><span class="timer" id="nhpcFullTimer">${fmtNhpcTime()}</span></div>
   <div class="mock-progress"><span style="width:${Object.keys(mockPicked).length/total*100}%"></span></div>
   <div class="mock-nav" aria-label="Question navigation">${mockSet.map((_,i)=>`<button type="button" class="${i===mockAt?"current":""} ${mockPicked[i]!==undefined?"answered":""}" data-jump="${i}">${i+1}</button>`).join("")}</div>
   <article class="question"><div class="qtop"><span>${item.topic}</span><span>${selected===undefined?"उत्तर छान्नुहोस्":"उत्तर सुरक्षित भयो"}</span></div><h3>${q[0]}</h3><p class="translation">${q[1]}</p><div class="options">${q[2].map((o,i)=>`<button type="button" class="option ${selected===i?"selected":""}" data-full-answer="${i}">${String.fromCharCode(65+i)}. ${o}</button>`).join("")}</div>
   <div class="nextrow"><button class="smallbtn" id="nhpcFullPrev" ${mockAt===0?"disabled":""}>अघिल्लो</button><span class="muted">${Object.keys(mockPicked).length}/${total} उत्तर</span><button class="smallbtn" id="nhpcFullNext">${mockAt===total-1?"परीक्षा बुझाउनुहोस्":"अर्को"}</button></div></article>
   <div class="nextrow"><button class="secondary" id="nhpcFullSubmit">अहिले नै परीक्षा बुझाउनुहोस्</button></div>`;
  mockRoot.querySelectorAll("[data-full-answer]").forEach(b=>b.addEventListener("click",()=>{mockPicked[mockAt]=Number(b.dataset.fullAnswer);dhSave();drawNhpcMock()}));
  mockRoot.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>{mockAt=Number(b.dataset.jump);dhSave();drawNhpcMock()}));
  mockRoot.querySelector("#nhpcFullPrev").addEventListener("click",()=>{mockAt=Math.max(0,mockAt-1);dhSave();drawNhpcMock()});
  mockRoot.querySelector("#nhpcFullNext").addEventListener("click",()=>{if(mockAt===total-1)finishNhpcMock(false);else{mockAt++;dhSave();drawNhpcMock()}});
  mockRoot.querySelector("#nhpcFullSubmit").addEventListener("click",()=>{if(confirm("परीक्षा बुझाउने हो? बाँकी अनुत्तरित प्रश्न गलत मानिनेछन्।"))finishNhpcMock(false)});
 }
 function finishNhpcMock(auto){
  if(mockDone)return;mockDone=true;clearInterval(mockClock);mockClock=null;
  const total=mockSet.length,answered=Object.keys(mockPicked).length,score=mockSet.reduce((sum,item,i)=>sum+(mockPicked[i]===item.q[3]?1:0),0),wrong=answered-score,unanswered=total-answered,percent=Math.round(score/total*100),passed=percent>=50;
  try{localStorage.removeItem(dhKey);const k="dhpn-nhpc-set-results-v1",h=JSON.parse(localStorage.getItem(k)||"[]");h.unshift({setNo:dhSetNo,kind:dhSetKind,score,total,percent,passed,date:new Date().toISOString()});localStorage.setItem(k,JSON.stringify(h.slice(0,50)));}catch(e){}
  const topicStats={};mockSet.forEach((item,i)=>{const key=item.topic||"अन्य";if(!topicStats[key])topicStats[key]={total:0,wrong:0};topicStats[key].total++;if(mockPicked[i]!==item.q[3])topicStats[key].wrong++;});const savedTopicStats={};Object.entries(topicStats).forEach(([name,v])=>{savedTopicStats[name]={right:v.total-v.wrong,total:v.total};});window.DHPNProgress?.recordMock?.("NHPC - PCL in Dental Hygiene",score,total,{subject:mockSubjectFilter,topicStats:savedTopicStats});renderNhpcProgress();
  const weakTopics=Object.entries(topicStats).filter(([,v])=>v.wrong>0).sort((a,b)=>(b[1].wrong/b[1].total)-(a[1].wrong/a[1].total));
  mockRoot.innerHTML=`<div class="result"><p>${dhSetKind==="mcq"?"PCL DENTAL HYGIENE MCQ SET COMPLETED":"PCL IN DENTAL HYGIENE MOCK COMPLETED"}</p><strong>${score}/${total}</strong><b>${percent}%</b><p>${auto?"समय सकिएपछि परीक्षा स्वतः बुझाइयो।":"तपाईंको परीक्षा बुझाइयो।"} ${total-answered} प्रश्न अनुत्तरित थिए।</p><p><b>सही:</b> ${score} &nbsp; <b>गलत:</b> ${wrong} &nbsp; <b>अनुत्तरित:</b> ${unanswered}</p><h2>${passed?("🎉 Congratulations! तपाईं "+(dhSetKind==="mcq"?"MCQ Practice Set":"NHPC Dental Hygienist Mock Exam")+" मा उत्तीर्ण हुनुभयो।"):"अहिलेका लागि Fail — फेरि अभ्यास गरेर प्रयास गर्नुहोस्।"}</h2><p>Pass Mark: ५०% (${Math.ceil(total*0.5)} अंक) • तपाईंको नतिजा: ${passed?"PASS":"FAIL"}</p><h3>विषयगत नतिजा र सुधार गर्नुपर्ने क्षेत्र</h3><div>${Object.entries(topicStats).map(([name,v])=>`<p><b>${name}</b> — ${v.total-v.wrong}/${v.total} सही <span class="pill">${Math.round((v.total-v.wrong)/v.total*100)}%</span></p>`).join("")}</div><p><b>पहिले दोहोर्‍याएर पढ्नुहोस्:</b> ${weakTopics.length?weakTopics.slice(0,4).map(([name,v])=>name+" ("+v.wrong+" गलत)").join(" • "):"सबै उत्तर सही छन्!"}</p><section class="notice" style="margin:14px 0"><h3>तपाईंको व्यक्तिगत अभ्यास योजना</h3><p>सबैभन्दा कम अंक आएको विषयबाट सुरु गर्नुहोस्। तलको बटन थिच्दा त्यही विषयका MCQ मात्र देखिनेछन्।</p>${weakTopics.length?weakTopics.slice(0,4).map(([name,v])=>`<button type="button" class="smallbtn nhpc-weak-practice" data-weak-topic="${name}" style="margin:4px">${name} — ${v.wrong} गलत / ${v.total}</button>`).join(""):"<p>सबै उत्तर सही छन्। अब अर्को Mock Test दिएर अभ्यास जारी राख्नुहोस्।</p>"}</section><button class="primary" id="nhpcShowReview">उत्तर समीक्षा गर्नुहोस्</button> <button class="secondary" id="nhpcRetake">फेरि परीक्षा दिनुहोस्</button></div><div id="nhpcFullReview"></div>`;
  mockRoot.querySelectorAll(".nhpc-weak-practice").forEach(b=>b.addEventListener("click",()=>{const chosenTopic=b.dataset.weakTopic;document.getElementById("nhpcCloseMock")?.click();window.DHPNOpenNHPCWeakTopic?.(chosenTopic);}));
  mockRoot.querySelector("#nhpcShowReview").addEventListener("click",()=>{mockRoot.querySelector("#nhpcFullReview").innerHTML=mockSet.map((item,i)=>{const q=item.q,ans=mockPicked[i];return `<article class="note answer-review ${ans===q[3]?"review-correct":"review-wrong"}"><p class="eyebrow">${i+1}. ${item.topic}</p><h3>${q[0]}</h3><p class="translation">${q[1]}</p><p>तपाईंको उत्तर: <b>${ans===undefined?"उत्तर नदिएको":q[2][ans]}</b></p><p>सही उत्तर: <b>${q[2][q[3]]}</b></p><p>${q[4]}</p><p class="np">${q[5]}</p>${q[6]?`<p><b>Clinical example:</b> ${q[6]}</p>`:""}<span class="pill">${ans===q[3]?"सही ✓":"गलत / अनुत्तरित"}</span></article>`}).join("")});
  mockRoot.querySelector("#nhpcRetake").addEventListener("click",openNhpcMock);
 }
 // Numbered 100-question sets with autosave/resume.
 const dhKey="dhpn-nhpc-active-set-v1",dhSetCount=Math.floor(mockBank.length/100),dhMCQSetCount=Math.floor(mcqBank.length/100);let dhSetNo=1,dhSetKind="mock";
 const dhSave=()=>{if(mockDone||!mockSet.length)return;try{localStorage.setItem(dhKey,JSON.stringify({setNo:dhSetNo,kind:dhSetKind,questions:mockSet,picked:mockPicked,at:mockAt,seconds:mockSeconds}));}catch(e){}};
 const dhStart=(setNo,kind="mock")=>{const pool=kind==="mcq"?mcqBank:mockBank;const qset=shuffleItems(pool.slice((setNo-1)*100,setNo*100));if(qset.length!==100){alert("यो Set मा १०० प्रश्न उपलब्ध छैन।");return;}clearInterval(mockClock);dhSetNo=setNo;dhSetKind=kind;mockSet=qset;mockAt=0;mockPicked={};mockSeconds=3600;mockDone=false;mockSubjectFilter="सबै विषय";mockRoot.classList.remove("hidden");document.getElementById("nhpcCloseMock")?.classList.remove("hidden");setNHPCFocused(true);document.getElementById("nhpcView")?.classList.add("nhpc-focused-mode");dhSave();drawNhpcMock();mockClock=setInterval(()=>{mockSeconds--;const t=mockRoot.querySelector("#nhpcFullTimer");if(t)t.textContent=fmtNhpcTime();dhSave();if(mockSeconds<=0)finishNhpcMock(true)},1000);};
 const dhResume=()=>{let s;try{s=JSON.parse(localStorage.getItem(dhKey)||"null")}catch(e){}if(!s||!Array.isArray(s.questions)||!s.questions.length)return false;clearInterval(mockClock);dhSetNo=s.setNo||1;dhSetKind=s.kind||"mock";mockSet=s.questions;mockPicked=s.picked||{};mockAt=Math.min(s.at||0,mockSet.length-1);mockSeconds=Math.max(1,s.seconds||3600);mockDone=false;mockSubjectFilter="सबै विषय";mockRoot.classList.remove("hidden");document.getElementById("nhpcCloseMock")?.classList.remove("hidden");setNHPCFocused(true);document.getElementById("nhpcView")?.classList.add("nhpc-focused-mode");drawNhpcMock();mockClock=setInterval(()=>{mockSeconds--;const t=mockRoot.querySelector("#nhpcFullTimer");if(t)t.textContent=fmtNhpcTime();dhSave();if(mockSeconds<=0)finishNhpcMock(true)},1000);return true;};

document.getElementById("nhpcStartFullMock")?.addEventListener("click",openNhpcMock);
 document.getElementById("nhpcCloseMock")?.addEventListener("click",()=>{clearInterval(mockClock);mockClock=null;mockRoot.classList.add("hidden");document.getElementById("nhpcCloseMock")?.classList.add("hidden");document.getElementById("nhpcView")?.classList.remove("nhpc-focused-mode");setNHPCFocused(false);document.getElementById("nhpcStartFullMock")?.focus()});


  /* Stable public entry points for the faculty action router. */
  window.DHPNStudyActions={
   notes:renderNhpcNotes,
   practice:()=>{setNHPCFocused(true);root.classList.remove("hidden");document.getElementById("nhpcCloseMcq")?.classList.remove("hidden");show();root.scrollIntoView({behavior:"smooth",block:"start"});},
   mock:openNhpcMock
  };
  if (window.DHPNRandomizeQuestionBank) window.DHPNRandomizeQuestionBank(bank);
} }
 window.addEventListener("dhpn-auth-changed",startSecureNHPC);
 startSecureNHPC();
})();