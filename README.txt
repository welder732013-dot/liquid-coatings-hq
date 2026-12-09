LIQUID COATINGS HQ DAILY FACEBOOK POSTS

The production scheduled function runs daily at 9 a.m. America/New_York.
It rotates through 14 original, text-only organic captions. The photo and
caption builder is still available for manually prepared posts.

Deploy this project using a Git-backed Netlify build or Netlify CLI with
Functions support. Use the current HQ Netlify project. The public folder
holds the dashboard, and netlify/functions holds the scheduled publisher.
Uploading public/index.html alone deploys only the dashboard.

Connect Facebook
1. In Meta for Developers, select or create the business app that will
   manage the Liquid Coatings LLC Page.
2. Using Meta’s approved setup for the app, authorize an account that has
   permission to create Page content. Obtain the Page ID and a Page access
   token with pages_manage_posts and pages_read_engagement. Page discovery
   may also require pages_show_list. Verify any app review and access
   requirements on the app dashboard.
3. In Netlify’s production environment variables, set FACEBOOK_PAGE_ID,
   FACEBOOK_PAGE_ACCESS_TOKEN and FACEBOOK_GRAPH_VERSION (such as v24.0
   if available for your Meta app). Scope them to Functions. Keep the token
   in Netlify’s secret settings.
4. Deploy, verify the scheduled function is active, and when ready for
   daily publication set FACEBOOK_AUTO_POST_ENABLED=true and redeploy.
5. Verify the first published post on the Facebook Page and check the
   function logs. To pause, set FACEBOOK_AUTO_POST_ENABLED=false and redeploy.

A daily claim prevents duplicate submissions. If a run cannot verify the
result, first check the Facebook Page before publishing that day manually.
