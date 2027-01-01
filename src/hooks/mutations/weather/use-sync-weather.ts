"use client";

import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { syncWeather } from "@/actions/weather/sync-weather";

export function useSyncWeather() {
  const hasSynced = useRef(false);

  const { mutate } = useMutation({
    mutationFn: syncWeather,

    onSuccess: (result) => {
      console.log("Weather sync completed:", result);
    },

    onError: (error) => {
      console.error("Weather sync failed:", error.message);
    },
  });

  useEffect(() => {
    if (hasSynced.current) return;

    hasSynced.current = true;

    mutate();
  }, [mutate]);
}
