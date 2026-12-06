import { createAdmin } from 'arky-sdk';
import type { Actor, EpochMilliseconds, RecordedSuppressionStatus, SuppressionType, SuppressionTypeName, UnsubscribeCause, UnsubscribeRelease, UnsubscribeStatus, ChallengeChannel, IdentityChannel, IdentityContactAddress, IdentityContactStatus, IdentityContactSummary, IdentityExport, IdentityExportCut, IdentityOrderContact, IdentitySearchSnapshot, EmailContact, ExportIdentityParams, FindIdentitiesParams, ProvedChannel, BlockQuery, IdentityBlockAbsence, IdentityBlockFilter, CategoryEntry, CreateIdentityParams, IdentityRead, UpdateIdentityParams, IdentitySearchType, IdentityExportCompanyIdentityRoles, PermissionAction } from 'arky-sdk';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

declare const admin: ReturnType<typeof createAdmin>;
const filters: FindIdentitiesParams = {
  tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', query: 'buyer', has_cart: false, has_user_action: true, type: 'verified',
  sort_field: 'updated_at', sort_direction: 'asc', cursor: null, limit: 1,
};
const page: Promise<{ items: IdentitySearchSnapshot[]; cursor: string | null }> = admin.identities.find(filters);
const byEmail: FindIdentitiesParams = { tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', contact_email: 'buyer@example.test', limit: 2 };
const byNumber: FindIdentitiesParams = { tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', contact_number: '+38761123456', cursor: null };
const byIds: FindIdentitiesParams = { tenant_id: '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12', ids: ['5a7c9e1b-3d2f-4b68-8a0c-6e4d2f8b1a37'], type: 'anonymous' };
void [page, byEmail, byNumber, byIds];

export type UserDiscoveryContracts = [
  Assert<Equal<FindIdentitiesParams['sort_field'], 'id' | 'email' | 'created_at' | 'updated_at' | undefined>>,
  Assert<Equal<FindIdentitiesParams['ids'], string[] | undefined>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; query: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; limit: number } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; cursor: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; sort_field: 'email' } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; contact_email: string } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; ids: string[]; type: IdentitySearchType } extends FindIdentitiesParams ? true : false, true>>,
  Assert<Equal<FindIdentitiesParams['filters'], IdentityBlockFilter[] | undefined>>,
  Assert<Equal<IdentityBlockFilter, IdentityBlockAbsence | BlockQuery>>,
  Assert<Equal<IdentityBlockAbsence, { type: 'absent'; key: string }>>,
  Assert<Equal<FindIdentitiesParams['profile_filters'], (IdentityBlockAbsence | Extract<BlockQuery, { type: 'date' }>)[] | undefined>>,
  Assert<Equal<{ tenant_id: string; profile_filters: Extract<BlockQuery, { type: 'text' }>[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; filters: BlockQuery[] } extends FindIdentitiesParams ? true : false, false>>,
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
  Assert<Equal<ExportIdentityParams, { tenant_id: string; id: string }>>,
  Assert<Equal<keyof IdentityExport, 'user' | 'company_identity_roles' | 'booking_lines' | 'entries' | 'form_submissions' | 'conversations' | 'cut' | 'exported_at'>>,
  Assert<Missing<IdentityExport['user'], 'access'>>,
  Assert<Equal<IdentityRead['access'], PermissionAction>>,
  Assert<Equal<IdentitySearchSnapshot['user']['access'], PermissionAction>>,
  Assert<Equal<keyof IdentityExportCompanyIdentityRoles, 'company_id' | 'company_name' | 'status' | 'role_ids' | 'created_at' | 'updated_at'>>,
  Assert<Missing<IdentityExport['entries'][number]['entry'], 'access' | 'validation_errors'>>,
  Assert<Equal<IdentityExportCut, { part: 'company_identity_roles' | 'booking_lines' | 'entries' | 'form_submissions' | 'conversations' | 'calls'; reason: 'grant' | 'size' }>>,
  Assert<Equal<Extract<IdentityRead['type'], { type: 'tenant' }>['categories'], CategoryEntry[]>>,
  Assert<Equal<CreateIdentityParams['categories'], CategoryEntry[] | undefined>>,
  Assert<Equal<{} extends Pick<CreateIdentityParams, 'categories'> ? true : false, true>>,
  Assert<Equal<CreateIdentityParams['channels'], ChallengeChannel[] | undefined>>,
  Assert<Equal<{} extends Pick<CreateIdentityParams, 'channels'> ? true : false, true>>,
  Assert<Equal<UpdateIdentityParams['categories'], CategoryEntry[] | undefined>>,
  Assert<Equal<FindIdentitiesParams['category_ids'], string[] | undefined>>,
  Assert<Equal<{ tenant_id: string; contact_email: string; category_ids: string[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<{ tenant_id: string; contact_number: string; category_ids: string[] } extends FindIdentitiesParams ? true : false, false>>,
  Assert<Equal<UnsubscribeCause, { type: 'storefront'; session_id: string } | { type: 'unsubscribe_link'; broadcast_id: string } | { type: 'manual'; actor: Actor; note: string }>>,
  Assert<Equal<UnsubscribeRelease, { type: 'storefront'; session_id: string } | { type: 'manual'; actor: Actor; note: string }>>,
  Assert<Equal<UnsubscribeStatus, { type: 'active'; cause: UnsubscribeCause; at: EpochMilliseconds } | { type: 'released'; release: UnsubscribeRelease; at: EpochMilliseconds }>>,
  Assert<Equal<SuppressionTypeName, 'email_unsubscribe' | 'email_block' | 'email_hard_bounce' | 'email_complaint' | 'phone_unsubscribe' | 'phone_block' | 'phone_opt_out'>>,
  Assert<Equal<Extract<SuppressionType, { type: 'phone_unsubscribe' }>, { type: 'phone_unsubscribe'; number: string; status: RecordedSuppressionStatus }>>,
  Assert<Equal<RecordedSuppressionStatus, { type: 'active'; at: EpochMilliseconds } | { type: 'released'; actor: Actor; note: string; at: EpochMilliseconds }>>,
];
