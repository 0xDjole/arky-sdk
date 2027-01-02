import { createArky } from 'arky-sdk';
import type { ArkyLogoutResult, ArkySession, ArkySessionStorage, CreateArkyConfig, CreateSpaceParams, RequestSignInCodeParams } from 'arky-sdk';
import type * as Public from 'arky-sdk/types';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;
type Tokens = Arky['me']['token'];

const space_id = 'a4219f3b-50b1-4a78-902b-d7264ae027a9';
const network_space_id = '3b7e9d21-6c45-4f08-a1d3-9e2c5b7f4a16';
const admin = createArky({ apiUrl: 'https://api.example.test' });
const session_id = '6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62';
admin.auth.requestCode({ space_id, session_id, channel: { type: 'email', email: 'invited@example.test', language: 'bs' }, sms_only: false });
admin.auth.requestCode({ space_id: network_space_id, session_id, channel: { type: 'email', email: 'owner@example.test', language: 'bs' }, sms_only: false });
admin.auth.requestCode({ space_id: network_space_id, session_id, invitation: { grant_id: '9c4e1a73-2b58-4d06-8f3a-7e1d5b9c2a64' }, channel: { type: 'email', email: 'invited@example.test', language: 'bs' }, sms_only: false });
admin.auth.verify({ space_id, session_id: 'pending', code: '123456' });

export const tokenClient = createArky({ apiUrl: 'https://api.example.test', apiToken: 'arky_mt_ttttttttttttttttttttttttttttttttttttttttttA' });
export const madeToken: Promise<Public.ApiTokenCreated> = admin.me.token.create({ id: '9c4e1a73-2b58-4d06-8f3a-7e1d5b9c2a64', space_id: network_space_id, name: 'CI', spaces: { type: 'own_space_and_selected_standard', space_ids: [space_id] }, expires: { type: 'never' } });

export type AdminDomainContracts = [
  Assert<Missing<Public.Identity, 'test_spaces' | 'access' | 'email' | 'status' | 'channels' | 'pin' | 'addresses'>>,
  Assert<Equal<Public.Identity['type'], Public.IdentityType>>,
  Assert<Equal<Extract<Public.SessionState, { type: 'signed_in' }>['signed_in_with'], Public.ProvedChannel>>,
  Assert<Missing<Public.ApiToken, 'permissions' | 'scope'>>,
  Assert<Missing<Arky['space'], 'apiKey'>>,
  Assert<Missing<Arky['platform'], 'access' | 'admin'>>,
  Assert<Equal<keyof Arky['platform']['identity'], 'suspend' | 'unsuspend' | 'getStatus'>>,
  Assert<Missing<Arky, 'network' | 'delegates'>>,
  Assert<Equal<keyof Arky['space']['networks'], 'create' | 'changeType' | 'find'>>,
  Assert<Equal<keyof Arky['space']['standardSpaces'], 'get' | 'getUsage' | 'find'>>,
  Assert<Missing<Arky['space']['standardSpaces'], 'search' | 'query'>>,
  Assert<Equal<Public.PlanLimit, { type: 'unlimited' } | { type: 'max'; count: number }>>,
  Assert<Missing<Arky['space'], 'subscription' | 'open'>>,
  Assert<Missing<Arky['platform'], 'spacePlanCharge' | 'stripeBillingEvent'>>,
  Assert<Equal<keyof Arky['space']['plan'], 'get'>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['plan']['get']>>, Public.SpacePlan | null>>,
  Assert<Equal<keyof Public.SpacePlan, 'grant_id' | 'access_id' | 'end' | 'features'>>,
  Assert<Equal<Public.SpacePlan['end'], Public.When>>,
  Assert<Equal<Public.SpacePlan['features'], Public.PlanFeatures>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['testSpaces']['find']>>, Public.PaginatedResponse<Public.Space>>>,
  Assert<Missing<Arky['space'], 'wipe'>>,
  Assert<Equal<Public.ApiTokenCreated["type"], 'secret_created' | 'existing'>>,
  Assert<Equal<Extract<Public.ApiTokenCreated, { value: string }>["type"], 'secret_created'>>,
  Assert<Equal<keyof Extract<Public.ApiTokenCreated, { type: 'secret_created' }>, 'type' | 'token' | 'value'>>,
  Assert<Equal<keyof Extract<Public.ApiTokenCreated, { type: 'existing' }>, 'type' | 'token'>>,
  Assert<Equal<keyof Public.ApiToken, 'id' | 'space_id' | 'spaces' | 'identity_id' | 'name' | 'token_hint' | 'expires' | 'last_seen_at' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<Public.ApiTokenSpaces, { type: 'own_space' } | { type: 'own_space_and_all_standard' } | { type: 'own_space_and_selected_standard'; space_ids: string[] } | { type: 'selected_standard'; space_ids: string[] }>>,
  Assert<Equal<Public.ApiToken['status'], Public.TokenStatus>>,
  Assert<Equal<Public.TokenStatus, { type: 'active' } | { type: 'revoked'; at: Public.EpochMilliseconds }>>,
  Assert<Equal<Public.ApiToken['expires'], Public.When>>,
  Assert<Equal<Public.ApiToken['last_seen_at'], Public.EpochMilliseconds>>,
  Assert<Missing<Public.ApiToken, 'expires_at'>>,
  Assert<Equal<Public.CreateApiTokenParams, { id: string; space_id: string; name: string; spaces: Public.ApiTokenSpaces; expires: Public.When }>>,
  Assert<Equal<keyof Tokens, 'create' | 'find' | 'revoke' | 'delete'>>,
  Assert<Equal<Parameters<Tokens['create']>[0], Public.CreateApiTokenParams>>,
  Assert<Equal<Awaited<ReturnType<Tokens['create']>>, Public.ApiTokenCreated>>,
  Assert<Equal<Parameters<Tokens['find']>[0], Public.FindApiTokensParams | undefined>>,
  Assert<Equal<Public.FindApiTokensParams, { limit?: number; cursor?: string | null }>>,
  Assert<Equal<Awaited<ReturnType<Tokens['find']>>, Public.PaginatedResponse<Public.ApiToken>>>,
  Assert<Equal<Parameters<Tokens['revoke']>[0], Public.RevokeApiTokenParams>>,
  Assert<Equal<Public.RevokeApiTokenParams, { id: string; expected_updated_at: Public.EpochMilliseconds }>>,
  Assert<Equal<Awaited<ReturnType<Tokens['revoke']>>, Public.ApiToken>>,
  Assert<Equal<Parameters<Tokens['delete']>[0], Public.DeleteApiTokenParams>>,
  Assert<Equal<Public.DeleteApiTokenParams, { id: string; expected_updated_at: Public.EpochMilliseconds }>>,
  Assert<Equal<Awaited<ReturnType<Tokens['delete']>>, Public.DeletedResponse>>,
  Assert<Equal<Extract<Public.Actor, { type: 'session' | 'api_token' }>, { type: 'session'; identity_id: string; session_id: string } | { type: 'api_token'; identity_id: string; api_token_id: string }>>,
  Assert<Equal<CreateArkyConfig['apiToken'], string | undefined>>,
  Assert<Equal<CreateArkyConfig['sessionStorage'], ArkySessionStorage | undefined>>,
  Assert<Missing<CreateArkyConfig, 'secretKey' | 'memberToken' | 'networkIdentity'>>,
  Assert<Equal<ArkyLogoutResult['type'], 'revoked' | 'unconfirmed' | 'local_only' | 'api_token'>>,
  Assert<Equal<Extract<ArkyLogoutResult, { type: 'api_token' }>, { type: 'api_token' }>>,
  Assert<Equal<keyof ArkySession, 'type' | 'id' | 'identity_id' | 'identity'>>,
  Assert<Missing<ArkySession, 'scope'>>,
  Assert<Missing<CreateArkyConfig, 'spaceId' | 'spaceId'>>,
  Assert<Missing<CreateArkyConfig, 'market'>>,
  Assert<Missing<CreateArkyConfig, 'locale'>>,
  Assert<Equal<RequestSignInCodeParams, { space_id: string; identity_scope?: Public.IdentityScope; invitation?: { grant_id: string }; session_id: string; channel: Public.CodeChannel; sms_only: boolean }>>,
  Assert<Equal<Parameters<Arky['auth']['requestCode']>[0], (RequestSignInCodeParams | (import('arky-sdk').RequestStorefrontSignInCodeParams & { invitation?: undefined })) & { session_id?: string }>>,
  Assert<Equal<{ space_id: string; session_id: string; invitation: { space_id: string; id: string }; channel: import('arky-sdk').CodeChannel } extends Parameters<Arky['auth']['requestCode']>[0] ? true : false, false>>,
  Assert<Missing<Arky['space'], 'adminDomain'>>,
  Assert<Missing<Arky['space'], 'branding'>>,
  Assert<Missing<Arky['space'], 'userWorkspace'>>,
  Assert<Missing<Arky['space'], 'commerce'>>,
  Assert<Missing<Arky, 'setSpaceId'>>,
  Assert<Missing<Arky, 'getMarket'>>,
  Assert<Equal<keyof CreateSpaceParams, 'id' | 'type' | 'key' | 'report_timezone' | 'retention' | 'market' | 'sales_channel'>>,
  Assert<Equal<CreateSpaceParams, Public.CreateSpaceParams>>,
  Assert<Missing<Public.Space, 'billing_email'>>,
  Assert<Missing<Public.Space, 'contact_email'>>,
  Assert<Missing<Public.Space, 'default_language'>>,
  Assert<Missing<Public.Space, 'languages' | 'timezone'>>,
  Assert<Equal<Public.Market['seller']['invoicing'], Public.SellerInvoicing>>,
  Assert<Equal<Extract<Public.CreateSpaceType, { type: 'standard' }>['owner'], Public.CreateSpaceOwner>>,
  Assert<Equal<Public.CreateSpaceOwner, { type: 'caller' } | { type: 'email'; email: string; language: string } | { type: 'phone'; number: string; language: string }>>,
  Assert<Equal<Extract<Public.CreateSpaceType, { type: 'standard' }>['initial_plan'], Public.InitialPlan | undefined>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['create']>>, Public.Space>>,
  Assert<Equal<ReturnType<Arky["getAccessToken"]>, string | null>>,
];
