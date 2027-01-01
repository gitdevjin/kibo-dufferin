export const DISCOUNT_RATE = 0.3;

type DailyReportInput = {
  receivedQty: number | null;
  beforeDiscountQty: number | null;
  leftoverQty: number | null;
  costPrice: number | null;
  sellingPrice: number | null;
};

function calculateProductMetrics({
  receivedQty,
  beforeDiscountQty,
  leftoverQty,
  costPrice,
  sellingPrice,
}: DailyReportInput) {
  // Convert prices to cents
  const costCents = costPrice !== null ? Math.round(costPrice * 100) : null;

  const sellingCents =
    sellingPrice !== null ? Math.round(sellingPrice * 100) : null;

  const discountedCents =
    sellingCents !== null
      ? Math.round(sellingCents * (1 - DISCOUNT_RATE))
      : null;

  // Quantity calculations
  const totalSold =
    receivedQty !== null && leftoverQty !== null
      ? receivedQty - leftoverQty
      : null;

  const regularSold =
    receivedQty !== null && beforeDiscountQty !== null
      ? receivedQty - beforeDiscountQty
      : null;

  const discountedSold =
    beforeDiscountQty !== null && leftoverQty !== null
      ? beforeDiscountQty - leftoverQty
      : null;

  // Detect counting discrepancies
  const hasDiscrepancy =
    (totalSold !== null && totalSold < 0) ||
    (regularSold !== null && regularSold < 0) ||
    (discountedSold !== null && discountedSold < 0);

  // Percentage calculations
  const sellThroughRate =
    receivedQty !== null &&
    receivedQty > 0 &&
    totalSold !== null &&
    totalSold >= 0
      ? Number(((totalSold / receivedQty) * 100).toFixed(1))
      : null;

  const leftoverRate =
    receivedQty !== null &&
    receivedQty > 0 &&
    leftoverQty !== null &&
    leftoverQty <= receivedQty
      ? Number(((leftoverQty / receivedQty) * 100).toFixed(1))
      : null;

  // Revenue calculations in cents
  const regularRevenueCents =
    regularSold !== null && sellingCents !== null && !hasDiscrepancy
      ? regularSold * sellingCents
      : null;

  const discountedRevenueCents =
    discountedSold !== null && discountedCents !== null && !hasDiscrepancy
      ? discountedSold * discountedCents
      : null;

  const estimatedRevenueCents =
    regularRevenueCents !== null && discountedRevenueCents !== null
      ? regularRevenueCents + discountedRevenueCents
      : null;

  // Cost calculations
  const totalCostCents =
    receivedQty !== null && costCents !== null ? receivedQty * costCents : null;

  const leftoverCostCents =
    leftoverQty !== null && costCents !== null ? leftoverQty * costCents : null;

  const costOfGoodsSoldCents =
    totalSold !== null && totalSold >= 0 && costCents !== null
      ? totalSold * costCents
      : null;

  // Profit calculations
  const grossProfitCents =
    estimatedRevenueCents !== null && costOfGoodsSoldCents !== null
      ? estimatedRevenueCents - costOfGoodsSoldCents
      : null;

  const profitAfterWasteCents =
    estimatedRevenueCents !== null && totalCostCents !== null
      ? estimatedRevenueCents - totalCostCents
      : null;

  // Revenue forgone due to discounts
  const discountImpactCents =
    discountedSold !== null &&
    sellingCents !== null &&
    discountedCents !== null &&
    !hasDiscrepancy
      ? discountedSold * (sellingCents - discountedCents)
      : null;

  // Product status
  const isSoldOut =
    receivedQty !== null && receivedQty > 0 && leftoverQty === 0;

  const isIncomplete = receivedQty === null || leftoverQty === null;

  const isMissingDiscountCount = beforeDiscountQty === null;

  // Convert cents back to dollars
  const toDollars = (cents: number | null) =>
    cents !== null ? cents / 100 : null;

  return {
    // Original quantities
    receivedQty,
    beforeDiscountQty,
    leftoverQty,

    // Prices
    costPrice,
    sellingPrice,
    discountedPrice: toDollars(discountedCents),

    // Sales quantities
    totalSold,
    regularSold,
    discountedSold,

    // Percentages
    sellThroughRate,
    leftoverRate,

    // Revenue
    regularRevenue: toDollars(regularRevenueCents),
    discountedRevenue: toDollars(discountedRevenueCents),
    estimatedRevenue: toDollars(estimatedRevenueCents),

    // Costs
    totalCost: toDollars(totalCostCents),
    leftoverCost: toDollars(leftoverCostCents),
    costOfGoodsSold: toDollars(costOfGoodsSoldCents),

    // Profit
    grossProfit: toDollars(grossProfitCents),
    profitAfterWaste: toDollars(profitAfterWasteCents),
    discountImpact: toDollars(discountImpactCents),

    // Status
    isSoldOut,
    isIncomplete,
    isMissingDiscountCount,
    hasDiscrepancy,
  };
}

export function calculateDailyReport(input: DailyReportInput) {
  const { receivedQty, beforeDiscountQty, leftoverQty } = input;

  const isNotDelivered =
    receivedQty === 0 &&
    (beforeDiscountQty === null || beforeDiscountQty === 0) &&
    (leftoverQty === null || leftoverQty === 0);

  const isUncounted =
    receivedQty === null && beforeDiscountQty === null && leftoverQty === null;

  const result = calculateProductMetrics(input);

  // Confirmed zero delivery
  if (isNotDelivered) {
    return {
      ...result,

      totalSold: 0,
      regularSold: 0,
      discountedSold: 0,

      regularRevenue: 0,
      discountedRevenue: 0,
      estimatedRevenue: 0,

      totalCost: 0,
      leftoverCost: 0,
      costOfGoodsSold: 0,

      grossProfit: 0,
      profitAfterWaste: 0,
      discountImpact: 0,

      isSoldOut: false,
      isIncomplete: false,
      isMissingDiscountCount: false,
      hasDiscrepancy: false,

      isNotDelivered: true,
      isUncounted: false,
    };
  }

  return {
    ...result,
    isNotDelivered: false,
    isUncounted,
  };
}

export type DailyReportResult = ReturnType<typeof calculateDailyReport>;

export type ProductReport = DailyReportResult & {
  productId: number;
  name: string;
  category: string;
  displayOrder: number;
};

export function calculateReportSummary(reports: DailyReportResult[]) {
  const totalProducts = reports.length;

  // Product status
  const completedProducts = reports.filter(
    (r) => !r.isIncomplete && !r.hasDiscrepancy,
  ).length;

  const incompleteProducts = reports.filter((r) => r.isIncomplete).length;

  const soldOutProducts = reports.filter(
    (r) => r.isSoldOut && !r.hasDiscrepancy,
  ).length;

  const discrepancyProducts = reports.filter((r) => r.hasDiscrepancy).length;

  const missingDiscountCounts = reports.filter(
    (r) => r.isMissingDiscountCount && !r.isNotDelivered && !r.isUncounted,
  ).length;

  const notDeliveredProducts = reports.filter((r) => r.isNotDelivered).length;

  const uncountedProducts = reports.filter((r) => r.isUncounted).length;

  const deliveredProducts = reports.filter(
    (r) => r.receivedQty !== null && r.receivedQty > 0,
  ).length;

  // Sum available values
  const sum = (
    items: DailyReportResult[],
    selector: (report: DailyReportResult) => number | null,
  ): number | null => {
    let total = 0;
    let hasValue = false;

    for (const item of items) {
      const value = selector(item);

      if (value === null) continue;

      total += value;
      hasValue = true;
    }

    return hasValue ? total : null;
  };

  // Sum monetary values in cents
  const sumMoney = (
    items: DailyReportResult[],
    selector: (report: DailyReportResult) => number | null,
  ): number | null => {
    const cents = sum(items, (report) => {
      const value = selector(report);

      return value !== null ? Math.round(value * 100) : null;
    });

    return cents !== null ? cents / 100 : null;
  };

  // Quantities independently recorded
  const totalReceived = sum(reports, (r) => r.receivedQty);

  const totalBeforeDiscount = sum(reports, (r) =>
    r.isNotDelivered ? 0 : r.beforeDiscountQty,
  );

  const totalLeftover = sum(reports, (r) =>
    r.isNotDelivered ? 0 : r.leftoverQty,
  );

  // Products with valid morning and leftover counts
  const salesReports = reports.filter(
    (r) => r.totalSold !== null && r.totalSold >= 0,
  );

  const totalSold = sum(salesReports, (r) => r.totalSold);

  // Products with all three valid counts
  const distributionReports = reports.filter(
    (r) =>
      r.regularSold !== null && r.discountedSold !== null && !r.hasDiscrepancy,
  );

  const totalRegularSold = sum(distributionReports, (r) => r.regularSold);

  const totalDiscountedSold = sum(distributionReports, (r) => r.discountedSold);

  // Use matching products for percentage calculations
  const matchedReceived = sum(salesReports, (r) => r.receivedQty);

  const sellThroughRate =
    matchedReceived !== null && matchedReceived > 0 && totalSold !== null
      ? Number(((totalSold / matchedReceived) * 100).toFixed(1))
      : null;

  const leftoverRate =
    sellThroughRate !== null
      ? Number((100 - sellThroughRate).toFixed(1))
      : null;

  // Products with complete financial information
  const financialReports = reports.filter(
    (r) =>
      r.estimatedRevenue !== null &&
      r.totalCost !== null &&
      r.leftoverCost !== null &&
      r.costOfGoodsSold !== null &&
      r.grossProfit !== null &&
      r.profitAfterWaste !== null &&
      !r.hasDiscrepancy,
  );

  const financialProductCount = financialReports.length;

  const isFinancialPartial = financialProductCount < totalProducts;

  // Revenue
  const regularRevenue = sumMoney(financialReports, (r) => r.regularRevenue);

  const discountedRevenue = sumMoney(
    financialReports,
    (r) => r.discountedRevenue,
  );

  const estimatedRevenue = sumMoney(
    financialReports,
    (r) => r.estimatedRevenue,
  );

  // Costs
  const totalCost = sumMoney(financialReports, (r) => r.totalCost);

  const leftoverCost = sumMoney(financialReports, (r) => r.leftoverCost);

  const costOfGoodsSold = sumMoney(financialReports, (r) => r.costOfGoodsSold);

  // Profit
  const grossProfit = sumMoney(financialReports, (r) => r.grossProfit);

  const profitAfterWaste = sumMoney(
    financialReports,
    (r) => r.profitAfterWaste,
  );

  const discountImpact = sumMoney(financialReports, (r) => r.discountImpact);

  // Profit margin
  const profitMargin =
    estimatedRevenue !== null &&
    estimatedRevenue > 0 &&
    profitAfterWaste !== null
      ? Number(((profitAfterWaste / estimatedRevenue) * 100).toFixed(1))
      : null;

  return {
    // Product status
    totalProducts,
    completedProducts,
    incompleteProducts,
    soldOutProducts,
    discrepancyProducts,
    missingDiscountCounts,
    notDeliveredProducts,
    uncountedProducts,
    deliveredProducts,

    // Data coverage
    financialProductCount,
    isFinancialPartial,
    salesProductCount: salesReports.length,
    distributionProductCount: distributionReports.length,

    // Quantities
    totalReceived,
    totalBeforeDiscount,
    totalLeftover,
    totalSold,
    totalRegularSold,
    totalDiscountedSold,

    // Percentages
    sellThroughRate,
    leftoverRate,

    // Revenue
    regularRevenue,
    discountedRevenue,
    estimatedRevenue,

    // Costs
    totalCost,
    leftoverCost,
    costOfGoodsSold,

    // Profit
    grossProfit,
    profitAfterWaste,
    discountImpact,
    profitMargin,
  };
}
export type ReportSummary = ReturnType<typeof calculateReportSummary>;

export function calculateCategorySummaries(reports: ProductReport[]) {
  const groups = new Map<string, ProductReport[]>();

  for (const report of reports) {
    const category = report.category || "Uncategorized";

    if (!groups.has(category)) {
      groups.set(category, []);
    }

    groups.get(category)!.push(report);
  }

  return Array.from(groups.entries()).map(([category, products]) => ({
    category,
    summary: calculateReportSummary(products),
    products,
  }));
}

export type CategoryReport = ReturnType<
  typeof calculateCategorySummaries
>[number];
