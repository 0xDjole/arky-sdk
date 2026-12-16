import { createArky } from 'arky-sdk';
import type { ArkyLogoutResult, ArkySession, ArkySessionStorage, CreateArkyConfig, CreateTenantParams, RequestSignInCodeParams } from 'arky-sdk';
import type * as Public from 'arky-sdk/types';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Arky = ReturnType<typeof createArky>;
type Tokens = Arky['me']['token'];

const space_id = 'a4219f3b-50b1-4a78-902b-d7264ae027a9';
const network_tenant_id = '3b7e9d21-6c45-4f08-a1d3-9e2c5b7f4a16';
const admin = createArky({ apiUrl: 'https://api.example.test' });
const session_id = '6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62';
admin.auth.requestCode({ space_id, session_id, channel: { type: 'email', email: 'invited@example.test', language: 'bs' } });
admin.auth.requestCode({ space_id: network_tenant_id, session_id, channel: { type: 'email', email: 'owner@example.test', language: 'bs' } });
admin.auth.requestCode({ space_id: network_tenant_id, session_id, invitation: { space_id, id: '9c4e1a73-2b58-4d06-8f3a-7e1d5b9c2a64' }, channel: { type: 'email', email: 'invited@example.test', language: 'bs' } });
admin.auth.verify({ space_id, session_id: 'pending', code: '123456' });

export const tokenClient = createArky({ apiUrl: 'https://api.example.test', apiToken: 'arky_mt_ttttttttttttttttttttttttttttttttttttttttttA' });
export const madeToken: Promise<Public.ApiTokenCreated> = admin.me.token.create({ id: '9c4e1a73-2b58-4d06-8f3a-7e1d5b9c2a64', space_id: network_tenant_id, name: 'CI', standard_tenants: { type: 'ids', space_ids: [space_id] }, expiry: { type: 'never' } });

export type AdminDomainContracts = [
  Assert<Missing<Public.Identity, 'test_tenants' | 'access' | 'email' | 'type'>>,
  Assert<Equal<Extract<Public.SessionState, { type: 'signed_in' }>['signed_in_with'], Public.ProvedChannel>>,
  Assert<Missing<Public.ApiToken, 'permissions' | 'scope'>>,
  Assert<Missing<Arky['space'], 'apiKey'>>,
  Assert<Missing<Arky['platform'], 'access' | 'admin'>>,
  Assert<Equal<keyof Arky['platform']['identity'], 'block' | 'unblock' | 'getStatus'>>,
  Assert<Missing<Arky, 'network' | 'delegates'>>,
  Assert<Equal<keyof Arky['space']['networkTenant'], 'create' | 'changeType' | 'find'>>,
  Assert<Equal<keyof Arky['space']['standardTenants'], 'get' | 'getUsage' | 'find'>>,
  Assert<Missing<Arky['space']['standardTenants'], 'search' | 'query'>>,
  Assert<Equal<Public.PlanLimit, { type: 'unlimited' } | { type: 'max'; count: number }>>,
  Assert<Missing<Arky['space'], 'subscription' | 'open'>>,
  Assert<Missing<Arky['platform'], 'tenantPlanCharge' | 'stripeBillingEvent'>>,
  Assert<Equal<keyof Arky['space']['plan'], 'get'>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['plan']['get']>>, Public.TenantPlan | null>>,
  Assert<Equal<keyof Public.TenantPlan, 'grant_id' | 'access_id' | 'end' | 'features'>>,
  Assert<Equal<Public.TenantPlan['end'], Public.When>>,
  Assert<Equal<Public.TenantPlan['features'], Public.PlanFeatures>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['testTenants']['find']>>, Public.PaginatedResponse<Public.Space>>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['wipe']>>, Public.Space>>,
  Assert<Equal<Public.ApiTokenCreated["type"], 'secret_created' | 'existing'>>,
  Assert<Equal<Extract<Public.ApiTokenCreated, { value: string }>["type"], 'secret_created'>>,
  Assert<Equal<keyof Extract<Public.ApiTokenCreated, { type: 'secret_created' }>, 'type' | 'token' | 'value'>>,
  Assert<Equal<keyof Extract<Public.ApiTokenCreated, { type: 'existing' }>, 'type' | 'token'>>,
  Assert<Equal<keyof Public.ApiToken, 'id' | 'space_id' | 'standard_tenants' | 'identity_id' | 'name' | 'token_hint' | 'expiry' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<Public.ApiTokenStandardTenants, { type: 'none' } | { type: 'all' } | { type: 'ids'; space_ids: string[] }>>,
  Assert<Equal<Public.ApiToken['status'], Public.TokenStatus>>,
  Assert<Equal<Public.TokenStatus, { type: 'active' } | { type: 'revoked'; at: Public.EpochMilliseconds }>>,
  Assert<Equal<Public.ApiToken['expiry'], Public.ApiTokenExpiry>>,
  Assert<Equal<Public.ApiTokenExpiry, { type: 'never' } | { type: 'at'; expires_at: Public.EpochMilliseconds }>>,
  Assert<Missing<Public.ApiToken, 'expires_at'>>,
  Assert<Equal<Public.CreateApiTokenParams, { id: string; space_id: string; name: string; standard_tenants: Public.ApiTokenStandardTenants; expiry: Public.ApiTokenExpiry }>>,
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
  Assert<Missing<CreateArkyConfig, 'tenantId' | 'spaceId'>>,
  Assert<Missing<CreateArkyConfig, 'market'>>,
  Assert<Missing<CreateArkyConfig, 'locale'>>,
  Assert<Equal<RequestSignInCodeParams, { space_id: string; identity_scope?: Public.IdentityScope; invitation?: { space_id: string; id: string }; session_id: string; channel: Public.ChallengeChannel; sms_only?: boolean }>>,
  Assert<Equal<Parameters<Arky['auth']['requestCode']>[0], (RequestSignInCodeParams | import('arky-sdk').RequestClientSignInCodeParams) & { session_id?: string }>>,
  Assert<Missing<Arky['space'], 'adminDomain'>>,
  Assert<Missing<Arky['space'], 'branding'>>,
  Assert<Missing<Arky['space'], 'userWorkspace'>>,
  Assert<Missing<Arky['space'], 'commerce'>>,
  Assert<Missing<Arky, 'setTenantId'>>,
  Assert<Missing<Arky, 'getMarket'>>,
  Assert<Equal<keyof CreateTenantParams, 'id' | 'type' | 'key' | 'timezone' | 'languages' | 'market' | 'sales_channel' | 'location_id' | 'location_address'>>,
  Assert<Equal<CreateTenantParams, Public.CreateTenantParams>>,
  Assert<Missing<Public.Space, 'billing_email'>>,
  Assert<Missing<Public.Space, 'contact_email'>>,
  Assert<Missing<Public.Space, 'default_language'>>,
  Assert<Equal<Public.Space['languages'], string[]>>,
  Assert<Equal<Extract<Public.SpaceType, { type: 'standard' }>['invoicing'], Public.TenantInvoicing>>,
  Assert<Equal<Extract<Public.CreateTenantType, { type: 'standard' }>['owner'], Public.CreateTenantOwner>>,
  Assert<Equal<Public.CreateTenantOwner, { type: 'caller' } | { type: 'email'; email: string; language: string } | { type: 'phone'; number: string; language: string }>>,
  Assert<Equal<Extract<Public.CreateTenantType, { type: 'standard' }>['initial_plan'], Public.InitialPlan | undefined>>,
  Assert<Equal<Awaited<ReturnType<Arky['space']['create']>>, Public.Space>>,
  Assert<Equal<ReturnType<Arky["getAccessToken"]>, string | null>>,
];
