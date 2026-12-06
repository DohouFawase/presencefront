import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

import { clearAuth } from "@/slice/auth.slice";
import type {
  AdminNotification,
  AdminAttendanceFilters,
  AssignedTask,
  AssignedTaskFilters,
  AssignedTaskInput,
  AttendanceReport,
  AttendanceReportFilterOptions,
  AttendanceReportFilters,
  Attendance,
  ChangePasswordInput,
  CreatedEmployee,
  Department,
  DepartmentInput,
  DailyTask,
  DailyTaskInput,
  Employee,
  EmployeeFilters,
  EmployeeLifecycleTask,
  EmployeeHrRequest,
  EmployeeHrRequestFilters,
  EmployeeHrRequestInput,
  EmployeeHrRequestReviewInput,
  EmployeeCreationResponse,
  EmployeeMessage,
  EmployeeMessageInput,
  IssuedCredential,
  LeaveRequest,
  LeaveRequestFilters,
  LeaveRequestInput,
  MissionSuggestion,
  NotificationPreferences,
  NotificationFilters,
  PaginatedResponse,
  PayrollEstimate,
  PayrollPayment,
  PayrollPaymentFilters,
  PayrollPaymentRunInput,
  PayrollPaymentRunResult,
  PayrollDelayInput,
  ResourceResponse,
  WorkSchedule,
  WorkSchedulePlan,
  WorkSchedulePlanFilters,
  WorkSchedulePlanInput,
  WorkScheduleTemplate,
  WorkScheduleTemplateInput,
  WorkScheduleInput,
  WorkSite,
  WorkSiteFilters,
  WorkSiteInput,
  HrAuditLog,
  HrCalendarEvent,
} from "@/types/admin";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: "/api/backend/",
  credentials: "include",
  timeout: 8_000,
  prepareHeaders(headers) {
    headers.set("Accept", "application/json");
    return headers;
  },
});

const baseQueryWithSession: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const method =
    typeof args === "string" ? "GET" : (args.method ?? "GET").toUpperCase();
  const isReadRequest = method === "GET" || method === "HEAD";
  const maxAttempts = isReadRequest ? 3 : 1;
  const role = (api.getState() as { auth?: { user?: { role?: string } } }).auth?.user?.role;
  const requestArgs = role === "hr"
    ? typeof args === "string"
      ? args.replace(/^v1\/admin\//, "v1/hr/")
      : { ...args, url: args.url.replace(/^v1\/admin\//, "v1/hr/") }
    : args;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const result = await rawBaseQuery(requestArgs, api, extraOptions);

    if (result.error?.status === 401) {
      api.dispatch(clearAuth());
      return result;
    }

    const status = result.error?.status;
    const shouldRetry =
      isReadRequest &&
      (status === "FETCH_ERROR" ||
        status === "TIMEOUT_ERROR" ||
        status === 502 ||
        status === 503 ||
        status === 504);

    if (!shouldRetry || attempt === maxAttempts - 1) {
      return result;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, 200 * (attempt + 1) + Math.random() * 150),
    );
  }

  return { error: { status: "FETCH_ERROR", error: "Request failed." } };
};

const pageParams = (page: number) => ({ page });

export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: baseQueryWithSession,
  tagTypes: [
    "Employee",
    "WorkSite",
    "WorkSchedule",
    "Attendance",
    "Notification",
    "LeaveRequest",
    "DailyTask",
    "AssignedTask",
    "EmployeeMessage",
    "Report",
    "Department",
    "ScheduleTemplate",
    "Payroll",
    "PayrollPayment",
    "HrAudit",
    "HrCalendar",
    "HrRequest",
    "EmployeeSkills",
  ],
  endpoints: (builder) => ({
    getEmployees: builder.query<PaginatedResponse<Employee>, number | EmployeeFilters>({
      query: (argument) => {
        const { page, ...filters } = typeof argument === "number" ? { page: argument } : argument;
        return {
        url: "v1/admin/users",
        params: { page, ...filters },
      };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ uuid }) => ({
                type: "Employee" as const,
                id: uuid,
              })),
              { type: "Employee", id: "LIST" },
            ]
          : [{ type: "Employee", id: "LIST" }],
    }),
    getHrUsers: builder.query<PaginatedResponse<Employee>, void>({
      query: () => "v1/admin/hr-users",
      providesTags: [{ type: "Employee", id: "HR-LIST" }],
    }),
    getHrAuditLogs: builder.query<PaginatedResponse<HrAuditLog>, { page: number; employee_id?: string }>({
      query: ({ page, ...filters }) => ({ url: "v1/admin/hr-audit-logs", params: { page, ...filters } }),
      providesTags: [{ type: "HrAudit", id: "LIST" }],
    }),
    getHrCalendar: builder.query<ResourceResponse<HrCalendarEvent[]>, { from: string; to: string }>({
      query: (params) => ({ url: "v1/admin/hr-calendar", params }),
      providesTags: [{ type: "HrCalendar", id: "RANGE" }],
    }),
    getEmployeeLifecycleTasks: builder.query<ResourceResponse<EmployeeLifecycleTask[]>, string>({
      query: (uuid) => `v1/admin/users/${encodeURIComponent(uuid)}/lifecycle-tasks`,
      providesTags: (_result, _error, uuid) => [{ type: "HrAudit", id: `LIFECYCLE-${uuid}` }],
    }),
    getMyEmployeeHrRequests: builder.query<PaginatedResponse<EmployeeHrRequest>, number>({
      query: (page) => ({ url: "v1/employee/hr-requests", params: { page } }),
      providesTags: [{ type: "HrRequest", id: "MINE" }],
    }),
    createEmployeeHrRequest: builder.mutation<ResourceResponse<EmployeeHrRequest>, EmployeeHrRequestInput>({
      query: (body) => ({ url: "v1/employee/hr-requests", method: "POST", body }),
      invalidatesTags: [{ type: "HrRequest", id: "MINE" }, { type: "HrRequest", id: "ADMIN_LIST" }, { type: "Notification", id: "LIST" }],
    }),
    getAdminEmployeeHrRequests: builder.query<PaginatedResponse<EmployeeHrRequest>, EmployeeHrRequestFilters>({
      query: ({ page, ...filters }) => ({ url: "v1/admin/hr-requests", params: { page, ...filters } }),
      providesTags: [{ type: "HrRequest", id: "ADMIN_LIST" }],
    }),
    reviewEmployeeHrRequest: builder.mutation<ResourceResponse<EmployeeHrRequest>, EmployeeHrRequestReviewInput>({
      query: ({ uuid, ...body }) => ({ url: `v1/admin/hr-requests/${encodeURIComponent(uuid)}/review`, method: "PATCH", body }),
      invalidatesTags: [{ type: "HrRequest", id: "MINE" }, { type: "HrRequest", id: "ADMIN_LIST" }, { type: "Notification", id: "LIST" }, { type: "Employee", id: "LIST" }, { type: "Payroll", id: "ESTIMATE" }],
    }),
    createEmployeeLifecycleTask: builder.mutation<EmployeeLifecycleTask, { employeeUuid: string; phase: EmployeeLifecycleTask["phase"]; title: string }>({
      query: ({ employeeUuid, ...body }) => ({ url: `v1/admin/users/${encodeURIComponent(employeeUuid)}/lifecycle-tasks`, method: "POST", body }),
      transformResponse: (response: ResourceResponse<EmployeeLifecycleTask>) => response.data,
      invalidatesTags: (_result, _error, { employeeUuid }) => [{ type: "HrAudit", id: `LIFECYCLE-${employeeUuid}` }, { type: "HrAudit", id: "LIST" }],
    }),
    updateEmployeeLifecycleTask: builder.mutation<EmployeeLifecycleTask, { uuid: string; completed: boolean; employeeUuid: string }>({
      query: ({ uuid, completed }) => ({ url: `v1/admin/lifecycle-tasks/${encodeURIComponent(uuid)}`, method: "PATCH", body: { completed } }),
      transformResponse: (response: ResourceResponse<EmployeeLifecycleTask>) => response.data,
      invalidatesTags: (_result, _error, { employeeUuid }) => [{ type: "HrAudit", id: `LIFECYCLE-${employeeUuid}` }, { type: "HrAudit", id: "LIST" }],
    }),
    deleteEmployeeLifecycleTask: builder.mutation<void, { uuid: string; employeeUuid: string }>({
      query: ({ uuid }) => ({ url: `v1/admin/lifecycle-tasks/${encodeURIComponent(uuid)}`, method: "DELETE" }),
      invalidatesTags: (_result, _error, { employeeUuid }) => [{ type: "HrAudit", id: `LIFECYCLE-${employeeUuid}` }, { type: "HrAudit", id: "LIST" }],
    }),
    getDepartments: builder.query<PaginatedResponse<Department>, { page: number; search?: string; status?: "active" | "inactive" }>({
      query: ({ page, ...filters }) => ({ url: "v1/admin/departments", params: { page, ...filters } }),
      providesTags: [{ type: "Department", id: "LIST" }],
    }),
    createDepartment: builder.mutation<Department, DepartmentInput>({
      query: (body) => ({ url: "v1/admin/departments", method: "POST", body }),
      transformResponse: (response: ResourceResponse<Department>) => response.data,
      invalidatesTags: [{ type: "Department", id: "LIST" }],
    }),
    updateDepartment: builder.mutation<Department, { uuid: string; changes: Partial<DepartmentInput> }>({
      query: ({ uuid, changes }) => ({ url: `v1/admin/departments/${encodeURIComponent(uuid)}`, method: "PATCH", body: changes }),
      transformResponse: (response: ResourceResponse<Department>) => response.data,
      invalidatesTags: [{ type: "Department", id: "LIST" }, { type: "Employee", id: "LIST" }],
    }),
    deleteDepartment: builder.mutation<void, string>({
      query: (uuid) => ({ url: `v1/admin/departments/${encodeURIComponent(uuid)}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Department", id: "LIST" }],
    }),
    getEmployee: builder.query<Employee, string>({
      query: (uuid) => `v1/admin/users/${encodeURIComponent(uuid)}`,
      transformResponse: (response: ResourceResponse<Employee>) =>
        response.data,
      providesTags: (_result, _error, uuid) => [{ type: "Employee", id: uuid }],
    }),
    createEmployee: builder.mutation<CreatedEmployee, FormData>({
      query: (body) => ({
        url: "v1/admin/users",
        method: "POST",
        body,
      }),
      transformResponse: (response: EmployeeCreationResponse) => ({
        employee: response.data,
        badgeQrPayload: response.badge_qr_payload,
      }),
      invalidatesTags: [{ type: "Employee", id: "LIST" }, { type: "HrCalendar", id: "RANGE" }],
    }),
    changePassword: builder.mutation<{ message: string }, ChangePasswordInput>({
      query: (body) => ({
        url: "v1/account/password",
        method: "PATCH",
        body,
      }),
    }),
    updateMyProfile: builder.mutation<ResourceResponse<Employee>, FormData>({
      query: (body) => ({ url: "v1/account/profile", method: "POST", body }),
      invalidatesTags: [{ type: "EmployeeSkills", id: "MINE" }],
    }),
    getNotificationPreferences: builder.query<ResourceResponse<NotificationPreferences>, void>({
      query: () => "v1/account/notification-preferences",
      providesTags: [{ type: "Notification", id: "PREFERENCES" }],
    }),
    updateNotificationPreferences: builder.mutation<ResourceResponse<NotificationPreferences>, NotificationPreferences>({
      query: (body) => ({ url: "v1/account/notification-preferences", method: "PUT", body }),
      invalidatesTags: [{ type: "Notification", id: "PREFERENCES" }],
    }),
    resendEmailVerification: builder.mutation<{ message: string }, void>({
      query: () => ({ url: "email/verification-notification", method: "POST" }),
    }),
    updateEmployee: builder.mutation<
      Employee,
      { uuid: string; changes: FormData }
    >({
      query: ({ uuid, changes }) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}`,
        method: "PATCH",
        body: changes,
      }),
      transformResponse: (response: ResourceResponse<Employee>) =>
        response.data,
      invalidatesTags: (_result, _error, { uuid }) => [
        { type: "Employee", id: uuid },
        { type: "Employee", id: "LIST" },
        { type: "Employee", id: "HR-LIST" },
        { type: "HrCalendar", id: "RANGE" },
      ],
    }),
    deactivateEmployee: builder.mutation<
      { message: string },
      string
    >({
      query: (uuid) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "Employee", id: uuid },
        { type: "Employee", id: "LIST" },
        { type: "WorkSchedule", id: "LIST" },
      ],
    }),
    activateEmployee: builder.mutation<Employee, string>({
      query: (uuid) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}/activate`,
        method: "PATCH",
      }),
      transformResponse: (response: ResourceResponse<Employee>) =>
        response.data,
      invalidatesTags: (_result, _error, uuid) => [
        { type: "Employee", id: uuid },
        { type: "Employee", id: "LIST" },
      ],
    }),
    setEmployeeRole: builder.mutation<Employee, { uuid: string; role: "employee" | "hr"; department_id: string }>({
      query: ({ uuid, ...body }) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}/role`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: ResourceResponse<Employee>) => response.data,
      invalidatesTags: (_result, _error, { uuid }) => [
        { type: "Employee", id: uuid },
        { type: "Employee", id: "LIST" },
        { type: "Employee", id: "HR-LIST" },
      ],
    }),
    issueEmployeeBadge: builder.mutation<IssuedCredential, string>({
      query: (uuid) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}/attendance-badge`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "Employee", id: uuid },
      ],
    }),
    revokeEmployeeBadge: builder.mutation<{ message: string }, string>({
      query: (uuid) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}/attendance-badge`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "Employee", id: uuid },
      ],
    }),
    getWorkSites: builder.query<PaginatedResponse<WorkSite>, number | WorkSiteFilters>({
      query: (argument) => {
        const { page, ...filters } = typeof argument === "number" ? { page: argument } : argument;
        return {
        url: "v1/admin/work-sites",
        params: { page, ...filters },
      };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ uuid }) => ({
                type: "WorkSite" as const,
                id: uuid,
              })),
              { type: "WorkSite", id: "LIST" },
            ]
          : [{ type: "WorkSite", id: "LIST" }],
    }),
    createWorkSite: builder.mutation<WorkSite, WorkSiteInput>({
      query: (body) => ({
        url: "v1/admin/work-sites",
        method: "POST",
        body,
      }),
      transformResponse: (response: ResourceResponse<WorkSite>) =>
        response.data,
      invalidatesTags: [{ type: "WorkSite", id: "LIST" }],
    }),
    updateWorkSite: builder.mutation<
      WorkSite,
      { uuid: string; changes: Partial<WorkSiteInput> }
    >({
      query: ({ uuid, changes }) => ({
        url: `v1/admin/work-sites/${encodeURIComponent(uuid)}`,
        method: "PATCH",
        body: changes,
      }),
      transformResponse: (response: ResourceResponse<WorkSite>) =>
        response.data,
      invalidatesTags: (_result, _error, { uuid }) => [
        { type: "WorkSite", id: uuid },
        { type: "WorkSite", id: "LIST" },
        { type: "WorkSchedule", id: "LIST" },
      ],
    }),
    deleteWorkSite: builder.mutation<void, string>({
      query: (uuid) => ({
        url: `v1/admin/work-sites/${encodeURIComponent(uuid)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "WorkSite", id: uuid },
        { type: "WorkSite", id: "LIST" },
      ],
    }),
    issueSiteKiosk: builder.mutation<IssuedCredential, string>({
      query: (uuid) => ({
        url: `v1/admin/work-sites/${encodeURIComponent(uuid)}/attendance-kiosk`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "WorkSite", id: uuid },
      ],
    }),
    revokeSiteKiosk: builder.mutation<{ message: string }, string>({
      query: (uuid) => ({
        url: `v1/admin/work-sites/${encodeURIComponent(uuid)}/attendance-kiosk`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "WorkSite", id: uuid },
      ],
    }),
    getWorkSchedules: builder.query<PaginatedResponse<WorkSchedule>, number>({
      query: (page) => ({
        url: "v1/admin/work-schedules",
        params: pageParams(page),
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ uuid }) => ({
                type: "WorkSchedule" as const,
                id: uuid,
              })),
              { type: "WorkSchedule", id: "LIST" },
            ]
          : [{ type: "WorkSchedule", id: "LIST" }],
    }),
    getWorkSchedulePlans: builder.query<PaginatedResponse<WorkSchedulePlan>, WorkSchedulePlanFilters>({
      query: ({ page, ...filters }) => ({ url: "v1/admin/work-schedule-plans", params: { page, ...filters } }),
      providesTags: [{ type: "WorkSchedule", id: "LIST" }],
    }),
    getScheduleTemplates: builder.query<PaginatedResponse<WorkScheduleTemplate>, { page: number; search?: string; status?: "active" | "inactive" }>({
      query: ({ page, ...filters }) => ({ url: "v1/admin/schedule-templates", params: { page, ...filters } }),
      providesTags: [{ type: "ScheduleTemplate", id: "LIST" }],
    }),
    createScheduleTemplate: builder.mutation<WorkScheduleTemplate, WorkScheduleTemplateInput>({
      query: (body) => ({ url: "v1/admin/schedule-templates", method: "POST", body }),
      transformResponse: (response: ResourceResponse<WorkScheduleTemplate>) => response.data,
      invalidatesTags: [{ type: "ScheduleTemplate", id: "LIST" }],
    }),
    updateScheduleTemplate: builder.mutation<WorkScheduleTemplate, { uuid: string; changes: Partial<WorkScheduleTemplateInput> }>({
      query: ({ uuid, changes }) => ({ url: `v1/admin/schedule-templates/${encodeURIComponent(uuid)}`, method: "PATCH", body: changes }),
      transformResponse: (response: ResourceResponse<WorkScheduleTemplate>) => response.data,
      invalidatesTags: [{ type: "ScheduleTemplate", id: "LIST" }],
    }),
    deleteScheduleTemplate: builder.mutation<void, string>({
      query: (uuid) => ({ url: `v1/admin/schedule-templates/${encodeURIComponent(uuid)}`, method: "DELETE" }),
      invalidatesTags: [{ type: "ScheduleTemplate", id: "LIST" }],
    }),
    applyScheduleTemplate: builder.mutation<{ message: string }, { uuid: string; employee_id?: string; department_id?: string }>({
      query: ({ uuid, ...body }) => ({ url: `v1/admin/schedule-templates/${encodeURIComponent(uuid)}/apply`, method: "POST", body }),
      invalidatesTags: [{ type: "WorkSchedule", id: "LIST" }, { type: "ScheduleTemplate", id: "LIST" }],
    }),
    getPayrollEstimate: builder.query<ResourceResponse<PayrollEstimate>, { month: string; department_id?: string }>({
      query: (params) => ({ url: "v1/admin/payroll/estimate", params }),
      providesTags: [{ type: "Payroll", id: "ESTIMATE" }],
    }),
    getEmployeeCompensation: builder.query<ResourceResponse<Array<{ uuid: string; monthly_amount: string; currency: string; effective_from: string; effective_until: string | null }>>, string>({
      query: (uuid) => `v1/admin/users/${encodeURIComponent(uuid)}/compensation`,
      providesTags: (_result, _error, uuid) => [{ type: "Payroll", id: uuid }],
    }),
    getPayrollPayments: builder.query<PaginatedResponse<PayrollPayment>, PayrollPaymentFilters>({
      query: ({ month, ...filters }) => ({ url: "v1/admin/payroll/payments", params: { month, ...filters } }),
      providesTags: [{ type: "PayrollPayment", id: "LIST" }],
    }),
    generatePayrollPayments: builder.mutation<ResourceResponse<PayrollPaymentRunResult>, PayrollPaymentRunInput>({
      query: (body) => ({ url: "v1/admin/payroll/payments/generate", method: "POST", body }),
      invalidatesTags: [{ type: "PayrollPayment", id: "LIST" }],
    }),
    delayPayrollPayment: builder.mutation<ResourceResponse<PayrollPayment>, PayrollDelayInput>({
      query: ({ uuid, ...body }) => ({ url: `v1/admin/payroll/payments/${encodeURIComponent(uuid)}/delay`, method: "PATCH", body }),
      invalidatesTags: [{ type: "PayrollPayment", id: "LIST" }, { type: "Notification", id: "LIST" }],
    }),
    approvePayrollPayment: builder.mutation<ResourceResponse<PayrollPayment>, string>({
      query: (uuid) => ({ url: `v1/admin/payroll/payments/${encodeURIComponent(uuid)}/approve`, method: "PATCH" }),
      invalidatesTags: [{ type: "PayrollPayment", id: "LIST" }, { type: "Notification", id: "LIST" }],
    }),
    markPayrollPaymentPaid: builder.mutation<ResourceResponse<PayrollPayment>, string>({
      query: (uuid) => ({ url: `v1/admin/payroll/payments/${encodeURIComponent(uuid)}/paid`, method: "PATCH" }),
      invalidatesTags: [{ type: "PayrollPayment", id: "LIST" }, { type: "Notification", id: "LIST" }],
    }),
    getMyPayrollPayments: builder.query<PaginatedResponse<PayrollPayment>, number>({
      query: (page) => ({ url: "v1/employee/payroll/payments", params: { page } }),
      providesTags: [{ type: "PayrollPayment", id: "MINE" }],
    }),
    setEmployeeCompensation: builder.mutation<unknown, { uuid: string; monthly_amount: number; currency: string; effective_from: string; effective_until?: string | null }>({
      query: ({ uuid, ...body }) => ({ url: `v1/admin/users/${encodeURIComponent(uuid)}/compensation`, method: "POST", body }),
      invalidatesTags: (_result, _error, { uuid }) => [{ type: "Payroll", id: uuid }, { type: "Payroll", id: "ESTIMATE" }],
    }),
    updateWorkSchedulePlan: builder.mutation<
      { message: string },
      { uuid: string; changes: WorkSchedulePlanInput }
    >({
      query: ({ uuid, changes }) => ({
        url: `v1/admin/users/${encodeURIComponent(uuid)}/work-schedule-plan`,
        method: "PUT",
        body: changes,
      }),
      invalidatesTags: [{ type: "WorkSchedule", id: "LIST" }, { type: "WorkSchedule", id: "MINE" }],
    }),
    getMyWorkSchedules: builder.query<ResourceResponse<WorkSchedule[]>, void>({
      query: () => "v1/work-schedules/mine",
      providesTags: [{ type: "WorkSchedule", id: "MINE" }],
    }),
    createWorkSchedule: builder.mutation<WorkSchedule, WorkScheduleInput>({
      query: (body) => ({
        url: "v1/admin/work-schedules",
        method: "POST",
        body,
      }),
      transformResponse: (response: ResourceResponse<WorkSchedule>) =>
        response.data,
      invalidatesTags: [{ type: "WorkSchedule", id: "LIST" }],
    }),
    updateWorkSchedule: builder.mutation<
      WorkSchedule,
      { uuid: string; changes: Partial<WorkScheduleInput> }
    >({
      query: ({ uuid, changes }) => ({
        url: `v1/admin/work-schedules/${encodeURIComponent(uuid)}`,
        method: "PATCH",
        body: changes,
      }),
      transformResponse: (response: ResourceResponse<WorkSchedule>) =>
        response.data,
      invalidatesTags: (_result, _error, { uuid }) => [
        { type: "WorkSchedule", id: uuid },
        { type: "WorkSchedule", id: "LIST" },
      ],
    }),
    deleteWorkSchedule: builder.mutation<void, string>({
      query: (uuid) => ({
        url: `v1/admin/work-schedules/${encodeURIComponent(uuid)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, uuid) => [
        { type: "WorkSchedule", id: uuid },
        { type: "WorkSchedule", id: "LIST" },
      ],
    }),
    getAdminAttendances: builder.query<
      PaginatedResponse<Attendance>,
      AdminAttendanceFilters
    >({
      query: ({ page = 1, ...filters }) => ({
        url: "v1/admin/attendances",
        params: { page, ...filters },
      }),
      providesTags: [{ type: "Attendance", id: "LIST" }],
    }),
    getMyAttendances: builder.query<PaginatedResponse<Attendance>, number>({
      query: (page) => ({
        url: "v1/attendance",
        params: pageParams(page),
      }),
      providesTags: [{ type: "Attendance", id: "MINE" }],
    }),
    getDailyTasks: builder.query<ResourceResponse<DailyTask[]>, string>({
      query: (date) => ({
        url: "v1/daily-tasks",
        params: { date },
      }),
      providesTags: [{ type: "DailyTask", id: "LIST" }],
    }),
    getDailyTasksRange: builder.query<ResourceResponse<DailyTask[]>, { from: string; to: string }>({
      query: (params) => ({ url: "v1/daily-tasks/range", params }),
      providesTags: [{ type: "DailyTask", id: "LIST" }],
    }),
    createDailyTask: builder.mutation<DailyTask, DailyTaskInput>({
      query: (body) => ({
        url: "v1/daily-tasks",
        method: "POST",
        body,
      }),
      transformResponse: (response: ResourceResponse<DailyTask>) =>
        response.data,
      invalidatesTags: [{ type: "DailyTask", id: "LIST" }],
    }),
    updateDailyTask: builder.mutation<
      DailyTask,
      { uuid: string; completed: boolean }
    >({
      query: ({ uuid, completed }) => ({
        url: `v1/daily-tasks/${encodeURIComponent(uuid)}`,
        method: "PATCH",
        body: { completed },
      }),
      transformResponse: (response: ResourceResponse<DailyTask>) =>
        response.data,
      invalidatesTags: [{ type: "DailyTask", id: "LIST" }],
    }),
    deleteDailyTask: builder.mutation<{ message: string }, string>({
      query: (uuid) => ({
        url: `v1/daily-tasks/${encodeURIComponent(uuid)}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "DailyTask", id: "LIST" }],
    }),
    getAdminAssignedTasks: builder.query<PaginatedResponse<AssignedTask>, AssignedTaskFilters>({
      query: ({ page, ...filters }) => ({ url: "v1/admin/assigned-tasks", params: { page, ...filters } }),
      providesTags: [{ type: "AssignedTask", id: "ADMIN_LIST" }],
    }),
    assignEmployeeTask: builder.mutation<AssignedTask, AssignedTaskInput>({
      query: (body) => ({ url: "v1/admin/assigned-tasks", method: "POST", body }),
      transformResponse: (response: ResourceResponse<AssignedTask>) => response.data,
      invalidatesTags: [{ type: "AssignedTask", id: "ADMIN_LIST" }, { type: "AssignedTask", id: "MINE" }],
    }),
    getMyAssignedTasks: builder.query<ResourceResponse<AssignedTask[]>, void>({
      query: () => "v1/employee/assigned-tasks",
      providesTags: [{ type: "AssignedTask", id: "MINE" }],
    }),
    getMySkills: builder.query<ResourceResponse<string[]>, void>({
      query: () => "v1/employee/skills",
      providesTags: [{ type: "EmployeeSkills", id: "MINE" }],
    }),
    updateMySkills: builder.mutation<ResourceResponse<string[]>, string[]>({
      query: (skills) => ({ url: "v1/employee/skills", method: "PUT", body: { skills } }),
      invalidatesTags: [{ type: "EmployeeSkills", id: "MINE" }],
    }),
    getMissionSuggestions: builder.mutation<ResourceResponse<MissionSuggestion[]>, { skills: string[]; date?: string }>({
      query: (body) => ({ url: "v1/admin/mission-suggestions", method: "POST", body }),
    }),
    updateAssignedTask: builder.mutation<AssignedTask, { uuid: string; completed: boolean }>({
      query: ({ uuid, completed }) => ({ url: `v1/employee/assigned-tasks/${encodeURIComponent(uuid)}`, method: "PATCH", body: { completed } }),
      transformResponse: (response: ResourceResponse<AssignedTask>) => response.data,
      invalidatesTags: [{ type: "AssignedTask", id: "MINE" }, { type: "AssignedTask", id: "ADMIN_LIST" }],
    }),
    sendEmployeeMessage: builder.mutation<EmployeeMessage, EmployeeMessageInput>({
      query: (body) => ({ url: "v1/admin/employee-messages", method: "POST", body }),
      transformResponse: (response: ResourceResponse<EmployeeMessage>) => response.data,
      invalidatesTags: [{ type: "EmployeeMessage", id: "MINE" }],
    }),
    getMyEmployeeMessages: builder.query<ResourceResponse<EmployeeMessage[]>, void>({
      query: () => "v1/employee/messages",
      providesTags: [{ type: "EmployeeMessage", id: "MINE" }],
    }),
    markEmployeeMessageRead: builder.mutation<EmployeeMessage, string>({
      query: (uuid) => ({ url: `v1/employee/messages/${encodeURIComponent(uuid)}/read`, method: "PATCH" }),
      transformResponse: (response: ResourceResponse<EmployeeMessage>) => response.data,
      invalidatesTags: [{ type: "EmployeeMessage", id: "MINE" }],
    }),
    getMyLeaveRequests: builder.query<PaginatedResponse<LeaveRequest>, number>({
      query: (page) => ({
        url: "v1/leave-requests",
        params: pageParams(page),
      }),
      providesTags: [{ type: "LeaveRequest", id: "MINE" }],
    }),
    createLeaveRequest: builder.mutation<LeaveRequest, LeaveRequestInput>({
      query: (body) => ({
        url: "v1/leave-requests",
        method: "POST",
        body,
      }),
      transformResponse: (response: ResourceResponse<LeaveRequest>) =>
        response.data,
      invalidatesTags: [
        { type: "LeaveRequest", id: "MINE" },
        { type: "LeaveRequest", id: "LIST" },
        { type: "Notification", id: "LIST" },
        { type: "HrCalendar", id: "RANGE" },
      ],
    }),
    getAdminLeaveRequests: builder.query<
      PaginatedResponse<LeaveRequest>,
      LeaveRequestFilters
    >({
      query: ({ page, ...filters }) => ({
        url: "v1/admin/leave-requests",
        params: { page, ...filters },
      }),
      providesTags: [{ type: "LeaveRequest", id: "LIST" }],
    }),
    reviewLeaveRequest: builder.mutation<
      LeaveRequest,
      { uuid: string; status: Extract<LeaveRequest["status"], "approved" | "rejected">; admin_comment?: string }
    >({
      query: ({ uuid, ...body }) => ({
        url: `v1/admin/leave-requests/${encodeURIComponent(uuid)}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: ResourceResponse<LeaveRequest>) =>
        response.data,
      invalidatesTags: [
        { type: "LeaveRequest", id: "LIST" },
        { type: "LeaveRequest", id: "MINE" },
        { type: "Notification", id: "LIST" },
        { type: "Report", id: "LIST" },
        { type: "HrCalendar", id: "RANGE" },
      ],
    }),
    getAttendanceReportFilters: builder.query<
      AttendanceReportFilterOptions,
      void
    >({
      query: () => "v1/admin/reports/filters",
      transformResponse: (
        response: ResourceResponse<AttendanceReportFilterOptions>,
      ) => response.data,
    }),
    getAttendanceReport: builder.query<
      AttendanceReport,
      AttendanceReportFilters
    >({
      query: (filters) => ({
        url: "v1/admin/reports/attendance",
        params: filters,
      }),
      transformResponse: (response: ResourceResponse<AttendanceReport>) =>
        response.data,
      providesTags: [{ type: "Report", id: "LIST" }],
    }),
    getNotifications: builder.query<
      PaginatedResponse<AdminNotification>,
      NotificationFilters
    >({
      query: ({ page, ...filters }) => ({
        url: "v1/notifications",
        params: { page, ...filters },
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map(({ id }) => ({
                type: "Notification" as const,
                id,
              })),
              { type: "Notification", id: "LIST" },
            ]
          : [{ type: "Notification", id: "LIST" }],
    }),
    markNotificationRead: builder.mutation<
      { message: string },
      string
    >({
      query: (id) => ({
        url: `v1/notifications/${encodeURIComponent(id)}/read`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Notification", id },
        { type: "Notification", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useDeleteDepartmentMutation,
  useGetEmployeesQuery,
  useGetHrUsersQuery,
  useGetHrAuditLogsQuery,
  useGetHrCalendarQuery,
  useGetEmployeeLifecycleTasksQuery,
  useGetMyEmployeeHrRequestsQuery,
  useCreateEmployeeHrRequestMutation,
  useGetAdminEmployeeHrRequestsQuery,
  useReviewEmployeeHrRequestMutation,
  useCreateEmployeeLifecycleTaskMutation,
  useUpdateEmployeeLifecycleTaskMutation,
  useDeleteEmployeeLifecycleTaskMutation,
  useGetEmployeeQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeactivateEmployeeMutation,
  useActivateEmployeeMutation,
  useSetEmployeeRoleMutation,
  useIssueEmployeeBadgeMutation,
  useRevokeEmployeeBadgeMutation,
  useGetWorkSitesQuery,
  useCreateWorkSiteMutation,
  useUpdateWorkSiteMutation,
  useDeleteWorkSiteMutation,
  useIssueSiteKioskMutation,
  useRevokeSiteKioskMutation,
  useGetWorkSchedulesQuery,
  useGetWorkSchedulePlansQuery,
  useUpdateWorkSchedulePlanMutation,
  useGetScheduleTemplatesQuery,
  useCreateScheduleTemplateMutation,
  useUpdateScheduleTemplateMutation,
  useDeleteScheduleTemplateMutation,
  useApplyScheduleTemplateMutation,
  useGetPayrollEstimateQuery,
  useGetPayrollPaymentsQuery,
  useGeneratePayrollPaymentsMutation,
  useDelayPayrollPaymentMutation,
  useApprovePayrollPaymentMutation,
  useMarkPayrollPaymentPaidMutation,
  useGetMyPayrollPaymentsQuery,
  useGetEmployeeCompensationQuery,
  useSetEmployeeCompensationMutation,
  useGetMyWorkSchedulesQuery,
  useCreateWorkScheduleMutation,
  useUpdateWorkScheduleMutation,
  useDeleteWorkScheduleMutation,
  useGetAdminAttendancesQuery,
  useGetMyAttendancesQuery,
  useGetDailyTasksQuery,
  useGetDailyTasksRangeQuery,
  useCreateDailyTaskMutation,
  useUpdateDailyTaskMutation,
  useDeleteDailyTaskMutation,
  useGetAdminAssignedTasksQuery,
  useAssignEmployeeTaskMutation,
  useGetMyAssignedTasksQuery,
  useGetMySkillsQuery,
  useUpdateMySkillsMutation,
  useGetMissionSuggestionsMutation,
  useUpdateAssignedTaskMutation,
  useSendEmployeeMessageMutation,
  useGetMyEmployeeMessagesQuery,
  useMarkEmployeeMessageReadMutation,
  useGetMyLeaveRequestsQuery,
  useCreateLeaveRequestMutation,
  useGetAdminLeaveRequestsQuery,
  useReviewLeaveRequestMutation,
  useGetAttendanceReportFiltersQuery,
  useGetAttendanceReportQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useChangePasswordMutation,
  useUpdateMyProfileMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  useResendEmailVerificationMutation,
} = adminApi;
