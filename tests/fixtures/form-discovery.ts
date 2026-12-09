import { createAdmin, epochMilliseconds, initialize } from "arky-sdk";
import type {
  Acting,
  Actor,
  AuditAction,
  SessionAuthentication,
  EmailContact,
  EpochMilliseconds,
  ChangeFormSubmissionStageParams,
  CreateFormParams,
  CreateFormSubmissionParams,
  DeleteFormSubmissionParams,
  FindFormSubmissionsParams,
  FindFormsParams,
  Form,
  FormAnswer,
  FormAnswerInput,
  FormAudit,
  FormOptionSnapshot,
  FormQuestion,
  FormStage,
  FormStatus,
  MessageRuleType,
  PermissionAction,
  PermissionFormFilter,
  RolePermission,
  FormSubmission,
  FormSubmissionSnapshot,
  FormSubmissionSource,
  FormSubmissionStage,
  FormSubmissionStageChange,
  FormValues,
  FormValuesInput,
  GetFormByKeyParams,
  GetFormParams,
  GetClientFormByKeyParams,
  GetClientFormParams,
  Note,
  NoteTarget,
  PaginatedResponse,
  ClientFormChallenge,
  ClientForm,
  ClientFormSubmission,
  SubmitFormParams,
  SubmitFormRequest,
  UpdateFormParams,
  FormChallengeRefusalCode,
  KeptFormSubmission,
  RecoverFormSubmissionParams,
  RetainFormSubmissionParams,
} from "arky-sdk";

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;
type RequiredField<T, K extends keyof T> = {} extends Pick<T, K> ? false : true;
type OptionalField<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type WithoutTenant<T> = T extends unknown ? Omit<T, "tenant_id"> : never;
type FormsApi = ReturnType<typeof createAdmin>["forms"];
type TenantForms = ReturnType<typeof initialize>["forms"];

const tenant_id = "a8c41e2f-6d95-4b07-83f1-0e5d7a9c2b36";
const form_id = "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60";
const id = "4b9e2d71-8a36-4c05-9f1e-6d3a7b0c5e92";
const api = createAdmin({ apiUrl: "https://forms.test", apiToken: "arky_mt_ttttttttttttttttttttttttttttttttttttttttttA" }).forms;

const stages: FormStage[] = [{ id: "new", key: "new" }, { id: "won", key: "won" }];
const questions: FormQuestion[] = [
  { id: "q-answer", key: "answer", type: "text", required: true, label: { type: "shown", text: { en: "Answer" } }, min_length: null, max_length: 200, pattern: null },
  { id: "q-files", key: "files", type: "file", required: false, label: { type: "hidden" }, max_files: 3 },
  { id: "q-topic", key: "topic", type: "select_many", required: false, label: { type: "hidden" }, options: [{ key: "sales", label: { en: "Sales" } }] },
];
const filter: FindFormsParams = { tenant_id, status: "draft", sort_field: "key", sort_direction: "asc", cursor: null };
const byKey: GetFormByKeyParams = { tenant_id, key: "intake" };
const byId: GetFormParams = { tenant_id, id: form_id };
const create: CreateFormParams = { tenant_id, id: form_id, key: "intake", questions, stages };
const edit: UpdateFormParams = { tenant_id, id: form_id, expected_updated_at: epochMilliseconds(1), status: { type: "closed" } };
const submissionFilter: FindFormSubmissionsParams = {
  tenant_id,
  form_id,
  identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58",
  stage: "new",
  select: [{ question_id: "q-topic", option_keys: ["sales"] }],
  sort_field: "created_at",
  cursor: null,
};
declare const brief: File;
const staffEntry: CreateFormSubmissionParams = {
  tenant_id,
  form_id,
  id,
  identity_id: "6c1f4e2a-9b37-4d85-a0c6-2e7b9d1f3a58",
  language: "en",
  answers: [
    { type: "text", question_id: "q-answer", key: "answer", value: "Called" },
    { type: "file", question_id: "q-files", key: "files", files: [brief] },
  ],
};
const stageChange: ChangeFormSubmissionStageParams = {
  tenant_id,
  form_id,
  id,
  expected_stage: { type: "at", stage_id: "new", changed_at: epochMilliseconds(1) },
  to_stage_id: "won",
  note: { id: "9d1f3b5c-7e8a-4c2e-b4d6-8f0a2c4e6b7d", body: "Out of the delivery area" },
};
const audited: CreateFormParams = { ...create, audit: { type: "reads_and_writes" } };
const remove: DeleteFormSubmissionParams = { tenant_id, form_id, id, expected_updated_at: epochMilliseconds(3) };

const page: Promise<PaginatedResponse<Form>> = api.find(filter);
const read: Promise<Form> = api.getByKey(byKey);
const readById: Promise<Form> = api.get(byId);
const created: Promise<Form> = api.create(create);
const edited: Promise<Form> = api.update(edit);
const submissions: Promise<PaginatedResponse<FormSubmission>> = api.findSubmissions(submissionFilter);
const staffCreated: Promise<FormSubmission> = api.createSubmission(staffEntry);
const staged: Promise<FormSubmission> = api.changeSubmissionStage(stageChange);
const deleted: Promise<{ deleted: true }> = api.deleteSubmission(remove);
const noted: Promise<Note> = api.notes.create({ tenant_id, form_id, form_submission_id: id, id: "2c7e9a41-5b3d-4f86-a1e0-7d4c2b9f6e38", body: "Called back" });
const notes: Promise<PaginatedResponse<Note>> = api.notes.find({ tenant_id, form_id, form_submission_id: id, limit: 20 });
const noteEdit: Promise<Note> = api.notes.update({ tenant_id, form_id, form_submission_id: id, id: "2c7e9a41-5b3d-4f86-a1e0-7d4c2b9f6e38", expected_updated_at: epochMilliseconds(2), body: "Called back twice" });

declare const shown: Form;
const storefront = initialize({ tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" }, { createSessionId: () => "1d9e7b35-4a62-4c18-8e0f-5b3a7c2d9e14", createId: () => "5c0e7a92-3b14-4d68-9f2a-1e7c4b9d0a36", createOrderToken: () => `arky_ot_${"F".repeat(42)}A` });
const valuesSubmission: Extract<Parameters<TenantForms["submit"]>[0], { values: FormValues }> = { id, form: shown, language: "en", values: { answer: "Kept", topic: [], files: [brief] } };
const answered: Promise<ClientFormSubmission> = storefront.forms.submit(valuesSubmission);
const raw: WithoutTenant<Extract<SubmitFormParams, { answers: FormAnswerInput[] }>> = { form_id, questions_updated_at: epochMilliseconds(4), id, language: "en", answers: [{ type: "select_many", question_id: "q-topic", key: "topic", option_keys: ["sales"] }] };
const rawAnswered: Promise<ClientFormSubmission> = storefront.forms.submit(raw);
const loaded: Promise<ClientForm> = storefront.forms.getByKey({ key: "intake" });
const loadedById: Promise<ClientForm> = storefront.forms.get({ id: form_id });

declare const submission: FormSubmission;
declare const savedNote: Note;
const source: FormSubmissionSource = submission.source;
const sessionId: string | null = submission.source.type === "client" ? submission.source.session_id : null;
const stageId: string | null = submission.stage.type === "at" ? submission.stage.stage_id : null;
const changedAt: EpochMilliseconds = submission.stage_history[0].changed_at;
const formKey: string = submission.snapshot.form_key;
const noteTarget: NoteTarget = savedNote.target;
const submissionNoteTarget: NoteTarget = { type: "form_submission", form_submission_id: id };
const stageChangeNoteTarget: NoteTarget = { type: "form_submission_stage_change", form_submission_id: id, changed_at: changedAt };

export type FormContracts = [
  Assert<Equal<keyof ClientForm, "id" | "key" | "questions" | "questions_updated_at" | "status" | "challenge">>,
  Assert<Equal<ClientForm["challenge"], ClientFormChallenge>>,
  Assert<Equal<ClientFormChallenge, { type: "none" } | { type: "turnstile"; site_key: string }>>,
  Assert<OptionalField<SubmitFormParams, "challenge_token">>,
  Assert<Equal<SubmitFormParams["challenge_token"], string | undefined>>,
  Assert<Equal<SubmitFormRequest["challenge_token"], string | undefined>>,
  Assert<Equal<RecoverFormSubmissionParams, { tenant_id: string; form_id: string; challenge_token?: string }>>,
  Assert<Missing<KeptFormSubmission, "challenge_token">>,
  Assert<Missing<RetainFormSubmissionParams, "challenge_token">>,
  Assert<Equal<FormChallengeRefusalCode, "FORM_SUBMISSION.CHALLENGE_REQUIRED" | "FORM_SUBMISSION.CHALLENGE_REFUSED">>,
  Assert<Equal<Awaited<ReturnType<TenantForms["getByKey"]>>, ClientForm>>,
  Assert<Equal<Awaited<ReturnType<TenantForms["get"]>>, ClientForm>>,
  Assert<Missing<FormsApi, "findByIds" | "getSubmissions" | "getPresentation" | "permanentlyDelete" | "updateSubmission" | "processSubmission">>,
  Assert<Missing<FormsApi, "createSubmissionNote" | "findSubmissionNotes" | "updateSubmissionNote" | "deleteSubmissionNote">>,
  Assert<Missing<FormsApi, "assignSubmission" | "setSubmissionCompany">>,
  Assert<Equal<keyof FormStage, "id" | "key">>,
  Assert<Missing<Form, "emails">>,
  Assert<Missing<CreateFormParams, "emails">>,
  Assert<Equal<Form["audit"], FormAudit>>,
  Assert<Equal<FormAudit, { type: "none" } | { type: "reads" } | { type: "writes" } | { type: "reads_and_writes" }>>,
  Assert<Equal<CreateFormParams["audit"], FormAudit | undefined>>,
  Assert<Equal<UpdateFormParams["audit"], FormAudit | undefined>>,
  Assert<Equal<Extract<MessageRuleType, { type: "form_submission_stage_changed_email" }>["form_id"], string>>,
  Assert<Equal<Extract<MessageRuleType["type"], `form_${string}`>, "form_submission_created_email" | "form_submission_created_alert_email" | "form_submission_stage_changed_email">>,
  Assert<Equal<FormSubmission["email_contact"], EmailContact | null>>,
  Assert<Missing<FormSubmission, "company_id" | "assignee_identity_id">>,
  Assert<Missing<FindFormSubmissionsParams, "company_id" | "assignee_identity_id">>,
  Assert<Missing<ClientFormSubmission, "email_contact">>,
  Assert<Equal<Parameters<FormsApi["find"]>[0], FindFormsParams>>,
  Assert<Equal<Awaited<ReturnType<FormsApi["find"]>>, PaginatedResponse<Form>>>,
  Assert<Equal<Awaited<ReturnType<FormsApi["findSubmissions"]>>, PaginatedResponse<FormSubmission>>>,
  Assert<Equal<Awaited<ReturnType<FormsApi["deleteSubmission"]>>, { deleted: true }>>,
  Assert<Equal<Awaited<ReturnType<FormsApi["notes"]["create"]>>, Note>>,
  Assert<Equal<Parameters<FormsApi["getByKey"]>[0], GetFormByKeyParams>>,
  Assert<Equal<keyof GetFormParams, "tenant_id" | "id">>,
  Assert<Equal<Parameters<TenantForms["submit"]>[0], WithoutTenant<SubmitFormParams>>>,
  Assert<Equal<Awaited<ReturnType<TenantForms["submit"]>>, ClientFormSubmission>>,
  Assert<Missing<TenantForms, "submitByKey" | "state">>,
  Assert<Equal<Parameters<TenantForms["get"]>[0], Omit<GetClientFormParams, "tenant_id">>>,
  Assert<Equal<Parameters<TenantForms["getByKey"]>[0], Omit<GetClientFormByKeyParams, "tenant_id">>>,
  Assert<Equal<GetClientFormParams, { tenant_id: string; id: string }>>,
  Assert<Equal<keyof GetClientFormByKeyParams, "tenant_id" | "key">>,
  Assert<OptionalField<SubmitFormParams, "id">>,
  Assert<RequiredField<FormValuesInput, "form">>,
  Assert<RequiredField<FormValuesInput, "values">>,
  Assert<RequiredField<SubmitFormRequest, "id">>,
  Assert<RequiredField<SubmitFormParams, "language">>,
  Assert<RequiredField<SubmitFormRequest, "questions_updated_at">>,
  Assert<RequiredField<Form, "questions_updated_at">>,
  Assert<OptionalField<CreateFormParams, "stages">>,
  Assert<Equal<SubmitFormRequest["questions_updated_at"], EpochMilliseconds>>,
  Assert<Missing<FormValuesInput, "questions_updated_at">>,
  Assert<Equal<keyof FormSubmissionSnapshot, "form_key" | "questions" | "options">>,
  Assert<Equal<FormSubmissionSnapshot["options"], FormOptionSnapshot[]>>,
  Assert<Equal<keyof FormOptionSnapshot, "question_id" | "option_key" | "label">>,
  Assert<Missing<SubmitFormRequest, "locale" | "presentation_digest" | "fields">>,
  Assert<Missing<FormValuesInput, "presentation">>,
  Assert<RequiredField<CreateFormParams, "id">>,
  Assert<Equal<CreateFormParams["stages"], FormStage[] | undefined>>,
  Assert<Missing<CreateFormParams, "schema">>,
  Assert<RequiredField<CreateFormSubmissionParams, "identity_id">>,
  Assert<RequiredField<CreateFormSubmissionParams, "language">>,
  Assert<RequiredField<UpdateFormParams, "expected_updated_at">>,
  Assert<RequiredField<DeleteFormSubmissionParams, "expected_updated_at">>,
  Assert<RequiredField<ChangeFormSubmissionStageParams, "expected_stage">>,
  Assert<Equal<ChangeFormSubmissionStageParams["expected_stage"], FormSubmissionStage>>,
  Assert<RequiredField<ChangeFormSubmissionStageParams, "note">>,
  Assert<Equal<FormStatus["type"], "active" | "draft" | "closed" | "deleting">>,
  Assert<Equal<NonNullable<FindFormsParams["status"]>, FormStatus["type"]>>,
  Assert<Missing<FindFormsParams, "type">>,
  Assert<Equal<NonNullable<UpdateFormParams["status"]>, Exclude<FormStatus, { type: "deleting" }>>>,
  Assert<Equal<NonNullable<FindFormSubmissionsParams["sort_field"]>, "created_at">>,
  Assert<Equal<NonNullable<FindFormSubmissionsParams["select"]>[number], { question_id: string; option_keys: string[] }>>,
  Assert<Equal<Extract<FormAnswerInput, { type: "file" }>["files"], File[]>>,
  Assert<Equal<keyof Extract<FormAnswer, { type: "file" }>["files"][number], "file_name" | "format" | "size_bytes" | "sha256">>,
  Assert<Equal<Extract<FormQuestion, { type: "file" }>["max_files"], number>>,
  Assert<Missing<Form, "schema" | "locale" | "presentation_digest">>,
  Assert<Equal<keyof ClientFormSubmission, "id" | "form_id" | "booking_resource_id" | "status" | "language" | "answers" | "stage_id" | "created_at" | "updated_at">>,
  Assert<Missing<FormSubmission, "user_session_id" | "accepted_request" | "fields">>,
  Assert<Equal<FormSubmissionSource["type"], "client" | "agent" | "tenant">>,
  Assert<Equal<keyof Extract<FormSubmissionSource, { type: "client" }>, "type" | "session_id" | "authentication" | "acting">>,
  Assert<Equal<Extract<FormSubmissionSource, { type: "client" }>["acting"], Acting>>,
  Assert<Equal<Extract<FormSubmissionSource, { type: "tenant" }>, { type: "tenant"; actor: Actor }>>,
  Assert<Equal<FormSubmission["access"], PermissionAction>>,
  Assert<Equal<Extract<NoteTarget, { type: "form_submission" }>, { type: "form_submission"; form_submission_id: string }>>,
  Assert<Equal<Extract<NoteTarget, { type: "form_submission_stage_change" }>, { type: "form_submission_stage_change"; form_submission_id: string; changed_at: EpochMilliseconds }>>,
  Assert<Equal<NoteTarget["type"], "form_submission" | "form_submission_stage_change" | "identity" | "company" | "order" | "conversation">>,
  Assert<Equal<keyof FormSubmissionStageChange, "from_stage_id" | "to_stage_id" | "actor" | "changed_at">>,
  Assert<Missing<FormSubmissionStageChange, "note_id">>,
  Assert<Missing<Form, "type">>,
  Assert<Equal<Form["access"], PermissionAction>>,
  Assert<Missing<CreateFormParams, "type">>,
  Assert<Missing<UpdateFormParams, "type">>,
  Assert<Equal<Extract<RolePermission, { type: "forms" }>, { type: "forms"; action: PermissionAction; filters: PermissionFormFilter[] }>>,
  Assert<Equal<PermissionFormFilter["type"], "ids" | "keys" | "on_resources" | "identity">>,
  Assert<Equal<Extract<AuditAction, { action: "form_submission_file_read" }>, { action: "form_submission_file_read"; form_id: string; form_submission_id: string; identity_id: string; sha256: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "form_submission_read" }>, { action: "form_submission_read"; form_id: string; form_submission_id: string; identity_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "form_submission_finalized" }>, { action: "form_submission_finalized"; form_id: string; form_submission_id: string; identity_id: string }>>,
  Assert<Equal<Extract<AuditAction, { action: "form_submission_list_read" }>, never>>,
  Assert<Equal<SessionAuthentication, { type: "anonymous" } | { type: "signed_in"; at: EpochMilliseconds }>>,
  Assert<Equal<Extract<FormSubmissionSource, { type: "client" }>["authentication"], SessionAuthentication>>,
];

void [page, read, readById, created, edited, submissions, staffCreated, staged, deleted, noted, notes, noteEdit, audited,
  answered, rawAnswered, loaded, loadedById, source, sessionId, stageId, changedAt, formKey, noteTarget, submissionNoteTarget, stageChangeNoteTarget];
