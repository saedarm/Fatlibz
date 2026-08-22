const app = document.getElementById("app");

// "adjective" -> "Enter an adjective" (a/an chosen by leading sound, roughly)
function article(word) {
  return /^[aeiou]/i.test(word.trim()) ? "an" : "a";
}
function label(blank) {
  return blank.charAt(0).toUpperCase() + blank.slice(1);
}

async function loadTemplate() {
  app.innerHTML = `<p class="muted">Loading a story&hellip;</p>`;
  try {
    const res = await fetch("/api/random");
    const t = await res.json();
    if (t.error) throw new Error(t.error);
    renderForm(t);
  } catch (e) {
    app.innerHTML = `<p class="muted">Couldn't load a story: ${e.message}</p>
      <div class="row"><button class="primary" onclick="loadTemplate()">Retry</button></div>`;
  }
}

function renderForm(t) {
  const fields = t.blanks.map((b, i) => `
    <div class="field">
      <label for="b${i}">${label(b)}</label>
      <input id="b${i}" data-i="${i}" type="text"
             placeholder="Enter ${article(b)} ${b}" autocomplete="off" />
    </div>`).join("");

  app.innerHTML = `
    <h2 style="text-align:center">${t.title}</h2>
    <form id="madlib">${fields}
      <div class="row">
        <button type="button" class="ghost" onclick="loadTemplate()">New story</button>
        <button type="submit" class="primary">Fill it in</button>
      </div>
    </form>`;

  document.getElementById("madlib").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const inputs = [...document.querySelectorAll("#madlib input")];
    const answers = inputs.map((el) => el.value.trim() || `___`);
    renderStory(t, answers);
  });
}

function renderStory(t, answers) {
  // value[] interleaves with blanks: value[0] + answer[0] + value[1] + ... + value[n]
  // Non-string elements (the trailing 0 sentinel) render as empty — this matters
  // for templates that end on a blank, e.g. "Hello, " + [noun].
  const raw = (v) => (typeof v === "string" ? v : "");
  let html = "";
  let plain = ""; // unformatted copy, for saving
  for (let i = 0; i < t.blanks.length; i++) {
    html += escapeHtml(raw(t.value[i])) + `<b>${escapeHtml(answers[i])}</b>`;
    plain += raw(t.value[i]) + answers[i];
  }
  html += escapeHtml(raw(t.value[t.blanks.length]));
  plain += raw(t.value[t.blanks.length]);

  app.innerHTML = `
    <h2 style="text-align:center">${t.title}</h2>
    <div class="story">${html}</div>
    <div class="row">
      <button class="ghost" id="save-lib">Save this one</button>
      <button class="primary" onclick="loadTemplate()">Play again</button>
    </div>
    <p id="save-msg" class="muted" style="text-align:center;min-height:1.6em"></p>`;

  document.getElementById("save-lib")
    .addEventListener("click", () => saveLib(t.title, plain));
}

async function saveLib(title, story) {
  const msg = document.getElementById("save-msg");
  const btn = document.getElementById("save-lib");
  try {
    const res = await fetch("/api/libs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, story }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    btn.disabled = true;
    msg.textContent = "Saved to your library.";
  } catch (e) {
    msg.textContent = `Couldn't save: ${e.message}`;
  }
}

async function loadSaved() {
  app.innerHTML = `<p class="muted">Loading your library&hellip;</p>`;
  try {
    const res = await fetch("/api/libs");
    renderSaved(await res.json());
  } catch (e) {
    app.innerHTML = `<p class="muted">Couldn't load saved libs: ${e.message}</p>`;
  }
}

function renderSaved(libs) {
  if (!libs.length) {
    app.innerHTML = `
      <p class="muted" style="text-align:center">No saved libs yet.</p>
      <div class="row"><button class="primary" onclick="loadTemplate()">Play one</button></div>`;
    return;
  }
  const items = libs.map((l) => `
    <div class="story lib" style="margin-bottom:16px">
      <div class="lib-head">
        <strong>${escapeHtml(l.title)}</strong>
        <button class="del" data-id="${l.id}" title="Delete">&times;</button>
      </div>
      <p style="margin:8px 0 4px">${escapeHtml(l.story)}</p>
      <span class="lib-date">${new Date(l.createdAt).toLocaleString()}</span>
    </div>`).join("");

  app.innerHTML = items +
    `<div class="row"><button class="primary" onclick="loadTemplate()">Play again</button></div>`;

  document.querySelectorAll(".del").forEach((b) =>
    b.addEventListener("click", () => deleteLib(b.dataset.id)));
}

async function deleteLib(id) {
  try {
    await fetch(`/api/libs/${id}`, { method: "DELETE" });
  } finally {
    loadSaved();
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

document.getElementById("nav-play")
  .addEventListener("click", (e) => { e.preventDefault(); loadTemplate(); });
document.getElementById("nav-saved")
  .addEventListener("click", (e) => { e.preventDefault(); loadSaved(); });

loadTemplate();
