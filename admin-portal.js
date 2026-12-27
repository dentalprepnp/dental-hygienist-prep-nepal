import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://jrivojhpdupxnpefevzm.supabase.co","sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u");
const $=id=>document.getElementById(id);
const loginCard=$("loginCard"),dashboard=$("dashboard"),status=$("portalStatus");
let adminUser=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>v?new Date(v).toLocaleString("ne-NP"):"—";
function say(message){if(status)status.textContent=message;}
function progressLabel(key){return ({"dhpn-progress":"समग्र अभ्यास Progress","dhpn-mock-history":"Mock Test History","dhpn-mcq-history":"MCQ History","dhpn-student-profile":"विद्यार्थी Profile","dhpn-study-goal":"Study Goal","dhpn-nhpc-bookmarks":"Bookmarks"})[key]||key;}
function progressSummary(key,data){
 if(key==="dhpn-progress"&&data&&typeof data==="object")return "Attempted: "+(Number(data.attempted)||0)+" • Correct: "+(Number(data.correct)||0)+" • Best: "+(Number(data.best)||0);
 if(Array.isArray(data))return data.length+" वटा रेकर्ड";
 let s=typeof data==="string"?data:JSON.stringify(data??"");return s.length>220?s.slice(0,220)+"…":s;
}
async function verifyAdmin(user){
 const {data,error}=await supabase.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
 if(error)throw error;
 if(!data)throw new Error("यो Account लाई Admin अनुमति दिइएको छैन।");
 adminUser=user;
 loginCard.classList.add("hidden");dashboard.classList.remove("hidden");
 $("adminIdentity").textContent="Login: "+(user.email||"Admin");
 await loadDashboard();
}
async function loadDashboard(){
 $("dashboardStatus").textContent="तथ्याङ्क लोड हुँदैछ...";
 try{
  const [students,events,progress,feedback,payments,memberships,facultyMemberships]=await Promise.all([
   supabase.from("admin_student_directory").select("user_id,email,display_name,phone,created_at",{count:"exact"}).order("created_at",{ascending:false}).limit(500),
   supabase.from("app_events").select("session_id,user_id,event_type,faculty,details,created_at").order("created_at",{ascending:false}).limit(2000),
   supabase.from("user_progress").select("user_id,progress_key,progress_data,updated_at").order("updated_at",{ascending:false}).limit(3000),
   supabase.from("student_feedback").select("id,user_id,category,message,status,admin_reply,replied_at,created_at").order("created_at",{ascending:false}).limit(500),
   supabase.from("manual_payment_requests").select("id,user_id,plan_code,faculty_code,faculty_plan_code,amount_paisa,transaction_reference,payer_name,payer_phone,receipt_path,status,admin_note,created_at").order("created_at",{ascending:false}).limit(500),
   supabase.from("memberships").select("user_id,membership_type,status,trial_started_at,trial_ends_at,paid_started_at,paid_until,created_at,updated_at").order("created_at",{ascending:false}).limit(1000),
   supabase.from("faculty_memberships").select("user_id,faculty_code,status,paid_started_at,paid_until,active_plan_code,paid_duration_days,updated_at").order("updated_at",{ascending:false}).limit(2000)
  ]);
  const failure=students.error||events.error||progress.error||feedback.error||payments.error||memberships.error||facultyMemberships.error;if(failure)throw failure;
  const s=students.data||[],e=events.data||[],p=progress.data||[],m=memberships.data||[],fm=facultyMemberships.data||[],byId=new Map(s.map(x=>[x.user_id,x]));
  const today=new Date();today.setHours(0,0,0,0);
  $("totalStudents").textContent=students.count??s.length;
  $("activeToday").textContent=new Set(e.filter(x=>new Date(x.created_at)>=today).map(x=>x.session_id)).size;
  $("activeAll").textContent=new Set(e.map(x=>x.session_id)).size;
  $("mockCount").textContent=e.filter(x=>x.event_type==="mock_completed").length;
  $("progressCount").textContent=p.length;
  $("studentRows").innerHTML=s.map(x=>'<tr><td>'+esc(x.display_name||"—")+'</td><td>'+esc(x.email)+'</td><td>'+esc(x.phone||"—")+'</td><td>'+date(x.created_at)+'</td></tr>').join("")||'<tr><td colspan="4">विद्यार्थी Account छैन।</td></tr>';
  const now=Date.now();let trialActive=0,trialExpired=0,premiumActive=0;
  const membershipRows=m.map(x=>{
   const st=byId.get(x.user_id)||{};
   const trialEnd=x.trial_ends_at?new Date(x.trial_ends_at).getTime():0;
   const paidEnd=x.paid_until?new Date(x.paid_until).getTime():0;
   const isTrial=x.membership_type==="trial"&&trialEnd>now;
   const isTrialExpired=!!x.trial_ends_at&&trialEnd<=now&&x.membership_type!=="premium";
   const isPremium=x.membership_type==="premium"&&x.status==="active"&&(!x.paid_until||paidEnd>now);
   if(isTrial)trialActive++;if(isTrialExpired)trialExpired++;if(isPremium)premiumActive++;
   const state=isPremium?"Premium सक्रिय":isTrial?"Trial सक्रिय":isTrialExpired?"Trial समाप्त":x.status==="cancelled"?"रद्द":"Expired / अन्य";
   const type=x.membership_type==="premium"?"Premium":"Free Trial";
   return '<tr><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'</td><td>'+esc(st.email||"")+'</td><td>'+type+'</td><td>'+date(x.trial_started_at)+'</td><td>'+date(x.trial_ends_at)+'</td><td>'+date(x.paid_until)+'</td><td>'+state+'</td></tr>';
  }).join("");
  const facultyNames={dental_hygiene:"Dental Hygienist",ha:"HA / General Medicine",ophthalmic:"Ophthalmic",physiotherapy:"Physiotherapy",ott:"OTT",radiotherapy:"Radiotherapy",radiography:"Radiography",mlt:"MLT / CMLT",anesthesia:"B.Sc. Anaesthesia",bmlt:"BMLT",dpharm:"D.Pharm",bpharm:"B.Pharm"};
  const facultyMembershipRows=fm.map(x=>{const st=byId.get(x.user_id)||{};const active=x.status==="active"&&new Date(x.paid_until).getTime()>now;if(active)premiumActive++;return '<tr><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'</td><td>'+esc(st.email||"")+'</td><td>'+esc((facultyNames[x.faculty_code]||x.faculty_code)+' Premium')+'</td><td>—</td><td>—</td><td>'+date(x.paid_until)+'</td><td>'+(active?"सक्रिय":"समाप्त")+'</td></tr>';}).join("");
  $("trialActiveCount").textContent=trialActive;$("trialExpiredCount").textContent=trialExpired;$("premiumActiveCount").textContent=premiumActive;$("membershipRecordCount").textContent=m.length+fm.length;
  $("membershipRows").innerHTML=membershipRows+facultyMembershipRows||'<tr><td colspan="7">Membership रेकर्ड छैन।</td></tr>';
  $("membershipAdminStatus").textContent=memberships.error?"Membership सूचीका लागि admin read policy चाहिन्छ। supabase/admin-membership-read.sql SQL Editor मा चलाउनुहोस्।":"अन्तिम अपडेट: "+date(new Date())+" • "+m.length+" membership records देखाइयो (अधिकतम १,०००)";
  $("progressRows").innerHTML=p.map(x=>{const st=byId.get(x.user_id)||{};return '<tr><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'</td><td>'+esc(st.email||"")+'</td><td>'+esc(progressLabel(x.progress_key))+'</td><td>'+esc(progressSummary(x.progress_key,x.progress_data))+'</td><td>'+date(x.updated_at)+'</td></tr>';}).join("")||'<tr><td colspan="5">Cloud Progress Sync भएको छैन।</td></tr>';
  const counts={};e.forEach(x=>counts[x.faculty||"अन्य"]=(counts[x.faculty||"अन्य"]||0)+1);
  $("facultyStats").innerHTML=Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<p><b>'+esc(k)+'</b> — '+v+' गतिविधि</p>').join("")||"अहिलेसम्म गतिविधि छैन।";
  const facultyVisits=new Map();
  e.filter(x=>x.user_id&&x.event_type==="faculty_open").forEach(x=>{
   const key=x.user_id+"::"+(x.faculty||"unknown");
   const item=facultyVisits.get(key)||{user_id:x.user_id,faculty:x.faculty||"—",opens:0,last:x.created_at};
   item.opens++;if(new Date(x.created_at)>new Date(item.last))item.last=x.created_at;
   facultyVisits.set(key,item);
  });
  const visitRows=[...facultyVisits.values()].sort((a,b)=>new Date(b.last)-new Date(a.last));
  $("facultyStudentRows").innerHTML=visitRows.map(x=>{const st=byId.get(x.user_id)||{};return '<tr><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'</td><td>'+esc(st.email||"")+'</td><td>'+esc(st.phone||"—")+'</td><td>'+esc(x.faculty)+'</td><td>'+x.opens+'</td><td>'+date(x.last)+'</td></tr>';}).join("")||'<tr><td colspan="6">अहिलेसम्म Login भएको विद्यार्थीको Faculty खोल्ने गतिविधि छैन।</td></tr>';
  const interestMap=new Map();
  const sectionNames={notes:"Study Notes",practice:"MCQ Practice",mock:"Mock Test",home:"Home"};
  e.filter(x=>x.user_id&&["faculty_open","subject_open","section_open","learning_section_open","study_action","topic_activity","mock_completed"].includes(x.event_type)).forEach(x=>{
   const d=x.details&&typeof x.details==="object"?x.details:{};
   const action=d.action&&typeof d.action==="object"?d.action:{};
   let interest=d.subject||d.topic||d.module||"";
   if(!interest&&x.event_type==="learning_section_open")interest=sectionNames[d.section]||d.section||"";
   if(!interest&&x.event_type==="study_action")interest=Object.values(action).find(v=>typeof v==="string"&&v.trim())||"";
   if(!interest)interest=x.faculty||"अन्य";
   interest=String(interest).slice(0,100);
   const key=x.user_id+"::"+interest;
   const item=interestMap.get(key)||{user_id:x.user_id,interest,count:0,types:new Set(),last:x.created_at};
   item.count++;item.types.add(x.event_type);if(new Date(x.created_at)>new Date(item.last))item.last=x.created_at;
   interestMap.set(key,item);
  });
  const interestRows=[...interestMap.values()].sort((a,b)=>b.count-a.count||new Date(b.last)-new Date(a.last)).slice(0,500);
  $("studentInterestRows").innerHTML=interestRows.map(x=>{const st=byId.get(x.user_id)||{};return '<tr><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'</td><td>'+esc(st.email||"")+'</td><td>'+esc(x.interest)+'</td><td>'+x.count+'</td><td>'+esc([...x.types].join(", "))+'</td><td>'+date(x.last)+'</td></tr>';}).join("")||'<tr><td colspan="6">अहिलेसम्म रुचि अनुमान गर्न पर्याप्त गतिविधि छैन।</td></tr>';

  const paymentRows=payments.data||[];
  const receiptUrls = new Map(await Promise.all(paymentRows.filter(x=>x.receipt_path).map(async x=>{const {data,error}=await supabase.storage.from("payment-receipts").createSignedUrl(x.receipt_path,300);if(error){console.warn("Receipt URL unavailable",error.message);return [x.id,null];}return [x.id,data.signedUrl];})));
  const planNames={premium_30:"१ महिना",premium_90:"३ महिना",premium_180:"६ महिना",premium_365:"१ वर्ष"};
  const facultyNames={dental_hygiene:"Dental Hygienist",ha:"HA / General Medicine",ophthalmic:"Ophthalmic",physiotherapy:"Physiotherapy",ott:"OTT",radiotherapy:"Radiotherapy",radiography:"Radiography",mlt:"MLT / CMLT",anesthesia:"B.Sc. Anaesthesia",bmlt:"BMLT",dpharm:"D.Pharm",bpharm:"B.Pharm"};
  $("paymentRequestRows").innerHTML=paymentRows.map(x=>{const st=byId.get(x.user_id)||{};const planLabel=x.faculty_plan_code?(facultyNames[x.faculty_code]||x.faculty_code)+" • "+x.faculty_plan_code.split("_").pop()+" महिना":planNames[x.plan_code]||x.plan_code||"—";return '<tr><td>'+date(x.created_at)+'</td><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'<br><small>'+esc(st.email||"")+'</small><br><small>'+esc(st.phone||"—")+'</small></td><td>'+esc(planLabel)+'</td><td>रु. '+(Number(x.amount_paisa||0)/100).toLocaleString("en-IN")+'</td><td>'+esc(x.transaction_reference)+(receiptUrls.get(x.id)?'<br><a href="'+esc(receiptUrls.get(x.id))+'" target="_blank" rel="noopener">Screenshot हेर्नुहोस्</a>':'<br><small>Screenshot छैन</small>')+'</td><td>'+esc(x.payer_name||"—")+' / '+esc(x.payer_phone||"—")+'</td><td>'+esc(x.status==="approved"?"स्वीकृत":x.status==="rejected"?"अस्वीकृत":"Pending")+'</td><td>'+(x.status==="pending"?'<button type="button" data-payment-approve="'+esc(x.id)+'" data-user-id="'+esc(x.user_id)+'" data-faculty-code="'+esc(x.faculty_code||"")+'">Approve</button> <button type="button" data-payment-reject="'+esc(x.id)+'">Reject</button>':'—')+'</td></tr>';}).join("")||'<tr><td colspan="8">अहिलेसम्म Payment Request आएको छैन।</td></tr>';
  const feedbackRows=feedback.data||[];
  $("feedbackRows").innerHTML=feedbackRows.map(x=>{const st=byId.get(x.user_id)||{};return '<tr><td>'+date(x.created_at)+'</td><td>'+esc(st.display_name||"नाम उपलब्ध छैन")+'</td><td>'+esc(st.email||"")+'</td><td>'+esc(x.category)+'</td><td style="white-space:pre-wrap;min-width:220px">'+esc(x.message)+'</td><td><select data-feedback-status="'+esc(x.id)+'"><option value="new" '+(x.status==="new"?"selected":"")+' >नयाँ</option><option value="reviewed" '+(x.status==="reviewed"?"selected":"")+' >हेरिएको</option><option value="resolved" '+(x.status==="resolved"?"selected":"")+' >समाधान</option></select><textarea data-feedback-reply="'+esc(x.id)+'" rows="3" maxlength="2000" placeholder="विद्यार्थीलाई जवाफ लेख्नुहोस्..." style="display:block;min-width:220px;width:100%;margin:6px 0;padding:8px">'+esc(x.admin_reply||"")+'</textarea><button type="button" data-feedback-save="'+esc(x.id)+'">स्थिति र जवाफ सुरक्षित गर्नुहोस्</button></td></tr>';}).join("")||'<tr><td colspan="6">अहिलेसम्म Feedback आएको छैन।</td></tr>';

  $("eventRows").innerHTML=e.slice(0,50).map(x=>{const st=byId.get(x.user_id)||{};return '<tr><td>'+date(x.created_at)+'</td><td>'+esc(st.display_name||(x.user_id?"विद्यार्थी नाम उपलब्ध छैन":"Guest"))+'</td><td>'+esc(x.event_type)+'</td><td>'+esc(x.faculty||"—")+'</td></tr>';}).join("")||'<tr><td colspan="4">रेकर्ड छैन।</td></tr>';
  $("dashboardStatus").textContent="अन्तिम अपडेट: "+date(new Date())+" • "+p.length+" Progress records (अधिकतम ३,०००)";
 }catch(error){console.error("Admin portal data error",error);$("dashboardStatus").textContent="डेटा लोड हुन सकेन: "+(error.message||"Database policy/schema जाँच्नुहोस्।");}
}
$("adminLoginForm").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("adminLoginButton");button.disabled=true;say("Login र Admin अनुमति जाँच हुँदैछ...");
 try{const {data,error}=await supabase.auth.signInWithPassword({email:$("adminEmail").value.trim(),password:$("adminPassword").value});if(error)throw error;await verifyAdmin(data.user);say("Admin Login सफल भयो।");}
 catch(error){console.error(error);await supabase.auth.signOut();say(error.message||"Login सफल भएन। Email र Password जाँच्नुहोस्।");}
 finally{button.disabled=false;}
});
$("paymentRequestRows").addEventListener("click",async event=>{
 const approve=event.target.closest("[data-payment-approve]"),reject=event.target.closest("[data-payment-reject]");
 const button=approve||reject;if(!button)return;
 const id=button.dataset.paymentApprove||button.dataset.paymentReject;
 const isApprove=!!approve;
 const note=prompt(isApprove?"बैंकमा रकम आएको पुष्टि गर्नुभयो? टिप्पणी (ऐच्छिक):":"Reject गर्नुको कारण (ऐच्छिक):");
 if(note===null)return;
 if(isApprove&&!confirm("बैंक खातामा सही रकम आएको पुष्टि गर्नुभयो? पुष्टि भए मात्र Approve गर्नुहोस्।"))return;
 button.disabled=true;
 try{
  const {error}=await supabase.rpc("review_manual_payment_request",{p_request_id:id,p_approve:isApprove,p_admin_note:note||null});
  if(error)throw error;
  if(isApprove){
   const userId=button.dataset.userId;
   const facultyCode=button.dataset.facultyCode||"";
   let membership=null,membershipError=null;
   if(facultyCode){
    const result=await supabase.from("faculty_memberships").select("status,paid_until").eq("user_id",userId).eq("faculty_code",facultyCode).maybeSingle();
    membership=result.data;membershipError=result.error;
   }else{
    const result=await supabase.from("memberships").select("membership_type,status,paid_until").eq("user_id",userId).maybeSingle();
    membership=result.data;membershipError=result.error;
   }
   if(membershipError)throw membershipError;
   const valid=membership&&membership.status==="active"&&!!membership.paid_until&&new Date(membership.paid_until)>new Date()&&(facultyCode||membership.membership_type==="premium");
   if(!valid)throw new Error("Payment request स्वीकृत भयो तर सम्बन्धित Membership सक्रिय भएको पुष्टि भएन। Membership रेकर्ड जाँच्नुहोस्।");
   const scope=facultyCode?"Faculty Premium":"Premium";
   say("Payment स्वीकृत भयो। "+scope+" "+new Date(membership.paid_until).toLocaleDateString("ne-NP")+" सम्म सक्रिय छ।");
  }else say("Payment Request अस्वीकृत भयो।");
  await loadDashboard();
 }catch(error){console.error(error);say("Payment निर्णय सफल भएन: "+error.message);button.disabled=false;}
});
$("feedbackRows").addEventListener("click",async event=>{const button=event.target.closest("[data-feedback-save]");if(!button)return;const id=button.dataset.feedbackSave;const row=button.closest("tr");const statusValue=row.querySelector("[data-feedback-status]").value;const reply=row.querySelector("[data-feedback-reply]").value.trim();button.disabled=true;button.textContent="सुरक्षित हुँदैछ...";try{const {error}=await supabase.from("student_feedback").update({status:statusValue,admin_reply:reply,replied_at:reply?new Date().toISOString():null}).eq("id",id);if(error)throw error;await loadDashboard();say("विद्यार्थीलाई जवाफ सुरक्षित भयो।");}catch(error){console.error(error);say("जवाफ सुरक्षित भएन: "+error.message);}finally{button.disabled=false;button.textContent="स्थिति र जवाफ सुरक्षित गर्नुहोस्";}});
$("portalRefresh").addEventListener("click",loadDashboard);
$("portalLogout").addEventListener("click",async()=>{await supabase.auth.signOut();adminUser=null;dashboard.classList.add("hidden");loginCard.classList.remove("hidden");$("adminPassword").value="";say("Logout हुनुभयो।");});
(async()=>{try{const {data,error}=await supabase.auth.getSession();if(error)throw error;if(data.session?.user)await verifyAdmin(data.session.user);}catch(error){console.warn("Existing portal session not authorized",error.message);await supabase.auth.signOut();say("Admin Login गर्नुहोस्।");}})();
