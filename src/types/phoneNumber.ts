import type { EpochMilliseconds } from "./time";
import type { ProviderEffectError } from "./common";
import type { ProviderStatus } from "./spaceProvider";

export type InfobipElevenLabs =
  | { type: "none" }
  | { type: "imported"; phone_number_id: string };

export type PhoneNumberProvider =
  | { type: "twilio"; phone_number_sid: string }
  | { type: "infobip"; number_key: string; elevenlabs: InfobipElevenLabs };

export type PhoneNumberSetup =
  | { type: "waiting" }
  | { type: "ready"; provider: PhoneNumberProvider; at: EpochMilliseconds }
  | { type: "failed"; error: ProviderEffectError };

export interface PhoneNumber {
  id: string;
  space_id: string;
  provider_id: string;
  number: string;
  setup: PhoneNumberSetup;
  status: ProviderStatus;
  created_at: EpochMilliseconds;
  updated_at: EpochMilliseconds;
}

export interface FindPhoneNumbersParams {
  space_id: string;
  limit?: number;
  cursor?: string | null;
}

export interface GetPhoneNumberParams {
  space_id: string;
  id: string;
}

export interface CreatePhoneNumberParams {
  space_id: string;
  id: string;
  provider_id: string;
  number: string;
}

export interface SetUpPhoneNumberParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}

export interface DeletePhoneNumberParams {
  space_id: string;
  id: string;
  expected_updated_at: EpochMilliseconds;
}
