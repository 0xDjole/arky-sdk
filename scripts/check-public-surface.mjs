#!/usr/bin/env node

import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const sourceDir = resolve(root, "src");

const removedIdentifiers = [
  "AccountApiToken",
  "StorefrontKey",
  "CustomerEmail",
  "EmailDomain",
  "createStorefrontKeyApi",
  "createMessageDeliveryApi",
  "Campaign",
  "CampaignStatus",
  "CampaignEnrollment",
  "CampaignMessage",
  "createCampaignApi",
  "Mailbox",
  "MailboxProvider",
  "createMailboxApi",
  "Automation",
  "AutomationRun",
  "createAutomationApi",
  "LeadResearch",
  "createLeadResearchApi",
  "SocialConnection",
  "SocialPost",
  "SocialMessage",
  "createSocialApi",
  "MarketZone",
  "createMarketZoneApi",
  "MarketPaymentOption",
  "createMarketPaymentOptionApi",
  "TaxRuleStatus",
  "createTaxRuleApi",
  "ShippingRateStatus",
  "createShippingRateApi",
  "createPaymentTermsApi",
  "CustomerIdentity",
  "StorefrontCustomerIdentity",
  "OrderBooking",
  "OrderCancellationDecision",
  "PaymentCapture",
  "PaymentDispute",
  "PaymentRefund",
  "createRefundApi",
  "createPaymentDisputeApi",
  "ProviderNotification",
  "SupportAgent",
  "SupportAgentDefinition",
  "SubscriptionChange",
  "DigitalProduct",
  "StorefrontDigitalProduct",
  "createDigitalApi",
  "StoreCommerce",
  "StoreCustomerWorkspace",
  "FirstOrderTerms",
  "ReferenceIndexEntry",
  "OrderCheckoutResult",
  "CheckoutQuote",
  "captureEmail",
  "requireRequestId",
  "createSubscriptionApi",
  "createSubscriptionPlanApi",
  "createSubscriptionOfferingApi",
  "SubscriptionPlan",
  "SubscriptionOffering",
  "SubscriptionRevision",
  "addSubscriptionPlan",
  "EmailSender",
  "createEmailSenderApi",
  "createNetworkIdentity",
  "NetworkIdentityClient",
  "createNetworkApi",
  "createNetworkCategoryApi",
  "createTenantNetworkCategoryApi",
  "createNetworkMessageRuleApi",
  "createNetworkBookingResourceApi",
  "createNetworkDelegatesApi",
  "createNetworkRoleOfTenantApi",
  "createTenantOpenApi",
  "createDigitalAssetApi",
  "NetworkPlan",
  "NetworkProvider",
  "NetworkAdminPermission",
  "NetworkRole",
  "NetworkTenantAddresses",
  "TenantNetworkLogin",
  "TenantSubscription",
  "TenantPlanCharge",
  "DigitalAsset",
  "MediaVisibility",
  "ProviderLogin",
  "RoleScope",
  "StopNotificationParams",
  "createOutgoingWebhookApi",
  "createWebhookApi",
  "createEmailTemplateApi",
  "createNotificationApi",
  "EmailTemplate",
  "IncomingWebhook",
  "createIncomingWebhookApi",
  "PackageMemberRevision",
  "PackageMemberRevisionSelf",
  "package_member_revision_id",
  "withdrawRevision",
  "findRevisions",
  "NetworkUserEmailTexts",
  "NetworkUserSmsTexts",
  "ReplaceNetworkEmailUserTextsParams",
  "ReplaceNetworkSmsUserTextsParams",
  "sign_in_subject",
  "user_texts",
  "networkSmsPost",
  "FindNetworkSmsPostsParams",
  "usersRole",
  "UsersRole",
  "TenantAgreement",
  "default_location_id",
  "SupportChannel",
  "SupportAutoReply",
  "StorefrontClientRegistration",
  "createStorefrontClientApi",
  "Payer",
  "PayerBranches",
  "CompanyLocationReach",
  "AllowedPaymentOptions",
  "FulfillmentTiming",
  "InventoryItemEditableStatus",
  "FulfillmentRecipient",
  "RevenueByCurrencyData",
  "completeBookingItem",
  "createPriceApi",
  "FindPricesParams",
  "GetPriceParams",
  "CreatePriceParams",
  "UpdatePriceParams",
  "DeletePriceParams",
  "PriceBatchOperation",
  "BatchPricesParams",
  "ManualPrice",
  "ManualPriceInput",
  "ProductOption",
  "ProductVariantOption",
  "OrderVariantOption",
  "FindStorefrontProductsParams",
  "FindStorefrontProductVariantsParams",
  "FindStorefrontBookingServicesParams",
  "FindStorefrontBookingOfferingsParams",
  "StorefrontCartProductLineItemInput",
  "StorefrontCartBookingLineItemInput",
  "StorefrontCartLineItemInput",
  "price_override",
  "options_valid",
  "loadMoreOfferings",
  "TimedEmail",
  "AlertEmail",
  "EmailAddressSending",
  "EmailAddressReceiving",
  "EmailAddressReceivingInput",
  "EmailAddressStatus",
  "EmailAddressType",
  "EmailAddressInputType",
  "UpdateEmailAddressParams",
  "ChangeEmailAddressStatusParams",
  "BROADCAST_FIELDS",
  "BroadcastField",
  "BROADCAST_BLOCK_FIELD_PREFIXES",
  "BroadcastBlockField",
  "ConversationStatus",
  "ConversationStatusName",
  "SelectConversationSendingAddressParams",
  "AssignFormSubmissionParams",
  "SetFormSubmissionCompanyParams",
  "assignSubmission",
  "setSubmissionCompany",
  "selectSendingAddress",
  "CreateStripeWebhookParams",
  "RotateStripeWebhookSecretParams",
  "createWebhook",
  "rotateWebhookSecret",
  "not_created",
  "endpoint_url",
  "webhook_api_version",
  "StorefrontCancelOrderProductItemParams",
  "FulfillmentOrder",
  "FulfillmentAction",
  "FulfillmentJobAction",
  "RentalAction",
  "ReturnAction",
  "OrderPromotionCode",
  "combinable",
  "expected_level_updated_at",
  "files_too_large",
  "sameCartScope",
  "appendQueryString",
  "simulator_url",
  "_secret_emulator",
  "PackageChoiceFilter",
  "PackageMatchingPrice",
  "matching_price",
  "repairing",
  "sole_price_id",
  "choice_count",
  "PackageTerm",
  "PackageCard",
  "PackageItemCard",
  "packageCard",
  "package_card",
  "CartAccessProductPreview",
  "PreviewCartAccessProductParams",
  "StorefrontPreviewCartAccessProductParams",
  "previewAccessProduct",
  "purchase_limit_exceeded",
  "getMemberPrices",
  "findLimits",
  "previewMemberPrice",
  "PackageMemberLimitUsage",
  "PackageMemberMemberPricesPage",
  "PackageMemberMemberPricesGrant",
  "PackageMemberMemberPricesSource",
  "GetPackageMemberMemberPricesParams",
  "StorefrontGetPackageMemberMemberPricesParams",
  "MemberPriceLimitAvailability",
  "QuoteMemberPrices",
  "QuoteMemberPriceLimit",
  "CartMemberPricePreview",
  "PreviewCartMemberPriceParams",
  "StorefrontPreviewCartMemberPriceParams",
  "MemberPriceGrantRef",
  "OrderMemberPricesLineItem",
  "orderMemberPricesItems",
  "CartProductPurchase",
  "copyCartProductPurchase",
  "PackageLimit",
  "PackageLimitPeriod",
  "PackageLimitRestoration",
  "get_member_prices",
  "member_prices",
  "member_price",
  "existing_member_price",
  "same_cart_member_price",
  "assigned_member_price",
  "limit_exceeded",
  "PackageTaxPolicy",
  "PackageTaxPolicyInput",
  "PackageTaxPolicyType",
  "PackageTaxGroup",
  "PackageTaxGroupQuantity",
  "OrderTaxGroup",
  "OrderTaxGroupSource",
  "tax_policies",
  "tax_groups",
  "group_share",
  "tax_policy_mismatch",
  "continue_without_term",
  "counts_as",
  "PackageMinimumVariant",
  "PackageOfferingStatus",
  "different_bases",
  "PackageMemberTermsSource",
  "PackageMemberSelfTermsSource",
  "source_revision_id",
  "amend_terms",
  "ExperimentEligibility",
  "ExperimentAssignment",
  "StoreUsage",
  "BookingCapacityClaim",
  "BookingResourceCapacityDay",
  "CheckoutPayment",
  "CalendarDateRange",
  "CartLineItemType",
  "TypedCustomerActionKey",
  "FindOrderNotesParams",
  "CreateOrderNoteParams",
  "UpdateOrderNoteParams",
  "DeleteOrderNoteParams",
  "FindCustomerNotesParams",
  "CreateCustomerNoteParams",
  "UpdateCustomerNoteParams",
  "DeleteCustomerNoteParams",
  "FindCompanyNotesParams",
  "CreateCompanyNoteParams",
  "UpdateCompanyNoteParams",
  "DeleteCompanyNoteParams",
  "FindFormSubmissionNotesParams",
  "CreateFormSubmissionNoteParams",
  "UpdateFormSubmissionNoteParams",
  "DeleteFormSubmissionNoteParams",
  "FindConversationNotesParams",
  "CreateConversationNoteParams",
  "UpdateConversationNoteParams",
  "DeleteConversationNoteParams",
  "StorefrontCountryState",
  "StorefrontCountry",
  "StorefrontGetCountryParams",
  "CustomerSessionInternal",
  "ArkyStoreContext",
  "ImportCustomerFieldError",
  "rows_valid",
  "rows_invalid",
  "customers_updated",
  "ApiKeyType",
  "secretKey",
  "OrderInvoice",
  "OrderInvoiceType",
  "AddOrderInvoiceParams",
  "DeleteOrderInvoiceParams",
  "addInvoice",
  "deleteInvoice",
  "createManual",
  "recordCollection",
  "voidCollection",
  "RecordedCollection",
  "CollectionMethod",
  "ManualPayment",
  "ManualRequest",
  "CreateInvoiceParams",
  "DeleteInvoiceParams",
  "InvoiceLines",
  "getLines",
  "StorefrontInvoice",
  "makeDue",
  "MakeDueFiscalReceiptsParams",
  "status_revision",
  "SupportAccess",
  "SupportAccessStatus",
  "createSupportAccessApi",
  "OpenSupportAccessParams",
  "FindOwnSupportAccessesParams",
  "FindSupportAccessesParams",
  "GetSupportAccessParams",
  "EndSupportAccessParams",
  "AccountAccess",
  "CustomerLogin",
  "CustomerLoginType",
  "CustomerLoginStatus",
  "CustomerLoginContact",
  "CustomerLoginAddress",
  "StorefrontCustomerLogin",
  "StorefrontCustomerLoginType",
  "CustomerLoginSummary",
  "CustomerLoginSummaryAddress",
  "CreateOwnLoginParams",
  "UpdateOwnLoginParams",
  "DeleteOwnLoginParams",
  "VerifyNewLoginParams",
  "OwnLoginParams",
  "FindCustomerLoginsParams",
  "CreateCustomerLoginParams",
  "UpdateCustomerLoginParams",
  "DeleteCustomerLoginParams",
  "InviteCustomerLoginParams",
  "CustomerLoginInviteSent",
  "verifyNewLogin",
  "createLogin",
  "inviteLogin",
  "logged_in",
  "login_id",
  "FbihPrinterDocument",
  "CroatiaDocument",
  "done_by_hand",
  "issued_by_hand",
  "by_hand",
  "invoice_request",
  "RecordedRefundReceipt",
  "StorefrontRefundReceipt",
  "InventoryUnitWriteOffSource",
  "alert_recipients",
  "RentalActor",
  "PackageMemberRevisionChange",
  "PackageMemberSelfRevisionChange",
  "REQUEST_FAILED",
  "requestId",
  "transferOwnership",
  "TransferStoreOwnershipParams",
  "StoreDefaultLocation",
  "email_authenticated",
  "tool_ids",
  "email_templates",
  "customers_by_type",
  "fiscal_device_daily_report_missed_alert",
  "result_shared",
  "result_shared_email",
  "result_shared_sms",
  "staff_outcome_disagrees",
  "PackageMemberAcceptedTermsInput",
  "StorePermission",
  "StorePermissionAccess",
  "LocationReach",
  "StoreLocationReach",
  "CollectionScope",
  "FormScope",
  "CustomerScope",
  "BookingResourceScope",
  "BookingServiceScope",
  "PhoneNumberScope",
  "own_locations",
  "CompanyMembershipScope",
  "CompanyMembershipGrant",
  "CompanyAccessGrant",
  "UpdateStoreMemberLocationsParams",
  "updateLocations",
  "hasStorePermission",
  "storePermissionReach",
  "storeLocationReadReach",
  "public_collections",
  "private_collections",
  "private_forms",
  "customer_entries",
  "SharedEntryType",
  "NoteEntryType",
  "EntryOwner",
  "StorefrontSharedEntry",
  "FindSharedEntriesParams",
  "GetSharedEntryParams",
  "SharedEntryFileLinkParams",
  "sharedEntries",
  "createSharedEntriesApi",
  "private_store",
  "private_customer",
  "private_company",
  "private_order",
  "private_conversation",
  "private_form_submission",
  "note_customer",
  "note_company",
  "note_order",
  "note_conversation",
  "note_form_submission",
  "note_form_submission_stage_change",
  "AssistantAction",
  "propose",
  "WithheldTenantPermission",
  "tenantAccessWithheld",
  "tenantPermissionNeedsSecondFactor",
  "PrivateCollection",
  "PrivateEntry",
  "privateCollection",
  "privateEntry",
  "userEntries",
  "UserLink",
  "OwnLinkRemoved",
  "removeLink",
  "LinkedTenant",
  "FormType",
  "user_own_entries",
  "TenantMemberUser",
  "NetworkMemberUser",
  "PermissionIds",
  "PermissionUsers",
  "SupportFlow",
  "SupportAssistant",
  "SupportEntry",
  "SupportStep",
  "SupportStepType",
  "AssistantPlaceOfSale",
  "CreateSupportFlowParams",
  "UpdateSupportFlowParams",
  "GetSupportFlowParams",
  "DeleteSupportFlowParams",
  "FindSupportFlowsParams",
  "CreateSupportAssistantParams",
  "UpdateSupportAssistantParams",
  "GetSupportAssistantParams",
  "DeleteSupportAssistantParams",
  "FindSupportAssistantsParams",
  "MediaLibraryType",
  "flow_key",
  "flow_id",
  "CompanyRole",
  "CompanyPermission",
  "CompanyPermissionTypeName",
  "createCompanyRoleApi",
  "PermissionCompanyLocationFilter",
  "PermissionCompanyScopeFilter",
  "PermissionTenantRoleFilter",
  "PermissionParentRoleFilter",
  "CreateCompanyRoleParams",
  "UpdateCompanyRoleParams",
  "DeleteCompanyRoleParams",
  "FindCompanyRolesParams",
  "ClientFindCompanyRolesParams",
  "Block",
  "BlockSchema",
  "BlockQuery",
  "CategoryEntry",
  "CategoryField",
  "CategorySchema",
  "FormSubmission",
  "getEntryBySlug",
  "ModelTokensMonth",
  "model_tokens_month",
  "TenantTarget",
  "InboxHandler",
  "AgentType",
  "createFormsApi",
  "RecordNoteApi",
  "BookingNoticeEvent",
  "WipedCall",
  "PhoneMessage",
  "buildFormAnswers",
  "formValuesFromAnswers",
  "PrivateMediaContent",
  "PublicMediaContent",
];

const removedIdentifierPattern = new RegExp(`\\b(?:${removedIdentifiers.join("|")})\\b`, "g");
const inventedIdPattern = /\b(?:randomUUID|uuidv4|nanoid)\s*\(/g;

function listTypeScriptFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) files.push(...listTypeScriptFiles(path));
    else if (entry.endsWith(".ts")) files.push(path);
  }
  return files;
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, " ")).replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

function lineNumberAt(source, offset) {
  return source.slice(0, offset).split("\n").length;
}

let failures = 0;

function report(file, source, offset, message) {
  console.error(`${relative(root, file)}:${lineNumberAt(source, offset)}: ${message}`);
  failures++;
}

for (const file of listTypeScriptFiles(sourceDir)) {
  const source = stripComments(readFileSync(file, "utf8"));
  for (const match of source.matchAll(removedIdentifierPattern)) {
    report(file, source, match.index ?? 0, `${match[0]} belongs to a record or call the plan deleted`);
  }
  for (const match of source.matchAll(inventedIdPattern)) {
    report(file, source, match.index ?? 0, "the SDK never invents ids; the app picks them");
  }
}

const reactDir = resolve(sourceDir, "react");
const frameworkImportPattern =
  /\bfrom\s+["'](?:react|react-dom|@tanstack)(?:\/[^"']*)?["']|\bimport\(\s*["'](?:react|react-dom|@tanstack)(?:\/[^"']*)?["']|\bfrom\s+["'](?:\.{1,2}\/)+react(?:\/[^"']*)?["']/g;
for (const file of listTypeScriptFiles(sourceDir)) {
  if (file.startsWith(`${reactDir}/`)) continue;
  const source = stripComments(readFileSync(file, "utf8"));
  for (const match of source.matchAll(frameworkImportPattern)) {
    report(file, source, match.index ?? 0, "the core SDK stays framework-free; React and TanStack Query live only in arky-sdk/react");
  }
}

function read(path) {
  const file = resolve(sourceDir, path);
  return { file, source: readFileSync(file, "utf8") };
}

function requirePattern(path, pattern, message) {
  const { file, source } = read(path);
  if (!pattern.test(source)) report(file, source, 0, message);
}

function forbidPattern(path, pattern, message) {
  const { file, source } = read(path);
  const match = source.match(pattern);
  if (match) report(file, source, match.index ?? 0, message);
}

requirePattern("api/notification.ts", /export const createOutgoingMessageApi\b/, "outgoing message history has its own surface");
requirePattern("api/notification.ts", /export const createTenantMessageRuleApi\b/, "message rules replace notifications, email templates and webhooks");
requirePattern("api/tenantProvider.ts", /export const createTenantProviderApi\b/, "a tenant's Resend login exposes live domain discovery");
requirePattern("api/notification.ts", /export const createEmailAddressApi\b/, "email addresses replace email senders and support channels");
requirePattern("api/broadcast.ts", /export const createBroadcastApi\b/, "broadcasts replace campaigns");
requirePattern("api/support.ts", /"inboxes"/, "inboxes, agents, and conversations replace support desks and assistants");
requirePattern("api/payment.ts", /"provider-events"/, "provider events have a dedicated history");
requirePattern("api/identityMe.ts", /\$\{mePath\}\/tenants/, "authenticated accounts list their tenant memberships");
forbidPattern("services/createHttpClient.ts", /X-Arky-(?:Tenant-Id|Sales-Channel-Id|Locale|Market)/i, "requests pass tenant and commerce context via URL paths and parameters, never routing headers");
forbidPattern("index.ts", /X-Arky-(?:Tenant-Id|Sales-Channel-Id|Locale|Market)/i, "the client never injects routing headers");
for (const file of listTypeScriptFiles(sourceDir)) {
  const source = stripComments(readFileSync(file, "utf8"));
  const headerMatch = source.match(/["']X-Arky-(?:Tenant-Id|Sales-Channel-Id|Locale|Market)["']/i);
  if (headerMatch) report(file, source, headerMatch.index ?? 0, "the SDK never sends x-arky routing headers");
  const routeMatch = source.match(/\/v1\/storefront\//);
  if (routeMatch) report(file, source, routeMatch.index ?? 0, "client routes live under /v1/client, never /v1/storefront");
}
requirePattern("api/client.ts", /export interface RequestSignInCodeRequest\s*\{\s*tenant_id:\s*string;\s*session_id:\s*string;\s*channel:\s*ChallengeChannel;\s*sms_only\?:\s*boolean;\s*\}/,
  "a sign-in code request names the tenant, the app's session id, the email or phone channel and whether a phone code goes by SMS only");
requirePattern("api/client.ts", /`\$\{authBase\(params\.tenant_id\)\}\/code`,\s*\{\s*session_id:\s*requireId\(params\.session_id, "sign-in session"\),\s*channel:\s*params\.channel,\s*sms_only:\s*params\.sms_only\s*\}/,
  "a sign-in code request posts the app's session id, the channel and the SMS-only choice to the tenant's auth route");
forbidPattern("api/client.ts", /\bbot_check_token\b/, "user sign-in uses the server's request admission without a bot-check field");
forbidPattern("types/market.ts", /export interface CreateStorefrontKeyParams\s*\{[^}]*publishable_key/,
  "Arky generates the publishable key; the create carries none");
requirePattern("api/order.ts", /resend-receipt`,\s*\{\s*id:\s*params\.id,\s*expected_updated_at:\s*params\.expected_updated_at\s*\}/, "a receipt resend posts the app's id and exact retained Order version");
forbidPattern("types/tenantRole.ts", /"contact"/, "tenant permissions use \"email\"");
requirePattern("api/tenant.ts", /tenantPath\(params\.tenant_id, "usage"\)/, "the owner's billing screen reads the tenant's usage");
requirePattern("api/order.ts", /attended: "attend"/, "staff mark a booking attended through its attend route");
requirePattern("api/fulfillment.ts", /\/cash-collections`/, "a pickup clerk records collected cash on the fulfillment job");
requirePattern("api/client.ts", /clientTenantPath\(params\.tenant_id, "identities\/me\/contacts\/unsubscribe"\),\s*\{\s*address:\s*params\.channel\s*\}/, "a user unsubscribes one of their own channels on the client by its address");
requirePattern("services/clientSessions.ts", /\{ type: "parent"; session_id: string; identity_id: string; identity: OwnIdentity \| null \}/, "a client carrying its parent tenant's sign-in keeps the session's identity, never its tokens");
requirePattern("index.ts", /parentSession\?: ParentSession;/, "a Standard tenant's client carries its Network tenant's sign-in through parentSession");
requirePattern("api/networkTenant.ts", /"\/v1\/network-tenants"/, "platform admins make and list Network tenants at /v1/network-tenants");
for (const file of listTypeScriptFiles(sourceDir)) {
  const source = stripComments(readFileSync(file, "utf8"));
  const match = source.match(/\/v1\/networks\//);
  if (match) report(file, source, match.index ?? 0, "Domain 7 has no /v1/networks routes; a Network tenant uses /v1/tenants/{id}/...");
}
requirePattern("api/client.ts", /clientTenantRecordPath\(params\.tenant_id, "promotions", params\.id\)/, "a client reads a promotion's key and blocks by id");
requirePattern("api/tenantProvider.ts", /replaceResendKey\(/, "a tenant replaces its Resend key on the same provider");
requirePattern("api/support.ts", /\/chat-visibility`/, "staff show or hide a received email in the chat");
requirePattern("api/return.ts", /\/execute`/, "return actions post to the return's execute route");
requirePattern("api/fulfillment.ts", /\$\{jobPath\(params\.tenant_id, params\.fulfillment_job_id\)\}\/execute`/, "fulfillment job commands post to the job's execute route");
requirePattern("api/fulfillment.ts", /\$\{fulfillmentPath\(params\.tenant_id, params\.fulfillment_id\)\}\/execute`/, "fulfillment commands post to the fulfillment's execute route");
requirePattern("api/rental.ts", /"rentals", params\.id\)\}\/execute`/, "rental commands post to the rental's execute route");
requirePattern("api/tenantProvider.ts", /stripePath\(params\.tenant_id, params\.id, "webhook-secret"\)/, "a Stripe login saves the webhook signing secret the merchant pasted");
requirePattern("api/tenantProvider.ts", /stripePath\(params\.tenant_id, params\.id, "setup"\)/, "staff check a Stripe login's webhook setup");
requirePattern("api/tenantProvider.ts", /\/monri\/\$\{segment\(params\.id\)\}\/replace-merchant-key`/, "a Monri login takes a new merchant key");
requirePattern("api/tenantProvider.ts", /resendPath\(params\.tenant_id, params\.id, "setup"\)/, "staff check a Resend connection's webhook setup");
requirePattern("api/tenantProvider.ts", /"tenant-providers\/arky-stripe"/, "a test tenant connects ArkyStripe with a keyless call");
requirePattern("api/tenantProvider.ts", /"tenant-providers\/arky-monri"/, "a test tenant connects ArkyMonri with a keyless call");
requirePattern("api/paymentOption.ts", /provider_id: params\.provider_id/, "a card payment option names the tenant provider it charges through");
requirePattern("api/tenantProvider.ts", /"tenant-providers\/arky-resend"/, "a test tenant connects ArkyResend with a keyless call");
requirePattern("paymentSimulator.ts", /\$\{runsOn\.api_url\}\/v1\/simulator\/payments/, "simulatePayment posts to the address the payment's own answer names");
forbidPattern("paymentSimulator.ts", /127\.0\.0\.1|localhost/, "simulatePayment works against any Arky, never only a local one");
requirePattern("api/payment.ts", /\/refunds\/made`/, "staff record a refund already made in Monri's back office");
requirePattern("api/cart.ts", /"offer\/quote"/, "staff read an offer's quote before making it");
requirePattern("api/content.ts", /"collections", params\.id\)\}\/cleanup`/, "staff follow a deleting collection's cleanup");
requirePattern("api/broadcast.ts", /"\/v1\/broadcasts\/unsubscribe"/, "a tenant's own unsubscribe page posts the token through the SDK");
requirePattern("index.ts", /broadcast: createClientBroadcastApi\(publicHttpClient\)/, "broadcast unsubscribe uses the public client without a user session");
requirePattern("api/company.ts", /export function createClientCompanyApi\b/, "company members manage their company from the client");
requirePattern("api/company.ts", /findRoles\b[\s\S]*companies\/\$\{segment\(id\)\}\/roles/, "company members list assignable tenant Company roles via /v1/client/tenants/{tenant_id}/companies/{id}/roles");
forbidPattern("api/company.ts", /company-roles/, "company-roles endpoint is deleted; tenant Role carries unified Company* permissions");
requirePattern("api/client.ts", /companies: createClientCompanyApi\(/, "client company calls answer the member copies without fields");
forbidPattern("api/client.ts", /orders\/\$\{segment\(params\.order_id\)\}\/product-items/, "users cancel booking items only; staff cancel product items");
requirePattern("api/return.ts", /\/credit`/, "a received return is credited through its own route");
requirePattern("api/payment.ts", /\/resolve-charge`/, "a team member settles an unknown Monri card charge");
requirePattern("api/media.ts", /isDefiniteRefusal\(error\)/, "a refused upload releases the saved media create");
requirePattern("services/createHttpClient.ts", /payload\.validation_errors/, "the Server sends validation_errors in snake_case");
requirePattern("services/cartSelection.ts", /target_cart_id/, "a signed-in user's cart selection follows the merged guest cart");
requirePattern("api/client.ts", /recordSignInMerge\(/, "verify records the sign-in so the cart selection can follow the merged guest cart");
requirePattern("api/client.ts", /\.reorder\(rest, options\)/, "a reordered cart becomes the cart selection, as a created one does");
requirePattern("types/package.ts", /export interface ClientPackage \{[^}]*\bitems: ClientPackageItemTerms\[\];/, "a client package read lists its automatic items");
forbidPattern("types/package.ts", /export type ClientPackageItemTermsType =(?:(?!\n\nexport )[\s\S])*\ballocation_weight\b/, "a client package read hides allocation_weight");
requirePattern("types/packageMember.ts", /export interface SwitchPackageMemberParams extends PackageMemberActionParams \{[^}]*\bprice: PackagePriceRef;/, "a package switch names the exact price reference it is priced from");
forbidPattern("types/packageMember.ts", /export interface SwitchPackageMemberParams extends PackageMemberActionParams \{[^}]*\brentals\b/, "rentals move by one rule when the new terms start; a switch names none");
requirePattern("types/package.ts", /export interface ClientPrice \{\s*package_id: string;\s*package_item_id: string;\s*price_id: string;/, "a client price carries the full reference a cart line names");
requirePattern("types/cart.ts", /export interface CartProductLineItem \{[^}]*\bprice: PackagePriceRef;/, "a product cart line names its exact price, as booking and package lines do");
requirePattern("types/cart.ts", /export interface CartProductLineItemInput \{[^}]*\bprice: PackagePriceRef;/, "a new product cart line names its exact price");
requirePattern("services/cartSelection.ts", /export function cartScopeKey\(scope: ClientCurrentCartParams, market: string \| null\)/, "a cart scope is one buyer, package and market");
requirePattern("services/freeJoin.ts", /joined\.items\.length/, "a free sign-up is a never-renewing package with no automatic items");
requirePattern("api/package.ts", /\/prices\/all`/, "one command archives or schedules all of an item's prices");
forbidPattern("api/cart.ts", /(?:member-price|access-product)-preview/, "member prices are ordinary items and promotions; no cart previews them");
forbidPattern("api/client.ts", /(?:member-price|access-product)-preview/, "member prices are ordinary items and promotions; no cart previews them");
forbidPattern("api/packageMember.ts", /\/(?:member-prices|limits)`/, "a package member has no member prices or limits to read");
forbidPattern("types/package.ts", /export interface PackageItemPriceEntry \{[^}]*\bsellable\b/, "a stored price names its choice through its wrapper, never a sellable of its own");
requirePattern("types/package.ts", /export interface PackageItemPrice extends PackageItemPriceEntry \{[^}]*\bsellable: SellableRef;/, "a price answer names its choice as the sellable the Server derives from its wrapper");
requirePattern("types/package.ts", /export interface PackageProductPrice \{\s*variant_id: string;\s*price: PackageItemPriceEntry;\s*\}/, "a product item's price names its variant");
requirePattern("types/package.ts", /export interface PackageBookingPrice \{\s*booking_offering_id: string;\s*price: PackageItemPriceEntry;\s*\}/, "a booking service item's price names its offering");
requirePattern("types/package.ts", /\{ type: "package"; market_id: string; package_id: string; price: PackageItemPriceEntry \}/, "a Package item holds exactly one price");
requirePattern("types/package.ts", /\{ type: "package"; package_id: string; price: PackageItemPriceInput \}/, "a plan is listed together with its one price");
for (const priced of ["PackagePricedItemType", "PackageItemRef", "PackageItemRecordType"]) {
  forbidPattern("types/package.ts", new RegExp(`export type ${priced} =(?:(?!\\n\\nexport )[\\s\\S])*package_offering`), "an offering is a family of plans, never a priced item");
}
forbidPattern("types/package.ts", /export interface PackageAccess \{[^}]*\bupdated_at\b/, "an access row is only created or deleted, so it has no version");
forbidPattern("types/package.ts", /export interface DeletePackageAccessParams \{[^}]*\bexpected_updated_at\b/, "an access row's delete names only its id");
forbidPattern("types/package.ts", /export interface FindPackageAccessesParams \{[^}]*\bsort_field\b/, "access rows list by created_at only");
forbidPattern("types/package.ts", /type: "(?:once|repeating)"/, "deliveries are once_per_period or repeating_in_period");
requirePattern("types/package.ts", /type: "once_per_period"; offset: Days; window: Days/, "a delivery once per period opens one window");
requirePattern("types/package.ts", /type: "repeating_in_period";/, "a delivery repeating in a period opens a window per step");
requirePattern("types/package.ts", /\{ type: "variants"; variant_ids: string\[\] \}/, "a Variants minimum lists variants that count by their measure");
requirePattern("types/package.ts", /export interface PackageItemPriceSummary \{\s*basis: PackageItemPriceBasis;\s*min_amount: number;\s*max_amount: number;\s*price_count: number;\s*\}/, "an item's prices share one basis, so its price summary has one shape");
requirePattern("types/package.ts", /export interface ClientPackage \{[^}]*\bpackage_offering_id: string \| null;/, "a client package names the offering it belongs to");
forbidPattern("types/packageMember.ts", /export interface ClientPackageOffering \{[^}]*\bpackage_item_id\b/, "an offering detail lists the plans the shop sells, not an item");
forbidPattern("types/packageMember.ts", /export interface PackageOffering \{[^}]*\bstatus\b/, "an offering has no status; each plan sells under its own");
forbidPattern("types/packageMember.ts", /export interface PackageMember(?:Self)?AcceptedTerms \{[^}]*\bchoices\b/, "accepted terms keep only the variant each frozen get_product gives");
requirePattern("types/packageMember.ts", /type: "get_product";\s*package_item_id: string;\s*variant_id: string;/, "a frozen get_product holds the one variant the member gets");
forbidPattern("types/order.ts", /export type LineTaxTreatment =(?:(?!\n\nexport )[\s\S])*\b(?:reverse_charge|buyer_exempt)\b/, "a buyer's treatment is a LineTax of its own, never inside an own tax");
requirePattern("types/packageMember.ts", /export interface SwitchPackageMemberParams extends PackageMemberActionParams \{[^}]*\bdeliveries: PackageDeliveryTerms\[\];/, "a renewing move names a delivery for each shipping profile the member's terms don't deliver");
for (const terms of ["PackageMemberAcceptedTerms", "PackageMemberSelfAcceptedTerms", "ClientChangePackageMemberTermsParams"]) {
  requirePattern("types/packageMember.ts", new RegExp(`export interface ${terms}(?: extends [A-Za-z]+)? \\{[^}]*\\bpurchase_order: PurchaseOrder;`), "a member's terms carry the purchase order its renewals use");
}
requirePattern("types/packageMember.ts", /export interface PackageMemberTerms \{[^}]*\bterms: PackageMemberAcceptedTerms;/, "a member's terms hold its accepted terms in full");
requirePattern("types/packageMember.ts", /export interface PackageMemberTermsSelf \{[^}]*\bterms: PackageMemberSelfAcceptedTerms;/, "a buyer's terms hold its accepted terms in full");
requirePattern("types/packageMember.ts", /export type PackageMemberSelfTermsOrigin =\s*\| \{ type: "initial" \}\s*\| \{ type: "own_terms"; previous_terms_id: string \}\s*\| \{ type: "package_change"; previous_terms_id: string \}\s*\| \{ type: "upgrade"; previous_terms_id: string \}\s*\| \{ type: "amend"; previous_terms_id: string \}\s*\| \{ type: "minimum"; previous_terms_id: string \};/, "a buyer's terms origin names what happened as its own type, without the team's reason");
requirePattern("types/packageMember.ts", /export type PackageMemberTermsOrigin =\s*\| \{ type: "initial" \}\s*\| \{ type: "own_terms"; previous_terms_id: string; reason: string \}\s*\| \{ type: "package_change"; previous_terms_id: string; reason: string \}\s*\| \{ type: "upgrade"; previous_terms_id: string; reason: string \}\s*\| \{ type: "amend"; previous_terms_id: string; reason: string \}\s*\| \{ type: "minimum"; previous_terms_id: string; reason: string \};/, "a staff terms origin names what happened as its own type");
requirePattern("api/packageMember.ts", /\/switch-delivery-options\/\$\{segment\(delivery_id\)\}`/, "a client lists the rates a switch's new delivery can take");
requirePattern("types/cart.ts", /\{ type: "package_change_refused"; line_item_id: string; code: string \}/, "a Switch or Amend line's quote names the change's own refusal");
requirePattern("types/cart.ts", /\{ type: "payment_unavailable"; code: string \}/, "a quote names why no payment option can pay its cart");
for (const blocker of ["package_change_refused", "payment_unavailable"]) {
  requirePattern("clientStore/checkoutFlow.ts", new RegExp(`const blockerSteps: Record<QuoteBlocker\\["type"\\], BlockerStep> = \\{[^}]*\\b${blocker}: "cart"`), `${blocker} shows the cart step, where the buyer changes the cart`);
}
requirePattern("clientStore/checkoutFlow.ts", /place_of_sale_required: "details"/, "a missing place of sale shows the details step, where setPlaceOfSale clears it");
requirePattern("types/order.ts", /export type OrderBuyerTax =(?:(?!\n\nexport )[\s\S])*\{ type: "exempt"; reason: string; registrations: OrderTaxRegistration\[\] \}/,"an exempt buyer's Order keeps its Verified registrations, as a standard buyer's does");
forbidPattern("types/payment.ts", /export interface ResendEvent \{[^}]*\btenant_id\b/, "a tenant's Resend post keeps its tenant once, on the post");
forbidPattern("types/fiscalReceipt.ts", /export interface Find[A-Za-z]*FiscalReceipts[A-Za-z]*Params \{[^}]*\border_id\?/, "the receipt list names its Orders as order_ids; the Server refuses order_id");
requirePattern("types/fiscalReceipt.ts", /export interface FiscalReceiptDetail extends FiscalReceipt \{\s*deliverable: boolean;\s*\}/, "every staff receipt answer says whether deliver takes the receipt now");
forbidPattern("types/fiscalReceipt.ts", /export interface FiscalReceipt \{[^}]*\bdeliverable\b/, "the desk agent's claim and recorded payments answer the plain receipt, with no deliverable");
forbidPattern("api/fiscalReceipt.ts", /Promise<(?:PaginatedResponse<)?FiscalReceipt(?:\[\])?>/, "the staff receipt routes answer FiscalReceiptDetail");
requirePattern("types/order.ts", /export interface OrderProductLineItem \{[^}]*\bproduct_id: string \| null;/, "a staff product line names its product, null only for a cancelled line whose variant is gone");
requirePattern("types/order.ts", /export interface OrderRentalUseLineItem \{[^}]*\bproduct_id: string;/, "a staff rental-use line names the product it rents");
requirePattern("types/order.ts", /export interface OrderPackageLineItem \{[^}]*\bpackage: OrderLinePackage;/, "a staff package line carries its package's id, key and fields");
requirePattern("types/order.ts", /export interface ClientOrderPackageLineItem \{[^}]*\bpackage: OrderLinePackage;/, "a buyer's package line carries its package's id, key and fields");
requirePattern("api/content.ts", /records\/by-key\//, "content records are read by key through records/by-key");
requirePattern("api/client.ts", /clientTenantPath\(tenant_id, "records"\)/, "storefront creates records via /v1/client/tenants/{tenant_id}/records");
requirePattern("types/content.ts", /export interface ContentRecord\b/, "records use ContentRecord cleanly without shadowing built-in Record<K, V>");
requirePattern("types/field.ts", /export interface Field\b/, "universal Field and FieldSchema types exist in types/field.ts");
requirePattern("types/support.ts", /export type InboxChannel\b/, "omnichannel InboxChannel union exists in types/support.ts");
requirePattern("types/support.ts", /export type AgentModel\b/, "modality-agnostic AgentModel union exists in types/support.ts");
requirePattern("types/tenant.ts", /ai_spend_nanodollars_month/, "nanodollar metering uses ai_spend_nanodollars_month");
forbidPattern("types/webhook.ts", /order: Omit<Order\b/, "an Order webhook carries the stored Order, whose lines name no product_id or package");
requirePattern("services/createHttpClient.ts", /redirect: cfg\.redirect \?\? "follow",/, "every request passes the client's redirect choice to fetch, following redirects as before when none is named");
requirePattern("api/fiscalDevice.ts", /redirect: config\.redirect,/, "the desk agent's redirect choice reaches its HTTP client");

for (const route of ["categories", "products", "booking-services"]) {
  requirePattern("api/client.ts", new RegExp(`${route}/by-key/`), `client ${route} are read by key through their by-key route`);
}
forbidPattern("api/client.ts", /"key" in params \? params\.key : params\.slug/, "the plain client category read takes an id or a slug, never a key");

for (const path of ["react/index.ts", "react/methodTypes.ts"]) {
  forbidPattern(path, /\bProxy\b/, "the Arky hooks mirror the client with a plain walk, never a Proxy");
  forbidPattern(path, /^(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+["']\.\.\//m, "arky-sdk/react imports only types from the core, so its bundle carries none of it");
}
requirePattern("react/index.ts", /Object\.getOwnPropertyDescriptors\(group\)/, "the hooks walk reads property descriptors, so it never runs a getter such as session");
requirePattern("react/index.ts", /queryClient\.invalidateQueries\(\{ queryKey \}\)/, "a write invalidates its group's prefix and the keys its caller names");

if (failures > 0) {
  console.error(`Found ${failures} public SDK surface issue(s).`);
  process.exit(1);
}
