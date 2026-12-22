import type { CalendarDate, EpochMilliseconds } from "./time";
import type { Currency, OptionalAddress, PostalAddress, PostalAddressInput, TaxRate, UnitSpan } from "./common";

export type DocumentItem =
  | { type: "none" }
  | { type: "named"; name: string; unit: string }
  | { type: "coded"; code: string; name: string; unit: string };

export interface InvoiceNumber {
  sequence: number;
  text: string;
}

export type InvoiceSellerTax =
  | { type: "vat_registered"; tax_id: string; vat_id: string }
  | { type: "not_vat_registered"; tax_id: string };

export type OptionalText =
  | { type: "none" }
  | { type: "text"; text: string };

export interface InvoiceSeller {
  name: string;
  address: PostalAddress;
  tax: InvoiceSellerTax;
  footer: OptionalText;
}

export interface InvoiceTaxRegistration {
  country: string;
  region: string | null;
  identifier: string;
}

export type InvoiceBuyerTax =
  | { type: "standard"; registrations: InvoiceTaxRegistration[] }
  | { type: "reverse_charge"; registration: InvoiceTaxRegistration }
  | { type: "exempt"; reason: string; registrations: InvoiceTaxRegistration[] };

export type InvoicePurchaseOrder =
  | { type: "none" }
  | { type: "number"; number: string };

export type InvoiceBuyer =
  | { type: "identity"; name: string; address: OptionalAddress }
  | { type: "company"; name: string; address: PostalAddress; tax: InvoiceBuyerTax; purchase_order: InvoicePurchaseOrder }
  | {
      type: "company_location";
      company_name: string;
      location_name: string;
      address: PostalAddress;
      tax: InvoiceBuyerTax;
      purchase_order: InvoicePurchaseOrder;
    };

export type InvoicePlace =
  | { type: "office" }
  | { type: "location"; address: PostalAddress };

export type InvoiceSupply =
  | { type: "on"; date: CalendarDate }
  | { type: "period"; from: CalendarDate; to: CalendarDate };

export type InvoicePricing = "tax_included" | "tax_excluded";

export type InvoiceTarget =
  | { type: "product"; line_id: string; span: UnitSpan }
  | { type: "booking"; line_id: string }
  | { type: "subscription"; line_id: string }
  | { type: "delivery"; delivery_id: string };

export type InvoiceItem =
  | { type: "named"; name: string; unit: string }
  | { type: "coded"; code: string; name: string; unit: string };

export type InvoiceTaxCalculation =
  | { type: "percentage"; rate: TaxRate; base: number }
  | { type: "fixed_per_unit"; unit_amount: number; units: number };

export interface OrderInvoiceTaxLine {
  title: string;
  code: string | null;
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
  | { type: "buyer_exempt" };

export interface OrderInvoiceLine {
  target: InvoiceTarget;
  item: InvoiceItem;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: InvoiceLineTax;
}

export type InvoiceTotalGroup =
  | { type: "percentage"; title: string; code: string | null; rate: TaxRate; base: number; amount: number }
  | { type: "fixed_per_unit"; title: string; code: string | null; unit_amount: number; units: number; amount: number }
  | { type: "not_collecting"; reason: string; base: number }
  | { type: "not_taxable"; reason: string; base: number }
  | { type: "zero_rated"; reason: string; base: number }
  | { type: "exempt"; reason: string; base: number }
  | { type: "reverse_charge"; base: number }
  | { type: "buyer_exempt"; base: number };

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
  buyer: InvoiceBuyer;
  place: InvoicePlace;
  supplied: InvoiceSupply;
  currency: Currency;
  pricing: InvoicePricing;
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
  invoice_id: string;
  number: string;
  issued_on: CalendarDate;
}

export type CreditNoteSource = "cancellation" | "return" | "space" | "booking_supplement_removed" | "platform";

export type OutsideInvoiceDocument =
  | { type: "link"; url: string }
  | { type: "paper" };

export type OutsideCreditNoteDocument =
  | { type: "link"; url: string }
  | { type: "paper" };

export type UnissuedInvoiceReason = "awaiting_outside_number" | "awaiting_receipts" | "counter_held" | "blocked";

export type UnissuedInvoiceExplanation =
  | { type: "ready" }
  | { type: "paused" }
  | { type: "awaiting_outside_number" }
  | { type: "blocked"; code: string; message: string };

export interface UnissuedOrderInvoice extends OrderInvoice {
  type: { type: "unissued_invoice"; reason: UnissuedInvoiceReason };
  explanation: UnissuedInvoiceExplanation;
}

export type OrderInvoiceType =
  | { type: "unissued_invoice"; reason: UnissuedInvoiceReason }
  | {
      type: "invoice";
      document: OrderInvoiceDocument;
      payment_details: InvoicePaymentDetails;
      fiscal_receipt_ids: string[];
      memo: OptionalText;
    }
  | {
      type: "reversed_invoice";
      document: OrderInvoiceDocument;
      payment_details: InvoicePaymentDetails;
      fiscal_receipt_ids: string[];
      memo: OptionalText;
    }
  | {
      type: "credit_note";
      document: OrderInvoiceDocument;
      corrects: CorrectedInvoice;
      order_credit_id: string;
      source: CreditNoteSource;
    }
  | { type: "reversal"; document: OrderInvoiceDocument; corrects: CorrectedInvoice; reason: string }
  | { type: "outside_invoice"; number: string; document: OutsideInvoiceDocument }
  | {
      type: "outside_credit_note";
      invoice_id: string;
      order_credit_id: string;
      number: string;
      document: OutsideCreditNoteDocument;
    };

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

export type InvoiceBuyerInput =
  | { type: "order" }
  | { type: "identity"; name: string; address: OptionalAddress }
  | { type: "company"; name: string; address: PostalAddressInput; tax: InvoiceBuyerTax; purchase_order: InvoicePurchaseOrder }
  | {
      type: "company_location";
      company_name: string;
      location_name: string;
      address: PostalAddressInput;
      tax: InvoiceBuyerTax;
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

export interface FindOrderInvoicesParams {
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

export type FindInvoicesParams =
  | FindSpaceInvoicesParams
  | FindOrderInvoicesParams
  | FindInvoicesByOrdersParams
  | FindInvoicesByNumberParams;

export interface GetInvoiceParams {
  space_id: string;
  invoice_id: string;
  order_id?: string;
}

export interface IssueInvoiceParams {
  space_id: string;
  order_id: string;
  buyer: InvoiceBuyerInput;
  memo: OptionalText;
}

export interface ReissueInvoiceParams {
  space_id: string;
  invoice_id: string;
  expected_updated_at: EpochMilliseconds;
  reversal_id: string;
  new_invoice_id: string;
  reason: string;
  buyer: InvoiceBuyerInput;
  memo: OptionalText;
  void_order_credit_ids: string[];
}

export interface ReissuedInvoice {
  reversed: OrderInvoice;
  reversal: OrderInvoice;
  invoice: OrderInvoice;
}

export interface AttachOutsideInvoiceParams {
  space_id: string;
  order_id: string;
  number: string;
  document: OutsideInvoiceDocument;
}

export interface DetachOutsideInvoiceParams {
  space_id: string;
  invoice_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface CreateOutsideCreditNoteParams {
  space_id: string;
  invoice_id: string;
  id: string;
  order_credit_id: string;
  number: string;
  document: OutsideCreditNoteDocument;
}

export interface DeleteOutsideCreditNoteParams {
  space_id: string;
  invoice_id: string;
  expected_updated_at: EpochMilliseconds;
}

export type InvoiceNumbersSeries =
  | { type: "space" }
  | { type: "croatia_device"; fiscal_device_id: string };

export type NumberingStatus = "open" | "held_after_restore";

export interface InvoiceNumbers {
  id: string;
  space_id: string;
  series: InvoiceNumbersSeries;
  year: number;
  last_number: number;
  status: NumberingStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindInvoiceNumbersParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface ConfirmInvoiceNumbersParams {
  space_id: string;
  count_id: string;
  expected_updated_at: EpochMilliseconds;
  next_number: number;
}

export interface FindUnissuedInvoicesParams {
  space_id: string;
  reason: UnissuedInvoiceReason;
  limit?: number;
  cursor?: string | null;
}
