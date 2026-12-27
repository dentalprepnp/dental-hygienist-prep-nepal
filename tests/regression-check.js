#!/usr/bin/env node
// Lightweight regression guard: protects the app's local script links and core faculty files.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = process.cwd();
const failures = [];
const ok = (message) => console.log("PASS " + message);
const fail = (message) => failures.push(message);

const indexPath = path.join(root, "index.html");
const appPath = path.join(root, "app.js");
if (!fs.existsSync(indexPath) || !fs.existsSync(appPath)) {
  console.error("Required app entry files are missing.");
  process.exit(1);
}
const html = fs.readFileSync(indexPath, "utf8");
const app = fs.readFileSync(appPath, "utf8");

// Every local script linked from index.html must exist.
const scriptRefs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1]);
for (const ref of scriptRefs) {
  if (/^(https?:)?\/\//i.test(ref) || ref.startsWith("data:")) continue;
  const local = decodeURIComponent(ref.split("?")[0].split("#")[0]);
  if (!fs.existsSync(path.join(root, local))) fail("index.html references missing script: " + ref);
}
if (failures.length === 0) ok("all local index.html script references exist (" + scriptRefs.length + ")");

// Check core faculties are present and non-empty; this catches accidental removal/blank files.
const coreFacultyFiles = [
  "nhpc.js", "ha-module-v2.js", "physiotherapy.js", "bmlt.js", "mlt.js",
  "dha.js", "dental-pharmacy.js", "dental-materials.js", "oral-pathology.js",
  "oral-anatomy.js", "dental-public-health.js", "dental-radiology.js",
  "dental-ethics.js", "food-nutrition.js", "epidemiology-community.js",
  "ophthalmic-science.js", "radiography.js", "radiotherapy.js", "ott.js",
  "bsc-anesthesia.js"
];
for (const file of coreFacultyFiles) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) fail("core faculty file missing: " + file);
  else if (fs.statSync(p).size < 1000) fail("core faculty file unexpectedly small: " + file);
}
if (failures.length === 0) ok("all " + coreFacultyFiles.length + " core faculty files exist and are non-empty");

// Ensure each subject hub's target view is present in the HTML.
const subjectMetaBlock = app.match(/const subjectMeta\s*=\s*\{[\s\S]*?\n\};/);
if (!subjectMetaBlock) fail("subjectMeta registry not found in app.js");
else {
  const ids = [...subjectMetaBlock[0].matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)].map(m => m[1]);
  for (const id of ids) {
    if (!html.includes('id="' + id + 'View"')) fail("subject target view missing from index.html: " + id + "View");
  }
  if (failures.length === 0) ok("subject hub registry targets are present (" + ids.length + ")");
}


// Faculty navigation integrity: every visible faculty card must have a real view
// and a lazy-loader entry, and every lazy-loaded script must exist locally.
const viewIds = new Set([...html.matchAll(/id=["']([^"']+View)["']/g)].map(m => m[1].replace(/View$/, "")));
const tabKeys = new Set([...html.matchAll(/class=["\'][^"\']*track-card[^"\']*["\'][^>]*data-tab=["\']([^"\']+)["\']/g)].map(m => m[1]));
const lazyBlock = html.match(/const byDestination\s*=\s*\{([\s\S]*?)\n \};/);
if (!lazyBlock) fail("faculty lazy-loader registry not found in index.html");
else {
  const lazyKeys = new Set([...lazyBlock[1].matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)].map(m => m[1]));
  for (const key of tabKeys) {
    if (!viewIds.has(key)) fail("faculty card has no matching view: " + key + "View");
    if (!lazyKeys.has(key)) fail("faculty card has no lazy-loader registry entry: " + key);
  }
  for (const key of lazyKeys) {
    const target = key === "basicPeriodontology" ? "nhpc" : key;
    if (!viewIds.has(target)) fail("lazy-loader destination view missing: " + target + "View");
  }
  const lazyScripts = [...lazyBlock[1].matchAll(/["']([^"']+\.js(?:\?[^"']*)?)["']/g)].map(m => m[1]);
  for (const ref of lazyScripts) {
    const local = decodeURIComponent(ref.split("?")[0].split("#")[0]);
    if (!fs.existsSync(path.join(root, local))) fail("lazy-loader references missing faculty script: " + ref);
  }
  if (failures.length === 0) ok("faculty cards, destination views, and lazy-loaded scripts are connected (" + tabKeys.size + " cards)");
}
if (!html.includes("Universal navigation recovery after lazy module loading")) {
  fail("universal faculty view recovery fallback missing from index.html");
}

const ophthalmicSource = fs.readFileSync(path.join(root, "ophthalmic-science.js"), "utf8");

// Ophthalmic Topic 1 notes must show the separated Practice MCQ count.
if (!ophthalmicSource.includes("firstPracticeBank.length+'</b><small>Practice MCQs</small>")) fail("Ophthalmic Topic 1 notes display a stale MCQ count");
else if (failures.length === 0) ok("Ophthalmic Topic 1 notes show the separated Practice MCQ count");
// Ophthalmic Topic 1 practice answers must use the separated practice bank, not the unfiltered source bank.
if (!ophthalmicSource.includes("const q=firstPracticeBank[i].q;const box=root.querySelector(\"#oph-exp-\"+i);")) fail("Ophthalmic Topic 1 practice answer review is not aligned with its separated practice bank");
else if (failures.length === 0) ok("Ophthalmic Topic 1 answer review follows the separated practice question bank");

// Ophthalmic Science topic-specific answer review and mock timing must stay aligned.
for (let n = 2; n <= 13; n++) {
  const bank = ["", "", "secondBank", "thirdBank", "fourthBank", "fifthBank", "sixthBank", "seventhBank", "eighthBank", "ninthBank", "tenthBank", "eleventhBank", "twelfthBank", "thirteenthBank"][n];
  const handler = ophthalmicSource.slice(ophthalmicSource.indexOf('const answer' + n + '=target.closest("[data-oph' + n + '-answer]")'));
  if (!handler.startsWith('const answer' + n + '=') || !handler.slice(0, 700).includes(bank + '[')) fail("Ophthalmic Topic " + n + " answer review is not mapped to its own question bank");
}
if (!ophthalmicSource.includes("const MOCK_SET_SIZE=100;") || !ophthalmicSource.includes("const MOCK_MINUTES_PER_QUESTION=0.6;") || !ophthalmicSource.includes("Math.min(activeMockBank.length-1,mockIndex+1)")) fail("Ophthalmic 100-question / 60-minute mock settings or next navigation are incorrect");
else if (failures.length === 0) ok("Ophthalmic topic answer handlers and 100-question / 60-minute mock settings are aligned");

// Ophthalmic unfinished mock attempts must persist and restore per signed-in user.
for (const token of ["localStorage.getItem(MOCK_STORAGE_KEY)","localStorage.setItem(MOCK_STORAGE_KEY","function restoreMock(setIndex)","function persistMock()","Resume Set ","persistMock();showFullMock();"]) {
  if (!ophthalmicSource.includes(token)) fail("Ophthalmic mock resume persistence is missing: " + token);
}
if (!ophthalmicSource.includes("window.HLPAuthUser.id") || !ophthalmicSource.includes("mockDeadline<=Date.now()")) fail("Ophthalmic mock resume is not user-scoped or does not respect expired deadlines");
else if (failures.length === 0) ok("Ophthalmic mock progress is saved per user and can be resumed with its original deadline");

// Ophthalmic mock bank must not reintroduce the duplicated pachymetry stem.
if (!ophthalmicSource.includes("Optical coherence tomography (OCT) primarily provides:") || !ophthalmicSource.includes("cross-sectional images of retinal structures")) fail("Ophthalmic mock duplicate replacement is missing");
else if (failures.length === 0) ok("Ophthalmic mock bank includes the replacement OCT question");

// HA in-module navigation must offer a real step-back action and load the versioned module.
const haModule = fs.readFileSync(path.join(root, "ha-module-v2.js"), "utf8");
if (!haModule.includes("function backScreen()") || !haModule.includes('data-ha2="back"')) {
  fail("HA step-by-step Back navigation handler/button missing");
} else ok("HA study screens include an in-module Back action");
if (!lazyBlock || !/ha:\["ha-module-v2\.js\?v=\d+"\]/.test(lazyBlock[1])) fail("HA navigation module is not registered for on-demand loading");
const swPath = path.join(root, "sw.js");
const sw = fs.readFileSync(swPath, "utf8");
const precacheBlock = sw.match(/const ASSETS=\[([\s\S]*?)\];/);
if (!precacheBlock || /ha-module-v2\.js/.test(precacheBlock[1])) fail("HA module is still precached during app installation");
else ok("HA module is excluded from install precache and is fetched on demand");

// Radiotherapy must expose a complete 100-question, 60-minute mock with a 50% app pass benchmark.
const radiotherapySource = fs.readFileSync(path.join(root, "radiotherapy.js"), "utf8");
if (!radiotherapySource.includes("const fullMockBank=[...mock,...imagingMock,...radiationMock,...equipmentMock,...advancedMock,...coreMock]") ||
    !radiotherapySource.includes('mode==="fullMock"?pool.slice().sort(()=>Math.random()-0.5).slice(0,100)') ||
    !radiotherapySource.includes("left=3600") || !radiotherapySource.includes("passed=pct>=50")) {
  fail("Radiotherapy full-syllabus mock is not configured for 100 questions, 60 minutes, and 50% pass");
} else ok("Radiotherapy full-syllabus mock uses 100 questions, 60 minutes, and a 50% app pass benchmark");

// Student Help must not disclose administrative or private platform information.
const helpPath = path.join(root, "supabase", "functions", "student-help", "index.ts");
const helpSource = fs.readFileSync(helpPath, "utf8");
if (!/Never reveal, infer, enumerate, or provide access to admin dashboards/.test(helpSource) || !/student records, payment records, internal settings/.test(helpSource)) fail("Student Help privacy guard for admin-only and private information is missing");
else ok("Student Help prompt blocks disclosure of admin-only and private information");

// Security regression checks for membership, payment, progress, and admin RPCs.
const schemaSql = fs.readFileSync(path.join(root, "supabase", "schema.sql"), "utf8");
for (const table of ["profiles", "user_roles", "user_progress", "mock_attempts", "bookmarks", "wrong_answers"]) {
  if (!new RegExp("alter table public\\." + table + " enable row level security", "i").test(schemaSql)) {
    fail("RLS is not enabled for private student table: " + table);
  }
}
for (const table of ["user_progress", "mock_attempts", "bookmarks", "wrong_answers"]) {
  if (!new RegExp("auth\\.uid\\(\\) = user_id", "i").test(schemaSql)) {
    fail("Student-owned row policy is missing from schema.sql: " + table);
    break;
  }
}
if (failures.length === 0) ok("Student profile, role, progress, mock, bookmark, and wrong-answer tables have RLS enabled");

const membershipSql = fs.readFileSync(path.join(root, "supabase", "membership.sql"), "utf8");
const planSql = fs.readFileSync(path.join(root, "supabase", "fixed-membership-plans.sql"), "utf8");
const paymentSql = fs.readFileSync(path.join(root, "supabase", "manual-qr-payments.sql"), "utf8");
if (!/create policy "Students read own membership"[\s\S]*?auth\.uid\(\) = user_id/i.test(membershipSql)) fail("Membership rows are not restricted to the owning student");
if (!/create policy "Students read own payment history"[\s\S]*?auth\.uid\(\) = user_id/i.test(membershipSql)) fail("Payment history is not restricted to the owning student");
if (!/revoke all on function public\.complete_verified_membership_payment\(text,text,jsonb\) from public, anon, authenticated/i.test(planSql) || !/grant execute on function public\.complete_verified_membership_payment\(text,text,jsonb\) to service_role/i.test(planSql)) fail("Verified payment activation RPC is not service-role-only");
if (!/if v_admin_id is null or not exists[\s\S]*?public\.admin_users where user_id = v_admin_id/i.test(paymentSql)) fail("Manual payment approval is missing its admin authorization check");
else if (failures.length === 0) ok("Membership, payment-history, verified-payment, and manual-payment admin guards are present");
const adminPortalJs = fs.readFileSync(path.join(root, "admin-portal.js"), "utf8");
if (!/data-faculty-code=.*faculty_code/.test(adminPortalJs) ||
    !/from\("faculty_memberships"\)[\s\S]*?eq\("faculty_code",facultyCode\)/.test(adminPortalJs) ||
    !/from\("memberships"\)/.test(adminPortalJs)) {
  fail("Manual payment approval must verify faculty-specific memberships as well as legacy memberships");
}

const liveAdminSql = fs.readFileSync(path.join(root, "supabase", "migrations", "202611230003_weekly_live_exam_admin_schedule_and_paper.sql"), "utf8");
for (const fn of ["hlp_admin_schedule_live_exam", "hlp_admin_build_live_exam_paper", "hlp_admin_publish_live_exam_schedule"]) {
  const start = liveAdminSql.indexOf("create or replace function public." + fn);
  const end = liveAdminSql.indexOf("$;", start);
  if (start < 0 || end < 0 || !liveAdminSql.slice(start, end).includes("hlp_is_live_exam_admin()")) {
    fail("Live exam admin RPC lacks an explicit admin check: " + fn);
  }
}
const batchSql = fs.readFileSync(path.join(root, "supabase", "migrations", "202611230004_weekly_live_exam_batch_all_faculties.sql"), "utf8");
if (!/create or replace function public\.hlp_admin_schedule_all_faculties[\s\S]*?hlp_is_live_exam_admin\(\)/i.test(batchSql)) fail("Batch live-exam scheduler is missing its admin check");
else if (failures.length === 0) ok("Live exam scheduling, paper building, and publishing RPCs require admin authorization");

const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
const popstateGuard = 'if(document.body.dataset.appPage!=="faculty"&&e.state&&["home","courses","notes","practice","profile"].includes(e.state.hlpTab))return;';
if (!appSource.includes(popstateGuard)) {
  fail("Bottom-navigation popstate entries are not isolated from faculty history routing");
} else if (failures.length === 0) ok("Bottom-navigation and faculty Back routing are separated to avoid double-handling");



// Subject cards must point to registered, authenticated lazy-load destinations.
if (lazyBlock) {
  const subjectKeys = [...html.matchAll(/class=["'][^"']*subject-card[^"']*["'][^>]*data-go=["']([^"']+)["']/g)].map(m => m[1]);
  const lazyKeys = new Set([...lazyBlock[1].matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)].map(m => m[1]));
  for (const key of subjectKeys) if (!lazyKeys.has(key)) fail("study subject card has no lazy-loader destination: " + key);
  if (!html.includes('if(!window.HLPAuthUser)')) fail("faculty lazy-loader login gate is missing");
  if (failures.length === 0) ok("study subject cards retain lazy-load destinations and the login gate (" + subjectKeys.length + " cards)");
}

// Faculty cards must pass through lazy loading before either capture-phase router opens them.
if (!app.includes('if(!card || card.dataset.hlpLazyReady!=="1") return;')) fail("window faculty router intercepts cards before lazy module loading");
if (!app.includes('if(!tabButton||tabButton.dataset.hlpLazyReady!=="1")return;')) fail("document faculty router intercepts cards before lazy module loading");
if (!html.includes('target.dataset.hlpLazyReady="1"') || !html.includes('target.dispatchEvent(new MouseEvent("click"')) fail("lazy-loader does not mark and re-dispatch a faculty card after loading");
if (failures.length === 0) ok("faculty card click order preserves lazy loading before navigation");

// Restoring cloud progress must not reload the page and interrupt an active study session.
const progressSyncSource = fs.readFileSync(path.join(root, "progress-sync.js"), "utf8");
const syncBlock = progressSyncSource.slice(progressSyncSource.indexOf("async function syncNow"), progressSyncSource.indexOf("function scheduleSync"));
if (!syncBlock.includes('new CustomEvent("dhpn:progress-restored")') || syncBlock.includes("location.reload")) fail("cloud progress restoration still reloads the page instead of refreshing summaries");
if (progressSyncSource.includes('dhpn:cloud-data-loaded') && progressSyncSource.includes('location.reload')) fail("stale cloud-data-loaded listener can still reload the active study page");
if (!app.includes('window.addEventListener("dhpn:progress-restored"') || !app.includes('"renderMCQDashboard","renderDailyStudyGoal","renderExamReadiness"')) fail("app progress summary refresh handler is missing");
else if (failures.length === 0) ok("cloud progress restoration refreshes summaries without interrupting MCQ/Mock navigation");


// The floating top Back pill is hidden; native browser/Android Back remains routed by popstate.
const cssSource = fs.readFileSync(path.join(root, "styles.css"), "utf8");
if (!cssSource.includes("#dhpnUniversalBack{display:none!important}")) fail("floating top Back button is not hidden by CSS");
if (!app.includes('window.addEventListener("popstate"')) fail("native browser/Android Back popstate handler is missing");
if (!app.includes('if(document.body.dataset.appPage==="faculty")return;')) fail("bottom-tab popstate handler can overwrite faculty Back routing");
else if (failures.length === 0) ok("floating top Back button is hidden while native Back navigation remains available");

// Parse-check every first-party root JavaScript file without executing browser code.
const jsFiles = fs.readdirSync(root).filter(f => f.endsWith(".js"));
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) fail("JavaScript syntax error in " + file + ": " + (result.stderr || result.stdout).trim());
}
if (failures.length === 0) ok("JavaScript syntax check passed (" + jsFiles.length + " files)");

if (failures.length) {
  console.error("\nREGRESSION CHECK FAILED:");
  for (const message of failures) console.error("- " + message);
  process.exit(1);
}
console.log("\nRegression guard passed. This is a static integrity check; it does not replace real phone/browser testing or payment-access testing.");
