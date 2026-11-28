/* __MARKETPLACE_ASSETS__ */
const pageSize = 20;
const publicReq = "id,title,role,sector,skills,experience,mode,city,engagement,start,summary,created_at";
const publicCandidate = "id,role,skills,experience,mode,city,start,summary";
const identity = request => {
  const id = request.headers.get("oai-authenticated-user-id");
  const email = request.headers.get("oai-authenticated-user-email");
  return id && email ? { id, email: email.toLowerCase(), source: "sites" } : null;
};
const isStaff = (user, env) => Boolean(user?.source === "sites" && (env.CLOUDCXO_TEAM_EMAILS || "")
  .toLowerCase().split(",").map(value => value.trim()).includes(user.email));
const reply = (data, status = 200, extraHeaders = {}) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...extraHeaders },
});
class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const fail = (message, status) => { throw new RequestError(message, status); };
const statement = (db, sql, ...args) => db.prepare(sql).bind(...args);
const one = (db, sql, ...args) => statement(db, sql, ...args).first();
const many = async (db, sql, ...args) => (await statement(db, sql, ...args).all()).results;
const changed = async (db, sql, ...args) => (await statement(db, sql, ...args).run()).meta.changes;
const normalized = value => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
const skills = value => JSON.parse(value);
const roleView = row => ({ ...row, skills: skills(row.skills) });
const lookups = { modes: ["Remote", "Hybrid", "Onsite"], engagements: ["Fractional", "Interim", "Project-based", "Contract", "Permanent"] };
const sessionName = "__Host-cloudcxo_session";
const sessionAge = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();
const randomText = size => Array.from(crypto.getRandomValues(new Uint8Array(size)), byte => byte.toString(16).padStart(2, "0")).join("");
const hex = value => Array.from(new Uint8Array(value), byte => byte.toString(16).padStart(2, "0")).join("");
const digest = async value => hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
const equalSecret = (a, b) => {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
};
const cookie = (value, age) => `${sessionName}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;

function tokenFrom(request) {
  return request.headers.get("cookie")?.split(";").map(value => value.trim())
    .find(value => value.startsWith(sessionName + "="))?.slice(sessionName.length + 1);
}
async function emailIdentity(request, db) {
  const token = tokenFrom(request);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const account = await one(db, `SELECT a.id,a.email FROM email_accounts a JOIN email_sessions s ON s.account_id=a.id
    WHERE s.token_hash=? AND s.expires_at>?`, await digest(token), Date.now());
  return account ? { ...account, source: "email" } : null;
}
async function passwordHash(password, salt, pepper) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const protectedValue = await crypto.subtle.sign("HMAC", key, encoder.encode(password));
  const material = await crypto.subtle.importKey("raw", protectedValue, "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 100000 }, material, 256));
}
function authFields(input, enforceLength = true) {
  const email = field(input, "email", 180).toLowerCase();
  const password = input.password;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Enter a valid email address.");
  if (typeof password !== "string" || password.length > 256 || !password.length || (enforceLength && password.length < 12))
    fail(enforceLength ? "Use a password with at least 12 characters." : "Enter your password.");
  return { email, password };
}
async function throttle(db, request, email, action) {
  const window = Math.floor(Date.now() / 900_000);
  const ip = request.headers.get("cf-connecting-ip") || "";
  const keys = [[await digest(action + ":" + ip + ":" + email), 8]];
  if (ip) keys.push([await digest(action + ":network:" + ip), 40]);
  for (const [key, limit] of keys) {
    const row = await one(db, `INSERT INTO auth_attempts(key,bucket,attempts) VALUES(?,?,1)
      ON CONFLICT(key,bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts`, key, window);
    if (row.attempts > limit) fail("Too many attempts. Try again in a few minutes.", 429);
  }
  if (Math.random() < 0.025) await changed(db, "DELETE FROM auth_attempts WHERE bucket<?", window - 4);
}
async function openSession(db, id, password, extra = {}) {
  const token = randomText(32);
  const [, session] = await db.batch([
    statement(db, "DELETE FROM email_sessions WHERE expires_at<=?", Date.now()),
    statement(db, `INSERT INTO email_sessions(token_hash,account_id,expires_at)
      SELECT ?,id,? FROM email_accounts WHERE id=? AND password_hash=?`, await digest(token), Date.now() + sessionAge * 1000, id, password),
  ]);
  if (!session.meta.changes) fail("Your password changed. Sign in again.", 409);
  return reply({ signedIn: true, ...extra }, 200, { "set-cookie": cookie(token, sessionAge) });
}
async function emailAuth(path, request, env, input) {
  const db = env.DB;
  if (path === "/api/auth/signout") {
    const token = tokenFrom(request);
    if (token && /^[a-f0-9]{64}$/.test(token)) await changed(db, "DELETE FROM email_sessions WHERE token_hash=?", await digest(token));
    return reply({ signedIn: false }, 200, { "set-cookie": cookie("", 0) });
  }
  const action = path.split("/").at(-1);
  if (!["signup", "signin", "recover"].includes(action)) fail("Page not found.", 404);
  if (typeof env.CLOUDCXO_PASSWORD_PEPPER !== "string" || env.CLOUDCXO_PASSWORD_PEPPER.length < 32)
    fail("Email sign-in is temporarily unavailable.", 503);
  const { email, password } = authFields(input, action !== "signin");
  await throttle(db, request, email, action);
  if (action === "signup") {
    const id = "email:" + crypto.randomUUID();
    const salt = randomText(16);
    const recovery = randomText(16);
    const passwordDigest = await passwordHash(password, salt, env.CLOUDCXO_PASSWORD_PEPPER);
    const rows = await changed(db, `INSERT INTO email_accounts(id,email,salt,password_hash,recovery_hash,created_at) VALUES(?,?,?,?,?,?)
      ON CONFLICT(email) DO NOTHING`, id, email, salt, passwordDigest, await digest(recovery), Date.now());
    if (!rows) fail("This email already has an account. Sign in or use your recovery code.", 409);
    return openSession(db, id, passwordDigest, { recovery });
  }
  const account = await one(db, "SELECT id,salt,password_hash,recovery_hash FROM email_accounts WHERE email=?", email);
  if (action === "signin") {
    const hash = await passwordHash(password, account?.salt || "00000000000000000000000000000000", env.CLOUDCXO_PASSWORD_PEPPER);
    if (!account || !equalSecret(hash, account.password_hash)) fail("Email or password is incorrect.", 401);
    return openSession(db, account.id, hash);
  }
  const code = field(input, "recovery code", 64).toLowerCase().replace(/[\s-]/g, "");
  const recoveryHash = await digest(code);
  if (!account || !/^[a-f0-9]{32}$/.test(code) || !equalSecret(recoveryHash, account.recovery_hash))
    fail("Email or recovery code is incorrect.", 401);
  const salt = randomText(16);
  const recovery = randomText(16);
  const nextRecoveryHash = await digest(recovery);
  const passwordDigest = await passwordHash(password, salt, env.CLOUDCXO_PASSWORD_PEPPER);
  const [updated] = await db.batch([
    statement(db, "UPDATE email_accounts SET salt=?,password_hash=?,recovery_hash=? WHERE id=? AND recovery_hash=?",
      salt, passwordDigest, nextRecoveryHash, account.id, recoveryHash),
    statement(db, `DELETE FROM email_sessions WHERE account_id=? AND EXISTS (
      SELECT 1 FROM email_accounts WHERE id=? AND recovery_hash=?)`, account.id, account.id, nextRecoveryHash),
  ]);
  if (!updated.meta.changes) fail("That recovery code has already been used.", 409);
  return openSession(db, account.id, passwordDigest, { recovery });
}

function field(input, name, max, required = true) {
  const value = typeof input[name] === "string" ? input[name].trim() : "";
  if ((required && !value) || value.length > max) fail(`Enter a valid ${name} up to ${max} characters.`);
  return value;
}
function safeText(input, name, max, required = true) {
  const value = field(input, name, max, required);
  if (/[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:https?:\/\/|www\.|linkedin\.com)|\+?\d(?:[\s().-]*\d){7,}/i.test(value))
    fail(`Keep contact information and links out of ${name}.`);
  return value;
}
function checkPrivateNames(values, names) {
  const words = value => normalized(value).replace(/[^\p{L}\p{N}]+/gu, " ");
  const publicText = " " + values.map(words).join(" ") + " ";
  if (names.filter(name => words(name).length >= 4).some(name => publicText.includes(" " + words(name) + " ")))
    fail("Remove your private name or company name from the public description.");
}
function contact(input) {
  const email = field(input, "email", 180);
  const phone = field(input, "phone", 35);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Enter a valid email address.");
  if (!/^\+?[\d ()-]+$/.test(phone) || phone.replace(/\D/g, "").length < 7) fail("Enter a valid phone number.");
  return { name: field(input, "name", 100), email, phone, consent: input.consent === true ? 1 : 0 };
}
function portfolioUrl(input) {
  const value = field(input, "portfolio", 200, false);
  if (!value) return "";
  let url;
  try { url = new URL(value); } catch { fail("Enter a valid portfolio or LinkedIn URL."); }
  if (url.protocol !== "https:" || url.username || url.password) fail("Use an HTTPS portfolio or LinkedIn URL.");
  return value;
}
function roleData(input) {
  const experience = input.experience;
  const mode = field(input, "mode", 12);
  if (!Number.isInteger(experience) || experience < 0 || experience > 65) fail("Enter years of experience from 0 to 65.");
  if (!lookups.modes.includes(mode)) fail("Select a work mode.");
  const city = safeText(input, "city", 70, mode !== "Remote");
  const skillList = Array.from(new Set(safeText(input, "skills", 420).split(",").map(normalized).filter(Boolean)));
  if (skillList.length < 1 || skillList.length > 18 || skillList.some(value => value.length > 48)) fail("Enter 1 to 18 comma-separated skills.");
  const start = field(input, "start", 10, false);
  if (start && (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(Date.parse(start)) || new Date(start).toISOString().slice(0, 10) !== start))
    fail("Enter a valid start or availability date.");
  return [safeText(input, "role", 100), JSON.stringify(skillList), experience, mode, mode === "Remote" ? "" : city, start, safeText(input, "summary", 1400)];
}

const roleAliases = new Map([
  ["fde","forward deployed engineer"], ["forward deployment engineer","forward deployed engineer"],
  ["power apps developer","power platform developer"], ["powerapps developer","power platform developer"],
  ["chief ai officer","caio"], ["chief data officer","cdo"], ["chief financial officer","cfo"],
  ["chief technology officer","cto"], ["chief information officer","cio"], ["chief information security officer","ciso"],
]);
const canonicalRole = value => {
  const key = normalized(value).replace(/^fractional /, "").replace(/ \([a-z]+\)$/, "");
  return roleAliases.get(key) || key;
};
const skillAliases = new Map([["powerapps", "power apps"], ["ms power apps", "power apps"], ["llmops", "mlops"], ["k8s", "kubernetes"], ["js", "javascript"]]);
const canonicalSkill = value => skillAliases.get(normalized(value)) || normalized(value);
const canonicalCity = value => normalized(value) === "bangalore" ? "bengaluru" : normalized(value);
export function scoreMatch(requirement, candidate) {
  const required = [...new Set(skills(requirement.skills).map(canonicalSkill))];
  const offered = new Set(skills(candidate.skills).map(canonicalSkill));
  const matched = required.filter(value => offered.has(value));
  const location = requirement.mode === candidate.mode && (requirement.mode === "Remote" ||
    canonicalCity(requirement.city) === canonicalCity(candidate.city));
  const points = {
    skills: Math.round(55 * matched.length / Math.max(required.length, 1)),
    role: canonicalRole(requirement.role) === canonicalRole(candidate.role) ? 20 : 0,
    experience: requirement.experience === 0 ? 15 : Math.min(15, Math.round(15 * candidate.experience / requirement.experience)),
    work: location ? 10 : 0,
  };
  return { score: Object.values(points).reduce((a, b) => a + b, 0), points, matched, missing: required.filter(value => !offered.has(value)) };
}
function offsetOf(url) {
  const value = Number(url.searchParams.get("offset") || 0);
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
function ranked(rows, getScore, offset) {
  const sorted = rows.map(row => ({ ...roleView(row), match: getScore(row) }))
    .sort((a, b) => b.match.score - a.match.score || a.id.localeCompare(b.id));
  return { items: sorted.slice(offset, offset + pageSize), total: sorted.length };
}

async function publicBoard(db, url) {
  const query = (url.searchParams.get("q") || "").trim().slice(0, 100);
  const search = `%${query}%`;
  const mode = lookups.modes.includes(url.searchParams.get("mode")) ? url.searchParams.get("mode") : "";
  const where = "status='published' AND (title LIKE ? OR role LIKE ? OR skills LIKE ? OR sector LIKE ?) AND (?='' OR mode=?)";
  const args = [search, search, search, search, mode, mode];
  const [rows, count] = await Promise.all([
    many(db, `SELECT ${publicReq} FROM requirements WHERE ${where} ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`, ...args, pageSize, offsetOf(url)),
    one(db, `SELECT COUNT(*) AS total FROM requirements WHERE ${where}`, ...args),
  ]);
  return { items: rows.map(roleView), total: count.total };
}

async function workspace(db, user) {
  const [customer, candidate, requirements, introductions] = await Promise.all([
    one(db, "SELECT name,company,email,phone,consent FROM customer_accounts WHERE owner=?", user.id),
    one(db, "SELECT * FROM candidates WHERE owner=?", user.id),
    many(db, `SELECT ${publicReq},status,budget FROM requirements WHERE owner=? ORDER BY created_at DESC`, user.id),
    many(db, `SELECT i.requirement_id,i.candidate_id,i.status,r.title,c.role,r.owner=? AS is_customer
      FROM introductions i JOIN requirements r ON r.id=i.requirement_id JOIN candidates c ON c.id=i.candidate_id
      WHERE r.owner=? OR c.owner=? ORDER BY i.created_at DESC`, user.id, user.id, user.id),
  ]);
  return { customer, candidate: candidate ? roleView(candidate) : null, requirements: requirements.map(roleView), introductions };
}

async function teamQueue(db) {
  const [requirements, candidates, introductions] = await Promise.all([
    many(db, `SELECT r.*,a.company,a.name,a.email,a.phone FROM requirements r JOIN customer_accounts a ON a.owner=r.owner
      WHERE r.status='pending' ORDER BY r.created_at LIMIT 100`),
    many(db, "SELECT * FROM candidates WHERE status='pending' ORDER BY updated_at LIMIT 100"),
    many(db, `SELECT i.requirement_id,i.candidate_id,r.title,c.role,c.name,c.email,c.phone,a.company,a.name AS customer_name,
      a.email AS customer_email,a.phone AS customer_phone,a.consent AS customer_consent,c.consent AS candidate_consent
      FROM introductions i JOIN requirements r ON r.id=i.requirement_id JOIN candidates c ON c.id=i.candidate_id
      JOIN customer_accounts a ON a.owner=r.owner WHERE i.status='pending' ORDER BY i.created_at LIMIT 100`),
  ]);
  return { requirements: requirements.map(roleView), candidates: candidates.map(roleView), introductions };
}

async function readApi(path, db, user, staff, url) {
  if (path === "/api/workspace") return workspace(db, user);
  if (path === "/api/team") {
    if (!staff) fail("Team access is required.", 403);
    return teamQueue(db);
  }
  if (path === "/api/recommended") {
    const candidate = await one(db, "SELECT * FROM candidates WHERE owner=? AND status!='withdrawn'", user.id);
    if (!candidate) fail("Create your candidate profile first.", 409);
    const rows = await many(db, `SELECT ${publicReq} FROM requirements WHERE status='published' AND owner<>?`, user.id);
    return ranked(rows, row => scoreMatch(row, candidate), offsetOf(url));
  }
  if (path === "/api/matches") {
    const requirement = await one(db, "SELECT * FROM requirements WHERE id=? AND owner=? AND status='published'", url.searchParams.get("id"), user.id);
    if (!requirement) fail("A published requirement you own is needed.", 404);
    const rows = await many(db, `SELECT ${publicCandidate} FROM candidates WHERE status='approved' AND owner<>?`, user.id);
    return ranked(rows, row => scoreMatch(requirement, row), offsetOf(url));
  }
  if (path === "/api/contact") {
    const row = await one(db, `SELECT r.owner AS buyer,c.owner AS talent,a.company,a.name AS buyer_name,a.email AS buyer_email,
      a.phone AS buyer_phone,c.name AS talent_name,c.email AS talent_email,c.phone AS talent_phone
      FROM introductions i JOIN requirements r ON r.id=i.requirement_id JOIN candidates c ON c.id=i.candidate_id
      JOIN customer_accounts a ON a.owner=r.owner
      WHERE i.requirement_id=? AND i.candidate_id=? AND i.status='approved' AND r.status='published' AND c.status='approved'
       AND a.consent=1 AND c.consent=1 AND (r.owner=? OR c.owner=?)`,
    url.searchParams.get("requirement"), url.searchParams.get("candidate"), user.id, user.id);
    if (!row) fail("CloudCXO has not approved contact sharing for this introduction.", 403);
    return row.buyer === user.id ? { name: row.talent_name, email: row.talent_email, phone: row.talent_phone }
      : { company: row.company, name: row.buyer_name, email: row.buyer_email, phone: row.buyer_phone };
  }
  fail("Page not found.", 404);
}

async function writeApi(path, db, user, staff, input) {
  if (path === "/api/customer") {
    const info = contact(input);
    const company = field(input, "company", 140);
    await db.batch([
      statement(db, `INSERT INTO customer_accounts(owner,name,company,email,phone,consent) VALUES(?,?,?,?,?,?)
        ON CONFLICT(owner) DO UPDATE SET name=excluded.name,company=excluded.company,email=excluded.email,phone=excluded.phone,consent=excluded.consent`,
      user.id, info.name, company, info.email, info.phone, info.consent),
      statement(db, `UPDATE introductions SET status='declined',reviewed_by=NULL,reviewed_at=NULL WHERE status IN ('pending','approved')
        AND requirement_id IN (SELECT id FROM requirements WHERE owner=?)`, user.id),
    ]);
    return { saved: true };
  }
  if (path === "/api/requirements") {
    const customer = await one(db, "SELECT name,company FROM customer_accounts WHERE owner=?", user.id);
    if (!customer) fail("Register as a customer first.", 409);
    const [role, skillList, experience, mode, city, start, summary] = roleData(input);
    const engagement = field(input, "engagement", 30);
    const title = safeText(input, "title", 110);
    const sector = safeText(input, "sector", 80);
    checkPrivateNames([title, sector, role, skillList, city, summary], [customer.name, customer.company]);
    if (!lookups.engagements.includes(engagement)) fail("Select an engagement type.");
    const budget = field(input, "budget", 90, false);
    await changed(db, "INSERT INTO requirements(id,owner,title,role,sector,skills,experience,mode,city,engagement,start,summary,budget) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
      crypto.randomUUID(), user.id, title, role, sector, skillList, experience, mode, city, engagement, start, summary, budget);
    return { saved: true };
  }
  if (path === "/api/candidate") {
    const info = contact(input);
    const fields = roleData(input);
    checkPrivateNames(fields.filter(value => typeof value === "string"), [info.name]);
    await db.batch([
      statement(db, `INSERT INTO candidates(id,owner,name,email,phone,role,skills,experience,mode,city,start,summary,consent,rate,portfolio) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(owner) DO UPDATE SET name=excluded.name,email=excluded.email,phone=excluded.phone,role=excluded.role,
        skills=excluded.skills,experience=excluded.experience,mode=excluded.mode,city=excluded.city,start=excluded.start,
        summary=excluded.summary,consent=excluded.consent,rate=excluded.rate,portfolio=excluded.portfolio,status='pending',updated_at=CURRENT_TIMESTAMP`,
      crypto.randomUUID(), user.id, info.name, info.email, info.phone, ...fields, info.consent, field(input, "rate", 90, false), portfolioUrl(input)),
      statement(db, `UPDATE introductions SET status='declined',reviewed_by=NULL,reviewed_at=NULL WHERE status IN ('pending','approved')
        AND candidate_id IN (SELECT id FROM candidates WHERE owner=?)`, user.id),
    ]);
    return { saved: true };
  }
  if (path === "/api/close") {
    const id = field(input, "id", 36);
    await db.batch([
      statement(db, "UPDATE requirements SET status='closed' WHERE id=? AND owner=?", id, user.id),
      statement(db, `UPDATE introductions SET status='declined' WHERE status IN ('pending','approved') AND requirement_id=?
        AND EXISTS(SELECT 1 FROM requirements WHERE id=? AND owner=?)`, id, id, user.id),
    ]);
    return { saved: true };
  }
  if (path === "/api/withdraw") {
    await db.batch([
      statement(db, "UPDATE candidates SET status='withdrawn',consent=0 WHERE owner=?", user.id),
      statement(db, `UPDATE introductions SET status='declined' WHERE status IN ('pending','approved')
        AND candidate_id IN (SELECT id FROM candidates WHERE owner=?)`, user.id),
    ]);
    return { saved: true };
  }
  if (path === "/api/introduction") {
    const req = field(input, "requirement", 36);
    const ownCandidate = await one(db, "SELECT id FROM candidates WHERE owner=? AND status='approved'", user.id);
    const candidate = field(input, "candidate", 36, false) || ownCandidate?.id;
    if (!candidate) fail("An approved candidate profile is required.", 409);
    const rows = await changed(db, `INSERT INTO introductions(requirement_id,candidate_id,requested_by)
      SELECT r.id,c.id,? FROM requirements r JOIN customer_accounts a ON a.owner=r.owner JOIN candidates c ON c.id=?
      WHERE r.id=? AND r.status='published' AND c.status='approved' AND r.owner<>c.owner
      AND (r.owner=? OR c.owner=?) AND a.consent=1 AND c.consent=1
      ON CONFLICT(requirement_id,candidate_id) DO UPDATE SET status='pending',requested_by=excluded.requested_by,
        created_at=CURRENT_TIMESTAMP,reviewed_by=NULL,reviewed_at=NULL WHERE introductions.status='declined'`,
    user.id, candidate, req, user.id, user.id);
    if (!rows) fail("Introduction unavailable. Both parties must consent, and the request may already exist.", 409);
    return { saved: true };
  }
  if (path === "/api/team/review") {
    if (!staff) fail("Team access is required.", 403);
    if (!["approve", "decline"].includes(input.action)) fail("Invalid review decision.");
    const approved = input.action === "approve";
    let count;
    if (input.kind === "requirement") {
      count = await changed(db, "UPDATE requirements SET status=? WHERE id=? AND status='pending'", approved ? "published" : "declined", field(input, "id", 36));
    } else if (input.kind === "candidate") {
      count = await changed(db, "UPDATE candidates SET status=? WHERE id=? AND status='pending'", approved ? "approved" : "declined", field(input, "id", 36));
    } else if (input.kind === "introduction") {
      count = await changed(db, `UPDATE introductions SET status=?,reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP
        WHERE requirement_id=? AND candidate_id=? AND status='pending' AND (?=0 OR EXISTS(
          SELECT 1 FROM requirements r JOIN customer_accounts a ON a.owner=r.owner JOIN candidates c ON c.id=introductions.candidate_id
          WHERE r.id=introductions.requirement_id AND r.status='published' AND c.status='approved' AND a.consent=1 AND c.consent=1))`,
      approved ? "approved" : "declined", user.id, field(input, "requirement", 36), field(input, "candidate", 36), approved ? 1 : 0);
    } else fail("Invalid review type.");
    if (!count) fail("This review is no longer pending or contact consent is unavailable.", 409);
    return { saved: true };
  }
  fail("Page not found.", 404);
}

function assetResponse(path, method) {
  const asset = ASSETS[path === "/" ? "/index.html" : path === "/marketplace/" ? "/marketplace" : path];
  if (!asset || !["GET", "HEAD"].includes(method)) return new Response("Not found", { status: 404 });
  return new Response(method === "HEAD" ? null : Uint8Array.from(atob(asset.body), char => char.charCodeAt(0)), {
    headers: {
      "content-type": asset.mime,
      "cache-control": asset.cache,
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      ...(path.startsWith("/marketplace") ? { "content-security-policy": "default-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'" } : {}),
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith("/api/")) return assetResponse(path, request.method);
    try {
      const db = env.DB;
      const user = await emailIdentity(request, db) || identity(request);
      const staff = isStaff(user, env);
      if (path === "/api/session" && request.method === "GET") return reply({ signedIn: Boolean(user), staff, ...(user ? { email: user.email, source: user.source } : {}) });
      if (path === "/api/requirements" && request.method === "GET") return reply(await publicBoard(db, url));
      if (request.method === "GET") {
        if (!user) fail("Sign in to continue.", 401);
        return reply(await readApi(path, db, user, staff, url));
      }
      if (request.method !== "POST") fail("Method not allowed.", 405);
      if (request.headers.get("origin") !== url.origin || !request.headers.get("content-type")?.startsWith("application/json"))
        fail("Invalid request origin.", 403);
      const body = await request.text();
      if (body.length > 12_000) fail("The form is too large.", 413);
      let input;
      try { input = JSON.parse(body); } catch { fail("Invalid form data."); }
      if (!input || typeof input !== "object" || Array.isArray(input)) fail("Invalid form data.");
      if (path.startsWith("/api/auth/")) return await emailAuth(path, request, env, input);
      if (!user) fail("Sign in to continue.", 401);
      return reply(await writeApi(path, db, user, staff, input));
    } catch (error) {
      return error instanceof RequestError ? reply({ error: error.message }, error.status)
        : reply({ error: "The marketplace could not complete that request. Try again shortly." }, 500);
    }
  },
};
