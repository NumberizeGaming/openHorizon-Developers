// Anonymous board on the front page. Everything people write is shown with textContent, never as HTML.
(() => {
  const api = window.OHDEV_API, box = document.getElementById("anon");
  if (!api || !box) return;
  box.hidden = false;
  document.getElementById("account-note").lastChild.textContent = " You can post anonymously below; a moderator approves each post before it appears. The GitHub boards need a GitHub account.";
  const $ = id => document.getElementById(id), list = $("posts"), form = $("post-form"), say = $("post-status");
  let parent = 0;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  function card(p) {
    const d = el("div", "", p.parent ? "post answer" : "post");
    d.append(el("b", p.name), el("small", " " + new Date(p.created).toLocaleDateString()), el("p", p.body));
    if (!p.parent) {
      const b = el("button", "Reply", "btn");
      b.type = "button";
      b.onclick = () => { parent = p.id; $("replying").hidden = false; $("replying-to").textContent = "Replying to " + p.name + ". "; form.body.focus(); };
      d.append(b);
    }
    return d;
  }
  function cancel() { parent = 0; $("replying").hidden = true; }
  async function load() {
    list.textContent = "Loading...";
    try {
      const posts = await (await fetch(api + "/posts?board=" + form.board.value)).json();
      list.textContent = posts.length ? "" : "No posts here yet. Write the first one.";
      for (const p of posts.filter(p => !p.parent)) {
        list.append(card(p));
        for (const r of posts.filter(r => r.parent === p.id).reverse()) list.append(card(r));
      }
    } catch { list.textContent = "Couldn't load the posts. Try again later."; }
  }
  form.board.onchange = () => { cancel(); load(); };
  $("cancel-reply").onclick = cancel;
  form.onsubmit = async e => {
    e.preventDefault();
    say.textContent = "Sending...";
    try {
      const r = await fetch(api + "/posts", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board: form.board.value, name: form.elements.nick.value, body: form.body.value, website: form.website.value, parent }) });
      const out = await r.json();
      if (!r.ok) { say.textContent = out.error; return; }
      form.body.value = ""; cancel();
      say.textContent = "Sent. It will appear once a moderator approves it.";
    } catch { say.textContent = "Couldn't send it. Try again later."; }
  };
  load();
})();
