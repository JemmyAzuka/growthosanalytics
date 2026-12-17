# GrowthOS Analytics

GrowthOS Analytics is a browser-based growth engineering and marketing analytics workspace for founders, CMOs, and growth teams. It brings unit economics, multi-touch attribution, incrementality calibration, and budget planning into one interactive dashboard.

**Live app:** [growthosanalytics.lovable.app](https://growthosanalytics.lovable.app/)

> The app opens with illustrative sample data. Treat its outputs as planning estimates and validate them against your own source of truth before making material decisions.

## Workspaces

### Unit Economics & Cohort LTV

Explore customer contribution and acquisition efficiency in E-Commerce or Fintech mode. Adjust the scenario inputs and see the modeled results update in the dashboard.

- **E-Commerce:** monthly paid spend, blended CAC, average order value, contribution margin after COGS and shipping, 12-month repeat purchase rate, and orders per repeat customer.
- **Fintech:** monthly paid spend, cost per funded user, monthly TPV or AUM, net take rate, monthly active retention, and cross-sell lift.
- Review 12- and 24-month LTV:CAC, CAC payback, blended MER or net ROAS, an 18-month contribution-to-CAC curve, and a 12-month NRR cohort heatmap.

### Multi-Touch Attribution & Incrementality

Compare six ways to assign conversion credit across a customer journey:

- Last-touch
- First-touch
- Linear
- Time-decay with a 7-day half-life
- Position-based with a 40/20/40 U-shaped split
- Data-driven / Shapley removal-effect credit

Adjust paid social incrementality and branded search cannibalization to see their effect on modeled incremental conversions and incremental CAC. The channel view includes Meta Paid Social, Google Non-Brand Search, Google Branded Search, TikTok / Short-Form Video, Affiliate / Creator Partnerships, and Lifecycle Email / Push. Example journey paths show representative touch sequences, time-to-convert, and touchpoint counts.

### Budget Optimizer & Diminishing Returns

Set a monthly budget and choose an objective: maximize net contribution, maximize new customers, or hit a target blended CAC. Review modeled marginal-return curves and a current-versus-recommended channel allocation. **Apply Optimal Allocation** updates the scenario in the current browser session; it does not change live ad-platform budgets.

## Using the app

1. Open the [live GrowthOS Analytics app](https://growthosanalytics.lovable.app/).
2. Choose **E-Commerce** or **Fintech**.
3. Select a workspace from the top navigation.
4. Adjust the scenario sliders, attribution model, or budget objective.
5. Use **Export Executive Summary** to open a printable summary of the current view. Use the print dialog to save a PDF.
6. Open **SQL & Python Logic** for example cohort SQL, predictive CLV, and Markov / Shapley attribution logic.

The dashboard includes **Add Channel Data** and **Data Connectors** entry points. Available import and connector behavior depends on the deployed app configuration.

## Modeling notes

- The default channel, journey, and cohort examples are illustrative sample data, not a live customer-level export.
- Attribution shares are assigned across a deduplicated conversion pool. Incrementality factors then adjust the credited conversions.
- The 12-month cohort heatmap is illustrative and recalculated from the active industry assumptions.
- The 24-month E-Commerce view extends year-one repeat volume using a 45% continuation factor. Repeat contribution is distributed evenly through month 12.
- Budget recommendations use modeled channel efficiency and saturation profiles. They are deterministic scenario estimates, not autonomous spend changes.
- Incrementality is best calibrated with geo-lift or holdout experiments. Platform-reported conversions should not be assumed fully incremental.

## Privacy

The dashboard indicates that estimates update in the browser and that scenario data does not leave the browser. Review the app's own data handling and connector configuration before adding custom data or connecting external services.

## Built with

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS 4
- Recharts
- Lucide React

## Local development

You will need Node.js and npm.

```sh
git clone https://github.com/JemmyAzuka/growthosanalytics.git
cd growthosanalytics
npm install
npm run dev
```

The development server prints a local URL when it is ready. To create and preview a production build:

```sh
npm run build
npm run preview
```

Other available scripts include `npm run lint`, `npm run test`, and `npm run test:watch`.

## Lovable workflow

This project was built with [Lovable](https://lovable.dev). Changes made in Lovable can sync to this GitHub repository, and changes pushed to the repository can sync back to Lovable. You can continue editing the app in the [Lovable editor](https://lovable.dev/).

## Audience

GrowthOS Analytics is designed for growth planning and decision support at Series A–C companies, particularly in E-Commerce and Fintech. It helps teams compare assumptions and scenarios; it is not a substitute for validated financial reporting or controlled incrementality experiments.

