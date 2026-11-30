"use strict";
// Pure calculations over complete, losslessly decoded history supplied by the caller.
(function (root) {
  const units = Object.freeze(["lb", "pt", "fl oz", "each"]);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function validDate(day) {
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day < "0001-01-01") return false;
    const date = new Date(day + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
  }
  function shift(day, offset) {
    const date = new Date(day + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + offset);
    const result = date.toISOString().slice(0, 10);
    if (!validDate(result)) throw Error("Reporting date is outside the supported calendar.");
    return result;
  }
  function quantity(value, unit) {
    if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value) || value.length > 32) throw Error("Invalid movement quantity.");
    const [whole, fraction = ""] = value.split(".");
    const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
    if (amount <= 0n || amount > 999999999999n || unit === "each" && amount % 100n !== 0n) throw Error("Invalid movement quantity.");
    return amount;
  }
  function format(amount) {
    return (amount / 100n).toString() + "." + (amount % 100n).toString().padStart(2, "0");
  }
  function validate(history) {
    if (!Array.isArray(history)) throw Error("Complete movement history is required.");
    const seen = new Set(), ingredients = new Map(), rows = [];
    let missing = false;
    for (const item of history) {
      if (!item || typeof item.ledger_sequence !== "string" || !/^[1-9]\d*$/.test(item.ledger_sequence) ||
          BigInt(item.ledger_sequence) > 9223372036854775807n || seen.has(item.ledger_sequence) ||
          typeof item.ingredient_name !== "string" || !item.ingredient_name.trim() ||
          !units.includes(item.unit_code) || !validDate(item.transaction_date) ||
          !["INCOMING", "CONSUMPTION", "WASTE"].includes(item.transaction_type)) throw Error("Invalid movement record.");
      seen.add(item.ledger_sequence);
      const amount = quantity(item.quantity, item.unit_code);
      if (item.transaction_type === "WASTE" ? !["spoiled", "damaged", "other"].includes(item.waste_reason)
          : item.waste_reason !== null && item.waste_reason !== undefined) throw Error("Invalid waste metadata.");
      if (item.ingredient_id === undefined || item.ingredient_id === null) { missing = true; continue; }
      if (typeof item.ingredient_id !== "string" || !uuid.test(item.ingredient_id)) throw Error("Invalid ingredient UUID.");
      const id = item.ingredient_id.toLowerCase(), sequence = BigInt(item.ledger_sequence);
      const previous = ingredients.get(id);
      if (previous && previous.unit !== item.unit_code) throw Error("Conflicting ingredient units.");
      // Highest ledger sequence supplies a deterministic current display label.
      if (!previous || sequence > previous.sequence) ingredients.set(id, { id, name: item.ingredient_name, unit: item.unit_code, sequence });
      rows.push({ id, amount, type: item.transaction_type, day: item.transaction_date });
    }
    if (missing) return { state: "unavailable", message: "Unavailable — stable ingredient UUIDs are missing from history.", ingredients: [], rows: [] };
    return { state: history.length ? "ready" : "empty", contractVerified: history.length > 0,
      ingredients: [...ingredients.values()].sort((a, b) => a.id.localeCompare(b.id)), rows };
  }
  function calculate(dataset, selected, unit, days, mode, referenceDay) {
    if (![7, 30, 90].includes(days) || !["received", "consumed", "both"].includes(mode) || !validDate(referenceDay)) throw Error("Invalid movement reporting options.");
    if (dataset.state !== "ready") return { state: dataset.state, series: [] };
    const ids = new Set(selected);
    if (ids.size !== selected.length) throw Error("Duplicate ingredient selection.");
    const chosen = selected.map(id => dataset.ingredients.find(item => item.id === id));
    if (!units.includes(unit) || chosen.some(item => !item || item.unit !== unit)) throw Error("Select ingredients in one matching unit.");
    if (!chosen.length) return { state: "selection", series: [] };
    const start = shift(referenceDay, 1 - days), end = shift(referenceDay, 1);
    const dates = Array.from({ length: days }, (_, index) => shift(start, index));
    const measures = mode === "both" ? ["received", "consumed"] : [mode];
    const series = chosen.flatMap(item => measures.map(measure => ({ id: item.id, name: item.name, measure, unit,
      values: dates.map(() => 0n), total: 0n })));
    const lookup = new Map(series.map(item => [item.id + ":" + item.measure, item]));
    for (const row of dataset.rows) {
      if (!ids.has(row.id) || row.day < start || row.day >= end || row.type === "WASTE") continue;
      const measure = row.type === "INCOMING" ? "received" : "consumed";
      const target = lookup.get(row.id + ":" + measure);
      if (!target) continue;
      target.values[dates.indexOf(row.day)] += row.amount;
      target.total += row.amount;
    }
    return { state: series.some(item => item.total > 0n) ? "ready" : "empty", start, end, dates, series, unit };
  }
  const api = Object.freeze({ units, validDate, validate, calculate, format });
  if (typeof module !== "undefined") module.exports = api;
  else root.restaurantMovement = api;
})(globalThis);
