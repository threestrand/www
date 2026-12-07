// 3Strand Partners website contact form.
// POST /contact (contact form) and POST /download (white paper sign-up) from threestrandpartners.com
// -> Turnstile check -> email to hello@ via Cloudflare Email Service.
// Config (Worker settings): ALLOWED_ORIGINS and TURNSTILE_HOSTNAMES (comma-separated), TURNSTILE_SECRET (secret),
// EMAIL (send_email binding locked to hello@), LIMITER (rate limit binding). No secrets live in this file.

const FROM = { email: "website@threestrandpartners.com", name: "3Strand website" };
const TO = "hello@threestrandpartners.com";
const ACTIONS = { "/contact": "contact", "/download": "download" };
const PAPERS = { "back-of-the-tapestry": "The Back of the Tapestry (white paper)" };
const LEVELS = ["PE Fund", "PE Firm", "Portfolio Company", "Other"];
const MAX = { name: 100, email: 254, phone: 40, firm: 150, priority: 4000 };
const PHONE_RE = /^[0-9+().\-\s]{7,40}$|^[0-9+().\-\s]{7,30}(x|ext\.?)\s?[0-9]{1,6}$/i;
const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/;

function list(v) {
  return (v || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
}

function json(body, status, cors) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store" }, cors),
  });
}

async function send(env, msg, cors) {
  try {
    await env.EMAIL.send(msg);
  } catch (e) {
    console.error("send failed", e && e.code, e && e.message);
    return json({ ok: false, error: "send" }, 502, cors);
  }
  return json({ ok: true }, 200, cors);
}

function rowsHtml(rows, footer) {
  return '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#383E49">' +
    rows.map(function (r) {
      return '<p style="margin:0 0 14px"><strong>' + esc(r[0]) + '</strong><br>' + esc(r[1]).replace(/\n/g, "<br>") + "</p>";
    }).join("") +
    '<p style="margin:18px 0 0;color:#6B655C;font-size:13px">' + esc(footer) + "</p></div>";
}

// White paper sign-up: name and work email, then the page unlocks the download.
async function handleDownload(env, get, ip, cors) {
  const name = oneLine(get("name"));
  const email = get("email");
  const paperKey = get("paper") || "back-of-the-tapestry";
  const paper = PAPERS[paperKey];
  if (!name || name.length > MAX.name || !email || email.length > MAX.email || !EMAIL_RE.test(email) || !paper) {
    return json({ ok: false, error: "invalid" }, 400, cors);
  }
  const human = await verifyTurnstile(env, get("cf-turnstile-response"), ip, "download");
  if (!human) return json({ ok: false, error: "verification" }, 403, cors);
  const rows = [["Full name", name], ["Work email", email], ["Downloaded", paper]];
  const footer = "Sent from the Insights page at threestrandpartners.com. They gave their details to download the paper and agreed to join the 3Strand email list.";
  const text = rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n\n") + "\n\n" + footer;
  return send(env, { from: FROM, to: TO, replyTo: email, subject: "White paper download: " + name, text: text, html: rowsHtml(rows, footer) }, cors);
}

function oneLine(s) {
  return s.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

async function verifyTurnstile(env, token, ip, action) {
  const hostnames = new Set(list(env.TURNSTILE_HOSTNAMES));
  if (typeof token !== "string" || token.length === 0 || token.length > 2048 || hostnames.size === 0 || !env.TURNSTILE_SECRET) {
    return false;
  }
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    if (ip) body.set("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body,
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return result.success === true && result.action === action && hostnames.has(result.hostname);
  } catch (e) {
    return false; // fail closed
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = list(env.ALLOWED_ORIGINS);
    const cors = { Vary: "Origin" };
    if (allowed.indexOf(origin) !== -1) cors["Access-Control-Allow-Origin"] = origin;

    const action = ACTIONS[url.pathname];
    if (!action) return new Response("Not found", { status: 404 });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: Object.assign({
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        }, cors),
      });
    }
    if (request.method !== "POST") return json({ ok: false, error: "method" }, 405, cors);
    if (allowed.indexOf(origin) === -1) return json({ ok: false, error: "origin" }, 403, cors);

    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (env.LIMITER) {
      const lim = await env.LIMITER.limit({ key: ip || "unknown" });
      if (!lim.success) return json({ ok: false, error: "rate" }, 429, cors);
    }

    const ctype = request.headers.get("Content-Type") || "";
    if (ctype.indexOf("application/x-www-form-urlencoded") === -1 && ctype.indexOf("multipart/form-data") === -1) {
      return json({ ok: false, error: "type" }, 415, cors);
    }
    if (Number(request.headers.get("Content-Length") || 0) > 20000) return json({ ok: false, error: "size" }, 413, cors);

    let form;
    try { form = await request.formData(); } catch (e) { return json({ ok: false, error: "form" }, 400, cors); }
    const get = function (k) { const v = form.get(k); return typeof v === "string" ? v.trim() : ""; };

    // Honeypot: real visitors never see or fill this field. Pretend success so bots learn nothing.
    if (get("website")) return json({ ok: true }, 200, cors);

    if (action === "download") return handleDownload(env, get, ip, cors);

    const name = oneLine(get("name"));
    const email = get("email");
    const phone = oneLine(get("phone"));
    const firm = oneLine(get("firm"));
    const level = get("level");
    const priority = get("priority");

    if (!name || name.length > MAX.name ||
        !email || email.length > MAX.email || !EMAIL_RE.test(email) ||
        (phone && (phone.length > MAX.phone || !PHONE_RE.test(phone))) ||
        firm.length > MAX.firm || priority.length > MAX.priority ||
        (level && LEVELS.indexOf(level) === -1)) {
      return json({ ok: false, error: "invalid" }, 400, cors);
    }

    const human = await verifyTurnstile(env, get("cf-turnstile-response"), ip, action);
    if (!human) return json({ ok: false, error: "verification" }, 403, cors);

    const subject = "Website inquiry: " + name + (firm ? " (" + firm + ")" : "");
    const rows = [
      ["Full name", name],
      ["Work email", email],
      ["Phone", phone || "(not given)"],
      ["Company", firm || "(not given)"],
      ["Subject", level || "(not given)"],
      ["Message", priority || "(not given)"],
    ];
    const text = rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n\n") +
      "\n\nSent from the contact form at threestrandpartners.com. Reply to this email to answer " + name + " directly.";
    const html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#383E49">' +
      rows.map(function (r) {
        return '<p style="margin:0 0 14px"><strong>' + esc(r[0]) + '</strong><br>' + esc(r[1]).replace(/\n/g, "<br>") + "</p>";
      }).join("") +
      '<p style="margin:18px 0 0;color:#6B655C;font-size:13px">Sent from the contact form at threestrandpartners.com. Reply to this email to answer ' + esc(name) + " directly.</p></div>";

    try {
      await env.EMAIL.send({ from: FROM, to: TO, replyTo: email, subject: subject, text: text, html: html });
    } catch (e) {
      console.error("send failed", e && e.code, e && e.message);
      return json({ ok: false, error: "send" }, 502, cors);
    }
    return json({ ok: true }, 200, cors);
  },
};
