import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { SUPPORTED_TENANT_CURRENCIES, convertToMajor, convertToMinor, formatMinor, getCurrencyMinorUnits } from "../dist/utils.js";
import { accessToken, authToken, errorResponse, ids, recordFetch, serverSession } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "4f2a9c61-7e3b-4d85-a0c9-1b6e8d3f5a27";
const API = "https://api.example.test";

const expectedTenantCurrencies = [
  "usd", "aed", "afn", "all", "amd", "ang", "aoa", "ars", "aud", "awg", "azn", "bam", "bbd", "bdt", "bhd", "bif", "bmd", "bnd", "bob", "brl",
  "bsd", "bwp", "byn", "bzd", "cad", "cdf", "chf", "clp", "cny", "cop", "crc", "cve", "czk", "djf", "dkk", "dop", "dzd", "egp", "etb", "eur",
  "fjd", "fkp", "gbp", "gel", "gip", "gmd", "gnf", "gtq", "gyd", "hkd", "hnl", "htg", "huf", "idr", "ils", "inr", "isk", "jmd", "jod", "jpy",
  "kes", "kgs", "khr", "kmf", "krw", "kwd", "kyd", "kzt", "lak", "lbp", "lkr", "lrd", "lsl", "mad", "mdl", "mga", "mkd", "mmk", "mnt", "mop",
  "mur", "mvr", "mwk", "mxn", "myr", "mzn", "nad", "ngn", "nio", "nok", "npr", "nzd", "omr", "pab", "pen", "pgk", "php", "pkr", "pln", "pyg",
  "qar", "ron", "rsd", "rub", "rwf", "sar", "sbd", "scr", "sek", "sgd", "shp", "sle", "sos", "srd", "std", "szl", "thb", "tjs", "tnd", "top",
  "try", "ttd", "twd", "tzs", "uah", "ugx", "uyu", "uzs", "vnd", "vuv", "wst", "xaf", "xcd", "xcg", "xof", "xpf", "yer", "zar", "zmw",
];

const minorUnitExceptions = { bhd: 3, bif: 0, clp: 0, djf: 0, gnf: 0, isk: 0, jod: 3, jpy: 0, kmf: 0, krw: 0, kwd: 3, mga: 0, omr: 3, pyg: 0, rwf: 0, tnd: 3, ugx: 0, vnd: 0, vuv: 0, xaf: 0, xof: 0, xpf: 0 };

const adminSurface = {
  actions: ["find"],
  auth: ["changePin", "enterPin", "enterSessionPin", "getSession", "refresh", "requestCode", "requestEmailProof", "verify"],
  "auth.channel": ["remove", "requestCode", "verify"],
  broadcast: ["create", "delete", "fields", "find", "get", "preview", "schedule", "send", "test", "unschedule", "update"],
  category: ["create", "delete", "find", "findChildren", "get", "getByKey", "update"],
  companies: ["create", "delete", "find", "get", "reviewTaxRegistration", "setPurchasing", "setTax", "submitTaxRegistration", "update"],
  "companies.identityRoles": ["create", "delete", "find", "get", "resendInvite", "update"],
  "companies.location": ["create", "delete", "find", "get", "reviewTaxRegistration", "setFulfillment", "setPurchasing", "setTax", "submitTaxRegistration", "update"],
  "companies.notes": ["create", "delete", "find", "update"],
  "companies.role": ["create", "delete", "find", "get", "update"],
  "content.collection": ["create", "delete", "find", "findEntries", "get", "getByKey", "getCleanup", "update"],
  "content.entry": ["create", "delete", "fileLink", "find", "get", "getByKey", "print", "update"],
  counts: ["getReport", "getStatuses"],
  delegates: ["acceptInvite", "createIdentity", "delete", "find", "findInvites", "get", "invite", "resendInvite", "setStatus"],
  "eshop.bookingOffering": ["create", "delete", "find", "findAll", "findByResource", "findByService", "get", "update"],
  "eshop.bookingResource": ["create", "delete", "find", "findAll", "findByCategory", "findNetwork", "get", "getByKey", "update", "updateLocationHours"],
  "eshop.bookingService": ["create", "delete", "find", "findAll", "findByBlockTarget", "get", "getAvailability", "getByKey", "update"],
  "eshop.cart": ["addBooking", "addPackage", "addProduct", "checkout", "checkoutOnAccount", "clear", "create", "find", "get", "getOrder", "issueChallenge", "quote", "quoteFutureDeliveries", "quotePurchase", "removeItem", "review", "selectShippingMethod", "setFutureDeliveries", "update"],
  "eshop.cart.offer": ["create", "quote", "send", "withdraw"],
  "eshop.digitalAsset": ["archive", "find", "get", "upload"],
  "eshop.fulfillment": ["create", "execute", "find", "get", "markDelivered", "updateTracking"],
  "eshop.fulfillmentJob": ["execute", "find", "findItems", "get", "getPickupCash", "getUnitSlots", "recordPickupCash"],
  "eshop.fulfillmentRouting": ["get", "update"],
  "eshop.inventoryItem": ["create", "delete", "find", "get", "getByKey", "update"],
  "eshop.inventoryLevel": ["create", "find", "findStock", "get", "makeAvailable", "move", "receiveMove", "remove", "setAside"],
  "eshop.inventoryMovement": ["find", "get", "record"],
  "eshop.inventoryUnit": ["allocate", "find", "get", "makeAvailable", "move", "receive", "setAside", "unassign", "writeOff"],
  "eshop.minimumProgress": ["get"],
  "eshop.order": ["answerBookingItem", "cancel", "cancelBookingItem", "cancelBookingSeries", "cancelProductItem", "correctDeliveryAddress", "find", "findBookingItems", "findBookingReminders", "findFinancialSummaries", "findPayments", "findProducts", "get", "getFinancialSummary", "getPayment", "rescheduleBookingItem", "rescheduleBookingSeries", "resendReceipt", "resizeBookingItem", "resumePayment", "revokeAccess", "stepBookingItem", "takeOffBookingAddOn", "update", "updateBookingItem"],
  "eshop.order.credit": ["create", "find", "get", "void"],
  "eshop.order.fiscalReceipt": ["copy", "correct", "deliver", "find", "get", "issue", "settle"],
  "eshop.order.invoice": ["attachOutside", "createOutsideCreditNote", "deleteOutsideCreditNote", "detachOutside", "find", "findUnissued", "get", "issue", "reissue"],
  "eshop.order.notes": ["create", "delete", "find", "update"],
  "eshop.package": ["copy", "create", "delete", "find", "findByIds", "findPurchasable", "get", "getByKey", "update"],
  "eshop.packageAccess": ["create", "delete", "find", "get"],
  "eshop.packageItem": ["batch", "create", "delete", "find", "get", "setAllPrices", "update"],
  "eshop.packageItemPrice": ["batch", "create", "delete", "find", "get", "getByChoice", "update"],
  "eshop.packageMember": ["assign", "cancel", "changeMinimum", "changeTerms", "find", "findCurrent", "findHistory", "findOrders", "findTermsPurchaseOrders", "get", "getCalendar", "getChanges", "getCurrent", "getMinimum", "getTerms", "pause", "resume", "reviewMinimum", "reviewSwitch", "reviewTerms", "revoke", "scheduleEnd", "selectPaymentMethod", "skipNext", "switch", "transferMinimum", "withdrawTerms"],
  "eshop.packageOffering": ["create", "delete", "find", "get", "getByKey", "update"],
  "eshop.payment": ["allocateRefund", "cancelRefund", "createRefund", "find", "get", "record", "recordMadeRefund", "recordRefundReceipt", "resolveCharge", "resolveHold", "resolveRefund", "void"],
  "eshop.paymentMethod": ["cancelSetup", "completeSetup", "find", "get", "requestSetup", "revoke", "startSetup"],
  "eshop.product": ["create", "delete", "find", "get", "getByKey", "update"],
  "eshop.productVariant": ["create", "delete", "find", "get", "update"],
  "eshop.promotion": ["create", "delete", "find", "get", "getByKey", "update"],
  "eshop.promotionCode": ["create", "delete", "find", "get", "getByCode", "update"],
  "eshop.rental": ["execute", "find", "get"],
  "eshop.return": ["create", "credit", "execute", "find", "findRentalOptions", "get", "getDestinationOptions", "getInspectionUnit", "getOrderOptions"],
  experiments: ["complete", "create", "delete", "find", "get", "getResults", "pause", "resume", "start", "update"],
  forms: ["changeSubmissionStage", "create", "createSubmission", "delete", "deleteSubmission", "find", "findSubmissions", "get", "getByKey", "getSubmission", "getSubmissionFile", "update"],
  "forms.notes": ["create", "delete", "find", "update"],
  "(root)": ["getAccessToken", "logout", "onAuthStateChanged", "setActAs"],
  identities: ["addChannel", "create", "erase", "export", "find", "findSessions", "get", "import", "merge", "previewImport", "removeChannel", "revokeAllSessions", "revokeSession", "update"],
  "identities.notes": ["create", "delete", "find", "update"],
  "identities.suppression": ["blockEmail", "blockSms", "find", "get", "recordResubscribe", "recordUnsubscribe", "releaseSms", "unblockEmail"],
  layout: ["create", "delete", "find", "get", "getByKey", "update"],
  "layout.element": ["find", "save"],
  me: ["delete", "getMe", "updateProfile"],
  "me.session": ["find", "revoke"],
  "me.token": ["create", "delete", "find", "revoke"],
  media: ["create", "delete", "find", "findVoices", "get", "replaceContent", "speak", "update"],
  "network.admin": ["acceptInvite", "changeStatus", "delete", "find", "getOwn", "invite", "updateRoles"],
  "network.adminRole": ["create", "delete", "find", "get", "update"],
  "network.auditLog": ["find"],
  "network.bookingResource": ["create", "find", "get", "update"],
  "network.category": ["create", "find", "findChildren", "get", "getByKey", "update"],
  network: ["create", "delete", "find", "get", "getUsage", "getVerificationActivity", "replacePhoneOrder", "replaceRoles", "update"],
  "network.identity": ["block", "startRecovery", "unblock"],
  "network.identityRoles": ["acceptInvite", "changeStatus", "delete", "find", "invite", "updateRoles"],
  "network.messageRule": ["create", "delete", "find", "findStarters", "get", "preview", "update"],
  "network.plan": ["create", "delete", "find", "update"],
  "network.provider": ["connectAnthropic", "connectElevenLabs", "connectResend", "connectSmsName", "connectSmsNumber", "connectStripe", "connectTwilio", "connectViber", "connectWhatsApp", "delete", "find", "get", "replaceAnthropicKey", "replaceResendKey", "replaceStripeKeys", "replaceTwilioAuthToken", "replaceViberKeys", "replaceWhatsAppKeys", "setStatus", "setUpElevenLabsAgain", "updateResend"],
  "network.role": ["create", "delete", "find", "get", "update"],
  "network.tenant": ["find", "findSubscriptions", "get", "search"],
  "notification.emailAddress": ["create", "delete", "find", "get", "getNetworkDomain", "getReadiness"],
  "notification.layout": ["create", "delete", "find", "get", "update"],
  "notification.messageRule": ["create", "delete", "find", "findStarters", "get", "preview", "sendBookingReminder", "test", "update"],
  "notification.outgoingMessage": ["find", "get"],
  "notification.providerEvent": ["find", "get", "resolve"],
  "notification.resendEvent": ["find", "resolve"],
  "platform.admin": ["acceptInvite", "add", "find", "getOwn", "invite"],
  platform: ["findCurrencies", "findWebhookEvents"],
  "platform.identity": ["block", "getStatus", "unblock"],
  "platform.networkProviderEvent": ["find", "resolve"],
  "platform.resendEvent": ["find", "resolve"],
  "platform.stripeBillingEvent": ["find", "resolve"],
  "platform.tenantPlanCharge": ["find", "settle"],
  "support.call": ["find", "get", "getRecordingLink"],
  "support.conversation": ["addParticipant", "assign", "changeChatVisibility", "find", "findMessages", "get", "getAttachmentLink", "getMessage", "handBackToAssistant", "markRead", "markUnread", "removeParticipant", "reopen", "reply", "resolve", "selectReplyEmail", "sendSms", "sendUserSms", "startChat", "startEmail"],
  "support.conversation.notes": ["create", "delete", "find", "update"],
  "support.desk": ["create", "delete", "find", "get", "pauseAssistant", "resumeAssistant", "update"],
  "support.elevenLabsPost": ["find", "resolve"],
  "support.twilioPost": ["find", "resolve"],
  "support.viberPost": ["find", "resolve"],
  "support.whatsAppPost": ["find", "resolve"],
  "tenant.assistantIdentityRoles": ["create", "delete", "find", "get", "update"],
  "tenant.auditLog": ["find"],
  "tenant.country": ["find", "get"],
  tenant: ["create", "find", "get", "open", "replaceRoles", "requestDeletion", "resume", "suspend", "update", "wipe"],
  "tenant.delegates": ["acceptInvite", "createIdentity", "delete", "find", "findInvites", "get", "invite", "resendInvite", "setStatus"],
  "tenant.fiscalDevice": ["archive", "create", "find", "get", "release", "rename"],
  "tenant.fiscalDevice.token": ["create", "find", "revoke"],
  "tenant.identityRoles": ["acceptInvite", "changeStatus", "delete", "find", "findDirectory", "findOwn", "findSessions", "getOwn", "invite", "resendInvite", "revokeSession", "updateRoles"],
  "tenant.invoiceNumbers": ["confirm", "find"],
  "tenant.invoicing": ["set"],
  "tenant.location": ["create", "delete", "find", "get", "getByKey", "setFiscal", "update"],
  "tenant.market": ["create", "delete", "find", "get", "getByKey", "update"],
  "tenant.networkCategory": ["set"],
  "tenant.networkRole": ["find"],
  "tenant.paymentOption": ["create", "createArkyMonri", "createArkyStripe", "createMonri", "createStripe", "find", "get", "getByKey", "update"],
  "tenant.phoneNumber": ["create", "delete", "find", "get", "setUpAgain"],
  "tenant.plan": ["get"],
  "tenant.provider": ["checkResendSetup", "checkStripeSetup", "connectAnthropic", "connectArkyAnthropic", "connectArkyCroatiaCis", "connectArkyElevenLabs", "connectArkyMonri", "connectArkyOfsCloud", "connectArkyResend", "connectArkyStripe", "connectArkyTwilio", "connectCroatiaCis", "connectElevenLabs", "connectMonri", "connectOfsCloud", "connectResend", "connectSmsName", "connectSmsNumber", "connectStripe", "connectTwilio", "delete", "find", "findLogins", "findNetworkLogins", "findResendDomains", "get", "refreshStripe", "replaceAnthropicKey", "replaceCroatiaCisCertificate", "replaceMonriMerchantKey", "replaceResendKey", "replaceStripeKeys", "replaceTwilioAuthToken", "saveStripeWebhookSecret", "setStatus", "setUpElevenLabsAgain"],
  "tenant.role": ["create", "delete", "find", "get", "update"],
  "tenant.salesChannel": ["create", "delete", "find", "get", "getByKey", "update"],
  "tenant.seller": ["create", "delete", "get", "update"],
  "tenant.shippingMethod": ["create", "delete", "find", "get", "getByKey", "update"],
  "tenant.shippingProfile": ["create", "delete", "find", "get", "getByKey", "update"],
  "tenant.simulator.calls": ["callTool", "findConversations", "finishConversation", "get", "setStatus", "start"],
  "tenant.simulator.emails": ["find"],
  "tenant.simulator.payments": ["decline", "expire", "pay"],
  "tenant.simulator.plannedOutcomes": ["create", "find", "remove"],
  "tenant.simulator.sms": ["find"],
  "tenant.subscription": ["cancel", "changePlan", "createCardSetup", "endGrant", "findCharges", "get", "grant", "pendingPayment", "reportPayment", "setCard"],
  "tenant.taxCategory": ["create", "delete", "find", "get", "getByKey", "update"],
  "tenant.testTenants": ["find", "findByLiveTenants"],
  "tenant.usage": ["get"],
  "tenant.zone": ["create", "delete", "find", "get", "getByKey", "update"],
  transcription: ["create"],
  writtenText: ["create"],
};

function surfaceOf(client) {
  const groups = {};
  const walk = (value, path) => {
    for (const key of Object.keys(value).sort()) {
      const child = value[key];
      if (typeof child === "function") (groups[path || "(root)"] ??= []).push(key);
      else if (child && typeof child === "object") walk(child, path ? `${path}.${key}` : key);
    }
  };
  walk(client, "");
  return groups;
}

function admin() {
  return createAdmin({ apiUrl: API, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("tenant currencies and minor units match the Server's currency table, in its order", () => {
  assert.deepEqual([...SUPPORTED_TENANT_CURRENCIES], expectedTenantCurrencies);
  for (const currency of expectedTenantCurrencies) {
    assert.equal(getCurrencyMinorUnits(currency), minorUnitExceptions[currency] ?? 2, currency);
  }
  assert.equal(convertToMinor(1.234, "kwd"), 1234);
  assert.equal(getCurrencyMinorUnits(" JPY "), 0);
  assert.equal(convertToMinor(12.34, "usd"), 1234);
  assert.equal(convertToMajor(1234, "usd"), 12.34);
  assert.equal(convertToMinor(100, "jpy"), 100);
  assert.equal(convertToMajor(100, "krw"), 100);
  assert.match(formatMinor(100, "jpy", "en"), /100/);
  assert.doesNotMatch(formatMinor(100, "jpy", "en"), /100[.,]00/);
  for (const currency of ["idr", "huf", "all"]) {
    assert.equal(convertToMajor(1234, currency), 12.34);
    assert.equal(convertToMinor(12.34, currency), 1234);
    assert.match(formatMinor(1234, currency, "en"), /12[.,]34/, currency);
  }
  assert.throws(() => convertToMinor(1, "zzz"), /Unsupported currency/);
});

test("the Admin client exposes exactly the reviewed Domain5 surface", () => {
  assert.deepEqual(surfaceOf(admin()), adminSurface);
});

test("deleted features and tenant switching are absent from the Admin client", () => {
  const client = admin();
  for (const removed of ["setTenantId", "getTenantId", "social", "automations", "mailbox", "mailboxes", "campaign", "campaigns", "leadResearch", "cms", "crm", "user", "commerce"]) {
    assert.equal(removed in client, false, removed);
  }
  for (const removed of [
    "refund", "capture", "dispute", "digital", "checkout",
    "subscription", "subscriptionPlan", "subscriptionOffering", "price",
  ]) {
    assert.equal(removed in client.eshop, false, removed);
  }
  for (const removed of ["buildHook", "paymentTerms", "taxRule", "shippingRate", "marketZone", "storefrontClient"]) assert.equal(removed in client.tenant, false, removed);
  for (const removed of ["stop", "emailSender", "emailProvider", "outgoingEmail"]) assert.equal(removed in client.notification, false, removed);
  assert.equal("emails" in client.tenant, false);
  assert.equal("entryAccess" in client.content, false);
  for (const removed of ["channel", "ai"]) assert.equal(removed in client.support, false, removed);
  assert.equal("category" in client.content, false);
  for (const removed of ["getCheckout", "retainSelection", "recoverSelection", "pendingSelection", "reactivate", "getPlans", "select", "createPortalSession"]) {
    assert.equal(removed in client.tenant.subscription, false, removed);
  }
  for (const removed of ["stripe", "monri", "arkyStripe", "arkyMonri"]) assert.equal(removed in client.tenant.paymentOption, false, removed);
  for (const removed of ["setup", "configure", "cancelConfiguration", "getConfigurationChange", "openDashboard", "getConnection", "createWebhook", "rotateWebhookSecret"]) {
    assert.equal(removed in client.tenant.provider, false, removed);
  }
  assert.equal("decide" in client.eshop.fulfillmentJob, false);
  assert.equal("googleStart" in client.auth, false);
  assert.equal("member" in client, false);
  assert.equal("users" in client, false);
});

test("broadcasts are created under the app-picked id, scheduled, sent and tested with explicit versions and language", async (context) => {
  const broadcastId = "6e2b9d41-3c58-4a07-9f1e-2d7c5b0a8e63";
  const testId = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : call.path.endsWith("/broadcasts") && call.method === "GET" ? { items: [], cursor: null } : { id: broadcastId });
  const api = admin().broadcast;
  const audience = { type: "package_members", include: [{ type: "package", package_id: "package" }], exclude: [], conditions: [] };
  const offeringAudience = { type: "package_members", include: [{ type: "package_offering", package_offering_id: "offering" }], exclude: [{ type: "package", package_id: "package" }], conditions: [{ type: "ordered_within", days: 30 }] };
  const content = { en: { subject: "Spring", preheader: null, html: "<p>Spring</p>", text: "Spring" } };
  const emailType = { type: "email", email: { email_address_id: "3f7b0d26-9a41-4c85-b2e6-1d5a8f3c7e09", from_name: "Shop", reply_to_address_id: "3f7b0d26-9a41-4c85-b2e6-1d5a8f3c7e09", email_layout_id: "8c1e5a93-2d47-4b06-9f3a-6e0b4d8c2a71", default_language: "en", content }, audience };
  const otherType = { ...emailType, email: { ...emailType.email, from_name: "Shop team" }, audience: offeringAudience };
  await api.find({ tenant_id: TENANT_ID, query: "spring", status: "draft", limit: 5 });
  await api.create({ tenant_id: TENANT_ID, id: broadcastId, key: "spring", type: emailType });
  await api.update({ tenant_id: TENANT_ID, id: broadcastId, expected_updated_at: 1, type: otherType });
  await api.preview({ tenant_id: TENANT_ID, id: broadcastId, language: "en" });
  await api.test({ tenant_id: TENANT_ID, id: broadcastId, outgoing_message_id: testId, language: "en" });
  await api.schedule({ tenant_id: TENANT_ID, id: broadcastId, expected_updated_at: 2, send_at: 1_900_000_000_000 });
  await api.unschedule({ tenant_id: TENANT_ID, id: broadcastId, expected_updated_at: 3 });
  await api.send({ tenant_id: TENANT_ID, id: broadcastId, expected_updated_at: 4 });
  await api.delete({ tenant_id: TENANT_ID, id: broadcastId, expected_updated_at: 5 });
  const base = `/v1/tenants/${TENANT_ID}/broadcasts`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", base, { query: "spring", status: "draft", limit: "5" }, null],
    ["POST", base, {}, { id: broadcastId, key: "spring", type: emailType }],
    ["PUT", `${base}/${broadcastId}`, {}, { expected_updated_at: 1, type: otherType }],
    ["POST", `${base}/${broadcastId}/preview`, {}, { language: "en" }],
    ["POST", `${base}/${broadcastId}/test`, {}, { id: testId, language: "en" }],
    ["POST", `${base}/${broadcastId}/schedule`, {}, { expected_updated_at: 2, send_at: 1_900_000_000_000 }],
    ["POST", `${base}/${broadcastId}/unschedule`, {}, { expected_updated_at: 3 }],
    ["POST", `${base}/${broadcastId}/send`, {}, { expected_updated_at: 4 }],
    ["DELETE", `${base}/${broadcastId}`, { expected_updated_at: "5" }, null],
  ]);
  await assert.rejects(async () => api.create({ tenant_id: TENANT_ID, id: "spring", key: "spring", type: emailType }), TypeError);
  await assert.rejects(async () => api.test({ tenant_id: TENANT_ID, id: broadcastId, outgoing_message_id: "test-1", language: "en" }), {
    name: "TypeError",
    message: "The test email id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 9);
});

test("sales channels are created under the app-picked id with their markets and edited by version", async (context) => {
  const channelId = "8d3f1b75-2a46-4c09-b7e2-5f9a1c3d6e40";
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : { id: channelId });
  const api = admin().tenant.salesChannel;
  await api.create({ tenant_id: TENANT_ID, id: channelId, key: "web", market_ids: ["market"], status: { type: "active" } });
  await api.update({ tenant_id: TENANT_ID, id: channelId, expected_updated_at: 2, market_ids: [], status: { type: "archived" } });
  await api.delete({ tenant_id: TENANT_ID, id: channelId, expected_updated_at: 3 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/sales-channels`, {}, { id: channelId, key: "web", market_ids: ["market"], status: { type: "active" } }],
    ["PUT", `/v1/tenants/${TENANT_ID}/sales-channels/${channelId}`, {}, { expected_updated_at: 2, market_ids: [], status: { type: "archived" } }],
    ["DELETE", `/v1/tenants/${TENANT_ID}/sales-channels/${channelId}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => api.create({ tenant_id: TENANT_ID, id: "web", key: "web", market_ids: [], status: { type: "active" } }), TypeError);
  assert.equal(calls.length, 3);
});

test("a sales channel delete that finds no channel, deleted or another tenant's, rejects with the Server's 404", async (context) => {
  const channelId = "8d3f1b75-2a46-4c09-b7e2-5f9a1c3d6e40";
  const calls = recordFetch(context, () => errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  await assert.rejects(
    admin().tenant.salesChannel.delete({ tenant_id: TENANT_ID, id: channelId, expected_updated_at: 3 }),
    (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND",
  );
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["DELETE", `/v1/tenants/${TENANT_ID}/sales-channels/${channelId}`, { expected_updated_at: "3" }],
  ]);
});

test("a signed-in identity proves a new phone with a code and removes a channel at the shared auth routes", async (context) => {
  const session = serverSession(ids.member, ids.session, { type: "email", email: "staff@example.test" });
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) return { type: "signed_in", token: authToken(ids.member, call.body.session_id) };
    if (call.path === "/v1/auth/channels/code") return { channel: { type: "phone", number: "+38761222333" }, code_expires_at: 1_900_000_000_000 };
    return session;
  });
  const signedIn = createAdmin({ apiUrl: API });
  await signedIn.auth.verify({ scope: { type: "tenant", tenant_id: ids.tenant }, session_id: ids.session, code: "123456" });
  const api = signedIn.auth.channel;
  assert.deepEqual(await api.requestCode({ channel: { type: "phone", number: "+38761222333", language: "bs" } }), {
    channel: { type: "phone", number: "+38761222333" },
    code_expires_at: 1_900_000_000_000,
  });
  assert.deepEqual(await api.verify({ channel: { type: "phone", number: "+38761222333" }, code: "123456" }), session);
  assert.deepEqual(await api.remove({ channel: { type: "phone", number: "+38761222333" } }), session);
  const channelCalls = calls.slice(1);
  assert.deepEqual(channelCalls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", "/v1/auth/channels/code", {}, { channel: { type: "phone", number: "+38761222333", language: "bs" } }],
    ["POST", "/v1/auth/channels/verify", {}, { channel: { type: "phone", number: "+38761222333" }, code: "123456" }],
    ["POST", "/v1/auth/channels/remove", {}, { channel: { type: "phone", number: "+38761222333" } }],
  ]);
  assert.ok(channelCalls.every((call) => call.headers.get("authorization") === `Bearer ${accessToken}`));
});

test("a desk recovery starts under the app's recovery id with its action and the channel the code goes to", async (context) => {
  const recoveryId = "3c7e1a95-4b28-4d6f-9a03-8e5b2c7d1f46";
  const started = { recovery_id: recoveryId, session_id: ids.session, code_expires_at: 1_900_000_000_000 };
  const channel = { type: "phone", number: "+38761222333", language: "bs" };
  const calls = recordFetch(context, () => started);
  const identity = admin().network.identity;
  assert.deepEqual(
    await identity.startRecovery({ network_id: ids.network, identity_id: ids.user, id: recoveryId, action: { type: "reset_pin" }, channel }),
    started,
  );
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/networks/${ids.network}/users/${ids.user}/recovery`, { recovery_id: recoveryId, action: { type: "reset_pin" }, channel }],
  ]);
  await assert.rejects(
    async () => identity.startRecovery({ network_id: ids.network, identity_id: ids.user, id: "recovery", action: { type: "reset_pin" }, channel }),
    TypeError,
  );
  assert.equal(calls.length, 1);
});

test("a wrong or spent channel code is refused with the Server's code", async (context) => {
  const codes = ["SIGN_IN.CODE_INVALID", "SIGN_IN.ATTEMPTS_EXHAUSTED", "IDENTITY_CHANNEL.LIMIT"];
  let index = 0;
  recordFetch(context, () => errorResponse(409, codes[index], "Refused"));
  for (; index < codes.length; index += 1) {
    await assert.rejects(async () => admin().auth.channel.verify({ channel: { type: "phone", number: "+38761222333" }, code: "000000" }), (error) => {
      assert.equal(error.code, codes[index]);
      return true;
    });
  }
});

test("platform admins are listed, added and invited, and identities are blocked and unblocked by id", async (context) => {
  const identityId = "2f6a9c13-8b47-4d05-a1e8-7c3b0d5f9e26";
  const inviteId = "7b3e9d15-4c28-4a60-b8f1-3e6d0a9c5b72";
  const calls = recordFetch(context, (call) => call.path === "/v1/platform/currencies" ? ["eur"] : call.path === "/v1/platform/events" ? [] : { items: [], cursor: null });
  const platform = admin().platform;
  await platform.findCurrencies();
  await platform.findWebhookEvents();
  await platform.admin.find({ cursor: "next" });
  await platform.admin.getOwn();
  await platform.admin.add({ id: identityId, email: "admin@example.test", language: "en" });
  await platform.admin.invite({ id: inviteId, invite: { type: "email", email: "second@example.test", language: "en" } });
  await platform.admin.acceptInvite({ id: inviteId, expected_updated_at: 4 });
  await platform.identity.block({ identity_id: identityId, reason: "Shared login" });
  await platform.identity.getStatus({ identity_id: identityId });
  await platform.identity.unblock({ identity_id: identityId });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", "/v1/platform/currencies", {}, null],
    ["GET", "/v1/platform/events", {}, null],
    ["GET", "/v1/members", { cursor: "next", access: "platform" }, null],
    ["GET", "/v1/members/me/platform-admin", {}, null],
    ["POST", "/v1/members", {}, { id: identityId, email: "admin@example.test", language: "en" }],
    ["POST", "/v1/members/invites", {}, { id: inviteId, invite: { type: "email", email: "second@example.test", language: "en" } }],
    ["POST", `/v1/members/invites/${inviteId}/accept`, {}, { expected_updated_at: 4 }],
    ["POST", `/v1/members/${identityId}/block`, {}, { reason: "Shared login" }],
    ["GET", `/v1/members/${identityId}/status`, {}, null],
    ["POST", `/v1/members/${identityId}/unblock`, {}, null],
  ]);
  await assert.rejects(async () => platform.admin.add({ id: "member", email: "admin@example.test", language: "en" }), TypeError);
  await assert.rejects(async () => platform.identity.block({ identity_id: "member", reason: "x" }), TypeError);
  assert.equal(calls.length, 10);
});
