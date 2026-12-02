import { createAdmin } from 'arky-sdk';
import type { AdminLogoutResult, AdminSession, CreateAdminConfig, CreateTenantParams, RequestPendingMemberSessionParams } from 'arky-sdk';
import type * as Public from 'arky-sdk/types';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type Admin = ReturnType<typeof createAdmin>;
type Tokens = Admin['member']['token'];

const tenant_id = 'a4219f3b-50b1-4a78-902b-d7264ae027a9';
const admin = createAdmin({ apiUrl: 'https://api.example.test' });
const session_id = '6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62';
admin.member.auth.requestCode({ session_id, email: 'invited@example.test', tenant_id, language: 'bs' });
admin.member.auth.requestCode({ session_id, email: 'owner@example.test', network_id: tenant_id, language: 'bs' });
admin.member.auth.requestPlatformCode({ session_id, email: 'operator@example.test', language: 'en' });
admin.member.auth.verify({ session_id: 'pending', code: '123456', tenant_id });

export const tokenClient = createAdmin({ apiUrl: 'https://api.example.test', memberToken: 'arky_mt_ttttttttttttttttttttttttttttttttttttttttttA' });
export const madeToken: Promise<Public.MemberTokenCreated> = admin.member.token.create({ id: '9c4e1a73-2b58-4d06-8f3a-7e1d5b9c2a64', name: 'CI', tenants: { type: 'ids', tenant_ids: [tenant_id] }, expiry: { type: 'never' } });

export type AdminDomainContracts = [
  Assert<Missing<Public.Member, 'test_tenants' | 'access' | 'email'>>,
  Assert<Equal<Public.Member['type']['type'], 'platform_member' | 'network_member' | 'tenant_member'>>,
  Assert<Equal<Extract<Public.MemberType, { type: 'network_member' }>['network_id'], string>>,
  Assert<Equal<Public.MemberMe['session_email'], string>>,
  Assert<Equal<Public.ListedMember['type'], { type: 'platform_member' } | { type: 'network_member'; network_id: string } | { type: 'tenant_member'; tenant_id: string }>>,
  Assert<Equal<Awaited<ReturnType<Admin['platform']['member']['add']>>, Public.ListedMember>>,
  Assert<Equal<Public.AddPlatformMemberParams, { id: string; email: string; language: string }>>,
  Assert<Missing<Public.MemberToken, 'permissions'>>,
  Assert<Missing<Admin['tenant'], 'apiKey'>>,
  Assert<Missing<Admin['platform'], 'access'>>,
  Assert<Equal<keyof Admin['platform']['member'], 'find' | 'getMe' | 'add' | 'delete' | 'resetSecondFactor' | 'block' | 'unblock' | 'getStatus'>>,
  Assert<Equal<Parameters<Admin['platform']['member']['add']>[0], Public.AddPlatformMemberParams>>,
  Assert<Equal<keyof Admin['network'],
    | 'create' | 'find' | 'get' | 'update' | 'delete' | 'replacePhoneOrder' | 'replaceMessageBudget' | 'replaceSubdomains' | 'setUserGuardians' | 'replaceCheckout'
    | 'provider' | 'plan' | 'tenant' | 'role' | 'user' | 'auditLog' | 'identity' | 'getUsage' | 'getVerificationActivity' | 'tenantRole' | 'member'
    | 'category' | 'messageRule' | 'bookingResource'>>,
  Assert<Equal<keyof Admin['network']['tenant'], 'find' | 'search' | 'get' | 'findSubscriptions' | 'nameOwner' | 'setSubdomain'>>,
  Assert<Equal<Awaited<ReturnType<Admin['network']['tenant']['nameOwner']>>, Public.Tenant>>,
  Assert<Equal<Awaited<ReturnType<Admin['network']['tenant']['find']>>, Public.PaginatedResponse<Public.NetworkTenant>>>,
  Assert<Equal<keyof Public.FindNetworkTenantsParams, 'network_id' | 'limit' | 'cursor'>>,
  Assert<Equal<Public.NetworkPlanAccess['type'], 'public' | 'network_only'>>,
  Assert<Equal<Extract<Public.NetworkPlanAccess, { type: 'public' }>['price'], Public.NetworkPlanPublicPrice>>,
  Assert<Equal<Extract<Public.NetworkPlanAccess, { type: 'network_only' }>['price'], Public.NetworkPlanNetworkPrice>>,
  Assert<Equal<Public.NetworkPlanPublicPrice['type'], 'free' | 'lifetime' | 'monthly' | 'yearly'>>,
  Assert<Equal<Public.NetworkPlanNetworkPrice['type'], 'free' | 'outside' | 'lifetime' | 'monthly' | 'yearly'>>,
  Assert<Equal<Public.PlanLimit, { type: 'unlimited' } | { type: 'max'; count: number }>>,
  Assert<Equal<Public.TenantSubscriptionPlan['type'], 'granted' | 'trialing' | 'active' | 'paid_lifetime' | 'past_due' | 'trial_cancellation_scheduled' | 'paid_cancellation_scheduled' | 'unpaid' | 'cancelled'>>,
  Assert<Equal<Extract<Public.TenantSubscriptionPlan, { type: 'active' }>['paid_until'], Public.EpochMilliseconds>>,
  Assert<Equal<keyof Admin['tenant']['subscription'], 'get' | 'changePlan' | 'createCardSetup' | 'setCard' | 'pendingPayment' | 'reportPayment' | 'findCharges' | 'cancel' | 'grant' | 'endGrant'>>,
  Assert<Equal<keyof Admin['tenant']['plan'], 'get'>>,
  Assert<Equal<Awaited<ReturnType<Admin['tenant']['plan']['get']>>, Public.TenantPlanSummary>>,
  Assert<Equal<keyof Public.TenantPlanSummary, 'tenant_id' | 'plan' | 'status'>>,
  Assert<Equal<Public.TenantPlanSummary['plan'], Public.NetworkPlan>>,
  Assert<Equal<Public.TenantPlanStatus['type'], 'granted' | 'trialing' | 'active' | 'paid_lifetime' | 'past_due' | 'cancellation_scheduled' | 'unpaid' | 'cancelled'>>,
  Assert<Equal<Extract<Public.TenantPlanStatus, { type: 'trialing' }>['trial_ends_at'], Public.EpochMilliseconds>>,
  Assert<Missing<Extract<Public.TenantPlanStatus, { type: 'active' }>, 'stripe_customer_id' | 'stripe_payment_method_id' | 'network_provider_id'>>,
  Assert<Equal<Awaited<ReturnType<Admin['tenant']['testTenants']['find']>>, Public.PaginatedResponse<Public.Tenant>>>,
  Assert<Equal<Awaited<ReturnType<Admin['tenant']['wipe']>>, Public.Tenant>>,
  Assert<Equal<Public.MemberTokenCreated["type"], 'secret_created' | 'existing'>>,
  Assert<Equal<Extract<Public.MemberTokenCreated, { value: string }>["type"], 'secret_created'>>,
  Assert<Equal<keyof Extract<Public.MemberTokenCreated, { type: 'secret_created' }>, 'type' | 'token' | 'value'>>,
  Assert<Equal<keyof Extract<Public.MemberTokenCreated, { type: 'existing' }>, 'type' | 'token'>>,
  Assert<Equal<keyof Public.MemberToken, 'id' | 'identity_id' | 'email' | 'name' | 'token_hint' | 'tenants' | 'expiry' | 'status' | 'created_at' | 'updated_at'>>,
  Assert<Equal<Public.MemberTokenTenants, { type: 'all' } | { type: 'ids'; tenant_ids: string[] }>>,
  Assert<Equal<Public.MemberTokenStatus, { type: 'active' } | { type: 'revoked'; revoked_at: Public.EpochMilliseconds }>>,
  Assert<Equal<Public.MemberToken['expiry'], Public.MemberTokenExpiry>>,
  Assert<Equal<Public.MemberTokenExpiry, { type: 'never' } | { type: 'at'; expires_at: Public.EpochMilliseconds }>>,
  Assert<Missing<Public.MemberToken, 'expires_at'>>,
  Assert<Equal<Public.CreateMemberTokenParams, { id: string; name: string; tenants: Public.MemberTokenTenants; expiry: Public.MemberTokenExpiry }>>,
  Assert<Equal<keyof Tokens, 'create' | 'find' | 'revoke' | 'delete'>>,
  Assert<Equal<Parameters<Tokens['create']>[0], Public.CreateMemberTokenParams>>,
  Assert<Equal<Awaited<ReturnType<Tokens['create']>>, Public.MemberTokenCreated>>,
  Assert<Equal<Parameters<Tokens['find']>[0], Public.FindMemberTokensParams | undefined>>,
  Assert<Equal<Public.FindMemberTokensParams, { limit?: number; cursor?: string | null }>>,
  Assert<Equal<Awaited<ReturnType<Tokens['find']>>, Public.PaginatedResponse<Public.MemberToken>>>,
  Assert<Equal<Parameters<Tokens['revoke']>[0], Public.RevokeMemberTokenParams>>,
  Assert<Equal<Public.RevokeMemberTokenParams, { id: string; expected_updated_at: Public.EpochMilliseconds }>>,
  Assert<Equal<Awaited<ReturnType<Tokens['revoke']>>, Public.MemberToken>>,
  Assert<Equal<Parameters<Tokens['delete']>[0], Public.DeleteMemberTokenParams>>,
  Assert<Equal<Public.DeleteMemberTokenParams, { id: string; expected_updated_at: Public.EpochMilliseconds }>>,
  Assert<Equal<Awaited<ReturnType<Tokens['delete']>>, Public.DeletedResponse>>,
  Assert<Equal<Public.MemberCredentialType, { type: 'session' } | { type: 'member_token'; member_token_id: string }>>,
  Assert<Equal<CreateAdminConfig['memberToken'], string | undefined>>,
  Assert<Missing<CreateAdminConfig, 'secretKey'>>,
  Assert<Equal<AdminLogoutResult['type'], 'revoked' | 'unconfirmed' | 'local_only' | 'member_token'>>,
  Assert<Equal<Extract<AdminLogoutResult, { type: 'member_token' }>, { type: 'member_token' }>>,
  Assert<Equal<keyof AdminSession, 'id' | 'email'>>,
  Assert<Missing<AdminSession, 'scope'>>,
  Assert<Missing<CreateAdminConfig, 'tenantId'>>,
  Assert<Missing<CreateAdminConfig, 'market'>>,
  Assert<Missing<CreateAdminConfig, 'locale'>>,
  Assert<Equal<RequestPendingMemberSessionParams, { session_id: string; email: string; network_id: string; language: string; tenant_id?: undefined } | { session_id: string; email: string; tenant_id: string; language: string }>>,
  Assert<Equal<Public.RequestPlatformMemberSessionParams, { session_id: string; email: string; language: string }>>,
  Assert<Equal<Parameters<Admin['member']['auth']['requestCode']>[0], RequestPendingMemberSessionParams>>,
  Assert<Missing<Admin['tenant'], 'adminDomain'>>,
  Assert<Missing<Admin['tenant'], 'branding'>>,
  Assert<Missing<Admin['tenant'], 'userWorkspace'>>,
  Assert<Missing<Admin['tenant'], 'commerce'>>,
  Assert<Missing<Admin, 'setTenantId'>>,
  Assert<Missing<Admin, 'getMarket'>>,
  Assert<Equal<keyof CreateTenantParams, 'id' | 'type' | 'name' | 'timezone' | 'languages' | 'market' | 'sales_channel' | 'location_id' | 'location_address'>>,
  Assert<Equal<CreateTenantParams, Public.CreateTenantParams>>,
  Assert<Missing<Public.Tenant, 'billing_email'>>,
  Assert<Missing<Public.Tenant, 'contact_email'>>,
  Assert<Missing<Public.Tenant, 'default_language'>>,
  Assert<Equal<Public.Tenant['languages'], string[]>>,
  Assert<Equal<Public.Tenant['invoicing'], Public.TenantInvoicing>>,
  Assert<Equal<Extract<Public.CreateTenantType, { type: 'live' }>['owner'], Public.CreateTenantOwner>>,
  Assert<Equal<Public.CreateTenantOwner, { type: 'caller' } | { type: 'email'; email: string; language: string } | { type: 'code'; session_id: string; code: string }>>,
  Assert<Equal<ReturnType<Admin["getAccessToken"]>, string | null>>,
];
