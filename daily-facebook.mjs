import { getStore } from "@netlify/blobs";

export const config = { schedule: "0 13,14 * * *" };

const marylandTime = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit",
  day: "2-digit", hour: "2-digit", hourCycle: "h23"
});

const captions = [
  "Faded parking lot lines? Fresh striping can make stall boundaries and traffic markings easier to see. Liquid Coatings LLC serves Maryland property owners and managers. Message us to request a walkthrough.",
  "Planning sealcoating? Start with the condition of your asphalt and the time you can close each section of the lot. Message Liquid Coatings LLC to discuss the scope for your Maryland property.",
  "A lot with heavy daytime traffic may need a phased striping plan. We can walk the site with you and discuss entrances, closures, and reopening. Message Liquid Coatings LLC to request a walkthrough.",
  "Seeing cracks in your asphalt? A site visit helps determine which areas are candidates for crack sealing and which need a different repair. Message Liquid Coatings LLC to discuss your property.",
  "Refreshing a basketball or tennis court? Start by checking surface wear, drainage, and the current line layout. Message Liquid Coatings LLC to discuss your Maryland court project.",
  "Managing multiple commercial properties? Bring the addresses and your maintenance priorities. Liquid Coatings LLC can help scope striping, sealcoating, and pavement repairs one property at a time. Message us to get started.",
  "Planning a floor coating? Tell us how the space is used, what’s on the floor now, and when the space can be closed. Message Liquid Coatings LLC to discuss options for your Maryland property.",
  "A walkthrough is a good time to review directional arrows, curb markings, and loading zones alongside parking stalls. Message Liquid Coatings LLC to request a striping estimate.",
  "If a pavement repair keeps failing in the same area, tell us what you’ve seen and when it returns. Photos help us prepare for the visit. Message Liquid Coatings LLC to discuss a walkthrough.",
  "Before requesting a parking lot estimate, gather the address, a few photos, and your preferred work window. Send those to Liquid Coatings LLC so we can plan the next step.",
  "If your project includes both sealcoating and restriping, discuss the sequence and closures together. Message Liquid Coatings LLC to review your Maryland parking lot.",
  "Preparing for a tenant opening or property refresh? Send us your target date and the pavement work you’re considering. Liquid Coatings LLC can help scope the work.",
  "Which parking lot markings are hardest to see at your property? Stall lines, arrows, and crosswalks all belong on the walkthrough list. Message Liquid Coatings LLC for a striping estimate.",
  "Want a maintenance plan for your commercial lot? Start with a site walk and a list of areas that need attention. Message Liquid Coatings LLC to discuss striping and pavement maintenance in Maryland."
];

export function scheduledPost(date) {
  const parts = Object.fromEntries(marylandTime.formatToParts(date).map(part => [part.type, part.value]));
  if (parts.hour !== "09") return null;
  const day = [parts.year, parts.month, parts.day].join("-");
  const dayIndex = Math.floor(Date.parse(day) / 86400000);
  return { day, caption: captions[dayIndex % captions.length] };
}

export default async function publishDailyFacebookPost() {
  if (Netlify.env.get("FACEBOOK_AUTO_POST_ENABLED") !== "true") return;
  const post = scheduledPost(new Date());
  if (!post) return;

  const pageId = Netlify.env.get("FACEBOOK_PAGE_ID");
  const token = Netlify.env.get("FACEBOOK_PAGE_ACCESS_TOKEN");
  const apiVersion = Netlify.env.get("FACEBOOK_GRAPH_VERSION");
  if (!/^\d+$/.test(pageId ?? "") || !token || !/^v\d+\.0$/.test(apiVersion ?? "")) {
    throw new Error("Facebook publishing configuration is incomplete.");
  }

  const records = getStore("facebook-daily-publications");
  const key = pageId + "/" + post.day;
  const claim = await records.setJSON(key, { status: "sending" }, { onlyIfNew: true });
  if (!claim.modified) return;

  let response;
  try {
    response = await fetch("https://graph.facebook.com/" + apiVersion + "/" + pageId + "/feed", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ message: post.caption }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      await records.setJSON(key, { status: "rejected", httpStatus: response.status });
      throw new Error("Facebook rejected the daily post. Check Page permissions and token validity.");
    }
    const published = await response.json();
    if (typeof published.id !== "string" || !published.id) {
      throw new Error("Facebook did not return a post ID.");
    }
    await records.setJSON(key, { status: "published", postId: published.id });
    console.info("Daily Facebook post published for " + post.day);
  } catch {
    if (!response || response.ok) {
      // Keep the date claimed when delivery cannot be verified.
      await records.setJSON(key, { status: "unverified" });
    }
    throw new Error("Daily Facebook publication failed or could not be verified. Check the Page and Netlify status before reposting.");
  }
}
