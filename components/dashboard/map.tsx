"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

// Set your Mapbox token here or via environment variable
mapboxgl.accessToken =
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "YOUR_MAPBOX_ACCESS_TOKEN";

/** Robust quoted-CSV row splitter */
function splitCSVRow(line: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cols.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current);
  return cols;
}

function parseCSV(text: string): GeoJSON.FeatureCollection {
  const lines = text.trim().split(/\r?\n/);
  const header = splitCSVRow(lines[0]).map((h) => h.trim());

  const latIdx = header.indexOf("start.zone.coordinates.latitude");
  const lngIdx = header.indexOf("start.zone.coordinates.longitude");
  const idIdx = header.indexOf("avalanche.id");

  const features: GeoJSON.Feature[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cols = splitCSVRow(lines[i]);

    const lat = parseFloat(cols[latIdx] ?? "");
    const lng = parseFloat(cols[lngIdx] ?? "");
    const id = (cols[idIdx] ?? "").trim();

    if (!isNaN(lat) && !isNaN(lng)) {
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [lng, lat] },
        properties: { id },
      });
    }
  }

  return { type: "FeatureCollection", features };
}

export default function Map() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/kevinforter/cmmauwvff000x01qvg7w9c67n",
      center: [8.222665776, 46.800663464],
      zoom: 6.6,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      "bottom-right",
    );

    map.on("load", async () => {
      try {
        const res = await fetch(
          "/avalanche_accidents_fatal_switzerland_since_1936.csv",
        );
        const text = await res.text();
        const geojson = parseCSV(text);

        map.addSource("avalanches", {
          type: "geojson",
          data: geojson,
        });

        map.addLayer({
          id: "avalanche-dots",
          type: "circle",
          source: "avalanches",
          paint: {
            "circle-radius": 4,
            "circle-color": "#355872",
            "circle-opacity": 0.75,
            "circle-stroke-width": 0.5,
            "circle-stroke-color": "#ffffff",
          },
        });
      } catch (err) {
        console.error("Failed to load avalanche data:", err);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div
      ref={mapContainerRef}
      className="absolute inset-0 w-full h-full rounded-[calc(var(--radius-lg)+1px)]"
    />
  );
}
