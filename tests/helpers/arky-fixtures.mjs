export const apiUrl = "https://api.example.test";
export const visitorToken = `user_visitor_${"v".repeat(64)}`;
export const accessToken = `user_access_${"t".repeat(64)}`;
export const refreshToken = `user_refresh_${"r".repeat(64)}`;

export const ids = {
  tenant: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19",
  otherTenant: "b8e1d4a7-2c95-4f36-9d08-6a3c7e1f0b52",
  user: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58",
  otherUser: "3a7d9c15-6e24-4b80-9f1c-8d5e2a6b0c47",
  session: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63",
  otherSession: "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14",
  cart: "9f1b6e23-e2ea-4ab9-a1b7-eaaf550ddf41",
  otherCart: "2b815d21-78be-431a-b49c-0d5d62c87823",
  thirdCart: "6ef796c1-e503-4679-b0d7-79966c193ca2",
  order: "4a2c7c0d-4389-4aae-b3d7-02ff834a024d",
  otherOrder: "c7d4b584-c4c3-4bfd-9c16-9d2c359e10d9",
  line: "3e956b8d-efc3-42e6-a5c1-9fb38ea840fa",
  otherLine: "19f4bc18-4259-46b8-b5ef-3579d1dac971",
  product: "0b3e9c17-5a2d-4f86-9e01-7c4b6d2a8f35",
  variant: "7a1e5c39-4b82-4d60-9f17-3c8e2a6d0b54",
  package: "e4c8a2f6-1b73-4d95-a0e7-5f2c9b6d3a18",
  otherPackage: "9b2e4d71-6a35-4c08-8f1e-3d7a5c9b2e46",
  market: "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94",
  channel: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28",
  otherChannel: "2f93c156-7d04-4b8a-96e5-01caeb47a632",
  network: "61dcba27-8e49-43b5-90a6-2f7e56834cd1",
  plan: "fea7c682-3b91-4ad5-8e20-69d137b54c08",
  paymentOption: "5b8c1e47-3d29-4a6f-9c15-7e0d2f4a8b31",
  otherPaymentOption: "2f0a5d3c-9a1e-4b7e-8f4c-6c2a1b3d5e70",
  payment: "f17c0b95-2e4d-4a83-9b6c-31d5e8a70f24",
  company: "f581728f-8a86-4598-b27b-ef5ea7636277",
  companyLocation: "8c68fc2e-57b6-44fc-8f9c-6cbd1c76dbcf",
  otherCompanyLocation: "ac2cc7a2-c57c-43da-999b-4b7c21bda9ee",
  packageMember: "d397ff50-690b-4da7-9fb9-17740e535d69",
  credit: "bef10d85-72e3-4853-9c12-8e419dc2d8dc",
  form: "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60",
  submission: "4b9e2d71-8a36-4c05-9f1e-6d3a7b0c5e92",
  member: "ca60db1c-68d1-42d5-8b55-8a1e04f2cb2f",
  price: "2c9e4a7b-5d31-4f86-a0b2-7e3c9d1f5a64",
  otherPrice: "7f3b1d95-0c2e-4a68-b4d1-9e6a2c8f0b37",
  packageItem: "5a8d2f61-3b7e-4c09-9f14-6d2b8e0a4c73",
  picked: "5c0e7a92-3b14-4d68-9f2a-1e7c4b9d0a36",
};

export const storefrontIdentity = { tenantId: ids.tenant, salesChannelId: ids.channel };
export const otherStorefrontIdentity = { tenantId: ids.otherTenant, salesChannelId: ids.otherChannel };

export const factoryOrderToken = `arky_ot_${"F".repeat(42)}A`;

let factoryIdCount = 0;

export function factoryId(index) {
  return `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

export function idSequence(...values) {
  const queue = [...values];
  return () => {
    if (queue.length === 0) throw new Error("The test ran out of picked ids");
    return queue.shift();
  };
}

export const idFactories = {
  createVisitorIdentity: () => ({ identity_id: ids.user, session_id: ids.session }),
  createSessionId: () => ids.otherSession,
  createId: () => factoryId(++factoryIdCount),
  createOrderToken: () => factoryOrderToken,
};

export const fixedIdFactories = {
  createVisitorIdentity: () => ({ identity_id: ids.otherUser, session_id: ids.otherSession }),
  createSessionId: () => ids.otherSession,
  createId: () => ids.picked,
  createOrderToken: () => factoryOrderToken,
};

export function jsonResponse(body, status = 200) {
  if (status === 204 || body === undefined) return new Response(null, { status: status === 200 ? 204 : status });
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

export function errorResponse(status, error = "GENERAL.REFUSED", message = "Refused", extra = {}) {
  return jsonResponse({ message, error, status_code: status, validation_errors: [], ...extra }, status);
}

function decodeBody(body, headers) {
  if (body === undefined || body === null) return null;
  if (typeof FormData !== "undefined" && body instanceof FormData) return body;
  if (headers.get("content-type") === "application/x-www-form-urlencoded") return String(body);
  return JSON.parse(String(body));
}

export function marketRecord(key = "hrv", overrides = {}) {
  return { id: ids.market, key, currency: "eur", tax_mode: "inclusive", payment_option_ids: [ids.paymentOption], ...overrides };
}

export function recordFetch(context, respond, { answerMarkets = true } = {}) {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (input, init = {}) => {
    const url = new URL(String(input));
    const headers = new Headers(init.headers);
    if (answerMarkets && url.pathname.startsWith("/v1/storefront/markets/by-key/")) {
      return jsonResponse(marketRecord(decodeURIComponent(url.pathname.split("/").at(-1))));
    }
    const call = {
      url,
      href: url.href,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      method: init.method ?? "GET",
      headers,
      body: decodeBody(init.body, headers),
      signal: init.signal,
    };
    calls.push(call);
    const reply = await respond(call, calls.length);
    return reply instanceof Response ? reply : jsonResponse(reply);
  });
  return calls;
}

export function userRecord(id = ids.user, overrides = {}) {
  return {
    id,
    tenant_id: ids.tenant,
    type: { type: "tenant_anonymous_user" },
    channels: [],
    contacts: [],
    addresses: [],
    default_shipping_address_id: null,
    default_billing_address_id: null,
    blocks: [],
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
    ...overrides,
  };
}

export const signedInEmail = "user@example.test";

export function confirmedEmail(email = signedInEmail, language = "en") {
  return { type: "confirmed_email", email, language };
}

export function signedInUser(id = ids.user, email = signedInEmail, overrides = {}) {
  return userRecord(id, {
    type: { type: "tenant_user", links: [] },
    channels: [{ type: "email", email, language: "en", since: 1_700_000_000_000 }],
    contacts: [confirmedEmail(email)],
    ...overrides,
  });
}

export function visitorSession(identityId = ids.user, sessionId = ids.session, token = visitorToken) {
  return {
    type: "visitor",
    id: sessionId,
    identity_id: identityId,
    status: { type: "active" },
    token,
    expires_at: 1_900_000_000_000,
  };
}

export function emailSession(identityId = ids.user, sessionId = ids.session, overrides = {}) {
  return {
    type: "tenant_user_signed_in_by_email",
    id: sessionId,
    identity_id: identityId,
    status: { type: "active" },
    email: signedInEmail,
    access_token: accessToken,
    refresh_token: refreshToken,
    access_expires_at: 1_900_000_000_000,
    refresh_expires_at: 1_900_000_600_000,
    authenticated_at: 1_700_000_000_000,
    ...overrides,
  };
}

export function phoneSession(identityId = ids.user, sessionId = ids.session, number = "+38761222333", overrides = {}) {
  return {
    type: "tenant_user_signed_in_by_phone",
    id: sessionId,
    identity_id: identityId,
    status: { type: "active" },
    number,
    access_token: accessToken,
    refresh_token: refreshToken,
    access_expires_at: 1_900_000_000_000,
    refresh_expires_at: 1_900_000_600_000,
    authenticated_at: 1_700_000_000_000,
    ...overrides,
  };
}

export function sessionResult(identityId = ids.user, session = visitorSession(identityId)) {
  switch (session.type) {
    case "tenant_user_signed_in_by_email":
      return { user: signedInUser(identityId, session.email), session };
    case "tenant_user_signed_in_by_phone":
      return {
        user: userRecord(identityId, {
          type: { type: "tenant_user", links: [] },
          channels: [{ type: "phone", number: session.number, language: "en", since: 1_700_000_000_000 }],
          contacts: [{ type: "confirmed_phone", number: session.number, language: "en", sms: { type: "off" } }],
        }),
        session,
      };
    case "network_user_tenant_key":
      return {
        user: userRecord(identityId, { type: { type: "tenant_user", links: [{ type: "network", since: 1_700_000_000_000 }] } }),
        session,
      };
    default:
      return { user: userRecord(identityId), session };
  }
}

export function storedSession(identityId = ids.user, session = visitorSession(identityId)) {
  return JSON.stringify({ version: 7, ...sessionResult(identityId, session), guardian_key: null });
}

export class SessionStorage {
  constructor(initial = null) {
    this.values = new Map();
    this.initial = initial;
  }

  getItem(key) {
    if (this.values.has(key)) return this.values.get(key);
    return key.startsWith("arky_user_session:") ? this.initial : null;
  }

  setItem(key, value) {
    if (key.startsWith("arky_user_session:")) this.initial = null;
    this.values.set(key, String(value));
  }

  removeItem(key) {
    if (key.startsWith("arky_user_session:")) this.initial = null;
    this.values.delete(key);
  }

  keys(prefix) {
    return [...this.values.keys()].filter((key) => key.startsWith(prefix));
  }
}

export function visitorStorage(identityId = ids.user, sessionId = ids.session) {
  return new SessionStorage(storedSession(identityId, visitorSession(identityId, sessionId)));
}

export function signedInStorage(identityId = ids.user, sessionId = ids.session) {
  return new SessionStorage(storedSession(identityId, emailSession(identityId, sessionId)));
}

export function cartRecord(overrides = {}) {
  return {
    id: ids.cart,
    tenant_id: ids.tenant,
    identity_id: ids.user,
    buyer: { type: "user" },
    sales_channel_id: ids.channel,
    package_id: ids.package,
    market_id: ids.market,
    status: { type: "active" },
    origin: { type: "storefront", user_session_id: ids.session },
    blocks: [],
    line_items: [],
    delivery_groups: [],
    billing_address: null,
    promotion_code_ids: [],
    offer: null,
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_001,
    ...overrides,
  };
}

export function quoteRecord(overrides = {}) {
  return {
    cart_id: ids.cart,
    tenant_id: ids.tenant,
    identity_id: ids.user,
    buyer: { type: "user" },
    market_id: ids.market,
    sales_channel_id: ids.channel,
    package_id: ids.package,
    currency: "eur",
    tax_mode: "inclusive",
    language: "en",
    lines: [],
    deliveries: [],
    shipping_choices: [],
    promotions: [],
    promotion_codes: [],
    billing_address: null,
    totals: { subtotal: 2500, delivery: 0, discount: 0, tax: 0, total: 2500 },
    payment_option_ids: [ids.paymentOption],
    suggested_payment_option_id: ids.paymentOption,
    blockers: [],
    ready: true,
    quoted_at: 1_700_000_000_500,
    presentation_digest: "d".repeat(64),
    ...overrides,
  };
}

export function placedAcceptance(overrides = {}) {
  return {
    type: "placed",
    order_id: ids.order,
    number: "1001",
    payment_id: null,
    payment_method_id: null,
    payment_method_setup: null,
    payment_action: { type: "none" },
    ...overrides,
  };
}

export function placedOrder(overrides = {}) {
  return {
    id: ids.order,
    number: "1001",
    tenant_id: ids.tenant,
    source: { type: "cart", cart_id: ids.cart, placed_by: { type: "user", identity_id: ids.user, user_session_id: ids.session } },
    identity_id: ids.user,
    status: "confirmed",
    ...overrides,
  };
}

export function checkoutRequest(overrides = {}) {
  return {
    order_token: "arky_ot_" + "A".repeat(43),
    order_id: ids.order,
    cart_id: ids.cart,
    expected_updated_at: 1_700_000_000_001,
    presentation_digest: "d".repeat(64),
    contact_email: { email: "buyer@example.test", language: "en" },
    payment: {
      type: "payment_option",
      payment_option_id: ids.paymentOption,
      return_url: "https://shop.example.test/return",
      save_payment_method: { type: "dont_save" },
    },
    ...overrides,
  };
}

export function installGlobal(context, name, value) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  context.after(() => {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  });
}
