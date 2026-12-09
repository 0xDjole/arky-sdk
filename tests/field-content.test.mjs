import assert from "node:assert/strict";
import test from "node:test";

import {
  collectFieldReferences,
  getFieldContentValue,
  getFieldTextValue,
  selectLocalizedText,
} from "../dist/client.js";

test("LocalizedText selects only the requested language", () => {
  const translations = { en: "Shirt", "sr-Latn-BA": "Košulja", ja: "シャツ" };
  const field = { id: "name", key: "name", type: { type: "localized_text", value: translations } };
  assert.equal(selectLocalizedText(translations, "sr-Latn-BA"), "Košulja");
  assert.equal(selectLocalizedText(translations, "ja"), "シャツ");
  assert.equal(selectLocalizedText(translations, "de"), null);
  assert.equal(selectLocalizedText(translations, "sr-latn-ba"), null);
  assert.equal(selectLocalizedText(translations, "toString"), null);
  assert.equal(selectLocalizedText(null, "en"), null);
  assert.equal(getFieldTextValue(field, "sr-Latn-BA"), "Košulja");
  assert.equal(getFieldTextValue(field, "de"), "");
  assert.equal(getFieldTextValue(null, "en"), "");
  assert.deepEqual(field.type.value, translations);
});

test("LocalizedText is decoded recursively without treating translation keys as Field references", () => {
  const localized = { id: "name", key: "name", type: { type: "localized_text", value: { en: "Shirt", de: "Hemd" } } };
  const record = {
    fields: [
      {
        id: "items",
        key: "items",
        type: {
          type: "array",
          items: [{ id: "item", key: "item", type: { type: "object", fields: [localized] } }],
        },
      },
    ],
  };
  assert.deepEqual(getFieldContentValue(record, "items", "de"), [{ name: "Hemd" }]);
  assert.deepEqual(getFieldContentValue(record, "items", "fr"), [{ name: null }]);
  assert.deepEqual(collectFieldReferences(record.fields), { media_ids: [], record_ids: [], product_ids: [] });
});

test("LocalizedMarkdown fields and plain Markdown use the same explicit language rule", () => {
  const body = { id: "body", key: "body", type: { type: "localized_markdown", value: { en: "# Welcome", it: "# Benvenuto" } } };
  assert.equal(getFieldTextValue(body, "it"), "# Benvenuto");
  assert.equal(getFieldTextValue(body, "de"), "");
  assert.equal(getFieldContentValue({ fields: [body] }, "body", "it"), "# Benvenuto");
  assert.equal(
    getFieldContentValue({ fields: [{ id: "scalar", key: "scalar", type: { type: "markdown", value: "# Scalar" } }] }, "scalar", "it"),
    "# Scalar",
  );
});

test("field content decodes localized nested objects and repeated values", () => {
  const record = {
    fields: [
      {
        id: "info",
        key: "info",
        type: {
          type: "object",
          fields: [
            { id: "title", key: "title", type: { type: "localized_text", value: { en: "English", "sr-latn": "Srpski" } } },
            {
              id: "author",
              key: "author",
              type: {
                type: "object",
                fields: [{ id: "role", key: "role", type: { type: "text", value: "Developer" } }],
              },
            },
            {
              id: "features",
              key: "features",
              type: {
                type: "array",
                items: [
                  { id: "one", key: "feature", type: { type: "text", value: "CMS" } },
                  { id: "two", key: "feature", type: { type: "text", value: "Commerce" } },
                ],
              },
            },
          ],
        },
      },
    ],
  };

  assert.deepEqual(getFieldContentValue(record, "info", "sr-latn"), {
    title: "Srpski",
    author: { role: "Developer" },
    features: ["CMS", "Commerce"],
  });
});

test("field content decodes repeated structured array items as objects", () => {
  const record = {
    fields: [
      {
        id: "faq",
        key: "faq",
        type: {
          type: "array",
          items: [
            {
              id: "faq-one",
              key: "item",
              type: {
                type: "object",
                fields: [
                  { id: "question", key: "question", type: { type: "text", value: "Why?" } },
                  { id: "answer", key: "answer", type: { type: "localized_text", value: { en: "Because." } } },
                ],
              },
            },
          ],
        },
      },
    ],
  };

  assert.deepEqual(getFieldContentValue(record, "faq", "en"), [
    { question: "Why?", answer: "Because." },
  ]);
});
