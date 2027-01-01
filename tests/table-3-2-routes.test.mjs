import assert from "node:assert/strict";
import test from "node:test";
import { createArky, initialize } from "../dist/index.js";
import {
  apiUrl,
  clientIdentity,
  fixedIdFactories,
  ids,
  recordFetch,
  signedInStorage,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const COLLECTION_ID = ids.form;

test("every Table 3.2 entity-owned .find and me.find* route posts flat JSON to its entity query endpoint", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const admin = createArky({
    apiUrl,
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  });
  const member = createArky({
    apiUrl,
    ...fixedIdFactories,
    sessionStorage: signedInStorage(),
  });

  const spaceRoutes = [
    ["catalog-items/query", () => admin.commerce.catalog.find({ space_id: ids.space, index: "storefront", query: "coffee" }), { index: "storefront", query: "coffee" }],
    ["products/query", () => admin.commerce.product.find({ space_id: ids.space, index: "products", query: "mug" }), { index: "products", query: "mug" }],
    ["product-variants/query", () => admin.commerce.productVariant.find({ space_id: ids.space, index: "product_variants", sku: "SKU-1" }), { index: "product_variants", sku: "SKU-1" }],
    ["booking-services/query", () => admin.commerce.bookingService.find({ space_id: ids.space, index: "storefront-services", query: "consult" }), { index: "storefront-services", query: "consult" }],
    ["booking-resources/query", () => admin.commerce.bookingResource.find({ space_id: ids.space, index: "storefront-resources", query: "dr" }), { index: "storefront-resources", query: "dr" }],
    ["booking-offerings/query", () => admin.commerce.bookingOffering.find({ space_id: ids.space, index: "booking_offerings", booking_service_id: ids.product }), { index: "booking_offerings", booking_service_id: ids.product }],
    ["access-offerings/query", () => admin.commerce.accessOffering.find({ space_id: ids.space, index: "access-offerings", limit: 5 }), { index: "access-offerings", limit: 5 }],
    ["subscriptions/query", () => admin.commerce.subscription.find({ space_id: ids.space, index: "subscriptions", status: "active" }), { index: "subscriptions", status: "active" }],
    ["carts/query", () => admin.commerce.cart.find({ space_id: ids.space, index: "carts", limit: 10 }), { index: "carts", limit: 10 }],
    ["orders/query", () => admin.commerce.order.find({ space_id: ids.space, index: "orders", limit: 5 }), { index: "orders", limit: 5 }],
    ["orders/booking-lines/query", () => admin.commerce.order.findBookingItems({ space_id: ids.space, index: "order_booking_lines", limit: 5 }), { index: "order_booking_lines", limit: 5 }],
    ["returns/query", () => admin.commerce.return.find({ space_id: ids.space, index: "returns", status: "open" }), { index: "returns", status: "open" }],
    ["rentals/query", () => admin.commerce.rental.find({ space_id: ids.space, index: "rentals", status: "active" }), { index: "rentals", status: "active" }],
    ["payments/query", () => admin.commerce.payment.find({ space_id: ids.space, index: "payments", limit: 5 }), { index: "payments", limit: 5 }],
    ["promotions/query", () => admin.commerce.promotion.find({ space_id: ids.space, index: "promotions", status: "active" }), { index: "promotions", status: "active" }],
    ["promotion-codes/query", () => admin.commerce.promotionCode.find({ space_id: ids.space, index: "promotion_codes", limit: 5 }), { index: "promotion_codes", limit: 5 }],
    ["inventory-items/query", () => admin.commerce.inventoryItem.find({ space_id: ids.space, index: "inventory_items", limit: 5 }), { index: "inventory_items", limit: 5 }],
    ["inventory-levels/query", () => admin.commerce.inventoryLevel.find({ space_id: ids.space, index: "inventory_levels", limit: 5 }), { index: "inventory_levels", limit: 5 }],
    ["inventory-movements/query", () => admin.commerce.inventoryMovement.find({ space_id: ids.space, index: "inventory_movements", limit: 5 }), { index: "inventory_movements", limit: 5 }],
    ["inventory-units/query", () => admin.commerce.inventoryUnit.find({ space_id: ids.space, index: "inventory_units", limit: 5 }), { index: "inventory_units", limit: 5 }],
    ["fulfillments/query", () => admin.commerce.fulfillment.find({ space_id: ids.space, index: "fulfillments", limit: 5 }), { index: "fulfillments", limit: 5 }],
    ["digital-purchases/query", () => admin.commerce.library.findPurchases({ space_id: ids.space, index: "digital_library_grants", limit: 5 }), { index: "digital_library_grants", limit: 5 }],
    ["digital-library-files/query", () => admin.commerce.library.findFiles({ space_id: ids.space, index: "digital_library_assets", limit: 5 }), { index: "digital_library_assets", limit: 5 }],
    ["fiscal-receipts/query", () => admin.commerce.order.fiscalReceipt.find({ space_id: ids.space, index: "fiscal_receipts", limit: 5 }), { index: "fiscal_receipts", limit: 5 }],
    ["collections/query", () => admin.content.collection.find({ space_id: ids.space, index: "collections", limit: 5 }), { index: "collections", limit: 5 }],
    [`collections/${COLLECTION_ID}/records/query`, () => admin.content.collectionRecord.find({ space_id: ids.space, collection_id: COLLECTION_ID, index: "records", limit: 5 }), { index: "records", limit: 5 }],
    ["layouts/query", () => admin.layout.find({ space_id: ids.space, index: "layouts", limit: 5 }), { index: "layouts", limit: 5 }],
    ["media/query", () => admin.media.find({ space_id: ids.space, index: "media", limit: 5 }), { index: "media", limit: 5 }],
    ["experiments/query", () => admin.experiments.find({ space_id: ids.space, index: "experiments", limit: 5 }), { index: "experiments", limit: 5 }],
    ["actions/query", () => admin.actions.find({ space_id: ids.space, index: "actions", limit: 5 }), { index: "actions", limit: 5 }],
    ["companies/query", () => admin.companies.find({ space_id: ids.space, index: "companies", limit: 5 }), { index: "companies", limit: 5 }],
    ["company-locations/query", () => admin.companies.location.find({ space_id: ids.space, index: "company-locations", limit: 5 }), { index: "company-locations", limit: 5 }],
    ["company-grants/query", () => admin.companies.grants.find({ space_id: ids.space, index: "company_grant_search", limit: 5 }), { index: "company_grant_search", limit: 5 }],
    ["identities/query", () => admin.identities.find({ space_id: ids.space, index: "identities", limit: 5 }), { index: "identities", limit: 5 }],
    ["identities/records/query", () => admin.identities.findRecords({ space_id: ids.space, index: "identity-records", limit: 5 }), { index: "identity-records", limit: 5 }],
    ["message-suppressions/query", () => admin.identities.messageSuppression.find({ space_id: ids.space, index: "message_suppressions", limit: 5 }), { index: "message_suppressions", limit: 5 }],
    ["inboxes/query", () => admin.support.inbox.find({ space_id: ids.space, index: "inboxes", limit: 5 }), { index: "inboxes", limit: 5 }],
    ["inbox-conversations/query", () => admin.support.inboxConversation.find({ space_id: ids.space, index: "inbox_conversations", limit: 5 }), { index: "inbox_conversations", limit: 5 }],
    ["calls/query", () => admin.support.call.find({ space_id: ids.space, index: "calls", limit: 5 }), { index: "calls", limit: 5 }],
    ["automations/query", () => admin.automation.find({ space_id: ids.space, index: "automations", limit: 5 }), { index: "automations", limit: 5 }],
    ["automations/runs/query", () => admin.automation.findRuns({ space_id: ids.space, index: "automation_runs", limit: 5 }), { index: "automation_runs", limit: 5 }],
    ["messages/query", () => admin.notification.message.find({ space_id: ids.space, index: "messages", limit: 5 }), { index: "messages", limit: 5 }],
    ["children/query", () => admin.space.findChildren({ space_id: ids.space, index: "children", limit: 5 }), { index: "children", limit: 5 }],
    ["locations/query", () => admin.space.location.find({ space_id: ids.space, index: "locations", limit: 5 }), { index: "locations", limit: 5 }],
    ["markets/query", () => admin.space.market.find({ space_id: ids.space, index: "markets", limit: 5 }), { index: "markets", limit: 5 }],
    ["zones/query", () => admin.space.zone.find({ space_id: ids.space, index: "zones", limit: 5 }), { index: "zones", limit: 5 }],
    ["shipping-methods/query", () => admin.space.shippingMethod.find({ space_id: ids.space, index: "shipping_methods", limit: 5 }), { index: "shipping_methods", limit: 5 }],
    ["shipping-profiles/query", () => admin.space.shippingProfile.find({ space_id: ids.space, index: "shipping_profiles", limit: 5 }), { index: "shipping_profiles", limit: 5 }],
    ["tax-categories/query", () => admin.space.taxCategory.find({ space_id: ids.space, index: "tax_categories", limit: 5 }), { index: "tax_categories", limit: 5 }],
    ["sales-channels/query", () => admin.space.salesChannel.find({ space_id: ids.space, index: "sales-channels", limit: 5 }), { index: "sales-channels", limit: 5 }],
    ["payment-options/query", () => admin.space.paymentOption.find({ space_id: ids.space, index: "payment_options", limit: 5 }), { index: "payment_options", limit: 5 }],
    ["fiscal-devices/query", () => admin.space.fiscalDevice.find({ space_id: ids.space, index: "fiscal_devices", limit: 5 }), { index: "fiscal_devices", limit: 5 }],
    ["access/query", () => admin.access.find({ space_id: ids.space, index: "access", limit: 5 }), { index: "access", limit: 5 }],
    ["everyone-access-grants/query", () => admin.everyoneAccessGrant.find({ space_id: ids.space, index: "everyone_access_grants", limit: 5 }), { index: "everyone_access_grants", limit: 5 }],
    ["space-grants/query", () => admin.space.grants.find({ space_id: ids.space, index: "space_grant_search", limit: 5 }), { index: "space_grant_search", limit: 5 }],
    ["audit-logs/query", () => admin.space.auditLog.find({ space_id: ids.space, index: "audit_logs", limit: 5 }), { index: "audit_logs", limit: 5 }],
    ["network-spaces/query", () => admin.space.networks.find({ space_id: ids.space, index: "network_spaces", limit: 5 }), { index: "network_spaces", limit: 5 }],
    ["standard-spaces/query", () => admin.space.standardSpaces.find({ space_id: ids.space, index: "standard_spaces", limit: 5 }), { index: "standard_spaces", limit: 5 }],
    ["platform/spaces/query", () => admin.platform.findSpaces({ space_id: ids.space, index: "platform_spaces", limit: 5 }), { index: "platform_spaces", limit: 5 }],
    ["platform/identities/query", () => admin.platform.findIdentities({ space_id: ids.space, index: "platform_identities", limit: 5 }), { index: "platform_identities", limit: 5 }],
  ];

  for (const [suffix, invoke, expectedBody] of spaceRoutes) {
    const before = calls.length;
    await invoke();
    const call = calls[before];
    assert.equal(call.method, "POST", suffix);
    assert.equal(call.path, `/v1/spaces/${ids.space}/${suffix}`, suffix);
    assert.deepEqual(call.body, expectedBody, suffix);
    assert.equal("space_id" in call.body, false, suffix);
    assert.equal("params" in call.body, false, suffix);
  }

  const meRoutes = [
    ["/v1/identities/me/bookings/query", () => member.me.findBookings({ space_id: ids.space, index: "my-bookings", limit: 5 }), { space_id: ids.space, index: "my-bookings", limit: 5 }],
    ["/v1/identities/me/grants/query", () => member.me.findSpaceGrants({ index: "own_grant_search", limit: 5 }), { index: "own_grant_search", limit: 5 }],
    ["/v1/identities/me/spaces/query", () => member.me.findSpaces({ index: "my-spaces", limit: 5 }), { index: "my-spaces", limit: 5 }],
  ];
  for (const [path, invoke, expectedBody] of meRoutes) {
    const before = calls.length;
    await invoke();
    const call = calls[before];
    assert.equal(call.method, "POST", path);
    assert.equal(call.path, path);
    assert.deepEqual(call.body, expectedBody, path);
  }

  const store = initialize(clientIdentity, {
    apiUrl,
    ...fixedIdFactories,
    sessionStorage: visitorStorage(),
  });
  const storeRoutes = [
    ["catalog-items/query", () => store.commerce.catalog.find({ index: "storefront", query: "tea" }), { index: "storefront", query: "tea" }],
    ["booking-services/query", () => store.commerce.bookingService.find({ index: "storefront-services", query: "visit" }), { index: "storefront-services", query: "visit", sales_channel_id: clientIdentity.salesChannelId }],
    ["booking-resources/query", () => store.commerce.bookingResource.find({ index: "storefront-resources", query: "room" }), { index: "storefront-resources", query: "room", sales_channel_id: clientIdentity.salesChannelId }],
    ["subscriptions/query", () => store.commerce.subscription.find({ index: "subscriptions", limit: 3 }), { index: "subscriptions", limit: 3 }],
    ["orders/query", () => store.commerce.order.find({ index: "orders", limit: 3 }), { index: "orders", limit: 3 }],
    ["returns/query", () => store.commerce.return.find({ index: "returns", order_id: ids.order, limit: 3 }), { index: "returns", order_id: ids.order, limit: 3 }],
    ["rentals/query", () => store.commerce.rental.find({ index: "rentals", grant_ids: [ids.accessGrant], limit: 3 }), { index: "rentals", grant_ids: [ids.accessGrant], limit: 3 }],
    ["digital-purchases/query", () => store.commerce.library.findPurchases({ index: "digital_library_grants", limit: 3 }), { index: "digital_library_grants", limit: 3 }],
    [`collections/${COLLECTION_ID}/records/query`, () => store.content.collectionRecord.find({ collection_id: COLLECTION_ID, index: "records", limit: 3 }), { index: "records", limit: 3 }],
    ["companies/query", () => store.companies.find({ index: "companies", limit: 3 }), { index: "companies", limit: 3 }],
    ["company-locations/query", () => store.companies.location.find({ index: "company-locations", limit: 3 }), { index: "company-locations", limit: 3 }],
    ["company-grants/query", () => store.companies.grants.find({ index: "company_grant_search", company_id: ids.company, limit: 3 }), { index: "company_grant_search", company_id: ids.company, limit: 3 }],
    ["inbox-conversations/query", () => store.support.inboxConversation.find({ index: "inbox_conversations", limit: 3 }), { index: "inbox_conversations", limit: 3 }],
    ["children/query", () => store.space.findChildren({ index: "children", limit: 3 }), { index: "children", limit: 3 }],
    ["locations/query", () => store.space.location.find({ index: "locations", limit: 3 }), { index: "locations", limit: 3 }],
    ["markets/query", () => store.space.market.find({ index: "markets", limit: 3 }), { index: "markets", limit: 3 }],
  ];
  for (const [suffix, invoke, expectedBody] of storeRoutes) {
    const before = calls.length;
    await invoke();
    const call = calls[before];
    assert.equal(call.method, "POST", `store.${suffix}`);
    assert.equal(call.path, `/v1/spaces/${ids.space}/${suffix}`);
    assert.deepEqual(call.body, expectedBody);
  }

  assert.equal("query" in admin, false);
  assert.equal("query" in admin.me, false);
  assert.equal("query" in store, false);
  assert.equal("findRecords" in admin.me, false);
  assert.equal("submitFeedback" in admin.support.inboxConversation, false);
  assert.equal("submitFeedback" in store.support.inboxConversation, false);
});

test("Cerebras providers, step-embedded Agent config and WebRTC call routes send exact server payloads", async (context) => {
  const providerId = "a4a9d81a-95d7-4f6b-9f16-d9f482b90c66";
  const inboxId = "b5b0e92b-06e8-4a7c-8027-eaf593ca1d77";
  const webrtcCall = {
    conversation_id: ids.picked,
    message_id: ids.submission,
    voice_session_id: "vs_test_1",
    conversation_token: "conv-token",
    greeting: "Hello, how can I help?",
    language: "en",
    voice_id: "voice_1",
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/calls/webrtc")) return webrtcCall;
    if (call.path.endsWith("/inboxes")) return { id: inboxId, space_id: ids.space, key: "intake-inbox", channels: [], created_at: 1, updated_at: 1 };
    return { id: providerId, space_id: ids.space, type: { type: "cerebras" }, status: "active", created_at: 1, updated_at: 1 };
  });

  const admin = createArky({
    apiUrl,
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  });
  await admin.space.provider.connectCerebras({
    space_id: ids.space,
    id: providerId,
    api_key: "csk-test",
  });
  await admin.space.provider.connectSimulatedCerebras({
    space_id: ids.space,
    id: providerId,
  });
  await admin.space.provider.replaceCerebrasKey({
    space_id: ids.space,
    id: providerId,
    expected_updated_at: 5,
    api_key: "csk-next",
  });
  const inboxBody = {
    id: inboxId,
    key: "intake-inbox",
    channels: [
      {
        key: "chat",
        step_key: "assistant",
        default_language: "en",
        type: { type: "chat" },
        steps: [
          {
            key: "assistant",
            type: {
              type: "agent",
              config: {
                timezone: "Europe/Sarajevo",
                status: { type: "active" },
                model: { type: "cerebras", model_id: "gpt-oss-120b", effort: "low", provider_id: providerId },
                instructions: "Help visitors concisely.",
                confirmation: "explicit",
                access_ids: [],
                tools: {
                  links: {
                    instructions: "Read links cleanly",
                    type: { type: "read_links", links: [], follow: { type: "all" }, max_uses: 3, preload: true },
                  },
                  save: {
                    instructions: "Save booking",
                    type: { type: "save_record", collection_id: COLLECTION_ID, status: "draft", fields: { type: "selected", field_ids: [ids.line] } },
                  },
                  escalate: {
                    instructions: "Escalate when asked",
                    type: { type: "hand_to_step", step_id: "team" },
                  },
                  callback: {
                    instructions: "Offer callback",
                    type: { type: "request_callback" },
                  },
                },
                on_end_extract: [],
              },
              hand_over_step_key: "team",
            },
          },
          { key: "team", type: { type: "hand_off_to_team" } },
        ],
      },
    ],
  };
  await admin.support.inbox.create({
    space_id: ids.space,
    ...inboxBody,
  });

  const store = initialize(clientIdentity, {
    apiUrl,
    ...fixedIdFactories,
    sessionStorage: visitorStorage(),
  });
  const call = { conversation_id: ids.picked, message_id: ids.submission };
  const started = await store.support.call.startWebrtc({
    ...call,
    inbox_key: "voice_desk",
    language: "en",
  });
  assert.deepEqual(started, webrtcCall);
  assert.equal("custom_llm_token" in started, false);
  assert.deepEqual(
    await admin.support.call.startWebrtc({
      space_id: ids.space,
      ...call,
      inbox_key: "voice_desk",
    }),
    webrtcCall,
  );

  assert.deepEqual(calls.map((c) => [c.method, c.path, c.body]), [
    ["POST", `/v1/spaces/${ids.space}/space-providers/cerebras`, { type: "real", id: providerId, api_key: "csk-test" }],
    ["POST", `/v1/spaces/${ids.space}/space-providers/cerebras`, { type: "simulated", id: providerId }],
    ["PUT", `/v1/spaces/${ids.space}/space-providers/cerebras/${providerId}/secret`, { expected_updated_at: 5, api_key: "csk-next" }],
    ["POST", `/v1/spaces/${ids.space}/inboxes`, inboxBody],
    ["POST", `/v1/spaces/${ids.space}/calls/webrtc`, { ...call, inbox_key: "voice_desk", language: "en" }],
    ["POST", `/v1/spaces/${ids.space}/calls/webrtc`, { ...call, inbox_key: "voice_desk" }],
  ]);
});
