import type { AuthUser } from "@/types/auth";

export type Employee = AuthUser;

export interface WorkSite {
  uuid: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  radius_meters: number;
  timezone: string;
  is_active: boolean;
  schedules_count?: number;
}

export interface Department {
  uuid: string;
  name: string;
  description: string | null;
  is_active: boolean;
  employees_count?: number;
}

export interface DepartmentInput {
  name: string;
  description?: string | null;
  is_active?: boolean;
}

export interface WorkScheduleTemplate {
  uuid: string;
  name: string;
  description: string | null;
  work_site_id: string;
  work_site?: { uuid: string; name: string };
  weekdays: number[];
  start_time: string;
  end_time: string;
  grace_period_minutes: number;
  is_active: boolean;
}

export interface WorkScheduleTemplateInput {
  name: string;
  description?: string | null;
  work_site_id: string;
  weekdays: number[];
  start_time: string;
  end_time: string;
  grace_period_minutes: number;
  is_active?: boolean;
}

export interface EmployeeLifecycleTask {
  uuid: string;
  employee_id: string;
  phase: "onboarding" | "offboarding";
  title: string;
  completed_at: string | null;
  completed_by: string | null;
  completed_by_name?: string | null;
  created_at: string | null;
}

export interface HrAuditLog {
  uuid: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string;
  actor?: { uuid: string | null; name: string } | null;
  employee?: { uuid: string | null; name: string } | null;
}

export interface HrCalendarEvent {
  id: string;
  kind: "leave" | "hire";
  title: string;
  start_date: string;
  end_date: string;
  status: "pending" | "approved" | null;
  employee_id: string;
  employee_name: string;
  job_title: string | null;
}

export interface PayrollEstimateRow {
  employee_id: string;
  employee_name: string;
  department: string | null;
  monthly_gross: string | null;
  currency: string | null;
  net_amount: null;
  calculation_status: "gross_only" | "missing_compensation";
  note: string;
}

export interface PayrollEstimate {
  period: { month: string; from: string; to: string };
  mode: "fixed_monthly_gross_no_deductions";
  employees: PayrollEstimateRow[];
  summary: { employees_count: number; with_compensation: number };
}

export interface PayrollPayment {
  uuid: string;
  employee_id: string;
  created_by?: string | null;
  created_by_name?: string | null;
  approved_by?: string | null;
  approved_by_name?: string | null;
  approval_status: "pending" | "approved";
  approved_at: string | null;
  employee?: { uuid: string; name: string; last_name: string; department: string | null };
  period: string;
  amount: string;
  currency: string;
  scheduled_on: string;
  expected_on: string;
  status: "scheduled" | "delayed" | "paid";
  employee_message: string | null;
  internal_reason?: string | null;
  delay_notified_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface PayrollPaymentFilters {
  month: string;
  department_id?: string;
  status?: PayrollPayment["status"];
}

export interface PayrollPaymentRunInput {
  month: string;
  scheduled_on: string;
}

export interface PayrollPaymentRunResult {
  month: string;
  scheduled_on: string;
  created: number;
  already_existing: number;
  missing_salary: number;
}

export interface PayrollDelayInput {
  uuid: string;
  expected_on: string;
  employee_message: string;
  internal_reason: string;
}

export interface AdminPersonSummary {
  uuid: string;
  name: string;
  last_name?: string | null;
  email?: string;
  role?: "admin" | "hr" | "employee";
}

export interface WorkSchedule {
  uuid: string;
  user_id: string;
  work_site_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  grace_period_minutes: number;
  is_active: boolean;
  user?: AdminPersonSummary;
  work_site?: Pick<WorkSite, "uuid" | "name" | "address" | "timezone">;
}

export interface WorkSchedulePlan {
  uuid: string;
  name: string;
  last_name: string;
  work_schedules: WorkSchedule[];
}

export interface WorkSchedulePlanInput {
  work_site_id: string;
  weekdays: number[];
  start_time: string;
  end_time: string;
  grace_period_minutes: number;
}

export interface WorkSchedulePlanFilters {
  page: number;
  search?: string;
  work_site_id?: string;
  weekday?: number;
}

export interface EmployeeFilters {
  page: number;
  search?: string;
  status?: "active" | "inactive";
  department_id?: string;
}

export interface WorkSiteFilters {
  page: number;
  search?: string;
  status?: "active" | "inactive";
}

export interface NotificationFilters {
  page: number;
  status?: "read" | "unread";
  type?: string;
}

export interface Attendance {
  uuid: string;
  user_id: string;
  work_site_id: string;
  work_schedule_id: string;
  attendance_date: string;
  checked_in_at: string | null;
  is_late: boolean;
  checked_out_at: string | null;
  check_in_location: {
    latitude: number | null;
    longitude: number | null;
    distance_meters: number | null;
  };
  check_out_location: {
    latitude: number | null;
    longitude: number | null;
    distance_meters: number | null;
  };
  user?: AdminPersonSummary;
  work_site?: Pick<WorkSite, "uuid" | "name">;
  work_schedule?: Pick<
    WorkSchedule,
    "uuid" | "weekday" | "start_time" | "end_time"
  >;
}

export interface AdminNotification {
  id: string;
  type: string;
  data: {
    type?: string;
    employee_id?: string;
    employee_name?: string;
    work_site?: string;
    attendance_date?: string;
    notified_at?: string;
    message?: string;
    [key: string]: unknown;
  };
  read_at: string | null;
  created_at: string;
}

export type LeaveRequestType =
  | "paid_leave"
  | "sick_leave"
  | "unpaid_leave"
  | "unjustified_absence";

export type LeaveRequestStatus = "pending" | "approved" | "rejected";

export interface LeaveRequest {
  uuid: string;
  user_id: string;
  type: LeaveRequestType;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: LeaveRequestStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  admin_comment: string | null;
  user?: AdminPersonSummary;
}

export interface LeaveRequestInput {
  type: LeaveRequestType;
  start_date: string;
  end_date: string;
  reason?: string;
}

export interface DailyTask {
  uuid: string;
  user_id: string;
  task_date: string;
  title: string;
  description: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string | null;
}

export interface DailyTaskInput {
  task_date: string;
  title: string;
  description?: string;
}

export interface AssignedTask {
  uuid: string;
  employee_id: string;
  assigned_by: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  employee?: AdminPersonSummary;
  assigner?: AdminPersonSummary;
}

export interface EmployeeMessage {
  uuid: string;
  employee_id: string;
  sent_by: string | null;
  subject: string;
  body: string;
  read_at: string | null;
  created_at: string;
  sender?: AdminPersonSummary;
}

export interface AssignedTaskInput {
  employee_id: string;
  title: string;
  description?: string;
  due_date?: string;
}

export interface MissionSuggestion {
  uuid: string;
  name: string;
  last_name: string;
  job_title: string | null;
  skills: string[];
  matching_skills: string[];
  match_score: number;
  open_missions_count: number;
  on_leave: boolean;
}

export interface NotificationPreferences {
  missingAttendance: boolean;
  lateArrivals: boolean;
  leaveRequests: boolean;
  birthdayGreetings: boolean;
  salaryUpdates: boolean;
  hrRequests: boolean;
}

export type EmployeeHrRequestType = "resignation" | "salary_increase" | "other";
export type EmployeeHrRequestStatus = "pending" | "approved" | "rejected";

export interface EmployeeHrRequest {
  uuid: string;
  employee_id: string;
  employee?: { uuid: string; name: string; last_name: string; email: string; department: string | null };
  type: EmployeeHrRequestType;
  reason: string;
  requested_effective_date: string | null;
  requested_monthly_amount: string | null;
  status: EmployeeHrRequestStatus;
  review_response: string | null;
  approved_monthly_amount: string | null;
  approved_effective_date: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface EmployeeHrRequestInput {
  type: EmployeeHrRequestType;
  reason: string;
  requested_effective_date?: string;
  requested_monthly_amount?: number;
}

export interface EmployeeHrRequestFilters {
  page: number;
  status?: EmployeeHrRequestStatus;
  type?: EmployeeHrRequestType;
  search?: string;
}

export interface EmployeeHrRequestReviewInput {
  uuid: string;
  status: "approved" | "rejected";
  review_response: string;
  approved_monthly_amount?: number;
  approved_effective_date?: string;
}

export interface EmployeeMessageInput {
  employee_id: string;
  subject: string;
  body: string;
}

export interface LeaveRequestFilters {
  page: number;
  status?: LeaveRequestStatus;
  type?: LeaveRequestType;
  user_id?: string;
  from?: string;
  to?: string;
  search?: string;
}

export interface AssignedTaskFilters {
  page: number;
  search?: string;
  employee_id?: string;
  status?: "in_progress" | "completed";
}

export interface AdminAttendanceFilters extends AttendanceFilters {
  work_site_id?: string;
}

export interface AttendanceReportFilters {
  from: string;
  to: string;
  user_id?: string;
  work_site_id?: string;
  department_id?: string;
}

export interface AttendanceReportEmployee {
  employee_uuid: string;
  employee_name: string;
  sites: string[];
  attendance_count: number;
  worked_minutes: number;
  late_arrivals: number;
  late_minutes: number;
  absence_alerts: number;
  paid_leave_requests: number;
  sick_leave_requests: number;
  unpaid_leave_requests: number;
  unjustified_absence_requests: number;
}

export interface AttendanceReport {
  period: {
    from: string;
    to: string;
  };
  summary: {
    employees_count: number;
    attendance_count: number;
    worked_minutes: number;
    late_arrivals: number;
    late_minutes: number;
    absence_alerts: number;
    approved_leave_requests: number;
  };
  employees: AttendanceReportEmployee[];
}

export interface AttendanceReportFilterOptions {
  employees: Array<AdminPersonSummary & { is_active: boolean }>;
  work_sites: Array<Pick<WorkSite, "uuid" | "name"> & { is_active: boolean }>;
  departments: Array<{ uuid: string; name: string }>;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: PaginationMeta;
}

export interface ResourceResponse<T> {
  data: T;
}

export interface EmployeeInput {
  name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  birth_date: string;
  work_site_id: string;
  department_id?: string | null;
}

export interface EmployeeCreationResponse extends ResourceResponse<Employee> {
  message: string;
  badge_qr_payload: string;
}

export interface CreatedEmployee {
  employee: Employee;
  badgeQrPayload: string;
}

export interface ChangePasswordInput {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export interface WorkSiteInput {
  name: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  radius_meters?: number;
  timezone: string;
  is_active?: boolean;
}

export interface WorkScheduleInput {
  user_id: string;
  work_site_id: string;
  weekday: number;
  is_active?: boolean;
}

export interface AttendanceFilters {
  page?: number;
  user_id?: string;
  date?: string;
  from?: string;
  to?: string;
}

export interface IssuedCredential {
  message: string;
  badge_qr_payload?: string;
  kiosk_token?: string;
}
