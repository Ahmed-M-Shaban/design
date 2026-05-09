"use client";

import React, { useReducer, useState, useRef } from "react";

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
  _id: string; tenant: string;
  case: ICaseRef | null;
  title: string; description?: string;
  taskType: TaskType;
  assignedTo: IUserRef; assignedBy: IUserRef;
  status: TaskStatus; priority: TaskPriority;
  dueDate: string | null; completedAt: string | null;
  attachments: ITaskAttachment[];
  notes?: string;
  createdAt: string; updatedAt: string;
}

type TasksListUiAction =
  | { type: "SET_FILTER"; payload: Partial<TasksListUiState["filters"]> }
  | { type: "CLEAR_FILTERS" }
  | { type: "SET_PAGE"; payload: number }
  | { type: "OPEN_CREATE" }
  | { type: "OPEN_DETAIL"; payload: string }
  | { type: "OPEN_COMPLETE"; payload: string }
  | { type: "OPEN_CANCEL"; payload: string }
  | { type: "OPEN_DELETE"; payload: string }
  | { type: "CLOSE_DIALOG" }
  | { type: "UPDATE_TASK"; payload: ITask }
  | { type: "DELETE_TASK"; payload: string }
  | { type: "ADD_TASK"; payload: ITask };

interface TasksListUiState {
  tasks: ITask[];
  dialogMode: "create" | "detail" | "complete" | "cancel" | "delete" | null;
  selectedTaskId: string | null;
  filters: {
    search: string; status: string; priority: string;
    assignedTo: string; caseId: string;
    dueDateFrom: string; dueDateTo: string; overdue: boolean;
  };
  pagination: { page: number; limit: number };
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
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
function getPriorityConfig(p: TaskPriority): { label: string; bar: string; badge: string } {
  const map: Record<TaskPriority, { label: string; bar: string; badge: string }> = {
    urgent: { label: "عاجلة",  bar: "bg-red-500",     badge: "bg-red-100 text-red-800" },
    high:   { label: "عالية",  bar: "bg-orange-500",  badge: "bg-orange-100 text-orange-800" },
    medium: { label: "متوسطة", bar: "bg-amber-500",   badge: "bg-amber-100 text-amber-700" },
    low:    { label: "منخفضة", bar: "bg-neutral-300", badge: "bg-neutral-100 text-neutral-500" },
  };
  return map[p];
}
function getTaskTypeLabel(t: TaskType): string {
  const map: Record<TaskType, string> = {
    extract_certificate: "استخراج شهادة", file_appeal: "تقديم طعن",
    court_submission: "تقديم للمحكمة", serve_notice: "إعلان قضائي",
    client_meeting: "اجتماع موكل", document_collection: "جمع مستندات", other: "أخرى",
  };
  return map[t];
}
function getStatusConfig(s: TaskStatus): { label: string; cls: string } {
  const map: Record<TaskStatus, { label: string; cls: string }> = {
    pending:     { label: "قيد الانتظار", cls: "bg-amber-100 text-amber-800" },
    in_progress: { label: "قيد التنفيذ",  cls: "bg-blue-100 text-blue-800" },
    completed:   { label: "مكتملة",       cls: "bg-green-100 text-green-800" },
    cancelled:   { label: "ملغاة",        cls: "bg-neutral-100 text-neutral-500" },
  };
  return map[s];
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
function useGetTasksQuery(opts: { simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean }) {
  const [state, setState] = React.useState<{ data: ITask[] | undefined; isLoading: boolean; isError: boolean }>
    ({ data: undefined, isLoading: true, isError: false });

  React.useEffect(() => {
    if (opts.simulateLoading) { setState({ data: undefined, isLoading: true, isError: false }); return; }
    setState({ data: undefined, isLoading: true, isError: false });
    const t = setTimeout(() => {
      if (opts.simulateError) { setState({ data: undefined, isLoading: false, isError: true }); return; }
      setState({ data: opts.simulateEmpty ? [] : MOCK_TASKS, isLoading: false, isError: false });
    }, 1200);
    return () => clearTimeout(t);
  }, [opts.simulateLoading, opts.simulateError, opts.simulateEmpty]);

  return { ...state, refetch: () => {} };
}

function useMutateMock(): [(payload: unknown) => { unwrap: () => Promise<void> }, { isLoading: boolean }] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (_payload: unknown) => ({
    unwrap: () => new Promise<void>((res) => { setIsLoading(true); setTimeout(() => { setIsLoading(false); res(); }, 800); }),
  });
  return [mutate, { isLoading }];
}

// ─── REDUCER ─────────────────────────────────────────────────────────────────
const initialState: TasksListUiState = {
  tasks: [],
  dialogMode: null,
  selectedTaskId: null,
  filters: { search: "", status: "", priority: "", assignedTo: "", caseId: "", dueDateFrom: "", dueDateTo: "", overdue: false },
  pagination: { page: 1, limit: 5 },
};

function reducer(state: TasksListUiState, action: TasksListUiAction): TasksListUiState {
  switch (action.type) {
    case "SET_FILTER": return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 } };
    case "CLEAR_FILTERS": return { ...state, filters: initialState.filters, pagination: { ...state.pagination, page: 1 } };
    case "SET_PAGE": return { ...state, pagination: { ...state.pagination, page: action.payload } };
    case "OPEN_CREATE": return { ...state, dialogMode: "create", selectedTaskId: null };
    case "OPEN_DETAIL": return { ...state, dialogMode: "detail", selectedTaskId: action.payload };
    case "OPEN_COMPLETE": return { ...state, dialogMode: "complete", selectedTaskId: action.payload };
    case "OPEN_CANCEL": return { ...state, dialogMode: "cancel", selectedTaskId: action.payload };
    case "OPEN_DELETE": return { ...state, dialogMode: "delete", selectedTaskId: action.payload };
    case "CLOSE_DIALOG": return { ...state, dialogMode: null, selectedTaskId: null };
    case "UPDATE_TASK": return { ...state, tasks: state.tasks.map((t) => t._id === action.payload._id ? action.payload : t) };
    case "DELETE_TASK": return { ...state, tasks: state.tasks.filter((t) => t._id !== action.payload) };
    case "ADD_TASK": return { ...state, tasks: [action.payload, ...state.tasks] };
    default: return state;
  }
}

// ─── TOAST ───────────────────────────────────────────────────────────────────
interface ToastMsg { id: number; message: string; type: "success" | "error" }
let toastId = 0;
function useToasts() {
  const [toasts, setToasts] = React.useState<ToastMsg[]>([]);
  const add = React.useCallback((message: string, type: "success" | "error" = "success") => {
    const id = ++toastId;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), type === "success" ? 4000 : 6000);
  }, []);
  return { toasts, add };
}

// ─── SMALL COMPONENTS ────────────────────────────────────────────────────────
function TaskPriorityBar({ priority }: { priority: TaskPriority }) {
  const pc = getPriorityConfig(priority);
  return (
    <div className="flex items-center gap-2">
      <div className={`w-1 self-stretch rounded-full ${pc.bar} min-h-[36px]`} />
      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pc.badge}`}>{pc.label}</span>
    </div>
  );
}

function TaskDueDateCell({ task }: { task: ITask }) {
  const { label, color } = getDueDateLabel(task);
  const colorCls = { red: "text-red-600 font-medium", amber: "text-amber-600 font-medium", green: "text-green-600", neutral: "font-mono text-neutral-500 text-sm" }[color];
  const Icon = () => {
    if (color === "red") return <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>;
    if (color === "amber") return <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    if (color === "green") return <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
    return <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;
  };
  return (
    <div className={`flex items-center gap-1.5 text-xs ${colorCls}`}>
      <Icon />
      {label}
    </div>
  );
}

// ─── SUMMARY PILLS ────────────────────────────────────────────────────────────
function SummaryPills({ tasks, filters, onFilter }: {
  tasks: ITask[];
  filters: TasksListUiState["filters"];
  onFilter: (f: Partial<TasksListUiState["filters"]>) => void;
}) {
  const pending = tasks.filter((t) => t.status === "pending").length;
  const inProgress = tasks.filter((t) => t.status === "in_progress").length;
  const overdue = tasks.filter(isOverdue).length;
  const thisMonthCompleted = tasks.filter((t) => {
    if (t.status !== "completed" || !t.completedAt) return false;
    const d = new Date(t.completedAt); const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const pills = [
    { label: `${tasks.length} مهمة إجمالاً`, cls: "bg-neutral-100 text-neutral-600 border-neutral-200", active: !filters.status && !filters.overdue, onClick: () => onFilter({ status: "", overdue: false }) },
    { label: `${pending} قيد الانتظار`, cls: "bg-amber-50 text-amber-700 border-amber-200", active: filters.status === "pending", onClick: () => onFilter({ status: "pending", overdue: false }) },
    { label: `${inProgress} قيد التنفيذ`, cls: "bg-blue-50 text-blue-700 border-blue-200", active: filters.status === "in_progress", onClick: () => onFilter({ status: "in_progress", overdue: false }) },
    { label: `${overdue} متأخرة`, cls: "bg-red-50 text-red-700 border-red-200", active: filters.overdue, onClick: () => onFilter({ overdue: !filters.overdue, status: "" }) },
    { label: `${thisMonthCompleted} مكتملة هذا الشهر`, cls: "bg-green-50 text-green-700 border-green-200", active: filters.status === "completed", onClick: () => onFilter({ status: "completed", overdue: false }) },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {pills.map((p) => (
        <button key={p.label} onClick={p.onClick}
          className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-all cursor-pointer ${p.cls} ${p.active ? "ring-2 ring-offset-1 ring-current" : "hover:opacity-80"}`}>
          {p.active && (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          )}
          {p.label}
        </button>
      ))}
    </div>
  );
}

// ─── FILTERS ROW ─────────────────────────────────────────────────────────────
function TaskFiltersRow({ filters, onChange, onClear, totalFiltered, total }: {
  filters: TasksListUiState["filters"];
  onChange: (f: Partial<TasksListUiState["filters"]>) => void;
  onClear: () => void;
  totalFiltered: number;
  total: number;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const hasFilters = filters.search || filters.status || filters.priority || filters.assignedTo ||
    filters.caseId || filters.dueDateFrom || filters.dueDateTo || filters.overdue;

  return (
    <div className="bg-white border border-[#E4E2DC] rounded-xl p-4 mb-4 shadow-sm" dir="rtl">
      {/* Row 1 */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input value={filters.search} onChange={(e) => onChange({ search: e.target.value })}
            placeholder="ابحث بعنوان المهمة أو رقم الملف أو اسم الموكل..."
            className="w-full h-9 pr-9 pl-3 text-sm rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 placeholder:text-neutral-400" />
        </div>

        <select value={filters.status} onChange={(e) => onChange({ status: e.target.value })}
          className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
          <option value="">الحالة: الكل</option>
          <option value="pending">قيد الانتظار</option>
          <option value="in_progress">قيد التنفيذ</option>
          <option value="completed">مكتملة</option>
          <option value="cancelled">ملغاة</option>
        </select>

        <select value={filters.priority} onChange={(e) => onChange({ priority: e.target.value })}
          className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
          <option value="">الأولوية: الكل</option>
          <option value="urgent">عاجلة</option>
          <option value="high">عالية</option>
          <option value="medium">متوسطة</option>
          <option value="low">منخفضة</option>
        </select>

        <label className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer select-none whitespace-nowrap">
          <div onClick={() => onChange({ overdue: !filters.overdue })}
            className={`relative w-9 h-5 rounded-full transition-colors ${filters.overdue ? "bg-red-500" : "bg-neutral-300"}`}>
            <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${filters.overdue ? "translate-x-1" : "translate-x-4"}`} />
          </div>
          المتأخرة فقط
        </label>

        <button onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-[#0F2544] transition-colors whitespace-nowrap">
          فلاتر إضافية
          <svg className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Row 2 — Advanced */}
      {showAdvanced && (
        <div className="flex flex-wrap gap-3 mt-3 pt-3 border-t border-[#E4E2DC]">
          <select value={filters.assignedTo} onChange={(e) => onChange({ assignedTo: e.target.value })}
            className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
            <option value="">المسؤول: الكل</option>
            {MOCK_LAWYERS.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
          </select>

          <select value={filters.caseId} onChange={(e) => onChange({ caseId: e.target.value })}
            className="h-9 text-sm rounded-md border border-[#E4E2DC] bg-white px-3 text-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
            <option value="">القضية: الكل</option>
            <option value="none">بدون قضية</option>
            {MOCK_CASES_REF.map((c) => <option key={c._id} value={c._id}>{c.internalFileNumber}</option>)}
          </select>

          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500 whitespace-nowrap">موعد الاستحقاق من</span>
            <input type="date" value={filters.dueDateFrom} onChange={(e) => onChange({ dueDateFrom: e.target.value })}
              className="h-9 text-sm rounded-md border border-[#E4E2DC] px-3 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            <span className="text-xs text-neutral-500">إلى</span>
            <input type="date" value={filters.dueDateTo} onChange={(e) => onChange({ dueDateTo: e.target.value })}
              className="h-9 text-sm rounded-md border border-[#E4E2DC] px-3 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </div>
        </div>
      )}

      {/* Footer */}
      {(hasFilters || totalFiltered < total) && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#E4E2DC]">
          <span className="text-xs text-neutral-500">
            عرض <strong className="text-neutral-700">{totalFiltered}</strong> من أصل <strong className="text-neutral-700">{total}</strong> مهمة
          </span>
          {hasFilters && (
            <button onClick={onClear}
              className="flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-700 transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              مسح الفلاتر
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── ROW ACTIONS MENU ────────────────────────────────────────────────────────
const STATUSES: { value: TaskStatus; label: string; dot: string }[] = [
  { value: "pending",     label: "قيد الانتظار", dot: "bg-amber-400" },
  { value: "in_progress", label: "قيد التنفيذ",  dot: "bg-blue-500" },
  { value: "completed",   label: "مكتملة",        dot: "bg-green-500" },
  { value: "cancelled",   label: "ملغاة",          dot: "bg-neutral-400" },
];

function RowActionsMenu({ task, onDetail, onComplete, onCancel, onDelete, onStatusChange }: {
  task: ITask;
  onDetail: () => void;
  onComplete: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onStatusChange: (s: TaskStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const [statusSub, setStatusSub] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    function h(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) { setOpen(false); setStatusSub(false); }
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  return (
    <div className="relative" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button onClick={() => { setOpen(!open); setStatusSub(false); }}
        className="w-8 h-8 flex items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-50 bg-white border border-[#E4E2DC] rounded-xl shadow-lg py-1 w-48" dir="rtl">
          {[
            { icon: "eye", label: "عرض التفاصيل", onClick: () => { onDetail(); setOpen(false); } },
            { icon: "edit", label: "تعديل", onClick: () => { onDetail(); setOpen(false); } },
          ].map((item) => (
            <button key={item.label} onClick={item.onClick}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50">
              {item.icon === "eye" ? (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              )}
              {item.label}
            </button>
          ))}

          {(task.status === "pending" || task.status === "in_progress") && (
            <button onClick={() => { onComplete(); setOpen(false); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-green-700 hover:bg-green-50">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              إتمام المهمة
            </button>
          )}

          {/* Status submenu */}
          <div className="relative">
            <button onClick={() => setStatusSub(!statusSub)}
              className="flex items-center justify-between w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50">
              <span className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                تغيير الحالة
              </span>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            {statusSub && (
              <div className="absolute right-full top-0 bg-white border border-[#E4E2DC] rounded-xl shadow-lg py-1 w-40 mr-1">
                {STATUSES.filter((s) => s.value !== task.status).map((s) => (
                  <button key={s.value} onClick={() => { onStatusChange(s.value); setOpen(false); setStatusSub(false); }}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50">
                    <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#E4E2DC] my-1" />
          <button onClick={() => { onDelete(); setOpen(false); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            حذف
          </button>
        </div>
      )}
    </div>
  );
}

// ─── QUICK DIALOGS ────────────────────────────────────────────────────────────
function CompleteTaskDialog({ task, isOpen, onClose, onConfirm }: {
  task: ITask | null; isOpen: boolean; onClose: () => void; onConfirm: () => void;
}) {
  const [saving, setSaving] = useState(false);
  if (!isOpen || !task) return null;
  function handleConfirm() {
    setSaving(true);
    setTimeout(() => { setSaving(false); onConfirm(); }, 800);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-[#E4E2DC] bg-green-50 rounded-t-2xl">
          <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-[16px] font-semibold text-[#0F2544]">إتمام المهمة</h2>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-neutral-700">
            هل تريد تحديد <strong>"{task.title}"</strong> كمكتملة؟
          </p>
        </div>
        <div className="px-6 py-4 border-t border-[#E4E2DC] flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button onClick={handleConfirm} disabled={saving}
            className="flex-1 h-9 rounded-md text-white text-sm font-medium transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            style={{ background: "#1A7F5A" }}>
            {saving ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>جاري...</> : "إتمام المهمة"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CancelTaskDialog({ task, isOpen, onClose, onConfirm }: {
  task: ITask | null; isOpen: boolean; onClose: () => void; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  if (!isOpen || !task) return null;
  function handleConfirm() {
    setSaving(true);
    setTimeout(() => { setSaving(false); onConfirm(reason); setReason(""); }, 800);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-red-200 bg-red-50 rounded-t-2xl">
          <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-[16px] font-semibold text-[#0F2544]">إلغاء المهمة</h2>
        </div>
        <div className="px-6 py-5 space-y-3">
          <p className="text-sm text-neutral-700">سيتم إلغاء <strong>"{task.title}"</strong>.</p>
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">سبب الإلغاء (اختياري)</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
              placeholder="أدخل سبب الإلغاء..."
              className="w-full rounded-md border border-[#E4E2DC] px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none" />
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#E4E2DC] flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button onClick={handleConfirm} disabled={saving}
            className="flex-1 h-9 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {saving ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>جاري...</> : "إلغاء المهمة"}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteTaskDialog({ task, isOpen, onClose, onConfirm }: {
  task: ITask | null; isOpen: boolean; onClose: () => void; onConfirm: () => void;
}) {
  const [saving, setSaving] = useState(false);
  if (!isOpen || !task) return null;
  function handleConfirm() {
    setSaving(true);
    setTimeout(() => { setSaving(false); onConfirm(); }, 800);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm z-10">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-red-200 bg-red-50 rounded-t-2xl">
          <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <h2 className="text-[16px] font-semibold text-[#0F2544]">حذف المهمة</h2>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-neutral-700">
            سيتم حذف <strong>"{task.title}"</strong> نهائياً. لا يمكن التراجع عن هذا الإجراء.
          </p>
        </div>
        <div className="px-6 py-4 border-t border-[#E4E2DC] flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button onClick={handleConfirm} disabled={saving}
            className="flex-1 h-9 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {saving ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>جاري...</> : "حذف نهائياً"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CREATE DIALOG (inline) ───────────────────────────────────────────────────
function CreateTaskDialog({ isOpen, onClose, onCreated }: {
  isOpen: boolean; onClose: () => void; onCreated: (t: ITask) => void;
}) {
  const [form, setForm] = useState({ title: "", taskType: "other" as TaskType, priority: "medium" as TaskPriority, assignedTo: "u1", dueDate: "", caseId: "", description: "" });
  const [saving, setSaving] = useState(false);
  if (!isOpen) return null;
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    setTimeout(() => {
      const lawyer = MOCK_LAWYERS.find((l) => l._id === form.assignedTo) ?? MOCK_LAWYERS[0]!;
      const caseRef = form.caseId ? (MOCK_CASES_REF.find((c) => c._id === form.caseId) ?? null) : null;
      onCreated({ _id: "t" + Date.now(), tenant: "t1", case: caseRef, title: form.title, description: form.description || undefined,
        taskType: form.taskType, assignedTo: lawyer, assignedBy: MOCK_LAWYERS[0]!, status: "pending", priority: form.priority,
        dueDate: form.dueDate || null, completedAt: null, attachments: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      setSaving(false); onClose();
    }, 900);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <h2 className="text-[18px] font-semibold text-[#0F2544]">إضافة مهمة جديدة</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">عنوان المهمة *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="أدخل عنوان المهمة..."
              className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">نوع المهمة</label>
              <select value={form.taskType} onChange={(e) => setForm({ ...form, taskType: e.target.value as TaskType })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                {(["court_submission","document_collection","file_appeal","serve_notice","extract_certificate","client_meeting","other"] as TaskType[]).map((t) => <option key={t} value={t}>{getTaskTypeLabel(t)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">الأولوية</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                <option value="urgent">عاجلة</option><option value="high">عالية</option><option value="medium">متوسطة</option><option value="low">منخفضة</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">المسؤول</label>
              <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
                {MOCK_LAWYERS.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">تاريخ الاستحقاق</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">القضية (اختياري)</label>
            <select value={form.caseId} onChange={(e) => setForm({ ...form, caseId: e.target.value })}
              className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
              <option value="">بدون قضية</option>
              {MOCK_CASES_REF.map((c) => <option key={c._id} value={c._id}>{c.internalFileNumber} — {c.client.fullNameAr}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
            <button type="submit" disabled={saving}
              className="flex-1 h-9 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>جاري الحفظ...</> : "حفظ المهمة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── TASK DETAIL DIALOG ───────────────────────────────────────────────────────
function TaskDetailDialog({ taskId, tasks, isOpen, onClose }: {
  taskId: string | null; tasks: ITask[]; isOpen: boolean; onClose: () => void;
}) {
  const task = tasks.find((t) => t._id === taskId);
  if (!isOpen || !task) return null;
  const sc = getStatusConfig(task.status);
  const pc = getPriorityConfig(task.priority);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between px-6 py-5 border-b border-[#E4E2DC] sticky top-0 bg-white rounded-t-2xl z-10">
          <div className="flex-1 min-w-0 pr-4">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs text-neutral-400 uppercase tracking-wide">{getTaskTypeLabel(task.taskType)}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pc.badge}`}>{pc.label}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${sc.cls}`}>{sc.label}</span>
            </div>
            <h2 className="text-[18px] font-semibold text-[#0F2544] leading-snug">{task.title}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 flex-shrink-0">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div><p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">المسؤول</p>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-bold text-[#0F2544]">{getInitials(task.assignedTo)}</div>
                <span className="text-sm text-neutral-700">{task.assignedTo.firstName} {task.assignedTo.lastName}</span>
              </div>
            </div>
            <div><p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">موعد الاستحقاق</p><TaskDueDateCell task={task} /></div>
            <div><p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">تاريخ الإنشاء</p><span className="text-sm font-mono text-neutral-500">{formatDate(task.createdAt)}</span></div>
            <div><p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">بواسطة</p><span className="text-sm text-neutral-700">{task.assignedBy.firstName} {task.assignedBy.lastName}</span></div>
          </div>
          {task.case && (
            <div className="bg-neutral-50 rounded-xl p-4 border border-[#E4E2DC]">
              <p className="text-xs text-neutral-400 uppercase tracking-wide mb-2">القضية المرتبطة</p>
              <div className="flex items-center gap-3">
                <code className="font-mono text-sm text-[#0F2544] bg-white px-2 py-1 rounded border border-[#E4E2DC]">{task.case.internalFileNumber}</code>
                <div><p className="text-sm font-medium text-neutral-700">{task.case.caseSubject}</p><p className="text-xs text-neutral-500">{task.case.client.fullNameAr}</p></div>
              </div>
            </div>
          )}
          {task.description && <div><p className="text-xs text-neutral-400 uppercase tracking-wide mb-2">الوصف</p><p className="text-sm text-neutral-700 leading-relaxed">{task.description}</p></div>}
          {task.notes && <div className="bg-amber-50 border border-amber-200 rounded-xl p-4"><p className="text-xs text-amber-700 uppercase tracking-wide mb-1">ملاحظات</p><p className="text-sm text-amber-800">{task.notes}</p></div>}
          {task.attachments.length > 0 && (
            <div><p className="text-xs text-neutral-400 uppercase tracking-wide mb-2">المرفقات</p>
              {task.attachments.map((a, i) => (
                <div key={i} className="flex items-center gap-3 bg-neutral-50 rounded-lg p-3 border border-[#E4E2DC] mb-2">
                  <svg className="w-4 h-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                  <span className="text-sm text-neutral-700 flex-1">{a.name}</span>
                  <span className="text-xs text-neutral-400 font-mono">{formatDate(a.uploadedAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t border-[#E4E2DC] flex gap-3">
          <button onClick={onClose} className="flex-1 h-9 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">إغلاق</button>
          <button className="flex-1 h-9 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">تعديل المهمة</button>
        </div>
      </div>
    </div>
  );
}

// ─── PAGINATION ───────────────────────────────────────────────────────────────
function Pagination({ page, totalPages, total, limit, onPage }: {
  page: number; totalPages: number; total: number; limit: number; onPage: (p: number) => void;
}) {
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-[#E4E2DC]" dir="rtl">
      <span className="text-xs text-neutral-500">عرض {from}–{to} من أصل {total} مهمة</span>
      <div className="flex items-center gap-1">
        <button onClick={() => onPage(page - 1)} disabled={page === 1}
          className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 disabled:opacity-30 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button key={p} onClick={() => onPage(p)}
            className={`w-8 h-8 rounded-md text-sm font-medium transition-colors ${p === page ? "bg-[#0F2544] text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
            {p}
          </button>
        ))}
        <button onClick={() => onPage(page + 1)} disabled={page === totalPages}
          className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 disabled:opacity-30 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
      </div>
    </div>
  );
}

// ─── TOASTS ───────────────────────────────────────────────────────────────────
function ToastsRenderer({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-4 right-4 z-[60] space-y-2" dir="rtl">
      {toasts.map((t) => (
        <div key={t.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${t.type === "success" ? "bg-[#0F2544] text-white" : "bg-red-600 text-white"}`}>
          {t.type === "success"
            ? <svg className="w-4 h-4 text-[#C9A84C]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
          {t.message}
        </div>
      ))}
    </div>
  );
}

// ─── DEV CONTROLS ────────────────────────────────────────────────────────────
interface DevControlsState { simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean }
function DevControlsPanel({ controls, onChange }: { controls: DevControlsState; onChange: (c: Partial<DevControlsState>) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 left-4 z-50">
      {open ? (
        <div className="bg-[#071829] text-white rounded-xl shadow-xl p-4 w-56" dir="ltr">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono font-bold text-[#C9A84C]">DEV CONTROLS</span>
            <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white text-xs">✕</button>
          </div>
          {([ ["simulateLoading","Simulate Loading"], ["simulateError","Simulate Error"], ["simulateEmpty","Simulate Empty"] ] as [keyof DevControlsState, string][]).map(([k, l]) => (
            <label key={k} className="flex items-center gap-2 mb-2 cursor-pointer">
              <input type="checkbox" checked={controls[k]} onChange={(e) => onChange({ [k]: e.target.checked })} className="accent-[#C9A84C]" />
              <span className="text-xs text-white/80">{l}</span>
            </label>
          ))}
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="bg-[#071829] text-[#C9A84C] text-xs font-mono px-3 py-2 rounded-lg shadow-lg hover:bg-[#0F2544] transition-colors">⚙ DEV</button>
      )}
    </div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────────────────────────────
const NAV_GROUPS = [
  { group: "الرئيسية", items: [{ label: "لوحة التحكم", icon: "dashboard", active: false }] },
  { group: "إدارة القضايا", items: [
    { label: "العملاء", icon: "users", active: false },
    { label: "التوكيلات", icon: "scroll", active: false },
    { label: "القضايا", icon: "briefcase", active: false },
    { label: "الجلسات", icon: "calendar", active: false },
  ]},
  { group: "التشغيل", items: [
    { label: "المهام", icon: "tasks", active: true },
    { label: "المالية", icon: "wallet", active: false },
  ]},
  { group: "الإعدادات", items: [{ label: "الإعدادات", icon: "settings", active: false }] },
];
function SidebarIcon({ icon }: { icon: string }) {
  const paths: Record<string, string> = {
    dashboard: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z",
    users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
    scroll: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
    briefcase: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
    calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    tasks: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
    wallet: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
    settings: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z",
  };
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={paths[icon] ?? ""} /></svg>;
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function TaskListPage() {
  const [devControls, setDevControls] = useState<DevControlsState>({ simulateLoading: false, simulateError: false, simulateEmpty: false });
  const { data: fetchedTasks, isLoading, isError, refetch } = useGetTasksQuery(devControls);
  const [state, dispatch] = useReducer(reducer, initialState);
  const { toasts, add: addToast } = useToasts();

  // Sync fetched data
  const [tasks, setTasks] = React.useState<ITask[]>([]);
  React.useEffect(() => { if (fetchedTasks) setTasks(fetchedTasks); }, [fetchedTasks]);

  // Merged tasks (local mutations)
  const allTasks = React.useMemo(() => {
    return tasks.map((t) => { const u = state.tasks.find((s) => s._id === t._id); return u ?? t; })
      .filter((t) => !state.tasks.find((s) => s._id === t._id && s.status === ("_deleted" as TaskStatus)))
      .concat(state.tasks.filter((s) => !tasks.find((t) => t._id === s._id)));
  }, [tasks, state.tasks]);

  // Filter
  const filteredTasks = React.useMemo(() => {
    return allTasks.filter((t) => {
      const f = state.filters;
      if (f.overdue && !isOverdue(t)) return false;
      if (f.status && t.status !== f.status) return false;
      if (f.priority && t.priority !== f.priority) return false;
      if (f.assignedTo && t.assignedTo._id !== f.assignedTo) return false;
      if (f.caseId === "none" && t.case !== null) return false;
      if (f.caseId && f.caseId !== "none" && t.case?._id !== f.caseId) return false;
      if (f.dueDateFrom && t.dueDate && t.dueDate < f.dueDateFrom) return false;
      if (f.dueDateTo && t.dueDate && t.dueDate > f.dueDateTo) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) &&
            !t.case?.internalFileNumber.toLowerCase().includes(q) &&
            !t.case?.client.fullNameAr.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allTasks, state.filters]);

  // Pagination
  const { page, limit } = state.pagination;
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / limit));
  const pagedTasks = filteredTasks.slice((page - 1) * limit, page * limit);

  const selectedTask = allTasks.find((t) => t._id === state.selectedTaskId) ?? null;

  function handleStatusChange(taskId: string, newStatus: TaskStatus) {
    const task = allTasks.find((t) => t._id === taskId);
    if (!task) return;
    const updated = { ...task, status: newStatus };
    setTasks((prev) => prev.map((t) => t._id === taskId ? updated : t));
    const sc = getStatusConfig(newStatus);
    addToast(`تم تغيير الحالة إلى: ${sc.label}`);
  }

  function handleComplete() {
    if (!selectedTask) return;
    const updated = { ...selectedTask, status: "completed" as TaskStatus, completedAt: new Date().toISOString() };
    setTasks((prev) => prev.map((t) => t._id === selectedTask._id ? updated : t));
    addToast("تم إتمام المهمة بنجاح");
    dispatch({ type: "CLOSE_DIALOG" });
  }

  function handleCancel(_reason: string) {
    if (!selectedTask) return;
    const updated = { ...selectedTask, status: "cancelled" as TaskStatus };
    setTasks((prev) => prev.map((t) => t._id === selectedTask._id ? updated : t));
    addToast("تم إلغاء المهمة");
    dispatch({ type: "CLOSE_DIALOG" });
  }

  function handleDelete() {
    if (!selectedTask) return;
    setTasks((prev) => prev.filter((t) => t._id !== selectedTask._id));
    addToast("تم حذف المهمة", "error");
    dispatch({ type: "CLOSE_DIALOG" });
  }

  function handleCreated(task: ITask) {
    setTasks((prev) => [task, ...prev]);
    addToast("تم إضافة المهمة بنجاح");
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', sans-serif" }}>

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
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {NAV_GROUPS.map((g) => (
            <div key={g.group} className="mb-5">
              <p className="text-white/30 text-[10px] uppercase tracking-widest font-medium px-3 mb-2">{g.group}</p>
              {g.items.map((item) => (
                <button key={item.label}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm font-medium mb-0.5 transition-colors ${item.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/5"}`}>
                  <SidebarIcon icon={item.icon} />
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="px-4 py-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-xs font-bold flex-shrink-0">م.س</div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">محمد السيد</p>
              <p className="text-white/40 text-[10px]">مدير المكتب</p>
            </div>
            <button className="text-white/30 hover:text-white/60 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Top Bar */}
      <header className="fixed top-0 right-64 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 z-20">
        <nav className="flex items-center gap-1 text-sm">
          <button className="text-neutral-500 hover:text-[#0F2544] transition-colors">الرئيسية</button>
          <span className="text-neutral-300 mx-1">‹</span>
          <button className="text-neutral-500 hover:text-[#0F2544] transition-colors">المهام</button>
          <span className="text-neutral-300 mx-1">‹</span>
          <span className="text-[#0F2544] font-medium">قائمة المهام</span>
        </nav>
        <div className="flex items-center gap-3">
          <button className="w-9 h-9 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </button>
          <button className="w-9 h-9 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors relative">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>
          <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م.س</div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mr-64 mt-14 px-8 py-6">

        {/* Page Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">قائمة المهام</h1>
            <p className="text-sm text-neutral-500 mt-1">عرض كافة مهام المكتب في جدول مفصّل</p>
          </div>
          <div className="flex gap-3">
            <button className="flex items-center gap-2 h-9 px-4 rounded-md border border-[#0F2544] text-[#0F2544] text-sm font-medium hover:bg-neutral-50 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" /></svg>
              لوحة
            </button>
            <button onClick={() => dispatch({ type: "OPEN_CREATE" })}
              className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              إضافة مهمة
            </button>
          </div>
        </div>

        {/* Summary Pills */}
        {!isLoading && !isError && (
          <SummaryPills tasks={allTasks} filters={state.filters}
            onFilter={(f) => dispatch({ type: "SET_FILTER", payload: f })} />
        )}

        {/* Filters */}
        <TaskFiltersRow
          filters={state.filters}
          onChange={(f) => dispatch({ type: "SET_FILTER", payload: f })}
          onClear={() => dispatch({ type: "CLEAR_FILTERS" })}
          totalFiltered={filteredTasks.length}
          total={allTasks.length}
        />

        {/* Table */}
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">

          {/* Loading */}
          {isLoading && (
            <div className="p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 bg-neutral-100 rounded-lg animate-pulse" />
              ))}
            </div>
          )}

          {/* Error */}
          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل البيانات</h3>
              <p className="text-sm text-neutral-500 mb-6">حدث خطأ أثناء جلب المهام. يرجى المحاولة مجدداً.</p>
              <button onClick={refetch} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">إعادة المحاولة</button>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !isError && filteredTasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد مهام بعد</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">ابدأ بإضافة مهمة جديدة لإدارة عمل المكتب.</p>
              <button onClick={() => dispatch({ type: "OPEN_CREATE" })}
                className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                إضافة مهمة
              </button>
            </div>
          )}

          {/* Table */}
          {!isLoading && !isError && filteredTasks.length > 0 && (
            <table className="w-full" dir="rtl">
              <thead>
                <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                  {["الأولوية", "المهمة", "القضية والموكل", "المسؤول", "الحالة", "موعد الاستحقاق", "المرفقات", ""].map((col, i) => (
                    <th key={i} className="text-right px-4 py-3 text-xs font-medium uppercase tracking-wider text-neutral-500 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedTasks.map((task) => {
                  const overdue = isOverdue(task);
                  const sc = getStatusConfig(task.status);
                  return (
                    <tr key={task._id}
                      onClick={() => dispatch({ type: "OPEN_DETAIL", payload: task._id })}
                      className={`border-b border-[#E4E2DC]/60 cursor-pointer transition-colors
                        ${overdue ? "bg-red-50/30 hover:bg-red-50/50" : "hover:bg-neutral-50/60"}
                        ${task.status === "completed" ? "opacity-70" : ""}
                        ${task.status === "cancelled" ? "opacity-50" : ""}`}>

                      {/* Priority */}
                      <td className="px-3 py-0 h-14 w-[120px]">
                        <TaskPriorityBar priority={task.priority} />
                      </td>

                      {/* Task Title */}
                      <td className="px-4 py-3 max-w-[220px]">
                        <p className={`text-sm font-medium text-neutral-800 truncate ${task.status === "cancelled" ? "line-through text-neutral-500" : ""}`}>
                          {overdue && (
                            <svg className="w-3 h-3 inline ml-1 text-red-500 mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                            </svg>
                          )}
                          {task.title}
                        </p>
                        {overdue && <span className="text-xs text-red-600 font-medium">متأخرة</span>}
                        <p className="text-xs text-neutral-400 uppercase tracking-wide mt-0.5">{getTaskTypeLabel(task.taskType)}</p>
                      </td>

                      {/* Case & Client */}
                      <td className="px-4 py-3 max-w-[180px]">
                        {task.case ? (
                          <>
                            <code className="font-mono text-xs text-[#0F2544] bg-neutral-100 px-1.5 py-0.5 rounded">{task.case.internalFileNumber}</code>
                            <p className="text-xs text-neutral-500 mt-1 truncate">{task.case.client.fullNameAr}</p>
                          </>
                        ) : (
                          <span className="text-xs text-neutral-400 italic">مهمة مستقلة</span>
                        )}
                      </td>

                      {/* Assigned To */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[11px] font-bold text-[#0F2544] flex-shrink-0">
                            {getInitials(task.assignedTo)}
                          </div>
                          <div>
                            <p className="text-sm text-neutral-700">{task.assignedTo.firstName} {task.assignedTo.lastName}</p>
                            <p className="text-xs text-neutral-400">بواسطة: {task.assignedBy.firstName}</p>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${sc.cls}`}>{sc.label}</span>
                      </td>

                      {/* Due Date */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <TaskDueDateCell task={task} />
                      </td>

                      {/* Attachments */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {task.attachments.length > 0 ? (
                          <div className="flex items-center gap-1 text-sm text-neutral-500">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                            {task.attachments.length}
                          </div>
                        ) : <span className="text-neutral-300">—</span>}
                      </td>

                      {/* Actions */}
                      <td className="px-3 py-3 text-left" onClick={(e) => e.stopPropagation()}>
                        <RowActionsMenu
                          task={task}
                          onDetail={() => dispatch({ type: "OPEN_DETAIL", payload: task._id })}
                          onComplete={() => dispatch({ type: "OPEN_COMPLETE", payload: task._id })}
                          onCancel={() => dispatch({ type: "OPEN_CANCEL", payload: task._id })}
                          onDelete={() => dispatch({ type: "OPEN_DELETE", payload: task._id })}
                          onStatusChange={(s) => handleStatusChange(task._id, s)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          {!isLoading && !isError && filteredTasks.length > 0 && (
            <Pagination
              page={page} totalPages={totalPages} total={filteredTasks.length} limit={limit}
              onPage={(p) => dispatch({ type: "SET_PAGE", payload: p })}
            />
          )}
        </div>
      </main>

      {/* Dialogs */}
      <CompleteTaskDialog task={selectedTask} isOpen={state.dialogMode === "complete"} onClose={() => dispatch({ type: "CLOSE_DIALOG" })} onConfirm={handleComplete} />
      <CancelTaskDialog task={selectedTask} isOpen={state.dialogMode === "cancel"} onClose={() => dispatch({ type: "CLOSE_DIALOG" })} onConfirm={handleCancel} />
      <DeleteTaskDialog task={selectedTask} isOpen={state.dialogMode === "delete"} onClose={() => dispatch({ type: "CLOSE_DIALOG" })} onConfirm={handleDelete} />
      <CreateTaskDialog isOpen={state.dialogMode === "create"} onClose={() => dispatch({ type: "CLOSE_DIALOG" })} onCreated={handleCreated} />
      <TaskDetailDialog taskId={state.selectedTaskId} tasks={allTasks} isOpen={state.dialogMode === "detail"} onClose={() => dispatch({ type: "CLOSE_DIALOG" })} />

      {/* Toasts */}
      <ToastsRenderer toasts={toasts} />

      {/* Dev Controls */}
      <DevControlsPanel controls={devControls} onChange={(c) => setDevControls((p) => ({ ...p, ...c }))} />
    </div>
  );
}
