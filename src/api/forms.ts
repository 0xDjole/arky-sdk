import type { ApiConfig } from "../services/clientTypes";
import type { HttpClient } from "../types/httpClient";
import type { RequestOptions } from "../types/api";
import type { DeletedResponse, PaginatedResponse } from "../types/common";
import type {
  ChangeFormSubmissionStageParams,
  CreateFormParams,
  CreateFormSubmissionParams,
  DeleteFormParams,
  DeleteFormSubmissionParams,
  FindFormsParams,
  FindFormSubmissionsParams,
  Form,
  FormAnswerInput,
  FormSubmission,
  FormSubmissionFileLink,
  GetFormByKeyParams,
  GetFormParams,
  GetFormSubmissionFileParams,
  GetFormSubmissionParams,
  GetClientFormByKeyParams,
  GetClientFormParams,
  ClientForm,
  ClientFormSubmission,
  SubmitFormRequest,
  UpdateFormParams,
} from "../types/forms";
import { FormAnswerError } from "../types/forms";
import { requireId } from "../utils/ids";
import { clientTenantPath, segment, tenantPath, tenantRecordPath } from "./paths";

function isGiven(answer: FormAnswerInput): boolean {
  if ((answer.type === "text" || answer.type === "email")) return answer.value.trim() !== "";
  if (answer.type === "select_many") return answer.option_keys.length > 0;
  if (answer.type === "file") return answer.files.length > 0;
  return true;
}

function requireFormFiles(files: File[]): void {
  for (const file of files) {
    if (file.size < 1) throw new FormAnswerError("file_size", null, `The file '${file.name}' is empty`);
    if (!file.name) throw new FormAnswerError("file_name", null, "Every form file needs a file name");
  }
}

export function formSubmissionBody(submission: Record<string, unknown>, answers: FormAnswerInput[]): FormData {
  const formData = new FormData();
  const files: Array<{ name: string; file: File }> = [];
  const wireAnswers = answers.filter(isGiven).map((answer) => {
    if (answer.type !== "file") return answer;
    const parts = answer.files.map((file) => {
      const name = `file-${files.length}`;
      files.push({ name, file });
      return name;
    });
    return { type: "file", question_id: answer.question_id, key: answer.key, parts };
  });
  requireFormFiles(files.map((part) => part.file));
  formData.append("submission", JSON.stringify({ ...submission, answers: wireAnswers }));
  for (const part of files) formData.append(part.name, part.file, part.file.name);
  return formData;
}

export const createFormsApi = (apiConfig: ApiConfig) => {
  const submissionPath = (tenantId: string, formId: string, id: string) =>
    `${tenantRecordPath(tenantId, "forms", formId)}/submissions/${segment(id)}`;

  return {
    find(params: FindFormsParams, options?: RequestOptions): Promise<PaginatedResponse<Form>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<Form>>(tenantPath(tenant_id, "forms"), { ...options, params: query });
    },

    get(params: GetFormParams, options?: RequestOptions): Promise<Form> {
      return apiConfig.httpClient.get<Form>(tenantRecordPath(params.tenant_id, "forms", params.id), options);
    },

    getByKey(params: GetFormByKeyParams, options?: RequestOptions): Promise<Form> {
      return apiConfig.httpClient.get<Form>(tenantPath(params.tenant_id, `forms/by-key/${segment(params.key)}`), options);
    },

    create(params: CreateFormParams, options?: RequestOptions): Promise<Form> {
      requireId(params.id, "form");
      const { tenant_id, ...body } = params;
      return apiConfig.httpClient.post<Form>(tenantPath(tenant_id, "forms"), body, options);
    },

    update(params: UpdateFormParams, options?: RequestOptions): Promise<Form> {
      const { tenant_id, id, ...body } = params;
      return apiConfig.httpClient.put<Form>(tenantRecordPath(tenant_id, "forms", id), body, options);
    },

    delete(params: DeleteFormParams, options?: RequestOptions): Promise<DeletedResponse> {
      return apiConfig.httpClient.delete<DeletedResponse>(tenantRecordPath(params.tenant_id, "forms", params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },

    findSubmissions(params: FindFormSubmissionsParams, options?: RequestOptions): Promise<PaginatedResponse<FormSubmission>> {
      const { tenant_id, ...query } = params;
      return apiConfig.httpClient.get<PaginatedResponse<FormSubmission>>(tenantPath(tenant_id, "forms/submissions"), {
        ...options,
        params: query,
      });
    },

    getSubmission(params: GetFormSubmissionParams, options?: RequestOptions): Promise<FormSubmission> {
      return apiConfig.httpClient.get<FormSubmission>(submissionPath(params.tenant_id, params.form_id, params.id), options);
    },

    createSubmission(params: CreateFormSubmissionParams, options?: RequestOptions): Promise<FormSubmission> {
      requireId(params.id, "form submission");
      const body = formSubmissionBody(
        { id: params.id, identity_id: params.identity_id, language: params.language },
        params.answers,
      );
      return apiConfig.httpClient.post<FormSubmission>(
        `${tenantRecordPath(params.tenant_id, "forms", params.form_id)}/submissions`,
        body,
        options,
      );
    },

    changeSubmissionStage(params: ChangeFormSubmissionStageParams, options?: RequestOptions): Promise<FormSubmission> {
      if (params.note) requireId(params.note.id, "note");
      const { tenant_id, form_id, id, ...body } = params;
      return apiConfig.httpClient.post<FormSubmission>(`${submissionPath(tenant_id, form_id, id)}/stage`, body, options);
    },

    getSubmissionFile(params: GetFormSubmissionFileParams, options?: RequestOptions): Promise<FormSubmissionFileLink> {
      return apiConfig.httpClient.get<FormSubmissionFileLink>(
        `${submissionPath(params.tenant_id, params.form_id, params.id)}/files/${segment(params.sha256)}`,
        options,
      );
    },

    deleteSubmission(params: DeleteFormSubmissionParams, options?: RequestOptions): Promise<{ deleted: true }> {
      return apiConfig.httpClient.delete<{ deleted: true }>(submissionPath(params.tenant_id, params.form_id, params.id), {
        ...options,
        params: { expected_updated_at: params.expected_updated_at },
      });
    },
  };
};

export const createClientFormsApi = (httpClient: HttpClient) => ({
  get(params: GetClientFormParams, options?: RequestOptions): Promise<ClientForm> {
    return httpClient.get<ClientForm>(clientTenantPath(params.tenant_id, `forms/${segment(params.id)}`), options);
  },

  getByKey(params: GetClientFormByKeyParams, options?: RequestOptions): Promise<ClientForm> {
    return httpClient.get<ClientForm>(clientTenantPath(params.tenant_id, `forms/by-key/${segment(params.key)}`), options);
  },

  submit(params: SubmitFormRequest, options?: RequestOptions): Promise<ClientFormSubmission> {
    requireId(params.id, "form submission");
    const body = formSubmissionBody(
      {
        id: params.id,
        questions_updated_at: params.questions_updated_at,
        language: params.language,
        ...(params.booking_resource_id !== undefined ? { booking_resource_id: params.booking_resource_id } : {}),
        ...(params.status !== undefined ? { status: params.status } : {}),
        ...(params.challenge_token !== undefined ? { challenge_token: params.challenge_token } : {}),
      },
      params.answers,
    );
    return httpClient.post<ClientFormSubmission>(
      clientTenantPath(params.tenant_id, `forms/${segment(params.form_id)}/submissions`),
      body,
      options,
    );
  },
});
