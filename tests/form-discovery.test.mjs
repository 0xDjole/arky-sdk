import assert from "node:assert/strict";
import { File } from "node:buffer";
import test from "node:test";
import { createAdmin } from "../dist/admin.js";
import { buildFormAnswers, FormAnswerError, initialize } from "../dist/client.js";
import { apiUrl, errorResponse, fixedIdFactories, ids, storefrontIdentity, recordFetch, visitorStorage } from "./helpers/arky-fixtures.mjs";

const TENANT_ID = "a8c41e2f-6d95-4b07-83f1-0e5d7a9c2b36";
const FORM_ID = ids.form;
const SUBMISSION_ID = ids.submission;

function admin() {
  return createAdmin({ apiUrl: "https://forms.test", apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
}

function submissionOf(call) {
  assert.ok(call.body instanceof FormData, "form submissions are multipart");
  return JSON.parse(call.body.get("submission"));
}

const intake = {
  id: FORM_ID,
  tenant_id: TENANT_ID,
  key: "intake",
  questions: [
    { id: "q-answer", key: "answer", type: "text", required: true, label: { type: "shown", text: { en: "Answer" } }, min_length: null, max_length: null, pattern: null },
    { id: "q-topic", key: "topic", type: "select_one", required: false, label: { type: "hidden" }, options: [{ key: "sales", label: { en: "Sales" } }] },
  ],
  stages: [{ id: "new", key: "new" }],
  status: { type: "active" },
  audit: { type: "none" },
  created_at: 1,
  updated_at: 1,
  questions_updated_at: 1,
  access: "write",
};

test("Form discovery keeps native filters, nullable continuations and exact id batches", async (context) => {
  const calls = recordFetch(context, (_call, count) => ({ items: [], cursor: count === 1 ? "form:+/=" : null }));
  const api = admin().forms;
  const filters = { key: "intake", query: "intake", status: "closed", limit: 0, sort_field: "key", sort_direction: "asc", created_at_from: 0, created_at_to: 3 };
  const page = await api.find({ tenant_id: TENANT_ID, ...filters });
  assert.equal(page.cursor, "form:+/=");
  await api.find({ tenant_id: TENANT_ID, ...filters, cursor: page.cursor });
  await api.find({ tenant_id: TENANT_ID, ids: [FORM_ID] });
  for (const call of calls.slice(0, 2)) {
    assert.equal(call.path, `/v1/tenants/${TENANT_ID}/forms`);
    assert.equal(call.method, "GET");
    assert.equal("tenant_id" in call.query, false);
    assert.equal(call.body, null);
    for (const [key, value] of Object.entries(filters)) assert.equal(call.query[key], String(value));
  }
  assert.equal(calls[1].query.cursor, page.cursor);
  assert.equal(calls[2].path, `/v1/tenants/${TENANT_ID}/forms`);
  assert.deepEqual(Object.keys(calls[2].query), ["ids"]);
  assert.deepEqual(JSON.parse(calls[2].query.ids), [FORM_ID]);
  for (const removed of ["findByIds", "getPresentation", "getSubmissions", "permanentlyDelete"]) assert.equal(removed in api, false, removed);
});

test("Form writes carry the app-picked id, typed questions and stages, and the version", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "DELETE" ? { deleted: true } : intake);
  const api = admin().forms;
  const create = { id: FORM_ID, key: "intake", questions: intake.questions, stages: intake.stages };
  assert.deepEqual(await api.create({ tenant_id: TENANT_ID, ...create }), intake);
  await api.update({ tenant_id: TENANT_ID, id: FORM_ID, expected_updated_at: 1, status: { type: "closed" } });
  await api.get({ tenant_id: TENANT_ID, id: FORM_ID });
  await api.getByKey({ tenant_id: TENANT_ID, key: "intake/form" });
  assert.deepEqual(await api.delete({ tenant_id: TENANT_ID, id: FORM_ID, expected_updated_at: 2 }), { deleted: true });
  assert.deepEqual(calls.map(({ method, path, url, body }) => [method, path, url.search, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/forms`, "", create],
    ["PUT", `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}`, "", { expected_updated_at: 1, status: { type: "closed" } }],
    ["GET", `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}`, "", null],
    ["GET", `/v1/tenants/${TENANT_ID}/forms/by-key/intake%2Fform`, "", null],
    ["DELETE", `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}`, "?expected_updated_at=2", null],
  ]);
  await assert.rejects(async () => api.create({ tenant_id: TENANT_ID, ...create, id: "intake" }), TypeError);
  assert.equal(calls.length, 5);
});

test("submission discovery reads every form or one form and sends the select filter as select, JSON-encoded", async (context) => {
  const calls = recordFetch(context, () => ({ items: [], cursor: null }));
  const api = admin().forms;
  const select = [{ question_id: "q-topic", option_keys: ["sales"] }];
  const filters = { form_ids: [FORM_ID], identity_id: ids.user, stage: "new", select, query: "answer", sort_field: "created_at", sort_direction: "asc", limit: 1, created_at_from: 0, cursor: "sub:+/=" };
  await api.findSubmissions({ tenant_id: TENANT_ID, ...filters });
  await api.findSubmissions({ tenant_id: TENANT_ID, form_id: FORM_ID, select });
  await api.findSubmissions({ tenant_id: TENANT_ID, form_id: FORM_ID, stage: "none" });
  assert.equal(calls[0].path, `/v1/tenants/${TENANT_ID}/forms/submissions`);
  assert.deepEqual(JSON.parse(calls[0].query.form_ids), [FORM_ID]);
  assert.deepEqual(JSON.parse(calls[0].query.select), select);
  assert.equal(calls[0].query.identity_id, ids.user);
  assert.equal(calls[0].query.cursor, "sub:+/=");
  assert.equal(calls[0].query.created_at_from, "0");
  assert.equal(calls[0].query.stage, "new");
  assert.equal("stage_id" in calls[0].query, false);
  assert.deepEqual(calls[2].query, { form_id: FORM_ID, stage: "none" });
  for (const removed of ["company_id", "assignee_identity_id"]) assert.equal(removed in calls[0].query, false, removed);
  assert.ok(calls.every((call) => call.path === `/v1/tenants/${TENANT_ID}/forms/submissions`), "every submission list reads the one tenant route");
  assert.deepEqual(Object.keys(calls[1].query).sort(), ["form_id", "select"]);
  assert.equal(calls[1].query.form_id, FORM_ID);
});

test("storefront submit with the loaded form keeps the caller's id and answers across response loss", async (context) => {
  let submissions = 0;
  const calls = recordFetch(context, () => {
    if (++submissions === 1) throw new TypeError("response lost");
    return { id: SUBMISSION_ID, form_id: FORM_ID, language: "en", answers: [], stage_id: "new", created_at: 2, updated_at: 2 };
  });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  const request = { id: SUBMISSION_ID, form: intake, language: "en", values: { answer: "kept" } };
  await assert.rejects(store.forms.submit(request), /response lost/);
  const answer = await store.forms.submit(request);
  assert.equal(answer.stage_id, "new");
  assert.equal(calls.length, 2);
  assert.deepEqual(submissionOf(calls[0]), submissionOf(calls[1]));
  assert.deepEqual(submissionOf(calls[1]), {
    id: SUBMISSION_ID,
    questions_updated_at: intake.questions_updated_at,
    language: "en",
    answers: [{ question_id: "q-answer", key: "answer", type: "text", value: "kept" }],
  });
  assert.equal(calls[1].path, `/v1/client/tenants/${storefrontIdentity.tenantId}/forms/${FORM_ID}/submissions`);
  assert.equal(calls[1].headers.has("x-arky-locale"), false);
  assert.equal(calls[1].headers.get("content-type"), null);
});

test("a submission against a form that changed since it loaded is refused as FORM_CHANGED without a hidden reload or resubmission", async (context) => {
  const calls = recordFetch(context, () => Response.json({ message: "The form changed; reload it", error: "FORM_SUBMISSION.FORM_CHANGED", status_code: 409, validation_errors: [] }, { status: 409 }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  const loaded = { ...intake, questions_updated_at: 7, updated_at: 8 };
  await assert.rejects(store.forms.submit({ id: SUBMISSION_ID, form: loaded, language: "en", values: { answer: "Kept" } }), (error) => {
    assert.equal(error.code, "FORM_SUBMISSION.FORM_CHANGED");
    assert.equal(error.statusCode, 409);
    return true;
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].path, `/v1/client/tenants/${storefrontIdentity.tenantId}/forms/${FORM_ID}/submissions`);
  assert.equal(submissionOf(calls[0]).questions_updated_at, 7);
});

test("a refused submission whose answers don't fit the form propagates its field errors without a resubmission", async (context) => {
  const calls = recordFetch(context, () => Response.json({ message: "The answers don't fit the form", error: "FORM_SUBMISSION.INVALID_INPUT", status_code: 400, validation_errors: [{ field: "answers[0].question_id", error: "FORM_SUBMISSION.UNKNOWN_QUESTION" }] }, { status: 400 }));
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  await assert.rejects(store.forms.submit({ id: SUBMISSION_ID, form: intake, language: "en", values: { answer: "Kept" } }), (error) => {
    assert.equal(error.code, "FORM_SUBMISSION.INVALID_INPUT");
    assert.equal(error.statusCode, 400);
    assert.deepEqual(error.validationErrors, [{ field: "answers[0].question_id", error: "FORM_SUBMISSION.UNKNOWN_QUESTION" }]);
    return true;
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "POST");
});

test("a storefront form names the challenge its visitor must pass, and the challenge token travels inside the multipart submission part", async (context) => {
  const shown = { id: FORM_ID, key: "intake", questions: intake.questions, questions_updated_at: 1, status: { type: "active" }, challenge: { type: "turnstile", site_key: "0x4AAAAAAAsite" } };
  const calls = recordFetch(context, (call) => call.method === "GET"
    ? shown
    : { id: SUBMISSION_ID, form_id: FORM_ID, language: "en", answers: [], stage_id: "new", created_at: 2, updated_at: 2 });
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  const loaded = await store.forms.getByKey({ key: "intake" });
  assert.deepEqual(loaded.challenge, { type: "turnstile", site_key: "0x4AAAAAAAsite" });
  await store.forms.submit({ id: SUBMISSION_ID, form: loaded, language: "en", values: { answer: "kept" }, challenge_token: "turnstile-token" });
  await store.forms.submit({ id: SUBMISSION_ID, form: loaded, language: "en", values: { answer: "kept" } });
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["GET", `/v1/client/tenants/${storefrontIdentity.tenantId}/forms/by-key/intake`],
    ["POST", `/v1/client/tenants/${storefrontIdentity.tenantId}/forms/${FORM_ID}/submissions`],
    ["POST", `/v1/client/tenants/${storefrontIdentity.tenantId}/forms/${FORM_ID}/submissions`],
  ]);
  assert.deepEqual(submissionOf(calls[1]), {
    id: SUBMISSION_ID,
    questions_updated_at: 1,
    language: "en",
    challenge_token: "turnstile-token",
    answers: [{ question_id: "q-answer", key: "answer", type: "text", value: "kept" }],
  });
  assert.equal("challenge_token" in submissionOf(calls[2]), false);
  assert.deepEqual([...calls[1].body.keys()], ["submission"]);
});

test("a submission without the challenge token, or with one the challenge refused, comes back with the Server's code and status", async (context) => {
  const refusals = [
    errorResponse(400, "FORM_SUBMISSION.CHALLENGE_REQUIRED", "This form asks for a passed challenge"),
    errorResponse(403, "FORM_SUBMISSION.CHALLENGE_REFUSED", "The challenge was not passed"),
    errorResponse(503, "GENERAL.SERVICE_UNAVAILABLE", "The challenge check could not run"),
  ];
  const calls = recordFetch(context, () => refusals.shift());
  const store = initialize(storefrontIdentity, { ...fixedIdFactories, apiUrl, locale: "en", sessionStorage: visitorStorage() });
  const request = { id: SUBMISSION_ID, form: intake, language: "en", values: { answer: "kept" } };
  await assert.rejects(store.forms.submit(request), (error) => error.statusCode === 400 && error.code === "FORM_SUBMISSION.CHALLENGE_REQUIRED");
  await assert.rejects(store.forms.submit({ ...request, challenge_token: "spent-token" }), (error) => error.statusCode === 403 && error.code === "FORM_SUBMISSION.CHALLENGE_REFUSED");
  await assert.rejects(store.forms.submit({ ...request, challenge_token: "fresh-token" }), (error) => error.statusCode === 503 && error.code === "GENERAL.SERVICE_UNAVAILABLE");
  assert.deepEqual(calls.map((call) => submissionOf(call).challenge_token), [undefined, "spent-token", "fresh-token"]);
});

test("a tenant connects its own Turnstile keys or a test tenant the Turnstile twin, and replaces the secret key with its version", async (context) => {
  const providerId = ids.picked;
  const own = { id: providerId, tenant_id: TENANT_ID, type: { type: "turnstile", site_key: "0x4AAAAAAAsite" }, status: "active", created_at: 1, updated_at: 2 };
  const twin = { ...own, type: { type: "arky_turnstile", site_key: "1x00000000000000000000AA" } };
  const calls = recordFetch(context, (call) => call.path.endsWith("/arky-turnstile") ? twin : own);
  const api = admin().tenant.provider;
  assert.deepEqual(await api.connectTurnstile({ tenant_id: TENANT_ID, id: providerId, site_key: "0x4AAAAAAAsite", secret_key: "0x4AAAAAAAsecret" }), own);
  assert.deepEqual(await api.connectArkyTurnstile({ tenant_id: TENANT_ID, id: providerId }), twin);
  assert.deepEqual(await api.replaceTurnstileKey({ tenant_id: TENANT_ID, id: providerId, expected_updated_at: 2, secret_key: "0x4AAAAAAAnext" }), own);
  const base = `/v1/tenants/${TENANT_ID}/tenant-providers`;
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `${base}/turnstile`, { id: providerId, site_key: "0x4AAAAAAAsite", secret_key: "0x4AAAAAAAsecret" }],
    ["POST", `${base}/arky-turnstile`, { id: providerId }],
    ["PUT", `${base}/${providerId}/turnstile-key`, { expected_updated_at: 2, secret_key: "0x4AAAAAAAnext" }],
  ]);
  await assert.rejects(async () => api.connectTurnstile({ tenant_id: TENANT_ID, id: "turnstile", site_key: "s", secret_key: "k" }), TypeError);
  await assert.rejects(async () => api.connectArkyTurnstile({ tenant_id: TENANT_ID, id: "twin" }), TypeError);
  await assert.rejects(async () => api.replaceTurnstileKey({ tenant_id: TENANT_ID, id: "turnstile", expected_updated_at: 2, secret_key: "k" }), TypeError);
  assert.equal(calls.length, 3);
});

test("a Turnstile login a role still asks for is refused as PROVIDER.IN_USE, and only a test tenant connects the twin", async (context) => {
  const providerId = ids.picked;
  const refusals = [
    errorResponse(409, "PROVIDER.IN_USE", "A role asks for this provider's challenge; give those roles another challenge provider or Instant first"),
    errorResponse(409, "PROVIDER.IN_USE", "A role asks for this provider's challenge; give those roles another challenge provider or Instant first"),
    errorResponse(409, "TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT", "Only a test tenant connects ArkyTurnstile"),
  ];
  const calls = recordFetch(context, () => refusals.shift());
  const api = admin().tenant.provider;
  await assert.rejects(api.setStatus({ tenant_id: TENANT_ID, id: providerId, expected_updated_at: 2, status: "disabled" }), (error) => error.statusCode === 409 && error.code === "PROVIDER.IN_USE");
  await assert.rejects(api.delete({ tenant_id: TENANT_ID, id: providerId, expected_updated_at: 2 }), (error) => error.statusCode === 409 && error.code === "PROVIDER.IN_USE");
  await assert.rejects(api.connectArkyTurnstile({ tenant_id: TENANT_ID, id: providerId }), (error) => error.statusCode === 409 && error.code === "TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT");
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [
    ["PUT", `/v1/tenants/${TENANT_ID}/tenant-providers/${providerId}/status`],
    ["DELETE", `/v1/tenants/${TENANT_ID}/tenant-providers/${providerId}`],
    ["POST", `/v1/tenants/${TENANT_ID}/tenant-providers/arky-turnstile`],
  ]);
});

test("staff submission work uses exact stage, file, note and deletion routes and has no assignee or company link", async (context) => {
  const calls = recordFetch(context, (call) => call.method === "GET" && call.path.endsWith("/notes")
    ? { items: [], cursor: null }
    : call.method === "DELETE" && call.path.endsWith(SUBMISSION_ID) ? { deleted: true } : { id: SUBMISSION_ID });
  const api = admin().forms;
  for (const removed of ["processSubmission", "assignSubmission", "setSubmissionCompany"]) assert.equal(removed in api, false, removed);
  const file = new File(["%PDF"], "brief.pdf", { type: "application/pdf" });
  await api.createSubmission({
    tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, identity_id: ids.user, language: "en",
    answers: [
      { type: "text", question_id: "q-answer", key: "answer", value: "Called" },
      { type: "file", question_id: "q-files", key: "files", files: [file] },
    ],
  });
  const noteId = "9d1f3b5c-7e8a-4c2e-b4d6-8f0a2c4e6b7d";
  await api.changeSubmissionStage({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, expected_stage: { type: "at", stage_id: "new", changed_at: 5 }, to_stage_id: "won", note: { id: noteId, body: "Signed" } });
  await api.getSubmissionFile({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, sha256: "c".repeat(64) });
  await api.notes.create({ tenant_id: TENANT_ID, form_id: FORM_ID, form_submission_id: SUBMISSION_ID, id: noteId, body: "Called back" });
  await api.notes.find({ tenant_id: TENANT_ID, form_id: FORM_ID, form_submission_id: SUBMISSION_ID, limit: 20 });
  assert.deepEqual(await api.deleteSubmission({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, expected_updated_at: 7 }), { deleted: true });
  const base = `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}/submissions`;
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["POST", base, {}],
    ["POST", `${base}/${SUBMISSION_ID}/stage`, {}],
    ["GET", `${base}/${SUBMISSION_ID}/files/${"c".repeat(64)}`, {}],
    ["POST", `${base}/${SUBMISSION_ID}/notes`, {}],
    ["GET", `${base}/${SUBMISSION_ID}/notes`, { limit: "20" }],
    ["DELETE", `${base}/${SUBMISSION_ID}`, { expected_updated_at: "7" }],
  ]);
  assert.deepEqual(submissionOf(calls[0]), {
    id: SUBMISSION_ID,
    identity_id: ids.user,
    language: "en",
    answers: [
      { type: "text", question_id: "q-answer", key: "answer", value: "Called" },
      { type: "file", question_id: "q-files", key: "files", parts: ["file-0"] },
    ],
  });
  const part = calls[0].body.get("file-0");
  assert.equal(part.name, "brief.pdf");
  assert.equal(await part.text(), "%PDF");
  assert.deepEqual(calls[1].body, { expected_stage: { type: "at", stage_id: "new", changed_at: 5 }, to_stage_id: "won", note: { id: noteId, body: "Signed" } });
  assert.deepEqual(calls[3].body, { id: noteId, body: "Called back" });
  await assert.rejects(async () => api.changeSubmissionStage({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, expected_stage: { type: "none" }, to_stage_id: "won", note: { id: "note-1", body: "x" } }), TypeError);
  await assert.rejects(async () => api.createSubmission({ tenant_id: TENANT_ID, form_id: FORM_ID, id: "submission-1", identity_id: ids.user, language: "en", answers: [] }), TypeError);
  await assert.rejects(async () => api.notes.create({ tenant_id: TENANT_ID, form_id: FORM_ID, form_submission_id: SUBMISSION_ID, id: "note-1", body: "x" }), TypeError);
  assert.equal(calls.length, 6);
});

test("a form names its stages and audit mode, and its emails are message rules that name the form", async (context) => {
  const roleId = "5b7e2c94-1d38-4f60-a9e5-3c8d0f2b6a17";
  const email = {
    email_address_id: "4b6d8f0a-2e3a-4b7d-9f1c-3e5a7b9d1f2a",
    from_name: "Shop",
    reply_to_address_id: "8e0a2c4e-6b7d-4f9a-b1c3-5d7f9b1d3f5a",
    email_layout_id: "3a5c7e9b-1d2f-4a6c-8e0b-2d4f6a8c0e1f",
    default_language: "en",
    content: { en: { subject: "Thanks", preheader: null, html: "<p>Thanks</p>", text: "Thanks" } },
  };
  const stages = [{ id: "new", key: "new" }, { id: "won", key: "won" }];
  const audit = { type: "reads_and_writes" };
  const calls = recordFetch(context, (call) => call.path.endsWith("/forms") || call.path.includes("/forms/") ? { ...intake, stages, audit } : { id: "rule" });
  const client = admin();
  const create = { id: FORM_ID, key: "intake", questions: intake.questions, stages, audit };
  const created = await client.forms.create({ tenant_id: TENANT_ID, ...create });
  assert.deepEqual(created.stages, stages);
  assert.deepEqual(created.audit, audit);
  await client.forms.update({ tenant_id: TENANT_ID, id: FORM_ID, expected_updated_at: 1, audit: { type: "none" } });
  const rules = [
    { type: "form_submission_created_email", tenant_id: TENANT_ID, form_id: FORM_ID, email },
    { type: "form_submission_created_alert_email", tenant_id: TENANT_ID, form_id: FORM_ID, recipients: [{ type: "role", role_id: roleId, language: "en" }, { type: "email", email: "sales@example.test", language: "bs" }], email },
    { type: "form_submission_stage_changed_email", tenant_id: TENANT_ID, form_id: FORM_ID, email },
  ];
  const ruleIds = ["1b3d5f7a-9c2e-4a6b-8d0f-2b4d6f8a0c1e", "9c1e3a5b-7d2f-4b6a-8c0e-2a4c6e8a0b1d", "2c4e6a8c-0e1f-4b3d-9f5a-7c9e1b3d5f7a"];
  for (const [index, type] of rules.entries()) {
    await client.notification.messageRule.create({ tenant_id: TENANT_ID, id: ruleIds[index], name: type.type, type, status: "active" });
  }
  assert.deepEqual(calls.map(({ method, path, body }) => [method, path, body]), [
    ["POST", `/v1/tenants/${TENANT_ID}/forms`, create],
    ["PUT", `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}`, { expected_updated_at: 1, audit: { type: "none" } }],
    ...rules.map((type, index) => ["POST", `/v1/tenants/${TENANT_ID}/message-rules`, { id: ruleIds[index], name: type.type, type, status: "active" }]),
  ]);
  assert.equal("emails" in calls[0].body, false);
  for (const stage of calls[0].body.stages) assert.equal("changed_email" in stage, false);
});

test("a staff submission read carries the email contact the Server derived from its email answer", async (context) => {
  const submission = {
    id: SUBMISSION_ID,
    form_id: FORM_ID,
    tenant_id: TENANT_ID,
    identity_id: ids.user,
    source: { type: "manual", actor: { type: "session", identity_id: ids.member, session_id: ids.session } },
    language: "bs",
    email_contact: { email: "buyer@example.test", language: "bs" },
    snapshot: { form_key: "intake", questions: [], options: [] },
    answers: [{ type: "email", question_id: "q-email", key: "email", value: "buyer@example.test" }],
    stage: { stage_id: "new", changed_at: 1 },
    stage_history: [],
    created_at: 1,
    updated_at: 1,
    access: "read",
  };
  const calls = recordFetch(context, () => submission);
  const read = await admin().forms.getSubmission({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID });
  assert.deepEqual(read.email_contact, { email: "buyer@example.test", language: "bs" });
  for (const removed of ["company_id", "assignee_identity_id"]) assert.equal(removed in read, false, removed);
  assert.deepEqual(calls.map(({ method, path }) => [method, path]), [["GET", `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}/submissions/${SUBMISSION_ID}`]]);
});

test("an empty file answer is refused before any upload, and the Server's configured limits decide every larger or longer file list", async (context) => {
  const calls = recordFetch(context, () => ({ id: SUBMISSION_ID }));
  const api = admin().forms;
  const answer = (files) => ({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, identity_id: ids.user, language: "en", answers: [{ type: "file", question_id: "q", key: "files", files }] });
  await assert.rejects(async () => api.createSubmission(answer([new File([], "empty.pdf")])), (error) => error.code === "file_size" && /is empty/.test(error.message));
  await assert.rejects(async () => api.createSubmission(answer([new File(["x"], "kept.pdf"), new File([], "empty.pdf")])), /The file 'empty.pdf' is empty/);
  assert.equal(calls.length, 0);
  const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf");
  const many = Array.from({ length: 21 }, (_, index) => new File(["x"], `f${index}.pdf`));
  const nine = new Uint8Array(9 * 1024 * 1024);
  const heavy = Array.from({ length: 6 }, (_, index) => new File([nine], `h${index}.pdf`));
  for (const files of [[big], many, heavy]) await api.createSubmission(answer(files));
  assert.equal(calls.length, 3);
  const parts = (call) => [...call.body.keys()].filter((key) => key.startsWith("file-"));
  assert.deepEqual(parts(calls[0]), ["file-0"]);
  assert.equal(calls[0].body.get("file-0").size, 10 * 1024 * 1024 + 1);
  assert.equal(parts(calls[1]).length, 21);
  assert.equal(parts(calls[2]).length, 6);
  assert.equal(parts(calls[2]).reduce((total, key) => total + calls[2].body.get(key).size, 0), 6 * 9 * 1024 * 1024);
  for (const call of calls) {
    assert.equal(call.method, "POST");
    assert.equal(call.path, `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}/submissions`);
    assert.deepEqual(submissionOf(call).answers[0].parts, parts(call));
  }
});

test("a file list over the Server's configured limits comes back as the Server's own refusal", async (context) => {
  const refusals = [
    errorResponse(413, "FORM_SUBMISSION.FILE_TOO_LARGE", "The file is over the form file limit"),
    errorResponse(409, "FORM_SUBMISSION.TOO_MANY_FILES", "The submission carries more files than the limit"),
    errorResponse(413, "GENERAL.PAYLOAD_TOO_LARGE", "The request is over the body limit"),
  ];
  const calls = recordFetch(context, () => refusals.shift());
  const api = admin().forms;
  const answer = (files) => ({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, identity_id: ids.user, language: "en", answers: [{ type: "file", question_id: "q", key: "files", files }] });
  const expected = [[413, "FORM_SUBMISSION.FILE_TOO_LARGE"], [409, "FORM_SUBMISSION.TOO_MANY_FILES"], [413, "GENERAL.PAYLOAD_TOO_LARGE"]];
  for (const [statusCode, code] of expected) {
    await assert.rejects(async () => api.createSubmission(answer([new File(["x"], "a.pdf")])), (error) => error.statusCode === statusCode && error.code === code);
  }
  assert.equal(calls.length, 3);
});

test("a staff submission leaves out whitespace-only text, empty choices and empty file lists, like the storefront", async (context) => {
  const calls = recordFetch(context, () => ({ id: SUBMISSION_ID }));
  await admin().forms.createSubmission({
    tenant_id: TENANT_ID,
    form_id: FORM_ID,
    id: SUBMISSION_ID,
    identity_id: ids.user,
    language: "en",
    answers: [
      { type: "text", question_id: "q-answer", key: "answer", value: "  " },
      { type: "select_many", question_id: "q-topics", key: "topics", option_keys: [] },
      { type: "file", question_id: "q-files", key: "files", files: [] },
      { type: "boolean", question_id: "q-member", key: "member", value: false },
    ],
  });
  assert.deepEqual(submissionOf(calls[0]), {
    id: SUBMISSION_ID,
    identity_id: ids.user,
    language: "en",
    answers: [{ type: "boolean", question_id: "q-member", key: "member", value: false }],
  });
  assert.deepEqual([...calls[0].body.keys()], ["submission"]);
});

function textQuestion(overrides) {
  return { id: "q-name", key: "name", type: "text", required: true, label: { type: "shown", text: { en: "Name" } }, min_length: null, max_length: null, pattern: null, ...overrides };
}

function patternMismatch(error) {
  return error instanceof FormAnswerError && error.code === "pattern_mismatch" && error.questionKey === "name";
}

test("a_unicode_pattern_accepts_what_the_server_accepts", () => {
  const name = "Đorđe Šćekić";
  const accepted = [
    ["^\\p{L}+( \\p{L}+)*$", name],
    ["^[\\w ]+$", name],
    ["\\bĐorđe\\b", name],
    ["^\\d{4}$", "١٢٣٤"],
    ["(?i)^đorđe šćekić$", name],
    ["^\\pL+$", "Ana"],
  ];
  for (const [pattern, value] of accepted) {
    assert.deepEqual(
      buildFormAnswers({ questions: [textQuestion({ pattern })] }, { name: value }),
      [{ question_id: "q-name", key: "name", type: "text", value }],
      pattern,
    );
  }
  assert.throws(() => buildFormAnswers({ questions: [textQuestion({ pattern: "^\\p{Lu}" })] }, { name: "đorđe" }), patternMismatch);
  assert.throws(() => buildFormAnswers({ questions: [textQuestion({ pattern: "^[a-z]+$" })] }, { name }), patternMismatch);
  assert.throws(() => buildFormAnswers({ questions: [textQuestion({ pattern: "^\\\\d$" })] }, { name: "5" }), patternMismatch);
});

test("a phone answer travels as an international number and anything else is refused before sending", () => {
  const phoneQuestion = { id: "q-phone", key: "phone", type: "phone", required: true, label: { type: "shown", text: { en: "Phone" } } };
  assert.deepEqual(
    buildFormAnswers({ questions: [phoneQuestion] }, { phone: "+38761222333" }),
    [{ question_id: "q-phone", key: "phone", type: "phone", value: "+38761222333" }],
  );
  for (const value of ["061 222 333", "38761222333", 38761222333]) {
    assert.throws(
      () => buildFormAnswers({ questions: [phoneQuestion] }, { phone: value }),
      (error) => error instanceof FormAnswerError && error.code === "invalid" && error.questionKey === "phone",
      String(value),
    );
  }
});

test("an_emoji_answer_at_the_limit_passes", () => {
  const value = "Super 🍕🍕🍕🍕";
  assert.equal(value.length, 14);
  assert.deepEqual(
    buildFormAnswers({ questions: [textQuestion({ max_length: 10 })] }, { name: value }),
    [{ question_id: "q-name", key: "name", type: "text", value }],
  );
  assert.throws(
    () => buildFormAnswers({ questions: [textQuestion({ max_length: 9 })] }, { name: value }),
    (error) => error instanceof FormAnswerError && error.code === "too_long",
  );
  assert.deepEqual(
    buildFormAnswers({ questions: [textQuestion({ min_length: 3 })] }, { name: "🍕🍕🍕" }),
    [{ question_id: "q-name", key: "name", type: "text", value: "🍕🍕🍕" }],
  );
  assert.throws(
    () => buildFormAnswers({ questions: [textQuestion({ min_length: 3 })] }, { name: "🍕🍕" }),
    (error) => error instanceof FormAnswerError && error.code === "too_short",
  );
});

test("a submission delete that finds no submission, deleted or another tenant's, rejects with the Server's 404", async (context) => {
  const calls = recordFetch(context, () => errorResponse(404, "FORM_SUBMISSION.NOT_FOUND", `Form submission ${SUBMISSION_ID} was not found`));
  const api = admin().forms;
  await assert.rejects(
    api.deleteSubmission({ tenant_id: TENANT_ID, form_id: FORM_ID, id: SUBMISSION_ID, expected_updated_at: 7 }),
    (error) => error.statusCode === 404 && error.code === "FORM_SUBMISSION.NOT_FOUND",
  );
  assert.deepEqual(calls.map(({ method, path, query }) => [method, path, query]), [
    ["DELETE", `/v1/tenants/${TENANT_ID}/forms/${FORM_ID}/submissions/${SUBMISSION_ID}`, { expected_updated_at: "7" }],
  ]);
});
