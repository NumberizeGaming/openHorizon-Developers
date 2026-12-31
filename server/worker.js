// openHorizon Developers: anonymous posts, held until the moderator approves them.
// Cloudflare Worker. Needs a D1 binding called DB and a secret called ADMIN_KEY (16+ characters).
const SITE = "*", SITES = ["https://numberizegaming.github.io", "https://openhorizon.pages.dev"];
const BOARDS = ["help", "showcase", "ideas", "general"];
const HOUR = 3600000;

async function sha(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: {
  "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
  "Access-Control-Allow-Origin": SITE, "Access-Control-Allow-Methods": "GET, POST, DELETE",
  "Access-Control-Allow-Headers": "Content-Type, Authorization" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    if (req.method === "OPTIONS") return reply({});
    if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 16) return reply({ error: "The server is not set up yet." }, 503);

    if (path === "/posts" && req.method === "GET") {
      const board = url.searchParams.get("board");
      if (!BOARDS.includes(board)) return reply({ error: "No such board." }, 400);
      const { results } = await env.DB.prepare(
        "SELECT id, parent, name, body, created FROM posts WHERE board = ? AND approved = 1 ORDER BY id DESC LIMIT 200").bind(board).all();
      return reply(results);
    }

    if (path === "/posts" && req.method === "POST") {
      if (!SITES.includes(req.headers.get("Origin"))) return reply({ error: "Post from the openHorizon Developers site." }, 403);
      const text = await req.text();
      if (text.length > 8000) return reply({ error: "That is too long." }, 413);
      let p; try { p = JSON.parse(text); } catch { return reply({ error: "Bad request." }, 400); }
      if (!p || typeof p !== "object") return reply({ error: "Bad request." }, 400);
      if (p.website) return reply({ ok: true });                       // a field people can't see: only bots fill it
      const name = String(p.name || "").trim().slice(0, 30) || "Anonymous";
      const body = String(p.body || "").trim();
      if (!BOARDS.includes(p.board)) return reply({ error: "No such board." }, 400);
      if (body.length < 2 || body.length > 2000) return reply({ error: "Write between 2 and 2000 characters." }, 400);
      let parent = null;
      if (p.parent) {
        const row = await env.DB.prepare("SELECT id FROM posts WHERE id = ? AND board = ? AND approved = 1 AND parent IS NULL").bind(Number(p.parent) || 0, p.board).first();
        if (!row) return reply({ error: "That post is gone." }, 404);
        parent = row.id;
      }
      // the address is never stored, only a scrambled form of it, to limit flooding
      const who = await sha(env.ADMIN_KEY + (req.headers.get("CF-Connecting-IP") || ""));
      const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE who = ? AND created > ?").bind(who, Date.now() - HOUR).first();
      const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE approved = 0").first();
      if (recent.n >= 5 || waiting.n >= 500) return reply({ error: "Too many posts right now. Try again later." }, 429);
      await env.DB.prepare("INSERT INTO posts (board, parent, name, body, created, who) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(p.board, parent, name, body, Date.now(), who).run();
      return reply({ ok: true });
    }

    if (path.startsWith("/admin/")) {
      const given = req.headers.get("Authorization") || "";
      if (await sha(given) !== await sha("Bearer " + env.ADMIN_KEY)) return reply({ error: "Wrong key." }, 401);
      if (path === "/admin/posts" && req.method === "GET") {
        const { results } = await env.DB.prepare("SELECT id, board, parent, name, body, created, approved FROM posts ORDER BY approved, id DESC LIMIT 300").all();
        return reply(results);
      }
      const m = path.match(/^\/admin\/posts\/(\d+)$/);
      if (m && req.method === "POST") { await env.DB.prepare("UPDATE posts SET approved = 1 WHERE id = ?").bind(Number(m[1])).run(); return reply({ ok: true }); }
      if (m && req.method === "DELETE") { await env.DB.prepare("DELETE FROM posts WHERE id = ? OR parent = ?").bind(Number(m[1]), Number(m[1])).run(); return reply({ ok: true }); }
    }
    return reply({ error: "Not found." }, 404);
  }
};
