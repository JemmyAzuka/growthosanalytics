export type Industry = "ecommerce" | "fintech";
export type AttributionKey = "last" | "first" | "linear" | "time-decay" | "position" | "shapley";
export type BudgetObjective = "profit" | "customers" | "target-cac";

export interface ScenarioInputs {
  monthlySpend: number;
  cac: number;
  aov: number;
  margin: number;
  repeatRate: number;
  repeatOrders: number;
  tpv: number;
  takeRate: number;
  retention: number;
  crossSell: number;
}

export const DEFAULT_INPUTS: Record<Industry, ScenarioInputs> = {
  ecommerce: {
    monthlySpend: 80_000,
    cac: 48,
    aov: 85,
    margin: 52,
    repeatRate: 38,
    repeatOrders: 2.6,
    tpv: 1_200,
    takeRate: 2.2,
    retention: 92,
    crossSell: 15,
  },
  fintech: {
    monthlySpend: 100_000,
    cac: 65,
    aov: 85,
    margin: 52,
    repeatRate: 38,
    repeatOrders: 2.6,
    tpv: 1_200,
    takeRate: 2.2,
    retention: 92,
    crossSell: 15,
  },
};

export const INDUSTRY_SLIDERS: Record<Industry, {
  key: keyof ScenarioInputs;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}[]> = {
  ecommerce: [
    { key: "monthlySpend", label: "Monthly paid ad spend", min: 10_000, max: 500_000, step: 5_000, format: (value) => formatCurrency(value, true) },
    { key: "cac", label: "Blended CAC", min: 10, max: 250, step: 1, format: (value) => formatCurrency(value) },
    { key: "aov", label: "Average order value", min: 20, max: 500, step: 1, format: (value) => formatCurrency(value) },
    { key: "margin", label: "Contribution margin after COGS / shipping", min: 10, max: 90, step: 1, format: (value) => `${value}%` },
    { key: "repeatRate", label: "12-month repeat purchase rate", min: 5, max: 90, step: 1, format: (value) => `${value}%` },
    { key: "repeatOrders", label: "Orders per repeat customer", min: 1, max: 8, step: 0.1, format: (value) => value.toFixed(1) },
  ],
  fintech: [
    { key: "monthlySpend", label: "Monthly paid ad spend", min: 10_000, max: 500_000, step: 5_000, format: (value) => formatCurrency(value, true) },
    { key: "cac", label: "Cost per funded user / CAC", min: 10, max: 250, step: 1, format: (value) => formatCurrency(value) },
    { key: "tpv", label: "Monthly TPV / AUM per active user", min: 100, max: 10_000, step: 100, format: (value) => formatCurrency(value) },
    { key: "takeRate", label: "Net take rate / interchange margin", min: 0.2, max: 8, step: 0.1, format: (value) => `${value.toFixed(1)}%` },
    { key: "retention", label: "Monthly active retention", min: 60, max: 99, step: 1, format: (value) => `${value}%` },
    { key: "crossSell", label: "Cross-sell credit / FX lift", min: 0, max: 50, step: 1, format: (value) => `${value}%` },
  ],
};

export const ATTRIBUTION_MODELS: { id: AttributionKey; label: string; description: string }[] = [
  { id: "last", label: "Last-touch", description: "100% to the final touch" },
  { id: "first", label: "First-touch", description: "100% to the discovery touch" },
  { id: "linear", label: "Linear", description: "Equal credit across touches" },
  { id: "time-decay", label: "Time-decay", description: "7-day half-life weighting" },
  { id: "position", label: "Position-based", description: "40% · 20% · 40% U-shape" },
  { id: "shapley", label: "Data-driven / Shapley", description: "Removal-effect credit shares" },
];

interface ChannelProfile {
  id: string;
  name: string;
  shortName: string;
  spendShare: number;
  reportedShare: number;
  efficiency: number;
  capacity: number;
  targetCac: number;
  profitWeight: number;
  customerWeight: number;
}

export const CHANNELS: ChannelProfile[] = [
  { id: "meta", name: "Meta Paid Social", shortName: "Meta", spendShare: 0.4, reportedShare: 0.29, efficiency: 0.0205, capacity: 240_000, targetCac: 53, profitWeight: 1.08, customerWeight: 1.0 },
  { id: "nonbrand", name: "Google Non-Brand Search", shortName: "Non-brand", spendShare: 0.22, reportedShare: 0.2, efficiency: 0.0185, capacity: 210_000, targetCac: 48, profitWeight: 1.07, customerWeight: 1.03 },
  { id: "brand", name: "Google Branded Search", shortName: "Brand", spendShare: 0.12, reportedShare: 0.27, efficiency: 0.032, capacity: 95_000, targetCac: 35, profitWeight: 0.88, customerWeight: 0.82 },
  { id: "tiktok", name: "TikTok / Short-Form Video", shortName: "TikTok", spendShare: 0.1, reportedShare: 0.1, efficiency: 0.0145, capacity: 145_000, targetCac: 70, profitWeight: 1.01, customerWeight: 1.1 },
  { id: "affiliate", name: "Affiliate / Creator Partnerships", shortName: "Affiliate", spendShare: 0.09, reportedShare: 0.08, efficiency: 0.018, capacity: 130_000, targetCac: 62, profitWeight: 1.04, customerWeight: 1.09 },
  { id: "lifecycle", name: "Lifecycle Email / Push", shortName: "Lifecycle", spendShare: 0.07, reportedShare: 0.12, efficiency: 0.027, capacity: 72_000, targetCac: 47, profitWeight: 0.94, customerWeight: 0.96 },
];

const ATTRIBUTION_WEIGHTS: Record<AttributionKey, number[]> = {
  last: [0.27, 0.19, 0.26, 0.1, 0.08, 0.1],
  first: [0.31, 0.19, 0.08, 0.2, 0.12, 0.1],
  linear: [0.23, 0.17, 0.14, 0.17, 0.15, 0.14],
  "time-decay": [0.24, 0.19, 0.18, 0.15, 0.13, 0.11],
  position: [0.28, 0.19, 0.11, 0.17, 0.14, 0.11],
  shapley: [0.23, 0.18, 0.12, 0.19, 0.16, 0.12],
};

export interface UnitEconomics {
  firstPeriodContribution: number;
  contributionLtv12: number;
  contributionLtv24: number;
  ltvCac12: number;
  ltvCac24: number;
  paybackMonths: number;
  mer: number;
  netRoas: number;
  paybackCurve: { month: number; contribution: number }[];
}

export function getUnitEconomics(industry: Industry, inputs: ScenarioInputs): UnitEconomics {
  let firstPeriodContribution = 0;
  let contributionLtv12 = 0;
  let contributionLtv24 = 0;
  let mer = 0;
  let paybackMonths = 0;
  const paybackCurve: { month: number; contribution: number }[] = [];

  if (industry === "ecommerce") {
    firstPeriodContribution = inputs.aov * (inputs.margin / 100);
    const annualRepeatContribution = firstPeriodContribution * (inputs.repeatRate / 100) * inputs.repeatOrders;
    contributionLtv12 = firstPeriodContribution + annualRepeatContribution;
    contributionLtv24 = firstPeriodContribution + annualRepeatContribution * 1.45;
    const monthlyRepeatContribution = annualRepeatContribution / 12;
    for (let month = 0; month <= 18; month += 1) {
      paybackCurve.push({
        month,
        contribution: firstPeriodContribution + monthlyRepeatContribution * Math.min(month, 12),
      });
    }
    paybackMonths = firstPeriodContribution >= inputs.cac
      ? 0
      : Math.min(24, Math.ceil((inputs.cac - firstPeriodContribution) / Math.max(monthlyRepeatContribution, 0.01)));
    const grossRevenue12 = inputs.aov * (1 + (inputs.repeatRate / 100) * inputs.repeatOrders);
    mer = grossRevenue12 / Math.max(inputs.cac, 0.01);
  } else {
    firstPeriodContribution = inputs.tpv * (inputs.takeRate / 100) * (1 + inputs.crossSell / 100);
    const monthlyRetention = inputs.retention / 100;
    const monthlyYield = inputs.tpv * (inputs.takeRate / 100) * (1 + inputs.crossSell / 100);
    let cumulative = 0;
    for (let month = 0; month <= 24; month += 1) {
      if (month > 0) cumulative += monthlyYield * monthlyRetention ** (month - 1);
      if (month <= 18) paybackCurve.push({ month, contribution: cumulative });
      if (month === 12) contributionLtv12 = cumulative;
      if (month === 24) contributionLtv24 = cumulative;
      if (paybackMonths === 0 && month > 0 && cumulative >= inputs.cac) paybackMonths = month;
    }
    if (contributionLtv12 === 0) contributionLtv12 = monthlyYield;
    if (contributionLtv24 === 0) contributionLtv24 = contributionLtv12;
    mer = contributionLtv12 / Math.max(inputs.cac, 0.01);
  }

  const ltvCac12 = contributionLtv12 / Math.max(inputs.cac, 0.01);
  const ltvCac24 = contributionLtv24 / Math.max(inputs.cac, 0.01);
  return {
    firstPeriodContribution,
    contributionLtv12,
    contributionLtv24,
    ltvCac12,
    ltvCac24,
    paybackMonths,
    mer,
    netRoas: ltvCac12,
    paybackCurve,
  };
}

export function getCohortRetention(industry: Industry, inputs: ScenarioInputs, month: number, cohortIndex: number) {
  const cohortVariation = ((cohortIndex % 5) - 2) * 0.8;
  if (industry === "ecommerce") {
    const repeatAdjustment = ((inputs.repeatRate - 38) / 100) * 0.4;
    return Math.max(0, Math.round(100 - month * 4.8 + cohortVariation + repeatAdjustment * 100));
  }
  const retained = (inputs.retention / 100) ** month;
  const expansion = 1 + (inputs.crossSell / 100) * Math.min(month / 12, 1);
  return Math.max(0, Math.round(retained * expansion * 100 + cohortVariation));
}

export interface CsvChannelRow {
  id: string;
  spend: number;
  conversions: number;
}

export function parseChannelJson(text: string): { rows: CsvChannelRow[]; unmatchedCount: number; message?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { rows: [], unmatchedCount: 0, message: "Enter valid JSON, then preview it again." };
  }

  const entries = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed["rows"])
      ? parsed["rows"]
      : null;
  if (!entries) {
    return { rows: [], unmatchedCount: 0, message: "Paste a JSON array, or an object containing a rows array." };
  }

  const csvRows = entries.map((entry) => {
    if (!isRecord(entry)) return ",,";
    const channel = entry["channel"] ?? entry["source"] ?? entry["marketing_channel"] ?? "";
    const spend = entry["spend"] ?? entry["ad_spend"] ?? entry["cost"] ?? "";
    const conversions = entry["conversions"] ?? entry["attributed_conversions"] ?? entry["orders"] ?? "";
    return [channel, spend, conversions].map(escapeCsvValue).join(",");
  });

  return parseChannelCsv(["channel,spend,conversions", ...csvRows].join("\n"));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function escapeCsvValue(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export function parseChannelCsv(text: string): { rows: CsvChannelRow[]; unmatchedCount: number; message?: string } {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const headerLine = lines.shift();
  if (!headerLine) return { rows: [], unmatchedCount: 0, message: "The CSV file is empty." };
  const headers = splitCsvLine(headerLine).map((value) => value.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  const channelIndex = headers.findIndex((value) => ["channel", "source", "marketing_channel"].includes(value));
  const spendIndex = headers.findIndex((value) => ["spend", "ad_spend", "cost"].includes(value));
  const conversionIndex = headers.findIndex((value) => ["conversions", "attributed_conversions", "orders"].includes(value));
  if (channelIndex < 0 || spendIndex < 0 || conversionIndex < 0) {
    return { rows: [], unmatchedCount: 0, message: "Expected channel, spend, and conversions columns." };
  }

  const aliases: Record<string, string> = {
    meta: "meta", "meta paid social": "meta", "paid social": "meta", "meta ads": "meta", facebook: "meta",
    nonbrand: "nonbrand", "google non-brand search": "nonbrand", "google non brand search": "nonbrand", "non-brand search": "nonbrand", "google search nonbrand": "nonbrand",
    brand: "brand", "google branded search": "brand", "brand search": "brand", "branded search": "brand",
    tiktok: "tiktok", "tiktok / short-form video": "tiktok", "short-form video": "tiktok",
    affiliate: "affiliate", "affiliate / creator partnerships": "affiliate", creator: "affiliate", partnerships: "affiliate",
    lifecycle: "lifecycle", "lifecycle email / push": "lifecycle", email: "lifecycle", push: "lifecycle",
  };
  const rows: CsvChannelRow[] = [];
  let unmatchedCount = 0;
  for (const line of lines) {
    const cells = splitCsvLine(line);
    const rawChannel = (cells[channelIndex] ?? "").trim().toLowerCase();
    const canonical = aliases[rawChannel];
    const spendText = (cells[spendIndex] ?? "").replace(/[,$\s]/g, "");
    const conversionText = (cells[conversionIndex] ?? "").replace(/[,\s]/g, "");
    const spend = Number(spendText);
    const conversions = Number(conversionText);
    if (!canonical || !Number.isFinite(spend) || !Number.isFinite(conversions) || spend < 0 || conversions < 0) {
      unmatchedCount += 1;
      continue;
    }
    rows.push({ id: canonical, spend, conversions });
  }
  if (rows.length === 0) return { rows, unmatchedCount, message: "No recognized channel rows with valid spend and conversion values were found." };
  return { rows, unmatchedCount };
}

function splitCsvLine(line: string) {
  const values: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index] ?? "";
    if (character === '"' && line[index + 1] === '"' && quoted) {
      current += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      values.push(current);
      current = "";
    } else {
      current += character;
    }
  }
  values.push(current);
  return values;
}

export interface AttributionRow {
  id: string;
  name: string;
  shortName: string;
  spend: number;
  platformReportedConversions: number;
  attributedConversions: number;
  incrementalConversions: number;
  attributedCac: number;
  incrementalCac: number;
  lastTouchDelta: number;
}

export function getAttributionRows(
  _industry: Industry,
  inputs: ScenarioInputs,
  model: AttributionKey,
  socialIncrementality: number,
  brandCannibalization: number,
  csvRows: CsvChannelRow[] | null = null,
): AttributionRow[] {
  const weights = ATTRIBUTION_WEIGHTS[model];
  const lastWeights = ATTRIBUTION_WEIGHTS.last;
  const reportedOverrides = new Map<string, CsvChannelRow>();
  for (const row of csvRows ?? []) reportedOverrides.set(row.id, row);
  const platformRows = CHANNELS.map((channel) => {
    const override = reportedOverrides.get(channel.id);
    const fallbackUnique = inputs.monthlySpend / Math.max(inputs.cac, 0.01);
    return {
      channel,
      spend: override?.spend ?? inputs.monthlySpend * channel.spendShare,
      reported: override?.conversions ?? Math.round(fallbackUnique * channel.reportedShare * 1.55),
    };
  });
  const totalReported = platformRows.reduce((total, row) => total + row.reported, 0);
  const totalConversions = csvRows?.length ? totalReported / 1.55 : inputs.monthlySpend / Math.max(inputs.cac, 0.01);

  return platformRows.map(({ channel, spend, reported }, index) => {
    const share = weights[index] ?? 0;
    const lastShare = lastWeights[index] ?? 0;
    const attributedConversions = totalConversions * share;
    const incrementality = getChannelIncrementality(channel.id, socialIncrementality, brandCannibalization);
    const incrementalConversions = attributedConversions * incrementality;
    return {
      id: channel.id,
      name: channel.name,
      shortName: channel.shortName,
      spend,
      platformReportedConversions: reported,
      attributedConversions: Math.round(attributedConversions),
      incrementalConversions: Math.round(incrementalConversions),
      attributedCac: attributedConversions > 0 ? spend / attributedConversions : 0,
      incrementalCac: incrementalConversions > 0 ? spend / incrementalConversions : 0,
      lastTouchDelta: lastShare > 0 ? ((share / lastShare) - 1) * 100 : 0,
    };
  });
}

export function getChannelIncrementality(channelId: string, socialIncrementality: number, brandCannibalization: number) {
  if (channelId === "meta" || channelId === "tiktok") return socialIncrementality / 100;
  if (channelId === "brand") return 1 - brandCannibalization / 100;
  if (channelId === "nonbrand") return 0.84;
  if (channelId === "affiliate") return 0.82;
  return 0.72;
}

export function getBudgetAllocation(totalBudget: number, objective: BudgetObjective, targetCac: number) {
  const allocation = CHANNELS.map(() => 0);
  const steps = 400;
  const step = totalBudget / steps;
  for (let iteration = 0; iteration < steps; iteration += 1) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    CHANNELS.forEach((channel, index) => {
      const currentSpend = allocation[index] ?? 0;
      const saturation = Math.max(0.055, 1 - currentSpend / channel.capacity);
      const objectiveWeight = objective === "profit"
        ? channel.profitWeight
        : objective === "customers"
          ? channel.customerWeight
          : (Math.max(targetCac, 1) / channel.targetCac) ** 0.7;
      const score = channel.efficiency * saturation ** 1.45 * objectiveWeight;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });
    allocation[bestIndex] = (allocation[bestIndex] ?? 0) + step;
  }
  return allocation;
}

export interface BudgetRow {
  id: string;
  name: string;
  shortName: string;
  currentSpend: number;
  recommendedSpend: number;
  incrementalLift: number;
  currentContribution: number;
  recommendedContribution: number;
  profitGain: number;
}

export function getBudgetRows(
  currentAllocation: number[],
  recommendedAllocation: number[],
  contributionLtv: number,
  socialIncrementality: number,
  brandCannibalization: number,
): BudgetRow[] {
  return CHANNELS.map((channel, index) => {
    const currentSpend = currentAllocation[index] ?? 0;
    const recommendedSpend = recommendedAllocation[index] ?? 0;
    const incrementality = getChannelIncrementality(channel.id, socialIncrementality, brandCannibalization);
    const currentConversions = projectConversions(currentSpend, channel.efficiency, channel.capacity, incrementality);
    const recommendedConversions = projectConversions(recommendedSpend, channel.efficiency, channel.capacity, incrementality);
    const currentContribution = currentConversions * contributionLtv;
    const recommendedContribution = recommendedConversions * contributionLtv;
    return {
      id: channel.id,
      name: channel.name,
      shortName: channel.shortName,
      currentSpend,
      recommendedSpend,
      incrementalLift: recommendedConversions - currentConversions,
      currentContribution,
      recommendedContribution,
      profitGain: recommendedContribution - currentContribution - recommendedSpend + currentSpend,
    };
  });
}

function projectConversions(spend: number, efficiency: number, capacity: number, incrementality: number) {
  const saturation = Math.max(0.22, 1 - (spend / capacity) * 0.58);
  return spend * efficiency * saturation * incrementality;
}

export function getBudgetCurve(contributionLtv: number) {
  const points: Record<string, number>[] = [];
  for (let spend = 0; spend <= 500_000; spend += 50_000) {
    const point: Record<string, number> = { spend };
    CHANNELS.forEach((channel) => {
      const saturation = Math.max(0.07, 1 - spend / channel.capacity);
      point[channel.id] = channel.efficiency * contributionLtv * saturation ** 1.22;
    });
    points.push(point);
  }
  return points;
}

export function formatCurrency(value: number, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? "compact" : "standard",
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}