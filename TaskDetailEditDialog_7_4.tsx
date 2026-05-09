"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

// ─── TYPES ────────────────────────────────────────────────────────────────────
type TaskStatus   = "pending" | "in_progress" | "completed" | "cancelled";
type TaskPriority = "low" | "medium" | "high" | "urgent";
type TaskType     = "extract_certificate" | "file_appeal" | "court_submission"
                 | "serve_notice" | "client_meeting" | "document_collection" | "other";

interface IUserRef { _id: string; firstName: string; lastName: string; }
interface ICaseRef {
  _id: string; internalFileNumber: string; caseSubject: string;
  client: { _id: string; fullNameAr: string; clientType: "individual" | "company" };
  status: "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
}
interface ITaskAttachment { name: string; url: string; uploadedAt: string; }
interface ITask {
  _id: string; tenant: string; case: ICaseRef | null;
  title: string; description?: string; taskType: TaskType;
  assignedTo: IUserRef; assignedBy: IUserRef;
  status: TaskStatus; priority: TaskPriority;
  dueDate: string | null; completedAt: string | null;
  attachments: ITaskAttachment[];
  notes?: string; createdAt: string; updatedAt: string;
}

interface EditTaskForm {
  title: string; description: string; taskType: TaskType;
  assignedToId: string; priority: TaskPriority;
  status: TaskStatus; dueDate: string; notes: string;
}
interface FormErrors {
  title?: string; taskType?: string; assignedToId?: string; priority?: string; status?: string;
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatRelativeTime(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return "اليوم"; if (days === 1) return "أمس";
  if (days < 7) return `منذ ${days} أيام`;
  return `منذ ${Math.floor(days / 30)} أشهر`;
}
function getDaysUntilDue(dueDate: string | null): number | null {
  if (!dueDate) return null;
  return Math.ceil((new Date(dueDate).getTime() - Date.now()) / 86400000);
}
function isOverdue(task: ITask): boolean {
  if (!task.dueDate) return false;
  if (task.status === "completed" || task.status === "cancelled") return false;
  return new Date(task.dueDate) < new Date();
}
function getDueDateLabel(task: ITask): { label: string; color: "red" | "amber" | "neutral" | "green" } {
  if (!task.dueDate) return { label: "بدون موعد", color: "neutral" };
  if (task.status === "completed")
    return { label: `اكتملت ${formatDate(task.completedAt ?? task.updatedAt)}`, color: "green" };
  const days = getDaysUntilDue(task.dueDate) ?? 0;
  if (days < 0)  return { label: `متأخرة ${Math.abs(days)} يوم`, color: "red" };
  if (days === 0) return { label: "تنتهي اليوم", color: "red" };
  if (days <= 2)  return { label: `خلال ${days} أيام`, color: "amber" };
  return { label: formatDate(task.dueDate), color: "neutral" };
}
function getPriorityConfig(p: TaskPriority): { label: string; bar: string; badge: string; barHex: string } {
  const m: Record<TaskPriority, { label: string; bar: string; badge: string; barHex: string }> = {
    urgent: { label: "عاجلة",  bar: "bg-red-500",     badge: "bg-red-100 text-red-800",          barHex: "#ef4444" },
    high:   { label: "عالية",  bar: "bg-orange-500",  badge: "bg-orange-100 text-orange-800",    barHex: "#f97316" },
    medium: { label: "متوسطة", bar: "bg-amber-500",   badge: "bg-amber-100 text-amber-700",      barHex: "#f59e0b" },
    low:    { label: "منخفضة", bar: "bg-neutral-300", badge: "bg-neutral-100 text-neutral-500",  barHex: "#d1d5db" },
  };
  return m[p];
}
function getStatusConfig(s: TaskStatus): { label: string; cls: string } {
  const m: Record<TaskStatus, { label: string; cls: string }> = {
    pending:     { label: "قيد الانتظار", cls: "bg-amber-100 text-amber-800" },
    in_progress: { label: "قيد التنفيذ",  cls: "bg-blue-100 text-blue-800" },
    completed:   { label: "مكتملة",       cls: "bg-green-100 text-green-800" },
    cancelled:   { label: "ملغاة",        cls: "bg-neutral-100 text-neutral-500" },
  };
  return m[s];
}
function getTaskTypeLabel(t: TaskType): string {
  const m: Record<TaskType, string> = {
    extract_certificate: "استخراج شهادة", file_appeal: "تقديم طعن",
    court_submission: "تقديم للمحكمة", serve_notice: "إعلان قضائي",
    client_meeting: "اجتماع موكل", document_collection: "جمع مستندات", other: "أخرى",
  };
  return m[t];
}
function getInitials(u: IUserRef) { return (u.firstName[0] ?? "") + (u.lastName[0] ?? ""); }

function validateEditForm(form: EditTaskForm): FormErrors {
  const e: FormErrors = {};
  if (!form.title || form.title.trim().length < 3) e.title = "عنوان المهمة مطلوب (٣ أحرف على الأقل)";
  if (!form.assignedToId) e.assignedToId = "يرجى تعيين المسؤول";
  return e;
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];
const MOCK_CASES_REF: ICaseRef[] = [
  { _id: "c1", internalFileNumber: "MLF-2025-047", caseSubject: "نزاع تجاري على عقد توريد",
    client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة", clientType: "company" }, status: "active" },
  { _id: "c2", internalFileNumber: "MLF-2025-031", caseSubject: "دعوى إخلاء مسكن",
    client: { _id: "cl1", fullNameAr: "أحمد منصور كمال", clientType: "individual" }, status: "adjourned" },
  { _id: "c3", internalFileNumber: "MLF-2024-089", caseSubject: "استئناف — دعوى استرداد",
    client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة", clientType: "company" }, status: "active" },
  { _id: "c4", internalFileNumber: "MLF-2025-061", caseSubject: "مطالبة بدين — شيك مرتجع",
    client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر", clientType: "individual" }, status: "active" },
];
const D = (days: number) => new Date(Date.now() + days * 86400000).toISOString().split("T")[0]!;

const MOCK_TASKS: ITask[] = [
  { _id: "t1", tenant: "t1", case: MOCK_CASES_REF[0]!, title: "إعداد مذكرة المرافعة الختامية",
    description: "إعداد مذكرة مرافعة شاملة تتضمن الوقائع والطلبات والأدلة القانونية",
    taskType: "court_submission", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "urgent", dueDate: D(1), completedAt: null,
    attachments: [], notes: "يجب تسليمها قبل الجلسة القادمة بـ ٢٤ ساعة", createdAt: D(-3), updatedAt: D(-1) },
  { _id: "t2", tenant: "t1", case: MOCK_CASES_REF[1]!, title: "تحضير قائمة مستندات الجلسة القادمة",
    taskType: "document_collection", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "high", dueDate: D(3), completedAt: null,
    attachments: [], createdAt: D(-5), updatedAt: D(-5) },
  { _id: "t3", tenant: "t1", case: null, title: "اجتماع شهري بفريق المكتب",
    description: "مناقشة القضايا الجارية وتوزيع المهام للأسبوع القادم",
    taskType: "client_meeting", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "medium", dueDate: D(7), completedAt: null,
    attachments: [], createdAt: D(-2), updatedAt: D(-2) },
  { _id: "t4", tenant: "t1", case: MOCK_CASES_REF[3]!, title: "استخراج شهادة عدم محكومية للموكل",
    taskType: "extract_certificate", assignedTo: MOCK_LAWYERS[2]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "low", dueDate: D(14), completedAt: null,
    attachments: [], createdAt: D(-1), updatedAt: D(-1) },
  { _id: "t5", tenant: "t1", case: MOCK_CASES_REF[0]!, title: "متابعة تحصيل الأتعاب من الموكل",
    taskType: "other", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "high", dueDate: D(-5), completedAt: null,
    attachments: [], notes: "مبلغ ٧٠٠٠ ج.م. متأخر السداد", createdAt: D(-10), updatedAt: D(-10) },
  { _id: "t6", tenant: "t1", case: MOCK_CASES_REF[0]!, title: "مراجعة عقد التوريد وتحديد بنود الإخلال",
    description: "مراجعة قانونية كاملة للعقد وتحديد بنود الإخلال التي يمكن الاحتجاج بها",
    taskType: "document_collection", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "in_progress", priority: "urgent", dueDate: D(0), completedAt: null,
    attachments: [{ name: "عقد التوريد الأصلي.pdf", url: "#", uploadedAt: D(-2) }],
    createdAt: D(-7), updatedAt: D(-1) },
  { _id: "t7", tenant: "t1", case: MOCK_CASES_REF[2]!, title: "إعداد صحيفة الاستئناف",
    taskType: "file_appeal", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "in_progress", priority: "high", dueDate: D(5), completedAt: null,
    attachments: [], createdAt: D(-8), updatedAt: D(-3) },
  { _id: "t8", tenant: "t1", case: null, title: "تحديث قاعدة بيانات ملفات العملاء",
    taskType: "other", assignedTo: MOCK_LAWYERS[2]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "in_progress", priority: "low", dueDate: D(10), completedAt: null,
    attachments: [], createdAt: D(-4), updatedAt: D(-2) },
  { _id: "t9", tenant: "t1", case: MOCK_CASES_REF[1]!, title: "إعلان الخصم بصحيفة الدعوى",
    taskType: "serve_notice", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "completed", priority: "high", dueDate: D(-20), completedAt: D(-18),
    attachments: [{ name: "إيصال الإعلان.pdf", url: "#", uploadedAt: D(-18) }],
    createdAt: D(-25), updatedAt: D(-18) },
  { _id: "t10", tenant: "t1", case: MOCK_CASES_REF[0]!, title: "جمع مستندات العميل — شهادات الشهود",
    taskType: "document_collection", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "completed", priority: "medium", dueDate: D(-45), completedAt: D(-43),
    attachments: [], createdAt: D(-50), updatedAt: D(-43) },
  { _id: "t11", tenant: "t1", case: null, title: "تجديد رخصة مزاولة المهنة",
    taskType: "extract_certificate", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "completed", priority: "urgent", dueDate: D(-60), completedAt: D(-62),
    attachments: [], createdAt: D(-70), updatedAt: D(-62) },
  { _id: "t12", tenant: "t1", case: MOCK_CASES_REF[1]!, title: "طلب وقف تنفيذ الحكم الابتدائي",
    taskType: "file_appeal", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "cancelled", priority: "high", dueDate: D(-30), completedAt: null,
    attachments: [], notes: "تم الاستغناء عنه بعد التسوية الودية",
    createdAt: D(-35), updatedAt: D(-28) },
];

// ─── MOCK HOOKS ───────────────────────────────────────────────────────────────
function useUpdateTaskMutation(simulateError: boolean): [
  (payload: Partial<ITask>) => { unwrap: () => Promise<ITask> }, { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (payload: Partial<ITask>) => ({
    unwrap: () => new Promise<ITask>((res, rej) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        if (simulateError) rej({ data: { message: "حدث خطأ في الخادم. يرجى المحاولة مجدداً." } });
        else res(payload as ITask);
      }, 1200);
    }),
  });
  return [mutate, { isLoading }];
}

// ─── ICON COMPONENT ───────────────────────────────────────────────────────────
const PATHS: Record<string, string> = {
  close: "M6 18L18 6M6 6l12 12",
  check: "M5 13l4 4L19 7",
  pencil: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
  briefcase: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  checkCircle: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  userCheck: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  fileText: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  stickyNote: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  paperclip: "M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13",
  download: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4",
  trash: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  fileUp: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12",
  lock: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
  alert: "M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
  arrowLeft: "M10 19l-7-7m0 0l7-7m-7 7h18",
  chevronDown: "M19 9l-7 7-7-7",
  fileCheck: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  filePlus: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z",
  scale: "M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3",
  mail: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  folder: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  plus: "M12 4v16m8-8H4",
  externalLink: "M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14",
};

function Ic({ n, c }: { n: string; c?: string }) {
  return (
    <svg className={c ?? "w-4 h-4"} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={PATHS[n] ?? ""} />
    </svg>
  );
}

// ─── TASK TYPE ICONS ─────────────────────────────────────────────────────────
const TYPE_ICONS: Record<TaskType, string> = {
  extract_certificate: "fileCheck", file_appeal: "filePlus",
  court_submission: "scale", serve_notice: "mail",
  client_meeting: "users", document_collection: "folder", other: "more",
};

// ─── TOAST ────────────────────────────────────────────────────────────────────
interface ToastMsg { id: number; message: string; description?: string; type: "success" | "error" }
let tid = 0;
function useToasts() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const add = useCallback((msg: string, opts?: { description?: string; type?: "success" | "error" }) => {
    const id = ++tid; const type = opts?.type ?? "success";
    setToasts((p) => [...p, { id, message: msg, description: opts?.description, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), type === "success" ? 4000 : 6000);
  }, []);
  return { toasts, add };
}
function ToastsView({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-4 right-4 z-[9999] space-y-2 max-w-sm" dir="rtl">
      {toasts.map((t) => (
        <div key={t.id} className={`flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg text-sm ${t.type === "success" ? "bg-[#0F2544] text-white" : "bg-red-600 text-white"}`}>
          <Ic n={t.type === "success" ? "check" : "alert"} c="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div><p className="font-medium">{t.message}</p>{t.description && <p className="text-xs opacity-75 mt-0.5">{t.description}</p>}</div>
        </div>
      ))}
    </div>
  );
}

// ─── STATUS PROGRESSION BAR ───────────────────────────────────────────────────
function StatusProgressionBar({ task }: { task: ITask }) {
  const steps: { status: TaskStatus; label: string }[] = [
    { status: "pending",     label: "قيد الانتظار" },
    { status: "in_progress", label: "قيد التنفيذ" },
    { status: "completed",   label: "مكتملة" },
  ];
  const currentIdx = task.status === "cancelled" ? -1 : steps.findIndex((s) => s.status === task.status);

  return (
    <div className="flex items-center gap-0 mt-1">
      {steps.map((step, i) => {
        const past = currentIdx > i;
        const current = currentIdx === i;
        const future = currentIdx < i;
        const cancelled = task.status === "cancelled";
        return (
          <React.Fragment key={step.status}>
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all text-xs font-bold
                ${cancelled ? "border-neutral-300 bg-neutral-100 text-neutral-400"
                  : past ? "border-[#1A7F5A] bg-[#1A7F5A] text-white"
                  : current ? "border-[#0F2544] bg-[#0F2544] text-white"
                  : "border-neutral-300 bg-white text-neutral-400"}`}>
                {past ? <Ic n="check" c="w-3.5 h-3.5" /> : <span>{i + 1}</span>}
              </div>
              <span className={`text-[10px] mt-1 font-medium whitespace-nowrap
                ${cancelled ? "text-neutral-400" : current ? "text-[#0F2544]" : past ? "text-[#1A7F5A]" : "text-neutral-400"}`}>
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mb-4 mx-1 ${cancelled ? "bg-neutral-200 border-dashed" : past ? "bg-[#1A7F5A]" : "bg-neutral-200 border-dashed border-t"}`} />
            )}
          </React.Fragment>
        );
      })}
      {task.status === "cancelled" && (
        <div className="mr-3 flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-neutral-400" />
          <span className="text-[10px] text-neutral-500 font-medium">ملغاة</span>
        </div>
      )}
    </div>
  );
}

// ─── TASK IDENTITY CARD ───────────────────────────────────────────────────────
function TaskIdentityCard({ task, livePriority }: { task: ITask; livePriority?: TaskPriority }) {
  const priority = livePriority ?? task.priority;
  const pc = getPriorityConfig(priority);
  const sc = getStatusConfig(task.status);
  const { label: dueLabel, color: dueColor } = getDueDateLabel(task);
  const dueColorCls = { red: "text-red-300", amber: "text-amber-300", green: "text-green-300", neutral: "text-white/50" }[dueColor];

  return (
    <div className="bg-[#0F2544] rounded-xl p-5 text-white h-full flex flex-col">
      {/* Type */}
      <div className="flex items-center gap-2 mb-3">
        <Ic n={TYPE_ICONS[task.taskType] ?? "more"} c="w-5 h-5 text-[#C9A84C]" />
        <span className="text-xs text-[#C9A84C] uppercase tracking-wider font-medium">{getTaskTypeLabel(task.taskType)}</span>
      </div>

      {/* Priority */}
      <span className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg self-start ${pc.badge}`}>
        <span className={`w-2 h-2 rounded-full ${pc.bar}`} />{pc.label}
      </span>

      {/* Status */}
      <span className={`inline-flex items-center text-sm font-medium px-3 py-1.5 rounded-lg self-start mt-2 ${sc.cls}`}>
        {sc.label}
      </span>

      <div className="border-t border-white/20 my-4" />

      {/* Due Date */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-white/60">
          <Ic n="calendar" c="w-3.5 h-3.5" />موعد الاستحقاق
        </div>
        {task.dueDate ? (
          <>
            <p className="font-mono text-white/90 text-sm">{formatDate(task.dueDate)}</p>
            <p className={`text-xs ${dueColorCls}`}>{dueLabel}</p>
          </>
        ) : <p className="text-white/40 text-sm">بدون موعد</p>}
      </div>

      {task.completedAt && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-green-300">
          <Ic n="checkCircle" c="w-3.5 h-3.5 text-green-400" />
          اكتملت: {formatDate(task.completedAt)}
        </div>
      )}

      <div className="border-t border-white/20 my-4" />

      {/* Assignment */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-white/60">
          <Ic n="userCheck" c="w-3.5 h-3.5" />مُعيَّنة إلى
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white">
            {getInitials(task.assignedTo)}
          </div>
          <span className="text-sm text-white">{task.assignedTo.firstName} {task.assignedTo.lastName}</span>
        </div>
        <p className="text-xs text-white/40 mr-9">عُيِّنت بواسطة: {task.assignedBy.firstName}</p>
      </div>

      <div className="mt-auto pt-4 border-t border-white/10 space-y-1">
        <p className="text-xs text-white/40">أُنشئت: {formatDate(task.createdAt)}</p>
        <p className="text-xs text-white/40">آخر تحديث: {formatRelativeTime(task.updatedAt)}</p>
      </div>
    </div>
  );
}

// ─── INLINE COMPLETE CONFIRM ──────────────────────────────────────────────────
function InlineCompleteConfirm({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between gap-3 animate-[fadeIn_0.15s_ease]">
      <div className="flex items-center gap-2">
        <Ic n="checkCircle" c="w-4 h-4 text-green-600" />
        <span className="text-sm text-green-800 font-medium">هل تريد تحديد هذه المهمة كمكتملة؟</span>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onCancel}
          className="h-8 px-3 text-xs text-green-700 rounded-md hover:bg-green-100 transition-colors">إلغاء</button>
        <button onClick={onConfirm}
          className="h-8 px-4 text-xs text-white rounded-md font-medium transition-colors"
          style={{ background: "#1A7F5A" }}>تأكيد</button>
      </div>
    </div>
  );
}

// ─── DIRTY CLOSE GUARD ────────────────────────────────────────────────────────
function DirtyCloseGuard({ isOpen, onLeave, onStay }: { isOpen: boolean; onLeave: () => void; onStay: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 z-10" dir="rtl">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
            <Ic n="alert" c="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0F2544]">تغييرات غير محفوظة</h3>
            <p className="text-sm text-neutral-500 mt-1">لديك تعديلات لم تُحفظ بعد. هل تريد المغادرة؟</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onStay} className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">البقاء</button>
          <button onClick={onLeave} className="flex-1 h-9 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors">المغادرة</button>
        </div>
      </div>
    </div>
  );
}

// ─── TASK TYPE SELECTOR ───────────────────────────────────────────────────────
const TASK_TYPES: { value: TaskType; label: string; icon: string }[] = [
  { value: "extract_certificate", label: "استخراج شهادة", icon: "fileCheck" },
  { value: "file_appeal",         label: "تقديم طعن",      icon: "filePlus" },
  { value: "court_submission",    label: "تقديم للمحكمة",  icon: "scale" },
  { value: "serve_notice",        label: "إعلان قضائي",    icon: "mail" },
  { value: "client_meeting",      label: "اجتماع موكل",    icon: "users" },
  { value: "document_collection", label: "جمع مستندات",    icon: "folder" },
  { value: "other",               label: "أخرى",           icon: "more" },
];
function TaskTypeSelector({ value, onChange }: { value: TaskType; onChange: (v: TaskType) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {TASK_TYPES.map((t) => {
        const sel = value === t.value;
        return (
          <button key={t.value} type="button" onClick={() => onChange(t.value)}
            className={`rounded-lg border p-3 text-center cursor-pointer transition-all
              ${sel ? "border-2 border-[#0F2544] bg-[#0F2544]/5 text-[#0F2544]" : "border border-[#E4E2DC] text-neutral-500 hover:border-[#0F2544]/40 hover:bg-neutral-50"}`}>
            <Ic n={t.icon} c="w-5 h-5 mx-auto" />
            <p className="text-xs font-medium mt-1.5 leading-tight">{t.label}</p>
          </button>
        );
      })}
    </div>
  );
}

// ─── PRIORITY SELECTOR ────────────────────────────────────────────────────────
const PRIORITIES: { value: TaskPriority; label: string; base: string; selected: string; dot: string }[] = [
  { value: "low",    label: "منخفضة", base: "border-neutral-200 text-neutral-500", selected: "border-neutral-400 bg-neutral-100 text-neutral-700", dot: "bg-neutral-400" },
  { value: "medium", label: "متوسطة", base: "border-amber-200 text-amber-600",     selected: "border-amber-400 bg-amber-50 text-amber-700",        dot: "bg-amber-400" },
  { value: "high",   label: "عالية",  base: "border-orange-200 text-orange-600",   selected: "border-orange-400 bg-orange-50 text-orange-700",     dot: "bg-orange-500" },
  { value: "urgent", label: "عاجلة",  base: "border-red-200 text-red-600",         selected: "border-red-500 bg-red-50 text-red-700",              dot: "bg-red-500" },
];
function PrioritySelector({ value, onChange }: { value: TaskPriority; onChange: (v: TaskPriority) => void }) {
  return (
    <div className="flex gap-2">
      {PRIORITIES.map((p) => {
        const sel = value === p.value;
        return (
          <button key={p.value} type="button" onClick={() => onChange(p.value)}
            className={`flex-1 h-9 rounded-md border text-sm font-medium flex items-center justify-center gap-1.5 transition-all
              ${sel ? p.selected + " border-2" : p.base + " border"}
              ${sel && p.value === "urgent" ? "animate-pulse" : ""}`}>
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${p.dot}`} />{p.label}
            {sel && <Ic n="check" c="w-3 h-3" />}
          </button>
        );
      })}
    </div>
  );
}

// ─── STATUS SELECTOR PILLS ────────────────────────────────────────────────────
const STATUS_PILLS: { value: TaskStatus; label: string; cls: string; selCls: string }[] = [
  { value: "pending",     label: "قيد الانتظار", cls: "border-amber-200 text-amber-700",    selCls: "border-amber-400 bg-amber-50 text-amber-800" },
  { value: "in_progress", label: "قيد التنفيذ",  cls: "border-blue-200 text-blue-700",      selCls: "border-blue-400 bg-blue-50 text-blue-800" },
  { value: "completed",   label: "مكتملة",        cls: "border-green-200 text-green-700",    selCls: "border-green-500 bg-green-50 text-green-800" },
  { value: "cancelled",   label: "ملغاة",          cls: "border-neutral-200 text-neutral-500",selCls: "border-neutral-400 bg-neutral-100 text-neutral-700" },
];
function StatusSelectorPills({
  value, onChange, originalStatus,
}: { value: TaskStatus; onChange: (v: TaskStatus) => void; originalStatus: TaskStatus }) {
  const movingToCompleted = value === "completed" && originalStatus !== "completed";
  const movingFromCompleted = value !== "completed" && originalStatus === "completed";
  return (
    <div>
      <label className="text-xs font-medium text-neutral-700 block mb-2">الحالة</label>
      <div className="flex gap-2">
        {STATUS_PILLS.map((s) => {
          const sel = value === s.value;
          return (
            <button key={s.value} type="button" onClick={() => onChange(s.value)}
              className={`flex-1 h-9 rounded-md border text-sm font-medium transition-all flex items-center justify-center gap-1.5
                ${sel ? s.selCls + " border-2" : s.cls + " border"}`}>
              {sel && <Ic n="check" c="w-3 h-3" />}{s.label}
            </button>
          );
        })}
      </div>
      {movingToCompleted && (
        <p className="text-xs text-green-600 mt-1.5 flex items-center gap-1">
          <Ic n="checkCircle" c="w-3.5 h-3.5" />سيُسجَّل تاريخ الإتمام الآن
        </p>
      )}
      {movingFromCompleted && (
        <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1">
          <Ic n="alert" c="w-3.5 h-3.5" />سيتم إلغاء تاريخ الإتمام
        </p>
      )}
    </div>
  );
}

// ─── ATTACHMENTS SECTION ─────────────────────────────────────────────────────
function AttachmentsSection({
  attachments, onAdd, onRemove, isEditing,
}: {
  attachments: ITaskAttachment[];
  onAdd: (a: ITaskAttachment) => void;
  onRemove: (name: string) => void;
  isEditing: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onAdd({ name: file.name, url: "#", uploadedAt: new Date().toISOString() });
    e.target.value = "";
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Ic n="paperclip" c="w-4 h-4 text-neutral-500" />
          <span className="text-sm font-semibold text-neutral-700">المرفقات ({attachments.length})</span>
        </div>
        {isEditing && (
          <>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 h-8 px-3 text-xs text-[#0F2544] border border-[#0F2544]/30 rounded-md hover:bg-[#0F2544]/5 transition-colors">
              <Ic n="fileUp" c="w-3.5 h-3.5" />إضافة مرفق
            </button>
            <input ref={fileRef} type="file" className="hidden" onChange={handleFile} />
          </>
        )}
      </div>

      {attachments.length === 0 ? (
        <div className="bg-neutral-50 rounded-xl p-4 text-center border border-dashed border-[#E4E2DC]">
          <p className="text-xs text-neutral-400">لا توجد مرفقات</p>
          {isEditing && (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="text-xs text-[#C9A84C] hover:underline mt-1 block mx-auto">+ إضافة مرفق</button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {attachments.map((att) => (
            <div key={att.name} className="flex items-center gap-3 bg-neutral-50 rounded-lg px-3 py-2.5 border border-[#E4E2DC]">
              <Ic n="paperclip" c="w-4 h-4 text-neutral-400 flex-shrink-0" />
              <span className="flex-1 text-sm text-neutral-700 truncate">{att.name}</span>
              <span className="text-xs text-neutral-400 font-mono flex-shrink-0">{formatDate(att.uploadedAt)}</span>
              <a href={att.url} className="text-neutral-400 hover:text-[#0F2544] transition-colors flex-shrink-0">
                <Ic n="download" c="w-3.5 h-3.5" />
              </a>
              {isEditing && (
                <button type="button" onClick={() => onRemove(att.name)}
                  className="text-neutral-300 hover:text-red-500 transition-colors flex-shrink-0">
                  <Ic n="trash" c="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── FIELD ERROR ─────────────────────────────────────────────────────────────
function FieldErr({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <div className="flex items-center gap-1 mt-1"><Ic n="alert" c="w-3.5 h-3.5 text-red-500" /><p className="text-xs text-red-600">{msg}</p></div>;
}

// ─── MAIN DIALOG ─────────────────────────────────────────────────────────────
interface TaskDetailEditDialogProps {
  task: ITask;
  mode?: "view" | "edit";
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: (task: ITask) => void;
  simulateError?: boolean;
}

export function TaskDetailEditDialog({
  task: initialTask, mode: initMode = "view", isOpen, onClose, onUpdated, simulateError = false,
}: TaskDetailEditDialogProps) {
  const [task, setTask] = useState<ITask>(initialTask);
  const [mode, setMode] = useState<"view" | "edit">(initMode);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [showDirtyGuard, setShowDirtyGuard] = useState(false);
  const [updateTask, { isLoading }] = useUpdateTaskMutation(simulateError);
  const { toasts, add: addToast } = useToasts();

  // Edit form state
  const emptyForm: EditTaskForm = {
    title: task.title, description: task.description ?? "",
    taskType: task.taskType, assignedToId: task.assignedTo._id,
    priority: task.priority, status: task.status,
    dueDate: task.dueDate?.split("T")[0] ?? "", notes: task.notes ?? "",
  };
  const [form, setForm] = useState<EditTaskForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [attachments, setAttachments] = useState<ITaskAttachment[]>(task.attachments);
  const [isDirty, setIsDirty] = useState(false);

  // Reset when task / open / mode changes
  useEffect(() => {
    if (isOpen) {
      setTask(initialTask);
      setMode(initMode);
      const f: EditTaskForm = {
        title: initialTask.title, description: initialTask.description ?? "",
        taskType: initialTask.taskType, assignedToId: initialTask.assignedTo._id,
        priority: initialTask.priority, status: initialTask.status,
        dueDate: initialTask.dueDate?.split("T")[0] ?? "", notes: initialTask.notes ?? "",
      };
      setForm(f);
      setAttachments(initialTask.attachments);
      setErrors({}); setTouched({}); setIsDirty(false);
      setShowCompleteConfirm(false);
    }
  }, [isOpen, initialTask, initMode]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    function h(e: KeyboardEvent) { if (e.key === "Escape") requestClose(); }
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isDirty, mode]);

  function requestClose() {
    if (mode === "edit" && isDirty) { setShowDirtyGuard(true); return; }
    onClose();
  }

  function setField<K extends keyof EditTaskForm>(key: K, value: EditTaskForm[K]) {
    setForm((p) => ({ ...p, [key]: value }));
    setTouched((p) => ({ ...p, [key]: true }));
    setIsDirty(true);
    if (errors[key as keyof FormErrors]) setErrors((p) => ({ ...p, [key]: undefined }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateEditForm(form);
    if (Object.keys(errs).length > 0) { setErrors(errs); setTouched({ title: true, assignedToId: true }); return; }

    const lawyer = MOCK_LAWYERS.find((l) => l._id === form.assignedToId) ?? task.assignedTo;
    const updated: ITask = {
      ...task,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      taskType: form.taskType,
      assignedTo: lawyer,
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate || null,
      completedAt: form.status === "completed" && task.status !== "completed"
        ? new Date().toISOString()
        : form.status !== "completed" ? null : task.completedAt,
      notes: form.notes.trim() || undefined,
      attachments,
      updatedAt: new Date().toISOString(),
    };

    try {
      const result = await updateTask(updated).unwrap();
      setTask(result);
      onUpdated?.(result);
      addToast("تم حفظ التعديلات بنجاح");
      setMode("view");
      setIsDirty(false);
    } catch (err) {
      const msg = (err as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع.";
      addToast("فشل الحفظ", { description: msg, type: "error" });
    }
  }

  function handleComplete() {
    const updated: ITask = { ...task, status: "completed", completedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    setTask(updated);
    onUpdated?.(updated);
    setShowCompleteConfirm(false);
    addToast("تم إتمام المهمة بنجاح");
  }

  const overdue = isOverdue(task);
  const livePriority = mode === "edit" ? form.priority : task.priority;

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={requestClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 flex flex-col max-h-[95vh] overflow-hidden">

          {/* Priority bar */}
          <div className="h-1.5 rounded-t-2xl transition-all" style={{ background: getPriorityConfig(livePriority).barHex }} />

          {/* Header */}
          <div className="px-6 pt-4 pb-4 border-b border-[#E4E2DC] flex-shrink-0">
            {mode === "view" ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className={`text-lg font-bold leading-snug ${task.status === "cancelled" ? "line-through text-neutral-500" : "text-[#0F2544]"}`}>
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${getStatusConfig(task.status).cls}`}>
                        {getStatusConfig(task.status).label}
                      </span>
                      <span className="text-xs text-neutral-400 uppercase tracking-wide">
                        {getTaskTypeLabel(task.taskType)}
                      </span>
                      {overdue && (
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-100 text-red-800 flex items-center gap-1">
                          <Ic n="alert" c="w-3 h-3" />متأخرة
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {(task.status === "pending" || task.status === "in_progress") && (
                      <button onClick={() => setShowCompleteConfirm(true)}
                        className="flex items-center gap-1.5 h-9 px-3 text-sm text-white rounded-lg font-medium transition-colors"
                        style={{ background: "#1A7F5A" }}>
                        <Ic n="checkCircle" c="w-4 h-4" />إتمام
                      </button>
                    )}
                    <button onClick={() => { setMode("edit"); setIsDirty(false); }}
                      className="flex items-center gap-1.5 h-9 px-3 text-sm text-[#0F2544] border border-[#0F2544]/30 rounded-lg hover:bg-[#0F2544]/5 transition-colors">
                      <Ic n="pencil" c="w-4 h-4" />تعديل
                    </button>
                    <button onClick={requestClose}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
                      <Ic n="close" c="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#0F2544]/10 flex items-center justify-center flex-shrink-0">
                  <Ic n="pencil" c="w-4 h-4 text-[#0F2544]" />
                </div>
                <div className="flex-1">
                  <h2 className="text-[17px] font-bold text-[#0F2544]">تعديل المهمة</h2>
                  {isDirty && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                      <span className="text-xs text-amber-600">تغييرات غير محفوظة</span>
                    </div>
                  )}
                </div>
                <button onClick={requestClose}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 transition-colors">
                  <Ic n="close" c="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {mode === "view" ? (
              <div className="p-6 grid grid-cols-5 gap-5">
                {/* Left: Identity Card */}
                <div className="col-span-2">
                  <TaskIdentityCard task={task} />
                </div>

                {/* Right */}
                <div className="col-span-3 space-y-4">
                  {/* Case */}
                  {task.case ? (
                    <div className="bg-[#0F2544]/5 rounded-xl p-4 border border-[#0F2544]/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Ic n="briefcase" c="w-4 h-4 text-[#0F2544]/70" />
                        <span className="text-xs font-semibold text-[#0F2544]/70 uppercase tracking-wide">القضية المرتبطة</span>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <code className="font-mono text-sm text-[#0F2544] font-bold bg-white px-2 py-0.5 rounded border border-[#0F2544]/20">
                              {task.case.internalFileNumber}
                            </code>
                          </div>
                          <p className="text-sm text-neutral-700">{task.case.caseSubject}</p>
                          <p className="text-xs text-neutral-500 mt-0.5">{task.case.client.fullNameAr}</p>
                        </div>
                        <button className="flex items-center gap-1 text-xs text-[#0F2544] hover:underline flex-shrink-0">
                          عرض القضية <Ic n="arrowLeft" c="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-neutral-50 rounded-xl p-3 border border-[#E4E2DC]">
                      <p className="text-xs text-neutral-400 italic text-center">مهمة مستقلة — غير مرتبطة بقضية</p>
                    </div>
                  )}

                  {/* Description */}
                  {task.description && (
                    <div className="bg-white border border-[#E4E2DC] rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Ic n="fileText" c="w-4 h-4 text-neutral-400" />
                        <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">الوصف</span>
                      </div>
                      <p className="text-sm text-neutral-700 leading-relaxed">{task.description}</p>
                    </div>
                  )}

                  {/* Notes */}
                  {task.notes && (
                    <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Ic n="stickyNote" c="w-4 h-4 text-amber-500" />
                        <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">ملاحظات</span>
                      </div>
                      <p className="text-sm text-amber-800 italic leading-relaxed">{task.notes}</p>
                    </div>
                  )}

                  {/* Attachments */}
                  <AttachmentsSection
                    attachments={task.attachments}
                    onAdd={(a) => setTask((p) => ({ ...p, attachments: [...p.attachments, a] }))}
                    onRemove={(name) => setTask((p) => ({ ...p, attachments: p.attachments.filter((x) => x.name !== name) }))}
                    isEditing={false}
                  />

                  {/* Status Progression */}
                  <div className="bg-white border border-[#E4E2DC] rounded-xl p-4">
                    <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-3">مسار المهمة</p>
                    <StatusProgressionBar task={task} />
                  </div>
                </div>
              </div>
            ) : (
              /* EDIT MODE */
              <form id="edit-form" onSubmit={handleSubmit} className="p-6 space-y-5">
                {/* Locked case strip */}
                {task.case && (
                  <div className="flex items-center gap-3 bg-neutral-50 rounded-xl p-3 border border-[#E4E2DC]">
                    <Ic n="lock" c="w-4 h-4 text-neutral-400 flex-shrink-0" />
                    <span className="text-xs text-neutral-500">القضية:</span>
                    <code className="font-mono text-xs text-[#0F2544] bg-white px-2 py-0.5 rounded border border-[#E4E2DC]">
                      {task.case.internalFileNumber}
                    </code>
                    <span className="text-xs text-neutral-500 flex-1 truncate">{task.case.client.fullNameAr}</span>
                    <span className="text-xs text-neutral-400 italic flex-shrink-0">لا يمكن تغيير القضية</span>
                  </div>
                )}

                {/* Section 1: Title + Type + Description */}
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-neutral-700">عنوان المهمة <span className="text-red-500">*</span></label>
                      <span className={`text-xs ${form.title.length > 130 ? "text-amber-600" : "text-neutral-400"}`}>{form.title.length}/150</span>
                    </div>
                    <input value={form.title} onChange={(e) => setField("title", e.target.value.slice(0, 150))}
                      className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.title && touched.title ? "border-red-400 bg-red-50/30" : "border-[#E4E2DC]"}`} />
                    {touched.title && <FieldErr msg={errors.title} />}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-neutral-700 block mb-2">نوع المهمة</label>
                    <TaskTypeSelector value={form.taskType} onChange={(v) => setField("taskType", v)} />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-neutral-700 block mb-1.5">الوصف (اختياري)</label>
                    <textarea value={form.description} onChange={(e) => setField("description", e.target.value)} rows={3}
                      className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none" />
                  </div>
                </div>

                {/* Section 2: Assignee + Priority */}
                <div className="border-t border-[#E4E2DC] pt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-neutral-700 block mb-1.5">تعيين إلى <span className="text-red-500">*</span></label>
                      <div className="relative">
                        {form.assignedToId && (
                          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-bold text-[#0F2544] pointer-events-none z-10">
                            {getInitials(MOCK_LAWYERS.find((l) => l._id === form.assignedToId) ?? MOCK_LAWYERS[0]!)}
                          </div>
                        )}
                        <select value={form.assignedToId} onChange={(e) => setField("assignedToId", e.target.value)}
                          className={`w-full h-10 rounded-md border pr-10 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white appearance-none ${errors.assignedToId && touched.assignedToId ? "border-red-400" : "border-[#E4E2DC]"}`}>
                          {MOCK_LAWYERS.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
                        </select>
                        <Ic n="chevronDown" c="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
                      </div>
                      {touched.assignedToId && <FieldErr msg={errors.assignedToId} />}
                    </div>
                  </div>
                  <PrioritySelector value={form.priority} onChange={(v) => setField("priority", v)} />
                </div>

                {/* Section 3: Status */}
                <div className="border-t border-[#E4E2DC] pt-5">
                  <StatusSelectorPills value={form.status} onChange={(v) => setField("status", v)} originalStatus={task.status} />
                </div>

                {/* Section 4: Due date + Notes */}
                <div className="border-t border-[#E4E2DC] pt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-neutral-700 block mb-1.5">موعد الاستحقاق</label>
                      <input type="date" value={form.dueDate} onChange={(e) => setField("dueDate", e.target.value)}
                        className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-neutral-700 block mb-1.5">ملاحظات داخلية</label>
                    <textarea value={form.notes} onChange={(e) => setField("notes", e.target.value)} rows={2}
                      className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none" />
                  </div>
                </div>

                {/* Section 5: Attachments */}
                <div className="border-t border-[#E4E2DC] pt-5">
                  <AttachmentsSection
                    attachments={attachments}
                    onAdd={(a) => { setAttachments((p) => [...p, a]); setIsDirty(true); }}
                    onRemove={(name) => { setAttachments((p) => p.filter((x) => x.name !== name)); setIsDirty(true); }}
                    isEditing={true}
                  />
                </div>
              </form>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E4E2DC] flex-shrink-0 space-y-3">
            {/* Inline complete confirm (view mode) */}
            {showCompleteConfirm && mode === "view" && (
              <InlineCompleteConfirm
                onConfirm={handleComplete}
                onCancel={() => setShowCompleteConfirm(false)}
              />
            )}

            <div className="flex items-center gap-3">
              {mode === "view" ? (
                <>
                  <button onClick={requestClose}
                    className="h-9 px-4 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">
                    إغلاق
                  </button>
                  {task.status === "completed" && task.completedAt && (
                    <p className="text-sm text-green-600 italic">تمت بتاريخ: {formatDate(task.completedAt)}</p>
                  )}
                  {task.status === "cancelled" && (
                    <p className="text-sm text-neutral-500 italic">تم الإلغاء</p>
                  )}
                  <div className="mr-auto flex gap-2">
                    {(task.status === "pending" || task.status === "in_progress") && !showCompleteConfirm && (
                      <>
                        <button onClick={() => { setMode("edit"); setIsDirty(false); }}
                          className="flex items-center gap-1.5 h-9 px-4 rounded-md border border-[#0F2544] text-[#0F2544] text-sm font-medium hover:bg-[#0F2544]/5 transition-colors">
                          <Ic n="pencil" c="w-4 h-4" />تعديل
                        </button>
                        <button onClick={() => setShowCompleteConfirm(true)}
                          className="flex items-center gap-1.5 h-9 px-4 rounded-md text-white text-sm font-medium transition-colors"
                          style={{ background: "#1A7F5A" }}>
                          <Ic n="checkCircle" c="w-4 h-4" />إتمام المهمة
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <button type="button" onClick={requestClose}
                    className="h-9 px-4 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">
                    إلغاء
                  </button>
                  <button type="button" onClick={() => { setMode("view"); setIsDirty(false); }}
                    className="h-9 px-3 rounded-md text-sm text-neutral-500 hover:bg-neutral-100 transition-colors">
                    عرض
                  </button>
                  <button form="edit-form" type="submit" disabled={isLoading}
                    className="mr-auto h-9 px-5 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors disabled:opacity-60 flex items-center gap-2">
                    {isLoading ? (
                      <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>جاري الحفظ...</>
                    ) : <><Ic n="check" c="w-4 h-4" />حفظ التعديلات</>}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dirty guard */}
      <DirtyCloseGuard
        isOpen={showDirtyGuard}
        onLeave={() => { setShowDirtyGuard(false); setIsDirty(false); onClose(); }}
        onStay={() => setShowDirtyGuard(false)}
      />

      <ToastsView toasts={toasts} />
    </>
  );
}

// ─── DEV CONTROLS ────────────────────────────────────────────────────────────
interface DevState { taskIndex: number; startInEdit: boolean; simulateError: boolean }
function DevPanel({ controls, onChange }: { controls: DevState; onChange: (c: Partial<DevState>) => void }) {
  const [open, setOpen] = useState(false);
  const taskLabels = MOCK_TASKS.map((t, i) => `${i}: ${t.title.slice(0, 28)}… (${t.status})`);
  return (
    <div className="fixed bottom-4 left-4 z-[9990]">
      {open ? (
        <div className="bg-[#071829] text-white rounded-xl shadow-xl p-4 w-72" dir="ltr">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono font-bold text-[#C9A84C]">DEV CONTROLS — 7.4</span>
            <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white text-xs">✕</button>
          </div>
          <div className="mb-3">
            <p className="text-xs text-white/40 mb-1.5">Task (index 0–11)</p>
            <select value={controls.taskIndex} onChange={(e) => onChange({ taskIndex: +e.target.value })}
              className="w-full bg-white/10 text-white text-xs rounded-md px-2 py-1.5 focus:outline-none">
              {taskLabels.map((l, i) => <option key={i} value={i} className="bg-[#071829]">{l}</option>)}
            </select>
          </div>
          {([ ["startInEdit","Start in Edit Mode"] ] as [keyof DevState, string][]).map(([k,l]) => (
            <label key={k} className="flex items-center gap-2 mb-2 cursor-pointer">
              <input type="checkbox" checked={controls[k] as boolean} onChange={(e) => onChange({ [k]: e.target.checked })} className="accent-[#C9A84C]" />
              <span className="text-xs text-white/80">{l}</span>
            </label>
          ))}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={controls.simulateError} onChange={(e) => onChange({ simulateError: e.target.checked })} className="accent-[#C9A84C]" />
            <span className="text-xs text-white/80">Simulate API Error</span>
          </label>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="bg-[#071829] text-[#C9A84C] text-xs font-mono px-3 py-2 rounded-lg shadow-lg hover:bg-[#0F2544] transition-colors">⚙ DEV</button>
      )}
    </div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────────────────────────────
const SB_NAV = [
  { group: "الرئيسية", items: [{ label: "لوحة التحكم", icon: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z", active: false }] },
  { group: "التشغيل", items: [
    { label: "المهام", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4", active: true },
    { label: "المالية", icon: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z", active: false },
  ]},
];

// ─── DEMO PAGE ────────────────────────────────────────────────────────────────
export default function TaskDetailEditDialogDemo() {
  const [dev, setDev] = useState<DevState>({ taskIndex: 0, startInEdit: false, simulateError: false });
  const [open, setOpen] = useState(false);
  const [updatedTasks, setUpdatedTasks] = useState<Record<string, ITask>>({});

  const baseTask = MOCK_TASKS[dev.taskIndex] ?? MOCK_TASKS[0]!;
  const task = updatedTasks[baseTask._id] ?? baseTask;

  const pc = getPriorityConfig(task.priority);
  const sc = getStatusConfig(task.status);

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl" style={{ fontFamily: "'Cairo','Noto Sans Arabic',sans-serif" }}>
      {/* Sidebar */}
      <aside className="fixed top-0 right-0 bottom-0 w-64 bg-[#0F2544] flex flex-col z-30">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#C9A84C] rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
              </svg>
            </div>
            <div>
              <p className="text-white text-sm font-bold leading-none">مكتب الحق للمحاماة</p>
              <p className="text-white/40 text-xs mt-0.5">Al-Haq Law</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 py-4 px-3">
          {SB_NAV.map((g) => (
            <div key={g.group} className="mb-5">
              <p className="text-white/30 text-[10px] uppercase tracking-widest font-medium px-3 mb-2">{g.group}</p>
              {g.items.map((item) => (
                <button key={item.label}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm font-medium mb-0.5 transition-colors ${item.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/5"}`}>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} />
                  </svg>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-xs font-bold">م.س</div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium">محمد السيد</p>
              <p className="text-white/40 text-[10px]">مدير المكتب</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Top Bar */}
      <header className="fixed top-0 right-64 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 z-20">
        <nav className="flex items-center gap-1 text-sm">
          <button className="text-neutral-500 hover:text-[#0F2544]">الرئيسية</button>
          <span className="text-neutral-300 mx-1">‹</span>
          <span className="text-[#0F2544] font-medium">تفاصيل المهمة</span>
        </nav>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م.س</div>
      </header>

      {/* Main */}
      <main className="mr-64 mt-14 px-8 py-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">تفاصيل المهمة / التعديل</h1>
            <p className="text-sm text-neutral-500 mt-1">معاينة: نافذة عرض وتعديل المهمة (7.4)</p>
          </div>
          <button onClick={() => setOpen(true)}
            className="flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0F2544] text-white text-sm font-semibold hover:bg-[#071829] transition-colors shadow-sm">
            <Ic n="fileText" c="w-4 h-4" />
            عرض المهمة
          </button>
        </div>

        {/* Task preview card */}
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden max-w-2xl">
          <div className="h-1.5" style={{ background: pc.barHex }} />
          <div className="p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <p className={`text-base font-bold text-[#0F2544] leading-snug ${task.status === "cancelled" ? "line-through text-neutral-500" : ""}`}>
                  {task.title}
                </p>
                {task.case && (
                  <div className="flex items-center gap-2 mt-1.5">
                    <Ic n="briefcase" c="w-3.5 h-3.5 text-neutral-400" />
                    <code className="font-mono text-xs text-[#0F2544] bg-neutral-100 px-1.5 py-0.5 rounded">{task.case.internalFileNumber}</code>
                    <span className="text-xs text-neutral-500">{task.case.client.fullNameAr}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${sc.cls}`}>{sc.label}</span>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${pc.badge}`}>{pc.label}</span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-neutral-400 border-t border-[#E4E2DC] pt-3 mt-3">
              <span className="flex items-center gap-1">
                <div className="w-5 h-5 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[9px] font-bold text-[#0F2544]">{getInitials(task.assignedTo)}</div>
                {task.assignedTo.firstName}
              </span>
              {task.dueDate && <span className="font-mono">{formatDate(task.dueDate)}</span>}
              <span className="uppercase tracking-wide">{getTaskTypeLabel(task.taskType)}</span>
              <button onClick={() => setOpen(true)}
                className="mr-auto flex items-center gap-1 text-[#0F2544] hover:underline font-medium">
                عرض التفاصيل <Ic n="externalLink" c="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* States grid */}
        <div className="mt-8 grid grid-cols-3 gap-4">
          {[
            { label: "حالة: متأخرة (t5)", idx: 4, edit: false },
            { label: "حالة: مكتملة (t9)", idx: 8, edit: false },
            { label: "حالة: ملغاة (t12)", idx: 11, edit: false },
            { label: "مهمة مستقلة (t3)", idx: 2, edit: false },
            { label: "بدء في وضع التعديل", idx: dev.taskIndex, edit: true },
          ].map((s) => (
            <button key={s.label} onClick={() => { setDev((p) => ({ ...p, taskIndex: s.idx, startInEdit: s.edit })); setTimeout(() => setOpen(true), 50); }}
              className="bg-white border border-[#E4E2DC] rounded-xl p-4 text-right hover:border-[#0F2544]/40 hover:shadow-md transition-all group">
              <p className="text-xs font-medium text-neutral-500 group-hover:text-[#0F2544]">{s.label}</p>
              <p className="text-xs text-neutral-400 mt-1">{MOCK_TASKS[s.idx]?.title.slice(0, 35)}…</p>
            </button>
          ))}
        </div>
      </main>

      {/* Dialog */}
      {open && (
        <TaskDetailEditDialog
          task={task}
          mode={dev.startInEdit ? "edit" : "view"}
          isOpen={open}
          onClose={() => setOpen(false)}
          simulateError={dev.simulateError}
          onUpdated={(updated) => {
            setUpdatedTasks((p) => ({ ...p, [updated._id]: updated }));
            setOpen(false);
          }}
        />
      )}

      {/* Dev */}
      <DevPanel controls={dev} onChange={(c) => { setDev((p) => ({ ...p, ...c })); setOpen(false); setTimeout(() => setOpen(true), 80); }} />
    </div>
  );
}
