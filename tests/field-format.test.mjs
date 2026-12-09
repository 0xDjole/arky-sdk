import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import * as storefront from "../dist/client.js";
import * as utils from "../dist/utils.js";
import { formatFieldValue, getFieldLabel } from "../dist/utils.js";

test("formats a calendar date field as that day in the explicit locale, independent of the time zone", () => {
  const field = { id: "date", key: "published_at", type: { type: "date", value: "2024-01-02" } };
  assert.equal(
    formatFieldValue(field, "en-US"),
    new Date(Date.UTC(2024, 0, 2)).toLocaleDateString("en-US", { timeZone: "UTC" }),
  );
  assert.equal(formatFieldValue(field, "en-US"), "1/2/2024");
  assert.equal(formatFieldValue(null, "en-US"), "");
});

test("formats a date-time field from epoch milliseconds in the explicit locale", () => {
  const timestamp = Date.UTC(2024, 0, 2, 12, 30);
  const field = { id: "moment", key: "starts_at", type: { type: "date_time", value: timestamp } };
  assert.equal(formatFieldValue(field, "en-US"), new Date(timestamp).toLocaleString("en-US"));
});

test("formats a propertyless number field as its numeric value", () => {
  const timestamp = Date.UTC(2024, 0, 2);
  const field = {
    id: "number",
    key: "quantity",
    type: { type: "number", value: timestamp },
  };

  assert.equal(formatFieldValue(field, "en"), String(timestamp));
});

test("the helpers are module exports, with no utils object on a client and no English-only date, text, phone or SVG helpers", () => {
  const admin = createAdmin({ apiUrl: "https://api.example.com", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  assert.equal("utils" in admin, false);
  assert.equal(typeof storefront.formatFieldValue, "function");
  assert.equal(getFieldLabel({ key: "first_name" }), "First Name");
  for (const removed of ["formatDate", "slugify", "humanize", "categorify", "validatePhoneNumber", "fetchSvgContent", "getSvgContentForAstro", "injectSvgIntoElement", "nameToKey", "tzGroups", "findTimeZone", "getBlockObjectValues", "getBlockFromArray", "extractBlockValues", "findBlock", "buildFormAnswers"]) {
    assert.equal(removed in utils, false, removed);
    assert.equal(removed in storefront, false, removed);
  }
});

test("localized and structured fields format through the explicit language without inventing one", () => {
  const localized = { id: "title", key: "title", type: { type: "localized_text", value: { bs: "Naslov", en: "Title" } } };
  assert.equal(formatFieldValue(localized, "bs"), "Naslov");
  assert.equal(formatFieldValue(localized, "de"), "");
  assert.equal(formatFieldValue({ id: "geo", key: "geo", type: { type: "geo_location", value: { lat: 43.85, lon: 18.41 } } }, "en"), "43.85, 18.41");
  assert.equal(formatFieldValue({ id: "email", key: "email", type: { type: "email", value: "ana@example.com" } }, "en"), "ana@example.com");
  assert.equal(formatFieldValue({ id: "phone", key: "phone", type: { type: "phone", value: "+38761123456" } }, "en"), "+38761123456");
  assert.equal(formatFieldValue({ id: "list", key: "list", type: { type: "array", items: [] } }, "en"), "");
  assert.equal(formatFieldValue({ id: "group", key: "group", type: { type: "object", fields: [] } }, "en"), "");
});
