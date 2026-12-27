import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://jrivojhpdupxnpefevzm.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_rj6oDSLkwQipLCXPfVoy9w_0r6vqR0u";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const panel = document.getElementById("membershipPanel");
const statusEl = document.getElementById("membershipStatus");
const detailEl = document.getElementById("membershipDetail");
const expiryEl = document.getElementById("membershipExpiry");
const progressEl = document.getElementById("trialProgress");
let activeUserId = null;

// Supabase stores plan prices in paisa (100 paisa = NPR 1).
const PREMIUM_PLANS = {
  premium_30: { name: "१ महिना", days: 30, pricePaisa: 70000 },
  premium_90: { name: "३ महिना", days: 90, pricePaisa: 150000 },
  premium_180: { name: "६ महिना", days: 180, pricePaisa: 250000 },
  premium_365: { name: "१ वर्ष", days: 365, pricePaisa: 400000 }
};
function formatNPRFromPaisa(pricePaisa) {
  const rupees = Math.round(Number(pricePaisa || 0) / 100);
  return "रु. " + rupees.toLocaleString("en-IN");
}


function showMessage(text, kind = "info") {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.dataset.kind = kind;
  statusEl.classList.remove("hidden");
}
function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ne-NP", { dateStyle: "medium", timeZone: "Asia/Kathmandu" }).format(new Date(value));
}
function renderMembership(row) {
  if (!panel) return;
  panel.classList.remove("hidden");
  if (!row) {
    detailEl.textContent = "तपाईंको Membership विवरण उपलब्ध छैन।";
    statusEl.textContent = "पहिले आफ्नो Email verify गरेर Login गर्नुहोस्।";
    expiryEl.textContent = "";
    progressEl.style.width = "0%";
    return;
  }
  const now = Date.now();
  if (row.status === "trial" && row.trial_ends_at) {
    const end = new Date(row.trial_ends_at).getTime();
    const remaining = Math.max(0, end - now);
    const days = Math.ceil(remaining / 86400000);
    detailEl.textContent = "7-Day Free Trial";
    statusEl.textContent = remaining > 0
      ? `तपाईंको Free Trial सक्रिय छ — ${days} दिन बाँकी।`
      : "तपाईंको Free Trial समाप्त भएको छ। Premium Membership लिनुहोस्।";
    statusEl.dataset.kind = remaining > 0 ? "success" : "warning";
    expiryEl.textContent = `Trial समाप्त हुने मिति: ${formatDate(row.trial_ends_at)}`;
    const total = 7 * 86400000;
    const used = Math.min(total, Math.max(0, total - remaining));
    progressEl.style.width = `${Math.round((used / total) * 100)}%`;
    return;
  }
  if (row.membership_type === "premium" && row.status === "active") {
    detailEl.textContent = row.paid_duration_days ? `Premium Membership — ${row.paid_duration_days} दिन` : "Premium Membership";
    statusEl.textContent = "तपाईंको Premium Membership सक्रिय छ।";
    statusEl.dataset.kind = "success";
    expiryEl.textContent = row.paid_until ? `Membership समाप्त हुने मिति: ${formatDate(row.paid_until)}` : "Membership सक्रिय";
    progressEl.style.width = "100%";
    return;
  }
  detailEl.textContent = "Free Membership";
  statusEl.textContent = "Free Trial समाप्त भएको छ। Premium सामग्री खोल्न Membership आवश्यक छ।";
  statusEl.dataset.kind = "warning";
  expiryEl.textContent = row.trial_ends_at ? `Trial समाप्त मिति: ${formatDate(row.trial_ends_at)}` : "";
  progressEl.style.width = "100%";
}
let expiredTrialNoticeUserId = null;
function showExpiredTrialNotice(row, user) {
  const end = row?.trial_ends_at ? new Date(row.trial_ends_at).getTime() : NaN;
  const now = Date.now();
  const premiumActive = row?.membership_type === "premium" &&
    row?.status === "active" && !!row?.paid_until &&
    new Date(row.paid_until).getTime() > now;
  const trialExpired = Number.isFinite(end) && end <= now &&
    row?.status !== "active" && !premiumActive;
  if (!trialExpired || !user?.id || expiredTrialNoticeUserId === user.id) return;
  expiredTrialNoticeUserId = user.id;

  let notice = document.getElementById("expiredTrialLaunchNotice");
  if (!notice) {
    notice = document.createElement("div");
    notice.id = "expiredTrialLaunchNotice";
    notice.setAttribute("role", "dialog");
    notice.setAttribute("aria-modal", "true");
    notice.setAttribute("aria-labelledby", "expiredTrialLaunchTitle");
    notice.style.cssText = "position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(15,23,42,.42);backdrop-filter:blur(2px)";
    notice.innerHTML = `
      <div style="width:min(92vw,440px);max-height:58dvh;overflow-y:auto;padding:18px 18px 16px;border:1px solid rgba(8,116,67,.14);border-radius:20px;background:var(--card-bg,#fff);color:var(--text-color,#0f172a);box-shadow:0 14px 38px rgba(0,0,0,.2);text-align:center">
        <div aria-hidden="true" style="font-size:30px;line-height:1.1;margin-bottom:6px">🙏</div>
        <p class="eyebrow" style="margin:0 0 6px;font-size:9px">HEALTHPREP • LICENSE PREPARATION</p>
        <h2 id="expiredTrialLaunchTitle" style="font-size:clamp(17px,4.5vw,21px);line-height:1.35;margin:0 0 10px">आदरणीय विद्यार्थी महानुभावहरूमा हार्दिक अभिवादन!</h2>
        <p style="font-size:13px;line-height:1.55;margin:0 0 8px">तपाईंहरूको Health License तयारीमा पर्न गएको असुविधाप्रति हामी हार्दिक क्षमाप्रार्थी छौँ।</p>
        <p style="font-size:13px;line-height:1.55;margin:0 0 8px">तपाईंहरूको ७ दिने निःशुल्क Trial अवधि समाप्त भएको छ। तपाईंहरूको तयारी सहज र निरन्तर रहोस् भन्ने हाम्रो चाहना छ।</p>
        <p style="font-size:13px;line-height:1.55;margin:0 0 9px">थप अध्ययनका लागि Premium योजनामार्फत Notes, MCQ अभ्यास र Mock Test प्रयोग गरी तयारीलाई अझ मजबुत बनाउन सक्नुहुन्छ।</p>
        <p style="font-size:13px;line-height:1.5;font-weight:700;margin:0 0 6px">तपाईंहरूको सफलता नै हाम्रो मुख्य उद्देश्य हो। ❤️</p>
        <p style="font-size:12px;line-height:1.45;margin:0 0 12px">HealthPrep परिवारप्रति विश्वास र साथ दिनुभएकोमा धन्यवाद।</p>
        <div style="display:grid;gap:8px">
          <button type="button" id="expiredTrialChoosePlan" class="primary">Premium योजना हेर्नुहोस्</button>
          <button type="button" id="expiredTrialClose" class="secondary">अहिले पछि हेर्छु</button>
        </div>
      </div>`;
    document.body.appendChild(notice);
    notice.querySelector("#expiredTrialChoosePlan")?.addEventListener("click", () => {
      notice.remove();
      panel?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    notice.querySelector("#expiredTrialClose")?.addEventListener("click", () => notice.remove());
  }
}
function showTrialConsent(user) {
  if (!panel) return;
  panel.classList.remove("hidden");
  detailEl.textContent = "७ दिनको Free Trial";
  statusEl.textContent = "तपाईंले सहमति दिएपछि मात्र Free Trial सुरु हुनेछ। कुनै पैसा स्वतः काटिँदैन।";
  statusEl.dataset.kind = "info";
  expiryEl.textContent = "Trial सुरु गरेपछि ७ दिनसम्म Premium सुविधा प्रयोग गर्न सक्नुहुन्छ।";
  progressEl.style.width = "0%";

  let box = document.getElementById("trialConsentBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "trialConsentBox";
    box.className = "trial-consent-box";
    box.innerHTML = `
      <p><strong>Free Trial सुरु गर्ने?</strong></p>
      <p>• ७ दिन निःशुल्क Premium सुविधा।</p>
      <p>• Trial पछि आफैँ पैसा काटिँदैन।</p>
      <p>• Premium जारी राख्न तपाईंले आफैँ Plan छानेर Payment गर्नुपर्छ।</p>
      <label class="trial-consent-label">
        <input id="trialConsentCheck" type="checkbox">
        मैले जानकारी पढेँ र ७ दिनको Free Trial सुरु गर्न सहमत छु।
      </label>
      <button id="startTrialButton" type="button" disabled>Start Free Trial</button>
    `;
    panel.appendChild(box);
    const check = box.querySelector("#trialConsentCheck");
    const button = box.querySelector("#startTrialButton");
    check.addEventListener("change", () => { button.disabled = !check.checked; });
    button.addEventListener("click", async () => {
      if (!check.checked || button.disabled) return;
      button.disabled = true;
      button.textContent = "Trial सुरु हुँदैछ...";
      const { data, error } = await supabase.rpc("start_membership_trial_with_consent", { p_consent: true });
      if (error) {
        console.error("Trial consent:", error);
        showMessage(error.message || "Trial सुरु हुन सकेन। फेरि प्रयास गर्नुहोस्।", "error");
        button.disabled = false;
        button.textContent = "Start Free Trial";
        return;
      }
      box.remove();
      const row = Array.isArray(data) ? data[0] : data;
      renderMembership(row);
    });
  }
  box.classList.remove("hidden");
}

/* Faculty-specific paid access; the one-time trial remains shared across faculties. */
const FACULTY_LABELS = {
  dental_hygiene:"Dental Hygienist", ha:"HA / General Medicine", ophthalmic:"Ophthalmic",
  physiotherapy:"Physiotherapy", ott:"Operation Theatre Technology", radiotherapy:"Radiotherapy",
  radiography:"Radiography", mlt:"MLT / CMLT", anesthesia:"B.Sc. Anaesthesia",
  bmlt:"BMLT", dpharm:"D.Pharm", bpharm:"B.Pharm"
};
const FACULTY_LEVELS = {
  dental_hygiene:"diploma",ha:"diploma",ophthalmic:"diploma",physiotherapy:"diploma",
  ott:"diploma",radiotherapy:"diploma",radiography:"diploma",mlt:"diploma",
  anesthesia:"bachelor",bmlt:"bachelor",dpharm:"diploma",bpharm:"bachelor"
};
let activeFacultyCode = "dental_hygiene";
window.HLPSetMembershipFaculty = function(code) {
  if (!FACULTY_LABELS[code]) return false;
  activeFacultyCode = code;
  const picker = document.getElementById("membershipFacultySelect");
  if (picker) picker.value = code;
  window.dispatchEvent(new CustomEvent("hlp:membership-faculty-change",{detail:{facultyCode:code}}));
  return true;
};
window.HLPCheckMembershipAccess = async function (facultyCode = activeFacultyCode) {
  try {
    const legacyFaculty = facultyCode === "dha" || facultyCode === "loksewa";
    if (!FACULTY_LABELS[facultyCode] && !legacyFaculty) return { allowed:false, reason:"check_failed" };
    activeFacultyCode = facultyCode;
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData?.session?.user) return { allowed:false, reason:"login" };
    const { data: legacyRows, error: refreshError } = await supabase.rpc("refresh_membership_status");
    if (refreshError) {
      console.error("Trial status refresh failed:", refreshError);
      return { allowed:false, reason:"check_failed" };
    }
    if (legacyFaculty) {
      const row = Array.isArray(legacyRows) ? legacyRows[0] : legacyRows;
      const now = Date.now();
      const trialActive = row?.status === "trial" && !!row.trial_ends_at && new Date(row.trial_ends_at).getTime() > now;
      const premiumActive = row?.membership_type === "premium" && row?.status === "active" && !!row.paid_until && new Date(row.paid_until).getTime() > now;
      return { allowed:trialActive || premiumActive, reason:trialActive ? "trial" : premiumActive ? "premium" : "package_pending", membership:row, facultyCode };
    }
    const { data, error } = await supabase.rpc("get_faculty_membership_status", { p_faculty_code: facultyCode });
    if (error) {
      console.error("Faculty membership check failed:", error);
      return { allowed:false, reason:"check_failed" };
    }
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    const now = Date.now();
    const trial = rows.find(row => row.membership_type === "trial");
    const premium = rows.find(row => row.membership_type === "premium" && row.status === "active" &&
      !!row.paid_until && new Date(row.paid_until).getTime() > now);
    const trialActive = !!trial && trial.status === "trial" && !!trial.trial_ends_at &&
      new Date(trial.trial_ends_at).getTime() > now;
    return { allowed:trialActive || !!premium, reason:trialActive ? "trial" : premium ? "premium" : trial ? "expired" : "no_membership", membership:premium || trial, facultyCode };
  } catch (error) {
    console.error("Access check exception:", error);
    return { allowed:false, reason:"check_failed" };
  }
};

/* If a trial expires while a faculty is already open, return to the membership gate. */
async function enforceOpenFacultyAccess() {
  if (document.body.dataset.appPage !== "faculty") return;
  const check = window.HLPCheckMembershipAccess;
  if (typeof check !== "function") return;
  const result = await check(activeFacultyCode);
  if (result.allowed) return;
  document.querySelectorAll(".view").forEach(view => {
    view.classList.add("hidden");
    view.style.removeProperty("display");
    view.setAttribute("aria-hidden", "true");
  });
  const home = document.getElementById("homeView");
  if (home) {
    home.classList.remove("hidden");
    home.style.removeProperty("display");
    home.setAttribute("aria-hidden", "false");
  }
  document.body.dataset.appPage = "home";
  document.body.classList.remove("study-screen-open");
  const panel = document.getElementById("membershipPanel");
  panel?.classList.remove("hidden");
  if (statusEl) {
    statusEl.textContent = result.reason === "check_failed"
      ? "Membership जाँच हुन सकेन। Internet जाँचेर फेरि प्रयास गर्नुहोस्। सुरक्षा कारणले पढाइ बन्द गरिएको छ।"
      : "तपाईंको Free Trial समाप्त भएको छ। पढाइ जारी राख्न Premium Membership लिनुहोस्।";
    statusEl.dataset.kind = "warning";
  }
  panel?.scrollIntoView({ behavior: "smooth", block: "start" });
}
window.addEventListener("visibilitychange", () => {
  if (!document.hidden) void enforceOpenFacultyAccess();
});
window.addEventListener("pageshow", () => void enforceOpenFacultyAccess());
setInterval(() => void enforceOpenFacultyAccess(), 15000);

async function loadMembership(user) {
  if (!user) {
    activeUserId = null;
    panel?.classList.add("hidden");
    document.getElementById("trialConsentBox")?.remove();
    return;
  }
  activeUserId = user.id;
  panel?.classList.remove("hidden");
  showMessage("Membership विवरण जाँच हुँदैछ...");
  if (!user.email_confirmed_at) {
    renderMembership(null);
    showMessage("Free Trial सुरु गर्न Email Verification आवश्यक छ।", "warning");
    return;
  }
  const { data: rows, error } = await supabase.rpc("refresh_membership_status");
  const data = Array.isArray(rows) ? rows[0] : rows;
  if (error) {
    console.error("Membership lookup:", error);
    showMessage("Membership विवरण लोड हुन सकेन। फेरि प्रयास गर्नुहोस्।", "error");
    return;
  }
  if (!data) {
    showTrialConsent(user);
    return;
  }
  document.getElementById("trialConsentBox")?.remove();
  renderMembership(data);
  showExpiredTrialNotice(data, user);
}
supabase.auth.onAuthStateChange((event, session) => {
  const user = session?.user || null;
  if (user?.id !== activeUserId || event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") {
    setTimeout(() => loadMembership(user), 0);
  }
});
const { data: sessionData } = await supabase.auth.getSession();
await loadMembership(sessionData?.session?.user || null);


function setupPlanCheckout() {
  const grid = document.getElementById("membershipPlanGrid");
  const checkout = document.getElementById("membershipCheckout");
  const picker = document.getElementById("membershipFacultySelect");
  if (!grid || !checkout || grid.dataset.bound === "true") return;
  grid.dataset.bound = "true";
  const qrImageUrl = "./assets/qr-payment.png";
  const diplomaPrices = [299,499,699,899,1099,1299];
  const bachelorPrices = [399,699,999,1299,1599,1899];
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function renderPlans(code) {
    if (!FACULTY_LABELS[code]) return;
    activeFacultyCode = code;
    const level = FACULTY_LEVELS[code];
    const prices = level === "bachelor" ? bachelorPrices : diplomaPrices;
    grid.innerHTML = prices.map((price,index) => {
      const months = index + 1;
      const planCode = code + "_" + level + "_" + months;
      const tier = ["gold","platinum","diamond","royal","platinum","diamond"][index];
      const labels = ["GOLD","PLATINUM","DIAMOND","ROYAL","PLATINUM","DIAMOND"];
      return '<button type="button" class="membership-plan-card premium-tier-' + tier + '" data-plan-code="' + planCode + '" data-faculty-code="' + code + '" data-price-paisa="' + (price*100) + '" data-days="' + (months*30) + '">' +
        '<span class="tier-icon"> ' + ["🥇","💠","💎","👑","💠","💎"][index] + '</span><small class="tier-name">' + labels[index] + '</small>' +
        '<strong>' + months + ' महिना</strong><b>रु. ' + price.toLocaleString("en-IN") + '</b>' +
        '<span class="tier-caption">' + (level === "bachelor" ? "Bachelor योजना" : "Diploma योजना") + '</span><span class="plan-select">यो योजना छान्नुहोस् →</span></button>';
    }).join("");
    checkout.classList.add("hidden");
    checkout.innerHTML = "";
    const heading = document.getElementById("membershipFacultyHeading");
    if (heading) heading.textContent = FACULTY_LABELS[code] + " • " + (level === "bachelor" ? "Bachelor" : "Diploma") + " प्याकेज";
  }
  if (picker) {
    picker.addEventListener("change", () => renderPlans(picker.value));
    picker.value = activeFacultyCode;
  }
  renderPlans(activeFacultyCode);
  window.addEventListener("hlp:membership-faculty-change", event => {
    const code = event.detail?.facultyCode;
    if (!FACULTY_LABELS[code]) return;
    if (picker) picker.value = code;
    renderPlans(code);
  });
  async function loadMyPaymentRequests() {
    const target = document.getElementById("myPaymentRequests");
    if (!target) return;
    if (!activeUserId) { target.textContent = "आफ्ना Payment Request हेर्न Login गर्नुहोस्।"; return; }
    const { data, error } = await supabase.from("manual_payment_requests")
      .select("id,plan_code,faculty_code,faculty_plan_code,amount_paisa,transaction_reference,receipt_path,status,created_at,admin_note")
      .order("created_at", { ascending: false }).limit(20);
    if (error) { target.textContent = "Payment विवरण लोड हुन सकेन।"; console.error(error); return; }
    target.innerHTML = (data || []).map(row => {
      const status = row.status === "approved" ? "स्वीकृत" : row.status === "rejected" ? "अस्वीकृत" : "जाँच हुँदैछ";
      const faculty = FACULTY_LABELS[row.faculty_code] || "पुरानो Membership";
      const plan = row.faculty_plan_code || row.plan_code || "Plan";
      return '<div class="checkout-pending" style="margin:8px 0"><strong>' + escapeHtml(faculty) + ' • ' +
        escapeHtml(plan) + ' • ' + formatNPRFromPaisa(row.amount_paisa) + '</strong><p>Transaction ID: ' +
        escapeHtml(row.transaction_reference) + '<br>Screenshot: ' + (row.receipt_path ? 'अपलोड गरिएको' : 'अपलोड छैन') + '<br>स्थिति: ' + status + '<br>पठाएको मिति: ' + formatDate(row.created_at) +
        (row.admin_note ? '<br>Admin टिप्पणी: ' + escapeHtml(row.admin_note) : '') + '</p></div>';
    }).join("") || "अहिलेसम्म Payment Request पठाइएको छैन।";
  }
  grid.addEventListener("click", event => {
    const button = event.target.closest("[data-plan-code]");
    if (!button) return;
    const code = button.dataset.facultyCode;
    if (!FACULTY_LABELS[code]) return;
    const months = Number(button.dataset.days) / 30;
    const pricePaisa = Number(button.dataset.pricePaisa);
    const planCode = button.dataset.planCode;
    grid.querySelectorAll(".membership-plan-card").forEach(card => card.classList.toggle("selected", card === button));
    checkout.innerHTML = [
      '<div class="checkout-heading"><div><p class="eyebrow">MANUAL QR PAYMENT</p><h3>Payment विवरण</h3></div><span class="checkout-lock" aria-hidden="true">🔒</span></div>',
      '<div class="checkout-summary"><div><span>छानिएको Faculty</span><strong>' + escapeHtml(FACULTY_LABELS[code]) + '</strong></div>',
      '<div><span>तह</span><strong>' + (FACULTY_LEVELS[code] === "bachelor" ? "Bachelor" : "Diploma") + '</strong></div>',
      '<div><span>अवधि</span><strong>' + months + ' महिना (' + button.dataset.days + ' दिन)</strong></div>',
      '<div class="checkout-total"><span>जम्मा तिर्नुपर्ने</span><strong>' + formatNPRFromPaisa(pricePaisa) + '</strong></div></div>',
      qrImageUrl ? '<div style="text-align:center"><img src="' + qrImageUrl + '" alt="Premium payment QR" style="max-width:260px;width:100%;height:auto"><p><a href="' + qrImageUrl + '" download="HealthPrep-Payment-QR.png" class="smallbtn" style="display:inline-block;text-decoration:none">QR Save गर्नुहोस्</a></p></div><div class="checkout-pending" style="margin:12px auto;max-width:560px;text-align:left"><strong>भुक्तानी गर्ने तरिका</strong><p>आफ्नो बैंक वा डिजिटल वालेटबाट QR Scan गरी छानिएको Faculty को रकम भुक्तानी गर्नुहोस्।</p><p>भुक्तानीपछि प्राप्त Transaction ID / Reference Number तल राखेर Payment Request पठाउनुहोस्।</p><p>बैंकमा रकम आएको पुष्टि भएपछि मात्र यो Faculty को Premium सक्रिय हुनेछ।</p></div>' :
      '<div class="checkout-pending"><strong>भुक्तानी QR उपलब्ध छैन</strong><p>QR Code जडान नभएसम्म कृपया रकम नपठाउनुहोस्।</p></div>',
      '<form id="manualPaymentForm" class="portal-form" style="max-width:560px;margin:12px auto">',
      '<label for="paymentReference">Transaction ID / Reference Number</label><input id="paymentReference" maxlength="120" minlength="4" required placeholder="बैंक / Wallet बाट आएको Reference ID">',
      '<label for="paymentReceipt">Payment Screenshot (ऐच्छिक, JPG/PNG/WEBP • अधिकतम 5 MB)</label><input id="paymentReceipt" type="file" accept="image/jpeg,image/png,image/webp">',
      '<p class="portal-muted">Screenshot ले जाँच गर्न सजिलो बनाउँछ। Transaction ID भने अनिवार्य छ।</p>',
      '<label for="paymentPayerName">भुक्तानी गर्ने व्यक्तिको नाम (ऐच्छिक)</label><input id="paymentPayerName" maxlength="100" placeholder="नाम">',
      '<label for="paymentPayerPhone">सम्पर्क नम्बर (ऐच्छिक)</label><input id="paymentPayerPhone" maxlength="30" inputmode="tel" placeholder="मोबाइल नम्बर">',
      '<button class="checkout-pay-button" type="submit" ' + (!qrImageUrl ? 'disabled' : '') + '>' + (qrImageUrl ? 'Payment Request पठाउनुहोस्' : 'QR जडान भएपछि खुल्नेछ') + '</button>',
      '<p id="manualPaymentMessage" role="status" aria-live="polite"></p></form>',
      '<p class="portal-muted">Admin ले बैंकमा वास्तविक रकम आएको जाँच गरेपछि मात्र यो Faculty खुल्नेछ।</p>',
      '<button class="checkout-back-button" type="button" id="backToMembershipPlans">← अर्को योजना छान्नुहोस्</button>'
    ].join("");
    checkout.classList.remove("hidden");
    checkout.scrollIntoView({behavior:"smooth",block:"nearest"});
    document.getElementById("manualPaymentForm")?.addEventListener("submit", async submitEvent => {
      submitEvent.preventDefault();
      const form = submitEvent.currentTarget;
      const submitButton = form.querySelector('button[type="submit"]');
      const message = document.getElementById("manualPaymentMessage");
      if (!activeUserId) { message.textContent = "पहिले Login गर्नुहोस्।"; return; }
      submitButton.disabled = true; submitButton.textContent = "Request पठाउँदै...";
      const receiptFile = document.getElementById("paymentReceipt")?.files?.[0] || null;
      const allowedTypes = ["image/jpeg","image/png","image/webp"];
      if (receiptFile && (!allowedTypes.includes(receiptFile.type) || receiptFile.size > 5 * 1024 * 1024)) {
        message.textContent = "JPG, PNG वा WEBP Screenshot मात्र (अधिकतम 5 MB) अपलोड गर्नुहोस्।";
        submitButton.disabled = false; submitButton.textContent = "Payment Request पठाउनुहोस्"; return;
      }
      let receiptPath = null;
      if (receiptFile) {
        const extension = receiptFile.type === "image/jpeg" ? "jpg" : receiptFile.type.split("/")[1];
        receiptPath = activeUserId + "/receipts/" + crypto.randomUUID() + "." + extension;
        const { error: uploadError } = await supabase.storage.from("payment-receipts").upload(receiptPath, receiptFile, { contentType: receiptFile.type, upsert: false });
        if (uploadError) {
          message.textContent = "Screenshot Upload भएन: " + uploadError.message;
          submitButton.disabled = false; submitButton.textContent = "Payment Request पठाउनुहोस्"; return;
        }
      }
      const { error } = await supabase.rpc("submit_faculty_payment_request", {
        p_faculty_code: code,
        p_plan_code: planCode,
        p_transaction_reference: document.getElementById("paymentReference").value.trim(),
        p_payer_name: document.getElementById("paymentPayerName").value.trim() || null,
        p_payer_phone: document.getElementById("paymentPayerPhone").value.trim() || null,
        p_receipt_path: receiptPath
      });
      if (error) {
        if (receiptPath) await supabase.storage.from("payment-receipts").remove([receiptPath]);
        message.textContent = error.message || "Payment Request पठाउन सकिएन।";
        submitButton.disabled = false; submitButton.textContent = "Payment Request पठाउनुहोस्"; return;
      }
      message.textContent = "Payment Request सुरक्षित भयो। Admin ले बैंकमा रकम जाँच गरेपछि निर्णय हुनेछ।";
      form.reset(); submitButton.textContent = "Request पठाइयो";
      await loadMyPaymentRequests();
    });
    document.getElementById("backToMembershipPlans")?.addEventListener("click", () => {
      checkout.classList.add("hidden"); checkout.innerHTML = "";
      grid.querySelectorAll(".membership-plan-card").forEach(card => card.classList.remove("selected"));
      grid.scrollIntoView({behavior:"smooth",block:"nearest"});
    });
  });
  loadMyPaymentRequests();
}
setupPlanCheckout();
