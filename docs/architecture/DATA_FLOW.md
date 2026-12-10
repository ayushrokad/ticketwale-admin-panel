# Data Flow

```text
Backend API (or localPreviewDataset in DEV)
   │
   ▼
src/services/apiClient.ts (fetchApiResource / mutateApiResource)
   │
   ▼
src/hooks/useAsyncResource.ts (loading / ready / unavailable / error state)
   │
   ▼
src/data/dataDerivation.ts & src/data/dashboardAdapter.ts
   │  (deduplication, IST calendar windows, mutually exclusive KPIs, Model A/B separation)
   ▼
Feature Pages & Shared UI (KpiCard, DataTable, RecordCard, Charts)
```

## Live API vs Sample Data
- `fetchApiResource` checks `resolveBaseUrl()`. When `VITE_API_BASE_URL` is empty in `import.meta.env.DEV && !import.meta.env.VITEST`, it returns `getLocalPreviewResource(path, params)` from `src/data/localPreviewDataset.ts` and the Topbar displays the **Sample Data** badge.
- In production builds or when `VITE_API_BASE_URL` is set, only real HTTP responses are used; unconfigured endpoints render explicit `UnavailableState` notices rather than fabricated data.
