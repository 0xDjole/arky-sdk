import type { RequestOptions } from '../types/httpClient';
import { ArkyError } from '../types/apiError';
import { isCanonicalId } from './ids';

export function isOrderToken(value: unknown): value is string {
  return typeof value === 'string' && /^arky_ot_[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value);
}

export function createOrderToken(): string {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
    throw new TypeError("Generating an order token requires Web Crypto getRandomValues or an explicit createOrderToken factory");
  }
  const bytes = cryptoApi.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!);
  return `arky_ot_${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

export function orderTokenOptions(options?: RequestOptions): RequestOptions | undefined {
  if (options?.order_token === undefined) return options;
  const { order_token, ...transport } = options;
  if (order_token === null) return transport;
  if (!isOrderToken(order_token)) throw new TypeError('The order token must contain 32 random bytes in canonical base64url');
  const headers = Object.fromEntries(Object.entries(transport.headers ?? {}).filter(([name]) => name.toLowerCase() !== 'x-arky-order-token'));
  return { ...transport, headers: { ...headers, 'X-Arky-Order-Token': order_token } };
}

function tokenKey(scope: string, orderId: string): string {
  if (!scope || !isCanonicalId(orderId)) throw new TypeError('An order token needs its exact scope and canonical Order ID');
  return `arky:order-token:v1:${encodeURIComponent(scope)}:${orderId}`;
}

export function retainOrderToken(scope: string, orderId: string, token: string): void {
  if (!isOrderToken(token)) throw new TypeError('Invalid order token');
  const key = tokenKey(scope, orderId);
  const previous = globalThis.localStorage.getItem(key);
  if (previous !== null && previous !== token) throw new ArkyError('token_conflict', 'This Order already has a different retained token');
  globalThis.localStorage.setItem(key, token);
  if (globalThis.localStorage.getItem(key) !== token) throw new ArkyError('storage', 'The Order token could not be retained');
}

export function readOrderToken(scope: string, orderId: string): string | null {
  const token = globalThis.localStorage.getItem(tokenKey(scope, orderId));
  if (token !== null && !isOrderToken(token)) throw new ArkyError('storage', 'The retained Order token is invalid');
  return token;
}

export function replaceOrderToken(scope: string, orderId: string, token: string): void {
  if (!isOrderToken(token)) throw new TypeError('Invalid order token');
  const key = tokenKey(scope, orderId);
  globalThis.localStorage.setItem(key, token);
  if (globalThis.localStorage.getItem(key) !== token) throw new ArkyError('storage', 'The Order token could not be retained');
}
