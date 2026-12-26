// Cloudflare Pages adapter for the Vercel-style handler in api/generate.js.
import handler from "../../api/generate.js";

export async function onRequest({ request, env }) {
  // Browsers send Origin on cross-site POSTs; do not let other sites spend the server key.
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Bu istek kabul edilmiyor." }, { status: 403 });
  }

  let body = {};
  if (request.method === "POST") {
    const raw = await request.text();
    if (raw.length > 120000) return Response.json({ error: "İstek çok uzun." }, { status: 413 });
    body = raw;
  }

  const headers = new Headers();
  let status = 200;
  let payload = null;
  const res = {
    setHeader: (name, value) => headers.set(name, value),
    status(code) { status = code; return this; },
    json(value) { payload = value; return this; },
  };
  const key = env.GEMINI_API_KEY || env["Gemini API Key"];
  await handler({ method: request.method, body }, res, { GEMINI_API_KEY: key });
  return Response.json(payload, { status, headers });
}
