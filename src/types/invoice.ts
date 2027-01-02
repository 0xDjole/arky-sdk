import type { CalendarDate, EpochMilliseconds } from "./time";
import type {
  Currency,
  OptionalAddress,
  OptionalAddressInput,
  OptionalText,
  PostalAddress,
  PostalAddressInput,
  SortDirection,
  TaxMode,
  TaxRate,
  UnitSpan,
} from "./common";
import type { SellerTax } from "./market";

export type DocumentItem =
  | { type: "none" }
  | { type: "named"; name: string; unit: string }
  | { type: "coded"; code: string; name: string; unit: string };

export interface InvoiceNumber {
  sequence: number;
  text: string;
}

export interface InvoiceSeller {
  name: string;
  address: PostalAddress;
  tax: SellerTax;
  footer: OptionalText;
}

export type InvoiceTaxRegistration =
  | { type: "tax_id"; country: string; region: OptionalText; identifier: string }
  | { type: "vat_id"; country: string; identifier: string };

export type InvoicePartyTax =
  | { type: "standard"; registrations: InvoiceTaxRegistration[] }
  | { type: "reverse_charge"; registrations: InvoiceTaxRegistration[] }
  | { type: "party_exempt"; reason: string; registrations: InvoiceTaxRegistration[] };

export type InvoicePurchaseOrder =
  | { type: "none" }
  | { type: "number"; number: string };

export type InvoiceParty =
  | { type: "identity"; name: string; address: OptionalAddress }
  | { type: "company"; name: string; address: PostalAddress; tax: InvoicePartyTax; purchase_order: InvoicePurchaseOrder }
  | {
      type: "company_location";
      company_name: string;
      location_name: string;
      address: PostalAddress;
      tax: InvoicePartyTax;
      purchase_order: InvoicePurchaseOrder;
    };

export type InvoicePlace =
  | { type: "office" }
  | { type: "location"; address: PostalAddress };

export type InvoiceSupply =
  | { type: "on"; date: CalendarDate }
  | { type: "period"; from: CalendarDate; to: CalendarDate };

export type DocumentLineTarget =
  | { type: "product"; order_line_id: string; units: UnitSpan }
  | { type: "booking"; order_line_id: string }
  | { type: "rental"; order_line_id: string }
  | { type: "subscription"; order_line_id: string }
  | { type: "delivery"; order_delivery_id: string }
  | { type: "custom"; order_line_id: string };

export type InvoiceItem =
  | { type: "named"; name: string; unit: string }
  | { type: "coded"; code: string; name: string; unit: string };

export type InvoiceTaxCalculation =
  | { type: "percentage"; rate: TaxRate; base: number }
  | { type: "fixed_per_unit"; unit_amount: number; units: number }
  | { type: "fixed_part"; unit_amount: number };

export interface OrderInvoiceTaxLine {
  title: string;
  code: OptionalText;
  calculation: InvoiceTaxCalculation;
  amount: number;
}

export type InvoiceLineTax =
  | { type: "rates"; lines: OrderInvoiceTaxLine[] }
  | { type: "not_collecting"; reason: string }
  | { type: "not_taxable"; reason: string }
  | { type: "zero_rated"; reason: string }
  | { type: "exempt"; reason: string }
  | { type: "reverse_charge" }
  | { type: "party_exempt" };

export interface OrderInvoiceLine {
  target: DocumentLineTarget;
  item: InvoiceItem;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: InvoiceLineTax;
}

export type InvoiceTotalGroup =
  | { type: "percentage"; title: string; code: OptionalText; rate: TaxRate; base: number; amount: number }
  | { type: "fixed_per_unit"; title: string; code: OptionalText; unit_amount: number; units: number; amount: number }
  | { type: "fixed_part"; title: string; code: OptionalText; unit_amount: number; amount: number }
  | { type: "not_collecting"; reason: string; base: number }
  | { type: "not_taxable"; reason: string; base: number }
  | { type: "zero_rated"; reason: string; base: number }
  | { type: "exempt"; reason: string; base: number }
  | { type: "reverse_charge"; base: number }
  | { type: "party_exempt"; base: number };

export interface InvoiceTotals {
  net: number;
  groups: InvoiceTotalGroup[];
  gross: number;
}

export interface OrderInvoiceDocument {
  number: InvoiceNumber;
  issued_at: EpochMilliseconds;
  issued_on: CalendarDate;
  order_number: string;
  language: string;
  seller: InvoiceSeller;
  party: InvoiceParty;
  place: InvoicePlace;
  supplied: InvoiceSupply;
  currency: Currency;
  tax_mode: TaxMode;
  lines: OrderInvoiceLine[];
  totals: InvoiceTotals;
}

export type InvoicePaymentReference =
  | { type: "plain"; reference: string }
  | { type: "model97"; reference: string }
  | { type: "creditor"; reference: string };

export type InvoicePaymentDetails =
  | { type: "paid" }
  | { type: "due"; amount: number; due_on: CalendarDate }
  | {
      type: "due_by_bank_transfer";
      amount: number;
      due_on: CalendarDate;
      bank: string;
      account: string;
      reference: InvoicePaymentReference;
    };

export interface CorrectedInvoice {
  order_invoice_id: string;
  number: string;
  issued_on: CalendarDate;
}

export type OutsideDocument =
  | { type: "link"; url: string }
  | { type: "paper" };

export type UnissuedInvoiceReason =
  | { type: "awaiting_outside_number" }
  | { type: "awaiting_receipts" }
  | { type: "counter_held" }
  | { type: "blocked" };

export type UnissuedInvoiceExplanation =
  | { type: "ready" }
  | { type: "paused" }
  | { type: "awaiting_outside_number" }
  | { type: "blocked"; code: string; message: string };

export interface UnissuedOrderInvoice extends OrderInvoice {
  type: { type: "unissued"; reason: UnissuedInvoiceReason };
  explanation: UnissuedInvoiceExplanation;
}

export interface IssuedInvoice {
  document: OrderInvoiceDocument;
  payment_details: InvoicePaymentDetails;
  fiscal_receipt_ids: string[];
  memo: OptionalText;
}

export type OrderInvoiceType =
  | { type: "unissued"; reason: UnissuedInvoiceReason }
  | { type: "issued"; invoice: IssuedInvoice }
  | { type: "reversed"; invoice: IssuedInvoice }
  | { type: "credit_note"; document: OrderInvoiceDocument; corrects: CorrectedInvoice; order_credit_id: string }
  | { type: "reversal"; document: OrderInvoiceDocument; corrects: CorrectedInvoice; reason: string }
  | { type: "outside_invoice"; number: string; issued_on: CalendarDate; document: OutsideDocument }
  | {
      type: "outside_credit_note";
      order_invoice_id: string;
      order_credit_id: string;
      number: string;
      issued_on: CalendarDate;
      document: OutsideDocument;
    };

export type OrderInvoiceTypeName = OrderInvoiceType["type"];

export type InvoiceFiscalReceiptNumber =
  | { type: "pending" }
  | { type: "issued"; number: string };

export interface InvoiceFiscalReceipt {
  fiscal_receipt_id: string;
  number: InvoiceFiscalReceiptNumber;
}

export interface OrderInvoice {
  id: string;
  space_id: string;
  order_id: string;
  type: OrderInvoiceType;
  fiscal_receipts: InvoiceFiscalReceipt[];
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type InvoicePartyInput =
  | { type: "order" }
  | { type: "identity"; name: string; address: OptionalAddressInput }
  | { type: "company"; name: string; address: PostalAddressInput; tax: InvoicePartyTax; purchase_order: InvoicePurchaseOrder }
  | {
      type: "company_location";
      company_name: string;
      location_name: string;
      address: PostalAddressInput;
      tax: InvoicePartyTax;
      purchase_order: InvoicePurchaseOrder;
    };

export interface FindSpaceInvoicesParams {
  space_id: string;
  order_id?: never;
  order_ids?: never;
  number?: never;
  document_at_from?: EpochMilliseconds;
  document_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface FindInvoicesOfOrderParams {
  space_id: string;
  order_id: string;
  order_ids?: never;
  number?: never;
  document_at_from?: never;
  document_at_to?: never;
  limit?: number;
  cursor?: string | null;
}

export interface FindInvoicesByOrdersParams {
  space_id: string;
  order_id?: never;
  order_ids: string[];
  number?: never;
  document_at_from?: never;
  document_at_to?: never;
  limit?: never;
  cursor?: never;
}

export interface FindInvoicesByNumberParams {
  space_id: string;
  order_id?: never;
  order_ids?: never;
  number: string;
  document_at_from?: never;
  document_at_to?: never;
  limit?: never;
  cursor?: never;
}

export type FindOrderInvoicesParams =
  | FindSpaceInvoicesParams
  | FindInvoicesOfOrderParams
  | FindInvoicesByOrdersParams
  | FindInvoicesByNumberParams;

export interface OrderInvoiceFindParams {
  space_id: string;
  index: string;
  query?: string;
  order_id?: string;
  type?: OrderInvoiceTypeName;
  unissued_reason?: UnissuedInvoiceReason;
  currency?: Currency;
  credited_invoice_id?: string;
  order_credit_id?: string;
  document_at_from?: EpochMilliseconds;
  document_at_to?: EpochMilliseconds;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  sort_field?: "document_at" | "number" | "created_at" | "updated_at";
  sort_direction?: SortDirection;
  limit?: number;
  cursor?: string | null;
}

export interface GetOrderInvoiceParams {
  space_id: string;
  order_invoice_id: string;
  order_id?: string;
}

export interface IssueOrderInvoiceParams {
  space_id: string;
  order_id: string;
  party: InvoicePartyInput;
  memo: OptionalText;
}

export interface ReissueOrderInvoiceParams {
  space_id: string;
  order_invoice_id: string;
  expected_updated_at: EpochMilliseconds;
  reversal_id: string;
  new_invoice_id: string;
  reason: string;
  party: InvoicePartyInput;
  memo: OptionalText;
  void_order_credit_ids: string[];
}

export interface ReissuedOrderInvoice {
  reversed: OrderInvoice;
  reversal: OrderInvoice;
  invoice: OrderInvoice;
}

export interface AttachOutsideInvoiceParams {
  space_id: string;
  order_id: string;
  expected_updated_at?: EpochMilliseconds;
  number: string;
  issued_on: CalendarDate;
  document: OutsideDocument;
}

export interface DetachOutsideInvoiceParams {
  space_id: string;
  order_invoice_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateOutsideCreditNoteParams {
  space_id: string;
  order_invoice_id: string;
  id: string;
  order_credit_id: string;
  number: string;
  issued_on: CalendarDate;
  document: OutsideDocument;
}

export interface DeleteOutsideCreditNoteParams {
  space_id: string;
  order_invoice_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type NumberingStatus = { type: "open" } | { type: "held_after_restore" };

export interface InvoiceCounter {
  space_id: string;
  target: InvoiceCounterTarget;
  last_number: number;
  status: NumberingStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindInvoiceCountersParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export type InvoiceCounterTarget =
  | { type: "space_invoice"; year: number }
  | { type: "fiscal_device_receipt"; fiscal_device_id: string; year: number };

export interface ConfirmInvoiceCountersParams {
  space_id: string;
  target: InvoiceCounterTarget;
  expected_updated_at: EpochMilliseconds;
  next_number: number;
}

export interface FindUnissuedOrderInvoicesParams {
  space_id: string;
  reason: UnissuedInvoiceReason["type"];
  limit?: number;
  cursor?: string | null;
}
