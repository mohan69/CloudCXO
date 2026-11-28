const content = document.querySelector("#content");
const message = document.querySelector("#message");
const account = document.querySelector("#account");
const modes = ["Remote", "Hybrid", "Onsite"];
const engagements = ["Fractional", "Interim", "Project-based", "Contract", "Permanent"];
const statusText = { pending: "Awaiting review", published: "Published", approved: "Approved", declined: "Review declined", closed: "Closed", withdrawn: "Withdrawn" };
let session = { signedIn: false, staff: false };
let currentView = new URL(location.href).searchParams.get("view") || "board";
let options = Object.fromEntries(new URLSearchParams(location.search));
let recovery = "";
let renderId = 0;
const pageSize = 20;
const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const signIn = () => "/signin-with-chatgpt?return_to=" + encodeURIComponent(location.pathname + location.search);
const action = (label, key, values = {}, style = "") =>
  `<button type="button" class="button ${style}" data-action="${key}" ${Object.entries(values).map(([name, value]) => `data-${name}="${escape(value)}"`).join(" ")}>${escape(label)}</button>`;
const pageLink = (label, view) => `<a class="button secondary" href="/marketplace?view=${view}" data-view="${view}">${label}</a>`;
const authLink = (label, view, next = "workspace") =>
  `<a href="/marketplace?view=${view}&amp;next=${next}" data-view="${view}" data-next="${next}">${label}</a>`;
const nextView = value => ["customer", "candidate", "board", "requirement", "workspace"].includes(value) ? value : "workspace";
const tag = value => `<span class="tag">${escape(value)}</span>`;
const status = key => tag(statusText[key] || key);
const tags = values => `<div class="meta">${values.filter(Boolean).map(tag).join("")}</div>`;
const list = (items, empty) => items ? `<div class="list">${items}</div>` : `<p class="empty">${empty}</p>`;

function showMessage(text, error = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("error", error);
}
async function api(path, data) {
  const response = await fetch(path, data === undefined ? { cache: "no-store" } : {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "The request could not be completed.");
  return payload;
}
const query = (path, values) => path + "?" + new URLSearchParams(values);

function matchInfo(match) {
  if (!match) return "";
  return `<details><summary>How the fit score was calculated</summary>
    <p>Required skills ${match.points.skills}/55 · Role ${match.points.role}/20 · Experience ${match.points.experience}/15 · Work mode and city ${match.points.work}/10</p>
    <p><strong>Matched skills</strong> ${escape(match.matched.join(", ") || "None")}</p>
    <p><strong>Skills to confirm</strong> ${escape(match.missing.join(", ") || "None")}</p>
    <p>Scores support shortlisting. CloudCXO reviews introductions.</p></details>`;
}

function requirementCard(row, buttons = "") {
  return `<article class="card">
    <div class="row"><h3>${escape(row.title)}</h3>${row.match ? `<span class="tag score">${row.match.score}/100 fit</span>` : row.status ? status(row.status) : ""}</div>
    ${tags([row.role, row.sector, row.engagement, row.mode, row.city, row.experience + "+ years", row.start && "Target start " + row.start])}
    <p>${escape(row.summary)}</p>${tags(row.skills)}${matchInfo(row.match)}
    ${buttons ? `<div class="actions">${buttons}</div>` : ""}
  </article>`;
}
function candidateCard(row, buttons = "") {
  return `<article class="card">
    <div class="row"><h3>${escape(row.role)} · profile ${escape(row.id.slice(0, 8))}</h3><span class="tag score">${row.match.score}/100 fit</span></div>
    ${tags([row.experience + " years", row.mode, row.city, row.start && "Available " + row.start])}
    <p>${escape(row.summary)}</p>${tags(row.skills)}${matchInfo(row.match)}
    <div class="actions">${buttons}</div>
  </article>`;
}

function pagination(total, offset) {
  if (total <= pageSize && !offset) return "";
  return `<div class="actions" aria-label="List pagination">
    ${offset > 0 ? action("Previous page", "page", { offset: Math.max(0, offset - pageSize) }, "secondary") : ""}
    <span>${total ? offset + 1 : 0}–${Math.min(offset + pageSize, total)} of ${total}</span>
    ${offset + pageSize < total ? action("Next page", "page", { offset: offset + pageSize }, "secondary") : ""}
  </div>`;
}
function select(name, label, values, current, optional = false) {
  return `<label>${label}<select name="${name}" ${optional ? "" : "required"}>
    <option value="">${optional ? "All work modes" : "Select an option"}</option>
    ${values.map(value => `<option${value === current ? " selected" : ""}>${escape(value)}</option>`).join("")}
  </select></label>`;
}
function textField(name, label, max, value = "", type = "text", required = true) {
  return `<label>${label}<input name="${name}" type="${type}" maxlength="${max}" value="${escape(value)}" ${required ? "required" : ""}></label>`;
}
function contactFields(record, customer) {
  return `${textField("name", "Your name", 100, record.name)}
    ${customer ? textField("company", "Company name", 140, record.company) : ""}
    ${textField("email", "Contact email", 180, record.email || session.email, "email")}
    ${textField("phone", "Phone number with country code", 35, record.phone, "tel")}
    <label class="wide check"><input type="checkbox" name="consent" ${record.consent ? "checked" : ""}>
    I agree that CloudCXO may share these contact details with the other party for an introduction it approves.</label>`;
}
function roleFields(record, candidate) {
  return `${textField("role", candidate ? "Primary role or expertise" : "Role to match", 100, record.role)}
    <label>${candidate ? "Years of relevant experience" : "Minimum years of relevant experience"}<input name="experience" type="number" min="0" max="65" step="1" value="${escape(record.experience ?? "")}" required></label>
    ${select("mode", candidate ? "Preferred work mode" : "Required work mode", modes, record.mode)}
    ${textField("city", "City for hybrid or onsite work", 70, record.city, "text", record.mode !== "Remote")}
    ${textField("start", candidate ? "Available from" : "Target start date", 10, record.start, "date", false)}
    ${textField("skills", "Relevant skills, separated by commas", 420, record.skills?.join(", "))}
    <label class="wide">${candidate ? "Services you offer and relevant delivery experience" : "Scope and expected deliverables"}
      <textarea name="summary" maxlength="1400" required>${escape(record.summary)}</textarea>
    </label>`;
}
function formPanel(form, record = {}) {
  const candidate = form === "candidate", customer = form === "customer";
  const title = candidate ? "Candidate registration" : customer ? "Customer registration" : "Post a requirement";
  const note = candidate || customer
    ? "Your contact details are private. The CloudCXO team reviews submissions. Any contact sharing requires both parties’ consent and team approval for the introduction."
    : "CloudCXO reviews each submission before it appears on the public board. Leave company and personal names, contact details, and links out of the listing.";
  const fields = candidate || customer ? contactFields(record, customer) : `${textField("title", "Public listing title", 110)}
    ${textField("sector", "Industry or sector", 80)}${select("engagement", "Engagement type", engagements)}
    ${textField("budget", "Budget range and currency (optional, team only)", 90, "", "text", false)}`;
  return `<div class="panel"><h2>${title}</h2><p>${note}</p>
    <form class="form-grid" data-form="${form}">${fields}
      ${customer ? "" : roleFields(record, candidate)}
      ${candidate ? textField("rate", "Expected rate and currency (optional, team only)", 90, record.rate, "text", false) +
        textField("portfolio", "Portfolio or LinkedIn URL (optional, team only)", 200, record.portfolio, "url", false) : ""}
      ${candidate ? '<p class="help wide">Your profile is shown without your name or contact details to customers reviewing matches. Keep names, links, and contact details out of the service description.</p>' : ""}
      <div class="actions wide"><button type="submit" class="button">${customer ? "Save customer details" : "Submit for review"}</button></div>
    </form></div>`;
}

function authPanel(kind, next) {
  const signup = kind === "signup", recover = kind === "recover";
  const title = signup ? (next === "customer" ? "Create a customer account" : next === "candidate" ? "Create a candidate account" : "Create a CloudCXO account") :
    recover ? "Reset your password" : "Sign in to CloudCXO";
  const note = signup ? "Registration is free. Use a company email, Gmail, or another email address. CloudCXO keeps your email private and vets contact details before sharing them for an approved introduction." :
    recover ? "Enter your account email and the recovery code you saved when you registered." : "Use the email and password you registered with.";
  return `<div class="panel"><h2>${title}</h2><p>${note}</p>
    <form class="form-grid" data-form="${kind}" data-next="${next}">
      <label>Email address<input name="email" type="email" autocomplete="username" maxlength="180" required></label>
      <label>${recover ? "New password" : "Password"}<input name="password" type="password" autocomplete="${signup || recover ? "new-password" : "current-password"}" maxlength="256" ${signup || recover ? 'minlength="12"' : ""} required></label>
      ${recover ? '<label class="wide">Recovery code<input name="recovery code" maxlength="64" autocomplete="off" spellcheck="false" required></label>' : ""}
      ${signup || recover ? '<p class="help wide">Use a password of at least 12 characters.</p>' : ""}
      <div class="actions wide"><button type="submit" class="button">${signup ? "Create free account" : recover ? "Reset password" : "Sign in"}</button></div>
    </form>
    <div class="actions">
      ${signup || recover ? authLink("Sign in", "signin", next) : authLink("Create a free account", "signup", next) + authLink("Use a recovery code", "recover", next)}
      ${kind === "signin" ? '<a href="/signin-with-chatgpt?return_to=%2Fmarketplace%3Fview%3Dworkspace" target="_top">Use previous marketplace sign-in</a>' : ""}
    </div></div>`;
}

async function board() {
  const { q = "", mode = "", offset = 0 } = options;
  const data = await api(query("/api/requirements", { q, mode, offset }));
  return `<div class="panel"><h2>Current requirements</h2>
    <p>Browse listings reviewed by CloudCXO. Company names and contact details stay private until CloudCXO approves an introduction.</p>
    <form class="filters" data-form="search">
      ${textField("q", "Search role, skill, or industry", 100, q, "search", false)}
      ${select("mode", "Work mode", modes, mode, true)}
      <button class="button secondary" type="submit">Search</button>
    </form>
    ${list(data.items.map(row => requirementCard(row, session.signedIn
      ? action("Request introduction", "introduce", { requirement: row.id }, "secondary")
      : authLink("Sign in to request an introduction", "signin", "board"))).join(""),
    q || mode ? "No published requirements match these filters." : "No requirements have been published yet. Customers can register and submit the first listing.")}
    ${pagination(data.total, offset)}</div>`;
}

function workspace(data) {
  const candidate = data.candidate;
  const ownRequirements = data.requirements.map(row => requirementCard(row,
    (row.status === "published" ? action("View candidate matches", "matches", { id: row.id }, "secondary") : "") +
    (["pending", "published"].includes(row.status) ? action("Close requirement", "close", { id: row.id }, "secondary") : ""))).join("");
  const introductions = data.introductions.map(row => `<article class="card"><div class="row"><h3>${escape(row.title)}</h3>${status(row.status)}</div>
    <p>${escape(row.is_customer ? row.role + " · profile " + row.candidate_id.slice(0, 8) : "Your introduction request")}</p>
    ${row.status === "approved" ? `<div class="actions">${action("View approved contact", "contact", { requirement: row.requirement_id, candidate: row.candidate_id }, "secondary")}</div>` : ""}</article>`).join("");
  return `<div class="panel"><h2>My workspace</h2>
    <p>Manage registrations, see match scores, and track introductions.</p>
    <div class="actions">${data.customer ? pageLink("Post a requirement", "requirement") + pageLink("Edit customer details", "customer") : pageLink("Register as a customer", "customer")}
    ${pageLink(candidate ? "Edit candidate profile" : "Register as a candidate", "candidate")}
    ${candidate && candidate.status !== "withdrawn" ? pageLink("See recommended requirements", "recommended") + action("Withdraw candidate profile", "withdraw", {}, "secondary") : ""}</div>
    ${candidate ? `<p class="help">Candidate profile ${status(candidate.status)}</p>` : ""}</div>
    <div class="panel"><h2>My requirements</h2>${list(ownRequirements, "You have not posted a requirement yet.")}</div>
    <div class="panel"><h2>Introductions</h2>${list(introductions, "No introductions requested yet.")}</div>`;
}

function team(queue) {
  const buttons = (kind, ids, permit = true) =>
    `<div class="actions">${permit ? action(kind === "introduction" ? "Approve contact sharing" : "Approve", "review", { kind, decision: "approve", ...ids }) : ""}
      ${action("Decline", "review", { kind, decision: "decline", ...ids }, "secondary")}</div>`;
  const contacts = row => `<p class="help"><strong>Private details</strong> ${[row.company, row.name, row.email, row.phone, row.budget, row.rate, row.portfolio].filter(Boolean).map(escape).join(" · ")}</p>`;
  return `<div class="panel"><h2>Team review</h2>
    <p>Check the public copy for identifying information. Confirm consent and vet both parties before approving an introduction.</p></div>
    <div class="panel"><h2>Requirements to review</h2>${list(queue.requirements.map(row => requirementCard(row, contacts(row) + buttons("requirement", { id: row.id }))).join(""), "No requirements waiting for review.")}</div>
    <div class="panel"><h2>Candidate profiles to review</h2>${list(queue.candidates.map(row => `<article class="card"><h3>${escape(row.role)}</h3>
      ${tags([row.experience + " years", row.mode, row.city, ...row.skills])}<p>${escape(row.summary)}</p>${contacts(row)}
      ${buttons("candidate", { id: row.id })}</article>`).join(""), "No candidates waiting for review.")}</div>
    <div class="panel"><h2>Introductions to review</h2>${list(queue.introductions.map(row => `<article class="card"><h3>${escape(row.title)}</h3>
      <p>Customer ${[row.company, row.customer_name, row.customer_email, row.customer_phone].map(escape).join(" · ")}</p>
      <p>Candidate ${[row.name, row.role, row.email, row.phone].map(escape).join(" · ")}</p>
      <p>${row.customer_consent && row.candidate_consent ? "Both parties have consented to approved introductions." : "Contact sharing consent is unavailable."}</p>
      ${buttons("introduction", { requirement: row.requirement_id, candidate: row.candidate_id }, row.customer_consent && row.candidate_consent)}
    </article>`).join(""), "No introductions waiting for review.")}</div>`;
}

async function page() {
  if (recovery && currentView === "save-recovery") return `<div class="panel"><h2>Save your recovery code</h2>
    <p>Store this code somewhere private. You’ll need it to reset your password, and CloudCXO displays it only once.</p>
    <p><strong><code>${escape(recovery.match(/.{4}/g).join("-"))}</code></strong></p>
    <div class="actions">${action("I’ve saved my code", "finish-auth")}</div></div>`;
  if (currentView === "board") return board();
  if (currentView === "team" && !session.staff) return `<div class="panel"><h2>Team review</h2><p>This view is available to authorized CloudCXO team members.</p>${session.source === "email" ? "<p>Sign out of your marketplace account to use your team sign-in.</p>" : `<a class="button" href="${signIn()}" target="_top">Team sign-in</a>`}</div>`;
  if (!session.signedIn) {
    if (["customer", "candidate"].includes(currentView)) return authPanel("signup", currentView);
    return authPanel(["signup", "recover"].includes(currentView) ? currentView : "signin", nextView(options.next || currentView));
  }
  if (currentView === "team") return team(await api("/api/team"));
  if (currentView === "matches" || currentView === "recommended") {
    const matches = currentView === "matches";
    const offset = options.offset || 0;
    const data = await api(query(matches ? "/api/matches" : "/api/recommended", { ...(matches ? { id: options.id } : {}), offset }));
    return `<div class="panel"><h2>${matches ? "Candidate matches" : "Recommended requirements"}</h2>
      <p>Fit scores use skills, role, experience, and work mode. Profiles and listings omit contact information.</p>
      ${list(data.items.map(row => {
        const ids = matches ? { requirement: options.id, candidate: row.id } : { requirement: row.id };
        const button = action("Request introduction", "introduce", ids);
        return matches ? candidateCard(row, button) : requirementCard(row, button);
      }).join(""), matches ? "No approved candidates are available yet." : "No published requirements are available yet.")}
      ${pagination(data.total, offset)}</div>`;
  }
  const data = await api("/api/workspace");
  if (currentView === "customer" || currentView === "candidate") return formPanel(currentView, data[currentView] || {});
  if (currentView === "requirement") return data.customer ? formPanel("requirement") : formPanel("customer");
  return workspace(data);
}

async function render() {
  const id = ++renderId;
  content.setAttribute("aria-busy", "true");
  account.textContent = session.signedIn ? "Sign out" : "Sign in";
  delete account.dataset.view;
  delete account.dataset.action;
  account.removeAttribute("target");
  if (session.source === "sites") {
    account.href = "/signout-with-chatgpt?return_to=%2Fmarketplace";
    account.target = "_top";
  } else if (session.signedIn) {
    account.href = "/marketplace";
    account.dataset.action = "signout";
  } else {
    const next = nextView(currentView);
    account.href = query("/marketplace", { view: "signin", next });
    account.dataset.view = "signin";
    account.dataset.next = next;
  }
  document.querySelector("#team-nav").hidden = !session.staff;
  try {
    const markup = await page();
    if (id === renderId) content.innerHTML = markup;
  } catch (error) {
    if (id === renderId) content.innerHTML = `<div class="panel"><h2>We couldn’t load this view</h2><p>${escape(error.message)}</p><div class="actions">${pageLink("Back to my workspace", "workspace")}${pageLink("Browse requirements", "board")}</div></div>`;
  } finally {
    if (id === renderId) content.setAttribute("aria-busy", "false");
  }
}
function navigate(view, extra = {}) {
  currentView = view;
  options = extra;
  if (view !== "save-recovery") recovery = "";
  const url = new URL(location.href);
  url.search = view === "board" ? "" : new URLSearchParams({ view, ...(extra.id ? { id: extra.id } : {}), ...(extra.next ? { next: extra.next } : {}) });
  history.replaceState({}, "", url);
  return render();
}

document.addEventListener("change", event => {
  if (event.target.name === "mode" && event.target.form?.elements.city) event.target.form.elements.city.required = event.target.value !== "Remote";
});
document.addEventListener("submit", async event => {
  const form = event.target;
  const type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  showMessage("");
  if (type === "search") { await navigate("board", values); return; }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    if (["signup", "signin", "recover"].includes(type)) {
      const result = await api("/api/auth/" + type, values);
      session = await api("/api/session");
      const next = nextView(form.dataset.next);
      if (result.recovery) {
        recovery = result.recovery;
        await navigate("save-recovery", { next });
      } else {
        await navigate(next);
      }
      return;
    }
    values.consent = form.elements.consent?.checked ?? false;
    if (values.experience !== undefined) values.experience = Number(values.experience);
    await api(type === "requirement" ? "/api/requirements" : "/api/" + type, values);
    await navigate(type === "customer" ? "requirement" : "workspace");
    showMessage(type === "customer" ? "Customer registration saved. You can post a requirement now." : "Submitted. You can track the review in My workspace.");
  } catch (error) { showMessage(error.message, true); }
  finally { button.disabled = false; }
});

document.addEventListener("click", async event => {
  const link = event.target.closest("a[data-view]");
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    showMessage("");
    await navigate(link.dataset.view, link.dataset.next ? { next: link.dataset.next } : {});
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  event.preventDefault();
  showMessage("");
  const { action: kind, id, requirement, candidate, decision, offset } = button.dataset;
  if (kind === "matches") { await navigate("matches", { id }); return; }
  if (kind === "page") { await navigate(currentView, { ...options, offset: Number(offset) }); return; }
  button.disabled = true;
  try {
    if (kind === "finish-auth") {
      await navigate(nextView(options.next));
    } else if (kind === "signout") {
      await api("/api/auth/signout", {});
      session = await api("/api/session");
      await navigate("board");
    } else if (kind === "introduce") {
      await api("/api/introduction", { requirement, candidate });
      showMessage("Introduction requested. Track the review in My workspace.");
    } else if (kind === "contact") {
      const info = await api(query("/api/contact", { requirement, candidate }));
      button.closest(".card").querySelector(".shared-contact")?.remove();
      button.closest(".card").insertAdjacentHTML("beforeend", `<p class="shared-contact">${[info.company, info.name, info.email, info.phone].filter(Boolean).map(escape).join(" · ")}</p>`);
    } else {
      if (kind === "review") await api("/api/team/review", { kind: button.dataset.kind, action: decision, id, requirement, candidate });
      else await api("/api/" + kind, { id });
      await render();
      showMessage("Update saved.");
    }
  } catch (error) { showMessage(error.message, true); }
  finally { button.disabled = false; }
});

try { session = await api("/api/session"); }
catch (error) { showMessage(error.message, true); }
await render();
