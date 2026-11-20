"use strict";
// Pure read-only calculations; the caller supplies complete validated datasets.
(function (root) {
  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function calculate(history, receipts, reference) {
    const today = reference.toISOString().slice(0, 10);
    const shift = days => new Date(Date.parse(today + "T00:00:00Z") + days * 86400000).toISOString().slice(0, 10);
    const start = shift(-29), horizon = shift(7);
    let waste = null, reasons = [], ingredients = [];
    if (history !== null) {
      const seen = new Set(), counted = [];
      for (const item of history) {
        if (!item.ledger_sequence || seen.has(item.ledger_sequence)) throw new Error("Duplicate ledger record.");
        seen.add(item.ledger_sequence);
        if (item.transaction_type !== "WASTE") continue;
        if (typeof item.created_at !== "string" || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(item.created_at) ||
            !validDate(item.created_at.slice(0,10)) || !Number.isFinite(Date.parse(item.created_at))) throw new Error("Waste timestamp unavailable.");
        const day = new Date(item.created_at).toISOString().slice(0,10);
        if (day >= start && day <= today) counted.push(item);
      }
      waste = counted.length;
      const group = key => {
        const groups = new Map();
        for (const item of counted) { const label = key(item); groups.set(label, (groups.get(label) || 0) + 1); }
        return [...groups].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
      };
      reasons = group(item => {
        const labels = {spoiled:"Spoiled", damaged:"Damaged", other:"Other"};
        if (item.waste_reason == null || item.waste_reason === "") return "Unspecified";
        if (!Object.hasOwn(labels,item.waste_reason)) throw new Error("Waste reason unavailable.");
        return labels[item.waste_reason];
      });
      ingredients = group(item => {
        if (typeof item.ingredient_name !== "string" || !item.ingredient_name || !["lb","pt","fl oz","each"].includes(item.unit_code)) throw new Error("Waste ingredient unavailable.");
        return item.ingredient_name + " (" + item.unit_code + ")";
      });
    }
    let expiration = null;
    if (receipts !== null) {
      expiration = {"Expired":0,"Expiring Soon":0,"Later":0,"Unknown Date":0};
      const seen = new Set();
      for (const item of receipts) {
        if (!item.receipt_id || seen.has(item.receipt_id)) throw new Error("Duplicate receipt.");
        seen.add(item.receipt_id);
        const date = item.expires_on;
        expiration[!validDate(date) ? "Unknown Date" : date < today ? "Expired" : date <= horizon ? "Expiring Soon" : "Later"]++;
      }
    }
    return {today,start,horizon,waste,reasons,ingredients,expiration};
  }
  const api = Object.freeze({calculate,validDate});
  if (typeof module !== "undefined") module.exports = api;
  else root.restaurantAnalytics = api;
})(globalThis);
