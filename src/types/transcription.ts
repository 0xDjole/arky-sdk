import type { EpochMilliseconds } from "./time";
import type { ProviderLogin } from "./tenantProvider";

export interface CreateTranscriptionParams {
  tenant_id: string;
  language: string;
  keyterms: string[];
  identity_ids: string[];
  login: ProviderLogin;
}

export interface Transcription {
  url: string;
  expires_at: EpochMilliseconds;
}

export interface CreateWrittenTextParams {
  tenant_id: string;
  instruction: string;
  text: string;
  schema: Record<string, unknown>;
  identity_ids: string[];
  login: ProviderLogin;
}

export interface WrittenText<Value = unknown> {
  value: Value;
}

export type TranscriptionRefusalCode =
  | "TRANSCRIPTION.LANGUAGE_NOT_SUPPORTED"
  | "TRANSCRIPTION.PERSON_NOT_READABLE"
  | "TRANSCRIPTION.ELEVENLABS_FAILED";

export type WrittenTextRefusalCode =
  | "WRITTEN_TEXT.SCHEMA_NOT_AN_OBJECT"
  | "WRITTEN_TEXT.SCHEMA_OPEN_OBJECT"
  | "WRITTEN_TEXT.SCHEMA_RECURSIVE"
  | "WRITTEN_TEXT.SCHEMA_NUMBER_LIMIT"
  | "WRITTEN_TEXT.SCHEMA_STRING_LENGTH"
  | "WRITTEN_TEXT.SCHEMA_ARRAY_LIMIT"
  | "WRITTEN_TEXT.SCHEMA_UNKNOWN_REFERENCE"
  | "WRITTEN_TEXT.SCHEMA_OPTIONAL_LIMIT"
  | "WRITTEN_TEXT.SCHEMA_UNION_LIMIT"
  | "WRITTEN_TEXT.SCHEMA_TOO_COMPLEX"
  | "WRITTEN_TEXT.REFUSED"
  | "WRITTEN_TEXT.STOPPED_EARLY"
  | "WRITTEN_TEXT.LOGIN_REJECTED"
  | "WRITTEN_TEXT.CLAUDE_FAILED";
