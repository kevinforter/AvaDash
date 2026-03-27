"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Flame, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  DEFAULT_FILTERS,
  MapFilterPanel,
  type MapFilters,
} from "@/components/dashboard/mapFilterPanel";

// Set your Mapbox token here or via environment variable
mapboxgl.accessToken =
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "YOUR_MAPBOX_ACCESS_TOKEN";

// ─── CSV parsing ──────────────────────────────────────────────────────────────

interface AvalancheRow {
  id: string;
  lat: number;
  lng: number;
  canton: string;
  municipality: string;
  activity: string;
  dangerLevel: number;
  date: string; // ISO yyyy-MM-dd
}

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

function parseCSVRows(text: string): AvalancheRow[] {
  const lines = text.trim().split(/\r?\n/);
  const header = splitCSVRow(lines[0]).map((h) => h.trim());

  const idx = (name: string) => header.indexOf(name);
  const latI = idx("start.zone.coordinates.latitude");
  const lngI = idx("start.zone.coordinates.longitude");
  const idI = idx("avalanche.id");
  const cantonI = idx("canton");
  const muniI = idx("municipality");
  const actI = idx("activity");
  const dl1I = idx("forecasted.dangerlevel.rating1");
  const dateI = idx("date");

  const rows: AvalancheRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const c = splitCSVRow(lines[i]);
    const lat = parseFloat(c[latI] ?? "");
    const lng = parseFloat(c[lngI] ?? "");
    if (isNaN(lat) || isNaN(lng)) continue;

    rows.push({
      id: (c[idI] ?? "").trim(),
      lat,
      lng,
      canton: (c[cantonI] ?? "").trim(),
      municipality: (c[muniI] ?? "").trim(),
      activity: (c[actI] ?? "").trim(),
      dangerLevel: parseInt(c[dl1I] ?? "", 10) || 0,
      date: (c[dateI] ?? "").trim(),
    });
  }
  return rows;
}

function rowsToGeoJSON(rows: AvalancheRow[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: rows.map((r) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [r.lng, r.lat] },
      properties: {
        id: r.id,
        canton: r.canton,
        municipality: r.municipality,
        activity: r.activity,
        dangerLevel: r.dangerLevel,
        date: r.date,
      },
    })),
  };
}

// Removed internal filtering logic

// ─── Filter trigger (responsive dialog / drawer) ──────────────────────────────

function FilterTrigger({
  filters,
  onFiltersChange,
}: {
  filters: MapFilters;
  onFiltersChange: (f: MapFilters) => void;
}) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const activeCount =
    filters.cantons.length +
    filters.municipalities.length +
    filters.activities.length +
    filters.dangerLevels.length +
    (filters.dateFrom ? 1 : 0) +
    (filters.dateTo ? 1 : 0);

  const trigger = (
    <Button
      size="sm"
      variant="secondary"
      className="shadow-md gap-1.5 backdrop-blur-sm bg-white/90 dark:bg-gray-800/90 border border-black/10 dark:border-white/10 hover:bg-white dark:hover:bg-gray-800"
    >
      <SlidersHorizontal className="size-3.5" />
      Filter
      {activeCount > 0 && (
        <span className="ml-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
          {activeCount}
        </span>
      )}
    </Button>
  );

  const content = (
    <MapFilterPanel
      filters={filters}
      onChange={onFiltersChange}
      className="px-1"
    />
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Filter avalanches</DialogTitle>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="max-h-[90svh]">
        <DrawerHeader className="text-left">
          <DrawerTitle>Filter avalanches</DrawerTitle>
        </DrawerHeader>
        <div className="overflow-y-auto px-4">{content}</div>
        <DrawerFooter className="pt-2">
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

// ─── Map component ────────────────────────────────────────────────────────────

type ViewMode = "dots" | "heatmap";

export default function Map({
  filters,
  onFiltersChange,
  data: rawData = [],
}: {
  filters: MapFilters;
  onFiltersChange: (f: MapFilters) => void;
  data?: any[];
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("dots");
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initial map setup + CSV load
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
        // Data is passed via props and updated via useEffect below.
        // Initialize with empty feature collection.
        map.addSource("avalanches", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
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

        // Heatmap layer (hidden by default)
        map.addLayer({
          id: "avalanche-heatmap",
          type: "heatmap",
          source: "avalanches",
          layout: { visibility: "none" },
          paint: {
            // Increase weight with danger level
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["get", "dangerLevel"],
              0,
              0.2,
              5,
              1,
            ],
            // Increase intensity with zoom
            "heatmap-intensity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              5,
              0.6,
              12,
              2,
            ],
            // Blue → teal → yellow → red color ramp
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(33,102,172,0)",
              0.2,
              "rgba(53,88,114,0.6)",
              0.4,
              "rgba(60,170,150,0.8)",
              0.6,
              "rgba(255,204,0,0.9)",
              0.8,
              "rgba(255,120,0,1)",
              1,
              "rgba(200,30,30,1)",
            ],
            // Radius grows with zoom
            "heatmap-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              5,
              14,
              12,
              28,
            ],
            // Fade out at high zoom so individual dots become relevant
            "heatmap-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10,
              0.9,
              13,
              0.4,
            ],
          },
        });

        // Add popup for dots
        const popup = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          className: "custom-map-popup",
          offset: 12,
        });

        map.on("mouseenter", "avalanche-dots", (e) => {
          if (!e.features || e.features.length === 0) return;
          map.getCanvas().style.cursor = "pointer";

          const feature = e.features[0];
          if (feature.geometry.type !== "Point") return;

          const coordinates = feature.geometry.coordinates.slice() as [
            number,
            number,
          ];
          const props = feature.properties || {};

          // Ensure popup appears over the correct copy if map is wrapped
          while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
            coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
          }

          const dangerColors = [
            "#9ca3af", // Index 0 represents no danger level
            "#C8E8A9",
            "#FEFF91",
            "#FDE091",
            "#FC7F90",
            "#66001a",
          ];
          const dangerLevel =
            typeof props.dangerLevel === "number"
              ? props.dangerLevel
              : parseInt(props.dangerLevel || "0", 10);
          const badgeColor = dangerColors[dangerLevel] || "#6b7280";
          
          const dangerBadgeText = dangerLevel === 0 ? "NONE" : `DANGER LEVEL ${dangerLevel}`;

          const html = `
            <div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between gap-4">
              <span class="truncate">${props.date}</span>
              <span class="px-2 py-0.5 rounded border border-gray-600/50 text-[10px] font-medium whitespace-nowrap" style="color: ${badgeColor}; background: rgba(255,255,255,0.05);">${dangerBadgeText}</span>
            </div>
            <div class="flex items-center justify-between gap-6 mb-1">
              <span class="text-gray-400">Location:</span> 
              <strong class="text-gray-100">${props.municipality}${props.canton ? `, ${props.canton}` : ""}</strong>
            </div>
            ${
              props.activity && props.activity !== "Unknown"
                ? `
            <div class="flex items-center justify-between gap-6">
              <span class="text-gray-400">Activity:</span> 
              <strong class="text-gray-100">${props.activity}</strong>
            </div>
            `
                : ""
            }
          `;

          popup.setLngLat(coordinates).setHTML(html).addTo(map);
        });

        map.on("mouseleave", "avalanche-dots", () => {
          map.getCanvas().style.cursor = "";
          popup.remove();
        });

        setMapLoaded(true);
      } catch (err) {
        console.error("Failed to load avalanche data:", err);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update data source when data array changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    if (!map.getSource("avalanches")) return;

    // We convert d3 array layout back to GeoJSON format expected by map
    const features: GeoJSON.Feature[] = rawData
      .map((r) => {
        const lat = parseFloat(r["start.zone.coordinates.latitude"] || "");
        const lng = parseFloat(r["start.zone.coordinates.longitude"] || "");
        return {
          type: "Feature" as const,
          geometry: {
            type: "Point" as const,
            coordinates: [isNaN(lng) ? 0 : lng, isNaN(lat) ? 0 : lat] as [
              number,
              number,
            ],
          },
          properties: {
            dangerLevel:
              parseInt(r["forecasted.dangerlevel.rating1"] || "0", 10) || 0,
            date: r["date"] || "Unknown date",
            canton: r["canton"] || "",
            municipality: r["municipality"] || "Unknown location",
            activity: r["activity"] || "",
          },
        };
      })
      .filter(
        (f) =>
          f.geometry.coordinates[0] !== 0 && f.geometry.coordinates[1] !== 0,
      );

    (map.getSource("avalanches") as mapboxgl.GeoJSONSource).setData({
      type: "FeatureCollection",
      features,
    });
  }, [rawData, mapLoaded]);

  // Toggle between dot and heatmap layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const toggle = () => {
      if (!map.getLayer("avalanche-dots") || !map.getLayer("avalanche-heatmap"))
        return;
      if (viewMode === "heatmap") {
        map.setLayoutProperty("avalanche-dots", "visibility", "none");
        map.setLayoutProperty("avalanche-heatmap", "visibility", "visible");
      } else {
        map.setLayoutProperty("avalanche-dots", "visibility", "visible");
        map.setLayoutProperty("avalanche-heatmap", "visibility", "none");
      }
    };

    if (map.isStyleLoaded()) {
      toggle();
    } else {
      map.once("load", toggle);
    }
  }, [viewMode]);

  return (
    <div className="absolute inset-0 w-full h-full">
      {/* Map canvas */}
      <div
        ref={mapContainerRef}
        className="absolute inset-0 w-full h-full rounded-[calc(var(--radius-lg)+1px)]"
      />

      {/* Controls — top-right corner, above map controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <Button
          size="sm"
          variant={viewMode === "heatmap" ? "default" : "secondary"}
          onClick={() =>
            setViewMode((m) => (m === "dots" ? "heatmap" : "dots"))
          }
          className="shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10"
          title={
            viewMode === "heatmap"
              ? "Switch to dot view"
              : "Switch to heatmap view"
          }
        >
          <Flame className="size-3.5" />
        </Button>
        <FilterTrigger filters={filters} onFiltersChange={onFiltersChange} />
      </div>
    </div>
  );
}
