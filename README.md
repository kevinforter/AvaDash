<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/logo-dark.svg">
    <img src="docs/readme/logo-light.svg" alt="AVA Dash logo" width="96">
  </picture>
</p>

<h1 align="center">AVA Dash</h1>

<p align="center">
  An interactive dashboard and data story about fatal avalanche accidents in Switzerland since 1936.
</p>

## About

Switzerland has recorded its fatal avalanche accidents since the winter of 1936/37. The records are public, but they usually come as a long table or a map full of dots. AVA Dash makes them explorable: where and when accidents happen, at which danger level, and what people were doing at the time.

It started as a data visualization (DAVI) project by Fabrice von Jüchen and Kevin Forter.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/deaths-per-winter-dark.svg">
  <img src="docs/readme/deaths-per-winter-light.svg" alt="Column chart of avalanche deaths per winter in Switzerland, 1936/37 to 2022/23. The peak is 99 deaths in 1950/51.">
</picture>

On average, 24 people died per winter over these 87 years. What changed is who dies: in the 1950s, most victims were on roads or in buildings. Today, nearly all of them are touring or skiing off-piste.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/deaths-by-activity-dark.svg">
  <img src="docs/readme/deaths-by-activity-light.svg" alt="Stacked column chart of avalanche deaths per decade by activity. Deaths on roads and in buildings fell from 150 in the 1950s to 5 in the 2010s.">
</picture>

<sub>Both charts are drawn from the SLF dataset in <a href="public/avalanche_accidents_fatal_switzerland_since_1936.csv">this repository</a>, which ends in June 2023. The live dashboard reads its data from the database described below.</sub>

## What you can do

**Dashboard** (`/dashboard`)

- Explore accidents on a map, with filters for country, region, municipality, activity, danger level and date.
- Play the accidents back over time, with all charts moving along.
- See charts by activity, danger level, place, mortality and new snow before the accident.
- Add map layers for snow depth in Switzerland, and for weather, snowfall, temperature and clouds in Switzerland, Austria and France, or show the conditions on a past day.

**Report** (`/report`)

- Scroll through a data story in eleven chapters, from the long-term trend and the avalanche winter of 1951 to human factors, climate and a look at Austria and France.

The remaining pages cover the project itself: research, data source, design choices and references.

## Data

| Source | Used for |
| --- | --- |
| [SLF](https://www.slf.ch) | Accidents in Switzerland, snow stations and snow maps |
| Euregio avalanche service ([avalanche.report](https://avalanche.report)) | Recent accidents outside Switzerland |
| [Open-Meteo](https://open-meteo.com) | Weather before each accident, current and past weather |
| [MeteoSwiss](https://www.meteoswiss.admin.ch) | Climate series in the report |
| [EUMETSAT](https://www.eumetsat.int) | Cloud layer on the map |

The public dashboard shows openly licensed accident records only.

```mermaid
flowchart LR
  S[Data sources] --> P[dbt and Dagster<br>on Databricks]
  P --> M[(MotherDuck)]
  P -. fallback .-> A
  M --> A[Next.js API routes]
  L[Live snow and weather] --> A
  A --> D[Dashboard and report]
```

The data pipeline lives in a separate project. It builds the tables in Databricks and copies them to MotherDuck. The app reads from MotherDuck and falls back to Databricks if that fails.

## Tech stack

- [Next.js](https://nextjs.org) 16, React 19, TypeScript and Tailwind CSS
- [D3](https://d3js.org) and Recharts for the charts, Leaflet with MapTiler for the map, Motion and GSAP for animation
- MotherDuck and Databricks for the data, Better Auth and Redis for sign-in
- Hosted on Vercel

## Run it locally

You need Node.js 20.9 or newer and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/kevinforter/AvaDash.git
cd AvaDash
pnpm install
cp .env.example .env.local
pnpm dev
```

Then open [localhost:3000](http://localhost:3000). Fill in `.env.local` for the parts you need:

| Variables | Needed for |
| --- | --- |
| `MOTHERDUCK_TOKEN`, or the three `DATABRICKS_*` values | Accident data in the dashboard and report |
| `NEXT_PUBLIC_MAPTILE_TOKEN`, `NEXT_PUBLIC_MAPTILE_STYLE` | Base map (MapTiler key and style ID; add these two yourself) |
| `UNLOCK_*`, `REDIS_URL` and a mail provider | Sign-in for registered users (optional) |

[`.env.example`](.env.example) explains the data and sign-in variables. The data tables themselves are not public, so without access to them the dashboard stays empty.

## Project structure

```
app/                   Pages and API routes
components/dashboard/  Map, filters and dashboard charts
components/report/     Charts and sections of the report
components/sections/   Home, About and the other project pages
lib/                   Data access, regions, sign-in
public/                Images and static data
```

## Credits

Made by Fabrice von Jüchen and [Kevin Forter](https://github.com/kevinforter).

Accident data for Switzerland: WSL Institute for Snow and Avalanche Research SLF (2023). *Fatal avalanche accidents in Switzerland since 1936/37.* EnviDat. [doi:10.16904/envidat.412](https://doi.org/10.16904/envidat.412). Please follow the terms of use of the dataset.

AVA Dash looks back at past accidents. It does not replace the current [avalanche bulletin](https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/).
