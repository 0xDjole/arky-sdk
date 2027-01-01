import type { EpochMilliseconds } from "./time";

export interface CreateTranscriptionParams {
  space_id: string;
  language: string;
  keyterms: string[];
  identity_ids: string[];
  provider_id: string;
}

export interface Transcription {
  url: string;
  expires_at: EpochMilliseconds;
}

export interface CreateWrittenTextParams {
  space_id: string;
  instruction: string;
  text: string;
  schema: Record<string, unknown>;
  identity_ids: string[];
  provider_id: string;
}

export interface WrittenText<Value = unknown> {
  value: Value;
}
