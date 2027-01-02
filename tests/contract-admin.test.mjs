import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";
import { SUPPORTED_SPACE_CURRENCIES, convertToMajor, convertToMinor, formatMinor, getCurrencyMinorUnits } from "../dist/utils.js";
import { accessToken, authToken, errorResponse, ids, recordFetch, serverSession, userRecord } from "./helpers/arky-fixtures.mjs";

const SPACE_ID = "4f2a9c61-7e3b-4d85-a0c9-1b6e8d3f5a27";
const API = "https://api.example.test";

const expectedSpaceCurrencies = [
  "usd", "aed", "afn", "all", "amd", "ang", "aoa", "ars", "aud", "awg", "azn", "bam", "bbd", "bdt", "bhd", "bif", "bmd", "bnd", "bob", "brl",
  "bsd", "bwp", "byn", "bzd", "cad", "cdf", "chf", "clp", "cny", "cop", "crc", "cve", "czk", "djf", "dkk", "dop", "dzd", "egp", "etb", "eur",
  "fjd", "fkp", "gbp", "gel", "gip", "gmd", "gnf", "gtq", "gyd", "hkd", "hnl", "htg", "huf", "idr", "ils", "inr", "isk", "jmd", "jod", "jpy",
  "kes", "kgs", "khr", "kmf", "krw", "kwd", "kyd", "kzt", "lak", "lbp", "lkr", "lrd", "lsl", "mad", "mdl", "mga", "mkd", "mmk", "mnt", "mop",
  "mur", "mvr", "mwk", "mxn", "myr", "mzn", "nad", "ngn", "nio", "nok", "npr", "nzd", "omr", "pab", "pen", "pgk", "php", "pkr", "pln", "pyg",
  "qar", "ron", "rsd", "rub", "rwf", "sar", "sbd", "scr", "sek", "sgd", "shp", "sle", "sos", "srd", "std", "szl", "thb", "tjs", "tnd", "top",
  "try", "ttd", "twd", "tzs", "uah", "ugx", "uyu", "uzs", "vnd", "vuv", "wst", "xaf", "xcd", "xcg", "xof", "xpf", "yer", "zar", "zmw",
];

const minorUnitExceptions = { bhd: 3, bif: 0, clp: 0, djf: 0, gnf: 0, isk: 0, jod: 3, jpy: 0, kmf: 0, krw: 0, kwd: 3, mga: 0, omr: 3, pyg: 0, rwf: 0, tnd: 3, ugx: 0, vnd: 0, vuv: 0, xaf: 0, xof: 0, xpf: 0 };

const arkySurface = {
  "(root)": ["getAccessToken", "onAuthStateChanged", "setActAs"],
  access: ["create", "delete", "find", "get", "getByKey", "update"],
  accessGrant: ["createCompanyDirect", "createIdentityDirect", "deleteCompanyDirect", "deleteIdentityDirect", "findCompanyDirect", "findIdentityDirect", "getCompanyDirect", "getIdentityDirect", "updateCompanyDirect", "updateIdentityDirect"],
  actions: ["find", "findKeys", "getAnalytics", "track"],
  auth: ["changePin", "confirmPin", "ensureSession", "enterPin", "getSession", "logout", "openAnonymous", "refresh", "requestCode", "setPin", "verify"],
  "auth.channel": ["remove", "requestCode", "verify"],
  "auth.push": ["register", "stop"],
  automation: ["cancelRun", "create", "delete", "fields", "find", "findRuns", "findStarters", "get", "getByKey", "getRun", "preview", "run", "sendBookingReminder", "test", "unsubscribe", "update"],
  carrier: ["onSignedInChanged"],
  "carrier.credentials": ["getTokens", "refresh"],
  "commerce.accessOffering": ["create", "createPlan", "delete", "deletePlan", "find", "findMigrations", "findPlans", "get", "getByKey", "getPlan", "getPlanByKey", "pauseMigration", "previewMigration", "resumeMigration", "startMigration", "stopMigration", "update", "updatePlan"],
  "commerce.accessOffering.catalog": ["find", "get", "getByKey"],
  "commerce.bookingOffering": ["create", "delete", "find", "findByResource", "findByService", "get", "getByKey", "update"],
  "commerce.bookingResource": ["create", "delete", "find", "findByIdentity", "findParent", "get", "getByKey", "releaseHolds", "update", "updateLocationHours"],
  "commerce.bookingService": ["create", "delete", "find", "get", "getAvailability", "getByKey", "update"],
  "commerce.cart": ["acceptLink", "addLine", "checkout", "checkoutOnAccount", "clear", "create", "find", "findOffers", "findOpen", "forget", "get", "getCurrent", "getOrder", "issueCode", "joinFreeSubscription", "pendingCheckout", "precheck", "previewLink", "proveCode", "quote", "quoteFutureDeliveries", "quotePurchase", "recordSignInMerge", "recoverCheckout", "removeLine", "reorder", "retainCheckout", "review", "selectShippingMethod", "setDiscount", "setFutureDeliveries", "update"],
  "commerce.cart.offer": ["create", "quote", "send", "withdraw"],
  "commerce.catalog": ["find", "findBookingOfferingsByIds", "findBookingResourcesByIds", "findBookingServiceOfferings", "findBookingServicesByIds", "findProductVariants", "findProductVariantsByIds", "findProductsByIds", "getAccess", "getBookingOffering", "getBookingResource", "getBookingService", "getBookingServiceAvailability", "getBookingServiceByKey", "getProduct", "getProductByKey", "getProductVariant", "getProductVariantById"],
  "commerce.fulfillment": ["execute", "find", "findByOrder", "findByRental", "findItems", "get", "getPickupCash", "getUnitSlots", "markDelivered", "recordPickupCash", "undoDispatch", "updateTracking"],
  "commerce.inventoryItem": ["create", "delete", "find", "findByIds", "get", "getByBarcode", "getByKey", "update"],
  "commerce.inventoryLevel": ["create", "find", "findStock", "get", "getAtLocation", "makeAvailable", "move", "receiveMove", "remove", "setAside", "useInVisit"],
  "commerce.inventoryMovement": ["find", "get", "record"],
  "commerce.inventoryUnit": ["allocate", "correctSerial", "find", "findByIds", "get", "makeAvailable", "move", "receive", "setAside", "unassign", "useInVisit", "writeOff"],
  "commerce.library": ["download", "findFiles", "findProducts", "findPurchases", "getProduct"],
  "commerce.minimumProgress": ["get"],
  "commerce.order": ["answerBookingByLink", "answerBookingItem", "cancel", "cancelBookingItem", "cancelBookingSeries", "cancelProductItem", "checkoutPayment", "correctDeliveryAddress", "disputeIdentity", "downloadFile", "extendPaymentDeadline", "find", "findBookingItems", "findBookingReminders", "findFinancialSummaries", "findFulfillments", "findOrdersPayments", "findPayments", "findProducts", "fromLink", "get", "getFinancialSummary", "getPayment", "refund", "rescheduleBookingItem", "rescheduleBookingSeries", "resendCopy", "resumePayment", "retainedToken", "revokeFiles", "stepBookingItem", "takeOffBookingAddon", "update", "updateBookingItem"],
  "commerce.order.fiscalReceipt": ["copy", "correct", "find", "findByOrder", "get", "issue", "resendToTaxOffice", "settle"],
  "commerce.order.credit": ["create", "find", "get", "void"],
  "commerce.orderInvoice": ["attachOutside", "createOutsideCreditNote", "deleteOutsideCreditNote", "detachOutside", "find", "findUnissued", "get", "issue", "reissue"],
  "commerce.payment": ["cancel", "find", "get", "record", "resolveCharge", "resolveHold", "void"],
  "commerce.paymentMethod": ["cancelSetup", "completeSetup", "find", "get", "requestSetup", "revoke", "startSetup"],
  "commerce.paymentRefund": ["allocate", "cancel", "create", "recordMade", "recordOutcome", "resolve"],
  "commerce.price": ["batch", "copy", "create", "delete", "find", "get", "getByTarget", "update"],
  "commerce.priceList": ["create", "delete", "find", "get", "getByKey", "update"],
  "commerce.product": ["create", "delete", "export", "find", "get", "getByKey", "import", "update"],
  "commerce.productVariant": ["create", "delete", "find", "findFiles", "get", "getByBarcode", "getByKey", "getFile", "update"],
  "commerce.promotion": ["create", "delete", "find", "get", "getByKey", "update"],
  "commerce.promotionCode": ["create", "createBatch", "delete", "find", "get", "getByCode", "update"],
  "commerce.rental": ["execute", "find", "findByIds", "get"],
  "commerce.return": ["cancel", "create", "execute", "find", "findByOrder", "findByRental", "findRentalOptions", "get", "getDestinationOptions", "getInspectionUnit", "getOrderOptions", "credit", "updateTrackings"],
  "commerce.subscription": ["assign", "cancel", "changeTerms", "find", "findChanges", "findHistory", "findOrders", "get", "getCalendar", "getDeliveryOptions", "getSwitchDeliveryOptions", "getTerms", "pause", "resume", "reviewCancellation", "reviewSwitch", "reviewTerms", "revoke", "scheduleEnd", "selectPaymentMethod", "skipNext", "switch", "withdrawTerms"],
  companies: ["create", "delete", "find", "findAssignableAccess", "findGrants", "findLocations", "get", "getAccess", "getByKey", "reviewTaxRegistration", "setPurchasing", "setTax", "submitTaxRegistration", "update", "updateOwn"],
  "companies.grants": ["create", "delete", "find", "get", "resendInvite", "update"],
  "companies.location": ["create", "createOwn", "delete", "find", "get", "getByKey", "reviewTaxRegistration", "setPurchasing", "setTax", "submitTaxRegistration", "update", "updateOwn"],
  content: ["load", "loadLinked", "loadRecords", "resolveFields"],
  "content.collection": ["create", "delete", "find", "findRecords", "get", "getByKey", "getCleanup", "update"],
  "content.collectionRecord": ["aggregate", "create", "delete", "fileLink", "find", "findLinked", "get", "getByKey", "import", "print", "update"],
  everyoneAccessGrant: ["create", "delete", "find", "get", "update"],
  experiments: ["complete", "create", "delete", "find", "get", "getByKey", "getResults", "pause", "recordSighting", "resume", "start", "update", "use", "useMany"],
  identities: ["addChannel", "create", "erase", "export", "find", "findRecords", "findSessions", "get", "getByKey", "getFile", "import", "merge", "previewImport", "removeChannel", "revokeAllSessions", "revokeSession", "startRecovery", "suspend", "unsuspend", "update", "verifyRecovery"],
  "identities.messageSuppression": ["blockEmail", "blockPhone", "find", "get", "recordPhoneUnsubscribe", "recordResubscribe", "recordUnsubscribe", "releaseEmail", "releasePhone"],
  index: ["available", "create", "delete", "find", "get", "getByKey"],
  jobs: ["dismiss", "find", "get", "retry"],
  layout: ["create", "delete", "find", "get", "getByKey", "update"],
  "layout.element": ["find", "getByKey", "save"],
  live: ["subscribe"],
  me: ["delete", "export", "findBookings", "findSpaceGrants", "findSpaces", "getFile", "getMe", "getSpaceIds", "resubscribe", "setAlertPhone", "unsubscribe", "updateProfile"],
  "me.bookingResource": ["create", "find", "findBookings", "update"],
  "me.cartConfirmations": ["accept", "decline", "find"],
  "me.session": ["find", "revoke"],
  "me.token": ["create", "delete", "find", "revoke"],
  media: ["create", "delete", "find", "findByIds", "findVoices", "get", "replaceContent", "speak", "update"],
  newsletter: ["join", "requestCode"],
  "notification.emailAddress": ["create", "delete", "find", "findParentDomains", "get", "getReadiness"],
  "notification.message": ["find", "get"],
  pageViews: ["send"],
  parentAccess: ["find"],
  platform: ["findCurrencies", "findIdentities", "findSpaces", "findWebhookEvents"],
  "platform.identity": ["getStatus", "suspend", "unsuspend"],
  space: ["archive", "create", "findChildren", "findStandardSpacesByIds", "get", "getChildByKey", "getListing", "getSetup", "getVerificationActivity", "requestDeletion", "resolve", "resume", "setTestDelivery", "suspend", "transferOwnership", "update"],
  "space.auditLog": ["find"],
  "space.counts": ["getReport", "getStatuses"],
  "space.country": ["find", "get"],
  "space.delegates": ["acceptInvite", "createIdentity", "delete", "find", "findByIdentity", "findInvites", "handoverChannel", "invite", "resendInvite", "verifyHandoverChannel"],
  "space.domains": ["activate", "add", "remove", "setSubdomains", "verify"],
  "space.fiscalDevice": ["archive", "create", "find", "get", "getByKey", "release", "rename"],
  "space.fiscalDevice.token": ["create", "find", "revoke"],
  "space.grants": ["acceptInvite", "changeStatus", "delete", "find", "findDirectory", "findSessions", "get", "getOwn", "invite", "resendInvite", "revokeSession", "updateAccess"],
  "space.invoiceCounters": ["confirm", "find"],
  "space.location": ["create", "delete", "find", "get", "getByKey", "setFiscal", "update"],
  "space.market": ["create", "delete", "find", "get", "getByKey", "update"],
  "space.networks": ["changeType", "create", "find"],
  "space.paymentOption": ["create", "createMonri", "createStripe", "find", "get", "getByKey", "update"],
  "space.phoneNumber": ["create", "delete", "find", "get", "setUpAgain"],
  "space.plan": ["get"],
  "space.provider": ["checkStripeSetup", "connectAnthropic", "connectHttpConnection", "connectInfobip", "connectSimulatedAnthropic", "connectSimulatedCerebras", "connectSimulatedCroatiaCis", "connectSimulatedDeepSeek", "connectSimulatedElevenLabs", "connectSimulatedInfobip", "connectSimulatedInstagram", "connectSimulatedMonri", "connectSimulatedOfsCloud", "connectSimulatedOpenAi", "connectSimulatedPush", "connectSimulatedResend", "connectSimulatedStripe", "connectSimulatedTurnstile", "connectSimulatedTwilio", "connectSimulatedWhatsApp", "connectCerebras", "connectCroatiaCis", "connectDeepSeek", "connectElevenLabs", "connectInstagram", "connectMonri", "connectOfsCloud", "connectOpenAi", "connectPush", "connectResend", "connectSmsName", "connectSmsNumber", "connectStripe", "connectTurnstile", "connectTwilio", "connectViberSender", "connectWhatsApp", "delete", "find", "findLogins", "findParentLogins", "findResendDomains", "get", "refreshStripe", "replaceAnthropicKey", "replaceCerebrasKey", "replaceCroatiaCisCertificate", "replaceDeepSeekKey", "replaceElevenLabsKey", "replaceInfobipKeys", "replaceInstagramKeys", "replaceMonriMerchantKey", "replaceOpenAiKey", "replacePushKeys", "replaceResendKey", "replaceStripeKeys", "replaceTurnstileKey", "replaceTwilioAuthToken", "replaceWhatsAppKeys", "saveStripeWebhookSecret", "setResendStandardAddresses", "setStatus", "setUpElevenLabsAgain", "updateHttpConnection", "updateInfobipConfig"],
  "space.salesChannel": ["create", "delete", "find", "get", "getByKey", "update"],
  "space.shippingMethod": ["create", "delete", "find", "get", "getByKey", "update"],
  "space.shippingProfile": ["create", "delete", "find", "get", "getByKey", "update"],
  "space.simulator.calls": ["findConversations", "finishConversation", "get", "setStatus", "simulateTurn", "start"],
  "space.simulator.emails": ["find"],
  "space.simulator.payments": ["decline", "expire", "pay"],
  "space.simulator.plannedOutcomes": ["create", "find", "remove"],
  "space.simulator.sms": ["find"],
  "space.standardSpaces": ["find", "get", "getUsage"],
  "space.taxCategory": ["create", "delete", "find", "get", "getByKey", "update"],
  "space.testSpaces": ["find", "findByLiveSpaces"],
  "space.transcription": ["create"],
  "space.usage": ["get"],
  "space.writtenText": ["create"],
  "space.zone": ["create", "delete", "find", "get", "getByKey", "update"],
  "support.call": ["find", "get", "getRecordingLink", "startWebrtc"],
  "support.inboxConversation": ["addParticipant", "assign", "changeChatVisibility", "confirmProposal", "createInvite", "declineProposal", "find", "findInvites", "findMessages", "findOwn", "findOwnMessages", "get", "getMessage", "getMessageMediaLink", "handBack", "markRead", "markUnread", "redeemInvite", "removeParticipant", "reopen", "reply", "resolve", "revokeInvite", "selectReplyEmail", "sendIdentityPhoneMessage", "sendMessage", "sendSms", "snooze", "start", "startEmail", "startWithIdentity", "streamMessage", "updateDetails"],
  "support.inbox": ["create", "delete", "find", "findSummaries", "get", "getByKey", "update"],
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

function arky() {
  return createArky({ apiUrl: API, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

test("space currencies and minor units match the Server's currency table, in its order", () => {
  assert.deepEqual([...SUPPORTED_SPACE_CURRENCIES], expectedSpaceCurrencies);
  for (const currency of expectedSpaceCurrencies) {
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

test("the unified createArky client exposes the exact unified surface", () => {
  const expected = Object.fromEntries(
    Object.entries(arkySurface).map(([key, value]) => [key, [...value].sort()]),
  );
  assert.deepEqual(surfaceOf(arky()), expected);
});

test("deleted features, split index managers, and discovery list methods are absent from createArky", () => {
  const client = arky();
  for (const removed of ["setSpaceId", "getSpaceId", "social", "automations", "mailbox", "mailboxes", "campaign", "campaigns", "leadResearch", "cms", "crm", "user", "eshop", "network", "tenant", "storefront", "delegates", "auditLog", "broadcast"]) {
    assert.equal(removed in client, false, removed);
  }
  for (const removed of [
    "refund", "capture", "dispute", "digital", "checkout",
    "package", "packageItem", "packageItemPrice", "packageAccess", "packageOffering", "packageMember",
    "subscriptionPlan", "subscriptionOffering",
    "productIndex", "catalogIndex", "orderIndex", "paymentIndex", "cartIndex",
    "fulfillmentJob", "shipment",
  ]) {
    assert.equal(removed in client.commerce, false, removed);
  }
  for (const removed of ["buildHook", "paymentTerms", "taxRule", "shippingRate", "marketZone", "storefrontClient", "index", "listIndex", "lists"]) {
    assert.equal(removed in client.space, false, removed);
  }
  for (const removed of ["stop", "emailSender", "emailProvider", "outgoingEmail", "outgoingMessage", "incomingMail"]) assert.equal(removed in client.notification, false, removed);
  assert.equal("emails" in client.space, false);
  assert.equal("entryAccess" in client.content, false);
  assert.equal("query" in client, false);
  assert.equal("query" in client.me, false);
  assert.equal("query" in client.content.collection, false);
  assert.equal("query" in client.content.collectionRecord, false);
  assert.equal("record" in client.content, false);
  assert.equal("query" in client.commerce.product, false);
  assert.equal("query" in client.commerce.order, false);
  assert.equal("query" in client.access, false);
  assert.equal("query" in client.commerce.catalog, false);
  assert.equal("submitFeedback" in client.support.inboxConversation, false);
  for (const removed of ["channel", "ai", "desk", "assistant", "agent", "conversation", "incomingPhone"]) assert.equal(removed in client.support, false, removed);
  assert.equal("agentIdentityAccess" in client, false);
  assert.equal("category" in client.content, false);
  for (const removed of ["subscription", "open", "networkCategory", "networkAccess"]) assert.equal(removed in client.space, false, removed);
  assert.equal("digitalAsset" in client.commerce, false);
  assert.equal("invoice" in client.commerce.order, false);
  assert.equal("suppression" in client.identities, false);
  assert.equal("requestEmailProof" in client.auth, false);
  for (const removed of ["networkProviderEvent", "resendEvent", "stripeBillingEvent", "spacePlanCharge", "admin", "identityIndex", "spaceIndex"]) {
    assert.equal(removed in client.platform, false, removed);
  }
  assert.equal("member" in client, false);
  assert.equal("users" in client, false);
});

test("automations are created under the app-picked id, queried, previewed, tested, run, and runs cancelled with explicit versions and language", async (context) => {
  const automationId = "6e2b9d41-3c58-4a07-9f1e-2d7c5b0a8e63";
  const testId = "1a5c8e27-4b39-4d60-a2f7-9e3d0c6b5a18";
  const runId = "7b3c9e12-5d48-4a16-8f2b-3e9d1c7a6b40";
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : { id: automationId });
  const api = arky().automation;
  const conditions = [{ type: "has_any_access", access_ids: ["accessOffering"] }];
  const updatedConditions = [
    { type: "has_any_access", access_ids: ["access"] },
    { type: "without_access", access_ids: ["accessOffering"] },
    { type: "ordered_within", within: 30, timezone: "Europe/Sarajevo" },
  ];
  const content = { en: { subject: "Spring", preheader: { type: "none" }, html: "<p>Spring</p>", text: "Spring" } };
  const emailStep = {
    key: "email",
    type: {
      type: "send_email",
      recipients: [{ type: "subject" }],
      email: { sender_provider_id: "3f7b0d26-9a41-4c85-b2e6-1d5a8f3c7e09", from_name: "Shop", reply_to_provider_id: "3f7b0d26-9a41-4c85-b2e6-1d5a8f3c7e09", default_language: "en", content },
      next: { type: "end" },
    },
  };
  const nodes = [
    { key: "audience", type: { type: "identity_batch_scheduled", send_at: 1_900_000_000_000, conditions, node_key: "email" } },
    emailStep,
  ];
  const updatedNodes = [
    { key: "audience", type: { type: "identity_batch_manual", conditions: updatedConditions, node_key: "email" } },
    emailStep,
  ];
  await api.get({ space_id: SPACE_ID, id: automationId });
  await api.create({ space_id: SPACE_ID, id: automationId, key: "spring", type: "identity_batch", status: "active", nodes });
  await api.update({ space_id: SPACE_ID, id: automationId, expected_updated_at: 1, key: "spring", status: "active", nodes: updatedNodes });
  await api.preview({ space_id: SPACE_ID, id: automationId, node_key: "email", language: "en" });
  await api.test({ space_id: SPACE_ID, automation_id: automationId, id: testId, node_key: "email", language: "en" });
  await api.run({ space_id: SPACE_ID, automation_id: automationId, input: {} });
  await api.getRun({ space_id: SPACE_ID, run_id: runId });
  await api.cancelRun({ space_id: SPACE_ID, run_id: runId });
  await api.delete({ space_id: SPACE_ID, id: automationId, expected_updated_at: 5 });
  const base = `/v1/spaces/${SPACE_ID}/automations`;
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", `${base}/${automationId}`, {}, null],
    ["POST", base, {}, { id: automationId, key: "spring", type: "identity_batch", status: "active", nodes }],
    ["PUT", `${base}/${automationId}`, {}, { expected_updated_at: 1, key: "spring", status: "active", nodes: updatedNodes }],
    ["POST", `${base}/${automationId}/preview`, {}, { node_key: "email", language: "en" }],
    ["POST", `${base}/${automationId}/test`, {}, { id: testId, node_key: "email", language: "en" }],
    ["POST", `${base}/${automationId}/run`, {}, { input: {} }],
    ["GET", `${base}/runs/${runId}`, {}, null],
    ["POST", `${base}/runs/${runId}/cancel`, {}, null],
    ["DELETE", `${base}/${automationId}`, { expected_updated_at: "5" }, null],
  ]);
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "spring", key: "spring", type: "identity_batch", status: "active", nodes }), TypeError);
  await assert.rejects(async () => api.test({ space_id: SPACE_ID, automation_id: automationId, id: "test-1", node_key: "email", language: "en" }), {
    name: "TypeError",
    message: "The test message id must be a canonical UUID v4 picked by the app",
  });
  assert.equal(calls.length, 9);
});

test("sales channels are created under the app-picked id with their markets and edited by version", async (context) => {
  const channelId = "8d3f1b75-2a46-4c09-b7e2-5f9a1c3d6e40";
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : { id: channelId });
  const api = arky().space.salesChannel;
  await api.create({ space_id: SPACE_ID, id: channelId, key: "web", market_ids: ["market"], status: { type: "active" } });
  await api.update({ space_id: SPACE_ID, id: channelId, expected_updated_at: 2, market_ids: [], status: { type: "archived" } });
  await api.delete({ space_id: SPACE_ID, id: channelId, expected_updated_at: 3 });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${SPACE_ID}/sales-channels`, {}, { id: channelId, key: "web", market_ids: ["market"], status: { type: "active" } }],
    ["PUT", `/v1/spaces/${SPACE_ID}/sales-channels/${channelId}`, {}, { expected_updated_at: 2, market_ids: [], status: { type: "archived" } }],
    ["DELETE", `/v1/spaces/${SPACE_ID}/sales-channels/${channelId}`, { expected_updated_at: "3" }, null],
  ]);
  await assert.rejects(async () => api.create({ space_id: SPACE_ID, id: "web", key: "web", market_ids: [], status: { type: "active" } }), TypeError);
  assert.equal(calls.length, 3);
});

test("a sales channel delete that finds no channel, deleted or another space's, rejects with the Server's 404", async (context) => {
  const channelId = "8d3f1b75-2a46-4c09-b7e2-5f9a1c3d6e40";
  const calls = recordFetch(context, () => errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  await assert.rejects(
    arky().space.salesChannel.delete({ space_id: SPACE_ID, id: channelId, expected_updated_at: 3 }),
    (error) => error.statusCode === 404 && error.code === "GENERAL.NOT_FOUND",
  );
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["DELETE", `/v1/spaces/${SPACE_ID}/sales-channels/${channelId}`, { expected_updated_at: "3" }],
  ]);
});

test("a signed-in identity proves a new phone with a code and removes a channel at the shared auth routes", async (context) => {
  const session = serverSession(ids.member, ids.session, { type: "email", email: "staff@example.test" });
  const me = userRecord(ids.member);
  const calls = recordFetch(context, (call) => {
    if (call.path.endsWith("/auth/verify")) return { type: "signed_in", token: authToken(ids.member, call.body.session_id) };
    if (call.path === "/v1/identities/me") return me;
    if (call.path === "/v1/auth/channels/code") return { channel: { type: "phone", number: "+38761222333" }, code_expires_at: 1_900_000_000_000 };
    return session;
  });
  const signedIn = createArky({ apiUrl: API });
  await signedIn.auth.verify({ space_id: ids.space, session_id: ids.session, code: "123456" });
  const api = signedIn.auth.channel;
  assert.deepEqual(await api.requestCode({ channel: { type: "phone", number: "+38761222333", language: "bs" } }), {
    channel: { type: "phone", number: "+38761222333" },
    code_expires_at: 1_900_000_000_000,
  });
  assert.deepEqual(await api.verify({ channel: { type: "phone", number: "+38761222333" }, code: "123456" }), me);
  assert.deepEqual(await api.remove({ channel: { type: "phone", number: "+38761222333" } }), me);
  const channelCalls = calls.filter((call) => call.path.startsWith("/v1/auth/channels/"));
  assert.deepEqual(channelCalls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", "/v1/auth/channels/code", {}, { channel: { type: "phone", number: "+38761222333", language: "bs" } }],
    ["POST", "/v1/auth/channels/verify", {}, { channel: { type: "phone", number: "+38761222333" }, code: "123456" }],
    ["POST", "/v1/auth/channels/remove", {}, { channel: { type: "phone", number: "+38761222333" } }],
  ]);
  assert.ok(channelCalls.every((call) => call.headers.get("authorization") === `Bearer ${accessToken}`));
});

test("entity identities.find posts flat filters directly to /v1/spaces/{space_id}/identities/query with no context envelope", async (context) => {
  const page = { items: [], cursor: null };
  const calls = recordFetch(context, () => page);
  assert.deepEqual(
    await arky().identities.find({ space_id: ids.network, index: "identities", query: "ana", limit: 20 }),
    page,
  );
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["POST", `/v1/spaces/${ids.network}/identities/query`, {}, { index: "identities", query: "ana", limit: 20 }],
  ]);
});

test("a network type change targets the selected space and uses its observed version", async (context) => {
  const network = { id: ids.network, type: { type: "hybrid_network" } };
  const calls = recordFetch(context, () => network);
  const update = { type: "hybrid_network", expected_updated_at: 1_800_000_000_000 };
  assert.deepEqual(await arky().space.networks.changeType({ space_id: ids.network, ...update }), network);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["PUT", `/v1/network-spaces/${ids.network}/type`, update],
  ]);
});

test("a desk recovery starts under the app's recovery id with its action and the channel the code goes to", async (context) => {
  const recoveryId = "3c7e1a95-4b28-4d6f-9a03-8e5b2c7d1f46";
  const started = { recovery_id: recoveryId, session_id: ids.session, code_expires_at: 1_900_000_000_000 };
  const channel = { type: "phone", number: "+38761222333", language: "bs" };
  const calls = recordFetch(context, () => started);
  const identity = arky().identities;
  assert.deepEqual(
    await identity.startRecovery({ space_id: ids.space, identity_id: ids.user, session_id: ids.session, action: { type: "reset_pin" }, channel }),
    started,
  );
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/spaces/${ids.space}/identities/${ids.user}/recovery`, { session_id: ids.session, action: { type: "reset_pin" }, channel }],
  ]);
  await assert.rejects(
    async () => identity.startRecovery({ space_id: ids.space, identity_id: ids.user, session_id: "recovery", action: { type: "reset_pin" }, channel }),
    TypeError,
  );
  assert.equal(calls.length, 1);
});

test("a wrong or spent channel code is refused with the Server's code", async (context) => {
  const codes = ["SIGN_IN.CODE_INVALID", "SIGN_IN.ATTEMPTS_EXHAUSTED", "IDENTITY_CHANNEL.LIMIT"];
  let index = 0;
  recordFetch(context, () => errorResponse(409, codes[index], "Refused"));
  for (; index < codes.length; index += 1) {
    await assert.rejects(async () => arky().auth.channel.verify({ channel: { type: "phone", number: "+38761222333" }, code: "000000" }), (error) => {
      assert.equal(error.code, codes[index]);
      return true;
    });
  }
});

test("platform currencies, events, identity blocks, access byKey, and caller space grants use unified routes", async (context) => {
  const identityId = "2f6a9c13-8b47-4d05-a1e8-7c3b0d5f9e26";
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/platform/currencies") return ["eur"];
    if (call.path === "/v1/platform/events") return [];
    if (call.path === "/v1/identities/me/spaces") return [ids.space];
    if (call.path.includes("/access/by-key/")) return { id: ids.access, space_id: ids.space, key: "owner-indexes", conditions: [], rules: [], created_at: 1, updated_at: 1 };
    if (call.path.endsWith("/space-grants/me")) return null;
    return { identity_id: identityId, type: { type: "person", status: { type: "active" } }, updated_at: 1 };
  });
  const instance = arky();
  const platform = instance.platform;
  assert.deepEqual(await platform.findCurrencies(), ["eur"]);
  assert.deepEqual(await platform.findWebhookEvents(), []);
  assert.deepEqual(await instance.me.getSpaceIds(), [ids.space]);
  await instance.access.getByKey({ space_id: ids.space, key: "owner-indexes" });
  assert.equal(await instance.space.grants.getOwn({ space_id: ids.space }), null);
  await platform.identity.suspend({ identity_id: identityId, reason: "Shared login" });
  await platform.identity.getStatus({ identity_id: identityId });
  await platform.identity.unsuspend({ identity_id: identityId });
  assert.deepEqual(calls.map(({ method, path, query, body }) => [method, path, query, body]), [
    ["GET", "/v1/platform/currencies", {}, null],
    ["GET", "/v1/platform/events", {}, null],
    ["GET", "/v1/identities/me/spaces", {}, null],
    ["GET", `/v1/spaces/${ids.space}/access/by-key/owner-indexes`, {}, null],
    ["GET", `/v1/spaces/${ids.space}/space-grants/me`, {}, null],
    ["POST", `/v1/identities/${identityId}/suspend`, {}, { reason: "Shared login" }],
    ["GET", `/v1/identities/${identityId}/status`, {}, null],
    ["POST", `/v1/identities/${identityId}/unsuspend`, {}, null],
  ]);
  await assert.rejects(async () => platform.identity.suspend({ identity_id: "member", reason: "x" }), TypeError);
  assert.equal(calls.length, 8);
});
