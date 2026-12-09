import { epochMilliseconds } from "arky-sdk";
import type { LineMoney, Order, PostalAddress } from "arky-sdk";

const placedAt = epochMilliseconds(1788870000000);
const bookingFrom = epochMilliseconds(1788900000000);
const bookingTo = epochMilliseconds(1788903600000);

const billingAddress: PostalAddress = {
  name: "Ana Buyer",
  company: null,
  street1: "1 Main Street",
  street2: null,
  city: "Boston",
  state: "MA",
  postal_code: "02108",
  country: "US",
  phone: null,
  email: "ana@example.test",
};

const productMoney: LineMoney = {
  unit_price: 1000,
  discounts: [{ promotion_id: "promotion", effect_id: "effect", amount: 100 }],
  tax: { type: "own", tax_category_id: "standard", rule_id: "rule", treatment: { type: "zero_rated", reason: "synthetic fixture" } },
};

const bookingMoney: LineMoney = {
  unit_price: 2000,
  discounts: [],
  tax: { type: "own", tax_category_id: "services", rule_id: "rule", treatment: { type: "not_taxable", reason: "synthetic fixture" } },
};

export const typedRetainedOrder: Order = {
  delivery_step: "none",
  access: "write",
  blocks: [],
  id: "4a2c7c0d-4389-4aae-b3d7-02ff834a024d",
  number: "1001",
  tenant_id: "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18",
  source: {
    type: "client",
    cart_id: "9f1b6e23-e2ea-4ab9-a1b7-eaaf550ddf41",
    session_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63",
    acting: { type: "self_only" },
    identity: { type: "existing_confirmed" },
  },
  identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58",
  contact: { email: { type: "email", email: "ana@example.test", language: "en" }, name: { type: "name", first_name: "Ana", last_name: "Buyer" }, phone: null },
  buyer: { type: "identity" },
  market_id: "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94",
  sales_channel_id: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28",
  place_of_sale: { type: "none" },
  tax_mode: "exclusive",
  collection: { type: "payment_option", payment_option_id: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31" },
  line_items: [
    {
      type: "product",
      id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa",
      origin: { type: "direct" },
      variant_id: "7a1e5c39-4b82-4d60-9f17-3c8e2a6d0b54",
      quantity: 1,
      cancelled_units: [],
      form_submission_id: null,
      snapshot: {
        product_key: "consultation-credit",
        variant_sku: "CC-1",
        variant_blocks: [],
        price: { type: "listed", package_id: "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18", package_item_id: "package-item", price_id: "price" },
        fulfillment: { type: "digital", content: { type: "accepted_assets", media_ids: ["media"] }, revocation: null },
        category_ids: [],
        measure: { type: "not_counted" },
      },
      document_item: { type: "named", name: "Consultation credit", unit: "pcs" },
      status: { type: "confirmed" },
      money_runs: [{ span: { first_unit: 0, quantity: 1 }, taxed_at: { type: "billing" }, money: productMoney }],
      created_at: placedAt,
      updated_at: placedAt,
      product_id: "0b3e9c17-5a2d-4f86-9e01-7c4b6d2a8f35",
    },
    {
      type: "booking",
      id: "19f4bc18-4259-46b8-b5ef-3579d1dac971",
      booking_offering_id: "offering",
      booking_service_id: "service",
      booking_resource_id: "resource",
      tenant_location_id: "0d4f6a8c-2e1b-4c3d-9a5e-7f9b1d3c5e7a",
      identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58",
      interval: { from: bookingFrom, to: bookingTo },
      total_interval: { from: bookingFrom, to: bookingTo },
      capacity_intervals: [{ from: bookingFrom, to: bookingTo }],
      add_ons: [],
      capacity_units: 1,
      form_submission_id: null,
      snapshot: {
        service_key: "consultation",
        resource_key: "room-1",
        timezone: "America/New_York",
        price: { type: "listed", price: { package_id: "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18", package_item_id: "package-item", price_id: "booking-price" } },
        document_item: { type: "coded", code: "20101", name: "Consultation", unit: "h" },
      },
      status: { type: "confirmed", attendance: { type: "upcoming", response: { type: "unanswered" } } },
      changes: [],
      money: bookingMoney,
      session: { type: "none" },
      created_at: placedAt,
      updated_at: placedAt,
    },
    {
      type: "package",
      id: "6ef796c1-e503-4679-b0d7-79966c193ca2",
      package_member_id: "d397ff50-690b-4da7-9fb9-17740e535d69",
      package_member_terms_id: "terms",
      occurrence: { type: "start", starts_at: placedAt },
      fee: { type: "none" },
      revocation: null,
      status: { type: "confirmed" },
      created_at: placedAt,
      updated_at: placedAt,
      package: { id: "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18", key: "consultation-plan", blocks: [] },
    },
  ],
  delivery_groups: [],
  currency: "usd",
  promotions: [{ promotion_id: "promotion", promotion_key: "spring", activation: { type: "code", promotion_code_id: "code", code: "SPRING" } }],
  billing_address: { type: "address", address: billingAddress },
  language: "en",
  created_at: placedAt,
  updated_at: placedAt,
  status: "confirmed",
  totals: {
    subtotal: 3000,
    delivery: 0,
    discount: 100,
    tax: 0,
    total: 2900,
    line_items: [
      { line_item_id: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa", subtotal: 1000, discount: 100, tax: 0, total: 900 },
      { line_item_id: "19f4bc18-4259-46b8-b5ef-3579d1dac971", subtotal: 2000, discount: 0, tax: 0, total: 2000 },
    ],
    delivery_groups: [],
  },
};

export const typedCompanyLocationOrder: Order = {
  ...typedRetainedOrder,
  id: "c7d4b584-c4c3-4bfd-9c16-9d2c359e10d9",
  number: "1002",
  source: {
    type: "tenant",
    cart_id: "9f1b6e23-e2ea-4ab9-a1b7-eaaf550ddf41",
    actor: { type: "session", identity_id: "ca60db1c-68d1-42d5-8b55-8a1e04f2cb2f", session_id: "2b7d4f91-6c38-4e05-a9d2-1f8e3c6b0a47" },
    identity: { type: "existing_confirmed" },
  },
  buyer: {
    type: "company_location",
    company_location_id: "8c68fc2e-57b6-44fc-8f9c-6cbd1c76dbcf",
    purchase_order: { type: "number", number: "PO-2026-7" },
    tax: { type: "standard", registrations: [{ country: "BA", region: null, identifier: "4200000000000" }] },
  },
  collection: {
    type: "on_account",
    payment_option_id: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31",
    terms: { type: "net", term: 30 },
    due_at: epochMilliseconds(1791462000000),
    approval: { type: "manual", reason: "One-time Net30 for the location" },
  },
};
