export const CATEGORIES = [
  "Sushi",
  "Onigiri",
  "Temaki",
  "Salads & Bowls",
  "HotFood",
  "Kimbap",
  "Desserts",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const QUERY_KEYS = {
  user: {
    me: ["user", "me"],
  },

  product: {
    all: ["products"],
    byId: (productId: number) => ["products", "byId", productId],
  },

  dailyCount: {
    all: ["dailyCounts"],

    byDate: (date: string) => ["dailyCounts", "byDate", date],

    byProduct: (productId: number) => ["dailyCounts", "byProduct", productId],

    byDateRange: (startDate: string, endDate: string) => [
      "dailyCounts",
      "byDateRange",
      startDate,
      endDate,
    ],
  },

  weekly: {
    all: ["weekly"],

    byWeek: (startDate: string) => ["weekly", "byWeek", startDate],
  },
  report: {
    all: ["reports"],

    byDate: (date: string) => ["reports", "byDate", date],
  },

  statistics: {
    all: ["statistics"],

    byProductsAndDates: (startDate: string, endDate: string) => [
      "statistics",
      "byProductsAndDates",
      startDate,
      endDate,
    ],

    byWeekday: (startDate: string, endDate: string) => [
      "statistics",
      "byWeekday",
      startDate,
      endDate,
    ],
  },
} as const;
