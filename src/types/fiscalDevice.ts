import type { EpochMilliseconds } from "./time";

export type FiscalDeviceStatus = "active" | "held_after_restore" | "archived";

export type OfsEnvironment = "sandbox" | "production";

export interface CroatiaCisDevice {
  provider_id: string;
  premises_mark: string;
  device_mark: string;
}

export interface SimulatedCroatiaCisDevice {
  provider_id: string;
  premises_mark: string;
  device_mark: string;
}

export interface OfsCloudDevice {
  provider_id: string;
  serial_number: string;
  uid: string;
}

export interface SimulatedOfsCloudDevice {
  provider_id: string;
  serial_number: string;
  uid: string;
}

export interface OfsBoxDevice {
  uid: string;
  environment: OfsEnvironment;
}

export interface SimulatedOfsBoxDevice {
  uid: string;
}

export interface FbihPrinterDevice {
  ibfm: string;
}

export interface SimulatedFbihPrinterDevice {
  ibfm: string;
}

export type FiscalDeviceType =
  | ({ type: "croatia_cis" } & CroatiaCisDevice)
  | ({ type: "simulated_croatia_cis" } & SimulatedCroatiaCisDevice)
  | ({ type: "ofs_cloud" } & OfsCloudDevice)
  | ({ type: "simulated_ofs_cloud" } & SimulatedOfsCloudDevice)
  | ({ type: "ofs_box" } & OfsBoxDevice)
  | ({ type: "simulated_ofs_box" } & SimulatedOfsBoxDevice)
  | ({ type: "fbih_printer" } & FbihPrinterDevice)
  | ({ type: "simulated_fbih_printer" } & SimulatedFbihPrinterDevice)
  | { type: "manual" };

export type FiscalDeviceTypeName = FiscalDeviceType["type"];

export type FiscalDeviceNotReadyReason =
  | "archived"
  | "held_after_restore"
  | "not_online_capable"
  | "provider_missing"
  | "provider_disabled"
  | "certificate_expired"
  | "certificate_unreadable"
  | "counter_held"
  | "no_ready_desk_agent";

export type FiscalDeviceReadiness =
  | { type: "ready" }
  | { type: "not_ready"; reason: FiscalDeviceNotReadyReason };

export interface FiscalDevice {
  id: string;
  space_id: string;
  location_id: string;
  key: string;
  type: FiscalDeviceType;
  status: FiscalDeviceStatus;
  ready: boolean;
  readiness: FiscalDeviceReadiness;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export type CreateFiscalDeviceType =
  | { type: "croatia_cis"; provider_id: string; premises_mark: string; device_mark: string }
  | { type: "simulated_croatia_cis"; provider_id: string; premises_mark: string; device_mark: string }
  | { type: "ofs_cloud"; provider_id: string; serial_number: string }
  | { type: "simulated_ofs_cloud"; provider_id: string; serial_number: string }
  | { type: "ofs_box"; uid: string; environment: OfsEnvironment }
  | { type: "simulated_ofs_box"; uid: string }
  | { type: "fbih_printer"; ibfm: string }
  | { type: "simulated_fbih_printer"; ibfm: string }
  | { type: "manual" };

export interface FindFiscalDevicesParams {
  space_id: string;
  location_id?: string;
  type?: FiscalDeviceTypeName;
  status?: FiscalDeviceStatus;
  limit?: number;
  cursor?: string | null;
}

export interface GetFiscalDeviceParams {
  space_id: string;
  id: string;
}

export interface CreateFiscalDeviceParams {
  space_id: string;
  id: string;
  location_id: string;
  key: string;
  type: CreateFiscalDeviceType;
}

export interface RenameFiscalDeviceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
  key: string;
}

export interface ArchiveFiscalDeviceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface ReleaseFiscalDeviceParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export type FiscalDeviceTokenReadiness = { type: "ready" } | { type: "not_ready" };

export interface FiscalDeviceToken {
  id: string;
  fiscal_device_id: string;
  name: string;
  token_hint: string;
  readiness: FiscalDeviceTokenReadiness;
  last_seen_at: EpochMilliseconds;
  active: boolean;
  created_at: EpochMilliseconds;
}

export type FiscalDeviceTokenSecret = { type: "created"; value: string } | { type: "existing" };

export interface IssuedFiscalDeviceToken {
  token: FiscalDeviceToken;
  secret: FiscalDeviceTokenSecret;
}

export interface CreateFiscalDeviceTokenParams {
  space_id: string;
  fiscal_device_id: string;
  id: string;
  name: string;
}

export interface FindFiscalDeviceTokensParams {
  space_id: string;
  fiscal_device_id: string;
}

export interface RevokeFiscalDeviceTokenParams {
  space_id: string;
  fiscal_device_id: string;
  id: string;
}

export type FiscalDeviceHeartbeatReadiness = "ready" | "not_ready";

export interface FiscalDeviceHeartbeatParams {
  readiness: FiscalDeviceHeartbeatReadiness;
}

export interface FiscalDeviceAgentDevice {
  device: FiscalDevice;
  seller_tax_id: string;
}

export interface FiscalDeviceDueReceipt {
  id: string;
  created_at: EpochMilliseconds;
}

export interface FiscalDeviceHeartbeat {
  ready: boolean;
  readiness: FiscalDeviceReadiness;
  due: FiscalDeviceDueReceipt[];
}

export interface FiscalDeviceFindParams {
  space_id: string;
  index: string;
  location_id?: string;
  type?: FiscalDeviceTypeName;
  status?: FiscalDeviceStatus;
  limit?: number;
  cursor?: string | null;
}
