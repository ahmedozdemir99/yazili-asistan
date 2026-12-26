// Cloudflare Pages adapter for the Vercel-style handler in api/scenarios.js.
import handler from "../../api/scenarios.js";

export async function onRequest({ request }) {
  const headers = new Headers();
  let status = 200;
  let payload = null;
  const res = {
    setHeader: (name, value) => headers.set(name, value),
    status(code) { status = code; return this; },
    json(value) { payload = value; return this; },
  };
  const query = Object.fromEntries(new URL(request.url).searchParams);
  await handler({ method: request.method, query }, res);
  return Response.json(payload, { status, headers });
}
