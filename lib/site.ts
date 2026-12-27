/** Name, description and public address of the site (page metadata, llms.txt). */
export const SITE_NAME = "AVA Dash";

export const SITE_DESCRIPTION =
  "Interactive dashboard and data story on fatal avalanche accidents in Switzerland since 1936, based on open data from the SLF.";

/**
 * Production address without trailing slash. Vercel sets
 * VERCEL_PROJECT_PRODUCTION_URL on its own (shortest custom domain, otherwise
 * the *.vercel.app domain), so nothing has to change here with a new domain.
 */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";
