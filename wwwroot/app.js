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
  const seg = (v) => (typeof v === "string" ? escapeHtml(v) : "");
  let html = "";
  for (let i = 0; i < t.blanks.length; i++) {
    html += seg(t.value[i]) + `<b>${escapeHtml(answers[i])}</b>`;
  }
  html += seg(t.value[t.blanks.length]);

  app.innerHTML = `
    <h2 style="text-align:center">${t.title}</h2>
    <div class="story">${html}</div>
    <div class="row"><button class="primary" onclick="loadTemplate()">Play again</button></div>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

loadTemplate();
