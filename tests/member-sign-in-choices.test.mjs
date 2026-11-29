import assert from "node:assert/strict";
import test from "node:test";

import { createAdmin } from "../dist/admin.js";
import { apiUrl, errorResponse, ids, recordFetch } from "./helpers/arky-fixtures.mjs";

const sessionId = "6f1d3b85-2c47-4e90-a8b3-5d7f9e1c3a62";
const email = "staff@clinic.example.test";

function authToken() {
  return {
    id: sessionId,
    access_token: `member_access_${"a".repeat(43)}`,
    refresh_token: `member_refresh_${"r".repeat(43)}`,
    access_expires_at: 1_900_000_000_000,
    refresh_expires_at: 1_900_000_600_000,
  };
}

test("the network page proves one code, lists where the email may sign in, then signs in at the picked clinic", async (context) => {
  const firstPage = {
    choices: [
      { type: "network", network_id: ids.network, name: "Clinics" },
      { type: "tenant", tenant_id: ids.tenant, name: "First clinic" },
    ],
    cursor: "next",
  };
  const secondPage = { choices: [{ type: "tenant", tenant_id: ids.otherTenant, name: "Second clinic" }], cursor: null };
  const calls = recordFetch(context, (call) => {
    if (call.path === "/v1/auth/code") return { session_id: call.body.session_id, verification_expires_at: 900 };
    if (call.path === "/v1/auth/choices") return call.body.cursor ? secondPage : firstPage;
    return authToken();
  });
  const auth = createAdmin({ apiUrl }).member.auth;

  await auth.requestCode({ session_id: sessionId, email, network_id: ids.network, language: "bs" });
  assert.deepEqual(await auth.findChoices({ session_id: sessionId, code: "123456", limit: 2 }), firstPage);
  assert.deepEqual(await auth.findChoices({ session_id: sessionId, code: "123456", limit: 2, cursor: "next" }), secondPage);
  await auth.verify({ session_id: sessionId, code: "123456", tenant_id: ids.tenant });

  assert.deepEqual(calls.map(({ method, path, body, headers }) => [method, path, body, headers.get("authorization")]), [
    ["POST", "/v1/auth/code", { session_id: sessionId, email, network_id: ids.network, language: "bs" }, null],
    ["POST", "/v1/auth/choices", { session_id: sessionId, code: "123456", limit: 2 }, null],
    ["POST", "/v1/auth/choices", { session_id: sessionId, code: "123456", limit: 2, cursor: "next" }, null],
    ["POST", `/v1/tenants/${ids.tenant}/auth/verify`, { session_id: sessionId, code: "123456" }, null],
  ]);
});

test("listing the choices keeps the code open and signs nobody in, and leaves the page size to Arky when none is named", async (context) => {
  const calls = recordFetch(context, () => ({ choices: [], cursor: null }));
  const admin = createAdmin({ apiUrl });

  assert.deepEqual(await admin.member.auth.findChoices({ session_id: sessionId, code: "123456" }), { choices: [], cursor: null });
  assert.equal(admin.session, null);
  assert.deepEqual(calls.map(({ body }) => body), [{ session_id: sessionId, code: "123456" }]);
});

test("an Isolated network has no page of choices, and its refusal keeps the Server's code", async (context) => {
  const calls = recordFetch(context, () =>
    errorResponse(400, "GENERAL.BAD_REQUEST", "Only a Connected network's page lists sign-in choices"),
  );

  await assert.rejects(createAdmin({ apiUrl }).member.auth.findChoices({ session_id: sessionId, code: "123456" }), {
    code: "GENERAL.BAD_REQUEST",
    statusCode: 400,
  });
  assert.equal(calls.length, 1);
});

test("a network sign-in names its network in the verify, and an email nobody works with is refused without a session", async (context) => {
  const calls = recordFetch(context, () => errorResponse(403, "MEMBER_SIGN_IN.NO_MEMBER", "No member here holds this email"));
  const admin = createAdmin({ apiUrl });

  await assert.rejects(admin.member.auth.verify({ session_id: sessionId, network_id: ids.network, code: "123456" }), {
    code: "MEMBER_SIGN_IN.NO_MEMBER",
    statusCode: 403,
  });
  assert.equal(admin.session, null);
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", "/v1/auth/verify", { network_id: ids.network, session_id: sessionId, code: "123456" }],
  ]);
});

test("a wrong code keeps the Server's refusal", async (context) => {
  const calls = recordFetch(context, () =>
    errorResponse(409, "MEMBER_SIGN_IN.CODE_INVALID", "The code is wrong or has expired, or no code is waiting"),
  );

  await assert.rejects(createAdmin({ apiUrl }).member.auth.findChoices({ session_id: sessionId, code: "000000" }), {
    code: "MEMBER_SIGN_IN.CODE_INVALID",
    statusCode: 409,
  });
  assert.equal(calls.length, 1);
});

test("a choices request without the app's canonical sign-in session id is refused before any request", async (context) => {
  const calls = recordFetch(context, () => ({ choices: [], cursor: null }));
  const auth = createAdmin({ apiUrl }).member.auth;
  for (const session_id of [undefined, "pending", sessionId.toUpperCase()]) {
    await assert.rejects(async () => auth.findChoices({ session_id, code: "123456" }), { name: "TypeError" });
  }
  assert.equal(calls.length, 0);
});

test("with no clinic to sign in to, the same code opens a clinic in a connected network", async (context) => {
  const calls = recordFetch(context, (call) => ({ id: call.body.id, type: call.body.type }));
  const owner = { type: "code", session_id: sessionId, code: "123456" };
  const tenant = {
    id: ids.tenant,
    name: "New clinic",
    timezone: "Europe/Sarajevo",
    languages: ["bs"],
    market: { key: "ba", currency: "bam", tax_mode: "inclusive" },
    sales_channel: { key: "web" },
    location_address: { country: "BA" },
    type: { type: "live", network_id: ids.network, plan: { type: "free", plan_id: ids.plan }, owner },
  };

  await createAdmin({ apiUrl }).tenant.create(tenant);

  assert.deepEqual(calls.map(({ method, path, body, headers }) => [method, path, body.type.owner, headers.get("authorization")]), [
    ["POST", "/v1/tenants", owner, null],
  ]);
});
