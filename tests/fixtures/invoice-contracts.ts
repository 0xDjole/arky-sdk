import { createArky, epochMilliseconds, initialize, optionalEmail, optionalPhone, optionalText } from "arky-sdk";
import type { AttachOutsideInvoiceParams, CalendarDate, CorrectedInvoice, CreateOutsideCreditNoteParams, CreateMarketParams, DeletedResponse, ConfirmInvoiceCountersParams, EpochMilliseconds, FindOrderInvoicesParams, FindUnissuedOrderInvoicesParams, UnissuedOrderInvoice, UnissuedInvoiceReason, UnissuedInvoiceExplanation, FiscalReceiptDetail, GetOrderInvoiceParams, OrderInvoice, InvoiceParty, InvoicePartyInput, InvoicePartyTax, InvoiceCounter, InvoiceCounterTarget, NumberingStatus, OrderInvoiceDocument, InvoiceFiscalReceipt, InvoiceFiscalReceiptNumber, OptionalText, InvoiceItem, OrderInvoiceLine, InvoicePaymentDetails, InvoicePaymentReference, InvoicePlace, InvoicePurchaseOrder, InvoiceSupply, InvoiceTaxCalculation, InvoiceTotalGroup, OrderInvoiceType, OrderInvoiceTypeName, OrderInvoiceFindParams, IssuedInvoice, OptionalLocalizedText, OptionalSellerTax, TaxMode, IssueFiscalReceiptsParams, IssueOrderInvoiceParams, OptionalAddress, OptionalAddressInput, Order, OrderInvoiceSummary, OrderInvoiceSummaryType, StorefrontOrderInvoiceParams, OutsideDocument, PostalAddress, PostalAddressInput, ReissuedOrderInvoice, ReissueOrderInvoiceParams, Market, SellerInvoicing, MarketSeller, SellerBankAccount, SellerPaymentReference, SellerTax, TaxRate, UpdateMarketParams } from 'arky-sdk';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;
type OrderApi = Arky["commerce"]["order"];
type InvoiceApi = Arky["commerce"]["orderInvoice"];
type SpaceApi = Arky["space"];

const issuedAt = epochMilliseconds(1_788_870_000_000);

const sellerAddress: PostalAddress = {
  name: optionalText(null),
  company: optionalText("Klinika d.o.o."),
  street1: optionalText("Titova 1"),
  street2: optionalText(null),
  city: optionalText("Sarajevo"),
  state: optionalText(null),
  postal_code: optionalText("71000"),
  country: "BA",
  phone: optionalPhone(null),
  email: optionalEmail(null),
};

const invoiceDocument: OrderInvoiceDocument = {
  number: { sequence: 17, text: "2026-000017" },
  issued_at: issuedAt,
  issued_on: "2026-09-08",
  order_number: "1042",
  language: "bs-BA",
  seller: {
    name: "Klinika d.o.o.",
    address: sellerAddress,
    tax: { type: "not_vat_registered", tax_id: "4200000000000" },
    footer: { type: "none" },
  },
  party: { type: "identity", name: "Ana Party", address: { type: "address", address: sellerAddress } },
  place: { type: "office" },
  supplied: { type: "period", from: "2026-09-01", to: "2026-09-08" },
  currency: "bam",
  tax_mode: "exclusive",
  lines: [
    {
      target: { type: "booking", order_line_id: "19f4bc18-4259-46b8-b5ef-3579d1dac971" },
      item: { type: "named", name: "Consultation", unit: "h" },
      quantity: 1,
      unit_price: 5000,
      discount: 0,
      tax: { type: "not_taxable", reason: "Health care" },
    },
  ],
  totals: { net: 5000, groups: [{ type: "not_taxable", reason: "Health care", base: 5000 }], gross: 5000 },
};

export const issued: OrderInvoice = {
  id: "5d1c7e93-2a46-4b08-9f3e-6c0a8d2b4e71",
  space_id: "74f46c74-7776-47f4-a249-a57b80af62bb",
  order_id: "030a5ec0-eccf-430c-8c0a-3a68c842de1f",
  type: {
    type: "issued",
    invoice: {
      document: invoiceDocument,
      payment_details: { type: "due", amount: 5000, due_on: "2026-09-22" },
      fiscal_receipt_ids: ["3c8e1a64-7b29-4d05-9f3e-2a6c8b0d4e17"],
      memo: { type: "text", text: "Thank you" },
    },
  },
  fiscal_receipts: [{ fiscal_receipt_id: "3c8e1a64-7b29-4d05-9f3e-2a6c8b0d4e17", number: { type: "pending" } }],
  created_at: issuedAt,
  updated_at: issuedAt,
};

export const outside: OrderInvoice = {
  ...issued,
  type: { type: "outside_invoice", number: "R-2026-17", issued_on: "2026-04-01", document: { type: "link", url: "https://accounting.example.test/r-2026-17" } },
  fiscal_receipts: [],
};

export type InvoiceContract = [
  Assert<Equal<Order["invoices"], OrderInvoiceSummary[] | undefined>>,
  Assert<Equal<OrderInvoiceSummary, { id: string; type: OrderInvoiceSummaryType; created_at: EpochMilliseconds }>>,
  Assert<Missing<Extract<OrderInvoiceSummaryType, { type: "issued" }>, "seller" | "buyer" | "lines" | "document">>,
  Assert<Equal<Extract<OrderInvoiceSummaryType, { type: "credit_note" }>, { type: "credit_note"; order_invoice_id: string; number: string; issued_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<OrderInvoiceSummaryType, { type: "reversal" }>, { type: "reversal"; order_invoice_id: string; number: string; issued_at: EpochMilliseconds }>>,
  Assert<Equal<Extract<OrderInvoiceSummaryType, { type: "outside_invoice" }>, { type: "outside_invoice"; number: string; issued_on: CalendarDate; document: OutsideDocument }>>,
  Assert<Equal<Extract<OrderInvoiceSummaryType, { type: "outside_credit_note" }>, { type: "outside_credit_note"; order_invoice_id: string; number: string; issued_on: CalendarDate; document: OutsideDocument }>>,
  Assert<Equal<OrderInvoiceType["type"], "unissued" | "issued" | "reversed" | "credit_note" | "reversal" | "outside_invoice" | "outside_credit_note">>,
  Assert<Equal<OrderInvoiceSummaryType["type"], OrderInvoiceType["type"]>>,
  Assert<Equal<keyof OrderInvoice, "id" | "space_id" | "order_id" | "type" | "fiscal_receipts" | "created_at" | "updated_at">>,
  Assert<Missing<OrderInvoice, "number" | "url" | "lines">>,
  Assert<Equal<OrderInvoice["fiscal_receipts"], InvoiceFiscalReceipt[]>>,
  Assert<Equal<InvoiceFiscalReceipt, { fiscal_receipt_id: string; number: InvoiceFiscalReceiptNumber }>>,
  Assert<Equal<InvoiceFiscalReceiptNumber, { type: "pending" } | { type: "issued"; number: string }>>,
  Assert<Equal<Extract<OrderInvoiceType, { type: "issued" }>, { type: "issued"; invoice: IssuedInvoice }>>,
  Assert<Equal<IssuedInvoice, { document: OrderInvoiceDocument; payment_details: InvoicePaymentDetails; fiscal_receipt_ids: string[]; memo: OptionalText }>>,
  Assert<Equal<Extract<OrderInvoiceType, { type: "reversed" }>, { type: "reversed"; invoice: IssuedInvoice }>>,
  Assert<Equal<Extract<OrderInvoiceType, { type: "credit_note" }>, { type: "credit_note"; document: OrderInvoiceDocument; corrects: CorrectedInvoice; order_credit_id: string }>>,
  Assert<Equal<Extract<OrderInvoiceType, { type: "reversal" }>, { type: "reversal"; document: OrderInvoiceDocument; corrects: CorrectedInvoice; reason: string }>>,
  Assert<Equal<Extract<OrderInvoiceType, { type: "outside_invoice" }>, { type: "outside_invoice"; number: string; issued_on: CalendarDate; document: OutsideDocument }>>,
  Assert<Equal<Extract<OrderInvoiceType, { type: "outside_credit_note" }>, { type: "outside_credit_note"; order_invoice_id: string; order_credit_id: string; number: string; issued_on: CalendarDate; document: OutsideDocument }>>,
  Assert<Equal<OutsideDocument, { type: "link"; url: string } | { type: "paper" }>>,
  Assert<Equal<CorrectedInvoice, { order_invoice_id: string; number: string; issued_on: CalendarDate }>>,
  Assert<Equal<keyof OrderInvoiceDocument, "number" | "issued_at" | "issued_on" | "order_number" | "language" | "seller" | "party" | "place" | "supplied" | "currency" | "tax_mode" | "lines" | "totals">>,
  Assert<Equal<OrderInvoiceDocument["number"], { sequence: number; text: string }>>,
  Assert<Equal<keyof OrderInvoiceDocument["seller"], "name" | "address" | "tax" | "footer">>,
  Assert<Equal<OrderInvoiceDocument["seller"]["footer"], OptionalText>>,
  Assert<Equal<OptionalText, { type: "none" } | { type: "text"; text: string }>>,
  Assert<Equal<InvoiceParty["type"], "identity" | "company" | "company_location">>,
  Assert<Equal<Extract<InvoiceParty, { type: "identity" }>["address"], OptionalAddress>>,
  Assert<Equal<Extract<InvoiceParty, { type: "company_location" }>, { type: "company_location"; company_name: string; location_name: string; address: PostalAddress; tax: InvoicePartyTax; purchase_order: InvoicePurchaseOrder }>>,
  Assert<Equal<InvoicePartyTax["type"], "standard" | "reverse_charge" | "party_exempt">>,
  Assert<Equal<Extract<InvoicePartyTax, { type: "reverse_charge" }>["registrations"], ({ type: "tax_id"; country: string; region: OptionalText; identifier: string } | { type: "vat_id"; country: string; identifier: string })[]>>,
  Assert<Equal<InvoicePurchaseOrder, { type: "none" } | { type: "number"; number: string }>>,
  Assert<Equal<InvoicePlace, { type: "office" } | { type: "location"; address: PostalAddress }>>,
  Assert<Equal<InvoiceSupply, { type: "on"; date: CalendarDate } | { type: "period"; from: CalendarDate; to: CalendarDate }>>,
  Assert<Equal<OrderInvoiceDocument["tax_mode"], TaxMode>>,
  Assert<Equal<TaxMode, "exclusive" | "inclusive">>,
  Assert<Equal<keyof OrderInvoiceLine, "target" | "item" | "quantity" | "unit_price" | "discount" | "tax">>,
  Assert<Equal<InvoiceItem, { type: "named"; name: string; unit: string } | { type: "coded"; code: string; name: string; unit: string }>>,
  Assert<Equal<InvoiceTaxCalculation, { type: "percentage"; rate: TaxRate; base: number } | { type: "fixed_per_unit"; unit_amount: number; units: number } | { type: "fixed_part"; unit_amount: number }>>,
  Assert<Equal<InvoiceTotalGroup["type"], "percentage" | "fixed_per_unit" | "fixed_part" | "not_collecting" | "not_taxable" | "zero_rated" | "exempt" | "reverse_charge" | "party_exempt">>,
  Assert<Equal<OrderInvoiceDocument["totals"], { net: number; groups: InvoiceTotalGroup[]; gross: number }>>,
  Assert<Equal<InvoicePaymentDetails["type"], "paid" | "due" | "due_by_bank_transfer">>,
  Assert<Equal<Extract<InvoicePaymentDetails, { type: "due" }>, { type: "due"; amount: number; due_on: CalendarDate }>>,
  Assert<Equal<Extract<InvoicePaymentDetails, { type: "due_by_bank_transfer" }>["reference"], InvoicePaymentReference>>,
  Assert<Equal<InvoicePaymentReference, { type: "plain"; reference: string } | { type: "model97"; reference: string } | { type: "creditor"; reference: string }>>,
  Assert<Equal<OptionalText, { type: "none" } | { type: "text"; text: string }>>,
  Assert<Equal<OrderInvoice["updated_at"], EpochMilliseconds>>,
  Assert<Equal<keyof FindOrderInvoicesParams, "space_id" | "order_id" | "order_ids" | "number" | "document_at_from" | "document_at_to" | "limit" | "cursor">>,
  Assert<Equal<{ space_id: string; order_id: string; document_at_from: EpochMilliseconds } extends FindOrderInvoicesParams ? true : false, false>>,
  Assert<Equal<{ space_id: string; order_ids: string[]; limit: number } extends FindOrderInvoicesParams ? true : false, false>>,
  Assert<Equal<{ space_id: string; number: string } extends FindOrderInvoicesParams ? true : false, true>>,
  Assert<Equal<{ space_id: string; document_at_from: EpochMilliseconds; limit: number } extends FindOrderInvoicesParams ? true : false, true>>,
  Assert<Missing<OrderApi, "invoice">>,
  Assert<Equal<keyof InvoiceApi, "find" | "findUnissued" | "get" | "issue" | "reissue" | "attachOutside" | "detachOutside" | "createOutsideCreditNote" | "deleteOutsideCreditNote">>,
  Assert<Missing<InvoiceApi, "create" | "delete" | "getLines">>,
  Assert<Missing<OrderApi, "addInvoice" | "deleteInvoice">>,
  Assert<Equal<Awaited<ReturnType<InvoiceApi["issue"]>>, OrderInvoice>>,
  Assert<Equal<keyof IssueOrderInvoiceParams, "space_id" | "order_id" | "party" | "memo">>,
  Assert<Equal<IssueOrderInvoiceParams["party"], InvoicePartyInput>>,
  Assert<Equal<IssueOrderInvoiceParams["memo"], OptionalText>>,
  Assert<Equal<ReissueOrderInvoiceParams["memo"], OptionalText>>,
  Assert<Equal<InvoicePartyInput["type"], "order" | "identity" | "company" | "company_location">>,
  Assert<Equal<Extract<InvoicePartyInput, { type: "identity" }>["address"], OptionalAddressInput>>,
  Assert<Equal<Extract<InvoicePartyInput, { type: "company" }>, { type: "company"; name: string; address: PostalAddressInput; tax: InvoicePartyTax; purchase_order: InvoicePurchaseOrder }>>,
  Assert<Equal<AttachOutsideInvoiceParams["document"], OutsideDocument>>,
  Assert<Missing<AttachOutsideInvoiceParams, "url">>,
  Assert<Equal<CreateOutsideCreditNoteParams["document"], OutsideDocument>>,
  Assert<Missing<CreateOutsideCreditNoteParams, "url">>,
  Assert<Equal<Awaited<ReturnType<InvoiceApi["reissue"]>>, ReissuedOrderInvoice>>,
  Assert<Equal<keyof ReissuedOrderInvoice, "reversed" | "reversal" | "invoice">>,
  Assert<Equal<Awaited<ReturnType<InvoiceApi["deleteOutsideCreditNote"]>>, DeletedResponse>>,
  Assert<Equal<Awaited<ReturnType<InvoiceApi["get"]>>, OrderInvoice>>,
  Assert<Equal<Parameters<InvoiceApi["get"]>[0], GetOrderInvoiceParams>>,
  Assert<Equal<Awaited<ReturnType<ReturnType<typeof initialize>["commerce"]["order"]["getInvoice"]>>, OrderInvoice>>,
  Assert<Equal<Parameters<ReturnType<typeof initialize>["commerce"]["order"]["getInvoice"]>[0], Omit<StorefrontOrderInvoiceParams, "space_id">>>,
  Assert<Equal<Extract<keyof SpaceApi, "seller" | "invoicing">, never>>,
  Assert<Equal<SellerInvoicing, { type: "none"; tax: OptionalSellerTax } | { type: "outside"; tax: OptionalSellerTax } | { type: "platform"; tax: SellerTax; bank_account: SellerBankAccount; invoice_footer: OptionalLocalizedText }>>,
  Assert<Equal<OptionalSellerTax, { type: "none" } | { type: "tax"; tax: SellerTax }>>,
  Assert<Equal<OptionalLocalizedText, { type: "none" } | { type: "text"; text: Record<string, string> }>>,
  Assert<Equal<keyof SpaceApi["invoiceCounters"], "find" | "confirm">>,
  Assert<Equal<NumberingStatus, { type: "open" } | { type: "held_after_restore" }>>,
  Assert<Equal<keyof InvoiceCounter, "space_id" | "target" | "last_number" | "status" | "created_at" | "updated_at">>,
  Assert<Equal<ConfirmInvoiceCountersParams, { space_id: string; target: InvoiceCounterTarget; expected_updated_at: EpochMilliseconds; next_number: number }>>,
  Assert<Equal<SellerTax, { type: "vat_registered"; tax_id: string; vat_id: string } | { type: "not_vat_registered"; tax_id: string }>>,
  Assert<Equal<SellerBankAccount, { type: "none" } | { type: "account"; bank: string; account: string; reference: SellerPaymentReference }>>,
  Assert<Equal<SellerPaymentReference, { type: "plain" } | { type: "model97" } | { type: "creditor" }>>,
  Assert<Equal<OptionalText, { type: "none" } | { type: "text"; text: string }>>,
  Assert<Equal<keyof MarketSeller, "name" | "address" | "timezone" | "invoicing">>,
  Assert<Equal<MarketSeller["address"], PostalAddress>>,
  Assert<Equal<MarketSeller["timezone"], string>>,
  Assert<Missing<MarketSeller, "tax">>,
  Assert<Equal<MarketSeller["invoicing"], SellerInvoicing>>,
  Assert<Equal<Market["seller"], MarketSeller>>,
  Assert<Equal<CreateMarketParams["seller"], MarketSeller>>,
  Assert<Equal<UpdateMarketParams["seller"], MarketSeller | undefined>>,
  Assert<Equal<keyof OrderApi["fiscalReceipt"], "find" | "findByOrder" | "get" | "copy" | "correct" | "settle" | "resendToTaxOffice" | "issue">>,
  Assert<Equal<Parameters<OrderApi["fiscalReceipt"]["issue"]>[0], IssueFiscalReceiptsParams>>,
  Assert<Equal<IssueFiscalReceiptsParams, { space_id: string; order_id: string; fiscal_device_id: string; cashier_name: string; cashier_tax_id: string | null }>>,
  Assert<Equal<Awaited<ReturnType<OrderApi["fiscalReceipt"]["issue"]>>, FiscalReceiptDetail[]>>,
];

export type UnissuedContracts = [
  Assert<Equal<keyof FindUnissuedOrderInvoicesParams, "space_id" | "reason" | "limit" | "cursor">>,
  Assert<Equal<UnissuedInvoiceReason, { type: "awaiting_outside_number" } | { type: "awaiting_receipts" } | { type: "counter_held" } | { type: "blocked" }>>,
  Assert<Equal<UnissuedInvoiceExplanation["type"], "ready" | "paused" | "awaiting_outside_number" | "blocked">>,
  Assert<Equal<Awaited<ReturnType<InvoiceApi["findUnissued"]>>["items"][number], UnissuedOrderInvoice>>,
  Assert<Equal<Awaited<ReturnType<InvoiceApi["detachOutside"]>>, OrderInvoice | null>>,
  Assert<Equal<keyof AttachOutsideInvoiceParams, "space_id" | "order_id" | "expected_updated_at" | "number" | "issued_on" | "document">>,
  Assert<Equal<AttachOutsideInvoiceParams["expected_updated_at"], EpochMilliseconds | undefined>>,
];

type FoundInvoices = Awaited<ReturnType<typeof findInvoices>>;

export const invoiceList = {
  space_id: "74f46c74-7776-47f4-a249-a57b80af62bb",
  index: "order_invoices",
  query: "2026-0000",
  type: "unissued",
  unissued_reason: { type: "blocked" },
  currency: "bam",
  document_at_from: issuedAt,
  document_at_to: issuedAt,
  created_at_from: issuedAt,
  created_at_to: issuedAt,
  credited_invoice_id: "5d1c7e93-2a46-4b08-9f3e-6c0a8d2b4e71",
  order_credit_id: "9a2f4c68-1b53-4e07-8d9c-3f5b7a1e6d40",
  order_id: "030a5ec0-eccf-430c-8c0a-3a68c842de1f",
  sort_field: "document_at",
  sort_direction: "desc",
  limit: 20,
} satisfies OrderInvoiceFindParams;

export function findInvoices(api: InvoiceApi) {
  return api.find(invoiceList);
}

export function findInvoicesOfOrder(api: InvoiceApi) {
  return api.find({ space_id: "74f46c74-7776-47f4-a249-a57b80af62bb", order_id: "030a5ec0-eccf-430c-8c0a-3a68c842de1f" });
}

export type InvoiceListContracts = [
  Assert<Equal<FoundInvoices["items"], OrderInvoice[]>>,
  Assert<Equal<Awaited<ReturnType<typeof findInvoicesOfOrder>>["items"], OrderInvoice[]>>,
  Assert<Equal<NonNullable<OrderInvoiceFindParams["type"]>, OrderInvoiceTypeName>>,
  Assert<Equal<NonNullable<OrderInvoiceFindParams["unissued_reason"]>, UnissuedInvoiceReason>>,
  Assert<Equal<NonNullable<OrderInvoiceFindParams["sort_field"]>, "document_at" | "number" | "created_at" | "updated_at">>,
  Assert<Missing<OrderInvoiceFindParams, "order_ids" | "number">>
];
