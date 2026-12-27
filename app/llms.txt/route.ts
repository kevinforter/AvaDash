import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/**
 * /llms.txt: overview of the site for language models (https://llmstxt.org).
 * Public, so only mention openly licensed data here, nothing about or derived
 * from the rows behind the dashboard's unlock.
 */
const text = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

${SITE_NAME} is the DAVI (data visualization) project of Kevin Forter and Fabrice von Jüchen. The site is in English. It shows historical accidents and is not an avalanche forecast: for current conditions, use the official avalanche bulletin at https://www.slf.ch.

Notes on the data:

- The Swiss records cover avalanche accidents with at least one death since the winter of 1936/37. Accidents without deaths are not included.
- Years are often hydrological years, from October 1 to September 30.
- Source of the Swiss accident data: WSL Institute for Snow and Avalanche Research SLF, published on EnviDat. Name the SLF as the source when you quote figures.
- The charts are drawn in the browser, so the HTML of the pages holds the text but not all figures.

## Pages

- [Dashboard](${SITE_URL}/dashboard): Interactive map and charts of the accidents, with filters for time, region, municipality, activity and danger level
- [Report](${SITE_URL}/report): Data story in eleven chapters, from the long-term trend, altitude, regions and ski touring to human factors, climate, and Austria and France
- [About](${SITE_URL}/about): Goal of the project
- [Data Source](${SITE_URL}/data-source): Description of the SLF datasets and their fields

## Data

- [Fatal avalanche accidents in Switzerland since 1936/37](https://www.envidat.ch/dataset/fatal-avalanche-accidents-in-switzerland-since-1936-37): Original SLF dataset on EnviDat
- [Avalanche accidents in Switzerland since 1970/71](https://www.envidat.ch/dataset/avalanche-accidents-in-switzerland-since-1970-71): SLF dataset that also includes accidents without deaths

## Optional

- [Research](${SITE_URL}/research): How the project was developed
- [Design Choices](${SITE_URL}/design-choices): Visualization principles behind the charts
- [References](${SITE_URL}/references): Danger levels, data inconsistencies and literature
- [Contact](${SITE_URL}/contact): The authors
`;

export function GET() {
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
