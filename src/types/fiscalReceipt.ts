import type { EpochMilliseconds } from "./time";
import type { PostalAddress, ProviderEffectError, ProviderOperationClaim, TaxRate } from "./common";
import type { DocumentLineTarget } from "./invoice";

export interface FiscalPaymentPart {
  payment_id: string;
  amount: number;
}

export type FiscalReceiptWait =
  | { type: "none" }
  | { type: "receipt"; fiscal_receipt_id: string };

export type FiscalReceiptType =
  | { type: "sale"; payments: FiscalPaymentPart[]; waits_for: FiscalReceiptWait }
  | { type: "advance_goods"; payments: FiscalPaymentPart[]; waits_for: FiscalReceiptWait }
  | { type: "advance_target"; target: DocumentLineTarget; payments: FiscalPaymentPart[]; waits_for: FiscalReceiptWait }
  | { type: "next_advance"; advance_fiscal_receipt_id: string; payments: FiscalPaymentPart[] }
  | { type: "advance_settle"; advance_fiscal_receipt_id: string }
  | { type: "advance_return"; advance_fiscal_receipt_id: string; refund_id: string }
  | { type: "advance_correction"; advance_fiscal_receipt_id: string; reason: string }
  | { type: "final"; settle_fiscal_receipt_id: string; payments: FiscalPaymentPart[] }
  | { type: "refund"; original_fiscal_receipt_id: string; refund_id: string }
  | { type: "correction"; original_fiscal_receipt_id: string; reason: string }
  | { type: "copy"; original_fiscal_receipt_id: string };

export interface TaxCoreLine {
  target: DocumentLineTarget;
  name: string;
  unit: string;
  code: string;
  label: string;
  rate: TaxRate;
  quantity: number;
  unit_price: number;
}

export interface TaxCoreAdvanceLine {
  label: string;
  rate: TaxRate;
  amount: number;
}

export type TaxCoreDocumentType = "id_card" | "passport" | "personal_id" | "other";

export type TaxCoreParty =
  | { type: "anonymous" }
  | { type: "company"; tax_id: string }
  | { type: "identity_document"; document_type: TaxCoreDocumentType; number: string }
  | { type: "identity_document_erased"; document_type: TaxCoreDocumentType };

export type TaxCoreReceiptState =
  | { type: "requested" }
  | { type: "sending"; claim: ProviderOperationClaim }
  | { type: "done"; invoice_number: string; verification_url: string; signed_at: EpochMilliseconds; sdc_date_time: string }
  | { type: "confirmed_issued"; invoice_number: string; issued_at: EpochMilliseconds }
  | { type: "refused"; error: ProviderEffectError }
  | { type: "unknown"; error: ProviderEffectError }
  | { type: "answer_disagrees"; error: ProviderEffectError }
  | { type: "confirmed_not_issued" };

export interface TaxCoreItemsDocument {
  lines: TaxCoreLine[];
  cashier: string;
  party: TaxCoreParty;
  state: TaxCoreReceiptState;
}

export interface TaxCoreAdvancesDocument {
  lines: TaxCoreAdvanceLine[];
  cashier: string;
  party: TaxCoreParty;
  state: TaxCoreReceiptState;
}

export type FbihPrinterLabel = "A" | "E" | "K";

export interface FbihPrinterLine {
  target: DocumentLineTarget;
  name: string;
  unit: string;
  label: FbihPrinterLabel;
  quantity: number;
  unit_price: number;
}

export type FbihPrinterReceiptState =
  | { type: "requested" }
  | { type: "sending"; claim: ProviderOperationClaim }
  | { type: "done"; receipt_number: number; printed_at: EpochMilliseconds }
  | { type: "written_by_hand"; hand_number: string; written_at: EpochMilliseconds }
  | {
      type: "printing_after_hand";
      hand_number: string;
      written_at: EpochMilliseconds;
      claim: ProviderOperationClaim;
    }
  | {
      type: "done_after_hand";
      hand_number: string;
      written_at: EpochMilliseconds;
      receipt_number: number;
      printed_at: EpochMilliseconds;
    }
  | {
      type: "print_failed_after_hand";
      hand_number: string;
      written_at: EpochMilliseconds;
      error: ProviderEffectError;
    }
  | { type: "confirmed_issued"; receipt_number: number; issued_at: EpochMilliseconds }
  | { type: "refused"; error: ProviderEffectError }
  | { type: "unknown"; error: ProviderEffectError }
  | { type: "confirmed_not_issued" };

export interface FbihPrinterItemsDocument {
  lines: FbihPrinterLine[];
  state: FbihPrinterReceiptState;
}

export type CroatiaLineTax =
  | { type: "vat"; rate: TaxRate; amount: number }
  | { type: "exempt" }
  | { type: "not_taxable" }
  | { type: "not_in_vat_system" };

export interface CroatiaLine {
  target: DocumentLineTarget;
  name: string;
  unit: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: CroatiaLineTax;
}

export type CroatiaReceiptState =
  | { type: "requested" }
  | { type: "sending"; claim: ProviderOperationClaim }
  | { type: "done"; jir: string }
  | { type: "issued_offline"; clearance_due_at: EpochMilliseconds; error: ProviderEffectError }
  | { type: "delivering"; claim: ProviderOperationClaim; clearance_due_at: EpochMilliseconds }
  | { type: "offline_delivery_failed"; error: ProviderEffectError; clearance_due_at: EpochMilliseconds }
  | { type: "refused"; error: ProviderEffectError };

export type CroatiaParty = { type: "consumer" } | { type: "business"; oib: string };

export type CroatiaSellerVat = "in_vat_system" | "not_in_vat_system";

export interface CroatiaSeller {
  name: string;
  address: PostalAddress;
  oib: string;
  vat: CroatiaSellerVat;
}

export type CroatiaPaymentMethod = "cash" | "card" | "transaction_account" | "other";

export interface CroatiaItemsDocument {
  number: string;
  zki: string;
  seller: CroatiaSeller;
  cashier: string;
  cashier_tax_id: string;
  payment_method: CroatiaPaymentMethod;
  lines: CroatiaLine[];
  party: CroatiaParty;
  state: CroatiaReceiptState;
}

export type FiscalDocument =
  | ({ type: "tax_core_items" } & TaxCoreItemsDocument)
  | ({ type: "tax_core_advances" } & TaxCoreAdvancesDocument)
  | ({ type: "fbih_printer_items" } & FbihPrinterItemsDocument)
  | ({ type: "croatia_items" } & CroatiaItemsDocument);

export type FiscalReceiptPrint = "at_desk" | "not_printed";

export interface FiscalReceipt {
  id: string;
  space_id: string;
  order_id: string;
  fiscal_device_id: string;
  type: FiscalReceiptType;
  document: FiscalDocument;
  print: FiscalReceiptPrint;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FiscalReceiptDetail extends FiscalReceipt {
  deliverable: boolean;
}

export interface FindSpaceFiscalReceiptsParams {
  space_id: string;
  order_ids?: never;
  open?: boolean;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface FindFiscalReceiptsByOrdersParams {
  space_id: string;
  order_ids: string[];
  open?: never;
  created_at_from?: never;
  created_at_to?: never;
  limit?: number;
  cursor?: string | null;
}

export type FindFiscalReceiptsParams = FindSpaceFiscalReceiptsParams | FindFiscalReceiptsByOrdersParams;

export interface FiscalReceiptFindParams {
  space_id: string;
  index: string;
  order_ids?: string[];
  open?: boolean;
  created_at_from?: EpochMilliseconds;
  created_at_to?: EpochMilliseconds;
  limit?: number;
  cursor?: string | null;
}

export interface FindFiscalReceiptsByOrderParams {
  space_id: string;
  order_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetFiscalReceiptParams {
  space_id: string;
  fiscal_receipt_id: string;
}

export interface CopyFiscalReceiptParams {
  space_id: string;
  fiscal_receipt_id: string;
  id: string;
  cashier_name: string;
}

export type FiscalCorrectionFollowUp = { type: "receipt_again" } | { type: "wait_for_money" };

export interface CorrectFiscalReceiptParams {
  space_id: string;
  fiscal_receipt_id: string;
  id: string;
  reason: string;
  then: FiscalCorrectionFollowUp;
  cashier_name: string;
  cashier_tax_id: string | null;
}

export type FiscalReceiptSettlement =
  | { type: "issued"; number: string; issued_at: EpochMilliseconds }
  | { type: "written_by_hand"; hand_number: string; written_at: EpochMilliseconds }
  | { type: "not_issued" };

export interface SettleFiscalReceiptParams {
  space_id: string;
  fiscal_receipt_id: string;
  expected_updated_at: EpochMilliseconds;
  outcome: FiscalReceiptSettlement;
}

export interface DeliverFiscalReceiptParams {
  space_id: string;
  fiscal_receipt_id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface IssueFiscalReceiptsParams {
  space_id: string;
  order_id: string;
  fiscal_device_id: string;
  cashier_name: string;
  cashier_tax_id: string | null;
}

export type TaxCoreInvoiceType = "Normal" | "Advance" | "Copy";

export type TaxCoreTransactionType = "Sale" | "Refund";

export type TaxCorePaymentType = "Cash" | "Card" | "WireTransfer" | "Other";

export interface TaxCorePayment {
  paymentType: TaxCorePaymentType;
  amount: number;
}

export interface TaxCoreItem {
  name: string;
  gtin: string;
  labels: string[];
  unitPrice: number;
  quantity: number;
  totalAmount: number;
}

export type TaxCoreReferent =
  | { referentDocumentNumber?: never; referentDocumentDT?: never }
  | { referentDocumentNumber: string; referentDocumentDT: string };

export type TaxCoreInvoiceRequest = {
  invoiceType: TaxCoreInvoiceType;
  transactionType: TaxCoreTransactionType;
  payment: TaxCorePayment[];
  items: TaxCoreItem[];
  cashier: string;
  buyerId?: string;
  dateAndTimeOfIssue?: string;
} & TaxCoreReferent;

export type TaxCoreAdvanceFields =
  | {
      advanceFinal?: never;
      advancePaid?: never;
      advanceTax?: never;
      advanceLastInvoiceNumber?: never;
      advanceLastInvoiceDateTime?: never;
    }
  | {
      advanceFinal: true;
      advancePaid?: never;
      advanceTax?: never;
      advanceLastInvoiceNumber?: never;
      advanceLastInvoiceDateTime?: never;
    }
  | {
      advanceFinal: true;
      advancePaid: number;
      advanceTax: number;
      advanceLastInvoiceNumber: string;
      advanceLastInvoiceDateTime: string;
    };

export type TaxCoreInvoiceBody = { invoiceRequest: TaxCoreInvoiceRequest } & TaxCoreAdvanceFields;

export type FbihPrinterTransaction = "sale" | "complaint";

export type FbihPrinterPaymentMethod = "cash" | "card" | "transfer" | "other";

export interface FbihPrinterRequestLine {
  name: string;
  unit: string;
  label: FbihPrinterLabel;
  quantity: number;
  unit_price: number;
}

export interface FbihPrinterRequestPayment {
  method: FbihPrinterPaymentMethod;
  amount: number;
}

export type FbihPrinterReference =
  | { type: "none" }
  | { type: "printed"; receipt_number: number }
  | { type: "other_device"; number: string };

export interface FbihPrinterRequest {
  transaction: FbihPrinterTransaction;
  lines: FbihPrinterRequestLine[];
  payments: FbihPrinterRequestPayment[];
  reference: FbihPrinterReference;
}

export type FiscalAgentRequest =
  | { type: "tax_core"; body: TaxCoreInvoiceBody }
  | { type: "fbih_printer"; printer_request: FbihPrinterRequest };

export interface FiscalAgentClaim {
  receipt: FiscalReceipt;
  claim: ProviderOperationClaim;
  request_id: string;
  party_present: boolean;
  request: FiscalAgentRequest;
}

export interface TaxCoreAnswer {
  invoice_number: string;
  verification_url: string;
  sdc_date_time: string;
  signed_by: string;
  tin: string;
  total_amount: number;
}

export interface FbihPrinterAnswer {
  receipt_number: number;
  printed_at: EpochMilliseconds;
  ibfm: string;
  total_amount: number;
}

export type FiscalAgentOutcome =
  | { type: "tax_core_issued"; answer: TaxCoreAnswer }
  | { type: "printer_issued"; answer: FbihPrinterAnswer }
  | { type: "not_sent"; claim_id: string; fence: number }
  | { type: "refused"; claim_id: string; fence: number; error: ProviderEffectError }
  | { type: "unknown"; claim_id: string; fence: number; error: ProviderEffectError };

export interface ClaimFiscalReceiptParams {
  fiscal_receipt_id: string;
}

export interface ReportFiscalReceiptParams {
  fiscal_receipt_id: string;
  outcome: FiscalAgentOutcome;
}
