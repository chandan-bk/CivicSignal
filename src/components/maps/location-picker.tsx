"use client";

import dynamic from "next/dynamic";

const LocationPickerClient = dynamic(
  () => import("./location-picker-client").then((m) => m.LocationPickerClient),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[240px] w-full items-center justify-center rounded-lg border border-[#263830] bg-[#0e1513] text-xs text-[#98aba2]">
        Loading interactive coordinate selector...
      </div>
    ),
  }
);

export function LocationPicker(props: {
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  return <LocationPickerClient {...props} />;
}
