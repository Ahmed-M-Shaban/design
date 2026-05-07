"use client";

import React, { useReducer, useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft, Plus, Download,
  MoreHorizontal, Search, Eye, Pencil, Ban, CheckCircle,
  Trash2, RefreshCw, AlertTriangle, Loader2, X, ChevronRight,
  Users, ArrowUpDown,
} from "lucide-react";

// ─────────────────────────────────────────────
// TOAST (lightweight inline Sonner-like)
// ─────────────────────────────────────────────
type ToastType = "success" | "error" | "info";
interface ToastItem { id: number; type: ToastType; title: string; description?: string; }
let toastIdCounter = 0;
const toastListeners: Array<(t: ToastItem) => void> = [];
const toast = {
  success: (title: string, opts?: { description?: string }) => {
    const item: ToastItem = { id: ++toastIdCounter, type: "success", title, description: opts?.description };
    toastListeners.forEach((l) => l(item));
  },
  error: (title: string, opts?: { description?: string }) => {
    const item: ToastItem = { id: ++toastIdCounter, type: "error", title, description: opts?.description };
    toastListeners.forEach((l) => l(item));
  },
  info: (title: string, opts?: { description?: string }) => {
    const item: ToastItem = { id: ++toastIdCounter, type: "info", title, description: opts?.description };
    toastListeners.forEach((l) => l(item));
  },
};

function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    const handler = (t: ToastItem) => {
      setToasts((prev) => [...prev, t]);
      setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== t.id)),
        t.type === "error" ? 6000 : 4000);
    };
    toastListeners.push(handler);
    return () => { const idx = toastListeners.indexOf(handler); if (idx > -1) toastListeners.splice(idx, 1); };
  }, []);
  return (
    <div className="fixed bottom-4 left-64 z-[100] space-y-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm min-w-[260px] max-w-[340px] transition-all ${t.type === "success" ? "bg-white border-green-200" : t.type === "error" ? "bg-white border-red-200" : "bg-white border-blue-200"}`}>
          <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${t.type === "success" ? "bg-green-500" : t.type === "error" ? "bg-red-500" : "bg-blue-500"}`} />
          <div>
            <p className="font-semibold text-neutral-800">{t.title}</p>
            {t.description && <p className="text-neutral-500 text-xs mt-0.5">{t.description}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────
export type SubscriptionStatus = "trial" | "active" | "past_due" | "suspended" | "cancelled";

export interface ISubscriptionPlanRef {
  _id: string;
  nameAr: string;
  name: string;
  monthlyPrice: number;
}

export interface ITenant {
  _id: string;
  firmName: string;
  firmNameAr: string;
  slug: string;
  adminEmail: string;
  adminName: string;
  phone: string;
  governorate: string;
  subscriptionPlan: ISubscriptionPlanRef;
  subscriptionStatus: SubscriptionStatus;
  subscriptionEnd?: string;
  trialEndsAt?: string;
  isActive: boolean;
  usersCount: number;
  casesCount: number;
  createdAt: string;
}

export interface ICreateTenantDto {
  firmNameAr: string;
  firmName: string;
  slug: string;
  adminName: string;
  adminEmail: string;
  phone: string;
  governorate: string;
  planId: string;
}

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const MOCK_PLANS: ISubscriptionPlanRef[] = [
  { _id: "plan1", nameAr: "الأساسية", name: "Basic", monthlyPrice: 299 },
  { _id: "plan2", nameAr: "الاحترافية", name: "Professional", monthlyPrice: 599 },
  { _id: "plan3", nameAr: "المؤسسية", name: "Enterprise", monthlyPrice: 1199 },
];

const GOVERNORATES = ["القاهرة", "الإسكندرية", "الجيزة", "أسيوط", "المنصورة", "طنطا", "الزقازيق", "المنوفية"];

const MOCK_TENANTS: ITenant[] = [
  { _id: "t1", firmNameAr: "مكتب الوفاء للاستشارات القانونية", firmName: "Al-Wafa Legal", slug: "alwafa", adminEmail: "admin@alwafa.eg", adminName: "محمد علي", phone: "+201001234567", governorate: "القاهرة", subscriptionPlan: MOCK_PLANS[1]!, subscriptionStatus: "trial", trialEndsAt: new Date(Date.now() + 4 * 86400000).toISOString(), isActive: true, usersCount: 4, casesCount: 18, createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
  { _id: "t2", firmNameAr: "مجموعة الشروق للقانون والتحكيم", firmName: "Al-Shorouk Law", slug: "alshorouk", adminEmail: "admin@shorouk.eg", adminName: "أحمد الشروق", phone: "+201112345678", governorate: "الإسكندرية", subscriptionPlan: MOCK_PLANS[2]!, subscriptionStatus: "active", subscriptionEnd: new Date(Date.now() + 180 * 86400000).toISOString(), isActive: true, usersCount: 12, casesCount: 145, createdAt: new Date(Date.now() - 90 * 86400000).toISOString() },
  { _id: "t3", firmNameAr: "مكتب النصر للقانون التجاري", firmName: "Al-Nasr Law", slug: "alnasr", adminEmail: "admin@alnasr.eg", adminName: "سامي النصر", phone: "+201223456789", governorate: "الجيزة", subscriptionPlan: MOCK_PLANS[0]!, subscriptionStatus: "past_due", subscriptionEnd: new Date(Date.now() - 5 * 86400000).toISOString(), isActive: true, usersCount: 2, casesCount: 33, createdAt: new Date(Date.now() - 200 * 86400000).toISOString() },
  { _id: "t4", firmNameAr: "مكتب القدس للشؤون الجنائية", firmName: "Al-Quds Law", slug: "alquds", adminEmail: "admin@alquds.eg", adminName: "خالد القدس", phone: "+201334567890", governorate: "القاهرة", subscriptionPlan: MOCK_PLANS[1]!, subscriptionStatus: "active", subscriptionEnd: new Date(Date.now() + 60 * 86400000).toISOString(), isActive: true, usersCount: 7, casesCount: 89, createdAt: new Date(Date.now() - 150 * 86400000).toISOString() },
  { _id: "t5", firmNameAr: "مكتب الفاروق للشؤون القانونية", firmName: "Al-Farouq Legal", slug: "alfarouq", adminEmail: "admin@alfarouq.eg", adminName: "عمر الفاروق", phone: "+201445678901", governorate: "المنصورة", subscriptionPlan: MOCK_PLANS[2]!, subscriptionStatus: "active", subscriptionEnd: new Date(Date.now() + 300 * 86400000).toISOString(), isActive: true, usersCount: 18, casesCount: 201, createdAt: new Date(Date.now() - 365 * 86400000).toISOString() },
  { _id: "t6", firmNameAr: "مجموعة العدل للمحاماة والتحكيم", firmName: "Al-Adl Law Group", slug: "aladl", adminEmail: "admin@aladl.eg", adminName: "يوسف العدل", phone: "+201556789012", governorate: "طنطا", subscriptionPlan: MOCK_PLANS[0]!, subscriptionStatus: "suspended", isActive: false, usersCount: 3, casesCount: 12, createdAt: new Date(Date.now() - 400 * 86400000).toISOString() },
  { _id: "t7", firmNameAr: "مكتب الأمانة للشؤون المدنية", firmName: "Al-Amana Civil", slug: "alamana", adminEmail: "admin@alamana.eg", adminName: "إبراهيم الأمانة", phone: "+201667890123", governorate: "أسيوط", subscriptionPlan: MOCK_PLANS[1]!, subscriptionStatus: "active", subscriptionEnd: new Date(Date.now() + 120 * 86400000).toISOString(), isActive: true, usersCount: 9, casesCount: 76, createdAt: new Date(Date.now() - 250 * 86400000).toISOString() },
  { _id: "t8", firmNameAr: "مكتب الحق للاستشارات والتحكيم", firmName: "Al-Haq Legal", slug: "alhaq", adminEmail: "admin@alhaq.eg", adminName: "سعيد الحق", phone: "+201778901234", governorate: "الزقازيق", subscriptionPlan: MOCK_PLANS[0]!, subscriptionStatus: "trial", trialEndsAt: new Date(Date.now() + 10 * 86400000).toISOString(), isActive: true, usersCount: 2, casesCount: 5, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
  { _id: "t9", firmNameAr: "شركة الميزان للخدمات القانونية", firmName: "Al-Mizan Legal", slug: "almizan", adminEmail: "admin@almizan.eg", adminName: "ناصر الميزان", phone: "+201889012345", governorate: "القاهرة", subscriptionPlan: MOCK_PLANS[2]!, subscriptionStatus: "active", subscriptionEnd: new Date(Date.now() + 240 * 86400000).toISOString(), isActive: true, usersCount: 22, casesCount: 312, createdAt: new Date(Date.now() - 500 * 86400000).toISOString() },
  { _id: "t10", firmNameAr: "مكتب الرشاد للقضايا التجارية", firmName: "Al-Rashad Law", slug: "alrashad", adminEmail: "admin@alrashad.eg", adminName: "فاروق الرشاد", phone: "+201990123456", governorate: "الإسكندرية", subscriptionPlan: MOCK_PLANS[1]!, subscriptionStatus: "cancelled", isActive: false, usersCount: 0, casesCount: 44, createdAt: new Date(Date.now() - 600 * 86400000).toISOString() },
];

// ─────────────────────────────────────────────
// 3. MOCK RTK QUERY HOOKS
// ─────────────────────────────────────────────
interface PaginatedResponse<T> { data: T[]; total: number; page: number; limit: number; }
interface TenantsQueryParams { page: number; limit: number; search: string; status: string; planId: string; governorate: string; }

function useGetTenantsQuery(params: TenantsQueryParams, simLoad: boolean, simError: boolean) {
  const [state, setState] = useState<{ data: PaginatedResponse<ITenant> | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (simLoad) { setState({ data: undefined, isLoading: true, isError: false }); return; }
    setState(s => ({ ...s, isLoading: true }));
    const t = setTimeout(() => {
      if (simError) { setState({ data: undefined, isLoading: false, isError: true }); return; }
      let filtered = MOCK_TENANTS.filter((ten) => {
        if (params.search && !ten.firmNameAr.includes(params.search) && !ten.firmName.toLowerCase().includes(params.search.toLowerCase()) && !ten.slug.includes(params.search)) return false;
        if (params.status && ten.subscriptionStatus !== params.status) return false;
        if (params.planId && ten.subscriptionPlan._id !== params.planId) return false;
        if (params.governorate && ten.governorate !== params.governorate) return false;
        return true;
      });
      const start = (params.page - 1) * params.limit;
      const paginated = filtered.slice(start, start + params.limit);
      setState({ data: { data: paginated, total: filtered.length, page: params.page, limit: params.limit }, isLoading: false, isError: false });
    }, 800);
    return () => clearTimeout(t);
  }, [params.page, params.search, params.status, params.planId, params.governorate, simLoad, simError, tick]);
  return { ...state, refetch: () => setTick(v => v + 1) };
}

function makeMutation<TArg, TResult>(
  handler: (arg: TArg) => Promise<TResult>,
  simError: boolean
): [((arg: TArg) => { unwrap: () => Promise<TResult> }), { isLoading: boolean; setLoading: (v: boolean) => void }] {
  let _setLoading = (_v: boolean) => {};
  const [isLoading, setIsLoading] = useState(false);
  _setLoading = setIsLoading;
  const mutateFn = (arg: TArg) => ({
    unwrap: () => {
      _setLoading(true);
      return new Promise<TResult>((resolve, reject) => {
        setTimeout(() => {
          _setLoading(false);
          if (simError) reject({ data: { message: "حدث خطأ في الاتصال بالخادم." } });
          else resolve(handler(arg) as unknown as TResult);
        }, 1000);
      });
    },
  });
  return [mutateFn, { isLoading, setLoading: setIsLoading }];
}

// ─────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────
function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  catch { return iso; }
}

const STATUS_CONFIG: Record<SubscriptionStatus, { cls: string; label: string }> = {
  trial: { cls: "bg-amber-100 text-amber-800", label: "تجريبي" },
  active: { cls: "bg-green-100 text-green-800", label: "نشط" },
  past_due: { cls: "bg-orange-100 text-orange-800", label: "متأخر" },
  suspended: { cls: "bg-red-100 text-red-800", label: "موقوف" },
  cancelled: { cls: "bg-neutral-100 text-neutral-600", label: "ملغي" },
};

function StatusBadge({ status }: { status: SubscriptionStatus }) {
  const cfg = STATUS_CONFIG[status];
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cfg.cls}`}>{cfg.label}</span>;
}

// ─────────────────────────────────────────────
// 5. UI STATE
// ─────────────────────────────────────────────
type DialogMode = "create" | "edit" | "view" | "suspend" | "activate" | "changePlan" | "delete" | null;

interface UiState {
  dialogMode: DialogMode;
  selectedId: string | null;
  filters: { search: string; status: string; planId: string; governorate: string; };
  pagination: { page: number; limit: number };
}

type UiAction =
  | { type: "OPEN_DIALOG"; mode: DialogMode; id?: string }
  | { type: "CLOSE_DIALOG" }
  | { type: "SET_FILTER"; payload: Partial<UiState["filters"]> }
  | { type: "CLEAR_FILTERS" }
  | { type: "SET_PAGE"; page: number }
  | { type: "SET_STATUS_FILTER"; status: string };

const initialUiState: UiState = {
  dialogMode: null, selectedId: null,
  filters: { search: "", status: "", planId: "", governorate: "" },
  pagination: { page: 1, limit: 8 },
};

function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case "OPEN_DIALOG": return { ...state, dialogMode: action.mode, selectedId: action.id ?? null };
    case "CLOSE_DIALOG": return { ...state, dialogMode: null, selectedId: null };
    case "SET_FILTER": return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 } };
    case "CLEAR_FILTERS": return { ...state, filters: initialUiState.filters, pagination: { ...state.pagination, page: 1 } };
    case "SET_PAGE": return { ...state, pagination: { ...state.pagination, page: action.page } };
    case "SET_STATUS_FILTER": return {
      ...state,
      filters: { ...state.filters, status: state.filters.status === action.status ? "" : action.status },
      pagination: { ...state.pagination, page: 1 },
    };
    default: return state;
  }
}

// ─────────────────────────────────────────────
// 6. SIDEBAR
// ─────────────────────────────────────────────
const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "نظرة عامة على المنصة", id: "dashboard" },
  { icon: Building2, label: "إدارة المستأجرين", id: "tenants" },
  { icon: CreditCard, label: "خطط الاشتراك", id: "plans" },
  { icon: Scale, label: "المحافظات والمحاكم", id: "courts" },
  { icon: Settings2, label: "إعدادات النظام", id: "settings" },
];

function Sidebar({ activeNav }: { activeNav: string }) {
  return (
    <div className="fixed top-0 right-0 h-full w-[260px] flex flex-col z-40" style={{ background: "#071829" }}>
      <div className="px-5 pt-6 pb-5">
        <div className="flex items-center gap-2.5 mb-3">
          <Scale className="w-6 h-6 text-[#C9A84C]" />
          <span className="text-white font-bold text-lg">LMS</span>
        </div>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#C9A84C]/20 text-[#C9A84C]">Super Admin</span>
      </div>
      <div className="mx-4 border-t border-white/10 mb-3" />
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <button key={item.id} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-right ${activeNav === item.id ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/[0.08]"}`}>
            <item.icon className="w-4 h-4 flex-shrink-0" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5">
          <CircleUser className="w-8 h-8 text-white/70 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium">مدير النظام</p>
            <p className="text-white/40 text-xs truncate">super@lms.eg</p>
          </div>
          <button className="text-white/40 hover:text-white transition-colors"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 7. TOP BAR
// ─────────────────────────────────────────────
function TopBar() {
  return (
    <div className="fixed top-0 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center px-6 z-30" style={{ right: 260 }}>
      <div className="flex items-center gap-1.5 text-sm flex-1">
        <span className="text-neutral-400 cursor-pointer hover:text-[#0F2544]">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-[#0F2544] font-medium">إدارة المستأجرين</span>
      </div>
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-md hover:bg-neutral-100 transition-colors">
          <Bell className="w-5 h-5 text-neutral-500" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#C9A84C] rounded-full" />
        </button>
        <div className="w-px h-5 bg-neutral-200" />
        <div className="w-8 h-8 rounded-full bg-[#0F2544] flex items-center justify-center">
          <span className="text-white text-xs font-bold">م.ن</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 8. STAT PILLS
// ─────────────────────────────────────────────
interface StatPillProps { label: string; count: number; cls: string; statusKey: string; activeFilter: string; onClick: (s: string) => void; }
function StatPill({ label, count, cls, statusKey, activeFilter, onClick }: StatPillProps) {
  const isActive = activeFilter === statusKey;
  return (
    <button
      onClick={() => onClick(statusKey)}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${isActive ? `${cls} border-transparent shadow-sm ring-2 ring-offset-1 ring-[#0F2544]/30` : "bg-white border-[#E4E2DC] text-neutral-600 hover:border-[#0F2544]/30 hover:bg-neutral-50"}`}
    >
      <span className={`text-lg font-bold ${isActive ? "" : "text-[#0F2544]"}`}>{count}</span>
      <span>{label}</span>
    </button>
  );
}

// ─────────────────────────────────────────────
// 9. DROPDOWN MENU (inline)
// ─────────────────────────────────────────────
interface DropdownItem { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void; danger?: boolean; }
function ActionDropdown({ items }: { items: DropdownItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-neutral-100 transition-colors">
        <MoreHorizontal className="w-4 h-4 text-neutral-500" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 min-w-[160px]">
          {items.map((item, i) => (
            <button key={i} onClick={() => { item.onClick(); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-right transition-colors ${item.danger ? "text-red-600 hover:bg-red-50" : "text-neutral-700 hover:bg-neutral-50"}`}>
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. DIALOGS
// ─────────────────────────────────────────────
interface DialogShellProps { open: boolean; onClose: () => void; title: string; subtitle?: string; maxWidth?: string; danger?: boolean; children: React.ReactNode; }
function DialogShell({ open, onClose, title, subtitle, maxWidth = "max-w-2xl", danger, children }: DialogShellProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${maxWidth} bg-white rounded-xl shadow-2xl border ${danger ? "border-red-200" : "border-[#E4E2DC]"} flex flex-col max-h-[90vh]`}>
        <div className={`flex items-start justify-between p-6 border-b ${danger ? "border-red-100 bg-red-50 rounded-t-xl" : "border-[#E4E2DC]"}`}>
          <div>
            <h2 className={`text-[18px] font-semibold ${danger ? "text-red-700" : "text-[#0F2544]"}`}>{title}</h2>
            {subtitle && <p className="text-sm text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-neutral-100 transition-colors"><X className="w-4 h-4 text-neutral-400" /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// CREATE / EDIT FORM
interface TenantFormFields { firmNameAr: string; firmName: string; slug: string; adminName: string; adminEmail: string; phone: string; governorate: string; planId: string; }
interface TenantFormError { [K in keyof TenantFormFields]?: string }

function TenantFormDialog({
  open, onClose, tenant, simError,
  onSave,
}: {
  open: boolean; onClose: () => void;
  tenant?: ITenant | null;
  simError: boolean;
  onSave: () => void;
}) {
  const isEdit = !!tenant;
  const [fields, setFields] = useState<TenantFormFields>({
    firmNameAr: "", firmName: "", slug: "", adminName: "", adminEmail: "", phone: "", governorate: "", planId: "",
  });
  const [errors, setErrors] = useState<TenantFormError>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFields(tenant ? {
        firmNameAr: tenant.firmNameAr, firmName: tenant.firmName, slug: tenant.slug,
        adminName: tenant.adminName, adminEmail: tenant.adminEmail, phone: tenant.phone,
        governorate: tenant.governorate, planId: tenant.subscriptionPlan._id,
      } : { firmNameAr: "", firmName: "", slug: "", adminName: "", adminEmail: "", phone: "", governorate: "", planId: "" });
      setErrors({});
    }
  }, [open, tenant]);

  const validate = (): boolean => {
    const e: TenantFormError = {};
    if (!fields.firmNameAr.trim()) e.firmNameAr = "الاسم العربي مطلوب";
    if (!fields.firmName.trim()) e.firmName = "الاسم الإنجليزي مطلوب";
    if (!fields.slug.match(/^[a-z0-9-]+$/)) e.slug = "يجب أن يحتوي على أحرف إنجليزية صغيرة وأرقام وشرطات فقط";
    if (!fields.adminName.trim()) e.adminName = "اسم المدير مطلوب";
    if (!fields.adminEmail.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.adminEmail = "بريد إلكتروني غير صالح";
    if (!fields.phone.match(/^\+20[0-9]{10}$/)) e.phone = "رقم هاتف مصري غير صالح (مثال: +20xxxxxxxxxx)";
    if (!fields.governorate) e.governorate = "يرجى اختيار المحافظة";
    if (!fields.planId) e.planId = "يرجى اختيار خطة الاشتراك";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    await new Promise<void>((resolve, reject) => setTimeout(() => {
      if (simError) reject({ data: { message: "خطأ في الاتصال بالخادم." } });
      else resolve();
    }, 1000));
    setSubmitting(false);
    if (!simError) {
      toast.success(isEdit ? "تم تحديث بيانات المستأجر بنجاح" : "تم إضافة المستأجر بنجاح");
      onSave();
      onClose();
    } else {
      toast.error("فشل الحفظ", { description: "خطأ في الاتصال بالخادم." });
    }
  };

  const InputField = ({ name, label, placeholder, type = "text" }: { name: keyof TenantFormFields; label: string; placeholder?: string; type?: string }) => (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}</label>
      <input
        type={type}
        value={fields[name]}
        onChange={(e) => setFields((f) => ({ ...f, [name]: e.target.value }))}
        placeholder={placeholder}
        className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors[name] ? "border-red-400 bg-red-50" : "border-[#E4E2DC]"}`}
      />
      {errors[name] && <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3" />{errors[name]}</p>}
    </div>
  );

  return (
    <DialogShell open={open} onClose={onClose} title={isEdit ? "تعديل بيانات المستأجر" : "إضافة مستأجر جديد"} subtitle={isEdit ? tenant?.firmNameAr : "أدخل بيانات مكتب المحاماة والمدير المسؤول"} maxWidth="max-w-2xl">
      <div className="p-6 grid grid-cols-2 gap-6">
        <InputField name="firmNameAr" label="اسم المكتب (عربي)" placeholder="مكتب العدل للمحاماة" />
        <InputField name="firmName" label="اسم المكتب (إنجليزي)" placeholder="Al-Adl Law Firm" />
        <InputField name="slug" label="المعرف الفريد (Slug)" placeholder="aladl" />
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">المحافظة</label>
          <select value={fields.governorate} onChange={(e) => setFields((f) => ({ ...f, governorate: e.target.value }))}
            className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white ${errors.governorate ? "border-red-400" : "border-[#E4E2DC]"}`}>
            <option value="">اختر المحافظة</option>
            {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          {errors.governorate && <p className="text-xs text-red-600 mt-1">{errors.governorate}</p>}
        </div>
        <InputField name="adminName" label="اسم المدير المسؤول" placeholder="محمد أحمد" />
        <InputField name="adminEmail" label="البريد الإلكتروني" placeholder="admin@firm.eg" type="email" />
        <InputField name="phone" label="رقم الهاتف" placeholder="+201xxxxxxxxx" />
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">خطة الاشتراك</label>
          <select value={fields.planId} onChange={(e) => setFields((f) => ({ ...f, planId: e.target.value }))}
            className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white ${errors.planId ? "border-red-400" : "border-[#E4E2DC]"}`}>
            <option value="">اختر الخطة</option>
            {MOCK_PLANS.map((p) => <option key={p._id} value={p._id}>{p.nameAr} — {p.monthlyPrice} ج.م/شهر</option>)}
          </select>
          {errors.planId && <p className="text-xs text-red-600 mt-1">{errors.planId}</p>}
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
        <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
        <button onClick={handleSubmit} disabled={submitting}
          className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-60 transition-colors flex items-center gap-2">
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting ? "جاري الحفظ..." : isEdit ? "حفظ التغييرات" : "إضافة المستأجر"}
        </button>
      </div>
    </DialogShell>
  );
}

// CONFIRM DIALOG (suspend / activate / delete)
type ConfirmVariant = "suspend" | "activate" | "delete";
function ConfirmDialog({ open, onClose, variant, tenant, simError, onConfirm }: {
  open: boolean; onClose: () => void; variant: ConfirmVariant | null;
  tenant?: ITenant | null; simError: boolean; onConfirm: () => void;
}) {
  const [loading, setLoading] = useState(false);
  if (!open || !variant || !tenant) return null;
  const configs: Record<ConfirmVariant, { title: string; desc: string; btn: string; btnCls: string; icon: React.ReactNode; isDanger: boolean }> = {
    suspend: { title: "تعليق حساب المستأجر", desc: `هل أنت متأكد من تعليق حساب "${tenant.firmNameAr}"؟ لن يتمكن المستخدمون من الوصول إلى النظام.`, btn: "تعليق الحساب", btnCls: "bg-red-600 hover:bg-red-700 text-white", icon: <Ban className="w-5 h-5 text-red-500" />, isDanger: true },
    activate: { title: "تفعيل حساب المستأجر", desc: `هل تريد تفعيل حساب "${tenant.firmNameAr}"؟ سيتمكن المستخدمون من الوصول مجدداً.`, btn: "تفعيل الحساب", btnCls: "bg-green-600 hover:bg-green-700 text-white", icon: <CheckCircle className="w-5 h-5 text-green-500" />, isDanger: false },
    delete: { title: "حذف المستأجر نهائياً", desc: `سيتم حذف جميع بيانات "${tenant.firmNameAr}" بشكل نهائي ولا يمكن التراجع عن هذا الإجراء.`, btn: "حذف نهائي", btnCls: "bg-red-600 hover:bg-red-700 text-white", icon: <Trash2 className="w-5 h-5 text-red-500" />, isDanger: true },
  };
  const cfg = configs[variant];
  const handleConfirm = async () => {
    setLoading(true);
    await new Promise<void>((resolve, reject) => setTimeout(() => {
      if (simError) reject(); else resolve();
    }, 900));
    setLoading(false);
    if (!simError) { toast.success("تمت العملية بنجاح"); onConfirm(); onClose(); }
    else toast.error("فشلت العملية", { description: "يرجى المحاولة مجدداً." });
  };
  return (
    <DialogShell open={open} onClose={onClose} title={cfg.title} maxWidth="max-w-lg" danger={cfg.isDanger}>
      <div className="p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.isDanger ? "bg-red-100" : "bg-green-100"}`}>{cfg.icon}</div>
          <p className="text-sm text-neutral-600 leading-relaxed pt-1">{cfg.desc}</p>
        </div>
        <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg p-3 text-sm">
          <p className="font-medium text-neutral-700">{tenant.firmNameAr}</p>
          <p className="text-neutral-400 text-xs font-mono mt-0.5">{tenant.slug}</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
        <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
        <button onClick={handleConfirm} disabled={loading} className={`h-9 px-4 rounded-md text-sm font-medium disabled:opacity-60 transition-colors flex items-center gap-2 ${cfg.btnCls}`}>
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "جاري التنفيذ..." : cfg.btn}
        </button>
      </div>
    </DialogShell>
  );
}

// CHANGE PLAN DIALOG
function ChangePlanDialog({ open, onClose, tenant, simError, onConfirm }: {
  open: boolean; onClose: () => void; tenant?: ITenant | null; simError: boolean; onConfirm: () => void;
}) {
  const [selectedPlan, setSelectedPlan] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (open && tenant) setSelectedPlan(tenant.subscriptionPlan._id); }, [open, tenant]);
  if (!open || !tenant) return null;
  const handleConfirm = async () => {
    if (!selectedPlan || selectedPlan === tenant.subscriptionPlan._id) { toast.error("يرجى اختيار خطة مختلفة عن الخطة الحالية"); return; }
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => { if (simError) rej(); else res(); }, 900));
    setLoading(false);
    if (!simError) { toast.success("تم تغيير خطة الاشتراك بنجاح"); onConfirm(); onClose(); }
    else toast.error("فشل تغيير الخطة");
  };
  return (
    <DialogShell open={open} onClose={onClose} title="تغيير خطة الاشتراك" subtitle={tenant.firmNameAr} maxWidth="max-w-lg">
      <div className="p-6 space-y-3">
        <p className="text-sm text-neutral-500 mb-4">الخطة الحالية: <span className="font-semibold text-[#0F2544]">{tenant.subscriptionPlan.nameAr}</span></p>
        {MOCK_PLANS.map((plan) => (
          <label key={plan._id} className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${selectedPlan === plan._id ? "border-[#0F2544] bg-[#0F2544]/5" : "border-[#E4E2DC] hover:border-[#0F2544]/30"}`}>
            <input type="radio" name="plan" value={plan._id} checked={selectedPlan === plan._id} onChange={() => setSelectedPlan(plan._id)} className="accent-[#0F2544]" />
            <div className="flex-1">
              <p className="font-semibold text-neutral-800">{plan.nameAr}</p>
              <p className="text-xs text-neutral-500 font-mono">{plan.monthlyPrice} ج.م / شهرياً</p>
            </div>
            {tenant.subscriptionPlan._id === plan._id && <span className="text-xs bg-neutral-100 text-neutral-500 px-2 py-0.5 rounded-full">الحالية</span>}
          </label>
        ))}
      </div>
      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
        <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
        <button onClick={handleConfirm} disabled={loading} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-60 flex items-center gap-2">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "جاري الحفظ..." : "تأكيد التغيير"}
        </button>
      </div>
    </DialogShell>
  );
}

// ─────────────────────────────────────────────
// 11. TABLE
// ─────────────────────────────────────────────
function TenantTable({ tenants, onAction }: {
  tenants: ITenant[];
  onAction: (mode: DialogMode, id: string) => void;
}) {
  return (
    <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
            {["اسم المكتب", "الخطة", "الحالة", "المستخدمون", "القضايا", "انتهاء الاشتراك", ""].map((h, i) => (
              <th key={i} className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-neutral-500 text-right ${i === 6 ? "w-12" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tenants.map((t) => {
            const endDate = t.trialEndsAt ?? t.subscriptionEnd;
            return (
              <tr key={t._id} className="h-14 hover:bg-neutral-50/60 border-b border-[#E4E2DC]/60 last:border-0 transition-colors">
                <td className="px-4">
                  <div>
                    <p className="text-sm font-medium text-neutral-800">{t.firmNameAr}</p>
                    <p className="text-xs text-neutral-400 font-mono">{t.slug}</p>
                  </div>
                </td>
                <td className="px-4">
                  <span className="text-sm text-neutral-600">{t.subscriptionPlan.nameAr}</span>
                </td>
                <td className="px-4"><StatusBadge status={t.subscriptionStatus} /></td>
                <td className="px-4">
                  <div className="flex items-center gap-1.5 text-sm text-neutral-600">
                    <Users className="w-3.5 h-3.5 text-neutral-400" />
                    {t.usersCount}
                  </div>
                </td>
                <td className="px-4 text-sm text-neutral-600 font-mono">{t.casesCount}</td>
                <td className="px-4">
                  {endDate
                    ? <span className="font-mono text-sm text-neutral-500">{formatDate(endDate)}</span>
                    : <span className="text-neutral-300 text-sm">—</span>}
                </td>
                <td className="px-4">
                  <ActionDropdown items={[
                    { label: "عرض التفاصيل", icon: Eye, onClick: () => onAction("view", t._id) },
                    { label: "تعديل البيانات", icon: Pencil, onClick: () => onAction("edit", t._id) },
                    { label: "تغيير الخطة", icon: CreditCard, onClick: () => onAction("changePlan", t._id) },
                    ...(t.subscriptionStatus === "suspended"
                      ? [{ label: "تفعيل الحساب", icon: CheckCircle, onClick: () => onAction("activate", t._id) }]
                      : [{ label: "تعليق الحساب", icon: Ban, onClick: () => onAction("suspend", t._id) }]),
                    { label: "حذف نهائي", icon: Trash2, onClick: () => onAction("delete", t._id), danger: true },
                  ]} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────
// 12. TABLE SKELETON
// ─────────────────────────────────────────────
function TableSkeleton() {
  return (
    <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
      <div className="bg-neutral-50 border-b border-[#E4E2DC] h-10" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 border-b border-[#E4E2DC]/60 px-4 flex items-center gap-4">
          <div className="h-4 w-48 bg-neutral-100 rounded animate-pulse" />
          <div className="h-4 w-24 bg-neutral-100 rounded animate-pulse" />
          <div className="h-6 w-16 bg-neutral-100 rounded-full animate-pulse" />
          <div className="h-4 w-12 bg-neutral-100 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 13. PAGINATION
// ─────────────────────────────────────────────
function Pagination({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (p: number) => void }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4 text-sm text-neutral-600">
      <span>عرض {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} من {total} مستأجر</span>
      <div className="flex items-center gap-1">
        <button onClick={() => onPage(page - 1)} disabled={page === 1} className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] disabled:opacity-40 hover:bg-neutral-50 transition-colors"><ChevronRight className="w-4 h-4" /></button>
        {Array.from({ length: totalPages }).map((_, i) => (
          <button key={i} onClick={() => onPage(i + 1)}
            className={`h-8 w-8 rounded-md text-sm font-medium transition-colors ${page === i + 1 ? "bg-[#0F2544] text-white" : "border border-[#E4E2DC] hover:bg-neutral-50"}`}>
            {i + 1}
          </button>
        ))}
        <button onClick={() => onPage(page + 1)} disabled={page === totalPages} className="h-8 w-8 flex items-center justify-center rounded-md border border-[#E4E2DC] disabled:opacity-40 hover:bg-neutral-50 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 14. DEV CONTROLS
// ─────────────────────────────────────────────
interface DevState { simulateLoading: boolean; simulateError: boolean; simulateMutationError: boolean; }
function DevControls({ state, onChange }: { state: DevState; onChange: (p: Partial<DevState>) => void }) {
  const Toggle = ({ label, checked, onToggle, color = "bg-[#C9A84C]" }: { label: string; checked: boolean; onToggle: () => void; color?: string }) => (
    <label className="flex items-center justify-between mb-2 cursor-pointer">
      <span className="text-white/70 text-[11px]">{label}</span>
      <button onClick={onToggle} className={`w-9 h-5 rounded-full relative transition-colors ${checked ? color : "bg-white/20"}`}>
        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${checked ? "left-4" : "left-0.5"}`} />
      </button>
    </label>
  );
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl shadow-2xl p-4 w-58 border border-white/10">
      <p className="text-[#C9A84C] font-semibold mb-3 text-[11px] uppercase tracking-widest font-mono">⚙ Dev Controls</p>
      <Toggle label="Simulate Loading" checked={state.simulateLoading} onToggle={() => onChange({ simulateLoading: !state.simulateLoading, simulateError: false })} />
      <Toggle label="Simulate Fetch Error" checked={state.simulateError} onToggle={() => onChange({ simulateError: !state.simulateError, simulateLoading: false })} color="bg-red-500" />
      <Toggle label="Simulate Mutation Error" checked={state.simulateMutationError} onToggle={() => onChange({ simulateMutationError: !state.simulateMutationError })} color="bg-orange-500" />
    </div>
  );
}

// ─────────────────────────────────────────────
// 15. PAGE (DEFAULT EXPORT)
// ─────────────────────────────────────────────
export default function TenantManagementListPage() {
  const [devState, setDevState] = useState<DevState>({ simulateLoading: false, simulateError: false, simulateMutationError: false });
  const [ui, dispatch] = useReducer(uiReducer, initialUiState);
  const [searchInput, setSearchInput] = useState("");
  const [refetchTick, setRefetchTick] = useState(0);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => dispatch({ type: "SET_FILTER", payload: { search: searchInput } }), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useGetTenantsQuery(
    { page: ui.pagination.page, limit: ui.pagination.limit, ...ui.filters },
    devState.simulateLoading, devState.simulateError
  );

  // Recompute stat counts from all tenants (unfiltered)
  const allStatuses = MOCK_TENANTS.reduce<Record<string, number>>((acc, t) => {
    acc[t.subscriptionStatus] = (acc[t.subscriptionStatus] ?? 0) + 1;
    return acc;
  }, {});

  const selectedTenant = ui.selectedId ? (MOCK_TENANTS.find((t) => t._id === ui.selectedId) ?? null) : null;

  const handleAction = (mode: DialogMode, id: string) => dispatch({ type: "OPEN_DIALOG", mode, id });
  const handleClose = () => dispatch({ type: "CLOSE_DIALOG" });
  const handleSaved = () => { setRefetchTick((v) => v + 1); refetch(); };

  const handleExport = () => {
    toast.info("جاري تحضير ملف التصدير...");
    setTimeout(() => toast.success("تم تصدير البيانات بنجاح", { description: "تم تحميل الملف." }), 2000);
  };

  const hasActiveFilters = ui.filters.status || ui.filters.planId || ui.filters.governorate || ui.filters.search;

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      <Sidebar activeNav="tenants" />
      <TopBar />
      <ToastContainer />

      <main className="min-h-screen pt-14" style={{ marginRight: 260 }}>
        <div className="px-8 py-6">
          {/* Page Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-[22px] font-bold text-[#0F2544]">إدارة المستأجرين</h1>
              <p className="text-sm text-neutral-500 mt-1">عرض وإدارة جميع مكاتب المحاماة المسجلة في المنظومة</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleExport}
                className="h-9 px-4 rounded-md border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 flex items-center gap-2 transition-colors bg-white">
                <Download className="w-4 h-4" />
                تصدير
              </button>
              <button onClick={() => dispatch({ type: "OPEN_DIALOG", mode: "create" })}
                className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2 transition-colors">
                <Plus className="w-4 h-4" />
                إضافة مستأجر جديد
              </button>
            </div>
          </div>

          {/* STAT PILLS */}
          <div className="flex items-center gap-3 mb-6 flex-wrap">
            <button
              onClick={() => dispatch({ type: "CLEAR_FILTERS" })}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${!ui.filters.status ? "bg-[#0F2544] text-white border-transparent shadow-sm" : "bg-white border-[#E4E2DC] text-neutral-600 hover:border-[#0F2544]/30"}`}>
              <span className="text-lg font-bold">{MOCK_TENANTS.length}</span>
              <span>الكل</span>
            </button>
            <StatPill label="نشط" count={allStatuses["active"] ?? 0} cls="bg-green-100 text-green-800" statusKey="active" activeFilter={ui.filters.status} onClick={(s) => dispatch({ type: "SET_STATUS_FILTER", status: s })} />
            <StatPill label="تجريبي" count={allStatuses["trial"] ?? 0} cls="bg-amber-100 text-amber-800" statusKey="trial" activeFilter={ui.filters.status} onClick={(s) => dispatch({ type: "SET_STATUS_FILTER", status: s })} />
            <StatPill label="موقوف" count={allStatuses["suspended"] ?? 0} cls="bg-red-100 text-red-800" statusKey="suspended" activeFilter={ui.filters.status} onClick={(s) => dispatch({ type: "SET_STATUS_FILTER", status: s })} />
            <StatPill label="متأخر" count={allStatuses["past_due"] ?? 0} cls="bg-orange-100 text-orange-800" statusKey="past_due" activeFilter={ui.filters.status} onClick={(s) => dispatch({ type: "SET_STATUS_FILTER", status: s })} />
          </div>

          {/* FILTER ROW */}
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="بحث باسم المكتب أو المعرف..."
                className="w-full h-10 pr-10 pl-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
              />
              {searchInput && (
                <button onClick={() => { setSearchInput(""); dispatch({ type: "SET_FILTER", payload: { search: "" } }); }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <select value={ui.filters.planId} onChange={(e) => dispatch({ type: "SET_FILTER", payload: { planId: e.target.value } })}
              className="h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-600">
              <option value="">جميع الخطط</option>
              {MOCK_PLANS.map((p) => <option key={p._id} value={p._id}>{p.nameAr}</option>)}
            </select>
            <select value={ui.filters.governorate} onChange={(e) => dispatch({ type: "SET_FILTER", payload: { governorate: e.target.value } })}
              className="h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-600">
              <option value="">جميع المحافظات</option>
              {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            {hasActiveFilters && (
              <button onClick={() => { setSearchInput(""); dispatch({ type: "CLEAR_FILTERS" }); }}
                className="h-10 px-3 rounded-md border border-[#E4E2DC] text-sm text-neutral-500 bg-white hover:bg-neutral-50 flex items-center gap-1.5 transition-colors">
                <X className="w-3.5 h-3.5" />
                مسح الفلاتر
              </button>
            )}
            <button onClick={refetch} className="h-10 px-3 rounded-md border border-[#E4E2DC] bg-white hover:bg-neutral-50 transition-colors">
              <RefreshCw className={`w-4 h-4 text-neutral-500 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* TABLE AREA */}
          {isLoading && <TableSkeleton />}

          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل البيانات</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">حدث خطأ أثناء جلب بيانات المستأجرين. يرجى المحاولة مجدداً.</p>
              <button onClick={refetch} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829]">إعادة المحاولة</button>
            </div>
          )}

          {data && !isLoading && !isError && (
            <>
              {data.data.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                    <Building2 className="w-8 h-8 text-neutral-400" />
                  </div>
                  <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">
                    {hasActiveFilters ? "لا توجد نتائج مطابقة" : "لا توجد مستأجرون بعد"}
                  </h3>
                  <p className="text-sm text-neutral-500 mb-6 max-w-xs">
                    {hasActiveFilters ? "جرب تغيير معايير البحث أو الفلاتر." : "ابدأ بإضافة أول مكتب محاماة في المنظومة."}
                  </p>
                  {hasActiveFilters
                    ? <button onClick={() => { setSearchInput(""); dispatch({ type: "CLEAR_FILTERS" }); }} className="h-9 px-4 rounded-md border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50">مسح الفلاتر</button>
                    : <button onClick={() => dispatch({ type: "OPEN_DIALOG", mode: "create" })} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2"><Plus className="w-4 h-4" />إضافة مستأجر</button>
                  }
                </div>
              ) : (
                <>
                  <TenantTable tenants={data.data} onAction={handleAction} />
                  <Pagination page={data.page} limit={data.limit} total={data.total} onPage={(p) => dispatch({ type: "SET_PAGE", page: p })} />
                  <p className="text-xs text-neutral-400 mt-2 text-left">إجمالي النتائج: {data.total} مستأجر</p>
                </>
              )}
            </>
          )}
        </div>
      </main>

      {/* DIALOGS */}
      <TenantFormDialog
        open={ui.dialogMode === "create" || ui.dialogMode === "edit"}
        onClose={handleClose}
        tenant={ui.dialogMode === "edit" ? selectedTenant : null}
        simError={devState.simulateMutationError}
        onSave={handleSaved}
      />
      <ConfirmDialog
        open={ui.dialogMode === "suspend" || ui.dialogMode === "activate" || ui.dialogMode === "delete"}
        onClose={handleClose}
        variant={ui.dialogMode === "suspend" ? "suspend" : ui.dialogMode === "activate" ? "activate" : ui.dialogMode === "delete" ? "delete" : null}
        tenant={selectedTenant}
        simError={devState.simulateMutationError}
        onConfirm={handleSaved}
      />
      <ChangePlanDialog
        open={ui.dialogMode === "changePlan"}
        onClose={handleClose}
        tenant={selectedTenant}
        simError={devState.simulateMutationError}
        onConfirm={handleSaved}
      />

      {/* Dev Controls */}
      <DevControls state={devState} onChange={(p) => setDevState((s) => ({ ...s, ...p }))} />
    </div>
  );
}
