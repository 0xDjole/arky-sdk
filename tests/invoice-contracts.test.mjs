import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { apiUrl as storefrontApiUrl, factoryOrderToken, fixedIdFactories, recordFetch, storefrontIdentity, visitorStorage, visitorToken } from "./helpers/arky-fixtures.mjs";

const spaceId = "74f46c74-7776-47f4-a249-a57b80af62bb";
const orderId = "030a5ec0-eccf-430c-8c0a-3a68c842de1f";
const invoiceId = "5d1c7e93-2a46-4b08-9f3e-6c0a8d2b4e71";
const reversalId = "3a8f6c21-9d47-4b05-8e13-7c2b5d9f0a64";
const newInvoiceId = "6e1b9d37-4a52-4c08-b7f6-2d9a3c5e8f10";
const creditNoteId = "8b2e4f60-1c37-4d95-a6e8-3f7b0c9d1a52";
const creditId = "1f7c3a95-6b28-4e40-9d13-5a2e8c0b7d46";
const counterId = "9d4b2e71-3c56-4a08-8f1e-6b7a0c3d5e29";
const orderLineId = "19f4bc18-4259-46b8-b5ef-3579d1dac971";
const receiptId = "3c8e1a64-7b29-4d05-9f3e-2a6c8b0d4e17";
const otherReceiptId = "7d2f9b14-6c38-4a05-9e21-8b4c0f6a3d57";
const cursor = "opaque:page/+=binding";

const address = {
  name: "Ana Buyer",
  company: "Klinika d.o.o.",
  street1: "Titova 1",
  street2: null,
  city: "Sarajevo",
  state: null,
  postal_code: "71000",
  country: "BA",
  phone: "+38761222333",
  email: "billing@klinika.example.test",
};

const sellerAddress = {
  name: null,
  company: "Klinika d.o.o.",
  street1: "Titova 1",
  street2: null,
  city: "Sarajevo",
  state: null,
  postal_code: "71000",
  country: "BA",
  phone: null,
  email: null,
};

const companyTax = { type: "standard", registrations: [{ country: "BA", region: { type: "none" }, identifier: "4200000000001" }] };
const rate = { numerator: 17, denominator: 100 };

function admin() {
  return createArky({ apiUrl: "https://api.example.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function unissued(id = invoiceId) {
  return { id, space_id: spaceId, order_id: orderId, type: { type: "unissued", reason: "blocked" }, fiscal_receipts: [], created_at: 1, updated_at: 2 };
}

function invoiceDocument(sequence, text) {
  return {
    number: { sequence, text },
    issued_at: 1_788_870_000_000,
    issued_on: "2026-09-08",
    order_number: "1042",
    language: "bs-BA",
    seller: {
      name: "Klinika d.o.o.",
      address: sellerAddress,
      tax: { type: "vat_registered", tax_id: "4200000000000", vat_id: "200000000000" },
      footer: { type: "text", text: "Hvala na povjerenju" },
    },
    party: { type: "company", name: "Firma d.o.o.", address, tax: companyTax, purchase_order: { type: "number", number: "PO-7" } },
    place: { type: "location", address: sellerAddress },
    supplied: { type: "on", date: "2026-09-08" },
    currency: "bam",
    tax_mode: "inclusive",
    lines: [
      {
        target: { type: "booking", order_line_id: orderLineId },
        item: { type: "coded", code: "86900000", name: "Pregled", unit: "kom" },
        quantity: 1,
        unit_price: 11700,
        discount: 0,
        tax: { type: "rates", lines: [{ title: "PDV", code: { type: "text", text: "E" }, calculation: { type: "percentage", rate, base: 10000 }, amount: 1700 }] },
      },
    ],
    totals: { net: 10000, groups: [{ type: "percentage", title: "PDV", code: { type: "text", text: "E" }, rate, base: 10000, amount: 1700 }], gross: 11700 },
  };
}

function issued() {
  return {
    id: invoiceId,
    space_id: spaceId,
    order_id: orderId,
    type: {
      type: "issued",
      invoice: {
        document: invoiceDocument(17, "2026-000017"),
        payment_details: { type: "paid" },
        fiscal_receipt_ids: [receiptId, otherReceiptId],
        memo: { type: "none" },
      },
    },
    fiscal_receipts: [
      { fiscal_receipt_id: receiptId, number: { type: "issued", number: "AB12CD34-AB12CD34-17" } },
      { fiscal_receipt_id: otherReceiptId, number: { type: "pending" } },
    ],
    created_at: 1,
    updated_at: 2,
  };
}

test("invoices are listed for an order or the whole space and read with their frozen document and receipt numbers", async (context) => {
  const calls = recordFetch(context, (call) => (call.path.endsWith("/order-invoices/by-filter") ? { items: [issued(), unissued(newInvoiceId)], cursor: null } : issued()));
  const api = admin().commerce.orderInvoice;
  assert.deepEqual(await api.find({ space_id: spaceId, order_id: orderId }), { items: [issued(), unissued(newInvoiceId)], cursor: null });
  await api.find({ space_id: spaceId, limit: 50, cursor });
  const read = await api.get({ space_id: spaceId, order_invoice_id: invoiceId });
  assert.deepEqual(read, issued());
  assert.equal(read.type.invoice.document.totals.gross, 11700);
  assert.equal(read.type.invoice.document.tax_mode, "inclusive");
  assert.deepEqual(read.fiscal_receipts.map((receipt) => receipt.number.type), ["issued", "pending"]);
  const base = `/v1/spaces/${spaceId}/order-invoices`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${base}/by-filter`, { order_id: orderId }, null],
    ["GET", `${base}/by-filter`, { limit: "50", cursor }, null],
    ["GET", `${base}/${invoiceId}`, {}, null],
  ]);
  for (const call of calls) assert.equal(call.headers.get("authorization"), "Bearer arky_api_ttttttttttttttttttttttttttttttttttttttttttA");
});

test("an Order is issued to the order's buyer or a buyer staff name, with a memo or none", async (context) => {
  const calls = recordFetch(context, () => issued());
  const api = admin().commerce.orderInvoice;
  const buyers = [
    { type: "order" },
    { type: "identity", name: "Ana Buyer", address: { type: "address", address } },
    { type: "company", name: "Firma d.o.o.", address, tax: { type: "reverse_charge", registration: { country: "HR", region: { type: "none" }, identifier: "HR12345678901" } }, purchase_order: { type: "none" } },
    {
      type: "company_location",
      company_name: "Firma d.o.o.",
      location_name: "Poslovnica Mostar",
      address,
      tax: { type: "exempt", reason: "Diplomatic mission", registrations: [] },
      purchase_order: { type: "number", number: "PO-7" },
    },
  ];
  const memo = { type: "text", text: "Plaćanje u roku 14 dana" };
  for (const [index, party] of buyers.entries()) {
    assert.deepEqual(await api.issue({ space_id: spaceId, order_id: orderId, party, memo: index === 0 ? memo : { type: "none" } }), issued());
  }
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), buyers.map((party, index) => [
    "POST",
    `/v1/spaces/${spaceId}/order-invoices`,
    {},
    { order_id: orderId, party, memo: index === 0 ? memo : { type: "none" } },
  ]));
});

test("a reissue reverses the invoice and issues a new one under two app-picked ids, voids the credits it names and answers three full documents", async (context) => {
  const corrects = { order_invoice_id: invoiceId, number: "2026-000017", issued_on: "2026-09-08" };
  const answer = {
    reversed: { ...issued(), type: { type: "reversed", invoice: issued().type.invoice, reversed_at: 1_788_880_000_000 } },
    reversal: { ...unissued(reversalId), type: { type: "reversal", document: invoiceDocument(18, "2026-000018"), corrects, reason: "Wrong buyer" } },
    invoice: {
      ...unissued(newInvoiceId),
      type: {
        type: "issued",
        invoice: {
          document: invoiceDocument(19, "2026-000019"),
          payment_details: {
            type: "due_by_bank_transfer",
            amount: 11700,
            due_on: "2026-09-22",
            bank: "Raiffeisen Bank",
            account: "1610000000000000",
            reference: { type: "model97", reference: "592026000019" },
          },
          fiscal_receipt_ids: [],
          memo: { type: "text", text: "Zamjena za 2026-000017" },
        },
      },
    },
  };
  const calls = recordFetch(context, () => answer);
  const api = admin().commerce.orderInvoice;
  const request = {
    space_id: spaceId,
    order_invoice_id: invoiceId,
    expected_updated_at: 5,
    reversal_id: reversalId,
    new_invoice_id: newInvoiceId,
    reason: "Wrong buyer",
    party: { type: "identity", name: "Ana Buyer", address: { type: "none" } },
    memo: { type: "text", text: "Zamjena za 2026-000017" },
    void_order_credit_ids: [creditId],
  };
  assert.deepEqual(await api.reissue(request), answer);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${spaceId}/order-invoices/${invoiceId}/reissue`, {
      expected_updated_at: 5,
      reversal_id: reversalId,
      new_invoice_id: newInvoiceId,
      reason: "Wrong buyer",
      party: { type: "identity", name: "Ana Buyer", address: { type: "none" } },
      memo: { type: "text", text: "Zamjena za 2026-000017" },
      void_order_credit_ids: [creditId],
    }],
  ]);
  await assert.rejects(async () => api.reissue({ ...request, reversal_id: "reversal-1" }), {
    name: "TypeError",
    message: "The reversal id must be a canonical UUID v4 picked by the app",
  });
  await assert.rejects(async () => api.reissue({ ...request, new_invoice_id: "invoice-2" }), {
    name: "TypeError",
    message: "The invoice id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 1);
});

test("a credit note's answer carries its own frozen document, the invoice it corrects and the credit it stands for", async (context) => {
  const creditNote = {
    ...unissued(creditNoteId),
    type: {
      type: "credit_note",
      document: invoiceDocument(20, "2026-000020"),
      corrects: { order_invoice_id: invoiceId, number: "2026-000017", issued_on: "2026-09-08" },
      order_credit_id: creditId,
    },
  };
  const calls = recordFetch(context, () => creditNote);
  assert.deepEqual(await admin().commerce.orderInvoice.get({ space_id: spaceId, order_invoice_id: creditNoteId }), creditNote);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/spaces/${spaceId}/order-invoices/${creditNoteId}`]]);
});

test("an outside invoice number is attached with a link or as paper, changed and detached by version, and an outside credit note is added under the app's id and removed by version", async (context) => {
  const calls = recordFetch(context, (call) => (call.method === "DELETE" ? { deleted: true } : unissued()));
  const api = admin().commerce.orderInvoice;
  const link = { type: "link", url: "https://accounting.example.test/r-2026-17" };
  await api.attachOutside({ space_id: spaceId, order_id: orderId, number: "R-2026-17", issued_on: "2026-04-01", document: link });
  await api.attachOutside({ space_id: spaceId, order_id: orderId, expected_updated_at: 7, number: "R-2026-18", issued_on: "2026-04-02", document: { type: "paper" } });
  await api.detachOutside({ space_id: spaceId, order_invoice_id: invoiceId, expected_updated_at: 8 });
  await api.createOutsideCreditNote({ space_id: spaceId, order_invoice_id: invoiceId, id: creditNoteId, order_credit_id: creditId, number: "CN-2026-3", issued_on: "2026-04-03", document: { type: "link", url: "https://accounting.example.test/cn-2026-3" } });
  await api.createOutsideCreditNote({ space_id: spaceId, order_invoice_id: invoiceId, id: creditNoteId, order_credit_id: creditId, number: "CN-2026-4", issued_on: "2026-04-04", document: { type: "paper" } });
  assert.deepEqual(await api.deleteOutsideCreditNote({ space_id: spaceId, order_invoice_id: creditNoteId, expected_updated_at: 9 }), { deleted: true });
  const base = `/v1/spaces/${spaceId}/order-invoices`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `${base}/outside`, {}, { order_id: orderId, number: "R-2026-17", issued_on: "2026-04-01", document: link }],
    ["POST", `${base}/outside`, {}, { order_id: orderId, expected_updated_at: 7, number: "R-2026-18", issued_on: "2026-04-02", document: { type: "paper" } }],
    ["POST", `${base}/${invoiceId}/detach`, {}, { expected_updated_at: 8 }],
    ["POST", `${base}/${invoiceId}/credit-notes`, {}, { id: creditNoteId, order_credit_id: creditId, number: "CN-2026-3", issued_on: "2026-04-03", document: { type: "link", url: "https://accounting.example.test/cn-2026-3" } }],
    ["POST", `${base}/${invoiceId}/credit-notes`, {}, { id: creditNoteId, order_credit_id: creditId, number: "CN-2026-4", issued_on: "2026-04-04", document: { type: "paper" } }],
    ["DELETE", `${base}/${creditNoteId}`, { expected_updated_at: "9" }, null],
  ]);
  for (const call of calls) assert.equal("url" in (call.body ?? {}), false, "an outside document's link travels inside its document");
  await assert.rejects(
    async () => api.createOutsideCreditNote({ space_id: spaceId, order_invoice_id: invoiceId, id: "cn-1", order_credit_id: creditId, number: "CN-1", issued_on: "2026-04-04", document: { type: "paper" } }),
    { name: "TypeError", message: "The credit note id must be a canonical UUID v4 picked by the app" },
  );
  assert.equal(calls.length, 6);
});

test("invoices are their own records with their lines inside, so there is no separate lines read and the order calls no longer attach or remove them", () => {
  const { order, orderInvoice } = admin().commerce;
  for (const removed of ["addInvoice", "deleteInvoice", "invoice"]) assert.equal(removed in order, false, removed);
  assert.deepEqual(Object.keys(orderInvoice).sort(), [
    "attachOutside",
    "createOutsideCreditNote",
    "deleteOutsideCreditNote",
    "detachOutside",
    "find",
    "findUnissued",
    "get",
    "issue",
    "reissue",
  ]);
  for (const removed of ["create", "delete", "getLines"]) assert.equal(removed in orderInvoice, false, removed);
  assert.equal("invoice" in admin().commerce, false);
});

test("a market carries a seller, its billing time zone and an invoicing policy that holds the tax registration", async (context) => {
  const id = "1288aeb8-8999-4615-a5ea-8fdcac03c007";
  const tax = { type: "vat_registered", tax_id: "4200000000000", vat_id: "200000000000" };
  const bank_account = { type: "account", bank: "Raiffeisen Bank", account: "1610000000000000", reference: { type: "model97" } };
  const invoice_footer = { type: "text", text: { bs: "Hvala na povjerenju", en: "Thank you for your trust" } };
  const seller = { name: "Klinika d.o.o.", address: sellerAddress, timezone: "Europe/Sarajevo",
    invoicing: { type: "platform", tax, bank_account, invoice_footer } };
  const create = { id, key: "bih", currency: "bam", tax_mode: "inclusive", seller, countries: ["BA"] };
  let market = { ...create, space_id: spaceId, payment_option_ids: [], status: { type: "active" }, created_at: 1, updated_at: 1 };
  const calls = recordFetch(context, (call) => {
    if (call.method === "PUT") market = { ...market, seller: call.body.seller, updated_at: market.updated_at + 1 };
    return market;
  });
  const api = admin().space.market;
  assert.deepEqual((await api.create({ space_id: spaceId, ...create })).seller, seller);
  assert.deepEqual((await api.get({ space_id: spaceId, id })).seller, seller);
  const changes = [
    { ...seller, invoicing: { type: "platform", tax: { type: "not_vat_registered", tax_id: tax.tax_id }, bank_account: { ...bank_account, reference: { type: "creditor" } }, invoice_footer: { type: "none" } } },
    { ...seller, invoicing: { type: "platform", tax, bank_account: { ...bank_account, reference: { type: "plain" } }, invoice_footer } },
    { ...seller, invoicing: { type: "platform", tax, bank_account: { type: "none" }, invoice_footer } },
    { ...seller, invoicing: { type: "outside", tax: { type: "tax", tax } } },
    { ...seller, invoicing: { type: "none", tax: { type: "none" } } },
  ];
  for (const next of changes) {
    const changed = await api.update({ space_id: spaceId, id, expected_updated_at: market.updated_at, seller: next });
    assert.deepEqual(changed.seller, next);
  }
  const path = `/v1/spaces/${spaceId}/markets`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", path, create],
    ["GET", `${path}/${id}`, null],
    ...changes.map((seller, i) => ["PUT", `${path}/${id}`, { expected_updated_at: i + 1, seller }]),
  ]);
  assert.equal("seller" in admin().space, false);
  assert.equal("invoicing" in admin().space, false);
});

test("invoice numbers are listed and numbers held after a restore are confirmed with the next number", async (context) => {
  const numbers = {
    id: counterId,
    space_id: spaceId,
    series: { type: "space" },
    year: 2026,
    last_number: 41,
    status: "held_after_restore",
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
  };
  const calls = recordFetch(context, (call) => (call.method === "GET" ? { items: [numbers], cursor: "counters" } : { ...numbers, last_number: 41, status: "open", updated_at: 1_700_000_000_001 }));
  const api = admin().space.invoiceCounters;
  assert.deepEqual(await api.find({ space_id: spaceId, limit: 20 }), { items: [numbers], cursor: "counters" });
  await api.find({ space_id: spaceId, cursor: "counters" });
  const target = { type: "space_invoice", year: 2026 };
  assert.equal((await api.confirm({ space_id: spaceId, target, expected_updated_at: numbers.updated_at, next_number: 42 })).status, "open");
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `/v1/spaces/${spaceId}/invoice-counters`, { limit: "20" }, null],
    ["GET", `/v1/spaces/${spaceId}/invoice-counters`, { cursor: "counters" }, null],
    ["POST", `/v1/spaces/${spaceId}/invoice-counters/confirm`, {}, { target, expected_updated_at: numbers.updated_at, next_number: 42 }],
  ]);
});

test("a buyer reads one invoice of their order as the full document, on the visitor session and the order's token", async (context) => {
  const calls = recordFetch(context, () => issued());
  const client = createArky({ ...fixedIdFactories, apiUrl: storefrontApiUrl, sessionStorage: visitorStorage() });
  const read = await client.commerce.orderInvoice.get({ space_id: storefrontIdentity.spaceId, order_id: orderId, order_invoice_id: invoiceId }, { order_token: factoryOrderToken });
  assert.deepEqual(read, issued());
  assert.equal("lines" in read, false);
  assert.equal(read.type.invoice.document.lines.length, 1);
  await client.commerce.orderInvoice.get({ space_id: storefrontIdentity.spaceId, order_id: "order/a", order_invoice_id: "invoice/b" });
  const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["GET", `${clientBase}/orders/${orderId}/invoices/${invoiceId}`, null],
    ["GET", `${clientBase}/orders/order%2Fa/invoices/invoice%2Fb`, null],
  ]);
  assert.equal(calls[0].headers.get("x-arky-order-token"), factoryOrderToken);
  assert.equal(calls[1].headers.has("x-arky-order-token"), false);
  for (const call of calls) {
    assert.equal(call.headers.get("authorization"), `Bearer ${visitorToken}`);
    assert.equal(call.headers.get("x-arky-space-id"), null);
  }
});

test("the invoice list names its index and filters by words, kind, order, credit, currency and dates", async (context) => {
  const calls = recordFetch(context, () => ({ items: [issued()], cursor }));
  const api = admin().commerce.orderInvoice;
  const filters = {
    index: "order-invoices",
    query: "PO-7",
    type: "issued",
    currency: "bam",
    document_at_from: 1_788_800_000_000,
    document_at_to: 1_788_900_000_000,
    created_at_from: 1,
    created_at_to: 2,
    sort_field: "number",
    sort_direction: "asc",
    limit: 25,
    cursor,
  };
  assert.deepEqual(await api.find({ space_id: spaceId, ...filters }), { items: [issued()], cursor });
  await api.find({ space_id: spaceId, index: "order-invoices", type: "unissued", unissued_reason: { type: "blocked" }, order_id: orderId });
  await api.find({ space_id: spaceId, index: "order-invoices", type: "credit_note", credited_invoice_id: invoiceId, order_credit_id: creditId });
  const path = `/v1/spaces/${spaceId}/order-invoices/query`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", path, {}, filters],
    ["POST", path, {}, { index: "order-invoices", type: "unissued", unissued_reason: { type: "blocked" }, order_id: orderId }],
    ["POST", path, {}, { index: "order-invoices", type: "credit_note", credited_invoice_id: invoiceId, order_credit_id: creditId }],
  ]);
});

test("unissued invoices page by their required reason and expose the current explanation", async (context) => {
  const item = { ...unissued(), explanation: { type: "blocked", code: "INVOICE.BUYER_INCOMPLETE", message: "Add a buyer name and address" } };
  const calls = recordFetch(context, () => ({ items: [item], cursor }));
  const api = admin().commerce.orderInvoice;
  assert.deepEqual(await api.findUnissued({ space_id: spaceId, reason: "blocked", limit: 25, cursor }), { items: [item], cursor });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [["GET", `/v1/spaces/${spaceId}/order-invoices/unissued`, { reason: "blocked", limit: "25", cursor }, null]]);
});

test("detaching an outside number can remove its row when no outside obligation remains", async (context) => {
  recordFetch(context, () => null);
  assert.equal(await admin().commerce.orderInvoice.detachOutside({ space_id: spaceId, order_invoice_id: invoiceId, expected_updated_at: 8 }), null);
});
