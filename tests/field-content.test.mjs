import assert from "node:assert/strict";
import test from "node:test";

import {
  RECORD_LINK_TYPES,
  collectFieldReferences,
  collectRecordLinks,
  getFieldContentValue,
  getFieldTextValue,
  isRecordLink,
  recordField,
  recordFieldInput,
  recordLink,
  recordLinkTarget,
  selectLocalizedText,
} from "../dist/index.js";
import * as utils from "../dist/utils.js";

const PLAN_ID = "3c9e1a57-6b20-4d84-9f35-8a0c2e7b4d61";
const PRODUCT_ID = "7f2b5d90-1c4e-4a68-b3d7-5e9a0c6f8b24";
const MEDIA_ID = "0d8a3c6e-9f15-4b72-8e40-2c7b1d5f9a36";
const FIELD_ID = "b4e60f29-7a3d-4c18-95b2-6f1d8a0e3c57";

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

test("a record links to any of the twenty-seven kinds, and the link names its target by that kind's own id", () => {
  assert.equal(RECORD_LINK_TYPES.length, 27);
  assert.equal(new Set(RECORD_LINK_TYPES).size, 27);
  for (const type of RECORD_LINK_TYPES) {
    const link = recordLink(type, PLAN_ID);
    assert.equal(link.type, type);
    assert.equal(Object.keys(link).length, 2, type);
    assert.equal(recordLinkTarget(link), PLAN_ID, type);
    assert.equal(isRecordLink(link), true, type);
    assert.deepEqual(utils.recordLink(type, PLAN_ID), link, type);
  }
  assert.deepEqual(recordLink("access_plan", PLAN_ID), { type: "access_plan", access_plan_id: PLAN_ID });
  assert.deepEqual(recordLink("product_variant", PLAN_ID), { type: "product_variant", variant_id: PLAN_ID });
  assert.deepEqual(recordLink("inbox_conversation", PLAN_ID), { type: "inbox_conversation", conversation_id: PLAN_ID });
  assert.deepEqual(recordLink("sales_channel", PLAN_ID), { type: "sales_channel", sales_channel_id: PLAN_ID });
  for (const type of ["text", "localized_text", "select_one", "array", "object"]) assert.equal(isRecordLink({ type }), false, type);
  for (const target of ["", " ", undefined, null]) assert.throws(() => recordLink("product", target), /A product link needs the id of its target/);
});

test("a field is written under an app-picked id, or a fresh one when none is named", () => {
  const link = recordLink("access_plan", PLAN_ID);
  assert.deepEqual(recordField("plan", link, FIELD_ID), { id: FIELD_ID, key: "plan", type: link });
  const first = recordField("plan", link);
  const second = recordField("plan", link);
  assert.match(first.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(first.id, second.id);
});

test("a field that was read goes back as a field to write, also inside lists and objects", () => {
  const answered = (key, type) => ({ id: `${key}-id`, schema_field_id: `${key}-schema`, key, type, unique_reference: false });
  const input = (key, type) => ({ id: `${key}-id`, key, type });
  const title = { type: "localized_text", value: { en: "Whitening" } };
  const photo = recordLink("media", MEDIA_ID);
  assert.deepEqual(recordFieldInput(answered("title", title)), input("title", title));
  assert.deepEqual(
    recordFieldInput(answered("gallery", { type: "array", items: [answered("item", { type: "object", fields: [answered("photo", photo), answered("title", title)] })] })),
    input("gallery", { type: "array", items: [input("item", { type: "object", fields: [input("photo", photo), input("title", title)] })] }),
  );
});

test("the links of a record are collected once each, also from its lists and objects", () => {
  const field = (key, type) => ({ id: key, key, type });
  const fields = [
    field("product", recordLink("product", PRODUCT_ID)),
    field("name", { type: "text", value: PRODUCT_ID }),
    field("more", { type: "array", items: [field("one", recordLink("product", PRODUCT_ID)), field("two", recordLink("product", PLAN_ID))] }),
    field("info", { type: "object", fields: [field("photo", recordLink("media", MEDIA_ID)), field("space", recordLink("space", PRODUCT_ID))] }),
  ];
  assert.deepEqual(collectRecordLinks(fields), [
    { type: "product", product_id: PRODUCT_ID },
    { type: "product", product_id: PLAN_ID },
    { type: "media", media_id: MEDIA_ID },
    { type: "space", space_id: PRODUCT_ID },
  ]);
  assert.deepEqual(collectRecordLinks([]), []);
});
