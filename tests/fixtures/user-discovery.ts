import { createAdmin, createClient } from 'arky-sdk';
import type { Actor, EpochMilliseconds, RecordedSuppressionStatus, SuppressionType, SuppressionTypeName, UnsubscribeCause, UnsubscribeRelease, UnsubscribeStatus, ChallengeChannel, IdentityChannel, IdentityContactAddress, IdentityContactStatus, IdentityContactSummary, IdentityExport, IdentityExportCut, IdentityOrderContact, IdentitySearchSnapshot, EmailContact, ExportIdentityParams, FindIdentitiesParams, IdentityFieldFilter, ProvedChannel, FieldQuery, RecordAssignment, CreateIdentityParams, IdentityRead, UpdateIdentityParams, IdentitySearchType, IdentityExportCompanyIdentityAccess, PermissionAction } from 'arky-sdk';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

declare const admin: ReturnType<typeof createAdmin>;
declare const client: ReturnType<typeof createClient>;
const filters: FindIdentitiesParams = {
  tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', query: 'buyer', has_cart: false, has_user_action: true, type: 'verified',
  sort_field: 'updated_at', sort_direction: 'asc', cursor: null, limit: 1,
};
const page: Promise<{ items: IdentitySearchSnapshot[]; cursor: string | null }> = admin.identities.find(filters);
const byEmail: FindIdentitiesParams = { tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', contact_email: 'buyer@example.test', limit: 2 };
const byNumber: FindIdentitiesParams = { tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', contact_number: '+38761123456', cursor: null };
const byIds: FindIdentitiesParams = { tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', ids: ['5a7c9e1b-3d2f-4b68-8a0c-6e4d2f8b1a37'], type: 'anonymous' };
const byFields: FindIdentitiesParams = {
  tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12',
  filters: [
    { type: 'date', key: 'record.2b6d8f10-4c3e-4a57-9d21-7e5f3a1c8b64.birth_date', operation: 'equals', value: '1990-05-01' },
    { type: 'absent', key: 'record.2b6d8f10-4c3e-4a57-9d21-7e5f3a1c8b64.allergies' },
  ],
  delegate_identity_id: '8e0a2c4f-6b1d-4e93-b7f5-1d3c5e7a9b20',
};
void [page, byEmail, byNumber, byIds, byFields];

export type UserDiscoveryContracts = [
  Assert<Equal<FindIdentitiesParams['sort_field'], 'id' | 'email' | 'created_at' | 'updated_at' | undefined>>,
  Assert<Equal<FindIdentitiesParams['ids'], string[] | undefined>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; query: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; limit: number } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; cursor: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; sort_field: 'email' } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; contact_email: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; type: IdentitySearchType } extends FindIdentitiesParams ? true : false, true>>,
  Assert<Missing<FindIdentitiesParams, 'profile_filters'>>,
  Assert<Equal<FindIdentitiesParams['filters'], IdentityFieldFilter[] | undefined>>,
  Assert<Equal<IdentityFieldFilter, FieldQuery | { type: 'absent'; key: string }>>,
  Assert<Equal<FindIdentitiesParams['delegate_identity_id'], string | undefined>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; filters: IdentityFieldFilter[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; delegate_identity_id: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; filters: IdentityFieldFilter[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; contact_number: string; delegate_identity_id: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; query: string; filters: IdentityFieldFilter[]; record_ids: string[]; delegate_identity_id: string } extends FindIdentitiesParams ? true : false, true>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; query: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<FindIdentitiesParams['query'], string | undefined>>,
  Assert<Equal<FindIdentitiesParams['type'], IdentitySearchType | undefined>>,
  Assert<Equal<IdentitySearchType, 'anonymous' | 'verified'>>,
  Assert<Missing<FindIdentitiesParams, 'verified'>>,
  Assert<Missing<FindIdentitiesParams, 'has_verified_email'>>,
  Assert<Equal<FindIdentitiesParams['contact_email'], string | undefined>>,
  Assert<Equal<FindIdentitiesParams['contact_number'], string | undefined>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; query: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; contact_number: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<keyof IdentitySearchSnapshot, 'user' | 'contacts' | 'has_cart' | 'has_user_action' | 'has_order' | 'latest_order_contact'>>,
  Assert<Equal<IdentitySearchSnapshot['contacts'], IdentityContactSummary[]>>,
  Assert<Equal<IdentityContactSummary, { status: IdentityContactStatus; address: IdentityContactAddress }>>,
  Assert<Equal<IdentityContactStatus, 'unverified' | 'verified'>>,
  Assert<Equal<ProvedChannel, { type: 'email'; email: string } | { type: 'phone'; number: string }>>,
  Assert<Equal<IdentityContactAddress, { type: 'email'; email: string } | { type: 'phone'; number: string }>>,
  Assert<Equal<IdentitySearchSnapshot['user']['channels'], IdentityChannel[]>>,
  Assert<Equal<IdentitySearchSnapshot['latest_order_contact'], IdentityOrderContact | null>>,
  Assert<Equal<IdentityOrderContact, { email: EmailContact | null; first_name: string | null; last_name: string | null; phone: string | null }>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.identities.export>>, IdentityExport>>,
  Assert<Equal<Awaited<ReturnType<typeof client.identity.exportMe>>, IdentityExport>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.me.export>>, IdentityExport>>,
  Assert<Equal<ExportIdentityParams, { tenant_id: string; id: string }>>,
  Assert<Equal<keyof IdentityExport, 'identity' | 'company_identity_access' | 'booking_lines' | 'records' | 'conversations' | 'cut' | 'exported_at'>>,
  Assert<Equal<keyof IdentityExport['conversations'][number], 'conversation' | 'messages' | 'attachments' | 'recordings'>>,
  Assert<Equal<IdentityExport['conversations'][number]['attachments'][number], { conversation_message_id: string; media_id: string; link: { url: string; expires_at: EpochMilliseconds } }>>,
  Assert<Missing<IdentityExport['identity'], 'access'>>,
  Assert<Equal<IdentityRead['access'], PermissionAction>>,
  Assert<Equal<IdentitySearchSnapshot['user']['access'], PermissionAction>>,
  Assert<Equal<keyof IdentityExportCompanyIdentityAccess, 'company_id' | 'company_name' | 'locations' | 'status' | 'access_ids' | 'created_at' | 'updated_at'>>,
  Assert<Missing<IdentityExport['records'][number]['record'], 'access' | 'validation_errors'>>,
  Assert<Equal<IdentityExportCut, { part: 'company_identity_access' | 'booking_lines' | 'records' | 'conversations' | 'calls'; reason: 'grant' | 'size' }>>,
  Assert<Equal<IdentityRead['records'], RecordAssignment[]>>,
  Assert<Equal<CreateIdentityParams['records'], RecordAssignment[] | undefined>>,
  Assert<Equal<{} extends Pick<CreateIdentityParams, 'records'> ? true : false, true>>,
  Assert<Equal<CreateIdentityParams['channels'], ChallengeChannel[] | undefined>>,
  Assert<Equal<{} extends Pick<CreateIdentityParams, 'channels'> ? true : false, true>>,
  Assert<Missing<CreateIdentityParams, 'addresses'>>,
  Assert<Equal<UpdateIdentityParams['records'], RecordAssignment[] | undefined>>,
  Assert<Equal<FindIdentitiesParams['record_ids'], string[] | undefined>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; record_ids: string[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; contact_number: string; record_ids: string[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<UnsubscribeCause, { type: 'client'; session_id: string } | { type: 'unsubscribe_link'; broadcast_id: string } | { type: 'tenant'; note: string }>>,
  Assert<Equal<UnsubscribeRelease, { type: 'client'; session_id: string } | { type: 'tenant'; note: string }>>,
  Assert<Equal<UnsubscribeStatus, { type: 'active'; cause: UnsubscribeCause; at: EpochMilliseconds } | { type: 'released'; release: UnsubscribeRelease; at: EpochMilliseconds }>>,
  Assert<Equal<SuppressionTypeName, 'email_unsubscribe' | 'email_block' | 'email_hard_bounce' | 'email_complaint' | 'phone_unsubscribe' | 'phone_block' | 'phone_opt_out'>>,
  Assert<Equal<Extract<SuppressionType, { type: 'phone_unsubscribe' }>, { type: 'phone_unsubscribe'; number: string; status: RecordedSuppressionStatus }>>,
  Assert<Equal<RecordedSuppressionStatus, { type: 'active'; at: EpochMilliseconds } | { type: 'released'; note: string; at: EpochMilliseconds }>>,
];
