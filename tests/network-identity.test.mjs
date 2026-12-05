import assert from "node:assert/strict";
import test from "node:test";
import { createNetworkIdentity, createStorefront } from "../dist/storefront.js";
import {
  accessToken,
  authToken,
  errorResponse,
  idFactories,
  ids,
  recordFetch,
  refreshToken,
  signedInMe,
  storefrontIdentity,
} from "./helpers/arky-fixtures.mjs";

const apiUrl = "https://network-identity.test";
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
  return createNetworkIdentity({ apiUrl, networkId: ids.network, sessionStorage: storage });
}

async function signIn(client) {
  await client.requestCode({ session_id: sessionId, channel });
  const step = await client.verify({ session_id: sessionId, code: "123456" });
  assert.equal(step.type, "pin_needed");
  return client.enterPin({ session_id: sessionId, pin: "4821" });
}

function signInAnswers(call) {
  if (call.path === `/v1/networks/${ids.network}/auth/code`) return { session_id: call.body.session_id, code_expires_at: 900 };
  if (call.path === `/v1/networks/${ids.network}/auth/verify`) {
    return { type: "pin_needed", session_id: call.body.session_id, pin: { type: "enter" }, expires_at: 1_900_000_000_000 };
  }
  if (call.path === `/v1/networks/${ids.network}/auth/pin`) return authToken(ids.user, call.body.session_id);
  return null;
}

test("a network sign-in proves the code, then the PIN, and keeps the session with its identity", async (context) => {
  const calls = recordFetch(context, (call) => signInAnswers(call) ?? errorResponse(404, "GENERAL.NOT_FOUND", "Not found"));
  const client = networkClient();
  const seen = [];
  client.onAuthStateChanged((session) => seen.push(session));
  const token = await signIn(client);
  assert.equal(token.id, sessionId);
  assert.deepEqual(client.session, { id: sessionId, identity_id: ids.user });
  assert.equal(client.isAuthenticated, true);
  assert.deepEqual(calls.map(({ path, body }) => [path, body]), [
    [`/v1/networks/${ids.network}/auth/code`, { session_id: sessionId, channel }],
    [`/v1/networks/${ids.network}/auth/verify`, { session_id: sessionId, code: "123456" }],
    [`/v1/networks/${ids.network}/auth/pin`, { session_id: sessionId, pin: "4821" }],
  ]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(seen.at(-1), { id: sessionId, identity_id: ids.user });
});

test("a network identity pages its own bookings at the network's user bookings route with its own sign-in", async (context) => {
  const booking = {
    tenant_id: ids.tenant,
    order_id: ids.order,
    order_booking_line_item_id: ids.line,
    interval: { from: 1_900_000_000_000, to: 1_900_000_900_000 },
    status: { type: "pending", expires_at: 1_900_000_000_000 },
  };
  const page = { items: [booking], cursor: null };
  const calls = recordFetch(context, (call) => signInAnswers(call) ?? (call.path === `/v1/networks/${ids.network}/user/bookings` ? page : errorResponse(404, "GENERAL.NOT_FOUND", "Not found")));
  const client = networkClient();
  await signIn(client);
  assert.deepEqual(await client.bookings.find({ limit: 10, cursor: "next" }), page);
  const read = calls.at(-1);
  assert.deepEqual([read.method, read.path, read.query], ["GET", `/v1/networks/${ids.network}/user/bookings`, { limit: "10", cursor: "next" }]);
  assert.equal(read.headers.get("authorization"), `Bearer ${accessToken}`);
});

test("a verified recovery answers the recovery and its identity and signs nobody in", async (context) => {
  const calls = recordFetch(context, () => ({ recovery_id: ids.credit, identity_id: ids.user }));
  const client = networkClient();
  assert.deepEqual(await client.verifyRecovery({ session_id: sessionId, code: "777111" }), {
    recovery_id: ids.credit,
    identity_id: ids.user,
  });
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/networks/${ids.network}/auth/recovery/verify`, { session_id: sessionId, code: "777111" }],
  ]);
  assert.equal(calls[0].headers.get("authorization"), null);
  assert.equal(client.session, null);
  await assert.rejects(async () => client.verifyRecovery({ session_id: "recovery", code: "777111" }), {
    name: "TypeError",
    message: "The recovery session id must be a canonical UUID v4 picked by the app",
  });
});

test("the signed-in identity updates its own profile blocks under the version it read", async (context) => {
  const blocks = [{ id: ids.picked, key: "first_name", type: "text", value: { bs: "Ana" } }];
  const calls = recordFetch(context, (call) => signInAnswers(call) ?? { id: ids.user, blocks: call.body.blocks, updated_at: 2 });
  const client = networkClient();
  await signIn(client);
  const updated = await client.updateProfile({ blocks, expected_updated_at: 1_700_000_000_000 });
  assert.equal(updated.updated_at, 2);
  const profile = calls.at(-1);
  assert.equal(profile.method, "PATCH");
  assert.equal(profile.path, "/v1/members/me");
  assert.deepEqual(profile.body, { blocks, expected_updated_at: 1_700_000_000_000 });
  assert.equal(profile.headers.get("authorization"), `Bearer ${accessToken}`);
});

test("a storefront carrying the network sign-in calls the clinic as the patient and leaves sign-in to the network client", async (context) => {
  const calls = recordFetch(context, (call) => {
    const signedIn = signInAnswers(call);
    if (signedIn) return signedIn;
    if (call.path === "/v1/storefront/user/me") return signedInMe(ids.user, sessionId, channel.email);
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const network = networkClient();
  const storefront = createStorefront(storefrontIdentity, { apiUrl, ...idFactories, networkIdentity: network });
  assert.equal(storefront.session, null);
  assert.equal(storefront.isAuthenticated, false);
  await assert.rejects(storefront.user.ensureSession({ type: "checkout" }), (error) => error.code === "no_session");
  await signIn(network);
  assert.equal(storefront.isAuthenticated, true);
  assert.deepEqual(storefront.session, { type: "network", id: sessionId, identity_id: ids.user, identity: null });
  const me = await storefront.user.getMe();
  assert.equal(me.user.id, ids.user);
  const read = calls.at(-1);
  assert.equal(read.headers.get("authorization"), `Bearer ${accessToken}`);
  assert.equal(read.headers.get("x-arky-tenant-id"), ids.tenant);
  assert.equal(storefront.session.identity.id, ids.user);
  await storefront.user.ensureSession({ type: "checkout" });
  for (const refused of [
    () => storefront.user.requestCode({ channel }),
    () => storefront.user.openAnonymous({ type: "checkout" }),
    () => storefront.user.refresh(),
    () => storefront.user.logout(),
  ]) {
    await assert.rejects(async () => refused(), (error) => error.code === "network_session");
  }
  assert.equal(calls.filter((call) => call.path.startsWith(`/v1/tenants/${ids.tenant}/auth/`)).length, 0);
});

test("a storefront request Arky refuses for an old access token rotates the network session once, shared with the network client", async (context) => {
  let rejected = false;
  const calls = recordFetch(context, (call) => {
    const signedIn = signInAnswers(call);
    if (signedIn) return signedIn;
    if (call.path === "/v1/auth/refresh") {
      return authToken(ids.user, sessionId, { access_token: rotatedAccess, refresh_token: rotatedRefresh });
    }
    if (call.path === "/v1/storefront/user/me") {
      if (!rejected) {
        rejected = true;
        return errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired");
      }
      return signedInMe(ids.user, sessionId, channel.email);
    }
    return errorResponse(404, "GENERAL.NOT_FOUND", "Not found");
  });
  const network = networkClient();
  const storefront = createStorefront(storefrontIdentity, { apiUrl, ...idFactories, networkIdentity: network });
  await signIn(network);
  await storefront.user.getMe();
  const refresh = calls.find((call) => call.path === "/v1/auth/refresh");
  assert.deepEqual(refresh.body, { refresh_token: refreshToken });
  const reads = calls.filter((call) => call.path === "/v1/storefront/user/me");
  assert.deepEqual(
    reads.map((call) => call.headers.get("authorization")),
    [`Bearer ${accessToken}`, `Bearer ${rotatedAccess}`],
  );
  assert.deepEqual(network.session, { id: sessionId, identity_id: ids.user });
});
