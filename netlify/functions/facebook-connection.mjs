export default async function checkFacebookConnection(request, context) {
  const reply = (status, info) => Response.json(info, { status, headers: { "Cache-Control": "no-store" } });
  if (!context.user) return reply(401, { status: "sign_in_required" });
  if (request.method !== "GET") return reply(405, { status: "method_not_allowed" });
  const pageId = Netlify.env.get("FACEBOOK_PAGE_ID");
  const token = Netlify.env.get("FACEBOOK_PAGE_ACCESS_TOKEN");
  const version = Netlify.env.get("FACEBOOK_GRAPH_VERSION");
  if (!pageId || !token || !version) return reply(503, { status: "configuration_missing" });
  try {
    const response = await fetch("https://graph.facebook.com/" + version + "/me?fields=id,name", {
      headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return reply(502, { status: "facebook_rejected_token", facebookCode: body.error?.code, facebookSubcode: body.error?.error_subcode });
    }
    const page = await response.json();
    if (page.id !== pageId) return reply(409, { status: "page_id_mismatch" });
    return reply(200, { status: "page_identity_verified", pageName: page.name, automaticPosting: Netlify.env.get("FACEBOOK_AUTO_POST_ENABLED") === "true" });
  } catch {
    return reply(502, { status: "facebook_unavailable" });
  }
}
