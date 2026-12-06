/** Helpers shared by the v2 AI functions. Never log request or response bodies. */
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT_PER_WINDOW = 40;
const hits = new Map<string, number[]>();

/** Best-effort per-instance limit on top of the Netlify rate limit rule. */
export function checkRate(ip: string | undefined) {
  const key = ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT_PER_WINDOW) return false;
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export function logCall(
  name: string,
  outcome: string | null,
  started: number,
  usage?: { input_tokens: number; output_tokens: number },
) {
  console.log(
    JSON.stringify({
      fn: name,
      outcome,
      ms: Date.now() - started,
      in: usage?.input_tokens,
      out: usage?.output_tokens,
    }),
  );
}
