"use client";

import React, { useReducer, useRef, useState } from "react";

// ─── TYPES ────────────────────────────────────────────────────────────────────
type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
type TaskPriority = "low" | "medium" | "high" | "urgent";
type TaskType =
  | "extract_certificate"
  | "file_appeal"
  | "court_submission"
  | "serve_notice"
  | "client_meeting"
  | "document_collection"
  | "other";

interface IUserRef {
  _id: string;
  firstName: string;
  lastName: string;
}
interface ICaseRef {
  _id: string;
  internalFileNumber: string;
  caseSubject: string;
  client: { _id: string; fullNameAr: string; clientType: "individual" | "company" };
  status: "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
}
interface ITaskAttachment {
  name: string;
  url: string;
  uploadedAt: string;
}
interface ITask {
  _id: string;
  tenant: string;
  case: ICaseRef | null;
  title: string;
  description?: string;
  taskType: TaskType;
  assignedTo: IUserRef;
  assignedBy: IUserRef;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  completedAt: string | null;
  attachments: ITaskAttachment[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

type DialogMode = "create" | "detail" | null;
type BoardUiAction =
  | { type: "MOVE_CARD"; payload: { taskId: string; toStatus: TaskStatus } }
  | { type: "SET_FILTER"; payload: Partial<BoardUiState["filters"]> }
  | { type: "CLEAR_FILTERS" }
  | { type: "OPEN_CREATE" }
  | { type: "OPEN_CREATE_WITH_STATUS"; payload: TaskStatus }
  | { type: "OPEN_DETAIL"; payload: string }
  | { type: "CLOSE_DIALOG" }
  | { type: "DISMISS_OVERDUE_BANNER" };

interface BoardUiState {
  tasks: ITask[];
  dialogMode: DialogMode;
  selectedTaskId: string | null;
  presetStatus: TaskStatus | null;
  filters: {
    assignedTo: string;
    priority: string;
    caseId: string;
    showCompleted: boolean;
    showCancelled: boolean;
  };
  overdueDismissed: boolean;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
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
function getDueDateLabel(task: ITask): {
  label: string;
  color: "red" | "amber" | "neutral" | "green";
} {
  if (!task.dueDate) return { label: "بدون موعد", color: "neutral" };
  if (task.status === "completed")
    return {
      label: `اكتملت ${formatDate(task.completedAt ?? task.updatedAt)}`,
      color: "green",
    };
  const days = getDaysUntilDue(task.dueDate) ?? 0;
  if (days < 0) return { label: `متأخرة ${Math.abs(days)} يوم`, color: "red" };
  if (days === 0) return { label: "تنتهي اليوم", color: "red" };
  if (days <= 2) return { label: `خلال ${days} أيام`, color: "amber" };
  return { label: formatDate(task.dueDate), color: "neutral" };
}
function getPriorityConfig(p: TaskPriority): {
  label: string;
  bar: string;
  badge: string;
} {
  const map: Record<TaskPriority, { label: string; bar: string; badge: string }> = {
    urgent: { label: "عاجلة", bar: "bg-red-500", badge: "bg-red-100 text-red-800" },
    high: { label: "عالية", bar: "bg-orange-500", badge: "bg-orange-100 text-orange-800" },
    medium: { label: "متوسطة", bar: "bg-amber-500", badge: "bg-amber-100 text-amber-700" },
    low: { label: "منخفضة", bar: "bg-neutral-300", badge: "bg-neutral-100 text-neutral-500" },
  };
  return map[p];
}
function getTaskTypeLabel(t: TaskType): string {
  const map: Record<TaskType, string> = {
    extract_certificate: "استخراج شهادة",
    file_appeal: "تقديم طعن",
    court_submission: "تقديم للمحكمة",
    serve_notice: "إعلان قضائي",
    client_meeting: "اجتماع موكل",
    document_collection: "جمع مستندات",
    other: "أخرى",
  };
  return map[t];
}
function getInitials(u: IUserRef): string {
  return (u.firstName[0] ?? "") + (u.lastName[0] ?? "");
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];
const MOCK_CASES_REF: ICaseRef[] = [
  {
    _id: "c1",
    internalFileNumber: "MLF-2025-047",
    caseSubject: "نزاع تجاري على عقد توريد",
    client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة", clientType: "company" },
    status: "active",
  },
  {
    _id: "c2",
    internalFileNumber: "MLF-2025-031",
    caseSubject: "دعوى إخلاء مسكن",
    client: { _id: "cl1", fullNameAr: "أحمد منصور كمال", clientType: "individual" },
    status: "adjourned",
  },
  {
    _id: "c3",
    internalFileNumber: "MLF-2024-089",
    caseSubject: "استئناف — دعوى استرداد",
    client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة", clientType: "company" },
    status: "active",
  },
  {
    _id: "c4",
    internalFileNumber: "MLF-2025-061",
    caseSubject: "مطالبة بدين — شيك مرتجع",
    client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر", clientType: "individual" },
    status: "active",
  },
];

const D = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString().split("T")[0]!;

const INITIAL_TASKS: ITask[] = [
  {
    _id: "t1", tenant: "t1", case: MOCK_CASES_REF[0]!,
    title: "إعداد مذكرة المرافعة الختامية",
    description: "إعداد مذكرة مرافعة شاملة تتضمن الوقائع والطلبات والأدلة القانونية",
    taskType: "court_submission", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "urgent", dueDate: D(1), completedAt: null,
    attachments: [], notes: "يجب تسليمها قبل الجلسة القادمة بـ ٢٤ ساعة",
    createdAt: D(-3), updatedAt: D(-1),
  },
  {
    _id: "t2", tenant: "t1", case: MOCK_CASES_REF[1]!,
    title: "تحضير قائمة مستندات الجلسة القادمة",
    taskType: "document_collection", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "high", dueDate: D(3), completedAt: null,
    attachments: [], createdAt: D(-5), updatedAt: D(-5),
  },
  {
    _id: "t3", tenant: "t1", case: null,
    title: "اجتماع شهري بفريق المكتب",
    description: "مناقشة القضايا الجارية وتوزيع المهام للأسبوع القادم",
    taskType: "client_meeting", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "medium", dueDate: D(7), completedAt: null,
    attachments: [], createdAt: D(-2), updatedAt: D(-2),
  },
  {
    _id: "t4", tenant: "t1", case: MOCK_CASES_REF[3]!,
    title: "استخراج شهادة عدم محكومية للموكل",
    taskType: "extract_certificate", assignedTo: MOCK_LAWYERS[2]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "low", dueDate: D(14), completedAt: null,
    attachments: [], createdAt: D(-1), updatedAt: D(-1),
  },
  {
    _id: "t5", tenant: "t1", case: MOCK_CASES_REF[0]!,
    title: "متابعة تحصيل الأتعاب من الموكل",
    taskType: "other", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "pending", priority: "high", dueDate: D(-5), completedAt: null,
    attachments: [], notes: "مبلغ ٧٠٠٠ ج.م. متأخر السداد",
    createdAt: D(-10), updatedAt: D(-10),
  },
  {
    _id: "t6", tenant: "t1", case: MOCK_CASES_REF[0]!,
    title: "مراجعة عقد التوريد وتحديد بنود الإخلال",
    description: "مراجعة قانونية كاملة للعقد وتحديد بنود الإخلال التي يمكن الاحتجاج بها",
    taskType: "document_collection", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "in_progress", priority: "urgent", dueDate: D(0), completedAt: null,
    attachments: [{ name: "عقد التوريد الأصلي.pdf", url: "#", uploadedAt: D(-2) }],
    createdAt: D(-7), updatedAt: D(-1),
  },
  {
    _id: "t7", tenant: "t1", case: MOCK_CASES_REF[2]!,
    title: "إعداد صحيفة الاستئناف",
    taskType: "file_appeal", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "in_progress", priority: "high", dueDate: D(5), completedAt: null,
    attachments: [], createdAt: D(-8), updatedAt: D(-3),
  },
  {
    _id: "t8", tenant: "t1", case: null,
    title: "تحديث قاعدة بيانات ملفات العملاء",
    taskType: "other", assignedTo: MOCK_LAWYERS[2]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "in_progress", priority: "low", dueDate: D(10), completedAt: null,
    attachments: [], createdAt: D(-4), updatedAt: D(-2),
  },
  {
    _id: "t9", tenant: "t1", case: MOCK_CASES_REF[1]!,
    title: "إعلان الخصم بصحيفة الدعوى",
    taskType: "serve_notice", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "completed", priority: "high", dueDate: D(-20), completedAt: D(-18),
    attachments: [{ name: "إيصال الإعلان.pdf", url: "#", uploadedAt: D(-18) }],
    createdAt: D(-25), updatedAt: D(-18),
  },
  {
    _id: "t10", tenant: "t1", case: MOCK_CASES_REF[0]!,
    title: "جمع مستندات العميل — شهادات الشهود",
    taskType: "document_collection", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "completed", priority: "medium", dueDate: D(-45), completedAt: D(-43),
    attachments: [], createdAt: D(-50), updatedAt: D(-43),
  },
  {
    _id: "t11", tenant: "t1", case: null,
    title: "تجديد رخصة مزاولة المهنة",
    taskType: "extract_certificate", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "completed", priority: "urgent", dueDate: D(-60), completedAt: D(-62),
    attachments: [], createdAt: D(-70), updatedAt: D(-62),
  },
  {
    _id: "t12", tenant: "t1", case: MOCK_CASES_REF[1]!,
    title: "طلب وقف تنفيذ الحكم الابتدائي",
    taskType: "file_appeal", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!,
    status: "cancelled", priority: "high", dueDate: D(-30), completedAt: null,
    attachments: [], notes: "تم الاستغناء عنه بعد التسوية الودية",
    createdAt: D(-35), updatedAt: D(-28),
  },
];

// ─── MOCK HOOKS ───────────────────────────────────────────────────────────────
function useGetTasksQuery(
  _params: object,
  opts: { simulateLoading: boolean; simulateEmpty: boolean }
): { data: ITask[] | undefined; isLoading: boolean; isError: boolean; refetch: () => void } {
  const [state, setState] = React.useState<{
    data: ITask[] | undefined;
    isLoading: boolean;
    isError: boolean;
  }>({ data: undefined, isLoading: true, isError: false });

  React.useEffect(() => {
    if (opts.simulateLoading) {
      setState({ data: undefined, isLoading: true, isError: false });
      return;
    }
    setState({ data: undefined, isLoading: true, isError: false });
    const t = setTimeout(() => {
      setState({
        data: opts.simulateEmpty ? [] : INITIAL_TASKS,
        isLoading: false,
        isError: false,
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [opts.simulateLoading, opts.simulateEmpty]);

  return { ...state, refetch: () => {} };
}

// ─── REDUCER ─────────────────────────────────────────────────────────────────
const initialUiState: BoardUiState = {
  tasks: [],
  dialogMode: null,
  selectedTaskId: null,
  presetStatus: null,
  filters: {
    assignedTo: "",
    priority: "",
    caseId: "",
    showCompleted: false,
    showCancelled: false,
  },
  overdueDismissed: false,
};

function boardReducer(state: BoardUiState, action: BoardUiAction): BoardUiState {
  switch (action.type) {
    case "MOVE_CARD":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t._id === action.payload.taskId
            ? { ...t, status: action.payload.toStatus }
            : t
        ),
      };
    case "SET_FILTER":
      return { ...state, filters: { ...state.filters, ...action.payload } };
    case "CLEAR_FILTERS":
      return { ...state, filters: initialUiState.filters };
    case "OPEN_CREATE":
      return { ...state, dialogMode: "create", selectedTaskId: null, presetStatus: null };
    case "OPEN_CREATE_WITH_STATUS":
      return { ...state, dialogMode: "create", selectedTaskId: null, presetStatus: action.payload };
    case "OPEN_DETAIL":
      return { ...state, dialogMode: "detail", selectedTaskId: action.payload };
    case "CLOSE_DIALOG":
      return { ...state, dialogMode: null, selectedTaskId: null, presetStatus: null };
    case "DISMISS_OVERDUE_BANNER":
      return { ...state, overdueDismissed: true };
    default:
      return state;
  }
}

// ─── TOAST ───────────────────────────────────────────────────────────────────
interface ToastMsg { id: number; message: string; type: "success" | "error" }
let toastIdCounter = 0;

function useToasts() {
  const [toasts, setToasts] = React.useState<ToastMsg[]>([]);
  const add = React.useCallback(
    (message: string, type: "success" | "error" = "success") => {
      const id = ++toastIdCounter;
      setToasts((p) => [...p, { id, message, type }]);
      setTimeout(
        () => setToasts((p) => p.filter((t) => t.id !== id)),
        type === "success" ? 4000 : 6000
      );
    },
    []
  );
  return { toasts, add };
}

// ─── COLUMN CONFIG ────────────────────────────────────────────────────────────
const COLUMNS: {
  status: TaskStatus;
  label: string;
  headerBg: string;
  headerBorder: string;
  strip: string;
}[] = [
  { status: "pending", label: "قيد الانتظار", headerBg: "bg-amber-50", headerBorder: "border-amber-200", strip: "bg-amber-400" },
  { status: "in_progress", label: "قيد التنفيذ", headerBg: "bg-blue-50", headerBorder: "border-blue-200", strip: "bg-blue-500" },
  { status: "completed", label: "مكتملة", headerBg: "bg-green-50", headerBorder: "border-green-200", strip: "bg-green-500" },
  { status: "cancelled", label: "ملغاة", headerBg: "bg-neutral-50", headerBorder: "border-neutral-200", strip: "bg-neutral-300" },
];

// ─── STATUS LABEL MAP ─────────────────────────────────────────────────────────
const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "قيد الانتظار",
  in_progress: "قيد التنفيذ",
  completed: "مكتملة",
  cancelled: "ملغاة",
};
const STATUS_DOT: Record<TaskStatus, string> = {
  pending: "bg-amber-400",
  in_progress: "bg-blue-500",
  completed: "bg-green-500",
  cancelled: "bg-neutral-400",
};

// ─── OVERDUE BANNER ───────────────────────────────────────────────────────────
function OverdueAlertBanner({
  tasks,
  onDismiss,
}: {
  tasks: ITask[];
  onDismiss: () => void;
}) {
  const overdue = tasks.filter(isOverdue);
  if (overdue.length === 0) return null;
  const shown = overdue.slice(0, 3);
  const extra = overdue.length - 3;
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3 relative">
      <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-red-800 mb-1">
          {overdue.length} مهام متأخرة عن موعدها
        </p>
        <ul className="space-y-0.5">
          {shown.map((t) => {
            const days = Math.abs(getDaysUntilDue(t.dueDate) ?? 0);
            return (
              <li key={t._id} className="text-xs text-red-700">
                • {t.title} — متأخرة {days} يوم — {t.assignedTo.firstName} {t.assignedTo.lastName}
              </li>
            );
          })}
          {extra > 0 && (
            <li className="text-xs text-red-500 font-medium cursor-pointer hover:underline">
              و {extra} أخرى
            </li>
          )}
        </ul>
      </div>
      <button
        onClick={onDismiss}
        className="absolute top-3 left-3 text-red-400 hover:text-red-600 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ─── FILTER BAR ───────────────────────────────────────────────────────────────
function BoardFilterBar({
  filters,
  onChange,
  onClear,
}: {
  filters: BoardUiState["filters"];
  onChange: (f: Partial<BoardUiState["filters"]>) => void;
  onClear: () => void;
}) {
  const hasActive =
    filters.assignedTo !== "" ||
    filters.priority !== "" ||
    filters.caseId !== "" ||
    filters.showCompleted ||
    filters.showCancelled;

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4" dir="rtl">
      <select
        value={filters.assignedTo}
        onChange={(e) => onChange({ assignedTo: e.target.value })}
        className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
      >
        <option value="">المسؤول: الكل</option>
        {MOCK_LAWYERS.map((l) => (
          <option key={l._id} value={l._id}>
            {l.firstName} {l.lastName}
          </option>
        ))}
      </select>

      <select
        value={filters.priority}
        onChange={(e) => onChange({ priority: e.target.value })}
        className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
      >
        <option value="">الأولوية: الكل</option>
        <option value="urgent">عاجلة</option>
        <option value="high">عالية</option>
        <option value="medium">متوسطة</option>
        <option value="low">منخفضة</option>
      </select>

      <select
        value={filters.caseId}
        onChange={(e) => onChange({ caseId: e.target.value })}
        className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
      >
        <option value="">القضية: الكل</option>
        <option value="none">بدون قضية</option>
        {MOCK_CASES_REF.map((c) => (
          <option key={c._id} value={c._id}>
            {c.internalFileNumber}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer select-none">
        <div
          onClick={() => onChange({ showCompleted: !filters.showCompleted })}
          className={`relative w-9 h-5 rounded-full transition-colors ${filters.showCompleted ? "bg-[#0F2544]" : "bg-neutral-300"}`}
        >
          <div
            className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${filters.showCompleted ? "translate-x-1" : "translate-x-4"}`}
          />
        </div>
        عرض المكتملة
      </label>

      <label className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer select-none">
        <div
          onClick={() => onChange({ showCancelled: !filters.showCancelled })}
          className={`relative w-9 h-5 rounded-full transition-colors ${filters.showCancelled ? "bg-[#0F2544]" : "bg-neutral-300"}`}
        >
          <div
            className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${filters.showCancelled ? "translate-x-1" : "translate-x-4"}`}
          />
        </div>
        عرض الملغاة
      </label>

      {hasActive && (
        <button
          onClick={onClear}
          className="flex items-center gap-1 h-9 px-3 text-sm text-neutral-500 hover:text-neutral-700 rounded-md hover:bg-neutral-100 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          مسح
        </button>
      )}
    </div>
  );
}

// ─── BOARD STATS ──────────────────────────────────────────────────────────────
function BoardStats({ tasks }: { tasks: ITask[] }) {
  const active = tasks.filter((t) => t.status === "pending" || t.status === "in_progress").length;
  const thisMonth = tasks.filter((t) => {
    if (t.status !== "completed" || !t.completedAt) return false;
    const d = new Date(t.completedAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const overdue = tasks.filter(isOverdue).length;

  return (
    <div className="flex items-center gap-3 mb-3 flex-wrap" dir="rtl">
      <span className="text-xs text-neutral-500 bg-neutral-100 px-3 py-1 rounded-full">
        {active} مهمة نشطة
      </span>
      <span className="text-xs text-neutral-500 bg-neutral-100 px-3 py-1 rounded-full">
        {thisMonth} مكتملة هذا الشهر
      </span>
      {overdue > 0 && (
        <span className="text-xs text-red-600 bg-red-50 px-3 py-1 rounded-full font-medium">
          {overdue} متأخرة
        </span>
      )}
    </div>
  );
}

// ─── TASK DUE DATE LABEL ──────────────────────────────────────────────────────
function TaskDueDateLabel({ task }: { task: ITask }) {
  const { label, color } = getDueDateLabel(task);
  const colorMap = {
    red: "text-red-600",
    amber: "text-amber-600",
    green: "text-green-600",
    neutral: "text-neutral-400",
  };
  const iconMap = {
    red: (
      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    ),
    amber: (
      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    green: (
      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    neutral: (
      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  };
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${colorMap[color]}`}>
      {iconMap[color]}
      {label}
    </span>
  );
}

// ─── TASK CARD ────────────────────────────────────────────────────────────────
interface TaskCardProps {
  task: ITask;
  onDragStart: (taskId: string) => void;
  onClick: () => void;
  onMove: (taskId: string, toStatus: TaskStatus) => void;
  onDelete: (taskId: string) => void;
  isDragging: boolean;
}

function TaskCard({ task, onDragStart, onClick, onMove, onDelete, isDragging }: TaskCardProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [moveSubmenu, setMoveSubmenu] = React.useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pc = getPriorityConfig(task.priority);
  const overdue = isOverdue(task);

  React.useEffect(() => {
    if (!menuOpen) return;
    function handle(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setMoveSubmenu(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [menuOpen]);

  const otherStatuses = COLUMNS.filter((c) => c.status !== task.status);

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        onDragStart(task._id);
      }}
      onClick={onClick}
      className={`bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4 cursor-grab hover:shadow-md transition-all group relative
        border-r-4 ${isDragging ? "opacity-50 ring-2 ring-[#C9A84C]/50" : ""}
        ${pc.bar === "bg-red-500" ? "border-r-red-500" : pc.bar === "bg-orange-500" ? "border-r-orange-500" : pc.bar === "bg-amber-500" ? "border-r-amber-500" : "border-r-neutral-300"}
      `}
    >
      {/* Top row */}
      <div className="flex items-start justify-between">
        <span className="text-xs text-neutral-400 uppercase tracking-wide leading-none">
          {getTaskTypeLabel(task.taskType)}
        </span>
        <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => { setMenuOpen(!menuOpen); setMoveSubmenu(false); }}
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01" />
            </svg>
          </button>
          {menuOpen && (
            <div className="absolute left-0 top-8 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 w-44" dir="rtl">
              <button
                onClick={() => { onClick(); setMenuOpen(false); }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                عرض التفاصيل
              </button>
              <button
                onClick={() => { onClick(); setMenuOpen(false); }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                تعديل
              </button>
              <div className="relative">
                <button
                  onClick={() => setMoveSubmenu(!moveSubmenu)}
                  className="flex items-center justify-between w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                    نقل إلى...
                  </span>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                {moveSubmenu && (
                  <div className="absolute right-full top-0 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 w-40 mr-1">
                    {otherStatuses.map((col) => (
                      <button
                        key={col.status}
                        onClick={() => {
                          onMove(task._id, col.status);
                          setMenuOpen(false);
                          setMoveSubmenu(false);
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
                      >
                        <span className={`w-2 h-2 rounded-full ${STATUS_DOT[col.status]}`} />
                        {col.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t border-[#E4E2DC] my-1" />
              <button
                onClick={() => { onDelete(task._id); setMenuOpen(false); }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                حذف
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Title */}
      <p className={`text-sm font-semibold mt-1 line-clamp-2 ${overdue ? "text-red-700" : "text-neutral-800"}`}>
        {overdue && (
          <svg className="w-3 h-3 inline ml-1 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        )}
        {task.title}
      </p>

      {/* Case ref */}
      {task.case && (
        <div className="flex items-center gap-1.5 mt-2">
          <svg className="w-3 h-3 text-neutral-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
          </svg>
          <code className="font-mono text-xs text-[#0F2544] bg-neutral-100 px-1.5 py-0.5 rounded">
            {task.case.internalFileNumber}
          </code>
          <span className="text-xs text-neutral-500 truncate"> — {task.case.client.fullNameAr}</span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#E4E2DC]/60">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-medium text-[#0F2544]">
            {getInitials(task.assignedTo)}
          </div>
          <span className="text-xs text-neutral-500">
            {task.assignedTo.firstName}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {task.attachments.length > 0 && (
            <span className="flex items-center gap-1 text-xs text-neutral-400">
              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              {task.attachments.length}
            </span>
          )}
          <TaskDueDateLabel task={task} />
        </div>
      </div>
    </div>
  );
}

// ─── KANBAN COLUMN ────────────────────────────────────────────────────────────
interface KanbanColumnProps {
  status: TaskStatus;
  label: string;
  headerBg: string;
  headerBorder: string;
  strip: string;
  tasks: ITask[];
  dragOver: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onCardDragStart: (taskId: string) => void;
  onCardClick: (taskId: string) => void;
  onCardMove: (taskId: string, toStatus: TaskStatus) => void;
  onCardDelete: (taskId: string) => void;
  onAddTask: () => void;
  draggingId: string | null;
  isLoading: boolean;
}

function KanbanColumn({
  status, label, headerBg, headerBorder, strip,
  tasks, dragOver,
  onDragOver, onDragLeave, onDrop,
  onCardDragStart, onCardClick, onCardMove, onCardDelete,
  onAddTask, draggingId, isLoading,
}: KanbanColumnProps) {
  return (
    <div className="flex flex-col min-w-0">
      {/* Column Header */}
      <div
        className={`${headerBg} border ${headerBorder} rounded-t-xl p-4 flex items-center justify-between relative overflow-hidden`}
      >
        <div className={`absolute right-0 top-0 bottom-0 w-1 ${strip}`} />
        <div className="flex items-center gap-2 pr-2">
          <span className="text-sm font-semibold text-neutral-700">{label}</span>
          <span className="text-xs font-medium bg-white/70 text-neutral-600 px-2 py-0.5 rounded-full border border-neutral-200">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={onAddTask}
          className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-600 hover:bg-white/60 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Column Body */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`flex-1 border border-t-0 rounded-b-xl p-3 space-y-2 overflow-y-auto min-h-[400px] max-h-[calc(100vh-340px)] transition-colors
          ${dragOver
            ? "bg-[#C9A84C]/5 border-dashed border-[#C9A84C]/40 border-2"
            : "bg-neutral-50/50 border-[#E4E2DC]"
          }`}
      >
        {isLoading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-neutral-100 rounded-xl animate-pulse" />
          ))
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center">
            <svg className="w-8 h-8 text-neutral-200 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="text-xs text-neutral-400 mb-2">لا توجد مهام</p>
            <button
              onClick={onAddTask}
              className="text-xs text-[#C9A84C] hover:underline cursor-pointer"
            >
              + إضافة
            </button>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              isDragging={draggingId === task._id}
              onDragStart={onCardDragStart}
              onClick={() => onCardClick(task._id)}
              onMove={onCardMove}
              onDelete={onCardDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

// ─── CREATE TASK DIALOG ───────────────────────────────────────────────────────
function CreateTaskDialog({
  isOpen,
  presetStatus,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  presetStatus: TaskStatus | null;
  onClose: () => void;
  onCreated: (task: ITask) => void;
}) {
  const [form, setForm] = React.useState({
    title: "",
    taskType: "other" as TaskType,
    priority: "medium" as TaskPriority,
    status: presetStatus ?? ("pending" as TaskStatus),
    assignedTo: "u1",
    dueDate: "",
    caseId: "",
    description: "",
  });
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) setForm((f) => ({ ...f, status: presetStatus ?? "pending" }));
  }, [isOpen, presetStatus]);

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      const lawyer = MOCK_LAWYERS.find((l) => l._id === form.assignedTo) ?? MOCK_LAWYERS[0]!;
      const caseRef = form.caseId ? MOCK_CASES_REF.find((c) => c._id === form.caseId) ?? null : null;
      const newTask: ITask = {
        _id: "t" + Date.now(),
        tenant: "t1",
        case: caseRef,
        title: form.title,
        description: form.description || undefined,
        taskType: form.taskType,
        assignedTo: lawyer,
        assignedBy: MOCK_LAWYERS[0]!,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
        completedAt: null,
        attachments: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onCreated(newTask);
      setSaving(false);
      onClose();
    }, 900);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <h2 className="text-[18px] font-semibold text-[#0F2544]">إضافة مهمة جديدة</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">عنوان المهمة *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="أدخل عنوان المهمة..."
              className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">نوع المهمة</label>
              <select value={form.taskType} onChange={(e) => setForm({ ...form, taskType: e.target.value as TaskType })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                <option value="court_submission">تقديم للمحكمة</option>
                <option value="document_collection">جمع مستندات</option>
                <option value="file_appeal">تقديم طعن</option>
                <option value="serve_notice">إعلان قضائي</option>
                <option value="extract_certificate">استخراج شهادة</option>
                <option value="client_meeting">اجتماع موكل</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">الأولوية</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                <option value="urgent">عاجلة</option>
                <option value="high">عالية</option>
                <option value="medium">متوسطة</option>
                <option value="low">منخفضة</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">المسؤول</label>
              <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                {MOCK_LAWYERS.map((l) => (
                  <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">تاريخ الاستحقاق</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">القضية (اختياري)</label>
            <select value={form.caseId} onChange={(e) => setForm({ ...form, caseId: e.target.value })}
              className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
              <option value="">بدون قضية</option>
              {MOCK_CASES_REF.map((c) => (
                <option key={c._id} value={c._id}>{c.internalFileNumber} — {c.client.fullNameAr}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">وصف (اختياري)</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2} placeholder="تفاصيل إضافية..."
              className="w-full rounded-md border border-[#E4E2DC] px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">
              إلغاء
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 h-9 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  جاري الحفظ...
                </>
              ) : "حفظ المهمة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── TASK DETAIL DIALOG ───────────────────────────────────────────────────────
function TaskDetailDialog({
  taskId,
  tasks,
  isOpen,
  onClose,
}: {
  taskId: string | null;
  tasks: ITask[];
  isOpen: boolean;
  onClose: () => void;
}) {
  const task = tasks.find((t) => t._id === taskId);
  if (!isOpen || !task) return null;
  const pc = getPriorityConfig(task.priority);
  const overdue = isOverdue(task);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-[#E4E2DC] sticky top-0 bg-white z-10 rounded-t-2xl">
          <div className="flex-1 min-w-0 pr-4">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs text-neutral-400 uppercase tracking-wide">{getTaskTypeLabel(task.taskType)}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pc.badge}`}>{pc.label}</span>
              {overdue && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-100 text-red-800">متأخرة</span>
              )}
            </div>
            <h2 className="text-[18px] font-semibold text-[#0F2544] leading-snug">{task.title}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 flex-shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Meta grid */}
          <div className="grid grid-cols-2 gap-4">
            {[
              {
                label: "الحالة",
                value: (
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    task.status === "pending" ? "bg-amber-100 text-amber-800"
                    : task.status === "in_progress" ? "bg-blue-100 text-blue-800"
                    : task.status === "completed" ? "bg-green-100 text-green-800"
                    : "bg-neutral-100 text-neutral-500"
                  }`}>
                    {STATUS_LABELS[task.status]}
                  </span>
                ),
              },
              {
                label: "تاريخ الاستحقاق",
                value: <TaskDueDateLabel task={task} />,
              },
              {
                label: "المسؤول",
                value: (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-medium text-[#0F2544]">
                      {getInitials(task.assignedTo)}
                    </div>
                    <span className="text-sm text-neutral-700">{task.assignedTo.firstName} {task.assignedTo.lastName}</span>
                  </div>
                ),
              },
              {
                label: "تاريخ الإنشاء",
                value: <span className="text-sm text-neutral-500 font-mono">{formatDate(task.createdAt)}</span>,
              },
            ].map((item, i) => (
              <div key={i}>
                <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide mb-1">{item.label}</p>
                <div>{item.value}</div>
              </div>
            ))}
          </div>

          {/* Case */}
          {task.case && (
            <div className="bg-neutral-50 rounded-xl p-4 border border-[#E4E2DC]">
              <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide mb-2">القضية المرتبطة</p>
              <div className="flex items-center gap-3">
                <code className="font-mono text-sm text-[#0F2544] bg-white px-2 py-1 rounded border border-[#E4E2DC]">
                  {task.case.internalFileNumber}
                </code>
                <div>
                  <p className="text-sm font-medium text-neutral-700">{task.case.caseSubject}</p>
                  <p className="text-xs text-neutral-500">{task.case.client.fullNameAr}</p>
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          {task.description && (
            <div>
              <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide mb-2">الوصف</p>
              <p className="text-sm text-neutral-700 leading-relaxed">{task.description}</p>
            </div>
          )}

          {/* Notes */}
          {task.notes && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-xs font-medium text-amber-700 uppercase tracking-wide mb-1">ملاحظات</p>
              <p className="text-sm text-amber-800">{task.notes}</p>
            </div>
          )}

          {/* Attachments */}
          {task.attachments.length > 0 && (
            <div>
              <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide mb-2">المرفقات ({task.attachments.length})</p>
              <div className="space-y-2">
                {task.attachments.map((att, i) => (
                  <div key={i} className="flex items-center gap-3 bg-neutral-50 rounded-lg p-3 border border-[#E4E2DC]">
                    <svg className="w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    <span className="text-sm text-neutral-700 flex-1">{att.name}</span>
                    <span className="text-xs text-neutral-400 font-mono">{formatDate(att.uploadedAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E4E2DC] flex gap-3">
          <button onClick={onClose}
            className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">
            إغلاق
          </button>
          <button
            className="flex-1 h-9 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">
            تعديل المهمة
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────
interface DevControls {
  simulateLoading: boolean;
  simulateEmpty: boolean;
  showOverdueBanner: boolean;
}

function DevControlsPanel({
  controls,
  onChange,
}: {
  controls: DevControls;
  onChange: (c: Partial<DevControls>) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 left-4 z-50">
      {open ? (
        <div className="bg-[#071829] text-white rounded-xl shadow-xl p-4 w-56" dir="ltr">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono font-bold text-[#C9A84C]">DEV CONTROLS</span>
            <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white text-xs">✕</button>
          </div>
          {(
            [
              ["simulateLoading", "Simulate Loading"],
              ["simulateEmpty", "Simulate Empty"],
              ["showOverdueBanner", "Force Overdue Banner"],
            ] as [keyof DevControls, string][]
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 mb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={controls[key]}
                onChange={(e) => onChange({ [key]: e.target.checked })}
                className="accent-[#C9A84C]"
              />
              <span className="text-xs text-white/80">{label}</span>
            </label>
          ))}
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="bg-[#071829] text-[#C9A84C] text-xs font-mono px-3 py-2 rounded-lg shadow-lg hover:bg-[#0F2544] transition-colors"
        >
          ⚙ DEV
        </button>
      )}
    </div>
  );
}

// ─── TOASTS RENDERER ─────────────────────────────────────────────────────────
function ToastsRenderer({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2" dir="rtl">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-fade-in
            ${t.type === "success" ? "bg-[#0F2544] text-white" : "bg-red-600 text-white"}`}
        >
          {t.type === "success" ? (
            <svg className="w-4 h-4 text-[#C9A84C]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
          {t.message}
        </div>
      ))}
    </div>
  );
}

// ─── SIDEBAR NAV ──────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { group: "الرئيسية", items: [{ label: "لوحة التحكم", icon: "dashboard", active: false }] },
  {
    group: "إدارة القضايا",
    items: [
      { label: "العملاء", icon: "users", active: false },
      { label: "التوكيلات", icon: "scroll", active: false },
      { label: "القضايا", icon: "briefcase", active: false },
      { label: "الجلسات", icon: "calendar", active: false },
    ],
  },
  {
    group: "التشغيل",
    items: [
      { label: "المهام", icon: "tasks", active: true },
      { label: "المالية", icon: "wallet", active: false },
    ],
  },
  { group: "الإعدادات", items: [{ label: "الإعدادات", icon: "settings", active: false }] },
];

function NavIcon({ icon }: { icon: string }) {
  const icons: Record<string, React.ReactNode> = {
    dashboard: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />,
    users: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />,
    scroll: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
    briefcase: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
    calendar: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />,
    tasks: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />,
    wallet: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />,
    settings: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />,
  };
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      {icons[icon]}
    </svg>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function TaskBoardPage() {
  const [devControls, setDevControls] = useState<DevControls>({
    simulateLoading: false,
    simulateEmpty: false,
    showOverdueBanner: true,
  });

  const { data: fetchedTasks, isLoading } = useGetTasksQuery(
    {},
    { simulateLoading: devControls.simulateLoading, simulateEmpty: devControls.simulateEmpty }
  );

  const [state, dispatch] = useReducer(boardReducer, {
    ...initialUiState,
    tasks: [],
  });

  // Sync fetched tasks into state
  React.useEffect(() => {
    if (fetchedTasks) {
      dispatch({ type: "MOVE_CARD", payload: { taskId: "__init__", toStatus: "pending" } });
      // Directly set tasks by overriding — use a special init action via closure
      setLocalTasks(fetchedTasks);
    }
  }, [fetchedTasks]);

  const [localTasks, setLocalTasks] = React.useState<ITask[]>([]);

  // Use localTasks for display (merged with optimistic moves)
  const allTasks = React.useMemo(() => {
    return localTasks.map((t) => {
      const moved = state.tasks.find((s) => s._id === t._id);
      return moved ?? t;
    }).concat(state.tasks.filter((s) => !localTasks.find((l) => l._id === s._id)));
  }, [localTasks, state.tasks]);

  const { toasts, add: addToast } = useToasts();
  const [dragOverStatus, setDragOverStatus] = React.useState<TaskStatus | null>(null);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);

  // Filter tasks
  const filteredTasks = React.useMemo(() => {
    return allTasks.filter((t) => {
      if (state.filters.assignedTo && t.assignedTo._id !== state.filters.assignedTo) return false;
      if (state.filters.priority && t.priority !== state.filters.priority) return false;
      if (state.filters.caseId === "none" && t.case !== null) return false;
      if (state.filters.caseId && state.filters.caseId !== "none" && t.case?._id !== state.filters.caseId) return false;
      return true;
    });
  }, [allTasks, state.filters]);

  const visibleColumns = COLUMNS.filter((col) => {
    if (col.status === "completed" && !state.filters.showCompleted) return false;
    if (col.status === "cancelled" && !state.filters.showCancelled) return false;
    return true;
  });

  const overdueTasks = allTasks.filter(isOverdue);
  const showOverdueBanner =
    devControls.showOverdueBanner && overdueTasks.length > 0 && !state.overdueDismissed;

  function handleDrop(e: React.DragEvent, toStatus: TaskStatus) {
    e.preventDefault();
    if (!draggingId) return;
    setDragOverStatus(null);
    dispatch({ type: "MOVE_CARD", payload: { taskId: draggingId, toStatus } });
    const col = COLUMNS.find((c) => c.status === toStatus);
    addToast(`تم النقل إلى ${col?.label ?? toStatus}`);
    setDraggingId(null);
  }

  function handleDelete(taskId: string) {
    setLocalTasks((prev) => prev.filter((t) => t._id !== taskId));
    addToast("تم حذف المهمة", "error");
  }

  function handleCreated(task: ITask) {
    setLocalTasks((prev) => [task, ...prev]);
    addToast("تم إضافة المهمة بنجاح");
  }

  const gridCols = visibleColumns.length === 4 ? "grid-cols-4" : visibleColumns.length === 3 ? "grid-cols-3" : visibleColumns.length === 2 ? "grid-cols-2" : "grid-cols-1";

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', sans-serif" }}>
      {/* Sidebar */}
      <aside className="fixed top-0 right-0 bottom-0 w-64 bg-[#0F2544] flex flex-col z-30">
        {/* Logo */}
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

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {NAV_ITEMS.map((group) => (
            <div key={group.group} className="mb-5">
              <p className="text-white/30 text-[10px] uppercase tracking-widest font-medium px-3 mb-2">
                {group.group}
              </p>
              {group.items.map((item) => (
                <button
                  key={item.label}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm font-medium mb-0.5 transition-colors
                    ${item.active
                      ? "bg-white/10 text-[#C9A84C]"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                    }`}
                >
                  <NavIcon icon={item.icon} />
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* User */}
        <div className="px-4 py-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-xs font-bold flex-shrink-0">
              م.س
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">محمد السيد</p>
              <p className="text-white/40 text-[10px]">مدير المكتب</p>
            </div>
            <button className="text-white/30 hover:text-white/60 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Top Bar */}
      <header className="fixed top-0 right-64 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 z-20">
        <nav className="flex items-center gap-1 text-sm" dir="rtl">
          <button className="text-neutral-500 hover:text-[#0F2544] transition-colors">الرئيسية</button>
          <span className="text-neutral-300 mx-1">‹</span>
          <span className="text-[#0F2544] font-medium">المهام</span>
        </nav>
        <div className="flex items-center gap-3">
          <button className="w-9 h-9 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
          <button className="w-9 h-9 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors relative">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>
          <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">
            م.س
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mr-64 mt-14 px-8 py-6 min-h-[calc(100vh-56px)]">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">لوحة المهام</h1>
            <p className="text-sm text-neutral-500 mt-1">إدارة ومتابعة مهام المكتب</p>
          </div>
          <div className="flex gap-3">
            <button className="flex items-center gap-2 h-9 px-4 rounded-md border border-[#0F2544] text-[#0F2544] text-sm font-medium hover:bg-neutral-50 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              قائمة
            </button>
            <button
              onClick={() => dispatch({ type: "OPEN_CREATE" })}
              className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              إضافة مهمة
            </button>
          </div>
        </div>

        {/* Overdue Banner */}
        {showOverdueBanner && (
          <OverdueAlertBanner
            tasks={allTasks}
            onDismiss={() => dispatch({ type: "DISMISS_OVERDUE_BANNER" })}
          />
        )}

        {/* Filter Bar */}
        <BoardFilterBar
          filters={state.filters}
          onChange={(f) => dispatch({ type: "SET_FILTER", payload: f })}
          onClear={() => dispatch({ type: "CLEAR_FILTERS" })}
        />

        {/* Board Stats */}
        <BoardStats tasks={allTasks} />

        {/* Kanban Board */}
        <div className={`grid ${gridCols} gap-4`}>
          {visibleColumns.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <KanbanColumn
                key={col.status}
                {...col}
                tasks={colTasks}
                dragOver={dragOverStatus === col.status}
                onDragOver={(e) => { e.preventDefault(); setDragOverStatus(col.status); }}
                onDragLeave={() => setDragOverStatus(null)}
                onDrop={(e) => handleDrop(e, col.status)}
                onCardDragStart={(id) => setDraggingId(id)}
                onCardClick={(id) => dispatch({ type: "OPEN_DETAIL", payload: id })}
                onCardMove={(taskId, toStatus) => {
                  dispatch({ type: "MOVE_CARD", payload: { taskId, toStatus } });
                  const target = COLUMNS.find((c) => c.status === toStatus);
                  addToast(`تم النقل إلى ${target?.label ?? toStatus}`);
                }}
                onCardDelete={handleDelete}
                onAddTask={() => dispatch({ type: "OPEN_CREATE_WITH_STATUS", payload: col.status })}
                draggingId={draggingId}
                isLoading={isLoading}
              />
            );
          })}
        </div>
      </main>

      {/* Dialogs */}
      <CreateTaskDialog
        isOpen={state.dialogMode === "create"}
        presetStatus={state.presetStatus}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
        onCreated={handleCreated}
      />
      <TaskDetailDialog
        taskId={state.selectedTaskId}
        tasks={allTasks}
        isOpen={state.dialogMode === "detail"}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
      />

      {/* Toasts */}
      <ToastsRenderer toasts={toasts} />

      {/* Dev Controls */}
      <DevControlsPanel
        controls={devControls}
        onChange={(c) => setDevControls((p) => ({ ...p, ...c }))}
      />
    </div>
  );
}
