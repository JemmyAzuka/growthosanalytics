import { describe, expect, it } from "vitest";

import {
  DEFAULT_INPUTS,
  getAttributionRows,
  getBudgetAllocation,
  getUnitEconomics,
  parseChannelJson,
} from "@/lib/growthos";

describe("GrowthOS unit economics", () => {
  it("calculates e-commerce contribution LTV, CAC ratios, and first-order profitability", () => {
    const result = getUnitEconomics("ecommerce", DEFAULT_INPUTS.ecommerce);

    expect(result.firstPeriodContribution).toBeCloseTo(44.2, 5);
    expect(result.contributionLtv12).toBeCloseTo(87.8696, 4);
    expect(result.ltvCac12).toBeCloseTo(87.8696 / 48, 4);
    expect(result.paybackMonths).toBeGreaterThan(0);
    expect(getUnitEconomics("ecommerce", { ...DEFAULT_INPUTS.ecommerce, cac: 40 }).paybackMonths).toBe(0);
  });

  it("parses pasted JSON rows into recognized channel metrics", () => {
    const result = parseChannelJson(
      JSON.stringify({
        rows: [
          { source: "Meta Ads", ad_spend: 12500, attributed_conversions: 250 },
          { channel: "unknown network", spend: 900, conversions: 4 },
        ],
      }),
    );

    expect(result.rows).toEqual([{ id: "meta", spend: 12500, conversions: 250 }]);
    expect(result.unmatchedCount).toBe(1);
  });

  it("rejects malformed or unsupported pasted JSON safely", () => {
    expect(parseChannelJson("not json").message).toContain("valid JSON");
    expect(parseChannelJson('{"data":[]}').message).toContain("rows array");
  });

  it("compounds fintech net take-rate contribution by monthly retention", () => {
    const result = getUnitEconomics("fintech", DEFAULT_INPUTS.fintech);
    const monthlyYield = 1_200 * 0.022 * 1.15;
    const expected12 = Array.from({ length: 12 }, (_, month) => monthlyYield * 0.92 ** month)
      .reduce((total, value) => total + value, 0);

    expect(result.contributionLtv12).toBeCloseTo(expected12, 6);
    expect(result.paybackMonths).toBeGreaterThan(0);
  });

  it("keeps attribution credit dynamic and lowers Meta incremental CAC as measured lift improves", () => {
    const inputs = DEFAULT_INPUTS.ecommerce;
    const conservative = getAttributionRows("ecommerce", inputs, "last", 50, 35);
    const strongerLift = getAttributionRows("ecommerce", inputs, "last", 80, 35);
    const metaConservative = conservative.find((row) => row.id === "meta");
    const metaStronger = strongerLift.find((row) => row.id === "meta");

    expect(metaConservative).toBeDefined();
    expect(metaStronger).toBeDefined();
    expect(metaStronger?.incrementalCac).toBeLessThan(metaConservative?.incrementalCac ?? 0);
    expect(conservative.reduce((total, row) => total + row.attributedConversions, 0)).toBe(
      Math.round(inputs.monthlySpend / inputs.cac),
    );
  });

  it("allocates the full budget across the six recommended channel values", () => {
    const budget = 125_000;
    const allocation = getBudgetAllocation(budget, "profit", 48);

    expect(allocation).toHaveLength(6);
    expect(allocation.reduce((total, value) => total + value, 0)).toBeCloseTo(budget, 5);
    expect(allocation.every((value) => value >= 0)).toBe(true);
  });
});