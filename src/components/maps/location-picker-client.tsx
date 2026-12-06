"use client";

import React from "react";
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMapEvents,
} from "react-leaflet";

function ClickHandler({
  onSelect,
}: {
  onSelect: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onSelect(
        Math.round(e.latlng.lat * 100000) / 100000,
        Math.round(e.latlng.lng * 100000) / 100000
      );
    },
  });
  return null;
}

export function LocationPickerClient({
  latitude,
  longitude,
  onSelect,
}: {
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  const center: [number, number] =
    typeof latitude === "number" && typeof longitude === "number"
      ? [latitude, longitude]
      : [37.7749, -122.4194];

  return (
    <div className="h-[240px] w-full overflow-hidden rounded-lg border border-[#263830]">
      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom={true}
        className="h-full w-full z-10"
      >
        <ClickHandler onSelect={onSelect} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {typeof latitude === "number" && typeof longitude === "number" && (
          <CircleMarker
            center={[latitude, longitude]}
            radius={9}
            pathOptions={{
              color: "#0b100e",
              weight: 2,
              fillColor: "#b9f33d",
              fillOpacity: 1,
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
