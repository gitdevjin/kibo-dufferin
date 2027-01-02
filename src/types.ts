export type MutationCallbacks = {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  onMutate?: () => void;
  onSettled?: () => void;
};

export type Role = "CASHIER" | "MANAGER";

export type User = {
  id: number;
  name: string;
  role: Role;
};

export type Product = {
  id: number;
  barcode: string | null;
  category: string;
  name: string;
  costPrice: number;
  sellingPrice: number;
  comment: string;
  displayOrder: number;
  isActive: boolean;
};

export type CreateProductInput = {
  name: string;
  barcode?: string | null;
  category?: string;
  costPrice?: number;
  sellingPrice?: number;
  comment?: string;
  displayOrder?: number;
};

export type UpdateProductInput = Partial<CreateProductInput> & {
  isActive?: boolean;
};

export type DailyCount = {
  id: number;
  date: string;
  receivedQty: number | null;
  beforeDiscountQty: number | null;
  leftoverQty: number | null;
  productId: number;
  createdAt: string;
  updatedAt: string;
};

export type CountMode = "morning" | "beforeDiscount" | "leftover";

export type UpsertDailyCountInput = {
  productId: number;
  date: string;
  mode: CountMode;
  qty: number;
};

export type DailyWeather = {
  id: number;
  date: string;
  weatherCode: number | null;
  temperatureMax: number | null;
  temperatureMin: number | null;
  temperatureMean: number | null;
  precipitation: number | null;
  snowfall: number | null;
  createdAt: string;
  updatedAt: string;
};

import type { ReportSummary, CategoryReport } from "@/lib/daily-report";

export type DailyReport = {
  date: string;
  weather: DailyWeather | null;
  summary: ReportSummary;
  categories: CategoryReport[];
  coverage: "active-and-recorded" | "recorded-only";
};

export type WeeklyCount = {
  date: string;
  receivedQty: number | null;
  beforeDiscountQty: number | null;
  leftoverQty: number | null;
};

export type WeeklyProduct = {
  id: number;
  name: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
  dailyCounts: WeeklyCount[];
};

export type WeeklyWeather = {
  date: string;
  temperatureMax: number | null;
  temperatureMin: number | null;
  temperatureMean: number | null;
  precipitation: number | null;
  snowfall: number | null;
};

export type WeeklyCounts = {
  startDate: string;
  endDate: string;
  products: WeeklyProduct[];
  weather: WeeklyWeather[];
};
