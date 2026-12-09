import { createAdmin } from 'arky-sdk';
import type { MessageRule, MessageRuleType, WebhookEvent } from 'arky-sdk';

type True<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

declare const admin: ReturnType<typeof createAdmin>;
type WebhookRule = Extract<MessageRuleType, { type: 'webhook' }>;
const hook: WebhookRule = {
  type: 'webhook',
  events: [{ type: 'record.updated', collections: { type: 'all' }, records: { type: 'keys', keys: ['guide'] } }],
  url: 'https://hooks.example.test/arky',
  headers: { 'x-shop': 'one' },
  secret: 'whsec_test',
};
const webhooks: Promise<{ items: MessageRule[]; cursor: string | null }> = admin.notification.messageRule.find({ tenant_id: 'tenant', type: 'webhook' });
const created: Promise<MessageRule> = admin.notification.messageRule.create({ tenant_id: 'tenant', id: '3c5e7a9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f', name: 'Record hook', type: hook, status: 'active' });
const scoped: WebhookEvent = { type: 'record.updated', collections: { type: 'all' }, records: { type: 'keys', keys: ['guide'] } };
const createdRecord: WebhookEvent = { type: 'record.created', collections: { type: 'ids', collection_ids: ['collection'] }, records: { type: 'all' } };
const updatedRecord: WebhookEvent = { type: 'record.updated', collections: { type: 'all' }, records: { type: 'all' } };
const removedRecord: WebhookEvent = { type: 'record.deleted', collections: { type: 'ids', collection_ids: [] }, records: { type: 'all' } };
const member: WebhookEvent = { type: 'package_member.payment_method_changed' };
const conversation: WebhookEvent = { type: 'conversation_message.created' };
const packageItem: WebhookEvent = { type: 'package_item.updated' };
void [webhooks, created, scoped, createdRecord, updatedRecord, removedRecord, member, conversation, packageItem];

export type HookDiscoveryContracts = [
  True<Missing<typeof admin.tenant, 'buildHook' | 'webhook'>>,
  True<Equal<keyof WebhookRule, 'type' | 'events' | 'url' | 'headers' | 'secret'>>,
  True<Equal<WebhookRule['events'], WebhookEvent[]>>,
  True<Equal<WebhookRule['headers'], Record<string, string>>>,
  True<'event' extends keyof WebhookEvent ? false : true>,
  True<Equal<Extract<WebhookEvent, { type: 'record.created' }>['collections'], { type: 'all' } | { type: 'ids'; collection_ids: string[] }>>,
  True<Equal<Extract<WebhookEvent, { type: 'record.updated' }>['collections'], { type: 'all' } | { type: 'ids'; collection_ids: string[] }>>,
  True<Equal<Extract<WebhookEvent, { type: 'record.deleted' }>['collections'], { type: 'all' } | { type: 'ids'; collection_ids: string[] }>>,
  True<Equal<Extract<WebhookEvent['type'], `record.${string}`>, 'record.created' | 'record.updated' | 'record.deleted'>>,
  True<Equal<Extract<WebhookEvent['type'], `conversation${string}`>, 'conversation.created' | 'conversation.updated' | 'conversation_message.created'>>,
  True<Equal<Extract<WebhookEvent['type'], `package.${string}` | `package_item${string}` | `package_access.${string}`>, 'package.created' | 'package.updated' | 'package.deleted' | 'package_item.created' | 'package_item.updated' | 'package_item.deleted' | 'package_access.created' | 'package_access.deleted' | 'package_item_price.created' | 'package_item_price.updated' | 'package_item_price.deleted'>>,
  True<Equal<Extract<WebhookEvent['type'], `booking_offering.${string}` | `package_offering.${string}`>, 'booking_offering.created' | 'booking_offering.updated' | 'booking_offering.deleted' | 'package_offering.created' | 'package_offering.updated' | 'package_offering.deleted'>>,
  True<Equal<Extract<WebhookEvent['type'], `package_member.${string}`>,
    | 'package_member.activated' | 'package_member.paused' | 'package_member.resumed'
    | 'package_member.blocked' | 'package_member.cancelled' | 'package_member.renewed' | 'package_member.payment_failed'
    | 'package_member.switched' | 'package_member.renewal_skipped'
    | 'package_member.payment_method_changed'>>,
  True<Equal<Extract<WebhookEvent['type'], `subscription.${string}` | 'package.member_added' | 'package.member_removed'>, never>>,
  True<Equal<Extract<WebhookEvent['type'], `fiscal_receipt.${string}` | `invoice.${string}` | `credit_note.${string}`>,
    | 'fiscal_receipt.done' | 'fiscal_receipt.refused' | 'fiscal_receipt.unknown'
    | 'invoice.issued' | 'invoice.outside_number_removed' | 'invoice.discarded' | 'invoice.reversed'
    | 'credit_note.issued' | 'credit_note.outside_number_removed'>>,
];
