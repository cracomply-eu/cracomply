// Cloudflare Pages Function. The legal notice asks for these details when a visitor presses the button.
// The values are encrypted variables of the Cloudflare project and are never kept in the repository.
export async function onRequestPost({ env }) {
  const read = (key) => String(env[key] || "").trim();
  const owner = { name: read("OWNER_NAME"), address: read("OWNER_ADDRESS"), taxId: read("OWNER_TAX_ID") };
  const ready = Object.values(owner).every(Boolean);
  return new Response(JSON.stringify(ready ? owner : { error: "not configured" }), {
    status: ready ? 200 : 503,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}
