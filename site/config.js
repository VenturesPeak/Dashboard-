// Site configuration for the Peak Ventures KPI dashboard. index.html loads this file before the app script.
// It is the only file that changes per deployment.
//
// The committed copy holds <PLACEHOLDERS>. With placeholders (or empty values) the page still works: it shows
// the fictional seed.json and anything saved in this browser, and the live tiles stay labelled placeholders.
// Put real endpoints only in the copy you deploy (scripts/deploy.mjs can inject them from env vars, see README);
// never commit live endpoint URLs.
//
// Endpoint contracts (method, parameters, JSON response with fictional examples): README, section
// "Backend endpoint contracts", and docs/examples/*.json.
window.KPI_CONFIG = {
  // GET. Practice-management KPIs (the Canopy side). The page appends t=<timestamp>, plus fresh=1 when
  // someone presses "Sync Canopy Live".
  dataUrl: "<KPI_DATA_URL>",

  // GET. Shared settings (budget, goals, monthly counts) and the shared QuickBooks P&L. The page appends t=<timestamp>.
  settingsUrl: "<KPI_SETTINGS_URL>",

  // POST, multipart/form-data with the fields edit_code and settings (a JSON string).
  settingsSaveUrl: "<KPI_SETTINGS_SAVE_URL>",

  // The "EBH billed hours" tile: a case-insensitive pattern matched against the person names in
  // billed_time.by_month[].by_person[].name (for example the partner's surname). Empty = the tile shows
  // 0 h and a hint to set this value.
  partnerHoursMatch: "",
};
