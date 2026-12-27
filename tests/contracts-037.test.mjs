import assert from "node:assert/strict";
import test from "node:test";
import {
  collectionFieldInput,
  createArky,
  fromOptionalEmail,
  fromOptionalPhone,
  fromOptionalText,
  isPostalAddress,
  optionalEmail,
  optionalPhone,
  optionalText,
  recordField,
  recordLink,
  recordLinkTarget,
  toPostalAddressInput,
} from "../dist/index.js";
import { missingShippingFields } from "../dist/utils.js";
import { apiUrl, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const adminToken = "arky_api_ttttttttttttttttttttttttttttttttttttttttttA";

test("OptionalText, OptionalPhone, OptionalEmail, and PostalAddress helpers convert cleanly", () => {
  assert.deepEqual(optionalText("Sarajevo"), { type: "text", text: "Sarajevo" });
  assert.deepEqual(optionalText(null), { type: "none" });
  assert.equal(fromOptionalText({ type: "text", text: "Sarajevo" }), "Sarajevo");
  assert.equal(fromOptionalText({ type: "none" }), null);

  assert.deepEqual(optionalPhone("+38761111222"), { type: "phone", number: "+38761111222" });
  assert.equal(fromOptionalPhone({ type: "phone", number: "+38761111222" }), "+38761111222");
  assert.equal(fromOptionalPhone({ type: "none" }), null);

  assert.deepEqual(optionalEmail("a@example.test"), { type: "email", email: "a@example.test" });
  assert.equal(fromOptionalEmail({ type: "email", email: "a@example.test" }), "a@example.test");
  assert.equal(fromOptionalEmail({ type: "none" }), null);

  const wire = {
    name: optionalText("Ana"),
    company: optionalText(null),
    street1: optionalText("Titova 1"),
    street2: optionalText(null),
    city: optionalText("Sarajevo"),
    state: optionalText(null),
    postal_code: optionalText("71000"),
    country: "BA",
    phone: optionalPhone("+38761111222"),
    email: optionalEmail("ana@example.test"),
  };
  assert.equal(isPostalAddress(wire), true);
  assert.deepEqual(missingShippingFields(wire), []);
  const dto = toPostalAddressInput(wire);
  assert.equal(isPostalAddress(dto), false);
  assert.deepEqual(dto, {
    name: "Ana",
    company: null,
    street1: "Titova 1",
    street2: null,
    city: "Sarajevo",
    state: null,
    postal_code: "71000",
    country: "BA",
    phone: "+38761111222",
    email: "ana@example.test",
  });
  assert.deepEqual(missingShippingFields({ ...wire, postal_code: optionalText(null) }), ["postal_code"]);
});

test("commerce.priceList CRUD and price_list record link hit exact routes", async (context) => {
  const row = {
    id: ids.priceList,
    space_id: ids.space,
    key: "retail",
    status: { type: "active" },
    created_at: 1,
    updated_at: 2,
  };
  const calls = recordFetch(context, (call) => {
    if (call.method === "DELETE") return { deleted: true, id: ids.priceList };
    if (call.path.endsWith("/price-lists/query")) return { items: [row], cursor: null };
    return row;
  });
  const admin = createArky({ apiUrl, apiToken: adminToken });

  assert.deepEqual(await admin.commerce.priceList.create({ space_id: ids.space, id: ids.priceList, key: "retail", status: { type: "active" } }), row);
  assert.deepEqual(await admin.commerce.priceList.find({ space_id: ids.space, index: "price_lists", key: "retail", status: "active" }), { items: [row], cursor: null });
  assert.deepEqual(await admin.commerce.priceList.get({ space_id: ids.space, id: ids.priceList }), row);
  assert.deepEqual(await admin.commerce.priceList.getByKey({ space_id: ids.space, key: "retail" }), row);
  assert.deepEqual(await admin.commerce.priceList.update({ space_id: ids.space, id: ids.priceList, expected_updated_at: 2, key: "b2b", status: { type: "archived" } }), row);
  assert.deepEqual(await admin.commerce.priceList.delete({ space_id: ids.space, id: ids.priceList, expected_updated_at: 3 }), { deleted: true, id: ids.priceList });

  assert.deepEqual(
    calls.map((c) => [c.method, c.path, c.query, c.body]),
    [
      ["POST", `/v1/spaces/${ids.space}/price-lists`, {}, { id: ids.priceList, key: "retail", status: { type: "active" } }],
      ["POST", `/v1/spaces/${ids.space}/price-lists/query`, {}, { index: "price_lists", key: "retail", status: "active" }],
      ["GET", `/v1/spaces/${ids.space}/price-lists/${ids.priceList}`, {}, null],
      ["GET", `/v1/spaces/${ids.space}/price-lists/by-key/retail`, {}, null],
      ["PUT", `/v1/spaces/${ids.space}/price-lists/${ids.priceList}`, {}, { expected_updated_at: 2, key: "b2b", status: { type: "archived" } }],
      ["DELETE", `/v1/spaces/${ids.space}/price-lists/${ids.priceList}`, { expected_updated_at: "3" }, null],
    ],
  );

  const link = recordLink("price_list", ids.priceList);
  assert.deepEqual(link, { type: "price_list", price_list_id: ids.priceList });
  assert.equal(recordLinkTarget(link), ids.priceList);
  assert.deepEqual(recordField("tier", link, ids.price), { id: ids.price, key: "tier", type: link });
});

test("0.37.1 collectionFieldInput converts read CollectionField bounds and OptionalText to CollectionFieldTypeInput", () => {
  const mk = (id, parent, key, type) => ({
    id,
    space_id: ids.space,
    collection_id: ids.form,
    parent,
    position: 0,
    key,
    label: { en: key },
    type,
    created_at: 1,
    updated_at: 1,
  });
  const top = { type: "top_level" };
  const nested = { type: "field", parent_field_id: ids.line };
  const opts = [{ key: "a", label: { en: "A" } }];

  const converted = [
    mk(ids.price, top, "code", { type: "text", required: true, length: { type: "between", min: 2, max: 10 }, pattern: { type: "text", text: "^[A-Z]+$" } }),
    mk(ids.otherPrice, top, "bio", { type: "markdown", required: false, length: { type: "max", max: 500 }, pattern: { type: "none" } }),
    mk(ids.priceList, top, "age", { type: "number", required: true, bounds: { type: "min", min: 18 } }),
    mk(ids.otherPriceList, top, "tags", { type: "select_many", required: false, options: opts, selected: { type: "between", min: 1, max: 3 } }),
    mk(ids.line, top, "items", { type: "array", required: true, items: { type: "min", min: 1 } }),
    mk(ids.otherLine, nested, "meta", { type: "object", required: false, fields: { type: "none" } }),
  ].map(collectionFieldInput);

  assert.deepEqual(converted.map((f) => f.type), [
    { type: "text", required: true, min_length: 2, max_length: 10, pattern: "^[A-Z]+$" },
    { type: "markdown", required: false, min_length: null, max_length: 500, pattern: null },
    { type: "number", required: true, min: 18, max: null },
    { type: "select_many", required: false, options: opts, min_selected: 1, max_selected: 3 },
    { type: "array", required: true, min_items: 1, max_items: null },
    { type: "object", required: false, min_fields: null, max_fields: null },
  ]);
});

test("0.37.1 write endpoints accept PostalAddressInput across rental, subscription, and invoice", async (context) => {
  const calls = recordFetch(context, () => ({ id: ids.order, items: [] }));
  const admin = createArky({ apiUrl, apiToken: adminToken });
  const addr = {
    name: "Ana",
    company: null,
    street1: "Titova 1",
    street2: null,
    city: "Sarajevo",
    state: null,
    postal_code: "71000",
    country: "BA",
    phone: "+38761111222",
    email: "ana@example.test",
  };

  await admin.commerce.rental.execute({
    space_id: ids.space,
    id: ids.order,
    expected_updated_at: 1,
    command: {
      type: "request_replacement",
      fulfillment_id: ids.line,
      fulfillment_line_id: ids.otherLine,
      replacement: { predecessor_inventory_unit_id: ids.product, predecessor_fulfillment_line_id: ids.picked, predecessor_unit_index: 0, overlap_authorized: false },
      location_id: ids.companyLocation,
      method: { type: "delivery", destination: addr },
    },
  });

  await admin.commerce.subscription.changeTerms({
    space_id: ids.space,
    id: ids.subscription,
    expected_updated_at: 2,
    quantity: 1,
    deliveries: [{
      id: ids.line,
      access_rule_ids: [ids.access],
      destination: { type: "delivery", address: addr },
      shipping_method_id: ids.paymentOption,
      shipping_profile_id: ids.market,
      base_fee: 500,
    }],
    billing_address: addr,
    purchase_order: { type: "none" },
    reason: "Update delivery address",
  });

  await admin.commerce.orderInvoice.issue({
    space_id: ids.space,
    order_id: ids.order,
    buyer: { type: "identity", name: "Ana", address: { type: "address", address: addr } },
    memo: { type: "none" },
  });

  assert.deepEqual(calls[0].body.command.method.destination, addr);
  assert.deepEqual(calls[1].body.deliveries[0].destination, { type: "delivery", address: addr });
  assert.deepEqual(calls[2].body.buyer, { type: "identity", name: "Ana", address: { type: "address", address: addr } });
});
