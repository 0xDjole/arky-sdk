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
  "createShippingRateApi",
  "ShippingFreeAbove",
  "createPaymentTermsApi",
  "CustomerIdentity",
  "StorefrontCustomerIdentity",
  "OrderBooking",
  "OrderCancellationDecision",
  "PaymentCapture",
  "PaymentDispute",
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
  "createSubscriptionPlanApi",
  "createSubscriptionOfferingApi",
  "SubscriptionPlan",
  "SubscriptionOffering",
  "SubscriptionRevision",
  "addSubscriptionPlan",
  "createPackageApi",
  "createPackageItemApi",
  "createPackageItemPriceApi",
  "createPackageAccessApi",
  "createPackageOfferingApi",
  "createPackageMemberApi",
  "PackageMember",
  "PackageMemberSelf",
  "PackageItem",
  "PackageAccess",
  "PackageOffering",
  "PackagePriceRef",
  "PackageJoinError",
  "joinFreePackage",
  "CartPackageLine",
  "OrderPackageLine",
  "OrderPackageFee",
  "OrderLinePackage",
  "EmailSender",
  "createEmailSenderApi",
  "createNetworkIdentity",
  "NetworkIdentityClient",
  "createNetworkApi",
  "createNetworkCategoryApi",
  "createSpaceNetworkCategoryApi",
  "createNetworkMessageRuleApi",
  "createNetworkBookingResourceApi",
  "createNetworkDelegatesApi",
  "createNetworkRoleOfSpaceApi",
  "createSpaceOpenApi",
  "createDigitalAssetApi",
  "NetworkPlan",
  "NetworkProvider",
  "NetworkAdminPermission",
  "NetworkRole",
  "NetworkSpaceAddresses",
  "SpaceNetworkLogin",
  "SpaceSubscription",
  "SpacePlanCharge",
  "DigitalAsset",
  "SpaceProviderLogin",
  "RoleScope",
  "Role",
  "SpaceRole",
  "RoleGroup",
  "RoleGrant",
  "RoleBilling",
  "RoleSource",
  "ClientRoleGroup",
  "ClientRoleGroupRole",
  "ClientRoleGroupPrice",
  "SpaceIdentityRoles",
  "CompanyIdentityRoles",
  "AgentIdentityRoles",
  "PermissionSpaceRoleFilter",
  "role_group_id",
  "role_group_ids",
  "role_group_position",
  "role_grant_id",
  "role_grant_ids",
  "role_id",
  "role_ids",
  "identity_roles",
  "subscription_roles",
  "StopNotificationParams",
  "createOutgoingWebhookApi",
  "createWebhookApi",
  "createEmailTemplateApi",
  "createNotificationApi",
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
  "SpaceAgreement",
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
  "ManualPrice",
  "ManualPriceInput",
  "ProductOption",
  "ProductVariantOption",
  "OrderVariantOption",
  "FindStorefrontProductsParams",
  "FindStorefrontBookingServicesParams",
  "StorefrontCartProductLineInput",
  "StorefrontCartBookingLineInput",
  "SavedCard",
  "mountSavedCardSetup",
  "experiment_assignments",
  "clear_field_ids",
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
  "OrderMemberPricesLine",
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
  "StoreUsage",
  "BookingCapacityClaim",
  "BookingResourceCapacityDay",
  "CheckoutPayment",
  "CalendarDateRange",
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
  "WithheldSpacePermission",
  "spaceAccessWithheld",
  "spacePermissionNeedsSecondFactor",
  "PrivateCollection",
  "PrivateEntry",
  "privateCollection",
  "privateEntry",
  "userEntries",
  "UserLink",
  "OwnLinkRemoved",
  "removeLink",
  "LinkedSpace",
  "FormType",
  "user_own_entries",
  "SpaceMemberUser",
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
  "PermissionAccessDefinitionFilter",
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
  "SpaceTarget",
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
  "Category",
  "CategoryAssignment",
  "CategoryCondition",
  "CategoryQuery",
  "CategoryFieldQuery",
  "CategoryNumberOperation",
  "CategoryType",
  "CategoryTypeName",
  "CategoryStatus",
  "CategoryEditableStatus",
  "IdentityCategoryAction",
  "FindCategoriesParams",
  "GetCategoryParams",
  "GetCategoryByKeyParams",
  "ClientGetCategoryParams",
  "ClientGetCategoryByKeyParams",
  "FindClientNetworkCategoriesParams",
  "ClientFindCategoryChildrenParams",
  "FindCategoryChildrenParams",
  "CreateCategoryParams",
  "UpdateCategoryParams",
  "DeleteCategoryParams",
  "FindCategoryBookingResourcesParams",
  "SetStandardSpaceCategoriesParams",
  "createCategoryApi",
  "setStandardSpaceCategories",
  "findByCategory",
  "IdentityKey",
  "category_id",
  "category_ids",
  "category_query",
  "category_field",
  "own_categories",
  "in_categories",
  "not_in_categories",
  "in_category_keys",
  "category_condition_refused",
  "categories_by_status",
  "FindClientCatalogItemsParams",
  "SearchClientNetworkSpacesParams",
  "SearchClientNetworkBookingResourcesParams",
  "SearchClientNetworkBookingServicesParams",
  "SearchStandardSpacesParams",
  "FindOwnBookingsParams",
  "FindOwnSpaceIdentityAccessParams",
  "cities_folded",
  "createClient",
  "createAdmin",
  "AdminClient",
  "CreateAdminConfig",
  "ClientOptions",
  "IdentityRegisterSearch",
  "allow_register",
  "expected_indexes",
  "expected_index_ids",
  "StoreCatalogQueryParams",
  "CatalogQueryParamsBody",
  "ClientRecord",
  "ClientOrder",
  "ClientPayment",
  "ClientOrderPayments",
  "ClientOrderLine",
  "ClientOrderSubscriptionLine",
  "createIndexApi",
  "createStorefrontOrderIndexApi",
  "createUnitQueryApi",
  "createClientNetworkApi",
  "createClientApi",
  "createClientBroadcastApi",
  "createClientCompanyApi",
  "createClientSupportApi",
  "createClientPageViewsApi",
  "productIndex",
  "catalogIndex",
  "productVariantIndex",
  "bookingServiceIndex",
  "bookingResourceIndex",
  "bookingOfferingIndex",
  "orderIndex",
  "orderBookingLineIndex",
  "collectionIndex",
  "listIndex",
  "identityAccessIndex",
  "CommerceParty",
  "CommercePartyQuery",
  "SubjectParty",
  "DirectGrantSubject",
  "DefaultGrantParty",
  "CartBuyer",
  "OrderBuyer",
  "OrderBuyerTax",
  "BuyerTax",
  "ClientBuyerTax",
  "InvoiceBuyer",
  "InvoiceBuyerTax",
  "InvoiceBuyerInput",
  "PromotionBuyerKey",
  "TaxCoreBuyer",
  "CroatiaBuyer",
  "FulfillmentBuyer",
  "ReturnRequester",
  "SpaceIdentityAccess",
  "SpaceIdentityAccessWithSpace",
  "ListedSpaceIdentityAccess",
  "OwnMembership",
  "CompanyIdentityAccess",
  "ClientCompanyIdentityAccess",
  "CompanyUserAccess",
  "findMemberships",
  "defaultAccessGrant",
  "DefaultAccessGrant",
  "GetDefaultAccessGrantParams",
  "CreateDefaultAccessGrantParams",
  "UpdateDefaultAccessGrantParams",
  "DeleteDefaultAccessGrantParams",
  "DefaultAccessGrantFindParams",
  "ResizeOrderBookingItemParams",
  "ArkySetBuyerParams",
  "accessGrantIndex",
  "locationIndex",
  "outgoingMessageIndex",
  "conversationIndex",
  "callIndex",
  "registerIndex",
  "suppressionIndex",
  "subscriptionIndex",
  "promotionIndex",
  "promotionCodeIndex",
  "paymentIndex",
  "cartIndex",
  "inventoryItemIndex",
  "inventoryLevelIndex",
  "inventoryUnitIndex",
  "inventoryMovementIndex",
  "fulfillmentJobIndex",
  "fulfillmentIndex",
  "returnIndex",
  "rentalIndex",
  "digitalLibraryGrantIndex",
  "digitalLibraryAssetIndex",
  "identityIndex",
  "spaceIndex",
  "ownMembershipIndex",
  "memberSpaceGrantIndex",
  "getClientSpaceByKey",
  "getClientNetworkSpace",
  "resolveClientSpace",
  "SpaceIndexMap",
  "IndexDescriptor",
  "ArkyQueryMethod",
  "ArkyMeQueryMethod",
  "StoreQueryMethod",
  "createQueryApi",
  "createMeQueryApi",
  "submitFeedback",
  "AgentGrounding",
  "AgentVerification",
  "ConversationVerification",
  "AgentCitation",
  "AgentCalculation",
  "AgentFeedback",
  "gap_collection_id",
  "PromptUserLocation",
  "WebSearchesByLoginMonth",
  "ArkyGenericQueryRead",
  "IsGenericQueryMethod",
  "Agent",
  "AgentIdentityAccess",
  "createAgentIdentityAccessApi",
  "FindAgentsParams",
  "GetAgentParams",
  "CreateAgentParams",
  "UpdateAgentParams",
  "DeleteAgentParams",
  "ContextPin",
  "ConversationSummary",
  "UpdateContext",
  "HandOver",
  "ChatEmailReply",
  "HandBackToAgentParams",
  "agentIdentityAccess",
  "AccessGrantHistoryType",
  "AccessGrantSubscriptionTermsState",
  "ActOnFulfillmentJobParams",
  "ActivateEmailSuppressionParams",
  "ActivatePhoneSuppressionParams",
  "AddCartBookingParams",
  "AddCartProductParams",
  "AddCartSubscriptionParams",
  "AddConversationParticipantParams",
  "ArkyAddBookingParams",
  "ArkyAddProductParams",
  "ArkyAddSubscriptionParams",
  "ArkyRemoveItemParams",
  "AssignConversationParams",
  "AuditClientIp",
  "AuditGrantTarget",
  "AvailabilityService",
  "BackorderPolicy",
  "BookingLineSession",
  "BookingOfferingResources",
  "BookingOfferingSupplement",
  "BookingOfferingSupplementResources",
  "BookingResourceDateEntry",
  "BookingSelfChanges",
  "BookingSlotPick",
  "BookingSupplement",
  "BookingWindowOpening",
  "CartBookingLine",
  "CartBookingLineInput",
  "CartBookingLineResource",
  "CartBookingLineSupplement",
  "CartBookingLineSupplementInput",
  "CartBookingLineSupplementResource",
  "CartDeliveryItem",
  "CartPhysicalLineRef",
  "CartProductLine",
  "CartProductLineInput",
  "CartSubscriptionLine",
  "CartSubscriptionLineInput",
  "CatalogItemsSelection",
  "ChangeConversationChatVisibilityParams",
  "ChatInputField",
  "ClientAddCartBookingParams",
  "ClientAddCartProductParams",
  "ClientAddCartSubscriptionParams",
  "ClientCartSubscriptionLine",
  "ClientConversation",
  "ClientConversationListItem",
  "ClientConversationMessage",
  "ClientConversationMessageType",
  "ClientConversationReply",
  "ClientConversationType",
  "ClientFindConversationMessagesParams",
  "ClientFindConversationsParams",
  "ClientGetConversationMediaLinkParams",
  "ClientGetConversationMessageParams",
  "ClientGetConversationParams",
  "ClientGrantItem",
  "ClientMonriCard",
  "ClientRecordFindParams",
  "ClientRemoveCartItemParams",
  "ClientStripeCard",
  "ClientStripeCardStatus",
  "ContentRecord",
  "ConversationInvite",
  "ConversationInviteRole",
  "ConversationInviteStatus",
  "ConversationInviteTarget",
  "CreateBroadcastParams",
  "CreateConversationInviteParams",
  "CreateConversationInviteReply",
  "CreateFulfillmentParams",
  "CreateRecordParams",
  "DeleteBroadcastParams",
  "DeleteRecordParams",
  "DeliveryDiscount",
  "DeliveryStatus",
  "DeliveryTaxSource",
  "Dimensions",
  "DirectRecordQuery",
  "DisputeResponse",
  "FindBookingResourcesParams",
  "FindBookingServicesParams",
  "FindBroadcastsByIdsParams",
  "FindBroadcastsBySearchParams",
  "FindBroadcastsParams",
  "FindConversationInvitesParams",
  "FindConversationMessagesParams",
  "FindConversationsParams",
  "FindFieldTargetBookingServicesParams",
  "FindFulfillmentJobsParams",
  "FindIdentitiesByChannelEmailParams",
  "FindIdentitiesByChannelNumberParams",
  "FindIdentitiesByIdsParams",
  "FindIdentitiesBySearchParams",
  "FindIdentitiesParams",
  "FindInvoicesParams",
  "FindOutgoingMessagesParams",
  "FindProductsParams",
  "FindRecordBookingResourcesParams",
  "FindSuppressionsParams",
  "FindUnissuedInvoicesParams",
  "FiscalAdvanceChain",
  "FiscalTarget",
  "FulfillmentAssignmentSource",
  "FulfillmentJob",
  "FulfillmentJobBuyer",
  "FulfillmentJobCommand",
  "FulfillmentJobContact",
  "FulfillmentJobFindParams",
  "FulfillmentJobItem",
  "FulfillmentJobItemImage",
  "FulfillmentJobLine",
  "FulfillmentJobLineSource",
  "FulfillmentJobMethod",
  "FulfillmentJobMoveLine",
  "FulfillmentJobPlaceOfSale",
  "FulfillmentJobStatus",
  "FulfillmentJobType",
  "FulfillmentSource",
  "FulfillmentUnitSpan",
  "GetBroadcastFieldsParams",
  "GetBroadcastParams",
  "GetConversationMediaLinkParams",
  "GetConversationMessageParams",
  "GetConversationParams",
  "GetFulfillmentJobParams",
  "GetInvoiceParams",
  "GetOutgoingMessageParams",
  "GetRecordByKeyParams",
  "GetRecordParams",
  "GetSuppressionParams",
  "HandBackConversationParams",
  "IdentityFieldFilter",
  "IdentityRecordAction",
  "ImportRecordRow",
  "ImportRecordRowOutcome",
  "ImportRecordRowResult",
  "ImportRecordsParams",
  "ImportRecordsResult",
  "InboxConversationEmail",
  "IndexDefinition",
  "IndexStatusView",
  "IndexView",
  "InventoryCustoms",
  "InventoryPhysical",
  "InventoryQuantity",
  "InventoryUnitAllocation",
  "InvoiceTarget",
  "IssueInvoiceParams",
  "LineDiscount",
  "LoadContentCollectionParams",
  "LoadContentRecordParams",
  "LoadedContentFor",
  "MarkClientConversationReadParams",
  "MarkConversationReadParams",
  "MeFindRecordsParams",
  "MediaContent",
  "MessageBroadcastSubscriptionTarget",
  "MonriCard",
  "MonriCardPayment",
  "MonriCheckoutPayment",
  "MonriRefund",
  "OrderAccessRevocation",
  "OrderBookingLineReminder",
  "OrderBookingLineSession",
  "OrderBookingLineStatus",
  "OrderBookingResourcePick",
  "OrderBookingSnapshot",
  "OrderBookingSupplementOffering",
  "OrderDeliveryDestination",
  "OrderDigitalContent",
  "OrderInventoryRequirementSnapshot",
  "OrderLineAccessPlan",
  "OrderProductFulfillmentSnapshot",
  "OrderProductSnapshot",
  "OrderReturnItemOption",
  "OutsideCreditNoteDocument",
  "OutsideInvoiceDocument",
  "PaymentRefundView",
  "PermissionStandardAccessFilter",
  "PickupStatus",
  "PreviewBroadcastParams",
  "PrintRecordParams",
  "ProductMoneyRun",
  "ProductVariantMeasure",
  "PromotionFixedScope",
  "QuoteBookingPlan",
  "QuoteBookingPlanSupplement",
  "RecordAssignment",
  "RecordCreateStatus",
  "RecordEditableStatus",
  "RecordFieldQuery",
  "RecordFileLinkParams",
  "RecordFindParams",
  "RecordMadeRefundParams",
  "RecordNumberOperation",
  "RecordQuery",
  "RecordQueryParams",
  "RecordRefundReceiptParams",
  "RecordSearchParams",
  "RecordedPayment",
  "RecordedRefund",
  "RedeemConversationInviteParams",
  "RedeemConversationInviteReply",
  "ReissueInvoiceParams",
  "ReissuedInvoice",
  "ReleaseSuppressionParams",
  "RemoveCartItemParams",
  "RemoveConversationParticipantParams",
  "RentalIssueReplacement",
  "ReopenConversationParams",
  "ReplyConversationParams",
  "ResolveConversationParams",
  "ReturnCancellation",
  "ReturnItem",
  "ReturnItemDecision",
  "ReturnItemRequest",
  "RevokeConversationInviteParams",
  "RuleChoice",
  "ScheduleBroadcastParams",
  "SelectConversationReplyEmailParams",
  "SendBroadcastParams",
  "SendBroadcastTestParams",
  "SendConversationMessageParams",
  "SendConversationSmsParams",
  "SnoozeConversationParams",
  "StartChatConversationParams",
  "StartConversationParams",
  "StartEmailConversationParams",
  "StoredSubscriptionStart",
  "StreamConversationMessageParams",
  "StripeCardBinding",
  "StoredCardTerms",
  "stored_card_terms",
  "OrderPayments",
  "BookingSupplementPrice",
  "BookingSupplementStatus",
  "OrderBookingSupplementLine",
  "orderBookingSupplementLines",
  "OrderCollection",
  "OrderPrivacy",
  "OrderLineOrigin",
  "OrderPaymentWait",
  "OrderBookingAttendance",
  "RentalMoney",
  "AccountPaymentOperation",
  "MonriMovementOperation",
  "BillingInterval",
  "StayEnd",
  "PeriodAdjustment",
  "UnusedValue",
  "CardPaymentBinding",
  "FulfillmentMethod",
  "ManualDeliveryLocation",
  "StripeCardPayment",
  "StripeCardSetup",
  "StripeCardStatus",
  "StripeCheckoutPayment",
  "StripeDashboardRefund",
  "StripeDashboardRefundSource",
  "StripePaymentRefund",
  "StripeRefund",
  "SubscriptionContract",
  "SubscriptionTerms",
  "SubscriptionTermsEntry",
  "SubscriptionTermsSchedule",
  "SubscriptionTermsState",
  "SwitchAdjustmentBase",
  "TaxPlace",
  "UnscheduleBroadcastParams",
  "UnsubscribeBroadcastParams",
  "UpdateBroadcastParams",
  "UpdateConversationDetailsParams",
  "UpdateRecordParams",
  "UserFulfillmentJobStatus",
  "UserOrderShipment",
  "UserShipmentStatus",
  "VoicePrompt",
  "cartBookingItems",
  "cartProductItems",
  "cartSubscriptionItems",
  "copyPriceRef",
  "createBroadcastApi",
  "createFulfillmentJobApi",
  "createInvoiceApi",
  "createOutgoingMessageApi",
  "createRecordApi",
  "createSuppressionApi",
  "fulfillmentJobLines",
  "orderBookingItems",
  "orderProductItems",
  "orderRentalItems",
  "orderSubscriptionItems",
  "selectFulfillmentMoveUnits",
  "selectFulfillmentUnits",
  "capacity_units",
  "money_runs",
  "fulfillment_job_id",
  "SimulatedElevenLabsSetup",
  "GrantStay",
  "RenewalLimit",
  "InvoiceNumbersSeries",
  "PermissionAutomationScope",
  "PermissionLayoutScope",
  "CompanyOrderScope",
  "BookingServiceScope",
  "MessageServices",
  "FiscalIdentityDocument",
  "fulfillment_job_line_id",
  "fulfillment_unit_index",
  "terms_id",
  "current_terms_id",
  "next_terms_id",
  "withdrawn_terms_id",
  "product_items",
  "booking_items",
  "subscription_items",
  "own_records",
  "verification_activity",
  "company_bookings",
  "findByFieldTarget",
  "createRefund",
  "recordMadeRefund",
  "recordRefundReceipt",
  "cancelRefund",
  "resolveRefund",
  "allocateRefund",
  "free_above_subtotal",
  "supersedes_cart_id",
  "approved_space_ids",
  "required_record_ids",
  "resource_demand",
  "hard_capacity",
  "resource_fields",
  "price_ref",
  "self_changes",
  "slugs",
  "AccessGrantOrigin",
  "AccessGrantPendingChange",
  "AccessGrantStatus",
  "AccessGrantSubject",
  "AccessPlanRef",
  "AgentEffort",
  "AgentTarget",
  "AlertPushRecipient",
  "ApiTokenExpiry",
  "ApiTokenStandardSpaces",
  "BlockedCallCleanup",
  "BookingHours",
  "BookingResourceDateOverride",
  "BookingResourceWindow",
  "CheckResendSetupParams",
  "CheckoutTool",
  "ClientCallDirection",
  "ClientPaymentOptionType",
  "CompanyEditableStatus",
  "CompanyIdentityAccessInvite",
  "CompanyIdentityScope",
  "CompanyLocationEditableStatus",
  "CompanyLocationStatus",
  "CompanyRecordScope",
  "CreditNoteSource",
  "DelegateEditableStatus",
  "DeliveryRental",
  "DismissIncomingPaymentParams",
  "DisposeReturnDisposition",
  "EntitlementDelivery",
  "EntitlementDeliveryCount",
  "ExhaustedMail",
  "ExhaustedPayment",
  "ExperimentAction",
  "ExperimentActionState",
  "FieldSchema",
  "FindBlockedCallCleanupParams",
  "FindIncomingMailParams",
  "FindIncomingPaymentsParams",
  "FindPendingPhoneParams",
  "IdentityAccessInvite",
  "IdentityAccessStatus",
  "IdentityAccessStatusTypeName",
  "IdentityDirectoryShare",
  "InvoicePricing",
  "InvoiceSellerTax",
  "LayoutElementLink",
  "MessageBroadcast",
  "MessageBroadcastEmail",
  "MessageCollections",
  "MessageKeys",
  "MessageRule",
  "MessageRuleType",
  "MigrationRun",
  "MigrationSummary",
  "MonriEnvironment",
  "OfferExpiry",
  "OptionalVisitMark",
  "PendingPhone",
  "PermissionAccessFilter",
  "PermissionBookingServiceFilter",
  "PermissionDelegateGrantFilter",
  "PermissionLocationFilter",
  "PermissionParentDelegateGrantFilter",
  "PermissionStandardAccessDefinitionFilter",
  "PermissionStartConversationFilter",
  "PlanMigration",
  "PriceChange",
  "PriceRef",
  "PushConnection",
  "ReplyWindow",
  "ResendSetup",
  "ResendSetupProblem",
  "RetryCallCleanupParams",
  "RetryIncomingMailParams",
  "RetryIncomingPaymentParams",
  "RetryIncomingPhoneParams",
  "SetDelegateStatusParams",
  "SimulatedCroatiaCisDevice",
  "SimulatedOfsCloudDevice",
  "SpaceDomainParams",
  "StepInputField",
  "StripeSigningSecretOverlap",
  "SubscriptionAssignedTerms",
  "SubscriptionEveryStatus",
  "SubscriptionFeeTax",
  "SubscriptionMinimumTransfer",
  "SubscriptionNeverStatus",
  "SubscriptionSchedule",
  "TransferSubscriptionMinimumParams",
  "VisitMark",
  "allow_identity_records",
  "access_definitions",
  "booking_resource_date_overrides",
  "broadcast_search",
  "checkResendSetup",
  "createIncomingMailApi",
  "createMessageBroadcastApi",
  "createSpaceMessageRuleApi",
  "identity_space_search",
  "incomingMail",
  "incomingPhone",
  "invited_by",
  "messageBroadcast",
  "messageRule",
  "receiving_provider_id",
  "recording_sid",
  "shared_with",
  "staff_booking_resource_search",
  "staff_order_search",
  "staff_record_search",
  "staff_space_search",
  "transferMinimum",
  "AccessCondition",
  "AgentModel",
  "AutomationAudience",
  "AutomationAudienceChannelFields",
  "AutomationAudienceCondition",
  "AutomationAudienceFields",
  "AutomationAudienceTarget",
  "AutomationClass",
  "AutomationStep",
  "AutomationStepInput",
  "AutomationStepNext",
  "AutomationStepNextInput",
  "AutomationStepType",
  "AutomationStepTypeInput",
  "AutomationStepTypeName",
  "AutomationTrigger",
  "AutomationTriggerInput",
  "AutomationTriggerType",
  "AutomationTriggerTypeName",
  "InfobipDialogKind",
  "SendAutomationParams",
  "audience_batch",
  "audience_campaigns",
  "audience_sending",
  "automation_step_id",
  "automation_trigger_id",
  "entry_automation_step_id",
  "manual_audience",
  "monthly_audience",
  "scheduled_audience",
  "weekly_audience",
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

const defaultIdFile = resolve(sourceDir, "utils/ids.ts");

for (const file of listTypeScriptFiles(sourceDir)) {
  const source = stripComments(readFileSync(file, "utf8"));
  for (const match of source.matchAll(removedIdentifierPattern)) {
    report(file, source, match.index ?? 0, `${match[0]} belongs to a record or call the plan deleted`);
  }
  if (file !== defaultIdFile) {
    for (const match of source.matchAll(inventedIdPattern)) {
      report(file, source, match.index ?? 0, "the SDK only generates default ids inside utils/ids.ts");
    }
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

requirePattern("api/notification.ts", /export const createMessageApi\b/, "message history has its own surface");
requirePattern("api/automation.ts", /export const createAutomationApi\b/, "automations replace message rules and broadcasts");
requirePattern("api/spaceProvider.ts", /export const createProviderApi\b/, "a space's Resend login exposes live domain discovery");
requirePattern("api/notification.ts", /export const createEmailAddressApi\b/, "email addresses replace email senders and support channels");
requirePattern("api/support.ts", /"inboxes"/, "inboxes and conversations replace support desks and standalone agents");
requirePattern("api/support.ts", /"inbox-conversations\/invites\/redeem"/, "inbox conversations expose invite redemption");
requirePattern("api/support.ts", /\/hand-back/, "conversations expose handBack");
requirePattern("api/jobs.ts", /const collection = "jobs";/, "staff find work that stopped in one list of jobs");
requirePattern("api/jobs.ts", /collection, params\.id\)\}\/retry`/, "staff try a stopped job again");
requirePattern("api/jobs.ts", /collection, params\.id\)\}\/dismiss`/, "staff take a stopped job off the list");
for (const [path, route] of [
  ["api/payment.ts", /incoming-payments/],
  ["api/notification.ts", /incoming-mail/],
  ["api/support.ts", /incoming-phone|calls\/cleanup/],
]) {
  forbidPattern(path, route, "stopped work lives in jobs, never in a list of its own");
}
forbidPattern("api/payment.ts", /provider-events/, "payment recovery does not expose raw provider posts");
requirePattern("api/identityMe.ts", /\$\{mePath\}\/spaces/, "authenticated accounts list their space memberships");
forbidPattern("services/createHttpClient.ts", /X-Arky-(?:Space-Id|Sales-Channel-Id|Locale|Market)/i, "requests pass space and commerce context via URL paths and parameters, never routing headers");
forbidPattern("index.ts", /X-Arky-(?:Space-Id|Sales-Channel-Id|Locale|Market)/i, "the client never injects routing headers");
forbidPattern("index.ts", /"X-Arky-(?:Space-Id|Sales-Channel-Id|Locale|Market)"/i, "the client never injects routing headers");
forbidPattern("utils/indexQuery.ts", /\b(?:sales_channel_id|market_id|language|price_list_id)\b/, "catalog query runtime params forbid sales_channel_id, market_id, language, and price_list_id");
forbidPattern("types/price.ts", /export interface CatalogQueryParamsBase\s*\{[^}]*\b(?:sales_channel_id|market_id|language|price_list_id)\b/, "runtime CatalogQueryParams omit definition-bound scope fields");
requirePattern("types/lookup.ts", /type: "catalog_item_search";\s*sales_channel_id: string;\s*market_id: string;\s*price_list_id: string;\s*language: IndexLanguage;/, "a catalog_item_search index binds its sales channel, market, price_list_id and language");
requirePattern("types/lookup.ts", /type: "identity_record_search";/, "IdentityRecordSearch replaces IdentityRegisterSearch");
requirePattern("types/permission.ts", /type: "parent_read_indexes"; keys: string\[\]/, "a Network opens its lists of people in the stores with an Access rule, never on the index");
requirePattern("types/permission.ts", /type: "parent_join_indexes"; keys: string\[\]/, "a Network opens joins across its stores with parent_join_indexes on an Access rule");
for (const file of listTypeScriptFiles(sourceDir)) {
  const source = stripComments(readFileSync(file, "utf8"));
  const headerMatch = source.match(/["']X-Arky-(?:Space-Id|Sales-Channel-Id|Locale|Market)["']/i);
  if (headerMatch) report(file, source, headerMatch.index ?? 0, "the SDK never sends x-arky routing headers");
  const storefrontRouteMatch = source.match(/\/v1\/storefront\//);
  if (storefrontRouteMatch) report(file, source, storefrontRouteMatch.index ?? 0, "unified routes live under /v1/spaces/{space_id}, never /v1/storefront");
  const clientRouteMatch = source.match(/\/v1\/client\//);
  if (clientRouteMatch) report(file, source, clientRouteMatch.index ?? 0, "unified routes live under /v1/spaces/{space_id}, never /v1/client/");
}
requirePattern("index.ts", /export function createArky\(/, "the unified entrypoint is createArky");
requirePattern("index.ts", /export function resolveSpace\(/, "public domain resolution uses resolveSpace on /v1/resolve");
requirePattern("index.ts", /index: createIndexRegistryApi\(httpClient\)/, "index lifecycle uses unified arky.index registry");
requirePattern("index.ts", /automation: createAutomationApi\(apiConfig, publicHttpClient\)/, "an automation's unsubscribe uses the public client without a user session");
requirePattern("index.ts", /parentSession\?: ParentSession;/, "a Standard space's client carries its Network space's sign-in through parentSession");
requirePattern("api/lookup.ts", /export const createIndexRegistryApi\b/, "index registry lives on api/lookup.ts");
forbidPattern("api/lookup.ts", /spacePath\(request\.space_id,\s*"query"\)/, "central arky.query is removed; every entity owns its .find route");
forbidPattern("api/lookup.ts", /\/v1\/identities\/me\/query/, "central arky.me.query is removed; use arky.me.findBookings/findSpaceGrants/findSpaces");
requirePattern("api/identityMe.ts", /\$\{mePath\}\/bookings\/query/, "arky.me.findBookings posts to /v1/identities/me/bookings/query");
forbidPattern("api/identityMe.ts", /\$\{mePath\}\/records/, "a person's records are read through content.collectionRecord, never through /v1/identities/me");
requirePattern("api/identityMe.ts", /\$\{mePath\}\/grants\/query/, "arky.me.findSpaceGrants posts to /v1/identities/me/grants/query");
requirePattern("api/identityMe.ts", /\$\{mePath\}\/spaces\/query/, "arky.me.findSpaces posts to /v1/identities/me/spaces/query");
requirePattern("types/apiError.ts", /export function isIndexCursorConflict\(/, "isIndexCursorConflict helper classifies 409 stale cursor conflicts");
forbidPattern("index.ts", /\bquery:\s*createQueryApi\b/, "arky.query is deleted");
forbidPattern("clientStore/initialize.ts", /\bquery:\s*runStoreQuery\b/, "store.query is deleted");
requirePattern("services/liveSocket.ts", /export class LiveSocketMultiplexer\b/, "LiveSocketMultiplexer manages multiplexed space live WebSockets");
requirePattern("index.ts", /live:\s*\{[\s\S]*\bsubscribe\s*[:(]/, "createArky exposes arky.live.subscribe");
requirePattern("clientStore/initialize.ts", /live:\s*\{[\s\S]*\bsubscribe\s*[:(]/, "initialize exposes store.live.subscribe");
requirePattern("api/support.ts", /startWebrtc\b/, "staff support.call exposes startWebrtc");
requirePattern("clientStore/initialize.ts", /startWebrtc:/, "storefront support.call exposes startWebrtc");
requirePattern("types/spaceProvider.ts", /type:\s*"cerebras"/, "ProviderType supports Cerebras");
requirePattern("types/spaceProvider.ts", /type:\s*"simulated_cerebras"/, "ProviderType supports SimulatedCerebras");
requirePattern("api/access.ts", /getByKey\(/, "Access supports exact key lookup via access.getByKey");
requirePattern("api/space.ts", /"space-grants\/me"/, "space space-grants/me own-grant lookup is preserved");
requirePattern("api/space.ts", /"\/v1\/resolve"/, "domain resolution calls /v1/resolve");
requirePattern("api/space.ts", /"setup"/, "public space setup calls /v1/spaces/{space_id}/setup");
requirePattern("api/space.ts", /"listing"/, "public space listing calls /v1/spaces/{space_id}/listing");
requirePattern("api/space.ts", /"children"/, "space children batch read calls /v1/spaces/{space_id}/children");
requirePattern("api/identityMe.ts", /contacts\/unsubscribe/, "a user unsubscribes one of their own channels via /v1/spaces/{space_id}/identities/me/contacts/unsubscribe");
requirePattern("services/clientSessions.ts", /\{ type: "parent"; session_id: string; identity_id: string; identity: OwnIdentity \| null \}/, "a client carrying its parent space's sign-in keeps the session's identity, never its tokens");
requirePattern("api/networkSpace.ts", /"\/v1\/network-spaces"/, "platform admins create Network spaces at /v1/network-spaces");
for (const file of listTypeScriptFiles(sourceDir)) {
  const source = stripComments(readFileSync(file, "utf8"));
  const match = source.match(/\/v1\/networks\//);
  if (match) report(file, source, match.index ?? 0, "Domain 7 has no /v1/networks routes; a Network space uses /v1/spaces/{id}/...");
}
requirePattern("api/promotion.ts", /spaceRecordPath\(params\.space_id, "promotions", params\.id\)/, "promotions read by id via unified path");
requirePattern("api/spaceProvider.ts", /replaceResendKey\(/, "a space replaces its Resend key on the same provider");
requirePattern("api/support.ts", /\/chat-visibility`/, "staff show or hide a received email in the chat");
requirePattern("api/return.ts", /\/command`/, "return actions post to the return's command route");
requirePattern("api/fulfillment.ts", /\$\{fulfillmentPath\(params\)\}\/command`/, "fulfillment commands post to the fulfillment's command route");
requirePattern("api/rental.ts", /"rentals", params\.id\)\}\/command`/, "rental commands post to the rental's command route");
requirePattern("api/spaceProvider.ts", /stripePath\(params\.space_id, params\.id, "webhook-secret"\)/, "a Stripe login saves the webhook signing secret the merchant pasted");
requirePattern("api/spaceProvider.ts", /stripePath\(params\.space_id, params\.id, "setup"\)/, "staff check a Stripe login's webhook setup");
requirePattern("api/spaceProvider.ts", /\/monri\/\$\{segment\(params\.id\)\}\/secret`/, "a Monri login takes a new merchant key via /secret");
forbidPattern("api/spaceProvider.ts", /resendPath\(params\.space_id, params\.id, "setup"\)/, "a Resend login is saved without a setup check");
requirePattern("api/spaceProvider.ts", /`\$\{collection\}\/stripe`[\s\S]*?type: "simulated"/, "a test space connects SimulatedStripe on the unified /stripe route");
requirePattern("api/spaceProvider.ts", /`\$\{collection\}\/monri`[\s\S]*?type: "simulated"/, "a test space connects SimulatedMonri on the unified /monri route");
requirePattern("api/paymentOption.ts", /provider_id: params\.provider_id/, "a card payment option names the space provider it charges through");
requirePattern("api/spaceProvider.ts", /`\$\{collection\}\/resend`[\s\S]*?type: "simulated"/, "a test space connects SimulatedResend on the unified /resend route");
requirePattern("paymentSimulator.ts", /\$\{runsOn\.api_url\}\/v1\/simulator\/payments/, "simulatePayment posts to the address the payment's own answer names");
forbidPattern("paymentSimulator.ts", /127\.0\.0\.1|localhost/, "simulatePayment works against any Arky, never only a local one");
requirePattern("api/payment.ts", /\/refunds\/made`/, "staff record a refund already made in Monri's back office");
requirePattern("api/cart.ts", /"offer\/quote"/, "staff read an offer's quote before making it");
requirePattern("api/content.ts", /"collections", params\.id\)\}\/cleanup`/, "staff follow a deleting collection's cleanup");
requirePattern("api/company.ts", /findAssignableAccess\b[\s\S]*companies\/\$\{segment\(id\)\}\/assignable-access/, "company members list assignable company access definitions via /v1/spaces/{space_id}/companies/{id}/assignable-access");
forbidPattern("api/company.ts", /company-roles/, "company-roles endpoint is deleted; Access carries unified Company* rules");
requirePattern("api/return.ts", /\/credit`/, "a received return is credited through its own route");
requirePattern("api/payment.ts", /\/resolve-charge`/, "a team member settles an unknown Monri card charge");
requirePattern("api/media.ts", /isDefiniteRefusal\(error\)/, "a refused upload releases the saved media create");
requirePattern("services/createHttpClient.ts", /payload\.validation_errors/, "the Server sends validation_errors in snake_case");
requirePattern("services/cartSelection.ts", /target_cart_id/, "a signed-in user's cart selection follows the merged guest cart");
requirePattern("services/visitorStoreSupport.ts", /recordSignInMerge\(/, "verify records the sign-in so the cart selection can follow the merged guest cart");
requirePattern("services/visitorStoreSupport.ts", /\.reorder\(rest, options\)/, "a reordered cart becomes the cart selection, as a created one does");
forbidPattern("types/accessOffering.ts", /export interface (?:AccessOffering|(?:Create|Update)AccessOfferingParams)\b[^}]*\bconditions\b/, "Section 16 removed conditions from AccessOffering; Access owns entry conditions");
forbidPattern("types/shipping.ts", /\b(?:free_above|ShippingFreeAbove)\b/, "Section 16 removed ShippingRate.free_above and ShippingFreeAbove");
forbidPattern("types/shipping.ts", /export interface ShippingRate\b[^}]*\bpriority:/, "Section 16 removed ShippingRate.priority");
forbidPattern("types/product.ts", /export interface (?:BookingResource|(?:Create|Update)(?:Own)?BookingResourceParams)\b[^}]*\bvideo_link\b/, "Section 16 removed video_link from BookingResource");
requirePattern("types/company.ts", /export interface CompanyPurchasingPolicy\b[^}]*\border_rules:\s*CompanyOrderRule\[\];/, "Section 16 replaced purchase_order_number_required with order_rules");
requirePattern("types/promotion.ts", /export interface PromotionCode\b[^}]*\blimits:\s*PromotionCodeLimit\[\];/, "Section 16 replaced PromotionCode.limit with limits");
requirePattern("types/automation.ts", /export type VisitTriggerFilter\b/, "Section 16 merged visit triggers with VisitTriggerFilter[]");
requirePattern("types/accessOffering.ts", /export interface AccessPlan\b[^}]*\baccess_offering_id:\s*string;\s*key:\s*string;\s*access_id:\s*string;\s*position:\s*number;/, "a plan has its own key and links and orders its access in one offering");
requirePattern("types/access.ts", /export interface Access\b[^}]*\bconditions:\s*RecordCondition\[\];\s*rules:\s*AccessRule\[\];/, "Access carries its conditions and rules");
forbidPattern("types/access.ts", /export interface (?:Access|(?:Create|Update)AccessParams)\s*\{[^}]*\b(?:fields|offering_id|position|product_choices)\b/, "Access is independent of offerings and plans");
requirePattern("types/subscription.ts", /export interface ReviewSwitchSubscriptionParams\b[^}]*\bprice_id:\s*string;/, "a subscription switch review names the exact price it is priced from");
requirePattern("types/cart.ts", /export interface CartLine \{\s*id: string;\s*record_ids: string\[\];\s*discounts: CartDiscount\[\];\s*type: CartLineType;\s*\}/, "a cart line names its form answers, discounts, and type-scoped price");
requirePattern("types/cart.ts", /export interface CartLineInput \{\s*id: string;\s*record_ids: string\[\];\s*type: CartLineTypeInput;\s*\}/, "a new cart line names its record_ids and line type");
requirePattern("types/cart.ts", /export interface StorefrontCartLineInput \{\s*id: string;\s*record_ids: string\[\];\s*type: StorefrontCartLineTypeInput;\s*\}/, "storefront cart line inputs omit checks, custom lines, and amend starts");
requirePattern("services/cartSelection.ts", /export function cartScopeKey\(scope: StorefrontCurrentCartParams, market: string \| null\)/, "a cart scope is one party and market");
requirePattern("services/freeJoin.ts", /candidate\.type\.type === "one_time"[\s\S]*price\.level\.type === "buy" &&\s*price\.amount === 0/, "a free sign-up requires authority to buy a free one-time plan");
requirePattern("api/price.ts", /\/copy`/, "prices can be copied across tiers and markets");
forbidPattern("api/cart.ts", /(?:member-price|access-product)-preview/, "member prices are ordinary items and promotions; no cart previews them");
requirePattern("types/accessOffering.ts", /type: "per_period"/, "deliveries use per_period or per_delivery");
requirePattern("types/accessOffering.ts", /type: "per_delivery"/, "deliveries per delivery use per_delivery");
requirePattern("types/accessOffering.ts", /\{ type: "variants"; variant_ids: string\[\] \}/, "a Variants minimum lists variants that count by their measure");
requirePattern("types/price.ts", /export interface CatalogPriceSummary \{\s*basis:\s*CatalogPriceBasis;\s*min_amount:\s*number;\s*max_amount:\s*number;\s*price_count:\s*number;\s*matching_min_amount\?:\s*number;\s*\}/, "an item's price summary uses CatalogPriceSummary");
requirePattern("types/subscription.ts", /type: "get_product";\s*variant_id:\s*string;/, "a get_product grant item holds its chosen variant");
requirePattern("types/order.ts", /export type LineTaxTreatment =(?:(?!\n\nexport )[\s\S])*\{ type: "party_exempt" \}/, "line tax treatment aligns with server PartyExempt and ReverseCharge");
requirePattern("api/subscription.ts", /\/switch-delivery-options\/\$\{segment\(delivery_id\)\}`/, "a client lists the rates a switch's new delivery can take");
requirePattern("types/cart.ts", /\{ type: "subscription_change_refused"; line_id: string; code: string \}/, "a subscription change line's quote names its own refusal");
requirePattern("types/cart.ts", /\{ type: "payment_unavailable"; code: string \}/, "a quote names why no payment option can pay its cart");
for (const blocker of ["subscription_change_refused", "payment_unavailable"]) {
  requirePattern("clientStore/checkoutFlow.ts", new RegExp(`const blockerSteps: Record<QuoteBlocker\\["type"\\], BlockerStep> = \\{[^}]*\\b${blocker}: "cart"`), `${blocker} shows the cart step, where the buyer changes the cart`);
}
requirePattern("clientStore/checkoutFlow.ts", /place_of_sale_required: "details"/, "a missing place of sale shows the details step, where setPlaceOfSale clears it");
requirePattern("types/order.ts", /export type OrderPartyTax =(?:(?!\n\nexport )[\s\S])*\{ type: "party_exempt"; reason: string; registrations: OrderTaxRegistration\[\] \}/,"a party_exempt party's Order keeps its Verified registrations, as a standard party's does");
forbidPattern("types/payment.ts", /export (?:interface|type) (?:ResendEvent|ProviderEvent)/, "provider event envelopes stay private");
forbidPattern("types/fiscalReceipt.ts", /export interface Find[A-Za-z]*FiscalReceipts[A-Za-z]*Params \{[^}]*\border_id\?/, "the receipt list names its Orders as order_ids; the Server refuses order_id");
requirePattern("types/fiscalReceipt.ts", /export interface FiscalReceiptDetail extends FiscalReceipt \{\s*deliverable: boolean;\s*\}/, "every staff receipt answer says whether deliver takes the receipt now");
forbidPattern("types/fiscalReceipt.ts", /export interface FiscalReceipt \{[^}]*\bdeliverable\b/, "the desk agent's claim and recorded payments answer the plain receipt, with no deliverable");
forbidPattern("api/fiscalReceipt.ts", /Promise<(?:PaginatedResponse<)?FiscalReceipt(?:\[\])?>/, "the staff receipt routes answer FiscalReceiptDetail");
requirePattern("types/order.ts", /type: "product";\s*product_id: string;\s*variant_id: string;\s*party\?: Party;\s*quantity: number;/, "a product line names its non-null product and operators read its party");
requirePattern("types/order.ts", /type: "rental";\s*rental_id: string;\s*product_id: string;/, "a rental line names the non-null product it rents");
requirePattern("types/order.ts", /access_offering: OrderLineAccessOffering;\s*access: OrderLineAccess;/, "a subscription line carries its access summary");
requirePattern("types/order.ts", /delivery_step\?: OrderDeliveryStep;/, "unified Order gates operator delivery_step as optional");
requirePattern("types/payment.ts", /access\?: PermissionAction;/, "unified Payment gates operator access as optional");
requirePattern("types/content.ts", /validation_errors\?: \{ field: string; error: string \}\[\];/, "unified CollectionRecord gates operator validation_errors as optional");
requirePattern("api/content.ts", /by-key\/\$\{segment\(/, "records are read by key through records/by-key");
requirePattern("api/content.ts", /spacePath\(space_id, "records"\)/, "records post to /v1/spaces/{space_id}/records");
requirePattern("types/content.ts", /export interface CollectionRecord\b/, "records use CollectionRecord cleanly without shadowing built-in Record<K, V>");
requirePattern("types/field.ts", /export interface CollectionRecordField\b/, "only a collection record has fields");
for (const path of [
  "types/accessOffering.ts",
  "types/cart.ts",
  "types/client.ts",
  "types/company.ts",
  "types/inventory.ts",
  "types/layout.ts",
  "types/market.ts",
  "types/order.ts",
  "types/payment.ts",
  "types/price.ts",
  "types/product.ts",
  "types/promotion.ts",
  "types/shipping.ts",
  "types/subscription.ts",
]) {
  forbidPattern(path, /\bCollectionRecordField(?:Input)?\b|\bslug\??:/, "names, pictures and web addresses of an item are records linked to it, never fields of the item");
}
requirePattern("types/support.ts", /export interface InboxChannel\b/, "omnichannel InboxChannel interface exists in types/support.ts");
requirePattern("types/support.ts", /export type InboxChannelType\b/, "omnichannel InboxChannelType union exists in types/support.ts");
requirePattern("types/automation.ts", /export type AiModel\b/, "modality-agnostic AiModel union exists in types/automation.ts");
requirePattern("types/space.ts", /ai_spend_nanodollars_month/, "nanodollar metering uses ai_spend_nanodollars_month");
forbidPattern("types/webhook.ts", /order: Omit<Order\b/, "an Order webhook carries the stored Order, whose lines name no product_id or package");
requirePattern("services/createHttpClient.ts", /redirect: cfg\.redirect \?\? "follow",/, "every request passes the client's redirect choice to fetch, following redirects as before when none is named");
requirePattern("api/fiscalDevice.ts", /redirect: config\.redirect,/, "the desk agent's redirect choice reaches its HTTP client");
requirePattern("services/createHttpClient.ts", /timeoutMs/, "every SDK request has a bounded timeout");
forbidPattern("clientStore/initialize.ts", /withCursorReset/, "Load more keeps cursor instead of silently resetting to page 1");

for (const route of ["catalog-items/products", "catalog-items/booking-services"]) {
  requirePattern("api/price.ts", new RegExp(`${route}/by-key/`), `catalog ${route} are read by key through their by-key route`);
}
forbidPattern("api/price.ts", /"key" in params \? params\.key : params\.slug/, "the plain catalog product and booking service reads take an id or a slug, never a key");
forbidPattern("react/methodTypes.ts", /"(?:me\.)?query":\s*"read"/, "legacy central query and me.query hooks are removed from ARKY_METHOD_TYPES");
requirePattern("react/methodTypes.ts", /"index\.find": "read"/, "React hooks classify arky.index.find as read");
requirePattern("react/methodTypes.ts", /"index\.available": "read"/, "React hooks classify arky.index.available as read");

for (const path of ["react/index.ts", "react/methodTypes.ts"]) {
  forbidPattern(path, /\bProxy\b/, "the Arky hooks mirror the client with a plain walk, never a Proxy");
  forbidPattern(path, /^(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+["']\.\.\//m, "arky-sdk/react imports only types from the core, so its bundle carries none of it");
}
requirePattern("react/index.ts", /export function useLive\(/, "arky-sdk/react exports top-level useLive(spaceId, topics, queryKeys, enabled?)");
requirePattern("react/index.ts", /useQuery:/, "React read hooks expose tRPC-style .useQuery()");
requirePattern("react/index.ts", /useInfiniteQuery:/, "React cursor-paginated find hooks expose .useInfiniteQuery()");
requirePattern("react/index.ts", /useMutation:/, "React write hooks expose tRPC-style .useMutation()");
requirePattern("react/index.ts", /infiniteKey,/, "React cursor-paginated find hooks expose .infiniteKey()");
requirePattern("react/index.ts", /infiniteOptions:/, "React cursor-paginated find hooks expose .infiniteOptions()");
forbidPattern("react/index.ts", /useLive:|useInfiniteLive:|resolveLiveTarget/, "implicit .useLive() / .useInfiniteLive() / resolveLiveTarget are removed in favor of explicit useLive()");
forbidPattern("types/live.ts", /type:\s*"(?:broadcasts|outgoing_deliveries)"/, "broadcasts and outgoing_deliveries live topics are removed");
requirePattern("react/index.ts", /Object\.getOwnPropertyDescriptors\(group\)/, "the hooks walk reads property descriptors, so it never runs a getter such as session");
requirePattern("react/index.ts", /queryClient\.invalidateQueries\(\{ queryKey \}\)/, "a write invalidates its group's prefix and the keys its caller names");
requirePattern("index.ts", /export \{ PIN_MIN_DIGITS, PIN_MAX_DIGITS, isValidPin \} from "\.\/utils\/pin";/, "PIN helpers are exported from the SDK root");
requirePattern("index.ts", /mountBotCheck,\s*sendWithBotCheck,\s*\} from "\.\/challenge";/, "Turnstile/simulator bot-check helpers are exported from the SDK root");
requirePattern("services/createHttpClient.ts", /postStream\s*[:(]/, "httpClient exposes unified postStream sharing the attempt pipeline");
requirePattern("clientStore/initialize.ts", /loadCatalogAccess/, "storefront store exposes reactive catalog_access and loadCatalogAccess");
requirePattern("clientStore/initialize.ts", /resolveFields:/, "storefront store exposes content.resolveFields");
forbidPattern("clientStore/initialize.ts", /\bReflect\.get\b/, "initialize.ts avoids Reflect.get");
forbidPattern("types/space.ts", /web_searches_month/, "dead web_searches_month quota feature is removed");
forbidPattern("types/spaceProvider.ts", /type:\s*"parent_resend"/, "parent_resend is replaced by resend_address");
requirePattern("types/spaceProvider.ts", /type:\s*"resend_address"/, "ResendAddress models owned and delegated Resend addresses");
requirePattern("api/identityMe.ts", /cartConfirmations:/, "me.cartConfirmations exposes identity cart confirmation endpoints");
forbidPattern("api/subscription.ts", /transfer-minimum/, "a minimum stays with the subscription it belongs to");
requirePattern("api/subscription.ts", /\/calendar`/, "subscription API exposes getCalendar");
requirePattern("api/subscription.ts", /\/changes`/, "subscription API exposes findChanges");
requirePattern("api/subscription.ts", /\/delivery-options\/\$\{segment\(delivery_id\)\}`/, "subscription API exposes getDeliveryOptions");
requirePattern("types/live.ts", /export interface LiveSubscribeItem\b/, "live subscriptions support per-topic token items");
forbidPattern("types/live.ts", /\b(?:cart_token|order_token)\b/, "LiveAuthCredentials never carries cart_token or order_token");

forbidPattern("types/permission.ts", /type:\s*"messaging"/, "AccessRuleType::Messaging is renamed to messages");
requirePattern("types/permission.ts", /type:\s*"messages"/, "AccessRuleType supports messages");
requirePattern("types/permission.ts", /type:\s*"run_automations"\s*\}/, "AccessRuleType supports flat run_automations");
requirePattern("types/automation.ts", /export type AutomationType =/, "AutomationType replaces AutomationClass");
requirePattern("types/automation.ts", /export interface AutomationNode\b/, "AutomationNode unifies triggers and steps");
requirePattern("types/automation.ts", /outputs:\s*AutomationOutput\[\]/, "AutomationRun carries typed AutomationOutput outputs");
requirePattern("api/automation.ts", /\brun\s*\(/, "automation API exposes run()");
forbidPattern("api/automation.ts", /\bsend\s*\(/, "legacy automation.send() is removed in favor of automation.run()");
requirePattern("api/spaceProvider.ts", /connectHttpConnection\b/, "spaceProvider API exposes connectHttpConnection");
requirePattern("types/fulfillment.ts", /export type FulfillmentDestination =/, "FulfillmentDestination models address or erased");
forbidPattern("types/order.ts", /\bOrderPrivacy\b/, "OrderPrivacy was removed in Plan 6");
requirePattern("types/order.ts", /export function isOrderLinePending\(/, "OrderLineStatus helper isOrderLinePending is exported");
requirePattern("types/order.ts", /export function isOrderBookingConfirmed\(/, "OrderBookingStatus helper isOrderBookingConfirmed is exported");
requirePattern("types/return.ts", /export type ReceivedPieces =/, "ReturnComponent uses ReceivedPieces");
requirePattern("types/cart.ts", /export interface QuoteTotals \{[^}]*due_now: number;/, "QuoteTotals includes due_now");
requirePattern("types/space.ts", /export type NetworkPeopleScope =/, "NetworkPeopleScope models isolated, shared, or hybrid");
requirePattern("types/accessOffering.ts", /export type OneTimeStay =/, "OneTimeStay is declared explicitly without Exclude");
requirePattern("types/space.ts", /effective_residency:\s*DataResidency/, "SpaceDto exposes computed effective_residency");
forbidPattern("clientStore/initialize.ts", /automation:\s*client\.automation\b/, "storefront exposes space-bound automation facade rather than client.automation");
requirePattern("types/price.ts", /export interface StorefrontProductPrice extends StorefrontPrice\b/, "StorefrontProductPrice extends StorefrontPrice with pricing and deposit");
requirePattern("types/price.ts", /export interface StorefrontBookingPrice extends StorefrontPrice\b/, "StorefrontBookingPrice extends StorefrontPrice with pricing and deposit");
requirePattern("types/invoice.ts", /export type InvoiceCounterTarget =/, "InvoiceCounterTarget replaces count_id on invoice counter confirmation");

if (failures > 0) {
  console.error(`Found ${failures} public SDK surface issue(s).`);
  process.exit(1);
}
