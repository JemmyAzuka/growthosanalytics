import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleHelp,
  Clipboard,
  Code2,
  Database,
  Download,
  FileUp,
  Landmark,
  Link2,
  Layers3,
  Moon,
  MoreHorizontal,
  MousePointer2,
  Printer,
  RotateCcw,
  Search,
  Settings2,
  ShoppingBag,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type ChangeEvent } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  ATTRIBUTION_MODELS,
  CHANNELS,
  DEFAULT_INPUTS,
  INDUSTRY_SLIDERS,
  getAttributionRows,
  getBudgetAllocation,
  getBudgetCurve,
  getBudgetRows,
  getCohortRetention,
  getUnitEconomics,
  parseChannelJson,
  parseChannelCsv,
  formatCurrency,
  formatNumber,
  type AttributionKey,
  type BudgetObjective,
  type CsvChannelRow,
  type Industry,
  type ScenarioInputs,
} from "@/lib/growthos";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GrowthOS Analytics — Growth Engineering & Marketing Analytics" },
      {
        name: "description",
        content:
          "An executive growth lab for unit economics, multi-touch attribution, incrementality, and budget planning.",
      },
      { property: "og:title", content: "GrowthOS Analytics" },
      {
        property: "og:description",
        content:
          "Make confident growth decisions with live unit economics, attribution, and budget simulations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type DashboardTab = "unit" | "attribution" | "optimizer";
type CodeTab = "sql" | "clv" | "attribution";

const NAV_ITEMS: { id: DashboardTab; label: string; short: string; icon: LucideIcon }[] = [
  { id: "unit", label: "Unit Economics & Cohort LTV", short: "Unit Economics", icon: Activity },
  {
    id: "attribution",
    label: "Multi-Touch Attribution & Incrementality",
    short: "Attribution Lab",
    icon: MousePointer2,
  },
  {
    id: "optimizer",
    label: "Budget Optimizer & Diminishing Returns",
    short: "Budget Optimizer",
    icon: Target,
  },
];

const CODE_SAMPLES: Record<CodeTab, { label: string; title: string; code: string }> = {
  sql: {
    label: "SQL · Cohort & LTV",
    title: "Cohort contribution and repeat behavior",
    code: `WITH first_orders AS (
  SELECT
    customer_id,
    DATE_TRUNC('month', MIN(order_at)) AS cohort_month,
    FIRST_VALUE(source) OVER (
      PARTITION BY customer_id ORDER BY order_at
    ) AS first_touch,
    MIN(order_at) AS acquired_at
  FROM orders
  WHERE order_status = 'paid'
  GROUP BY customer_id, source, order_at
), monthly_activity AS (
  SELECT
    f.cohort_month,
    DATE_TRUNC('month', o.order_at) AS activity_month,
    COUNT(DISTINCT o.customer_id) AS active_customers,
    SUM(o.net_revenue * o.contribution_margin) AS contribution
  FROM first_orders f
  JOIN orders o USING (customer_id)
  GROUP BY 1, 2
)
SELECT
  cohort_month,
  activity_month,
  SUM(contribution) OVER (
    PARTITION BY cohort_month ORDER BY activity_month
  ) AS cumulative_contribution_ltv,
  FIRST_VALUE(active_customers) OVER (
    PARTITION BY cohort_month ORDER BY activity_month
  ) AS cohort_size
FROM monthly_activity;`,
  },
  clv: {
    label: "Python · Predictive CLV",
    title: "BG/NBD repeat probability with Gamma-Gamma value",
    code: `from lifetimes import BetaGeoFitter, GammaGammaFitter
from lifetimes.utils import summary_data_from_transaction_data

summary = summary_data_from_transaction_data(
    orders,
    customer_id_col="customer_id",
    datetime_col="order_at",
    monetary_value_col="contribution_after_cogs",
    observation_period_end=analysis_cutoff,
)

bg_nbd = BetaGeoFitter(penalizer_coef=0.01)
bg_nbd.fit(summary["frequency"], summary["recency"], summary["T"])

repeat_probability = bg_nbd.conditional_probability_alive(
    summary["frequency"], summary["recency"], summary["T"]
)

repeaters = summary[summary["frequency"] > 0]
gamma_gamma = GammaGammaFitter(penalizer_coef=0.01)
gamma_gamma.fit(repeaters["frequency"], repeaters["monetary_value"])

predicted_12m_clv = gamma_gamma.customer_lifetime_value(
    bg_nbd, summary["frequency"], summary["recency"], summary["T"],
    time=12, freq="D", discount_rate=0.01,
)`,
  },
  attribution: {
    label: "Python · Shapley Attribution",
    title: "Channel removal effects across observed paths",
    code: `import numpy as np
from collections import Counter

def transition_matrix(paths, channels):
    transitions = Counter()
    for path in paths:
        journey = ["START", *path, "CONVERT"]
        transitions.update(zip(journey[:-1], journey[1:]))
    matrix = np.zeros((len(channels) + 2, len(channels) + 2))
    for (source, target), count in transitions.items():
        matrix[index[source], index[target]] = count
    return matrix / np.maximum(matrix.sum(axis=1, keepdims=True), 1)

def removal_effect(paths, channel, conversion_rate):
    journeys_without = [
        [touch for touch in path if touch != channel]
        for path in paths
    ]
    removed_rate = predict_conversion_rate(journeys_without)
    return max(0.0, (conversion_rate - removed_rate) / conversion_rate)

effects = {c: removal_effect(paths, c, baseline_rate) for c in channels}
shapley_credit = normalize(effects)  # shares sum to 1.0
incremental_roas = (attributed_revenue * shapley_credit) / channel_spend`,
  },
};

const JOURNEYS = [
  { path: ["TikTok", "Meta retargeting", "Brand search"], days: 8.4, touches: 5, share: 26 },
  { path: ["Creator", "Non-brand search"], days: 4.1, touches: 3, share: 21 },
  { path: ["Meta prospecting", "Lifecycle", "Brand search"], days: 6.8, touches: 4, share: 18 },
  { path: ["TikTok", "Creator", "Meta retargeting"], days: 11.2, touches: 6, share: 14 },
  { path: ["Non-brand search", "Lifecycle"], days: 2.6, touches: 2, share: 11 },
];

const OBJECTIVES: { id: BudgetObjective; label: string }[] = [
  { id: "profit", label: "Maximize net contribution" },
  { id: "customers", label: "Maximize new customers" },
  { id: "target-cac", label: "Hit target blended CAC" },
];

type ConnectorOptionId = "google-ads" | "meta-ads" | "bigquery" | "ga4-export" | "search-console";

const CONNECTOR_OPTIONS: {
  id: ConnectorOptionId;
  name: string;
  scope: string;
  description: string;
  icon: LucideIcon;
  setup: string;
}[] = [
  {
    id: "google-ads",
    name: "Google Ads",
    scope: "Paid media",
    description: "Campaign spend, clicks, and reported conversions.",
    icon: Search,
    setup: "Add and link Google Ads from Lovable Project Settings → Connectors. Account reports still need to be mapped before they appear in this dashboard.",
  },
  {
    id: "meta-ads",
    name: "Meta Ads",
    scope: "Paid media",
    description: "Facebook and Instagram campaign spend and results.",
    icon: Activity,
    setup: "Add and link Meta Ads from Lovable Project Settings → Connectors. Account reports still need to be mapped before they appear in this dashboard.",
  },
  {
    id: "bigquery",
    name: "BigQuery",
    scope: "Data warehouse",
    description: "Channel reporting tables and exported analytics data.",
    icon: Database,
    setup: "Add and link BigQuery from Lovable Project Settings → Connectors. Choose the reporting tables and fields you want GrowthOS to use.",
  },
  {
    id: "ga4-export",
    name: "GA4 via BigQuery",
    scope: "Web analytics",
    description: "Traffic and event data from a GA4 BigQuery export.",
    icon: BarChart3,
    setup: "Enable the BigQuery export in your GA4 property, then add and link BigQuery from Lovable Project Settings → Connectors. The Google Analytics link available here sends tracking events; it does not read GA4 reports.",
  },
  {
    id: "search-console",
    name: "Google Search Console",
    scope: "Organic search",
    description: "Search clicks, impressions, and queries—not paid spend.",
    icon: Search,
    setup: "Add and link Google Search Console from Lovable Project Settings → Connectors. Search performance data must be mapped before it can populate a GrowthOS view.",
  },
];

function Index() {
  const [industry, setIndustry] = useState<Industry>("ecommerce");
  const [inputs, setInputs] = useState<ScenarioInputs>(DEFAULT_INPUTS.ecommerce);
  const [activeTab, setActiveTab] = useState<DashboardTab>("unit");
  const [darkMode, setDarkMode] = useState(true);
  const [attributionModel, setAttributionModel] = useState<AttributionKey>("last");
  const [socialIncrementality, setSocialIncrementality] = useState(68);
  const [brandCannibalization, setBrandCannibalization] = useState(35);
  const [budgetTotal, setBudgetTotal] = useState<number | null>(null);
  const [objective, setObjective] = useState<BudgetObjective>("profit");
  const [appliedAllocation, setAppliedAllocation] = useState<number[] | null>(null);
  const [dialog, setDialog] = useState<"upload" | "export" | "connectors" | null>(null);
  const [dataEntryMode, setDataEntryMode] = useState<"file" | "paste">("file");
  const [pastedJson, setPastedJson] = useState("");
  const [selectedConnector, setSelectedConnector] = useState<ConnectorOptionId>("google-ads");
  const [codeDrawerOpen, setCodeDrawerOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<CodeTab>("sql");
  const [csvPreview, setCsvPreview] = useState<ReturnType<typeof parseChannelCsv> | null>(null);
  const [activeCsvRows, setActiveCsvRows] = useState<CsvChannelRow[] | null>(null);
  const [copied, setCopied] = useState(false);

  const economics = useMemo(() => getUnitEconomics(industry, inputs), [industry, inputs]);
  const effectiveBudget = budgetTotal ?? inputs.monthlySpend;
  const recommendedAllocation = useMemo(
    () => getBudgetAllocation(effectiveBudget, objective, inputs.cac),
    [effectiveBudget, objective, inputs.cac],
  );
  const currentAllocation = appliedAllocation ?? CHANNELS.map((channel) => effectiveBudget * channel.spendShare);
  const budgetRows = useMemo(
    () =>
      getBudgetRows(
        currentAllocation,
        recommendedAllocation,
        economics.contributionLtv12,
        socialIncrementality,
        brandCannibalization,
      ),
    [currentAllocation, recommendedAllocation, economics.contributionLtv12, socialIncrementality, brandCannibalization],
  );
  const attributionRows = useMemo(
    () =>
      getAttributionRows(
        industry,
        inputs,
        attributionModel,
        socialIncrementality,
        brandCannibalization,
        activeCsvRows,
      ),
    [industry, inputs, attributionModel, socialIncrementality, brandCannibalization, activeCsvRows],
  );
  const budgetCurves = useMemo(
    () => getBudgetCurve(economics.contributionLtv12),
    [economics.contributionLtv12],
  );

  const changeIndustry = (nextIndustry: Industry) => {
    setIndustry(nextIndustry);
    setInputs(DEFAULT_INPUTS[nextIndustry]);
    setBudgetTotal(null);
    setAppliedAllocation(null);
    setActiveCsvRows(null);
    setCsvPreview(null);
  };

  const updateInput = (key: keyof ScenarioInputs, value: number) => {
    setInputs((previous) => ({ ...previous, [key]: value }));
    if (key === "monthlySpend") {
      setBudgetTotal(value);
      setAppliedAllocation(null);
    }
  };

  const handleCsvUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setCsvPreview(parseChannelCsv(await file.text()));
    event.currentTarget.value = "";
  };

  const previewPastedJson = () => setCsvPreview(parseChannelJson(pastedJson));

  const openCodeDrawer = () => {
    setCodeTab(activeTab === "unit" ? "sql" : activeTab === "attribution" ? "attribution" : "clv");
    setCodeDrawerOpen(true);
  };

  const summaryText = [
    `GrowthOS Analytics · ${industry === "ecommerce" ? "E-Commerce" : "Fintech"} scenario`,
    `12-month contribution LTV: ${formatCurrency(economics.contributionLtv12)}`,
    `LTV:CAC: ${economics.ltvCac12.toFixed(2)}x at 12 months · ${economics.ltvCac24.toFixed(2)}x at 24 months`,
    `CAC payback: ${economics.paybackMonths === 0 ? "First period" : `${economics.paybackMonths} months`}`,
    `Blended MER: ${economics.mer.toFixed(2)}x · 12-month net ROAS: ${economics.netRoas.toFixed(2)}x`,
    `Recommended monthly allocation: ${formatCurrency(effectiveBudget)} with ${OBJECTIVES.find((item) => item.id === objective)?.label.toLowerCase() ?? "net contribution"}.`,
  ].join("\n");

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const openExport = () => {
    setCopied(false);
    setDialog("export");
  };

  const renderActiveView = () => {
    if (activeTab === "attribution") {
      return (
        <AttributionView
          industry={industry}
          inputs={inputs}
          model={attributionModel}
          setModel={setAttributionModel}
          socialIncrementality={socialIncrementality}
          setSocialIncrementality={setSocialIncrementality}
          brandCannibalization={brandCannibalization}
          setBrandCannibalization={setBrandCannibalization}
          rows={attributionRows}
          hasCustomData={Boolean(activeCsvRows?.length)}
        />
      );
    }
    if (activeTab === "optimizer") {
      return (
        <OptimizerView
          budget={effectiveBudget}
          setBudget={(value) => {
            setBudgetTotal(value);
            setAppliedAllocation(null);
          }}
          objective={objective}
          setObjective={(value) => {
            setObjective(value);
            setAppliedAllocation(null);
          }}
          contributionLtv={economics.contributionLtv12}
          currentAllocation={currentAllocation}
          recommendedAllocation={recommendedAllocation}
          rows={budgetRows}
          curves={budgetCurves}
          applied={Boolean(appliedAllocation)}
          applyAllocation={() => setAppliedAllocation(recommendedAllocation)}
          socialIncrementality={socialIncrementality}
          brandCannibalization={brandCannibalization}
        />
      );
    }
    return <UnitEconomicsView industry={industry} inputs={inputs} economics={economics} />;
  };

  return (
    <div className={`app-shell ${darkMode ? "theme-dark" : "theme-light"}`}>
      <header className="app-header">
        <div className="header-topline">
          <div className="brand-lockup">
            <div className="brand-icon"><Layers3 size={19} strokeWidth={2.2} /></div>
            <div>
              <div className="brand-title">GrowthOS <span>Analytics</span></div>
              <div className="brand-subtitle">Unit Economics <b>·</b> Multi-Touch Attribution <b>·</b> Incrementality</div>
            </div>
          </div>
          <div className="header-actions">
            <div className="industry-switcher" aria-label="Industry mode">
              <button
                type="button"
                className={industry === "ecommerce" ? "industry-option selected" : "industry-option"}
                onClick={() => changeIndustry("ecommerce")}
                aria-pressed={industry === "ecommerce"}
              >
                <ShoppingBag size={14} /> <span>E-Commerce</span><small>DTC / Marketplace</small>
              </button>
              <button
                type="button"
                className={industry === "fintech" ? "industry-option selected" : "industry-option"}
                onClick={() => changeIndustry("fintech")}
                aria-pressed={industry === "fintech"}
              >
                <Landmark size={14} /> <span>Fintech</span><small>Consumer / Payments</small>
              </button>
            </div>
            <button
              type="button"
              className="icon-button theme-toggle"
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => setDarkMode((value) => !value)}
              title={darkMode ? "Light mode" : "Dark mode"}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>

        <div className="header-bottomline">
          <nav className="primary-nav" aria-label="Analytics workspaces">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`nav-tab ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => setActiveTab(item.id)}
                  aria-pressed={activeTab === item.id}
                >
                  <Icon size={15} /> <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="header-utility-actions">
            <button className="button button-quiet" type="button" onClick={() => { setCsvPreview(null); setPastedJson(""); setDataEntryMode("file"); setDialog("upload"); }}>
              <FileUp size={15} /> <span>Add Channel Data</span>
            </button>
            <button className="button button-quiet" type="button" onClick={() => setDialog("connectors")}>
              <Database size={15} /> <span>Data Connectors</span>
            </button>
            <button className="button button-quiet" type="button" onClick={openCodeDrawer}>
              <Code2 size={15} /> <span>SQL &amp; Python Logic</span>
            </button>
            <button className="button button-primary" type="button" onClick={openExport}>
              <Download size={15} /> <span>Export Executive Summary</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="workspace-heading">
          <div>
            <div className="eyebrow"><span className="live-dot" /> GROWTH ENGINEERING WORKSPACE <span className="eyebrow-divider">/</span> {industry === "ecommerce" ? "E-COMMERCE" : "FINTECH"}</div>
            <h1>{NAV_ITEMS.find((item) => item.id === activeTab)?.short ?? "Unit Economics"}</h1>
            <p className="workspace-description">
              {activeTab === "unit"
                ? "Model contribution, payback, and retention before you scale spend."
                : activeTab === "attribution"
                  ? "Reconcile platform claims with attributed and incremental outcomes."
                  : "Move budget toward the next best marginal dollar, not the last click."}
            </p>
          </div>
          <div className="scenario-controls">
            <span className="scenario-status"><span className="status-ring" /> Scenario live</span>
            <button
              className="icon-button reset-button"
              type="button"
              aria-label="Reset scenario"
              title="Reset to sample scenario"
              onClick={() => {
                setInputs(DEFAULT_INPUTS[industry]);
                setBudgetTotal(null);
                setAppliedAllocation(null);
                setSocialIncrementality(68);
                setBrandCannibalization(35);
                setActiveCsvRows(null);
                setCsvPreview(null);
              }}
            >
              <RotateCcw size={15} />
            </button>
            <button className="icon-button" type="button" aria-label="More scenario actions" title="Scenario actions"><MoreHorizontal size={17} /></button>
          </div>
        </div>

        <div className="dashboard-layout">
          <aside className="input-sidebar">
            <div className="sidebar-title-row">
              <div className="section-label"><Settings2 size={14} /> Scenario inputs</div>
              <button
                className="text-button"
                type="button"
                onClick={() => setInputs(DEFAULT_INPUTS[industry])}
              >
                Reset
              </button>
            </div>
            <div className="input-context"><span className="industry-mark">{industry === "ecommerce" ? <ShoppingBag size={14} /> : <Landmark size={14} />}</span>{industry === "ecommerce" ? "E-Commerce model" : "Fintech model"}<ChevronDown size={13} /></div>
            <div className="slider-stack">
              {INDUSTRY_SLIDERS[industry].map((slider) => (
                <SliderControl
                  key={slider.key}
                  label={slider.label}
                  value={inputs[slider.key]}
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  formatted={slider.format(inputs[slider.key])}
                  onChange={(value) => updateInput(slider.key, value)}
                />
              ))}
            </div>
            <div className="sidebar-footnote"><CircleHelp size={13} /> Estimates update instantly; no data leaves this browser.</div>
            <div className="sidebar-divider" />
            <div className="sidebar-mini-heading">SCENARIO HEALTH</div>
            <div className="health-row"><span className="health-label"><span className="health-dot health-good" />Inputs in range</span><span className="health-value">6 / 6</span></div>
            <div className="health-row"><span className="health-label"><span className="health-dot health-blue" />Sample data</span><span className="health-value">Loaded</span></div>
            {activeCsvRows?.length ? <div className="imported-pill"><BadgeCheck size={13} /> Custom channel CSV active</div> : null}
          </aside>

          <section className="workspace-content" aria-label="Growth analytics workspace">
            {renderActiveView()}
            <div className="bottom-note"><Sparkles size={13} /> Planning estimates use your selected assumptions and sample channel data. Validate against your source of truth before making material budget changes.</div>
          </section>
        </div>
      </main>

      <footer className="app-footer">
        <span>Created by <strong>Ifeoma Azuka</strong> @ MIMA Labs</span>
      </footer>

      {dialog === "connectors" ? (
        <Modal title="Analytics data connectors" eyebrow="DATA SOURCES" onClose={() => setDialog(null)} className="connector-modal-card">
          <p className="modal-description">Choose a source to see how to add it. You manage and link these services in Lovable; GrowthOS currently imports channel metrics through CSV or pasted JSON.</p>
          <div className="connector-options-grid" aria-label="Available analytics sources">
            {CONNECTOR_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={selectedConnector === option.id ? "connector-option selected" : "connector-option"}
                  aria-pressed={selectedConnector === option.id}
                  onClick={() => setSelectedConnector(option.id)}
                >
                  <span className="connector-option-icon"><Icon size={16} /></span>
                  <span className="connector-option-copy"><strong>{option.name}</strong><small>{option.description}</small></span>
                  <span className="connector-option-scope">{option.scope}</span>
                </button>
              );
            })}
          </div>
          {CONNECTOR_OPTIONS.find((option) => option.id === selectedConnector) ? (
            <div className="connector-setup-note">
              <div className="connector-setup-heading"><Link2 size={14} /><strong>How to add {CONNECTOR_OPTIONS.find((option) => option.id === selectedConnector)?.name}</strong></div>
              <p>{CONNECTOR_OPTIONS.find((option) => option.id === selectedConnector)?.setup}</p>
              <small>Linking a connector alone does not turn on automatic syncing or change the sample metrics.</small>
            </div>
          ) : null}
          <div className="modal-actions">
            <button className="button button-quiet" type="button" onClick={() => { setDialog(null); setDataEntryMode("file"); setCsvPreview(null); }}>Use CSV or JSON instead</button>
            <button className="button button-primary" type="button" onClick={() => setDialog(null)}>Done</button>
          </div>
        </Modal>
      ) : null}

      {dialog === "upload" ? (
        <Modal title="Add channel data" eyebrow="LOCAL DATA SOURCE" onClose={() => setDialog(null)}>
          <p className="modal-description">Bring channel-level spend and conversion data into this scenario by file or paste. Data is processed in this browser only.</p>
          <div className="data-entry-tabs" role="tablist" aria-label="Choose a data entry method">
            <button type="button" role="tab" aria-selected={dataEntryMode === "file"} className={dataEntryMode === "file" ? "data-entry-tab selected" : "data-entry-tab"} onClick={() => { setDataEntryMode("file"); setCsvPreview(null); }}><FileUp size={14} /> Upload CSV</button>
            <button type="button" role="tab" aria-selected={dataEntryMode === "paste"} className={dataEntryMode === "paste" ? "data-entry-tab selected" : "data-entry-tab"} onClick={() => { setDataEntryMode("paste"); setCsvPreview(null); }}><Clipboard size={14} /> Paste JSON</button>
          </div>
          {dataEntryMode === "file" ? (
            <label className="upload-dropzone">
              <input aria-label="Choose a CSV file" type="file" accept=".csv,text/csv" onChange={handleCsvUpload} />
              <span className="upload-icon"><FileUp size={21} /></span>
              <strong>Choose a CSV file</strong>
              <span>Expected columns: <code>channel, spend, conversions</code></span>
              <small>Recognized channels map to the six core channel groups.</small>
            </label>
          ) : (
            <div className="paste-json-panel">
              <label className="paste-json-label" htmlFor="channel-json-data">Paste a JSON array or an object with a rows array</label>
              <textarea
                id="channel-json-data"
                aria-label="Paste JSON channel data"
                value={pastedJson}
                onChange={(event) => { setPastedJson(event.currentTarget.value); setCsvPreview(null); }}
                placeholder={'[{"channel":"meta","spend":42000,"conversions":120}]'}
                spellCheck={false}
              />
              <div className="paste-json-hint">Accepted fields: channel / source, spend / ad_spend / cost, conversions / orders.</div>
              <button className="button button-quiet preview-paste-button" type="button" disabled={!pastedJson.trim()} onClick={previewPastedJson}>Preview pasted data <ArrowRight size={13} /></button>
            </div>
          )}
          {csvPreview ? (
            <div className={csvPreview.rows.length ? "csv-preview success" : "csv-preview error"}>
              <div className="csv-preview-heading"><span>{csvPreview.rows.length ? <Check size={14} /> : <CircleHelp size={14} />}</span><strong>{csvPreview.rows.length ? `${csvPreview.rows.length} channel rows recognized` : "Could not map this CSV"}</strong></div>
              {csvPreview.rows.length ? (
                <>
                  <div className="csv-preview-table">
                    <span>Channel</span><span>Spend</span><span>Reported conversions</span>
                    {csvPreview.rows.slice(0, 4).map((row) => <ReactCsvPreviewRow key={row.id} row={row} />)}
                  </div>
                  <p>{csvPreview.unmatchedCount ? `${csvPreview.unmatchedCount} unmatched rows will be ignored.` : "All recognized rows will be used in the Attribution Lab."}</p>
                </>
              ) : <p>{csvPreview.message ?? "Use headers named channel, spend, and conversions, then try again."}</p>}
            </div>
          ) : null}
          <div className="modal-actions">
            <button className="button button-quiet" type="button" onClick={() => setDialog(null)}>Cancel</button>
            <button
              className="button button-primary"
              type="button"
              disabled={!csvPreview?.rows.length}
              onClick={() => {
                if (csvPreview?.rows.length) setActiveCsvRows(csvPreview.rows);
                setDialog(null);
              }}
            >Use this data <ArrowRight size={14} /></button>
          </div>
        </Modal>
      ) : null}

      {dialog === "export" ? (
        <Modal title="Executive summary" eyebrow="SCENARIO SNAPSHOT" onClose={() => setDialog(null)}>
          <p className="modal-description">A clean readout of the current simulation, ready to copy or print.</p>
          <div className="summary-sheet">
            <div className="summary-brand"><div className="brand-icon"><Layers3 size={16} /></div><div><strong>GrowthOS Analytics</strong><span>{industry === "ecommerce" ? "E-Commerce" : "Fintech"} · Executive Summary</span></div></div>
            <div className="summary-date">LIVE SCENARIO</div>
            <div className="summary-metrics">
              <SummaryMetric label="12-mo contribution LTV" value={formatCurrency(economics.contributionLtv12)} />
              <SummaryMetric label="LTV : CAC" value={`${economics.ltvCac12.toFixed(2)}x`} />
              <SummaryMetric label="CAC payback" value={economics.paybackMonths === 0 ? "First period" : `${economics.paybackMonths} mo`} />
              <SummaryMetric label="Net ROAS" value={`${economics.netRoas.toFixed(2)}x`} />
            </div>
            <div className="summary-callout"><Sparkles size={15} /><span>At a monthly budget of <strong>{formatCurrency(effectiveBudget)}</strong>, the current objective is <strong>{OBJECTIVES.find((item) => item.id === objective)?.label.toLowerCase()}</strong>. The 24-month modeled LTV:CAC is <strong>{economics.ltvCac24.toFixed(2)}x</strong>.</span></div>
            <p className="summary-disclaimer">Directional planning model · Based on the assumptions shown in GrowthOS Analytics · Not a financial forecast</p>
          </div>
          <div className="modal-actions">
            <button className="button button-quiet" type="button" onClick={() => window.print()}><Printer size={15} /> Print</button>
            <button className="button button-primary" type="button" onClick={copySummary}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? "Copied" : "Copy summary"}</button>
          </div>
        </Modal>
      ) : null}

      {codeDrawerOpen ? (
        <div className="drawer-backdrop" onClick={() => setCodeDrawerOpen(false)}>
          <aside className="code-drawer" role="dialog" aria-modal="true" aria-label="SQL and Python logic" onClick={(event) => event.stopPropagation()}>
            <div className="drawer-header"><div><div className="eyebrow">MODEL TRANSPARENCY</div><h2>SQL &amp; Python Logic</h2></div><button className="icon-button" aria-label="Close code drawer" type="button" onClick={() => setCodeDrawerOpen(false)}><X size={18} /></button></div>
            <p className="drawer-description">Reference implementations for the analytics behind this active workspace. Adapt table names and validation before production use.</p>
            <div className="code-tabs" role="tablist" aria-label="Code examples">
              {(Object.keys(CODE_SAMPLES) as CodeTab[]).map((id) => (
                <button key={id} role="tab" type="button" aria-selected={codeTab === id} className={codeTab === id ? "code-tab selected" : "code-tab"} onClick={() => setCodeTab(id)}>{CODE_SAMPLES[id].label}</button>
              ))}
            </div>
            <div className="code-example-heading"><div><span className="code-language">{codeTab === "sql" ? "SQL" : "PYTHON"}</span><h3>{CODE_SAMPLES[codeTab].title}</h3></div><button className="icon-button" type="button" aria-label="Copy code example" title="Copy code" onClick={async () => { try { await navigator.clipboard.writeText(CODE_SAMPLES[codeTab].code); } catch { /* Clipboard permissions vary by browser. */ } }}><Clipboard size={15} /></button></div>
            <pre className="code-block"><code>{highlightCode(CODE_SAMPLES[codeTab].code)}</code></pre>
            <div className="drawer-footer"><span><CircleHelp size={13} /> Illustrative reference code, not connected to a live warehouse.</span><button className="button button-quiet" type="button" onClick={() => setCodeDrawerOpen(false)}>Done</button></div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  formatted,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatted: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="range-control">
      <span className="range-label-row"><span>{label}</span><span className="range-value">{formatted}</span></span>
      <input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="range-ends"><span>{formatInputEdge(min, label)}</span><span>{formatInputEdge(max, label)}</span></span>
    </label>
  );
}

function formatInputEdge(value: number, label: string) {
  if (label.toLowerCase().includes("rate") || label.includes("Margin") || label.includes("Retention")) return `${value}%`;
  if (label.toLowerCase().includes("orders")) return value.toFixed(1);
  return formatCurrency(value, true);
}

function UnitEconomicsView({
  industry,
  inputs,
  economics,
}: {
  industry: Industry;
  inputs: ScenarioInputs;
  economics: ReturnType<typeof getUnitEconomics>;
}) {
  const curve = useMemo(() => economics.paybackCurve, [economics.paybackCurve]);
  const ratioHealth = economics.ltvCac12 >= 3 ? "healthy" : economics.ltvCac12 >= 1 ? "watch" : "risk";
  const healthLabel = ratioHealth === "healthy" ? "Healthy" : ratioHealth === "watch" ? "Watch" : "Below plan";
  const paybackCopy = economics.paybackMonths === 0
    ? "First-order profitable"
    : economics.paybackMonths <= 6
      ? `Payback in ${economics.paybackMonths} months`
      : "Longer payback window";

  return (
    <>
      <div className="kpi-grid">
        <KpiCard icon={TrendingUp} iconTone="violet" label="12-Month Contribution LTV" value={formatCurrency(economics.contributionLtv12)} helper={industry === "ecommerce" ? "Expected post-COGS contribution" : "Net take-rate contribution"} />
        <KpiCard icon={Target} iconTone="blue" label="LTV : CAC Ratio" value={`${economics.ltvCac12.toFixed(2)}x`} helper={`24-month trajectory · ${economics.ltvCac24.toFixed(2)}x`} badge={healthLabel} badgeTone={ratioHealth} />
        <KpiCard icon={Activity} iconTone="green" label="CAC Payback Period" value={economics.paybackMonths === 0 ? "< 1 mo" : `${economics.paybackMonths} mo`} helper={paybackCopy} badge={economics.paybackMonths === 0 ? "First-period profitable" : economics.paybackMonths <= 6 ? "On track" : "Monitor"} badgeTone={economics.paybackMonths <= 6 ? "healthy" : "watch"} />
        <KpiCard icon={BarChart3} iconTone="amber" label="Blended MER / 12-Mo Net ROAS" value={`${economics.mer.toFixed(2)}x`} helper={`Net ROAS ${economics.netRoas.toFixed(2)}x`} miniValues={[{ label: "MER", value: `${economics.mer.toFixed(2)}x` }, { label: "Net ROAS", value: `${economics.netRoas.toFixed(2)}x` }]} />
      </div>

      <div className="section-heading chart-section-heading">
        <div><h2>Payback &amp; cohort quality</h2><p>Contribution recovery and retained customer value over time</p></div>
        <div className="period-pill"><span className="period-dot" /> 18-month view</div>
      </div>
      <div className="unit-chart-grid">
        <div className="panel chart-panel payback-panel">
          <PanelHeading icon={Activity} title="Cumulative contribution vs. CAC" subtitle="Acquisition cost recovery by customer age" info="The contribution curve crosses the CAC reference line at the modeled payback month." />
          <div className="chart-legend"><span><i className="legend-dot legend-violet" /> Cumulative contribution</span><span><i className="legend-line" /> Blended CAC · {formatCurrency(inputs.cac)}</span></div>
          <div className="payback-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={curve} margin={{ top: 12, right: 12, left: 3, bottom: 0 }}>
                <defs><linearGradient id="contributionFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} /><stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.01} /></linearGradient></defs>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickFormatter={(value: number) => `M${value}`} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickFormatter={(value: number) => formatCurrency(value, true)} width={56} />
                <Tooltip content={<ChartTooltip currency />} />
                <ReferenceLine y={inputs.cac} stroke="var(--chart-4)" strokeDasharray="5 5" strokeWidth={1.5} label={{ value: "CAC", fill: "var(--chart-4)", fontSize: 10, position: "insideTopRight" }} />
                <Area type="monotone" dataKey="contribution" name="Cumulative contribution" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#contributionFill)" activeDot={{ r: 4, fill: "var(--chart-1)", stroke: "var(--surface-1)", strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footer-note"><span className="footer-check"><Check size={11} /></span><span>{economics.paybackMonths === 0 ? "Initial purchase contribution exceeds acquisition cost." : `Break-even reached in month ${economics.paybackMonths} under the current assumptions.`}</span></div>
        </div>

        <div className="panel cohort-panel">
          <PanelHeading icon={Users} title="12-Month NRR Cohorts" subtitle="Revenue retention by acquisition month" info="Illustrative cohort retention matrix based on the active industry assumptions." />
          <div className="cohort-key"><span>LOW RETENTION</span><span className="cohort-key-gradient" /><span>HIGH</span></div>
          <div className="cohort-table-wrap">
            <table className="cohort-table" aria-label="12-month net revenue retention cohort heatmap">
              <thead><tr><th scope="col">Cohort</th>{Array.from({ length: 12 }, (_, index) => <th scope="col" key={index}>M{index + 1}</th>)}</tr></thead>
              <tbody>
                {Array.from({ length: 12 }, (_, cohortIndex) => (
                  <tr key={cohortIndex}>
                    <th scope="row">{new Date(2025, cohortIndex, 1).toLocaleString("en-US", { month: "short" })}</th>
                    {Array.from({ length: 12 }, (_, ageIndex) => {
                      const value = getCohortRetention(industry, inputs, ageIndex + 1, cohortIndex);
                      return <td key={ageIndex}><span className={`heat-cell heat-${getHeatLevel(value)}`} title={`${value}% retained`} aria-label={`${value}% retained`}>{value}</span></td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cohort-footnote"><span className="status-ring" /> {industry === "ecommerce" ? `Repeat rate modeled at ${inputs.repeatRate}% over 12 months` : `Monthly retention assumption ${inputs.retention}%`} <CircleHelp size={13} /></div>
        </div>
      </div>
      <div className="assumption-strip"><span className="assumption-label"><CircleHelp size={13} /> MODEL NOTE</span><span>{industry === "ecommerce" ? "Repeat contribution is spread evenly through month 12; the 24-month view extends year-one repeat volume by a 45% continuation factor." : "Fintech contribution compounds monthly take-rate revenue by active-user survival; cross-sell lift is applied to retained users."}</span></div>
    </>
  );
}

function AttributionView({
  industry,
  inputs,
  model,
  setModel,
  socialIncrementality,
  setSocialIncrementality,
  brandCannibalization,
  setBrandCannibalization,
  rows,
  hasCustomData,
}: {
  industry: Industry;
  inputs: ScenarioInputs;
  model: AttributionKey;
  setModel: (value: AttributionKey) => void;
  socialIncrementality: number;
  setSocialIncrementality: (value: number) => void;
  brandCannibalization: number;
  setBrandCannibalization: (value: number) => void;
  rows: ReturnType<typeof getAttributionRows>;
  hasCustomData: boolean;
}) {
  const totalAttributed = rows.reduce((total, row) => total + row.attributedConversions, 0);
  const totalIncremental = rows.reduce((total, row) => total + row.incrementalConversions, 0);
  const totalSpend = rows.reduce((total, row) => total + row.spend, 0);
  const blendedIncrementalCac = totalIncremental > 0 ? totalSpend / totalIncremental : 0;
  const chartData = rows.map((row) => ({
    name: row.shortName,
    incremental: row.incrementalConversions,
    attributedOnly: Math.max(0, row.attributedConversions - row.incrementalConversions),
    platformOnly: Math.max(0, row.platformReportedConversions - row.attributedConversions),
  }));

  return (
    <>
      <div className="attribution-summary-row">
        <div className="summary-stat"><span>DEDUPED ATTRIBUTED</span><strong>{formatNumber(totalAttributed)}</strong><small>Model-credited conversions</small></div>
        <div className="summary-stat"><span>INCREMENTAL CONVERSIONS</span><strong>{formatNumber(totalIncremental)}</strong><small>After lift calibration</small></div>
        <div className="summary-stat"><span>INCREMENTAL CAC</span><strong>{formatCurrency(blendedIncrementalCac)}</strong><small>Blended across 6 channels</small></div>
        <div className="summary-stat source-stat"><span>DATA SOURCE</span><strong>{hasCustomData ? "Custom CSV" : "Sample data"}</strong><small>{industry === "ecommerce" ? "E-Commerce" : "Fintech"} · Monthly view</small></div>
      </div>

      <div className="panel model-panel">
        <div className="section-heading panel-section-heading"><div><h2>Attribution model</h2><p>Reallocate conversion credit across multi-touch paths</p></div><span className="model-live"><span className="live-dot" /> LIVE CALIBRATION</span></div>
        <div className="model-calibration-grid">
          <div className="model-selector">
            <span className="control-label">CREDIT ASSIGNMENT</span>
            <div className="model-options">
              {ATTRIBUTION_MODELS.map((item) => (
                <button key={item.id} className={model === item.id ? "model-option selected" : "model-option"} type="button" onClick={() => setModel(item.id)} aria-pressed={model === item.id}>
                  <span className="model-radio" /> <span><strong>{item.label}</strong><small>{item.description}</small></span>
                </button>
              ))}
            </div>
          </div>
          <div className="calibration-controls">
            <div className="calibration-heading"><span className="control-label">INCREMENTALITY &amp; GEO-LIFT</span><span className="calibration-tag">Applied to actual CAC</span></div>
            <SliderControl label="Paid social incrementality" value={socialIncrementality} min={20} max={100} step={1} formatted={`${socialIncrementality}%`} onChange={setSocialIncrementality} />
            <SliderControl label="Branded search cannibalization" value={brandCannibalization} min={0} max={80} step={1} formatted={`${brandCannibalization}%`} onChange={setBrandCannibalization} />
            <div className="calibration-explainer"><Activity size={14} /><span>Platform-reported conversions are not assumed fully incremental. Calibrate with geo-lift or holdout tests.</span></div>
          </div>
        </div>
      </div>

      <div className="attribution-content-grid">
        <div className="panel channel-panel">
          <PanelHeading icon={Layers3} title="Channel credit & efficiency" subtitle={`${ATTRIBUTION_MODELS.find((item) => item.id === model)?.label ?? "Last-touch"} · ${rows.length} core channels`} info="Attribution shares are allocated across the deduplicated conversion pool; incrementality factors adjust credited conversions." />
          <div className="table-scroll">
            <table className="data-table attribution-table">
              <thead><tr><th>CHANNEL</th><th>SPEND</th><th>PLATFORM / ATTRIBUTED</th><th>ATTRIBUTED CAC</th><th>INCREMENTAL CAC</th><th>LAST-TOUCH DELTA</th></tr></thead>
              <tbody>{rows.map((row) => (
                <tr key={row.id}>
                  <td><span className="channel-name"><i className={`channel-mark channel-${row.id}`} />{row.name}</span></td>
                  <td>{formatCurrency(row.spend, true)}</td>
                  <td><strong>{formatNumber(row.platformReportedConversions)}</strong><span className="table-separator"> / </span><span className="attributed-count">{formatNumber(row.attributedConversions)}</span></td>
                  <td>{formatCurrency(row.attributedCac)}</td>
                  <td><strong>{formatCurrency(row.incrementalCac)}</strong></td>
                  <td><span className={row.lastTouchDelta > 0 ? "delta-pill delta-up" : row.lastTouchDelta < 0 ? "delta-pill delta-down" : "delta-pill delta-flat"}>{row.lastTouchDelta > 0 ? <ArrowUpRight size={12} /> : row.lastTouchDelta < 0 ? <ArrowDownRight size={12} /> : null}{row.lastTouchDelta > 0 ? "+" : ""}{row.lastTouchDelta.toFixed(0)}%</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="table-legend"><span><i className="legend-dot legend-platform" /> Platform reported</span><span><i className="legend-dot legend-attributed" /> Model attributed</span><span className="table-method-note">Delta compares selected model to last-touch credit</span></div>
        </div>

        <div className="panel channel-chart-panel">
          <PanelHeading icon={BarChart3} title="Conversion credit mix" subtitle="Incremental vs. attributed-only vs. platform-only" info="Bars separate modeled incremental conversions, attributed non-incremental conversions, and the platform reporting gap." />
          <div className="channel-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 6, right: 12, bottom: 2, left: 4 }} barSize={13}>
                <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} />
                <YAxis type="category" dataKey="name" width={93} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="incremental" name="Incremental" stackId="credit" fill="var(--chart-1)" radius={[3, 0, 0, 3]} />
                <Bar dataKey="attributedOnly" name="Attributed only" stackId="credit" fill="var(--chart-2)" />
                <Bar dataKey="platformOnly" name="Platform-only gap" stackId="credit" fill="var(--chart-5)" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footer-note"><span className="footer-check"><Check size={11} /></span><span>Brand search usually captures demand created earlier in the journey.</span></div>
        </div>
      </div>

      <div className="panel journey-panel">
        <PanelHeading icon={MousePointer2} title="Customer journey paths" subtitle="Top converting paths · illustrative sample journeys" info="Example multi-touch paths included to demonstrate how the model allocates credit across the funnel." />
        <div className="journey-list">
          {JOURNEYS.map((journey, index) => (
            <div className="journey-row" key={journey.path.join("-")}>
              <span className="journey-rank">0{index + 1}</span>
              <div className="journey-path">{journey.path.map((touch, touchIndex) => <span className="journey-touch-wrap" key={touch}><span className={`journey-touch touch-${touchIndex}`}>{touch}</span>{touchIndex < journey.path.length - 1 ? <ArrowRight size={12} className="journey-arrow" /> : null}</span>)}</div>
              <div className="journey-metrics"><span><Activity size={12} /> {journey.days}d avg.</span><span><MousePointer2 size={12} /> {journey.touches} touches</span></div>
              <div className="journey-share"><span>{journey.share}%</span><div><i style={{ width: `${journey.share * 3.2}px` }} /></div></div>
            </div>
          ))}
        </div>
        <div className="journey-footnote">Paths are representative sample sequences, not a live user-level export.</div>
      </div>
    </>
  );
}

function OptimizerView({
  budget,
  setBudget,
  objective,
  setObjective,
  contributionLtv,
  currentAllocation,
  recommendedAllocation,
  rows,
  curves,
  applied,
  applyAllocation,
  socialIncrementality,
  brandCannibalization,
}: {
  budget: number;
  setBudget: (value: number) => void;
  objective: BudgetObjective;
  setObjective: (value: BudgetObjective) => void;
  contributionLtv: number;
  currentAllocation: number[];
  recommendedAllocation: number[];
  rows: ReturnType<typeof getBudgetRows>;
  curves: ReturnType<typeof getBudgetCurve>;
  applied: boolean;
  applyAllocation: () => void;
  socialIncrementality: number;
  brandCannibalization: number;
}) {
  const incrementalLift = rows.reduce((total, row) => total + row.incrementalLift, 0);
  const profitGain = rows.reduce((total, row) => total + row.profitGain, 0);
  const currentProfit = rows.reduce((total, row) => total + row.currentContribution, 0) - budget;
  const projectedProfit = currentProfit + profitGain;
  const curveData = curves.map((point) => ({ ...point, spend: point["spend"] }));
  const barData = rows.map((row) => ({ name: row.shortName, current: row.currentSpend, recommended: row.recommendedSpend }));

  return (
    <>
      <div className="optimizer-controls panel">
        <div className="budget-control">
          <div className="budget-topline"><div><span className="control-label">TOTAL MONTHLY BUDGET</span><strong>{formatCurrency(budget)}</strong></div><span className="budget-range-label">$25K <span>—</span> $1M</span></div>
          <input aria-label="Total monthly budget" className="budget-range" type="range" min={25000} max={1000000} step={5000} value={budget} onChange={(event) => setBudget(Number(event.target.value))} />
          <div className="range-ends"><span>$25,000</span><span>$1,000,000</span></div>
        </div>
        <div className="objective-control"><span className="control-label">OPTIMIZATION OBJECTIVE</span><div className="objective-switcher">{OBJECTIVES.map((item) => <button key={item.id} type="button" className={objective === item.id ? "objective-option selected" : "objective-option"} onClick={() => setObjective(item.id)} aria-pressed={objective === item.id}>{item.label}</button>)}</div></div>
      </div>

      <div className="optimizer-kpis">
        <div className="optimizer-kpi"><span>PROJECTED INCREMENTAL LIFT</span><strong className={incrementalLift >= 0 ? "positive-number" : "negative-number"}>{incrementalLift >= 0 ? "+" : ""}{formatNumber(Math.round(incrementalLift))}</strong><small>vs. current allocation</small></div>
        <div className="optimizer-kpi"><span>PROJECTED NET PROFIT GAIN</span><strong className={profitGain >= 0 ? "positive-number" : "negative-number"}>{profitGain >= 0 ? "+" : "−"}{formatCurrency(Math.abs(profitGain), true)}</strong><small>{profitGain >= 0 ? "at the same total budget" : "revisit channel assumptions"}</small></div>
        <div className="optimizer-kpi"><span>RECOMMENDED NET CONTRIBUTION</span><strong>{formatCurrency(projectedProfit + budget, true)}</strong><small>{formatCurrency(budget)} monthly spend · after incrementality</small></div>
        <div className="optimizer-kpi objective-kpi"><span>OPTIMIZING FOR</span><strong>{OBJECTIVES.find((item) => item.id === objective)?.label ?? "Net contribution"}</strong><small>Curves account for channel saturation</small></div>
      </div>

      <div className="optimizer-chart-grid">
        <div className="panel curve-panel">
          <PanelHeading icon={TrendingUp} title="Marginal return curves" subtitle="Modeled net contribution per incremental dollar" info="Each channel curve decays as spend approaches its estimated monthly saturation capacity." />
          <div className="chart-legend wrap-legend">{CHANNELS.map((channel, index) => <span key={channel.id}><i className={`legend-line legend-channel-${index}`} />{channel.shortName}</span>)}</div>
          <div className="optimizer-line-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveData} margin={{ top: 12, right: 12, bottom: 2, left: 4 }}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="spend" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickFormatter={(value: number) => formatCurrency(value, true)} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} tickFormatter={(value: number) => `${value.toFixed(1)}x`} width={42} />
                <Tooltip content={<ChartTooltip suffix="x" />} />
                {CHANNELS.map((channel, index) => <Line key={channel.id} type="monotone" dataKey={channel.id} name={channel.name} stroke={`var(--chart-${index + 1})`} strokeWidth={2} dot={false} activeDot={{ r: 3 }} />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-source-note">Projected curves are scenario estimates derived from channel-specific efficiency and saturation profiles.</p>
        </div>
        <div className="panel allocation-chart-panel">
          <PanelHeading icon={BarChart3} title="Current vs. recommended" subtitle="Monthly channel spend" info="A fixed total budget is reallocated to higher modeled marginal returns." />
          <div className="chart-legend"><span><i className="legend-dot legend-current" /> Current</span><span><i className="legend-dot legend-violet" /> Recommended</span></div>
          <div className="allocation-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 8, left: -9, bottom: 0 }} barGap={5}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} tickFormatter={(value: number) => formatCurrency(value, true)} width={52} />
                <Tooltip content={<ChartTooltip currency />} />
                <Bar dataKey="current" name="Current spend" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recommended" name="Recommended spend" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <button type="button" className="button button-primary apply-allocation" onClick={applyAllocation}>{applied ? <Check size={15} /> : <Sparkles size={15} />}{applied ? "Optimal allocation applied" : "Apply Optimal Allocation"}</button>
          {applied ? <p className="applied-note">Scenario updated. Change a control to model another allocation.</p> : null}
        </div>
      </div>

      <div className="panel allocation-table-panel">
        <div className="section-heading panel-section-heading"><div><h2>Recommended budget allocation</h2><p>Same {formatCurrency(budget)} total · {OBJECTIVES.find((item) => item.id === objective)?.label.toLowerCase()}</p></div><span className="recommendation-tag"><Sparkles size={13} /> MODEL RECOMMENDATION</span></div>
        <div className="table-scroll">
          <table className="data-table allocation-table">
            <thead><tr><th>CHANNEL</th><th>CURRENT SPEND</th><th>RECOMMENDED</th><th>SPEND SHIFT</th><th>INCREMENTAL LIFT</th><th>NET PROFIT GAIN</th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id}>
                <td><span className="channel-name"><i className={`channel-mark channel-${row.id}`} />{row.name}</span></td>
                <td>{formatCurrency(row.currentSpend, true)}</td>
                <td><strong>{formatCurrency(row.recommendedSpend, true)}</strong></td>
                <td><span className={row.recommendedSpend > row.currentSpend ? "shift-positive" : row.recommendedSpend < row.currentSpend ? "shift-negative" : "shift-flat"}>{row.recommendedSpend > row.currentSpend ? "+" : row.recommendedSpend < row.currentSpend ? "−" : ""}{formatCurrency(Math.abs(row.recommendedSpend - row.currentSpend), true)}</span></td>
                <td><span className={row.incrementalLift >= 0 ? "positive-number" : "negative-number"}>{row.incrementalLift >= 0 ? "+" : ""}{formatNumber(Math.round(row.incrementalLift))}</span></td>
                <td><span className={row.profitGain >= 0 ? "positive-number" : "negative-number"}>{row.profitGain >= 0 ? "+" : "−"}{formatCurrency(Math.abs(row.profitGain), true)}</span></td>
              </tr>
            ))}</tbody>
            <tfoot><tr><th>Total</th><th>{formatCurrency(currentAllocation.reduce((total, value) => total + value, 0), true)}</th><th>{formatCurrency(recommendedAllocation.reduce((total, value) => total + value, 0), true)}</th><th>—</th><th>{incrementalLift >= 0 ? "+" : ""}{formatNumber(Math.round(incrementalLift))}</th><th>{profitGain >= 0 ? "+" : "−"}{formatCurrency(Math.abs(profitGain), true)}</th></tr></tfoot>
          </table>
        </div>
        <div className="optimizer-footnote"><CircleHelp size={13} /><span>Recommendations are deterministic scenario estimates, not autonomous spend changes. “Apply” only updates this browser session.</span><span className="projection-detail">Modeled contribution per customer: {formatCurrency(contributionLtv)} · social lift {socialIncrementality}% · brand cannibalization {brandCannibalization}%</span></div>
      </div>
    </>
  );
}

function KpiCard({
  icon: Icon,
  iconTone,
  label,
  value,
  helper,
  badge,
  badgeTone,
  miniValues,
}: {
  icon: LucideIcon;
  iconTone: string;
  label: string;
  value: string;
  helper: string;
  badge?: string;
  badgeTone?: string;
  miniValues?: { label: string; value: string }[];
}) {
  return (
    <div className="panel kpi-card">
      <div className="kpi-top"><span className="kpi-label">{label}</span><span className={`metric-icon ${iconTone}`}><Icon size={16} /></span></div>
      {miniValues ? <div className="dual-value"><strong>{miniValues[0]?.value ?? value}</strong><span className="dual-divider" /><span><b>{miniValues[1]?.value ?? "—"}</b><small>12-MO NET ROAS</small></span></div> : <strong className="kpi-value">{value}</strong>}
      <div className="kpi-bottom"><span className="kpi-helper">{helper}</span>{badge ? <span className={`health-badge ${badgeTone ?? "watch"}`}>{badge}</span> : null}</div>
    </div>
  );
}

function PanelHeading({ icon: Icon, title, subtitle, info }: { icon: LucideIcon; title: string; subtitle: string; info: string }) {
  return (
    <div className="panel-heading">
      <div className="panel-heading-title"><span className="panel-icon"><Icon size={14} /></span><div><h3>{title}</h3><p>{subtitle}</p></div></div>
      <span className="info-tip" title={info} aria-label={info}><CircleHelp size={14} /></span>
    </div>
  );
}

function ChartTooltip({ active, payload, label, currency = false, suffix = "" }: { active?: boolean; payload?: { name?: string; value?: number; color?: string }[]; label?: string | number; currency?: boolean; suffix?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip"><span className="tooltip-label">{label}</span>{payload.map((item) => <div key={item.name} className="tooltip-row"><i style={{ background: item.color }} />{item.name}<strong>{currency ? formatCurrency(item.value ?? 0) : `${(item.value ?? 0).toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`}</strong></div>)}</div>
  );
}

function getHeatLevel(value: number) {
  if (value >= 90) return 5;
  if (value >= 75) return 4;
  if (value >= 60) return 3;
  if (value >= 45) return 2;
  return 1;
}

function Modal({ title, eyebrow, onClose, children, className }: { title: string; eyebrow: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className={`modal-card ${className ?? ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header"><div><div className="eyebrow">{eyebrow}</div><h2 id="modal-title">{title}</h2></div><button className="icon-button" aria-label="Close dialog" type="button" onClick={onClose}><X size={18} /></button></div>
        {children}
      </section>
    </div>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return <div className="summary-metric"><span>{label}</span><strong>{value}</strong></div>;
}

function ReactCsvPreviewRow({ row }: { row: CsvChannelRow }) {
  return <><strong>{CHANNELS.find((channel) => channel.id === row.id)?.name ?? row.id}</strong><span>{formatCurrency(row.spend)}</span><span>{formatNumber(row.conversions)}</span></>;
}

function highlightCode(code: string) {
  const tokens = /(\b(?:SELECT|FROM|WHERE|WITH|AS|JOIN|ON|GROUP BY|PARTITION BY|ORDER BY|OVER|AND|OR|MIN|COUNT|DISTINCT|SUM|DATE_TRUNC|FIRST_VALUE|RETURN|DEF|FOR|IN|IF|MAX|IMPORT|FROM|CLASS|TRUE|FALSE|NONE|NOT|LAMBDA)\b|\b(?:SELECT|DATE_TRUNC|FIRST_VALUE|COUNT|SUM|MIN|MAX|DISTINCT)\b|"[^"\n]*"|'[^'\n]*'|#[^\n]*|--[^\n]*|\b\d+(?:\.\d+)?\b)/gi;
  return code.split(tokens).map((part, index) => {
    if (!part) return null;
    const className = /^['"]/.test(part)
      ? "code-string"
      : /^(#|--)/.test(part)
        ? "code-comment"
        : /^\d/.test(part)
          ? "code-number"
          : /^(SELECT|FROM|WHERE|WITH|AS|JOIN|ON|GROUP BY|PARTITION BY|ORDER BY|OVER|AND|OR|RETURN|DEF|FOR|IN|IF|IMPORT|CLASS|TRUE|FALSE|NONE|NOT|LAMBDA)$/i.test(part)
            ? "code-keyword"
            : /^(MIN|COUNT|DISTINCT|SUM|DATE_TRUNC|FIRST_VALUE|MAX)$/i.test(part)
              ? "code-function"
              : undefined;
    return <span key={index} className={className}>{part}</span>;
  });
}
