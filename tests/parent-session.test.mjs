import assert from "node:assert/strict";
import test from "node:test";
import { createAdmin } from "../dist/index.js";
import { createClient } from "../dist/client.js";
import {
  accessToken,
  authToken,
  errorResponse,
  idFactories,
  ids,
  installGlobal,
  recordFetch,
  refreshToken,
  signedInMe,
} from "./helpers/arky-fixtures.mjs";

const apiUrl = "https://parent-session.test";
const sessionId = "6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62";
const channel = { type: "email", email: "patient@example.test", language: "bs" };
const rotatedAccess = `arky_access_${"n".repeat(43)}`;
const rotatedRefresh = `arky_refresh_${"m".repeat(43)}`;

class MemoryStorage {
  constructor() {
    this.values = new Map();
  }
  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }
  setItem(key, value) {
    this.values.set(key, String(value));
  }
  removeItem(key) {
    this.values.delete(key);
  }
}

function networkClient(storage = new MemoryStorage()) {
  return createClient({ apiUrl, sessionStorage: storage, ...idFactories });
}

function clinicClient(parent) {
  return createClient({ apiUrl, ...idFactories, parentSession: parent });
}

async function signIn(client) {
  await client.identity.requestCode({ tenant_id: ids.network, session_id: sessionId, channel });
  const step = await client.identity.verify({ tenant_id: ids.network, code: "123456" });
  assert.equal(step.type, "pin_needed");
  return client.identity.enterPin({ tenant_id: ids.network, pin: "4821", expected_tenant_id: ids.network });
}

function signInAnswers(call) {
  if (call.path === `/v1/tenants/${ids.network}/auth/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
  if (call.path === `/v1/tenants/${ids.network}/auth/verify`) {
    return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
  }
  if (call.path === `/v1/tenants/${ids.network}/auth/pin`) return authToken(ids.user, call.body.session_id);
  if (call.path === `/v1/client/tenants/${ids.network}/identities/me`) {
    return signedInMe(ids.user, sessionId, channel.email);
  }
  return null;
}

function notFound() {
  return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
}

test("a person signs in once at the Network tenant's client, whose carrier holds that sign-in for its Standard tenants", async (context) => {
  const calls = recordFetch(context, (call) => signInAnswers(call) ?? notFound());
  const network = networkClient();
  const seen = [];
  network.carrier.onSignedInChanged((signedIn) => seen.push(signedIn));
  assert.equal(network.carrier.signedIn, null);
  assert.equal(network.carrier.credentials.getTokens(), null);
  const token = await signIn(network);
  assert.equal(token.id, sessionId);
  assert.equal(network.session.type, "signed_in");
  assert.deepEqual(network.carrier.signedIn, { id: sessionId, identity_id: ids.user });
  assert.deepEqual(network.carrier.credentials.getTokens(), { id: sessionId, access_token: accessToken, refresh_token: refreshToken });
  assert.deepEqual(calls.map(({ path, body }) => [path, body]), [
    [`/v1/tenants/${ids.network}/auth/code`, { session_id: sessionId, channel }],
    [`/v1/tenants/${ids.network}/auth/verify`, { session_id: sessionId, code: "123456" }],
    [`/v1/tenants/${ids.network}/auth/pin`, { session_id: sessionId, pin: "4821" }],
    [`/v1/client/tenants/${ids.network}/identities/me`, null],
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(seen, [{ id: sessionId, identity_id: ids.user }]);
});

test("a person pages their own bookings across tenants with the sign-in made at the Network tenant", async (context) => {
  const booking = {
    tenant_id: ids.tenant,
    order_id: ids.order,
    order_booking_line_item_id: ids.line,
    total_interval: { from: 1_900_000_000_000, to: 1_900_000_900_000 },
    interval: { from: 1_900_000_000_000, to: 1_900_000_900_000 },
    status: { type: "pending", expires_at: 1_900_000_000_000 },
  };
  const page = { items: [booking], cursor: null };
  const calls = recordFetch(context, (call) => signInAnswers(call) ?? (call.path === "/v1/identities/me/bookings" ? page : notFound()));
  const network = networkClient();
  await signIn(network);
  assert.deepEqual(await network.identity.bookings.find({ limit: 10, cursor: "next" }), page);
  const read = calls.at(-1);
  assert.deepEqual([read.method, read.path, read.query], ["GET", "/v1/identities/me/bookings", { limit: "10", cursor: "next" }]);
  assert.equal(read.headers.get("authorization"), `Bearer ${accessToken}`);
});

test("a person reads their bookings in a time range, newest first, and a range that ends before it starts is the Server's 400", async (context) => {
  const page = { items: [], cursor: "older" };
  const range = { field: "range", error: "from must come before to" };
  const calls = recordFetch(context, (call) => {
    const signedIn = signInAnswers(call);
    if (signedIn) return signedIn;
    if (call.query.to === "1900000000000") return errorResponse(400, "GENERAL.VALIDATION_FAILED", "Validation failed", { validation_errors: [range] });
    return page;
  });
  const network = networkClient();
  await signIn(network);
  const asked = { from: 1_900_000_000_000, to: 1_900_600_000_000, sort_direction: "desc", limit: 50, cursor: "newer" };
  assert.deepEqual(await network.identity.bookings.find(asked), page);
  await assert.rejects(network.identity.bookings.find({ from: 1_900_000_000_000, to: 1_900_000_000_000 }), (error) => error.statusCode === 400 && error.code === "GENERAL.VALIDATION_FAILED" && error.validationErrors[0].field === "range");
  const reads = calls.slice(-2);
  assert.deepEqual(reads.map((call) => [call.method, call.path, call.query]), [
    ["GET", "/v1/identities/me/bookings", { from: "1900000000000", to: "1900600000000", sort_direction: "desc", limit: "50", cursor: "newer" }],
    ["GET", "/v1/identities/me/bookings", { from: "1900000000000", to: "1900000000000" }],
  ]);
});

test("the Network tenant's client reads named Standard tenants by ids in one public request, in the order Arky answers them", async (context) => {
  const clinic = (tenantId, key) => ({ tenant_id: tenantId, network_tenant_id: ids.network, key, categories: [], locations: [], sales_channels: [], markets: [] });
  const page = { items: [clinic(ids.otherTenant, "druga"), clinic(ids.tenant, "prva")], cursor: null };
  const calls = recordFetch(context, () => page);
  const network = networkClient();
  assert.deepEqual(await network.network.tenants.findByIds({ network_tenant_id: ids.network, ids: [ids.otherTenant, ids.tenant] }), page);
  assert.deepEqual(calls.map((call) => [call.method, call.path, call.query]), [
    ["GET", `/v1/client/network-tenants/${ids.network}/tenants`, { ids: JSON.stringify([ids.otherTenant, ids.tenant]) }],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
});

test("a recovery code is verified at the tenant whose staff started it, answers the recovery and its identity and signs nobody in", async (context) => {
  const calls = recordFetch(context, () => ({ recovery_id: ids.credit, identity_id: ids.user }));
  const admin = createAdmin({ apiUrl });
  assert.deepEqual(await admin.identities.verifyRecovery({ tenant_id: ids.network, session_id: sessionId, code: "777111" }), {
    recovery_id: ids.credit,
    identity_id: ids.user,
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${ids.network}/auth/recovery/verify`, { session_id: sessionId, code: "777111" }],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(admin.session, null);
  await assert.rejects(async () => admin.identities.verifyRecovery({ tenant_id: ids.network, session_id: "recovery", code: "777111" }), {
    name: "TypeError",
    message: "The recovery session id must be a canonical UUID v4 picked by the app",
  });
});

test("staff signed in at the Network tenant update their own profile under the version they read", async (context) => {
  const addresses = [{ label: "Home", address: { name: "Ana", company: null, street1: "Main 1", street2: null, city: "Sarajevo", state: null, postal_code: "71000", country: "BA", phone: null, email: "ana@example.test" } }];
  const calls = recordFetch(context, (call) => call.path.endsWith("/auth/verify")
    ? { type: "signed_in", token: authToken(ids.user, call.body.session_id) }
    : { id: ids.user, tenant_id: ids.network, addresses: call.body.addresses, updated_at: 2 });
  const admin = createAdmin({ apiUrl });
  await admin.auth.verify({ tenant_id: ids.network, session_id: sessionId, code: "123456" });
  const updated = await admin.me.updateProfile({ addresses, expected_updated_at: 1_700_000_000_000 });
  assert.equal(updated.updated_at, 2);
  const profile = calls.at(-1);
  assert.equal(profile.method, "PATCH");
  assert.equal(profile.path, "/v1/identities/me");
  assert.deepEqual(profile.body, { addresses, expected_updated_at: 1_700_000_000_000 });
  assert.equal(profile.headers.get("authorization"), `Bearer ${accessToken}`);
});

test("a Standard tenant's client carrying the Network tenant's sign-in calls the clinic as the person and leaves sign-in to the Network tenant's client", async (context) => {
  const calls = recordFetch(context, (call) => {
    const signedIn = signInAnswers(call);
    if (signedIn) return signedIn;
    if (call.path === `/v1/client/tenants/${ids.tenant}/identities/me`) return signedInMe(ids.user, sessionId, channel.email);
    if (call.path === "/v1/auth/logout") return true;
    return notFound();
  });
  const network = networkClient();
  const clinic = clinicClient(network);
  assert.equal(clinic.session, null);
  assert.equal(clinic.isAuthenticated, false);
  await assert.rejects(clinic.identity.ensureSession(ids.tenant, { type: "checkout" }), (error) => error.code === "no_session");
  await signIn(network);
  assert.equal(clinic.isAuthenticated, true);
  assert.deepEqual(clinic.session, { type: "parent", id: sessionId, identity_id: ids.user, identity: null });
  const me = await clinic.identity.getMe({ tenant_id: ids.tenant });
  assert.equal(me.user.id, ids.user);
  const read = calls.at(-1);
  assert.equal(read.headers.get("authorization"), `Bearer ${accessToken}`);
  assert.equal(read.headers.get("x-arky-tenant-id"), null);
  assert.equal(clinic.session.identity.id, ids.user);
  await clinic.identity.ensureSession(ids.tenant, { type: "checkout" });
  for (const refused of [
    () => clinic.identity.requestCode({ tenant_id: ids.tenant, channel }),
    () => clinic.identity.verify({ tenant_id: ids.tenant, code: "123456" }),
    () => clinic.identity.enterPin({ tenant_id: ids.tenant, pin: "4821" }),
    () => clinic.identity.openAnonymous(ids.tenant, { type: "checkout" }),
    () => clinic.identity.refresh(),
    () => clinic.identity.changePin({ pin: "4821", new_pin: "9034" }),
    () => clinic.identity.deleteMe(),
    () => clinic.identity.logout(),
  ]) {
    await assert.rejects(async () => refused(), (error) => error.name === "ArkyError" && error.code === "parent_session");
  }
  assert.equal(calls.filter((call) => call.path.startsWith(`/v1/tenants/${ids.tenant}/auth/`)).length, 0);
  assert.equal(clinic.carrier.signedIn, null);
  const seen = [];
  clinic.onAuthStateChanged((session) => seen.push(session));
  await network.identity.logout();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(clinic.session, null);
  assert.equal(clinic.isAuthenticated, false);
  assert.equal(seen.at(-1), null);
});

test("a Standard tenant's client request Arky refuses for an old access token rotates the Network tenant's session once, shared with its client", async (context) => {
  let rejected = false;
  const calls = recordFetch(context, (call) => {
    const signedIn = signInAnswers(call);
    if (signedIn) return signedIn;
    if (call.path === "/v1/auth/refresh") {
      return authToken(ids.user, sessionId, { access_token: rotatedAccess, refresh_token: rotatedRefresh });
    }
    if (call.path === `/v1/client/tenants/${ids.tenant}/identities/me`) {
      if (!rejected) {
        rejected = true;
        return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
      }
      return signedInMe(ids.user, sessionId, channel.email);
    }
    return notFound();
  });
  const network = networkClient();
  const clinic = clinicClient(network);
  await signIn(network);
  await clinic.identity.getMe({ tenant_id: ids.tenant });
  assert.deepEqual(calls.filter((call) => call.path === "/v1/auth/refresh").map((call) => call.body), [{ refresh_token: refreshToken }]);
  const reads = calls.filter((call) => call.path === `/v1/client/tenants/${ids.tenant}/identities/me`);
  assert.deepEqual(reads.map((call) => call.headers.get("authorization")), [`Bearer ${accessToken}`, `Bearer ${rotatedAccess}`]);
  assert.deepEqual(network.carrier.credentials.getTokens(), { id: sessionId, access_token: rotatedAccess, refresh_token: rotatedRefresh });
  assert.deepEqual(clinic.session, { type: "parent", id: sessionId, identity_id: ids.user, identity: signedInMe(ids.user, sessionId, channel.email).user });
});

test("on a phone, with neither Web Locks nor a document, clinic calls Arky refuses together rotate the Network tenant's session once", async (context) => {
  installGlobal(context, "window", globalThis);
  installGlobal(context, "navigator", { product: "ReactNative" });
  installGlobal(context, "localStorage", undefined);
  const calls = recordFetch(context, (call) => {
    const signedIn = signInAnswers(call);
    if (signedIn) return signedIn;
    if (call.path === "/v1/auth/refresh") {
      return authToken(ids.user, sessionId, { access_token: rotatedAccess, refresh_token: rotatedRefresh });
    }
    if (call.path === `/v1/client/tenants/${ids.tenant}/identities/me`) {
      return call.headers.get("authorization") === `Bearer ${rotatedAccess}` ? signedInMe(ids.user, sessionId, channel.email) : errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
    }
    return notFound();
  });
  const network = networkClient();
  const clinic = clinicClient(network);
  await signIn(network);
  const [first, second] = await Promise.all([clinic.identity.getMe({ tenant_id: ids.tenant }), clinic.identity.getMe({ tenant_id: ids.tenant })]);
  assert.equal(first.user.id, ids.user);
  assert.equal(second.user.id, ids.user);
  assert.deepEqual(calls.filter((call) => call.path === "/v1/auth/refresh").map((call) => call.body), [{ refresh_token: refreshToken }]);
  assert.deepEqual(
    calls.filter((call) => call.path === `/v1/client/tenants/${ids.tenant}/identities/me`).map((call) => call.headers.get("authorization")).sort(),
    [`Bearer ${accessToken}`, `Bearer ${accessToken}`, `Bearer ${rotatedAccess}`, `Bearer ${rotatedAccess}`].sort(),
  );
  assert.deepEqual(network.carrier.signedIn, { id: sessionId, identity_id: ids.user });
});

test("a Standard tenant's client carrying the staff Admin client's sign-in at the Network tenant calls as that identity and leaves sign-in to the Admin client", async (context) => {
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/tenants/${ids.network}/auth/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === `/v1/client/tenants/${ids.tenant}/identities/me`) return signedInMe(ids.user, sessionId, channel.email);
    if (call.path === "/v1/auth/logout") return true;
    return notFound();
  });
  const admin = createAdmin({ apiUrl });
  const clinic = clinicClient(admin);
  assert.equal(clinic.session, null);
  assert.equal(admin.carrier.signedIn, null);
  await admin.auth.verify({ tenant_id: ids.network, session_id: sessionId, code: "123456" });
  assert.deepEqual(admin.carrier.signedIn, { id: sessionId, identity_id: ids.user });
  assert.deepEqual(clinic.session, { type: "parent", id: sessionId, identity_id: ids.user, identity: null });
  await clinic.identity.getMe({ tenant_id: ids.tenant });
  const read = calls.at(-1);
  assert.equal(read.headers.get("authorization"), `Bearer ${accessToken}`);
  assert.equal(read.headers.get("x-arky-tenant-id"), null);
  await assert.rejects(async () => clinic.identity.logout(), (error) => error.name === "ArkyError" && error.code === "parent_session");
  assert.equal(createAdmin({ apiUrl, apiToken: `arky_api_${"t".repeat(42)}A` }).carrier.signedIn, null);
  assert.deepEqual(await admin.logout(), { type: "revoked", session_id: sessionId });
  assert.equal(clinic.session, null);
  assert.equal(calls.filter((call) => call.path.startsWith(`/v1/tenants/${ids.tenant}/auth/`)).length, 0);
});

test("a Standard tenant's client request Arky refuses for an old access token rotates the staff Admin client's sign-in once", async (context) => {
  let rejected = false;
  const calls = recordFetch(context, (call) => {
    if (call.path === `/v1/tenants/${ids.network}/auth/verify`) return { type: "signed_in", token: authToken(ids.user, call.body.session_id) };
    if (call.path === "/v1/auth/refresh") {
      return authToken(ids.user, sessionId, { access_token: rotatedAccess, refresh_token: rotatedRefresh });
    }
    if (call.path === `/v1/client/tenants/${ids.tenant}/identities/me`) {
      if (!rejected) {
        rejected = true;
        return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
      }
      return signedInMe(ids.user, sessionId, channel.email);
    }
    return notFound();
  });
  const admin = createAdmin({ apiUrl });
  const clinic = clinicClient(admin);
  await admin.auth.verify({ tenant_id: ids.network, session_id: sessionId, code: "123456" });
  await clinic.identity.getMe({ tenant_id: ids.tenant });
  assert.deepEqual(calls.filter((call) => call.path === "/v1/auth/refresh").map((call) => call.body), [{ refresh_token: refreshToken }]);
  assert.deepEqual(
    calls.filter((call) => call.path === `/v1/client/tenants/${ids.tenant}/identities/me`).map((call) => call.headers.get("authorization")),
    [`Bearer ${accessToken}`, `Bearer ${rotatedAccess}`],
  );
  assert.equal(admin.getAccessToken(), rotatedAccess);
  assert.deepEqual(admin.session, { id: sessionId, identity_id: ids.user, signed_in_with: undefined });
});
