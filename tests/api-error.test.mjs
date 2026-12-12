import assert from "node:assert/strict";
import test from "node:test";

import { ArkyApiError as RootApiError, createAdmin } from "../dist/index.js";
import { ArkyApiError as AdminApiError } from "../dist/admin.js";
import {
  ArkyApiError,
  ArkyError,
  ArkyNetworkError,
  CartPresentationChangedError,
  createClient,
  isArkyApiError,
  isDefiniteRefusal,
  refusalClearsKeptRequest,
} from "../dist/client.js";
import { refusalClearsKeptRequest as rootRefusalClearsKeptRequest } from "../dist/index.js";
import { refusalClearsKeptRequest as utilsRefusalClearsKeptRequest } from "../dist/utils.js";
import {
  apiUrl,
  checkoutRequest,
  errorResponse,
  idFactories,
  ids,
  jsonResponse,
  quoteRecord,
  recordFetch,
  signedInStorage,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

function client() {
  return createClient({ ...idFactories, apiUrl, sessionStorage: visitorStorage() });
}

function signedInClient() {
  return createClient({ ...idFactories, apiUrl, sessionStorage: signedInStorage() });
}

test("a refused request throws an ArkyApiError with the Server's code, status and message, and carries no request id", async (context) => {
  recordFetch(context, () => {
    const response = errorResponse(422, "GENERAL.VALIDATION_FAILED", "The email is invalid", {
      validation_errors: [{ field: "email", error: "GENERAL.INVALID_EMAIL" }],
    });
    response.headers.set("x-request-id", "request-7");
    return response;
  });
  const error = await signedInClient().identity.getMe().catch((caught) => caught);
  assert.ok(error instanceof ArkyApiError);
  assert.ok(error instanceof RootApiError);
  assert.ok(error instanceof AdminApiError);
  assert.ok(error instanceof Error);
  assert.ok(error instanceof ArkyError);
  assert.equal(isArkyApiError(error), true);
  assert.equal(error.name, "ApiError");
  assert.equal(error.code, "GENERAL.VALIDATION_FAILED");
  assert.equal(error.statusCode, 422);
  assert.equal(error.message, "The email is invalid");
  assert.deepEqual(error.validationErrors, [{ field: "email", error: "GENERAL.INVALID_EMAIL" }]);
  assert.equal("requestId" in error, false);
  assert.equal(error.method, "GET");
  assert.equal(error.url, `${apiUrl}/v1/identities/me`);
  assert.equal(error.response.error, "GENERAL.VALIDATION_FAILED");
  assert.equal(isDefiniteRefusal(error), true);
});

test("network failures are ArkyNetworkErrors with a code, not ArkyApiErrors, and not definite refusals", async (context) => {
  recordFetch(context, () => {
    throw new TypeError("socket closed");
  });
  const error = await signedInClient().identity.getMe().catch((caught) => caught);
  assert.equal(error.name, "NetworkError");
  assert.ok(error instanceof ArkyNetworkError);
  assert.ok(error instanceof ArkyError);
  assert.equal(error.code, "network");
  assert.equal(error.aborted, false);
  assert.equal(error instanceof ArkyApiError, false);
  assert.equal(isArkyApiError(error), false);
  assert.equal(isDefiniteRefusal(error), false);
});

test("a 200 that isn't JSON fails as unreadable_answer", async (context) => {
  recordFetch(context, () => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }));
  const admin = createAdmin({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const read = await admin.me.getMe().catch((caught) => caught);
  assert.ok(read instanceof ArkyNetworkError);
  assert.equal(read.code, "unreadable_answer");
  const reported = [];
  const input = { tenant_id: "ab73eb42-89fd-4cbf-a1fd-fb84e6d78590", id: "912d27b1-2ed8-4a82-a2f1-318a45e31694", key: "web", market_ids: [], status: "active" };
  const write = await admin.tenant.salesChannel.create(input, { onError: (failure) => { reported.push(failure); } }).catch((caught) => caught);
  assert.ok(write instanceof ArkyNetworkError);
  assert.equal(write.code, "unreadable_answer");
  assert.equal(reported.length, 1);
  assert.equal(reported[0].error, write);
  assert.equal(reported[0].method, "POST");
});

test("Admin refusals are the same ArkyApiError class", async (context) => {
  recordFetch(context, () => errorResponse(401, "GENERAL.UNAUTHENTICATED", "Expired"));
  const admin = createAdmin({ apiUrl: apiUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const error = await admin.me.getMe().catch((caught) => caught);
  assert.ok(error instanceof ArkyApiError);
  assert.ok(error instanceof AdminApiError);
  assert.equal(error.statusCode, 401);
  assert.equal(error.code, "GENERAL.UNAUTHENTICATED");
  assert.equal(error.message, "Expired");
});

test("a changed checkout presentation is an ArkyApiError that carries the new quote", async (context) => {
  const quote = quoteRecord({ presentation_digest: "c".repeat(64) });
  recordFetch(context, () =>
    jsonResponse({ message: "Review", error: "COMMERCE.PRESENTATION_CHANGED", status_code: 409, validation_errors: [], quote }, 409),
  );
  const error = await client().commerce.cart.checkout({ tenant_id: ids.tenant, language: "en", ...checkoutRequest() }).catch((caught) => caught);
  assert.ok(error instanceof CartPresentationChangedError);
  assert.ok(error instanceof ArkyApiError);
  assert.equal(error.name, "CartPresentationChangedError");
  assert.equal(error.code, "COMMERCE.PRESENTATION_CHANGED");
  assert.equal(error.statusCode, 409);
  assert.deepEqual(error.quote, quote);
  assert.equal(error.url, `${apiUrl}/v1/client/tenants/${ids.tenant}/carts/accept?language=en`);
  assert.equal(isDefiniteRefusal(error), true);
  assert.equal(new ArkyApiError({ message: "x", code: "GENERAL.CONFLICT", statusCode: 409 }) instanceof CartPresentationChangedError, false);
});

test("a kept request ends on a definite refusal, but a 401 or 403 keeps it for a fresh sign-in", () => {
  const refusal = (statusCode) => new ArkyApiError({ message: "refused", code: "GENERAL.REFUSED", statusCode });
  for (const [entry, clears] of [["storefront", refusalClearsKeptRequest], ["root", rootRefusalClearsKeptRequest], ["utils", utilsRefusalClearsKeptRequest]]) {
    assert.equal(typeof clears, "function", entry);
    for (const status of [400, 404, 409, 413, 422]) assert.equal(clears(refusal(status)), true, `${entry} ${status}`);
    for (const status of [401, 403, 408, 429, 500, 503]) assert.equal(clears(refusal(status)), false, `${entry} ${status}`);
    assert.equal(clears(new ArkyNetworkError("network", "lost")), false, entry);
    assert.equal(clears(new TypeError("lost")), false, entry);
  }
});
