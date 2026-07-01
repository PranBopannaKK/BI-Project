export interface Sale {
  id: number;
  productName: string;
  category: string;
  salesAmount: number;
  costPrice: number;
  profit: number;
  date: Date | string;
  region: string;
  quantity: number;
  customerName?: string;
}

export interface AnalyticsMetadata {
  formula: string;
  logic: string;
  significance: string;
  limitations?: string;
  confidence: number;
}

export interface RFMResult {
  R: number;
  F: number;
  M: number;
  total: number;
  stage: string;
  metadata: AnalyticsMetadata;
}

export interface AnomalyResult {
  anomalies: any[];
  metadata?: AnalyticsMetadata;
}

export interface ForecastResult {
  predicted: number;
  growth: number;
  accuracy: {
    rSquared: number;
    mae: number;
  };
  metadata?: AnalyticsMetadata;
}

export function getCustomerProfiles(sales: Sale[]): any[] {
  const profiles: Record<string, { name: string; totalSpent: number; frequency: number; lastActive: Date }> = {};

  sales.forEach(s => {
    const cName = (s.customerName || "Unknown Client").trim();
    if (!profiles[cName]) {
      profiles[cName] = { name: cName, totalSpent: 0, frequency: 0, lastActive: new Date(0) };
    }
    profiles[cName].totalSpent += Number(s.salesAmount || 0);
    profiles[cName].frequency += 1;

    const saleDate = new Date(s.date);
    if (saleDate > profiles[cName].lastActive) {
      profiles[cName].lastActive = saleDate;
    }
  });

  return Object.values(profiles);
}

export function calculateRFM(customer: any, allSales: Sale[] = []): RFMResult {
  const scores = { R: 3, F: 1, M: 1 };
  const totalSpend = customer.totalSpent;
  const count = customer.frequency;

  if (totalSpend > 20000) scores.M = 5;
  else if (totalSpend > 10000) scores.M = 4;
  else if (totalSpend > 5000) scores.M = 3;
  else if (totalSpend > 1000) scores.M = 2;

  if (count > 20) scores.F = 5;
  else if (count > 10) scores.F = 4;
  else if (count > 5) scores.F = 3;
  else if (count > 2) scores.F = 2;

  let stage = "NEW ACQUISITION";
  const totalScore = scores.R + scores.F + scores.M;

  if (totalScore >= 12) stage = "ENTERPRISE LOYALIST";
  else if (totalScore >= 8) stage = "ACTIVE (GROWING)";
  else if (count > 1 && totalSpend < 500) stage = "AT RISK (CHURN)";
  else if (count === 1) stage = "SINGLE TRANSACTION";

  return {
    ...scores,
    total: totalScore,
    stage,
    metadata: {
      formula: "RFM = Base(3) + Freq(1-5) + Money(1-5)",
      logic: "Weighted behavioral scoring across transactional history.",
      significance: "Determines customer lifetime value and retention priority.",
      confidence: 100,
    },
  };
}

// OLS Linear Regression forecast for the next period
export function forecastNextPeriod(sales: Sale[]): ForecastResult {
  if (sales.length < 2) {
    return { predicted: 0, growth: 0, accuracy: { rSquared: 0, mae: 0 } };
  }

  const monthlyData = groupByMonth(sales);
  const sortedMonths = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0]));

  const dataPoints = sortedMonths.map((entry, index) => ({ x: index, y: entry[1].sales }));

  if (dataPoints.length < 2) {
    return { predicted: 0, growth: 0, accuracy: { rSquared: 0, mae: 0 } };
  }

  const xValues = dataPoints.map(p => p.x);
  if (xValues.every(x => x === xValues[0])) {
    return { predicted: dataPoints[0].y, growth: 0, accuracy: { rSquared: 0, mae: 0 } };
  }

  const n = dataPoints.length;
  const sumX = dataPoints.reduce((a, b) => a + b.x, 0);
  const sumY = dataPoints.reduce((a, b) => a + b.y, 0);
  const sumXY = dataPoints.reduce((a, b) => a + b.x * b.y, 0);
  const sumXX = dataPoints.reduce((a, b) => a + b.x * b.x, 0);

  const denominator = n * sumXX - sumX * sumX;
  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  const predicted = Math.max(0, slope * n + intercept);

  const lastMonthValue = dataPoints[n - 1].y;
  const prevMonthValue = n > 1 ? dataPoints[n - 2].y : lastMonthValue;
  const growth = prevMonthValue === 0 ? 0 : ((lastMonthValue - prevMonthValue) / prevMonthValue) * 100;

  const meanVal = sumY / n;
  let ssRes = 0;
  let ssTot = 0;
  let absoluteErrors = 0;

  dataPoints.forEach(p => {
    const yPred = slope * p.x + intercept;
    ssRes += Math.pow(p.y - yPred, 2);
    ssTot += Math.pow(p.y - meanVal, 2);
    absoluteErrors += Math.abs(p.y - yPred);
  });

  const rSquared = ssTot === 0 ? 0 : 1 - ssRes / ssTot;
  const mae = absoluteErrors / n;

  return {
    predicted,
    growth,
    accuracy: { rSquared: Math.max(0, rSquared), mae },
    metadata: {
      formula: `y = ${slope.toFixed(2)}x + ${intercept.toFixed(2)}`,
      logic: "Numeric time-series linear trend analysis.",
      significance: "Determines revenue trajectory based on monthly aggregates.",
      limitations: "Linear model; may not capture cyclic seasonality.",
      confidence: Math.round(Math.max(0, rSquared) * 100),
    },
  };
}

// IQR-based anomaly detection — robust against high-noise datasets
export function detectAnomalies(sales: Sale[], threshold = 1.5): AnomalyResult {
  const validSales = sales.filter(s => s.salesAmount !== null && !isNaN(Number(s.salesAmount)));
  if (validSales.length < 5) return { anomalies: [] };

  const grouped = groupByDate(validSales);
  const values = Object.values(grouped).map(g => g.sales).sort((a, b) => a - b);

  const q1 = values[Math.floor(values.length / 4)];
  const q3 = values[Math.floor(values.length * (3 / 4))];
  const iqr = q3 - q1;
  const median = values[Math.floor(values.length / 2)];

  const lowerBound = q1 - threshold * iqr;
  const upperBound = q3 + threshold * iqr;

  const anomalies: any[] = [];
  Object.entries(grouped).forEach(([date, data]) => {
    if (data.sales < lowerBound || data.sales > upperBound) {
      const deviation = iqr === 0 ? 0 : (data.sales - median) / iqr;
      anomalies.push({ date, sales: data.sales, zScore: deviation, type: data.sales > median ? "SURGE" : "DROP" });
    }
  });

  return {
    anomalies: anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore)),
    metadata: {
      formula: "Bounds = [Q1 - (k*IQR), Q3 + (k*IQR)]",
      logic: "Robust Interquartile Range (IQR) filtering for high-noise scenarios.",
      significance: "Flags operational outliers using median-based stability metrics.",
      confidence: 95,
    },
  };
}

function groupByDate(sales: Sale[]) {
  const grouped: Record<string, { sales: number; profit: number }> = {};
  sales.forEach(s => {
    const d = new Date(s.date).toLocaleDateString();
    if (!grouped[d]) grouped[d] = { sales: 0, profit: 0 };
    grouped[d].sales += Number(s.salesAmount || 0);
    grouped[d].profit += Number(s.salesAmount || 0) - Number(s.costPrice || 0);
  });
  return grouped;
}

function groupByMonth(sales: Sale[]) {
  const grouped: Record<string, { sales: number }> = {};
  sales.forEach(s => {
    const date = new Date(s.date);
    const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}`;
    if (!grouped[monthKey]) grouped[monthKey] = { sales: 0 };
    grouped[monthKey].sales += Number(s.salesAmount || 0);
  });
  return grouped;
}
