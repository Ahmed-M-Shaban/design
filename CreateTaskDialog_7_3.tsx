"use client";

import React, { useState, useRef, useEffect } from "react";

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
interface ITask {
  _id: string; tenant: string; case: ICaseRef | null;
  title: string; description?: string; taskType: TaskType;
  assignedTo: IUserRef; assignedBy: IUserRef;
  status: TaskStatus; priority: TaskPriority;
  dueDate: string | null; completedAt: string | null;
  attachments: { name: string; url: string; uploadedAt: string }[];
  notes?: string; createdAt: string; updatedAt: string;
}

// ─── ZOD-STYLE VALIDATION (manual, no external dep) ──────────────────────────
interface FormErrors {
  title?: string; taskType?: string; assignedToId?: string; priority?: string;
}
interface CreateTaskForm {
  title: string; description: string; taskType: TaskType | "";
  caseId: string; assignedToId: string; priority: TaskPriority | "";
  dueDate: string; notes: string;
}

function validateForm(form: CreateTaskForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.title || form.title.trim().length < 3) errors.title = "عنوان المهمة مطلوب (٣ أحرف على الأقل)";
  if (!form.taskType) errors.taskType = "نوع المهمة مطلوب";
  if (!form.assignedToId) errors.assignedToId = "يرجى تعيين المسؤول";
  if (!form.priority) errors.priority = "الأولوية مطلوبة";
  return errors;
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
const MOCK_CURRENT_USER = { _id: "u1", firstName: "محمد", lastName: "السيد" };

// ─── MOCK MUTATION ────────────────────────────────────────────────────────────
function useCreateTaskMutation(simulateError: boolean): [
  (payload: Partial<ITask>) => { unwrap: () => Promise<ITask> },
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (payload: Partial<ITask>) => ({
    unwrap: () => new Promise<ITask>((res, rej) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        if (simulateError) rej({ data: { message: "حدث خطأ في الخادم. يرجى المحاولة مجدداً." } });
        else res({ ...payload, _id: "t" + Date.now() } as ITask);
      }, 1200);
    }),
  });
  return [mutate, { isLoading }];
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function getInitials(u: IUserRef) { return (u.firstName[0] ?? "") + (u.lastName[0] ?? ""); }
function getTaskTypeLabel(t: TaskType): string {
  const map: Record<TaskType, string> = {
    extract_certificate: "استخراج شهادة", file_appeal: "تقديم طعن",
    court_submission: "تقديم للمحكمة", serve_notice: "إعلان قضائي",
    client_meeting: "اجتماع موكل", document_collection: "جمع مستندات", other: "أخرى",
  };
  return map[t];
}

// ─── ICONS ────────────────────────────────────────────────────────────────────
function Icon({ name, className }: { name: string; className?: string }) {
  const cls = className ?? "w-5 h-5";
  const paths: Record<string, React.ReactNode> = {
    plus: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></>,
    briefcase: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></>,
    lock: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></>,
    close: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></>,
    check: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></>,
    alert: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></>,
    spinner: <><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></>,
    chevronDown: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></>,
    search: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></>,
    // Task type icons
    fileCheck: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></>,
    filePlus: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 2v6h6M12 18v-6M9 15h6" /></>,
    scale: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" /></>,
    mail: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></>,
    users: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></>,
    folder: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /></>,
    more: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 12h.01M12 12h.01M19 12h.01" /></>,
    calendar: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></>,
  };
  return (
    <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      {paths[name]}
    </svg>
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

function TaskTypeSelector({ value, onChange, error }: {
  value: TaskType | ""; onChange: (v: TaskType) => void; error?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-neutral-700 block mb-2">
        نوع المهمة <span className="text-red-500">*</span>
      </label>
      <div className="grid grid-cols-4 gap-2">
        {TASK_TYPES.map((t) => {
          const selected = value === t.value;
          return (
            <button key={t.value} type="button" onClick={() => onChange(t.value)}
              className={`rounded-lg border p-3 text-center cursor-pointer transition-all
                ${selected
                  ? "border-2 border-[#0F2544] bg-[#0F2544]/5 text-[#0F2544]"
                  : "border border-[#E4E2DC] text-neutral-500 hover:border-[#0F2544]/40 hover:bg-neutral-50"
                }`}>
              <Icon name={t.icon} className="w-5 h-5 mx-auto" />
              <p className="text-xs font-medium mt-1.5 leading-tight">{t.label}</p>
            </button>
          );
        })}
      </div>
      {error && (
        <div className="flex items-center gap-1 mt-1.5">
          <Icon name="alert" className="w-3.5 h-3.5 text-red-500" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
}

// ─── PRIORITY SELECTOR ────────────────────────────────────────────────────────
const PRIORITIES: {
  value: TaskPriority; label: string;
  base: string; selected: string; dot: string;
}[] = [
  { value: "low",    label: "منخفضة", base: "border-neutral-200 text-neutral-500 hover:border-neutral-400", selected: "border-neutral-400 bg-neutral-100 text-neutral-700", dot: "bg-neutral-400" },
  { value: "medium", label: "متوسطة", base: "border-amber-200 text-amber-600 hover:border-amber-400",       selected: "border-amber-400 bg-amber-50 text-amber-700",        dot: "bg-amber-400" },
  { value: "high",   label: "عالية",  base: "border-orange-200 text-orange-600 hover:border-orange-400",    selected: "border-orange-400 bg-orange-50 text-orange-700",     dot: "bg-orange-500" },
  { value: "urgent", label: "عاجلة",  base: "border-red-200 text-red-600 hover:border-red-400",             selected: "border-red-500 bg-red-50 text-red-700",              dot: "bg-red-500" },
];

function PrioritySelector({ value, onChange, error }: {
  value: TaskPriority | ""; onChange: (v: TaskPriority) => void; error?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-neutral-700 block mb-2">
        الأولوية <span className="text-red-500">*</span>
      </label>
      <div className="flex gap-2">
        {PRIORITIES.map((p) => {
          const selected = value === p.value;
          return (
            <button key={p.value} type="button" onClick={() => onChange(p.value)}
              className={`flex-1 h-9 rounded-md border text-sm font-medium flex items-center justify-center gap-1.5 transition-all
                ${selected ? p.selected + " border-2" : p.base + " border"}
                ${selected && p.value === "urgent" ? "animate-pulse" : ""}`}>
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${p.dot}`} />
              {p.label}
              {selected && <Icon name="check" className="w-3 h-3" />}
            </button>
          );
        })}
      </div>
      {error && (
        <div className="flex items-center gap-1 mt-1.5">
          <Icon name="alert" className="w-3.5 h-3.5 text-red-500" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
}

// ─── CASE COMBOBOX ────────────────────────────────────────────────────────────
function CaseCombobox({ cases, value, onChange }: {
  cases: ICaseRef[]; value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = cases.find((c) => c._id === value);

  useEffect(() => {
    if (!open) return;
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const filtered = cases.filter((c) =>
    !query || c.internalFileNumber.toLowerCase().includes(query.toLowerCase()) ||
    c.client.fullNameAr.includes(query) || c.caseSubject.includes(query)
  );

  const statusLabel: Record<ICaseRef["status"], string> = {
    active: "نشطة", adjourned: "مؤجلة", closed: "مغلقة",
    won: "كسب", lost: "خسارة", settled: "تسوية", archived: "أرشيف",
  };
  const statusCls: Record<ICaseRef["status"], string> = {
    active: "text-green-600 bg-green-50", adjourned: "text-blue-600 bg-blue-50",
    closed: "text-neutral-500 bg-neutral-100", won: "text-green-600 bg-green-50",
    lost: "text-red-600 bg-red-50", settled: "text-purple-600 bg-purple-50",
    archived: "text-neutral-400 bg-neutral-100",
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm text-right flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white transition-colors hover:border-[#0F2544]/40">
        {selected ? (
          <div className="flex items-center gap-2 min-w-0">
            <code className="font-mono text-xs text-[#0F2544] bg-neutral-100 px-1.5 py-0.5 rounded flex-shrink-0">
              {selected.internalFileNumber}
            </code>
            <span className="text-sm text-neutral-700 truncate">{selected.client.fullNameAr}</span>
          </div>
        ) : (
          <span className="text-neutral-400">بدون قضية</span>
        )}
        <Icon name="chevronDown" className={`w-4 h-4 text-neutral-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute top-11 right-0 left-0 z-50 bg-white border border-[#E4E2DC] rounded-xl shadow-xl overflow-hidden" dir="rtl">
          {/* Search */}
          <div className="p-2 border-b border-[#E4E2DC]">
            <div className="relative">
              <Icon name="search" className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)}
                autoFocus placeholder="ابحث بالرقم أو الموكل..."
                className="w-full h-8 pr-8 pl-3 text-xs rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            </div>
          </div>

          {/* Clear option */}
          <button onClick={() => { onChange(""); setOpen(false); setQuery(""); }}
            className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-neutral-500 hover:bg-neutral-50 border-b border-[#E4E2DC]">
            <span className="w-2 h-2 rounded-full bg-neutral-300" />
            بدون قضية
            {!value && <Icon name="check" className="w-3.5 h-3.5 mr-auto text-[#0F2544]" />}
          </button>

          <div className="max-h-52 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="text-xs text-neutral-400 text-center py-4">لا توجد نتائج</p>
            ) : filtered.map((c) => (
              <button key={c._id} onClick={() => { onChange(c._id); setOpen(false); setQuery(""); }}
                className="flex items-start gap-3 w-full px-3 py-3 text-right hover:bg-neutral-50 border-b border-[#E4E2DC]/50 last:border-0 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <code className="font-mono text-xs text-[#0F2544] bg-neutral-100 px-1.5 py-0.5 rounded">
                      {c.internalFileNumber}
                    </code>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusCls[c.status]}`}>
                      {statusLabel[c.status]}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 truncate">{c.caseSubject}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">{c.client.fullNameAr}</p>
                </div>
                {value === c._id && <Icon name="check" className="w-4 h-4 text-[#0F2544] flex-shrink-0 mt-1" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── LOCKED CASE BANNER ───────────────────────────────────────────────────────
function LockedCaseBanner({ caseRef }: { caseRef: ICaseRef }) {
  return (
    <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-xl p-3">
      <Icon name="briefcase" className="w-4 h-4 text-blue-600 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <code className="font-mono text-xs text-[#0F2544] bg-white px-1.5 py-0.5 rounded border border-blue-200">
            {caseRef.internalFileNumber}
          </code>
          <span className="text-sm font-medium text-neutral-700 truncate">{caseRef.caseSubject}</span>
        </div>
        <p className="text-xs text-neutral-500 mt-0.5">{caseRef.client.fullNameAr}</p>
      </div>
      <Icon name="lock" className="w-4 h-4 text-blue-400 flex-shrink-0" />
    </div>
  );
}

// ─── FORM FIELD ERROR ─────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <div className="flex items-center gap-1 mt-1">
      <Icon name="alert" className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
      <p className="text-xs text-red-600">{msg}</p>
    </div>
  );
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
interface ToastMsg { id: number; message: string; description?: string; type: "success" | "error" }
let toastId = 0;
function useToasts() {
  const [toasts, setToasts] = React.useState<ToastMsg[]>([]);
  const add = React.useCallback((message: string, opts?: { description?: string; type?: "success" | "error" }) => {
    const id = ++toastId;
    const type = opts?.type ?? "success";
    setToasts((p) => [...p, { id, message, description: opts?.description, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), type === "success" ? 4000 : 6000);
  }, []);
  return { toasts, add };
}
function ToastsRenderer({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-4 right-4 z-[9999] space-y-2" dir="rtl">
      {toasts.map((t) => (
        <div key={t.id} className={`flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg text-sm max-w-sm ${t.type === "success" ? "bg-[#0F2544] text-white" : "bg-red-600 text-white"}`}>
          {t.type === "success"
            ? <Icon name="check" className="w-4 h-4 text-[#C9A84C] flex-shrink-0 mt-0.5" />
            : <Icon name="alert" className="w-4 h-4 flex-shrink-0 mt-0.5" />}
          <div>
            <p className="font-medium">{t.message}</p>
            {t.description && <p className="text-xs opacity-80 mt-0.5">{t.description}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── CREATE TASK DIALOG ───────────────────────────────────────────────────────
interface CreateTaskDialogProps {
  caseId?: string;
  initialStatus?: TaskStatus;
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (task: ITask) => void;
  simulateError?: boolean;
}

function CreateTaskDialog({
  caseId, initialStatus, isOpen, onClose, onCreated, simulateError = false,
}: CreateTaskDialogProps) {
  const lockedCase = caseId ? (MOCK_CASES_REF.find((c) => c._id === caseId) ?? null) : null;

  const emptyForm: CreateTaskForm = {
    title: "", description: "", taskType: "",
    caseId: caseId ?? "", assignedToId: MOCK_CURRENT_USER._id,
    priority: "medium", dueDate: "", notes: "",
  };

  const [form, setForm] = useState<CreateTaskForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [createTask, { isLoading }] = useCreateTaskMutation(simulateError);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setForm({ ...emptyForm, caseId: caseId ?? "" });
      setErrors({});
      setTouched({});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, caseId]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    function h(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [isOpen, onClose]);

  function setField<K extends keyof CreateTaskForm>(key: K, value: CreateTaskForm[K]) {
    setForm((p) => ({ ...p, [key]: value }));
    setTouched((p) => ({ ...p, [key]: true }));
    // Clear error on change
    if (errors[key as keyof FormErrors]) setErrors((p) => ({ ...p, [key]: undefined }));
  }

  const today = new Date().toISOString().split("T")[0]!;
  const dueDateIsToday = form.dueDate === today;

  // Title counter
  const titleLen = form.title.length;
  const descLen = form.description.length;
  const notesLen = form.notes.length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateForm(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setTouched({ title: true, taskType: true, assignedToId: true, priority: true });
      // Scroll to top of form
      bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const lawyer = MOCK_LAWYERS.find((l) => l._id === form.assignedToId) ?? MOCK_LAWYERS[0]!;
    const caseRef = form.caseId ? (MOCK_CASES_REF.find((c) => c._id === form.caseId) ?? null) : null;

    const payload: Partial<ITask> = {
      _id: "t" + Date.now(), tenant: "t1",
      case: caseRef,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      taskType: form.taskType as TaskType,
      assignedTo: lawyer,
      assignedBy: MOCK_LAWYERS.find((l) => l._id === MOCK_CURRENT_USER._id) ?? MOCK_LAWYERS[0]!,
      status: initialStatus ?? "pending",
      priority: form.priority as TaskPriority,
      dueDate: form.dueDate || null,
      completedAt: null,
      attachments: [],
      notes: form.notes.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const created = await createTask(payload).unwrap();
      onCreated?.(created);
      onClose();
    } catch (err) {
      // Error is handled at Demo level for visibility
      throw err;
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 flex flex-col max-h-[95vh]">

        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC] flex-shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#0F2544]/10 flex items-center justify-center flex-shrink-0">
            <Icon name="plus" className="w-5 h-5 text-[#0F2544]" />
          </div>
          <div>
            <h2 className="text-[18px] font-bold text-[#0F2544]">إضافة مهمة جديدة</h2>
            <p className="text-xs text-neutral-500 mt-0.5">حدد تفاصيل المهمة والمسؤول والموعد</p>
          </div>
          <button onClick={onClose}
            className="mr-auto w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div ref={bodyRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

            {/* Section A — عنوان ونوع */}
            <div className="space-y-4">
              {/* Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-neutral-700">
                    عنوان المهمة <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-xs ${titleLen > 130 ? "text-amber-600" : "text-neutral-400"}`}>
                    {titleLen}/150
                  </span>
                </div>
                <input
                  value={form.title}
                  onChange={(e) => setField("title", e.target.value.slice(0, 150))}
                  onBlur={() => setTouched((p) => ({ ...p, title: true }))}
                  placeholder="مثال: إعداد مذكرة المرافعة الختامية لقضية الإخلاء..."
                  className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 transition-colors
                    ${errors.title && touched.title ? "border-red-400 bg-red-50/30" : "border-[#E4E2DC]"}`}
                />
                {touched.title && <FieldError msg={errors.title} />}
              </div>

              {/* Task Type */}
              <TaskTypeSelector
                value={form.taskType}
                onChange={(v) => setField("taskType", v)}
                error={touched.taskType ? errors.taskType : undefined}
              />

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-neutral-700">الوصف (اختياري)</label>
                  <span className={`text-xs ${descLen > 450 ? "text-amber-600" : "text-neutral-400"}`}>
                    {descLen}/500
                  </span>
                </div>
                <textarea
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value.slice(0, 500))}
                  rows={3}
                  placeholder="أضف وصفاً تفصيلياً للمهمة إن وجد..."
                  className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none placeholder:text-neutral-400"
                />
              </div>
            </div>

            {/* Section B — القضية */}
            <div className="border-t border-[#E4E2DC] pt-5 space-y-3">
              <div className="flex items-center gap-2">
                <Icon name="briefcase" className="w-4 h-4 text-neutral-500" />
                <p className="text-sm font-semibold text-neutral-700">ربط بقضية (اختياري)</p>
              </div>
              <p className="text-xs text-neutral-400">يمكنك إنشاء مهمة مستقلة دون ربطها بقضية</p>

              {lockedCase ? (
                <LockedCaseBanner caseRef={lockedCase} />
              ) : (
                <CaseCombobox
                  cases={MOCK_CASES_REF}
                  value={form.caseId}
                  onChange={(v) => setField("caseId", v)}
                />
              )}
            </div>

            {/* Section C — التعيين والأولوية */}
            <div className="border-t border-[#E4E2DC] pt-5 space-y-4">
              <div className="grid grid-cols-2 gap-5">
                {/* Assigned To */}
                <div>
                  <label className="text-xs font-medium text-neutral-700 block mb-1.5">
                    تعيين إلى <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    {/* Avatar preview */}
                    {form.assignedToId && (
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-bold text-[#0F2544] pointer-events-none z-10">
                        {getInitials(MOCK_LAWYERS.find((l) => l._id === form.assignedToId) ?? MOCK_LAWYERS[0]!)}
                      </div>
                    )}
                    <select
                      value={form.assignedToId}
                      onChange={(e) => { setField("assignedToId", e.target.value); }}
                      className={`w-full h-10 rounded-md border pr-10 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white transition-colors appearance-none
                        ${errors.assignedToId && touched.assignedToId ? "border-red-400 bg-red-50/30" : "border-[#E4E2DC]"}`}>
                      <option value="">اختر المسؤول...</option>
                      {MOCK_LAWYERS.map((l) => (
                        <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>
                      ))}
                    </select>
                    <Icon name="chevronDown" className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
                  </div>
                  {touched.assignedToId && <FieldError msg={errors.assignedToId} />}
                </div>

                {/* Priority — spans full if needed, but we put it below */}
                <div className="col-span-1" />
              </div>

              {/* Priority full row */}
              <PrioritySelector
                value={form.priority}
                onChange={(v) => setField("priority", v)}
                error={touched.priority ? errors.priority : undefined}
              />
            </div>

            {/* Section D — الموعد والملاحظات */}
            <div className="border-t border-[#E4E2DC] pt-5 space-y-4">
              <div className="grid grid-cols-2 gap-5">
                {/* Due Date */}
                <div>
                  <label className="text-xs font-medium text-neutral-700 block mb-1.5">
                    موعد الاستحقاق (اختياري)
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={form.dueDate}
                      min={D(1)}
                      onChange={(e) => setField("dueDate", e.target.value)}
                      className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
                    />
                  </div>
                  {dueDateIsToday && (
                    <div className="flex items-center gap-1.5 mt-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <Icon name="alert" className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                      <p className="text-xs text-amber-700 font-medium">الموعد اليوم — ستكون المهمة عاجلة</p>
                    </div>
                  )}
                </div>

                {/* Empty col for future fields */}
                <div />
              </div>

              {/* Notes */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-neutral-700">ملاحظات داخلية (اختياري)</label>
                  <span className={`text-xs ${notesLen > 250 ? "text-amber-600" : "text-neutral-400"}`}>
                    {notesLen}/300
                  </span>
                </div>
                <textarea
                  value={form.notes}
                  onChange={(e) => setField("notes", e.target.value.slice(0, 300))}
                  rows={2}
                  placeholder="ملاحظات خاصة بالمكتب، لا تُعرض للموكل..."
                  className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none placeholder:text-neutral-400"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E4E2DC] flex-shrink-0">
            <div className="flex gap-3">
              <button type="button" onClick={onClose}
                className="flex-1 h-10 rounded-md border border-[#E4E2DC] text-sm text-neutral-600 hover:bg-neutral-50 transition-colors font-medium">
                إلغاء
              </button>
              <button type="submit" disabled={isLoading}
                className="flex-1 h-10 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    جاري الإضافة...
                  </>
                ) : (
                  <>
                    <Icon name="plus" className="w-4 h-4" />
                    إضافة المهمة
                  </>
                )}
              </button>
            </div>
            {caseId && (
              <p className="text-xs text-neutral-400 text-center mt-2.5 flex items-center justify-center gap-1">
                <Icon name="briefcase" className="w-3.5 h-3.5" />
                ستظهر المهمة في تبويب المهام بصفحة القضية
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ────────────────────────────────────────────────────────────
interface DevState { hasPreSelectedCase: boolean; simulateError: boolean; initialStatus: TaskStatus }
function DevControlsPanel({ controls, onChange }: { controls: DevState; onChange: (c: Partial<DevState>) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 left-4 z-[9990]">
      {open ? (
        <div className="bg-[#071829] text-white rounded-xl shadow-xl p-4 w-64" dir="ltr">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono font-bold text-[#C9A84C]">DEV CONTROLS — 7.3</span>
            <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white text-xs">✕</button>
          </div>
          <label className="flex items-center gap-2 mb-2 cursor-pointer">
            <input type="checkbox" checked={controls.hasPreSelectedCase}
              onChange={(e) => onChange({ hasPreSelectedCase: e.target.checked })} className="accent-[#C9A84C]" />
            <span className="text-xs text-white/80">Pre-selected Case (c1)</span>
          </label>
          <label className="flex items-center gap-2 mb-3 cursor-pointer">
            <input type="checkbox" checked={controls.simulateError}
              onChange={(e) => onChange({ simulateError: e.target.checked })} className="accent-[#C9A84C]" />
            <span className="text-xs text-white/80">Simulate API Error</span>
          </label>
          <div className="border-t border-white/10 pt-3">
            <p className="text-xs text-white/40 mb-2">Initial Status</p>
            {(["pending","in_progress","completed","cancelled"] as TaskStatus[]).map((s) => (
              <label key={s} className="flex items-center gap-2 mb-1.5 cursor-pointer">
                <input type="radio" name="status" checked={controls.initialStatus === s}
                  onChange={() => onChange({ initialStatus: s })} className="accent-[#C9A84C]" />
                <span className="text-xs text-white/70">{s}</span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="bg-[#071829] text-[#C9A84C] text-xs font-mono px-3 py-2 rounded-lg shadow-lg hover:bg-[#0F2544] transition-colors">⚙ DEV</button>
      )}
    </div>
  );
}

// ─── SIDEBAR (minimal) ────────────────────────────────────────────────────────
const SIDEBAR_NAV = [
  { group: "الرئيسية", items: [{ label: "لوحة التحكم", icon: "dashboard", active: false }] },
  { group: "إدارة القضايا", items: [
    { label: "العملاء", icon: "users2", active: false },
    { label: "القضايا", icon: "briefcase", active: false },
    { label: "الجلسات", icon: "calendar", active: false },
  ]},
  { group: "التشغيل", items: [
    { label: "المهام", icon: "tasks", active: true },
    { label: "المالية", icon: "wallet", active: false },
  ]},
];
const ICON_PATHS: Record<string, string> = {
  dashboard: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z",
  users2: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  briefcase: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  tasks: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  wallet: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
};

// ─── DEMO PAGE ────────────────────────────────────────────────────────────────
export default function CreateTaskDialogDemo() {
  const [devState, setDevState] = useState<DevState>({ hasPreSelectedCase: false, simulateError: false, initialStatus: "pending" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [createdTasks, setCreatedTasks] = useState<ITask[]>([]);
  const { toasts, add: addToast } = useToasts();

  const previewCaseId = devState.hasPreSelectedCase ? "c1" : undefined;

  async function handleSubmit() {
    // The dialog handles mutation internally; we intercept via onCreated
  }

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
          {SIDEBAR_NAV.map((g) => (
            <div key={g.group} className="mb-5">
              <p className="text-white/30 text-[10px] uppercase tracking-widest font-medium px-3 mb-2">{g.group}</p>
              {g.items.map((item) => (
                <button key={item.label}
                  className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm font-medium mb-0.5 transition-colors ${item.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/5"}`}>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={ICON_PATHS[item.icon] ?? ""} />
                  </svg>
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
          </div>
        </div>
      </aside>

      {/* Top Bar */}
      <header className="fixed top-0 right-64 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 z-20">
        <nav className="flex items-center gap-1 text-sm">
          <button className="text-neutral-500 hover:text-[#0F2544]">الرئيسية</button>
          <span className="text-neutral-300 mx-1">‹</span>
          <span className="text-[#0F2544] font-medium">المهام</span>
        </nav>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold">م.س</div>
        </div>
      </header>

      {/* Main */}
      <main className="mr-64 mt-14 px-8 py-6">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">لوحة المهام</h1>
            <p className="text-sm text-neutral-500 mt-1">معاينة: نافذة إضافة مهمة جديدة (7.3)</p>
          </div>
          <button onClick={() => setDialogOpen(true)}
            className="flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0F2544] text-white text-sm font-semibold hover:bg-[#071829] transition-colors shadow-sm">
            <Icon name="plus" className="w-4 h-4" />
            إضافة مهمة
          </button>
        </div>

        {/* Feature demo cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { title: "اختيار النوع", desc: "٧ أنواع من المهام بأيقونات تفاعلية", icon: "tasks" },
            { title: "الأولوية", desc: "٤ مستويات بأزرار راديو ملونة", icon: "scale" },
            { title: "ربط بقضية", desc: "Combobox بحثي أو قفل تلقائي إن حُدد مسبقاً", icon: "briefcase" },
          ].map((c) => (
            <div key={c.title} className="bg-white rounded-xl border border-[#E4E2DC] p-5 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-[#0F2544]/8 flex items-center justify-center mb-3">
                <svg className="w-5 h-5 text-[#0F2544]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={ICON_PATHS[c.icon] ?? ICON_PATHS.tasks!} />
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#0F2544]">{c.title}</p>
              <p className="text-xs text-neutral-500 mt-1">{c.desc}</p>
            </div>
          ))}
        </div>

        {/* Created tasks preview */}
        {createdTasks.length > 0 && (
          <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E2DC]">
              <p className="text-sm font-semibold text-[#0F2544]">المهام المضافة في هذه الجلسة ({createdTasks.length})</p>
            </div>
            <div className="divide-y divide-[#E4E2DC]">
              {createdTasks.map((t) => {
                const pc = (() => {
                  const m: Record<TaskPriority, { badge: string; label: string }> = {
                    urgent: { badge: "bg-red-100 text-red-800", label: "عاجلة" },
                    high:   { badge: "bg-orange-100 text-orange-800", label: "عالية" },
                    medium: { badge: "bg-amber-100 text-amber-700", label: "متوسطة" },
                    low:    { badge: "bg-neutral-100 text-neutral-500", label: "منخفضة" },
                  };
                  return m[t.priority];
                })();
                return (
                  <div key={t._id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800">{t.title}</p>
                      <p className="text-xs text-neutral-400 mt-0.5">{getTaskTypeLabel(t.taskType)}</p>
                    </div>
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${pc.badge}`}>{pc.label}</span>
                    <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                      <div className="w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-bold text-[#0F2544]">
                        {getInitials(t.assignedTo)}
                      </div>
                      {t.assignedTo.firstName}
                    </div>
                    {t.case && (
                      <code className="font-mono text-xs text-[#0F2544] bg-neutral-100 px-2 py-0.5 rounded">
                        {t.case.internalFileNumber}
                      </code>
                    )}
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">✓ مضافة</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Dialog */}
      <CreateTaskDialog
        caseId={previewCaseId}
        initialStatus={devState.initialStatus}
        isOpen={dialogOpen}
        simulateError={devState.simulateError}
        onClose={() => setDialogOpen(false)}
        onCreated={(task) => {
          setCreatedTasks((p) => [task, ...p]);
          addToast("تم إضافة المهمة بنجاح", { description: task.title });
          setDialogOpen(false);
        }}
      />

      {/* Toasts */}
      <ToastsRenderer toasts={toasts} />

      {/* Dev Controls */}
      <DevControlsPanel controls={devState} onChange={(c) => setDevState((p) => ({ ...p, ...c }))} />
    </div>
  );
}
