import prisma from "@/lib/prisma";

const WEATHER_API_URL =
  "https://api.weather.gc.ca/collections/climate-daily/items";

const STATION_ID = "6158355";

type WeatherProperties = {
  LOCAL_DATE: string;
  MAX_TEMPERATURE: number | null;
  MIN_TEMPERATURE: number | null;
  MEAN_TEMPERATURE: number | null;
  TOTAL_PRECIPITATION: number | null;
  TOTAL_SNOW: number | null;
};

type WeatherResponse = {
  features: {
    properties: WeatherProperties;
  }[];
};

export async function fetchWeather(date: string) {
  const params = new URLSearchParams({
    CLIMATE_IDENTIFIER: STATION_ID,
    LOCAL_DATE: date,
    limit: "1",
    f: "json",
  });

  const res = await fetch(`${WEATHER_API_URL}?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error("Failed to fetch weather data");
  }

  const data: WeatherResponse = await res.json();

  const weather = data.features[0]?.properties;

  if (!weather) return null;

  return {
    date: new Date(date),
    temperatureMax: weather.MAX_TEMPERATURE,
    temperatureMin: weather.MIN_TEMPERATURE,
    temperatureMean: weather.MEAN_TEMPERATURE,
    precipitation: weather.TOTAL_PRECIPITATION,
    snowfall: weather.TOTAL_SNOW,
  };
}

export async function syncDailyWeather(date: string) {
  const weather = await fetchWeather(date);

  if (!weather) return null;

  // Do not save completely empty weather records
  if (
    weather.temperatureMax === null &&
    weather.temperatureMin === null &&
    weather.temperatureMean === null &&
    weather.precipitation === null &&
    weather.snowfall === null
  ) {
    return null;
  }

  const { date: weatherDate, ...data } = weather;

  return prisma.dailyWeather.upsert({
    where: {
      date: weatherDate,
    },
    create: {
      date: weatherDate,
      ...data,
    },
    update: {
      temperatureMax: data.temperatureMax ?? undefined,
      temperatureMin: data.temperatureMin ?? undefined,
      temperatureMean: data.temperatureMean ?? undefined,
      precipitation: data.precipitation ?? undefined,
      snowfall: data.snowfall ?? undefined,
    },
  });
}

export async function syncMissingWeather(days = 7) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  const today = new Date(`${year}-${month}-${day}T00:00:00Z`);

  // Generate previous dates
  const dates = Array.from({ length: days }, (_, index) => {
    const date = new Date(today);

    date.setUTCDate(date.getUTCDate() - (index + 1));

    return date;
  });

  // Retrieve existing weather records
  const existingWeather = await prisma.dailyWeather.findMany({
    where: {
      date: {
        in: dates,
      },
      temperatureMax: {
        not: null,
      },
      temperatureMin: {
        not: null,
      },
      temperatureMean: {
        not: null,
      },
    },
    select: {
      date: true,
    },
  });
  const existingDates = new Set(
    existingWeather.map((weather) => weather.date.toISOString().slice(0, 10)),
  );

  // Find missing dates
  const missingDates = dates
    .map((date) => date.toISOString().slice(0, 10))
    .filter((date) => !existingDates.has(date));

  // Fetch missing weather records
  const results = await Promise.allSettled(
    missingDates.map((date) => syncDailyWeather(date)),
  );

  const synced = results.filter(
    (result) => result.status === "fulfilled" && result.value !== null,
  ).length;

  const failed = results.filter(
    (result) => result.status === "rejected",
  ).length;

  return {
    checked: dates.length,
    existing: existingDates.size,
    synced,
    unavailable: missingDates.length - synced - failed,
    failed,
  };
}
