"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ClipboardCheck,
  Circle,
  Clock3,
  ListTodo,
  Mail,
  LockKeyhole,
  Plus,
  Send,
  Trash2,
  UserRound,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmployeeSkillsCard } from "@/components/employee-skills-card";
import { EmployeeProfileForm } from "@/components/employee-profile-form";
import { NotificationPreferencesCard } from "@/components/notification-preferences-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAppSelector } from "@/hooks/redux";
import { getQueryErrorMessage } from "@/lib/query-error";
import {
  useChangePasswordMutation,
  useCreateDailyTaskMutation,
  useCreateLeaveRequestMutation,
  useDeleteDailyTaskMutation,
  useGetDailyTasksQuery,
  useGetMyAssignedTasksQuery,
  useUpdateAssignedTaskMutation,
  useGetMyEmployeeMessagesQuery,
  useMarkEmployeeMessageReadMutation,
  useGetMyAttendancesQuery,
  useGetMyWorkSchedulesQuery,
  useGetMyLeaveRequestsQuery,
  useUpdateDailyTaskMutation,
} from "@/services/admin-api";
import {
  employeePasswordSchema,
  type EmployeePasswordFormValues,
} from "@/schemas/employee-password.schema";
import type {
  Attendance,
  DailyTask,
  AssignedTask,
  LeaveRequest,
  LeaveRequestType,
} from "@/types/admin";

const leaveTypeLabels: Record<LeaveRequestType, string> = {
  paid_leave: "Congé payé",
  sick_leave: "Absence maladie",
  unpaid_leave: "Congé sans solde",
  unjustified_absence: "Absence injustifiée",
};

const leaveStatusLabels: Record<LeaveRequest["status"], string> = {
  pending: "En attente",
  approved: "Approuvée",
  rejected: "Refusée",
};

const leaveStatusVariants = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
} as const;

const sectionTitles = {
  overview: "Tableau de bord",
  tasks: "Ma journée",
  attendance: "Mes pointages",
  leaves: "Congés et absences",
  profile: "Mon compte",
  messages: "Messages privés",
} as const;

type EmployeeDashboardSectionId = keyof typeof sectionTitles;

function isLeaveRequestType(value: string): value is LeaveRequestType {
  return Object.hasOwn(leaveTypeLabels, value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDueDate(value: string | null) {
  const datePart = value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];

  if (!datePart) {
    return "Échéance non disponible";
  }

  const date = new Date(`${datePart}T12:00:00Z`);

  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== datePart
  ) {
    return "Échéance non disponible";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function attendanceTime(attendance: Attendance) {
  return attendance.checked_in_at
    ? formatDate(attendance.checked_in_at)
    : attendance.attendance_date;
}

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function EmployeeDashboardSection({
  section,
}: {
  section: EmployeeDashboardSectionId;
}) {
  const user = useAppSelector((state) => state.auth.user);
  const {
    data: attendancePage,
    error: attendanceError,
    isLoading: isLoadingAttendance,
  } = useGetMyAttendancesQuery(1);
  const {
    data: leaveRequests,
    isLoading: isLoadingLeaveRequests,
    error: leaveRequestsError,
  } = useGetMyLeaveRequestsQuery(1);
  const { data: workSchedulesResponse } = useGetMyWorkSchedulesQuery();
  const today = localDateString(new Date());
  const {
    data: dailyTasksResponse,
    isLoading: isLoadingDailyTasks,
    error: dailyTasksError,
  } = useGetDailyTasksQuery(today);
  const [createDailyTask, { isLoading: isCreatingDailyTask }] =
    useCreateDailyTaskMutation();
  const [updateDailyTask, { isLoading: isUpdatingDailyTask }] =
    useUpdateDailyTaskMutation();
  const [deleteDailyTask, { isLoading: isDeletingDailyTask }] =
    useDeleteDailyTaskMutation();
  const { data: assignedTasksResponse, isLoading: isLoadingAssignedTasks } =
    useGetMyAssignedTasksQuery();
  const [updateAssignedTask, { isLoading: isUpdatingAssignedTask }] =
    useUpdateAssignedTaskMutation();
  const {
    data: employeeMessagesResponse,
    isLoading: isLoadingEmployeeMessages,
    error: employeeMessagesError,
  } = useGetMyEmployeeMessagesQuery();
  const [markEmployeeMessageRead] = useMarkEmployeeMessageReadMutation();
  const [createLeaveRequest, { isLoading: isSubmittingLeaveRequest }] =
    useCreateLeaveRequestMutation();
  const [changePassword, { isLoading: isChangingPassword }] =
    useChangePasswordMutation();
  const [leaveType, setLeaveType] = useState<LeaveRequestType>("paid_leave");
  const [leaveStartDate, setLeaveStartDate] = useState("");
  const [leaveEndDate, setLeaveEndDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeePasswordFormValues>({
    resolver: zodResolver(employeePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onBlur",
  });
  const displayName = `${user?.name ?? ""} ${user?.last_name ?? ""}`.trim();
  const initials =
    `${user?.name?.trim().charAt(0) ?? ""}${user?.last_name?.trim().charAt(0) ?? ""}`.toUpperCase();
  const dailyTasks = dailyTasksResponse?.data ?? [];
  const completedTasks = dailyTasks.filter((task) => task.completed).length;
  const taskProgress =
    dailyTasks.length > 0
      ? Math.round((completedTasks / dailyTasks.length) * 100)
      : 0;
  const todayAttendance = attendancePage?.data.find(
    (attendance) => attendance.attendance_date === today,
  );
  const pendingLeaveCount =
    leaveRequests?.data.filter((request) => request.status === "pending")
      .length ?? 0;
  const openTasks = dailyTasks.filter((task) => !task.completed);
  const latestLeaveRequest = leaveRequests?.data[0];
  const assignedTasks = assignedTasksResponse?.data ?? [];
  const employeeMessages = employeeMessagesResponse?.data ?? [];
  const myWorkSchedules = workSchedulesResponse?.data ?? [];
  const weekdayShortNames = ["", "Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam.", "Dim."];
  const scheduledDaysLabel = myWorkSchedules.length
    ? [...new Set(myWorkSchedules.map((schedule) => weekdayShortNames[schedule.weekday] ?? ""))].join(", ")
    : "Aucun jour prévu";
  const scheduledHoursLabel = [...new Set(myWorkSchedules.map((schedule) => `${schedule.start_time.slice(0, 5)} – ${schedule.end_time.slice(0, 5)}`))].join(" · ");

  async function handleDailyTaskSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTaskTitle.trim();
    const description = newTaskDescription.trim();

    if (!title) {
      return;
    }

    try {
      await createDailyTask({
        task_date: today,
        title,
        ...(description ? { description } : {}),
      }).unwrap();
      setNewTaskTitle("");
      setNewTaskDescription("");
      toast.success("Tâche ajoutée à votre journée.");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible d’ajouter cette tâche."),
      );
    }
  }

  async function handleDailyTaskToggle(task: DailyTask) {
    try {
      await updateDailyTask({
        uuid: task.uuid,
        completed: !task.completed,
      }).unwrap();
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible de modifier cette tâche."),
      );
    }
  }

  async function handleDailyTaskDelete(task: DailyTask) {
    try {
      await deleteDailyTask(task.uuid).unwrap();
      toast.success("Tâche supprimée.");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible de supprimer cette tâche."),
      );
    }
  }

  async function handleAssignedTaskToggle(task: AssignedTask) {
    try {
      await updateAssignedTask({
        uuid: task.uuid,
        completed: !task.completed_at,
      }).unwrap();
      toast.success(
        task.completed_at ? "Mission rouverte." : "Mission terminée.",
      );
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible de mettre à jour la mission."),
      );
    }
  }

  async function handlePasswordChange(values: EmployeePasswordFormValues) {
    setPasswordMessage("");
    setPasswordError(false);

    try {
      const result = await changePassword({
        current_password: values.currentPassword,
        password: values.newPassword,
        password_confirmation: values.confirmPassword,
      }).unwrap();
      setPasswordMessage(result.message);
      reset();
    } catch (error) {
      setPasswordError(true);
      setPasswordMessage(
        getQueryErrorMessage(error, "Impossible de modifier le mot de passe."),
      );
    }
  }

  async function handleLeaveRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await createLeaveRequest({
        type: leaveType,
        start_date: leaveStartDate,
        end_date: leaveEndDate,
        ...(leaveReason.trim() ? { reason: leaveReason.trim() } : {}),
      }).unwrap();
      toast.success("Votre demande a été envoyée à l’administration.");
      setLeaveStartDate("");
      setLeaveEndDate("");
      setLeaveReason("");
    } catch (error) {
      toast.error(
        getQueryErrorMessage(error, "Impossible d’envoyer la demande."),
      );
    }
  }

  return (
    <main className="min-h-[calc(100svh-4rem)] bg-muted/40 px-4 py-8 md:px-6">
      <div className="w-full space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Retour au pointage
            </Link>
            <p className="text-sm font-medium text-primary">Espace employé</p>
            <h1 className="text-2xl font-bold tracking-tight">
              {section === "overview"
                ? `Bienvenue ${user?.name ?? ""}`
                : sectionTitles[section]}
            </h1>
          </div>
        </header>

        {section === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Progression des tâches</CardDescription>
                  <CardTitle className="text-2xl">
                    {completedTasks}/{dailyTasks.length}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div
                    role="progressbar"
                    aria-label="Progression des tâches du jour"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={taskProgress}
                    className="h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${taskProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {taskProgress}% accompli aujourd’hui
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Pointage du jour</CardDescription>
                  <CardTitle className="text-base">
                    {todayAttendance?.checked_out_at
                      ? "Journée terminée"
                      : todayAttendance?.checked_in_at
                        ? "Présence enregistrée"
                        : "Pas encore pointé"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    {todayAttendance?.checked_in_at
                      ? `Arrivée à ${new Intl.DateTimeFormat("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(todayAttendance.checked_in_at))}`
                      : "Votre pointage d’arrivée apparaîtra ici."}
                  </p>
                  {todayAttendance?.is_late && (
                    <Badge variant="warning">Arrivée en retard</Badge>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Demandes en attente</CardDescription>
                  <CardTitle className="text-2xl">
                    {pendingLeaveCount}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {latestLeaveRequest
                      ? `Dernière demande : ${leaveTypeLabels[latestLeaveRequest.type]}`
                      : "Aucune demande envoyée."}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Mes jours de travail</CardDescription>
                  <CardTitle className="text-base">{scheduledDaysLabel}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {scheduledHoursLabel ? `${scheduledHoursLabel} · marge de 15 min` : "Votre planning n’est pas encore configuré."}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Missions confiées</CardTitle>
                  <CardDescription>
                    {assignedTasks.filter((task) => !task.completed_at).length}{" "}
                    mission(s) à terminer
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    render={<Link href="/employee/dashboard/tasks" />}
                  >
                    <ClipboardCheck aria-hidden="true" />
                    Voir mes missions
                  </Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Messages privés</CardTitle>
                  <CardDescription>
                    {
                      employeeMessages.filter((message) => !message.read_at)
                        .length
                    }{" "}
                    message(s) non lu(s)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    render={<Link href="/employee/dashboard/messages" />}
                  >
                    <Mail aria-hidden="true" />
                    Ouvrir mes messages
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3">
                  <div>
                    <CardTitle>À faire aujourd’hui</CardTitle>
                    <CardDescription>
                      {openTasks.length
                        ? `${openTasks.length} tâche${openTasks.length === 1 ? "" : "s"} restante${openTasks.length === 1 ? "" : "s"}.`
                        : "Toutes vos tâches sont terminées."}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    render={<Link href="/employee/dashboard/tasks" />}
                  >
                    <ListTodo aria-hidden="true" />
                    Toutes les tâches
                  </Button>
                </CardHeader>
                <CardContent>
                  {openTasks.length ? (
                    <ul className="space-y-3">
                      {openTasks.slice(0, 4).map((task) => (
                        <li key={task.uuid} className="rounded-lg border p-3">
                          <p className="text-sm font-medium">{task.title}</p>
                          {task.description && (
                            <p className="mt-1 text-sm text-muted-foreground">
                              {task.description}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                      Ajoutez une tâche ou profitez de votre journée.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Accès rapides</CardTitle>
                  <CardDescription>
                    Les actions utiles de votre espace.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-start gap-2">
                  <Button render={<Link href="/" />}>
                    <ClipboardCheck aria-hidden="true" />
                    Pointer ma présence
                  </Button>
                  <Button
                    variant="outline"
                    render={<Link href="/employee/dashboard/tasks" />}
                  >
                    <ListTodo aria-hidden="true" />
                    Organiser ma journée
                  </Button>
                  <Button
                    variant="outline"
                    render={<Link href="/employee/dashboard/leaves" />}
                  >
                    <CalendarDays aria-hidden="true" />
                    Faire une demande
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {section === "profile" && (
          <>
          <Card id="employee-profile" className="scroll-mt-20">
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
              <Avatar size="lg" className="bg-primary text-primary-foreground">
                <AvatarImage src={user?.photo_url ?? undefined} alt={displayName} />
                <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <CardTitle>{displayName}</CardTitle>
                <CardDescription>{user?.email}</CardDescription>
                <p className="mt-1 text-sm text-muted-foreground">{user?.job_title || "Poste non renseigné"}{user?.department?.name ? ` · ${user.department.name}` : ""}</p>
                {user?.hired_at && <p className="mt-1 text-xs text-muted-foreground">Employé depuis le {formatDueDate(user.hired_at)}</p>}
              </div>
            </CardHeader>
          </Card>
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Informations personnelles</CardTitle>
              <CardDescription>Gardez vos coordonnées à jour. Votre adresse e-mail et les informations professionnelles sont gérées par l’administration.</CardDescription>
            </CardHeader>
            <CardContent><EmployeeProfileForm /></CardContent>
          </Card>
          <EmployeeSkillsCard />
          <NotificationPreferencesCard />
          </>
        )}

        {section === "tasks" && (
          <>
            <Card id="assigned-tasks" className="scroll-mt-20">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ClipboardCheck
                    className="size-5 text-primary"
                    aria-hidden="true"
                  />
                  <CardTitle>Missions de l’administration</CardTitle>
                </div>
                <CardDescription>
                  Les missions qui vous sont confiées apparaissent ici.
                  Cochez-les lorsqu’elles sont réalisées.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingAssignedTasks ? (
                  <p className="text-sm text-muted-foreground">
                    Chargement des missions…
                  </p>
                ) : assignedTasks.length ? (
                  <ul className="divide-y rounded-lg border">
                    {assignedTasks.map((task) => (
                      <li
                        key={task.uuid}
                        className="flex items-start gap-3 px-4 py-3"
                      >
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={
                            task.completed_at
                              ? `Rouvrir ${task.title}`
                              : `Terminer ${task.title}`
                          }
                          disabled={isUpdatingAssignedTask}
                          onClick={() => void handleAssignedTaskToggle(task)}
                        >
                          {task.completed_at ? (
                            <Check className="text-status-success" />
                          ) : (
                            <Circle />
                          )}
                        </Button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-medium ${task.completed_at ? "text-muted-foreground line-through" : ""}`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                              {task.description}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {task.due_date
                              ? `Échéance : ${formatDueDate(task.due_date)}`
                              : "Aucune échéance"}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
                    Aucune mission ne vous a encore été confiée.
                  </p>
                )}
              </CardContent>
            </Card>
            <Card id="daily-tasks" className="scroll-mt-20">
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ListTodo
                        className="size-5 text-primary"
                        aria-hidden="true"
                      />
                      <CardTitle>Ma journée</CardTitle>
                    </div>
                    <CardDescription>
                      Organisez vos tâches et suivez votre avancement.
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      dailyTasks.length > 0 && taskProgress === 100
                        ? "success"
                        : "secondary"
                    }
                  >
                    {completedTasks}/{dailyTasks.length} terminée
                    {dailyTasks.length === 1 ? "" : "s"}
                  </Badge>
                </div>
                <div className="space-y-2 pt-2">
                  <div
                    role="progressbar"
                    aria-label="Progression des tâches du jour"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={taskProgress}
                    className="h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${taskProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "full",
                    }).format(new Date(`${today}T12:00:00`))}
                    {" · "}
                    {taskProgress}% accompli
                  </p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <form className="space-y-3" onSubmit={handleDailyTaskSubmit}>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={newTaskTitle}
                      onChange={(event) => setNewTaskTitle(event.target.value)}
                      maxLength={180}
                      placeholder="Ex. Préparer le rapport de la journée"
                      aria-label="Titre de la tâche"
                      required
                    />
                    <Button
                      type="submit"
                      className="sm:shrink-0"
                      disabled={isCreatingDailyTask || !newTaskTitle.trim()}
                    >
                      <Plus aria-hidden="true" />
                      {isCreatingDailyTask ? "Ajout…" : "Ajouter la tâche"}
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="daily-task-description"
                      className="text-sm font-medium"
                    >
                      Description{" "}
                      <span className="font-normal text-muted-foreground">
                        (facultative)
                      </span>
                    </label>
                    <textarea
                      id="daily-task-description"
                      value={newTaskDescription}
                      onChange={(event) =>
                        setNewTaskDescription(event.target.value)
                      }
                      maxLength={1000}
                      rows={3}
                      placeholder="Précisez les étapes ou le résultat attendu."
                      aria-describedby="daily-task-description-help"
                      className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                    <p
                      id="daily-task-description-help"
                      className="text-xs text-muted-foreground"
                    >
                      Ces précisions seront visibles dans votre liste et dans le
                      rapport envoyé à l’administration.
                    </p>
                  </div>
                </form>

                {isLoadingDailyTasks ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Chargement de vos tâches…
                  </p>
                ) : dailyTasksError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {getQueryErrorMessage(
                      dailyTasksError,
                      "Impossible de charger vos tâches du jour.",
                    )}
                  </p>
                ) : dailyTasks.length ? (
                  <ul className="divide-y rounded-lg border">
                    {dailyTasks.map((task) => (
                      <li
                        key={task.uuid}
                        className="flex items-center gap-3 px-3 py-3 sm:px-4"
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={
                            task.completed
                              ? `Marquer « ${task.title} » comme à faire`
                              : `Marquer « ${task.title} » comme terminée`
                          }
                          aria-pressed={task.completed}
                          disabled={isUpdatingDailyTask}
                          onClick={() => void handleDailyTaskToggle(task)}
                          className={
                            task.completed
                              ? "text-status-success hover:text-status-success"
                              : "text-muted-foreground"
                          }
                        >
                          {task.completed ? (
                            <Check aria-hidden="true" />
                          ) : (
                            <Circle aria-hidden="true" />
                          )}
                        </Button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`wrap-break-word text-sm ${
                              task.completed
                                ? "text-muted-foreground line-through"
                                : "font-medium"
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="mt-1 wrap-break-word  text-sm text-muted-foreground">
                              {task.description}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Supprimer « ${task.title} »`}
                          disabled={isDeletingDailyTask}
                          onClick={() => void handleDailyTaskDelete(task)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-lg border border-dashed px-4 py-8 text-center">
                    <ListTodo
                      className="mx-auto size-8 text-muted-foreground/70"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-medium">
                      Votre liste est prête
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Ajoutez une première tâche pour organiser votre journée.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {section === "messages" && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserRound className="size-5 text-primary" aria-hidden="true" />
                <CardTitle>Messages de l’administration</CardTitle>
              </div>
              <CardDescription>
                Informations envoyées uniquement à votre compte.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingEmployeeMessages ? (
                <p className="text-sm text-muted-foreground">
                  Chargement des messages…
                </p>
              ) : employeeMessagesError ? (
                <p role="alert" className="text-sm text-destructive">
                  {getQueryErrorMessage(
                    employeeMessagesError,
                    "Impossible de charger les messages.",
                  )}
                </p>
              ) : employeeMessages.length ? (
                <ul className="space-y-3">
                  {employeeMessages.map((message) => (
                    <li
                      key={message.uuid}
                      className={`rounded-lg border p-4 ${message.read_at ? "bg-background" : "bg-primary/5"}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-semibold">{message.subject}</h3>
                        <time className="text-xs text-muted-foreground">
                          {formatDate(message.created_at)}
                        </time>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm">
                        {message.body}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted-foreground">
                          Envoyé par{" "}
                          {message.sender
                            ? `${message.sender.name} ${message.sender.last_name ?? ""}`.trim()
                            : "l’administration"}
                        </p>
                        {message.read_at ? (
                          <span className="text-xs text-muted-foreground">
                            Lu
                          </span>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void markEmployeeMessageRead(message.uuid)
                            }
                          >
                            Marquer comme lu
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                  Vous n’avez pas de message pour le moment.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {section === "attendance" && (
          <Card id="attendance-history" className="scroll-mt-20">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock3 className="size-5 text-primary" aria-hidden="true" />
                <CardTitle>Mes derniers pointages</CardTitle>
              </div>
              <CardDescription>
                Consultez les arrivées et départs enregistrés pour votre compte.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoadingAttendance ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Chargement des pointages…
                </p>
              ) : attendanceError ? (
                <p role="alert" className="text-sm text-destructive">
                  {getQueryErrorMessage(
                    attendanceError,
                    "Impossible de charger vos pointages.",
                  )}
                </p>
              ) : attendancePage?.data.length ? (
                attendancePage.data.map((attendance) => (
                  <div
                    key={attendance.uuid}
                    className="flex flex-col justify-between gap-2 rounded-lg border p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-medium">
                        {attendance.work_site?.name ?? "Site de travail"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {attendanceTime(attendance)}
                      </p>
                    </div>
                    <div className="text-sm sm:text-right">
                      <p>
                        Arrivée:{" "}
                        {attendance.checked_in_at
                          ? formatDate(attendance.checked_in_at)
                          : "—"}
                      </p>
                      <p className="flex items-center justify-end gap-2 text-muted-foreground">
                        Départ:{" "}
                        {attendance.checked_out_at ? (
                          formatDate(attendance.checked_out_at)
                        ) : (
                          <Badge variant="warning">En cours</Badge>
                        )}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucun pointage enregistré pour le moment.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {section === "leaves" && (
          <section
            id="leave-requests"
            aria-label="Demandes de congé et d’absence"
            className="scroll-mt-20 grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]"
          >
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarDays
                    className="size-5 text-primary"
                    aria-hidden="true"
                  />
                  <CardTitle>Nouvelle demande</CardTitle>
                </div>
                <CardDescription>
                  Votre demande sera transmise à l’administration pour décision.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={handleLeaveRequestSubmit}>
                  <label className="grid gap-1.5 text-sm font-medium">
                    Type d’absence
                    <select
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      value={leaveType}
                      onChange={(event) => {
                        if (isLeaveRequestType(event.target.value)) {
                          setLeaveType(event.target.value);
                        }
                      }}
                    >
                      {Object.entries(leaveTypeLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-sm font-medium">
                      Du
                      <Input
                        type="date"
                        required
                        value={leaveStartDate}
                        onChange={(event) =>
                          setLeaveStartDate(event.target.value)
                        }
                      />
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium">
                      Au
                      <Input
                        type="date"
                        required
                        min={leaveStartDate || undefined}
                        value={leaveEndDate}
                        onChange={(event) =>
                          setLeaveEndDate(event.target.value)
                        }
                      />
                    </label>
                  </div>
                  <label className="grid gap-1.5 text-sm font-medium">
                    Motif ou précision (facultatif)
                    <textarea
                      className="min-h-24 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                      maxLength={1000}
                      value={leaveReason}
                      onChange={(event) => setLeaveReason(event.target.value)}
                    />
                  </label>
                  <Button
                    type="submit"
                    disabled={
                      isSubmittingLeaveRequest ||
                      !leaveStartDate ||
                      !leaveEndDate
                    }
                  >
                    <Send aria-hidden="true" />
                    {isSubmittingLeaveRequest ? "Envoi…" : "Envoyer la demande"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mes demandes</CardTitle>
                <CardDescription>
                  Suivez le statut des demandes envoyées.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoadingLeaveRequests ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Chargement des demandes…
                  </p>
                ) : leaveRequestsError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {getQueryErrorMessage(
                      leaveRequestsError,
                      "Impossible de charger vos demandes.",
                    )}
                  </p>
                ) : leaveRequests?.data.length ? (
                  leaveRequests.data.map((leaveRequest) => (
                    <div
                      key={leaveRequest.uuid}
                      className="flex flex-col justify-between gap-3 rounded-lg border p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">
                          {leaveTypeLabels[leaveRequest.type]}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Intl.DateTimeFormat("fr-FR", {
                            dateStyle: "medium",
                            timeZone: "UTC",
                          }).format(
                            new Date(`${leaveRequest.start_date}T00:00:00Z`),
                          )}
                          {" — "}
                          {new Intl.DateTimeFormat("fr-FR", {
                            dateStyle: "medium",
                            timeZone: "UTC",
                          }).format(
                            new Date(`${leaveRequest.end_date}T00:00:00Z`),
                          )}
                        </p>
                        {leaveRequest.admin_comment && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            Réponse : {leaveRequest.admin_comment}
                          </p>
                        )}
                      </div>
                      <Badge variant={leaveStatusVariants[leaveRequest.status]}>
                        {leaveStatusLabels[leaveRequest.status]}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Vous n’avez pas encore envoyé de demande.
                  </p>
                )}
              </CardContent>
            </Card>
          </section>
        )}

        {section === "profile" && (
          <Card id="account-security" className="scroll-mt-20">
            <CardHeader>
              <div className="flex items-center gap-2">
                <LockKeyhole
                  className="size-5 text-primary"
                  aria-hidden="true"
                />
                <CardTitle>Sécurité du compte</CardTitle>
              </div>
              <CardDescription>
                Modifiez le mot de passe initial reçu avec votre carte QR.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="space-y-5"
                noValidate
                onSubmit={handleSubmit(handlePasswordChange)}
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <label
                      htmlFor="employee-current-password"
                      className="text-sm font-medium"
                    >
                      Mot de passe actuel
                    </label>
                    <Input
                      id="employee-current-password"
                      type="password"
                      autoComplete="current-password"
                      aria-invalid={Boolean(errors.currentPassword)}
                      {...register("currentPassword")}
                    />
                    {errors.currentPassword && (
                      <p role="alert" className="text-sm text-destructive">
                        {errors.currentPassword.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="employee-new-password"
                      className="text-sm font-medium"
                    >
                      Nouveau mot de passe
                    </label>
                    <Input
                      id="employee-new-password"
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.newPassword)}
                      {...register("newPassword")}
                    />
                    {errors.newPassword && (
                      <p role="alert" className="text-sm text-destructive">
                        {errors.newPassword.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="employee-confirm-password"
                      className="text-sm font-medium"
                    >
                      Confirmer le nouveau mot de passe
                    </label>
                    <Input
                      id="employee-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      {...register("confirmPassword")}
                    />
                    {errors.confirmPassword && (
                      <p role="alert" className="text-sm text-destructive">
                        {errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>
                {passwordMessage && (
                  <p
                    role={passwordError ? "alert" : "status"}
                    className={
                      passwordError
                        ? "text-sm text-destructive"
                        : "text-sm text-emerald-700"
                    }
                  >
                    {passwordMessage}
                  </p>
                )}
                <Button type="submit" size="lg" disabled={isChangingPassword}>
                  <UserRound aria-hidden="true" />
                  {isChangingPassword
                    ? "Modification…"
                    : "Modifier le mot de passe"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
