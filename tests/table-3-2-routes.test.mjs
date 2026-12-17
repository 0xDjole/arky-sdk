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

  const tenantRoutes = [
    ["catalog-items/query", () => admin.commerce.catalog.find({ space_id: ids.tenant, index: "storefront", query: "coffee" }), { index: "storefront", query: "coffee" }],
    ["products/query", () => admin.commerce.product.find({ space_id: ids.tenant, index: "products", query: "mug" }), { index: "products", query: "mug" }],
    ["product-variants/query", () => admin.commerce.productVariant.find({ space_id: ids.tenant, index: "product_variants", sku: "SKU-1" }), { index: "product_variants", sku: "SKU-1" }],
    ["booking-services/query", () => admin.commerce.bookingService.find({ space_id: ids.tenant, index: "storefront-services", query: "consult" }), { index: "storefront-services", query: "consult" }],
    ["booking-resources/query", () => admin.commerce.bookingResource.find({ space_id: ids.tenant, index: "storefront-resources", query: "dr" }), { index: "storefront-resources", query: "dr" }],
    ["booking-offerings/query", () => admin.commerce.bookingOffering.find({ space_id: ids.tenant, index: "booking_offerings", booking_service_id: ids.product }), { index: "booking_offerings", booking_service_id: ids.product }],
    ["access-offerings/query", () => admin.commerce.accessOffering.find({ space_id: ids.tenant, index: "access-offerings", limit: 5 }), { index: "access-offerings", limit: 5 }],
    ["subscriptions/query", () => admin.commerce.subscription.find({ space_id: ids.tenant, index: "subscriptions", status: "active" }), { index: "subscriptions", status: "active" }],
    ["carts/query", () => admin.commerce.cart.find({ space_id: ids.tenant, index: "carts", limit: 10 }), { index: "carts", limit: 10 }],
    ["orders/query", () => admin.commerce.order.find({ space_id: ids.tenant, index: "orders", limit: 5 }), { index: "orders", limit: 5 }],
    ["orders/booking-items/query", () => admin.commerce.order.findBookingItems({ space_id: ids.tenant, index: "order_booking_lines", limit: 5 }), { index: "order_booking_lines", limit: 5 }],
    ["returns/query", () => admin.commerce.return.find({ space_id: ids.tenant, index: "returns", status: "open" }), { index: "returns", status: "open" }],
    ["rentals/query", () => admin.commerce.rental.find({ space_id: ids.tenant, index: "rentals", status: "active" }), { index: "rentals", status: "active" }],
    ["payments/query", () => admin.commerce.payment.find({ space_id: ids.tenant, index: "payments", limit: 5 }), { index: "payments", limit: 5 }],
    ["promotions/query", () => admin.commerce.promotion.find({ space_id: ids.tenant, index: "promotions", status: "active" }), { index: "promotions", status: "active" }],
    ["promotion-codes/query", () => admin.commerce.promotionCode.find({ space_id: ids.tenant, index: "promotion_codes", limit: 5 }), { index: "promotion_codes", limit: 5 }],
    ["inventory-items/query", () => admin.commerce.inventoryItem.find({ space_id: ids.tenant, index: "inventory_items", limit: 5 }), { index: "inventory_items", limit: 5 }],
    ["inventory-levels/query", () => admin.commerce.inventoryLevel.find({ space_id: ids.tenant, index: "inventory_levels", limit: 5 }), { index: "inventory_levels", limit: 5 }],
    ["inventory-movements/query", () => admin.commerce.inventoryMovement.find({ space_id: ids.tenant, index: "inventory_movements", limit: 5 }), { index: "inventory_movements", limit: 5 }],
    ["inventory-units/query", () => admin.commerce.inventoryUnit.find({ space_id: ids.tenant, index: "inventory_units", limit: 5 }), { index: "inventory_units", limit: 5 }],
    ["fulfillments/query", () => admin.commerce.fulfillment.find({ space_id: ids.tenant, index: "fulfillments", limit: 5 }), { index: "fulfillments", limit: 5 }],
    ["fulfillment-jobs/query", () => admin.commerce.fulfillmentJob.find({ space_id: ids.tenant, index: "fulfillment_jobs", limit: 5 }), { index: "fulfillment_jobs", limit: 5 }],
    ["digital-library-grants/query", () => admin.commerce.library.findGrants({ space_id: ids.tenant, index: "digital_library_grants", limit: 5 }), { index: "digital_library_grants", limit: 5 }],
    ["digital-library-assets/query", () => admin.commerce.library.findAssets({ space_id: ids.tenant, index: "digital_library_assets", limit: 5 }), { index: "digital_library_assets", limit: 5 }],
    ["fiscal-receipts/query", () => admin.commerce.order.fiscalReceipt.find({ space_id: ids.tenant, index: "fiscal_receipts", limit: 5 }), { index: "fiscal_receipts", limit: 5 }],
    ["collections/query", () => admin.content.collection.find({ space_id: ids.tenant, index: "collections", limit: 5 }), { index: "collections", limit: 5 }],
    [`collections/${COLLECTION_ID}/records/query`, () => admin.content.record.find({ space_id: ids.tenant, collection_id: COLLECTION_ID, index: "records", limit: 5 }), { index: "records", limit: 5 }],
    ["layouts/query", () => admin.layout.find({ space_id: ids.tenant, index: "layouts", limit: 5 }), { index: "layouts", limit: 5 }],
    ["media/query", () => admin.media.find({ space_id: ids.tenant, index: "media", limit: 5 }), { index: "media", limit: 5 }],
    ["experiments/query", () => admin.experiments.find({ space_id: ids.tenant, index: "experiments", limit: 5 }), { index: "experiments", limit: 5 }],
    ["actions/query", () => admin.actions.find({ space_id: ids.tenant, index: "actions", limit: 5 }), { index: "actions", limit: 5 }],
    ["companies/query", () => admin.companies.find({ space_id: ids.tenant, index: "companies", limit: 5 }), { index: "companies", limit: 5 }],
    ["company-locations/query", () => admin.companies.location.find({ space_id: ids.tenant, index: "company-locations", limit: 5 }), { index: "company-locations", limit: 5 }],
    ["company-identity-access/query", () => admin.companies.identityAccess.find({ space_id: ids.tenant, index: "company-identity-access", limit: 5 }), { index: "company-identity-access", limit: 5 }],
    ["identities/query", () => admin.identities.find({ space_id: ids.tenant, index: "identities", limit: 5 }), { index: "identities", limit: 5 }],
    ["identity-records/query", () => admin.identities.findRecords({ space_id: ids.tenant, index: "identity-records", limit: 5 }), { index: "identity-records", limit: 5 }],
    ["suppressions/query", () => admin.identities.suppression.find({ space_id: ids.tenant, index: "suppressions", limit: 5 }), { index: "suppressions", limit: 5 }],
    ["inboxes/query", () => admin.support.inbox.find({ space_id: ids.tenant, index: "inboxes", limit: 5 }), { index: "inboxes", limit: 5 }],
    ["agents/query", () => admin.support.agent.find({ space_id: ids.tenant, index: "agents", limit: 5 }), { index: "agents", limit: 5 }],
    ["conversations/query", () => admin.support.conversation.find({ space_id: ids.tenant, index: "conversations", limit: 5 }), { index: "conversations", limit: 5 }],
    ["calls/query", () => admin.support.call.find({ space_id: ids.tenant, index: "calls", limit: 5 }), { index: "calls", limit: 5 }],
    ["broadcasts/query", () => admin.broadcast.find({ space_id: ids.tenant, index: "broadcasts", limit: 5 }), { index: "broadcasts", limit: 5 }],
    ["outgoing-deliveries/query", () => admin.notification.outgoingMessage.find({ space_id: ids.tenant, index: "outgoing-deliveries", limit: 5 }), { index: "outgoing-deliveries", limit: 5 }],
    ["message-rules/query", () => admin.notification.messageRule.find({ space_id: ids.tenant, index: "message_rules", limit: 5 }), { index: "message_rules", limit: 5 }],
    ["children/query", () => admin.space.findChildren({ space_id: ids.tenant, index: "children", limit: 5 }), { index: "children", limit: 5 }],
    ["locations/query", () => admin.space.location.find({ space_id: ids.tenant, index: "locations", limit: 5 }), { index: "locations", limit: 5 }],
    ["markets/query", () => admin.space.market.find({ space_id: ids.tenant, index: "markets", limit: 5 }), { index: "markets", limit: 5 }],
    ["zones/query", () => admin.space.zone.find({ space_id: ids.tenant, index: "zones", limit: 5 }), { index: "zones", limit: 5 }],
    ["shipping-methods/query", () => admin.space.shippingMethod.find({ space_id: ids.tenant, index: "shipping_methods", limit: 5 }), { index: "shipping_methods", limit: 5 }],
    ["shipping-profiles/query", () => admin.space.shippingProfile.find({ space_id: ids.tenant, index: "shipping_profiles", limit: 5 }), { index: "shipping_profiles", limit: 5 }],
    ["tax-categories/query", () => admin.space.taxCategory.find({ space_id: ids.tenant, index: "tax_categories", limit: 5 }), { index: "tax_categories", limit: 5 }],
    ["sales-channels/query", () => admin.space.salesChannel.find({ space_id: ids.tenant, index: "sales-channels", limit: 5 }), { index: "sales-channels", limit: 5 }],
    ["payment-options/query", () => admin.space.paymentOption.find({ space_id: ids.tenant, index: "payment_options", limit: 5 }), { index: "payment_options", limit: 5 }],
    ["fiscal-devices/query", () => admin.space.fiscalDevice.find({ space_id: ids.tenant, index: "fiscal_devices", limit: 5 }), { index: "fiscal_devices", limit: 5 }],
    ["access/query", () => admin.access.find({ space_id: ids.tenant, index: "access", limit: 5 }), { index: "access", limit: 5 }],
    ["default-access-grants/query", () => admin.defaultAccessGrant.find({ space_id: ids.tenant, index: "default_access_grants", limit: 5 }), { index: "default_access_grants", limit: 5 }],
    ["access-grants/query", () => admin.accessGrant.find({ space_id: ids.tenant, index: "access_grants", limit: 5 }), { index: "access_grants", limit: 5 }],
    ["audit-logs/query", () => admin.space.auditLog.find({ space_id: ids.tenant, index: "audit_logs", limit: 5 }), { index: "audit_logs", limit: 5 }],
    ["network-tenants/query", () => admin.space.networkTenant.find({ space_id: ids.tenant, index: "network_tenants", limit: 5 }), { index: "network_tenants", limit: 5 }],
    ["standard-tenants/query", () => admin.space.standardTenants.find({ space_id: ids.tenant, index: "standard_tenants", limit: 5 }), { index: "standard_tenants", limit: 5 }],
    ["platform/spaces/query", () => admin.platform.findSpaces({ space_id: ids.tenant, index: "platform_spaces", limit: 5 }), { index: "platform_spaces", limit: 5 }],
    ["platform/identities/query", () => admin.platform.findIdentities({ space_id: ids.tenant, index: "platform_identities", limit: 5 }), { index: "platform_identities", limit: 5 }],
  ];

  for (const [suffix, invoke, expectedBody] of tenantRoutes) {
    const before = calls.length;
    await invoke();
    const call = calls[before];
    assert.equal(call.method, "POST", suffix);
    assert.equal(call.path, `/v1/tenants/${ids.tenant}/${suffix}`, suffix);
    assert.deepEqual(call.body, expectedBody, suffix);
    assert.equal("space_id" in call.body, false, suffix);
    assert.equal("params" in call.body, false, suffix);
  }

  const meRoutes = [
    ["/v1/identities/me/bookings/query", () => member.me.findBookings({ space_id: ids.tenant, index: "my-bookings", limit: 5 }), { space_id: ids.tenant, index: "my-bookings", limit: 5 }],
    ["/v1/identities/me/records/query", () => member.me.findRecords({ space_id: ids.tenant, index: "my-records", collection_id: COLLECTION_ID, limit: 5 }), { space_id: ids.tenant, index: "my-records", collection_id: COLLECTION_ID, limit: 5 }],
    ["/v1/identities/me/memberships/query", () => member.me.findMemberships({ index: "my-memberships", limit: 5 }), { index: "my-memberships", limit: 5 }],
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
    ["booking-services/query", () => store.commerce.bookingService.find({ index: "storefront-services", query: "visit" }), { index: "storefront-services", query: "visit" }],
    ["booking-resources/query", () => store.commerce.bookingResource.find({ index: "storefront-resources", query: "room" }), { index: "storefront-resources", query: "room" }],
    ["subscriptions/query", () => store.commerce.subscription.find({ index: "subscriptions", limit: 3 }), { index: "subscriptions", limit: 3 }],
    ["orders/query", () => store.commerce.order.find({ index: "orders", limit: 3 }), { index: "orders", limit: 3 }],
    ["returns/query", () => store.commerce.return.find({ index: "returns", limit: 3 }), { index: "returns", limit: 3 }],
    ["rentals/query", () => store.commerce.rental.find({ index: "rentals", limit: 3 }), { index: "rentals", limit: 3 }],
    ["digital-library-grants/query", () => store.commerce.library.findGrants({ index: "digital_library_grants", limit: 3 }), { index: "digital_library_grants", limit: 3 }],
    [`collections/${COLLECTION_ID}/records/query`, () => store.content.record.find({ collection_id: COLLECTION_ID, index: "records", limit: 3 }), { index: "records", limit: 3 }],
    ["companies/query", () => store.companies.find({ index: "companies", limit: 3 }), { index: "companies", limit: 3 }],
    ["company-locations/query", () => store.companies.location.find({ index: "company-locations", limit: 3 }), { index: "company-locations", limit: 3 }],
    ["company-identity-access/query", () => store.companies.identityAccess.find({ index: "company-identity-access", limit: 3 }), { index: "company-identity-access", limit: 3 }],
    ["conversations/query", () => store.support.conversation.find({ index: "conversations", limit: 3 }), { index: "conversations", limit: 3 }],
    ["children/query", () => store.space.findChildren({ index: "children", limit: 3 }), { index: "children", limit: 3 }],
    ["locations/query", () => store.space.location.find({ index: "locations", limit: 3 }), { index: "locations", limit: 3 }],
    ["markets/query", () => store.space.market.find({ index: "markets", limit: 3 }), { index: "markets", limit: 3 }],
  ];
  for (const [suffix, invoke, expectedBody] of storeRoutes) {
    const before = calls.length;
    await invoke();
    const call = calls[before];
    assert.equal(call.method, "POST", `store.${suffix}`);
    assert.equal(call.path, `/v1/tenants/${ids.tenant}/${suffix}`);
    assert.deepEqual(call.body, expectedBody);
  }

  assert.equal("query" in admin, false);
  assert.equal("query" in admin.me, false);
  assert.equal("query" in store, false);
  assert.equal("submitFeedback" in admin.support.conversation, false);
  assert.equal("submitFeedback" in store.support.conversation, false);
});

test("Cerebras providers, 9-field stateless Agent and WebRTC call routes send exact server payloads", async (context) => {
  const providerId = "a4a9d81a-95d7-4f6b-9f16-d9f482b90c66";
  const agentId = "b5b0e92b-06e8-4a7c-8027-eaf593ca1d77";
  const webrtcCall = {
    conversation_id: ids.picked,
    message_id: ids.submission,
    voice_session_id: "vs_test_1",
    conversation_token: "conv-token",
    custom_llm_token: "llm-token",
    greeting: "Hello, how can I help?",
    language: "en",
    voice_id: "voice_1",
  };
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/calls/webrtc")) return webrtcCall;
    if (call.path.endsWith("/agents")) return { id: agentId, space_id: ids.tenant };
    return { id: providerId, space_id: ids.tenant, type: { type: "cerebras" } };
  });

  const admin = createArky({
    apiUrl,
    apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA",
  });
  await admin.space.provider.connectCerebras({
    space_id: ids.tenant,
    id: providerId,
    api_key: "csk-test",
  });
  await admin.space.provider.connectArkyCerebras({
    space_id: ids.tenant,
    id: providerId,
  });
  await admin.space.provider.replaceCerebrasKey({
    space_id: ids.tenant,
    id: providerId,
    expected_updated_at: 5,
    api_key: "csk-next",
  });
  await admin.support.agent.create({
    space_id: ids.tenant,
    id: agentId,
    key: "intake-assistant",
    instructions: "Help visitors concisely.",
    model: { type: "cerebras", model: "gpt-oss-120b", effort: "low", provider_id: providerId },
    tools: {
      links: { instructions: "Read links cleanly", context: { type: "start" }, type: { type: "read_links", max_uses: 3 } },
      save: {
        instructions: "Save booking",
        context: { type: "remember" },
        type: { type: "save_record", collection_id: COLLECTION_ID, when: "tool_call" },
      },
      ctx: { instructions: "Pin verified email", context: { type: "start" }, type: { type: "update_context" } },
      escalate: { instructions: "Escalate when asked", context: { type: "off" }, type: { type: "hand_over" } },
      callback: { instructions: "Offer callback", context: { type: "off" }, type: { type: "request_callback" } },
    },
    status: { type: "active" },
  });

  const store = initialize(clientIdentity, {
    apiUrl,
    ...fixedIdFactories,
    sessionStorage: visitorStorage(),
  });
  const started = await store.support.call.startWebrtc({
    inbox_key: "voice_desk",
    language: "en",
  });
  assert.deepEqual(started, webrtcCall);
  assert.deepEqual(
    await admin.support.call.startWebrtc({
      space_id: ids.tenant,
      inbox_key: "voice_desk",
    }),
    webrtcCall,
  );

  assert.deepEqual(calls.map((c) => [c.method, c.path, c.body]), [
    ["POST", `/v1/tenants/${ids.tenant}/tenant-providers/cerebras`, { id: providerId, api_key: "csk-test" }],
    ["POST", `/v1/tenants/${ids.tenant}/tenant-providers/arky-cerebras`, { id: providerId }],
    ["POST", `/v1/tenants/${ids.tenant}/tenant-providers/cerebras/${providerId}/replace-api-key`, { expected_updated_at: 5, api_key: "csk-next" }],
    [
      "POST",
      `/v1/tenants/${ids.tenant}/agents`,
      {
        id: agentId,
        key: "intake-assistant",
        instructions: "Help visitors concisely.",
        model: { type: "cerebras", model: "gpt-oss-120b", effort: "low", provider_id: providerId },
        tools: {
          links: {
            instructions: "Read links cleanly",
            context: { type: "start", refresh: null },
            type: { type: "read_links", links: [], follow: { type: "all" }, max_uses: 3 },
          },
          save: {
            instructions: "Save booking",
            context: { type: "remember", refresh: null },
            type: { type: "save_record", collection_id: COLLECTION_ID, status: "draft", fields: [], when: "tool_call" },
          },
          ctx: { instructions: "Pin verified email", context: { type: "start", refresh: null }, type: { type: "update_context" } },
          escalate: { instructions: "Escalate when asked", context: { type: "off" }, type: { type: "hand_over" } },
          callback: { instructions: "Offer callback", context: { type: "off" }, type: { type: "request_callback" } },
        },
        status: { type: "active" },
      },
    ],
    ["POST", `/v1/tenants/${ids.tenant}/calls/webrtc`, { inbox_key: "voice_desk", language: "en" }],
    ["POST", `/v1/tenants/${ids.tenant}/calls/webrtc`, { inbox_key: "voice_desk" }],
  ]);
});
