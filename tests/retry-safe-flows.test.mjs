import assert from "node:assert/strict";
import test from "node:test";

import { DurableRequestError as RootDurableRequestError } from "../dist/index.js";
import {
  ArkyError,
  createClient,
  DurableRequestError,
  formValuesFromAnswers,
  initialize,
} from "../dist/client.js";
import { DurableRequestError as UtilsDurableRequestError } from "../dist/utils.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  checkoutRequest,
  errorResponse,
  factoryId,
  ids,
  idFactories,
  idSequence,
  installGlobal,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  recordFetch,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/client/tenants/${storefrontIdentity.tenantId}`;
const answers = [{ type: "text", question_id: ids.line, key: "message", value: "Hello" }];
const formParams = { tenant_id: storefrontIdentity.tenantId, form_id: ids.form, questions_updated_at: 1_700_000_000_000, language: "en", answers };

function browser(context) {
  const storage = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", storage);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  return storage;
}

function clientApi(createId) {
  return createClient({ ...idFactories, createId, apiUrl, sessionStorage: visitorStorage() });
}

function submissionBody(call) {
  return JSON.parse(call.body.get("submission"));
}

function submission(id, overrides = {}) {
  return { id, form_id: ids.form, language: "en", answers, stage_id: ids.otherLine, created_at: 1, updated_at: 1, ...overrides };
}

function pendingKeys(storage) {
  return [...storage.values.keys()].filter((key) => key.startsWith("arky:pending-create:v1:"));
}

test("forms.submit without an id keeps the factory id until a definite answer", async (context) => {
  const storage = browser(context);
  let answer = "lost";
  const calls = recordFetch(context, (call) => {
    if (answer === "lost") throw new TypeError("Lost response");
    if (answer === "refused") return errorResponse(409, "GENERAL.CONFLICT", "Refused");
    return submission(submissionBody(call).id);
  });
  const client = clientApi(idSequence(factoryId(1), factoryId(2), factoryId(3)));

  await assert.rejects(client.forms.submit(formParams), /Lost response/);
  assert.equal(pendingKeys(storage).length, 1);
  answer = "ok";
  assert.equal((await client.forms.submit(formParams)).id, factoryId(1));
  assert.deepEqual(pendingKeys(storage), []);

  answer = "refused";
  await assert.rejects(client.forms.submit(formParams), /Refused/);
  assert.deepEqual(pendingKeys(storage), []);
  answer = "ok";
  await client.forms.submit(formParams);

  assert.deepEqual(calls.map((call) => submissionBody(call).id), [factoryId(1), factoryId(1), factoryId(2), factoryId(3)]);
  assert.ok(calls.every((call) => call.path === `${clientBase}/forms/${ids.form}/submissions`));
  assert.equal(JSON.stringify([...storage.values.values()]).includes("Hello"), false);
});

test("a changed form submission is a new request, and a wrong answer keeps the pending id", async (context) => {
  const storage = browser(context);
  let answerId = null;
  const calls = recordFetch(context, (call) => submission(answerId ?? submissionBody(call).id));
  const client = clientApi(idSequence(factoryId(1), factoryId(2)));
  answerId = ids.submission;
  await assert.rejects(client.forms.submit(formParams), /names another record/);
  assert.equal(pendingKeys(storage).length, 1);
  answerId = null;
  const changed = { ...formParams, answers: [{ ...answers[0], value: "Hello again" }] };
  assert.equal((await client.forms.submit(changed)).id, factoryId(2));
  assert.deepEqual(calls.map((call) => submissionBody(call).id), [factoryId(1), factoryId(2)]);
  assert.deepEqual(pendingKeys(storage), []);
});

test("an explicit form id is sent as is, and a factory id needs browser storage", async (context) => {
  const calls = recordFetch(context, (call) => submission(submissionBody(call).id));
  const client = clientApi(idSequence());
  assert.equal((await client.forms.submit({ ...formParams, id: ids.submission })).id, ids.submission);
  await assert.rejects(client.forms.submit(formParams), /Cannot safely start form submission/);
  await assert.rejects(client.forms.submit({ ...formParams, id: "form-1" }), TypeError);
  assert.equal(calls.length, 1);
});

test("a storage failure is a DurableRequestError with code storage, recognised whichever bundle checks it", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("Nothing may be sent");
  });
  const error = await clientApi(idSequence()).forms.submit(formParams).catch((caught) => caught);
  assert.match(error.message, /Cannot safely start form submission/);
  assert.equal(error.name, "DurableRequestError");
  assert.equal(error.code, "storage");
  assert.ok(error instanceof DurableRequestError);
  assert.ok(error instanceof UtilsDurableRequestError);
  assert.ok(error instanceof RootDurableRequestError);
  assert.ok(error instanceof ArkyError);
  const fromUtils = new UtilsDurableRequestError("storage", "The saved request can't be read");
  assert.ok(fromUtils instanceof DurableRequestError);
  assert.equal(fromUtils.code, "storage");
  const lookalike = Object.assign(new Error("The saved request can't be read"), { name: "DurableRequestError", code: "storage" });
  assert.equal(lookalike instanceof DurableRequestError, false);
  assert.equal(lookalike instanceof ArkyError, false);
  assert.equal(calls.length, 0);
});

test("no_storefront_request_carries_a_bot_check_token", async (context) => {
  browser(context);
  const form = {
    id: ids.form,
    key: "contact",
    questions_updated_at: 1_700_000_000_000,
    questions: [{ id: ids.line, key: "message", required: true, label: { type: "hidden" }, type: "text", min_length: null, max_length: null, pattern: null }],
  };
  const calls = recordFetch(context, (call) => submission(submissionBody(call).id));
  const store = initialize(storefrontIdentity, { ...idFactories, createId: idSequence(factoryId(7)), apiUrl, locale: "en", sessionStorage: visitorStorage() });
  const result = await store.forms.submit({ form, values: { message: "Hello" }, language: "en", bot_check_token: "removed-field" });
  assert.equal(result.id, factoryId(7));
  assert.equal(submissionBody(calls[0]).questions_updated_at, form.questions_updated_at);
  assert.equal("bot_check_token" in submissionBody(calls[0]), false);
});

test("support start and send reuse their factory ids after a lost answer", async (context) => {
  const storage = browser(context);
  let lose = true;
  const conversationId = factoryId(1);
  const messageId = factoryId(2);
  const calls = recordFetch(context, (call) => {
    if (lose) {
      lose = false;
      throw new TypeError("Lost response");
    }
    const conversation = { id: conversationId, inbox_id: factoryId(3), type: { type: "chat", language: "en", subject: "" }, state: "waiting_for_tenant", next_message_sequence: 2, user_read: { type: "unread" }, created_at: 1, updated_at: 1 };
    if (call.path === `${clientBase}/conversations`) return { conversation, messages: [] };
    return {
      conversation,
      messages: [{ id: call.body.id, conversation_id: conversationId, sequence: 1, type: { type: "chat", text: "Hi", identity_id: ids.user, acting: { type: "self_only" }, session_id: "1b7e3c95-4d28-4f60-b9a1-6c0e8f2d5a34" }, created_at: 1, updated_at: 1 }],
    };
  });
  const client = clientApi(idSequence(conversationId, messageId));
  await assert.rejects(client.support.conversation.start({ tenant_id: storefrontIdentity.tenantId, language: "en", inbox_key: "default" }), /Lost response/);
  const started = await client.support.conversation.start({ tenant_id: storefrontIdentity.tenantId, language: "en", inbox_key: "default" });
  assert.equal(started.conversation.id, conversationId);
  lose = true;
  const send = { tenant_id: storefrontIdentity.tenantId, conversation_id: conversationId, input: { type: "text", text: "Hi" } };
  await assert.rejects(client.support.conversation.sendMessage(send), /Lost response/);
  const sent = await client.support.conversation.sendMessage(send);
  assert.equal(sent.messages[0].id, messageId);
  assert.deepEqual(calls.map((call) => [call.path, call.body.id]), [
    [`${clientBase}/conversations`, conversationId],
    [`${clientBase}/conversations`, conversationId],
    [`${clientBase}/conversations/${conversationId}/messages`, messageId],
    [`${clientBase}/conversations/${conversationId}/messages`, messageId],
  ]);
  assert.deepEqual(pendingKeys(storage), []);
});

test("requestCode keeps its sign-in session id for the same channel and takes a new one for another", async (context) => {
  browser(context);
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (lose) {
      lose = false;
      throw new TypeError("Lost response");
    }
    return { session_id: call.body.session_id, code_expires_at: 2 };
  });
  const client = createClient({
    ...idFactories,
    createSessionId: idSequence(factoryId(1), factoryId(2), factoryId(3)),
    apiUrl,
    sessionStorage: visitorStorage(),
  });
  const ana = { type: "email", email: "ana@example.test", language: "en" };
  const ivo = { type: "email", email: "ivo@example.test", language: "en" };
  await assert.rejects(client.identity.requestCode({ tenant_id: ids.tenant, channel: ana }), /Lost response/);
  await client.identity.requestCode({ tenant_id: ids.tenant, channel: ana });
  await client.identity.requestCode({ tenant_id: ids.tenant, channel: ivo });
  await client.identity.requestCode({ tenant_id: ids.tenant, channel: { ...ivo, language: "hr" } });
  await client.identity.requestCode({ tenant_id: ids.tenant, session_id: ids.submission, channel: ivo });
  assert.deepEqual(calls.map((call) => [call.path, call.body.session_id, call.body.channel]), [
    [`/v1/tenants/${ids.tenant}/auth/code`, factoryId(1), ana],
    [`/v1/tenants/${ids.tenant}/auth/code`, factoryId(1), ana],
    [`/v1/tenants/${ids.tenant}/auth/code`, factoryId(2), ivo],
    [`/v1/tenants/${ids.tenant}/auth/code`, factoryId(3), { ...ivo, language: "hr" }],
    [`/v1/tenants/${ids.tenant}/auth/code`, ids.submission, ivo],
  ]);
  assert.deepEqual(Object.keys(calls[1].body).sort(), ["channel", "session_id"]);
});

test("a checkout without ids takes them from the factories, keeps them, and blocks a different checkout", async (context) => {
  browser(context);
  const orderId = ids.order;
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts/accept`) {
      if (lose) {
        lose = false;
        throw new TypeError("Lost response");
      }
      return placedAcceptance();
    }
    if (call.path === `${clientBase}/orders/${orderId}`) return placedOrder();
    throw new Error(`Unexpected request ${call.path}`);
  });
  const client = createClient({
    ...idFactories,
    createId: idSequence(orderId),
    createOrderToken: () => checkoutRequest().order_token,
    apiUrl,
    sessionStorage: visitorStorage(),
  });
  const { order_id: _orderId, order_token: _orderToken, ...draft } = checkoutRequest();
  const scopedDraft = { tenant_id: storefrontIdentity.tenantId, ...draft };
  await assert.rejects(client.commerce.cart.checkout(scopedDraft), /Lost response/);
  assert.equal((await client.commerce.cart.pendingCheckout({ tenant_id: storefrontIdentity.tenantId })).order_id, orderId);
  await assert.rejects(client.commerce.cart.checkout({ ...scopedDraft, contact_email: { email: "other@example.test", language: "en" } }), /Recover the unfinished cart checkout/);
  assert.deepEqual(await client.commerce.cart.checkout(scopedDraft), placedAcceptance());
  assert.equal(await client.commerce.cart.pendingCheckout({ tenant_id: storefrontIdentity.tenantId }), null);
  const accepts = calls.filter((call) => call.path === `${clientBase}/carts/accept`);
  assert.equal(accepts.length, 2);
  assert.deepEqual(accepts[0].body, accepts[1].body);
  assert.equal(accepts[0].body.order_id, orderId);
  await assert.rejects(client.commerce.cart.checkout({ ...scopedDraft, order_id: orderId }), /both its order_id and order_token/);
});

test("a kept form submission keeps its answers for a reload, refuses a different one, and sends the same id again", async (context) => {
  const storage = browser(context);
  let answer = "lost";
  const calls = recordFetch(context, (call) => {
    if (answer === "lost") throw new TypeError("Lost response");
    return submission(submissionBody(call).id);
  });
  const client = clientApi(idSequence(factoryId(1)));
  const kept = await client.forms.retainSubmission(formParams);
  assert.equal(kept.id, factoryId(1));
  await assert.rejects(client.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), /Lost response/);

  const reloaded = clientApi(idSequence());
  const pending = await reloaded.forms.pendingSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form });
  assert.deepEqual(pending, { id: factoryId(1), form_id: ids.form, questions_updated_at: 1_700_000_000_000, language: "en", answers });
  assert.deepEqual(formValuesFromAnswers(pending.answers), { message: "Hello" });
  assert.deepEqual(await reloaded.forms.retainSubmission(formParams), pending);
  await assert.rejects(
    reloaded.forms.retainSubmission({ ...formParams, answers: [{ ...answers[0], value: "Changed" }] }),
    (error) => error instanceof DurableRequestError && error.code === "pending",
  );
  await assert.rejects(reloaded.forms.retainSubmission({ ...formParams, answers: [{ type: "file", question_id: ids.line, key: "file", files: [] }] }), TypeError);

  answer = "ok";
  assert.equal((await reloaded.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form })).id, factoryId(1));
  assert.equal(await reloaded.forms.pendingSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), null);
  assert.equal(await reloaded.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), null);
  assert.deepEqual(calls.map((call) => [submissionBody(call).id, submissionBody(call).challenge_token]), [
    [factoryId(1), undefined],
    [factoryId(1), undefined],
  ]);
  assert.deepEqual(pendingKeys(storage), []);
});

test("a kept form submission refused by the Server is dropped, so the form can be sent again", async (context) => {
  browser(context);
  recordFetch(context, () => errorResponse(409, "FORM_SUBMISSION.FORM_CHANGED", "The form changed; reload it"));
  const client = clientApi(idSequence(factoryId(1)));
  await client.forms.retainSubmission(formParams);
  await assert.rejects(client.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), (error) => error.code === "FORM_SUBMISSION.FORM_CHANGED");
  assert.equal(await client.forms.pendingSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), null);
});

test("a kept form submission refused for its challenge stays kept, and goes again under its id with the next challenge token", async (context) => {
  const storage = browser(context);
  const refusals = [
    errorResponse(400, "FORM_SUBMISSION.CHALLENGE_REQUIRED", "This form asks for a passed challenge"),
    errorResponse(403, "FORM_SUBMISSION.CHALLENGE_REFUSED", "The challenge was not passed"),
  ];
  const calls = recordFetch(context, (call) => refusals.shift() ?? submission(submissionBody(call).id));
  const client = clientApi(idSequence(factoryId(1)));
  const kept = await client.forms.retainSubmission(formParams);
  await assert.rejects(client.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), (error) => error.statusCode === 400 && error.code === "FORM_SUBMISSION.CHALLENGE_REQUIRED");
  assert.deepEqual(await client.forms.pendingSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), kept);
  await assert.rejects(client.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form, challenge_token: "spent-token" }), (error) => error.statusCode === 403 && error.code === "FORM_SUBMISSION.CHALLENGE_REFUSED");
  assert.deepEqual(await client.forms.pendingSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), kept);
  assert.equal(JSON.stringify([...storage.values.values()]).includes("spent-token"), false);
  assert.equal((await client.forms.recoverSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form, challenge_token: "fresh-token" })).id, factoryId(1));
  assert.equal(await client.forms.pendingSubmission({ tenant_id: storefrontIdentity.tenantId, form_id: ids.form }), null);
  assert.deepEqual(calls.map((call) => [submissionBody(call).id, submissionBody(call).challenge_token]), [
    [factoryId(1), undefined],
    [factoryId(1), "spent-token"],
    [factoryId(1), "fresh-token"],
  ]);
  assert.deepEqual(pendingKeys(storage), []);
});

test("a challenge token goes with the submission but is no part of the pending request, so a fresh token resends the same id", async (context) => {
  const storage = browser(context);
  let answer = "lost";
  const calls = recordFetch(context, (call) => {
    if (answer === "lost") throw new TypeError("Lost response");
    return submission(submissionBody(call).id);
  });
  const client = clientApi(idSequence(factoryId(1), factoryId(2)));
  await assert.rejects(client.forms.submit({ ...formParams, challenge_token: "token-1" }), /Lost response/);
  assert.equal(pendingKeys(storage).length, 1);
  assert.equal(JSON.stringify([...storage.values.values()]).includes("token-1"), false);
  answer = "ok";
  assert.equal((await client.forms.submit({ ...formParams, challenge_token: "token-2" })).id, factoryId(1));
  assert.deepEqual(calls.map((call) => [submissionBody(call).id, submissionBody(call).challenge_token]), [
    [factoryId(1), "token-1"],
    [factoryId(1), "token-2"],
  ]);
  assert.deepEqual(pendingKeys(storage), []);
});
