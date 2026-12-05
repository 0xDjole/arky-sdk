import type { ChallengeChannel, ChannelCodeSent, EpochMilliseconds, SessionState, SignInCodeSent } from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type PendingCode = Extract<SessionState, { type: "pending_code" }>;

export type UserIssuanceClockContracts = [
  Assert<Equal<keyof SignInCodeSent, "session_id" | "code_expires_at">>,
  Assert<Equal<SignInCodeSent["code_expires_at"], EpochMilliseconds>>,
  Assert<Equal<ChannelCodeSent["code_expires_at"], SignInCodeSent["code_expires_at"]>>,
  Assert<Equal<keyof PendingCode, "type" | "expires_at">>,
  Assert<Equal<keyof Extract<ChallengeChannel, { type: "email" }>, "type" | "email" | "language">>,
  Assert<Equal<keyof Extract<ChallengeChannel, { type: "phone" }>, "type" | "number" | "language">>,
  Assert<Missing<PendingCode, "sent_at">>,
  Assert<Missing<PendingCode, "identity_id">>,
  Assert<Missing<PendingCode, "code_digest">>,
  Assert<Missing<SignInCodeSent, "sent_at">>,
  Assert<Missing<SignInCodeSent, "email_verification">>,
];
