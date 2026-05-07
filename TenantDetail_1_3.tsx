"use client";

import React, { useReducer, useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft, ChevronRight,
  Ban, CheckCircle, Trash2, Pencil, Loader2, X,
  AlertTriangle, TrendingUp, TrendingDown, Users, Briefcase,
  HardDrive, Phone, Mail, MapPin, Calendar, Clock,
  Activity, ReceiptText, ArrowUpRight, RefreshCw,
  ShieldCheck, ShieldOff, MoreHorizontal,
} from "lucide-react";

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
type ToastType = "success" | "error" | "info";
interface ToastItem { id: number; type: ToastType; title: string; description?: string; }
let _toastId = 0;
const _listeners: Array<(t: ToastItem) => void> = [];
const toast = {
  success: (title: string, opts?: { description?: string }) => _listeners.forEach(l => l({ id: ++_toastId, type: "success", title, description: opts?.description })),
  error: (title: string, opts?: { description?: string }) => _listeners.forEach(l => l({ id: ++_toastId, type: "error", title, description: opts?.description })),
  info: (title: string, opts?: { description?: string }) => _listeners.forEach(l => l({ id: ++_toastId, type: "info", title, description: opts?.description })),
};
function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    const h = (t: ToastItem) => {
      setToasts(p => [...p, t]);
      setTimeout(() => setToasts(p => p.filter(x => x.id !== t.id)), t.type === "error" ? 6000 : 4000);
    };
    _listeners.push(h);
    return () => { const i = _listeners.indexOf(h); if (i > -1) _listeners.splice(i, 1); };
  }, []);
  return (
    <div className="fixed bottom-4 left-64 z-[100] space-y-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm min-w-[260px] max-w-sm bg-white ${t.type === "success" ? "border-green-200" : t.type === "error" ? "border-red-200" : "border-blue-200"}`}>
          <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${t.type === "success" ? "bg-green-500" : t.type === "error" ? "bg-red-500" : "bg-blue-500"}`} />
          <div><p className="font-semibold text-neutral-800">{t.title}</p>{t.description && <p className="text-neutral-500 text-xs mt-0.5">{t.description}</p>}</div>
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
  _id: string; name: string; nameAr: string;
  monthlyPrice: number; annualPrice: number;
  maxUsers: number; maxActiveCases: number; maxStorageMb: number;
}

export interface ISubscriptionHistoryEntry {
  _id: string;
  planNameAr: string;
  status: SubscriptionStatus;
  startDate: string;
  endDate?: string;
  amount: number;
  method: "بطاقة ائتمان" | "تحويل بنكي" | "نقدي" | "مجاني";
}

export interface ITenantUser {
  _id: string; name: string; email: string;
  role: "مدير" | "محامي" | "مساعد";
  lastLogin?: string; isActive: boolean;
}

export interface ITenantActivity {
  _id: string;
  type: "login" | "case_created" | "payment" | "user_added" | "plan_changed" | "suspended" | "activated";
  description: string;
  performedBy: string;
  createdAt: string;
}

export interface ITenantDetail {
  _id: string;
  firmName: string; firmNameAr: string; slug: string;
  adminEmail: string; adminName: string; phone: string;
  address: string; governorate: string; logoUrl?: string;
  subscriptionPlan: ISubscriptionPlanRef;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStart?: string; subscriptionEnd?: string; trialEndsAt?: string;
  isActive: boolean;
  usersCount: number; casesCount: number; storageUsedMb: number;
  totalRevenue: number;
  createdAt: string; updatedAt: string;
  subscriptionHistory: ISubscriptionHistoryEntry[];
  recentUsers: ITenantUser[];
  recentActivity: ITenantActivity[];
}

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const MOCK_PLANS: ISubscriptionPlanRef[] = [
  { _id: "plan1", name: "Basic", nameAr: "الأساسية", monthlyPrice: 299, annualPrice: 2990, maxUsers: 3, maxActiveCases: 50, maxStorageMb: 2048 },
  { _id: "plan2", name: "Professional", nameAr: "الاحترافية", monthlyPrice: 599, annualPrice: 5990, maxUsers: 15, maxActiveCases: 300, maxStorageMb: 10240 },
  { _id: "plan3", name: "Enterprise", nameAr: "المؤسسية", monthlyPrice: 1199, annualPrice: 11990, maxUsers: 50, maxActiveCases: 999, maxStorageMb: 51200 },
];

const MOCK_TENANT: ITenantDetail = {
  _id: "t2",
  firmName: "Al-Shorouk Law Group", firmNameAr: "مجموعة الشروق للقانون والتحكيم",
  slug: "alshorouk", adminEmail: "admin@shorouk.eg", adminName: "أحمد الشروق",
  phone: "+201112345678", address: "١٢ شارع القصر العيني، وسط البلد",
  governorate: "القاهرة",
  subscriptionPlan: MOCK_PLANS[1]!,
  subscriptionStatus: "active",
  subscriptionStart: new Date(Date.now() - 90 * 86400000).toISOString(),
  subscriptionEnd: new Date(Date.now() + 180 * 86400000).toISOString(),
  isActive: true,
  usersCount: 12, casesCount: 145, storageUsedMb: 3720, totalRevenue: 7188,
  createdAt: new Date(Date.now() - 90 * 86400000).toISOString(),
  updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  subscriptionHistory: [
    { _id: "sh1", planNameAr: "الاحترافية", status: "active", startDate: new Date(Date.now() - 30 * 86400000).toISOString(), amount: 599, method: "بطاقة ائتمان" },
    { _id: "sh2", planNameAr: "الاحترافية", status: "active", startDate: new Date(Date.now() - 60 * 86400000).toISOString(), endDate: new Date(Date.now() - 30 * 86400000).toISOString(), amount: 599, method: "بطاقة ائتمان" },
    { _id: "sh3", planNameAr: "الأساسية", status: "active", startDate: new Date(Date.now() - 90 * 86400000).toISOString(), endDate: new Date(Date.now() - 60 * 86400000).toISOString(), amount: 299, method: "بطاقة ائتمان" },
    { _id: "sh4", planNameAr: "الأساسية", status: "trial", startDate: new Date(Date.now() - 104 * 86400000).toISOString(), endDate: new Date(Date.now() - 90 * 86400000).toISOString(), amount: 0, method: "مجاني" },
  ],
  recentUsers: [
    { _id: "u1", name: "أحمد الشروق", email: "ahmed@shorouk.eg", role: "مدير", lastLogin: new Date(Date.now() - 2 * 3600000).toISOString(), isActive: true },
    { _id: "u2", name: "منى حسن", email: "mona@shorouk.eg", role: "محامي", lastLogin: new Date(Date.now() - 1 * 86400000).toISOString(), isActive: true },
    { _id: "u3", name: "طارق إبراهيم", email: "tarek@shorouk.eg", role: "محامي", lastLogin: new Date(Date.now() - 3 * 86400000).toISOString(), isActive: true },
    { _id: "u4", name: "سارة محمود", email: "sara@shorouk.eg", role: "مساعد", lastLogin: new Date(Date.now() - 5 * 86400000).toISOString(), isActive: false },
  ],
  recentActivity: [
    { _id: "a1", type: "case_created", description: "تم إنشاء قضية جديدة #SHR-2025-089", performedBy: "أحمد الشروق", createdAt: new Date(Date.now() - 3 * 3600000).toISOString() },
    { _id: "a2", type: "payment", description: "تم تسجيل دفعة اشتراك شهري ٥٩٩ ج.م", performedBy: "النظام", createdAt: new Date(Date.now() - 30 * 86400000).toISOString() },
    { _id: "a3", type: "user_added", description: "تم إضافة مستخدم جديد: سارة محمود", performedBy: "أحمد الشروق", createdAt: new Date(Date.now() - 45 * 86400000).toISOString() },
    { _id: "a4", type: "plan_changed", description: "تم الترقية من الأساسية إلى الاحترافية", performedBy: "مدير النظام", createdAt: new Date(Date.now() - 60 * 86400000).toISOString() },
    { _id: "a5", type: "login", description: "تسجيل دخول من جهاز جديد", performedBy: "منى حسن", createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
  ],
};

// ─────────────────────────────────────────────
// 3. MOCK RTK QUERY HOOK
// ─────────────────────────────────────────────
function useGetTenantByIdQuery(id: string, simLoad: boolean, simError: boolean) {
  const [state, setState] = useState<{ data: ITenantDetail | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (simLoad) { setState({ data: undefined, isLoading: true, isError: false }); return; }
    setState(s => ({ ...s, isLoading: true }));
    const t = setTimeout(() => {
      if (simError) setState({ data: undefined, isLoading: false, isError: true });
      else setState({ data: { ...MOCK_TENANT, _id: id }, isLoading: false, isError: false });
    }, 900);
    return () => clearTimeout(t);
  }, [id, simLoad, simError, tick]);
  return { ...state, refetch: () => setTick(v => v + 1) };
}

// ─────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "منذ يوم";
  if (days < 30) return `منذ ${days} أيام`;
  return formatDate(iso);
}
function formatCurrency(n: number) {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
}
function formatMb(mb: number) {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} جيجابايت`;
  return `${mb} ميجابايت`;
}

const STATUS_CONFIG: Record<SubscriptionStatus, { cls: string; label: string }> = {
  trial:     { cls: "bg-amber-100 text-amber-800",   label: "تجريبي" },
  active:    { cls: "bg-green-100 text-green-800",   label: "نشط" },
  past_due:  { cls: "bg-orange-100 text-orange-800", label: "متأخر" },
  suspended: { cls: "bg-red-100 text-red-800",       label: "موقوف" },
  cancelled: { cls: "bg-neutral-100 text-neutral-600", label: "ملغي" },
};
function StatusBadge({ status }: { status: SubscriptionStatus }) {
  const c = STATUS_CONFIG[status];
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${c.cls}`}>{c.label}</span>;
}

const ACTIVITY_ICONS: Record<ITenantActivity["type"], { icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  login:        { icon: CircleUser,   cls: "bg-blue-100 text-blue-600" },
  case_created: { icon: Briefcase,    cls: "bg-[#0F2544]/10 text-[#0F2544]" },
  payment:      { icon: ReceiptText,  cls: "bg-green-100 text-green-600" },
  user_added:   { icon: Users,        cls: "bg-purple-100 text-purple-600" },
  plan_changed: { icon: CreditCard,   cls: "bg-amber-100 text-amber-600" },
  suspended:    { icon: ShieldOff,    cls: "bg-red-100 text-red-600" },
  activated:    { icon: ShieldCheck,  cls: "bg-green-100 text-green-600" },
};

// ─────────────────────────────────────────────
// 5. UI STATE
// ─────────────────────────────────────────────
type DialogMode = "edit" | "suspend" | "activate" | "changePlan" | "delete" | null;
type ActiveTab  = "overview" | "users" | "history" | "activity";

interface UiState { dialog: DialogMode; activeTab: ActiveTab; }
type UiAction =
  | { type: "OPEN_DIALOG"; mode: DialogMode }
  | { type: "CLOSE_DIALOG" }
  | { type: "SET_TAB"; tab: ActiveTab };

function uiReducer(s: UiState, a: UiAction): UiState {
  switch (a.type) {
    case "OPEN_DIALOG": return { ...s, dialog: a.mode };
    case "CLOSE_DIALOG": return { ...s, dialog: null };
    case "SET_TAB": return { ...s, activeTab: a.tab };
  }
}

// ─────────────────────────────────────────────
// 6. SHELL COMPONENTS
// ─────────────────────────────────────────────
const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "نظرة عامة على المنصة", id: "dashboard" },
  { icon: Building2,       label: "إدارة المستأجرين",      id: "tenants" },
  { icon: CreditCard,      label: "خطط الاشتراك",          id: "plans" },
  { icon: Scale,           label: "المحافظات والمحاكم",     id: "courts" },
  { icon: Settings2,       label: "إعدادات النظام",         id: "settings" },
];

function Sidebar({ activeNav }: { activeNav: string }) {
  return (
    <div className="fixed top-0 right-0 h-full w-[260px] flex flex-col z-40" style={{ background: "#071829" }}>
      <div className="px-5 pt-6 pb-5">
        <div className="flex items-center gap-2.5 mb-3">
          <Scale className="w-6 h-6 text-[#C9A84C]" />
          <span className="text-white font-bold text-lg">LMS</span>
        </div>
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#C9A84C]/20 text-[#C9A84C]">Super Admin</span>
      </div>
      <div className="mx-4 border-t border-white/10 mb-3" />
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <button key={item.id} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-right transition-colors ${activeNav === item.id ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/[0.08]"}`}>
            <item.icon className="w-4 h-4 flex-shrink-0" />
            {item.label}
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

function TopBar({ firmNameAr }: { firmNameAr?: string }) {
  return (
    <div className="fixed top-0 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center px-6 z-30" style={{ right: 260 }}>
      <div className="flex items-center gap-1.5 text-sm flex-1">
        <span className="text-neutral-400 cursor-pointer hover:text-[#0F2544]">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-neutral-400 cursor-pointer hover:text-[#0F2544]">إدارة المستأجرين</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-[#0F2544] font-medium truncate max-w-[240px]">{firmNameAr ?? "..."}</span>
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
// 7. DIALOGS
// ─────────────────────────────────────────────
function DialogShell({ open, onClose, title, subtitle, maxWidth = "max-w-2xl", danger, children }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string;
  maxWidth?: string; danger?: boolean; children: React.ReactNode;
}) {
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

function ChangePlanDialog({ open, onClose, tenant, simError, onDone }: {
  open: boolean; onClose: () => void; tenant: ITenantDetail | undefined;
  simError: boolean; onDone: () => void;
}) {
  const [sel, setSel] = useState(tenant?.subscriptionPlan._id ?? "");
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (open && tenant) setSel(tenant.subscriptionPlan._id); }, [open, tenant]);
  if (!open || !tenant) return null;
  const handle = async () => {
    if (sel === tenant.subscriptionPlan._id) { toast.error("يرجى اختيار خطة مختلفة"); return; }
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => simError ? rej() : res(), 1000));
    setLoading(false);
    if (!simError) { toast.success("تم تغيير الخطة بنجاح"); onDone(); onClose(); }
    else toast.error("فشل تغيير الخطة", { description: "يرجى المحاولة مجدداً." });
  };
  return (
    <DialogShell open={open} onClose={onClose} title="تغيير خطة الاشتراك" subtitle={tenant.firmNameAr} maxWidth="max-w-lg">
      <div className="p-6 space-y-3">
        <p className="text-sm text-neutral-500 mb-4">الخطة الحالية: <span className="font-semibold text-[#0F2544]">{tenant.subscriptionPlan.nameAr}</span></p>
        {MOCK_PLANS.map(plan => (
          <label key={plan._id} className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${sel === plan._id ? "border-[#0F2544] bg-[#0F2544]/5" : "border-[#E4E2DC] hover:border-[#0F2544]/30"}`}>
            <input type="radio" name="plan" value={plan._id} checked={sel === plan._id} onChange={() => setSel(plan._id)} className="accent-[#0F2544] mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-neutral-800">{plan.nameAr}</p>
                {tenant.subscriptionPlan._id === plan._id && <span className="text-[11px] bg-neutral-100 text-neutral-500 px-2 py-0.5 rounded-full">الحالية</span>}
              </div>
              <p className="text-xs text-neutral-500 font-mono mt-0.5">{plan.monthlyPrice} ج.م / شهرياً</p>
              <div className="flex gap-3 mt-2 text-xs text-neutral-500">
                <span>{plan.maxUsers} مستخدم</span>
                <span>·</span>
                <span>{plan.maxActiveCases} قضية</span>
                <span>·</span>
                <span>{formatMb(plan.maxStorageMb)}</span>
              </div>
            </div>
          </label>
        ))}
      </div>
      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
        <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100">إلغاء</button>
        <button onClick={handle} disabled={loading} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-60 flex items-center gap-2">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "جاري الحفظ..." : "تأكيد التغيير"}
        </button>
      </div>
    </DialogShell>
  );
}

function ConfirmActionDialog({ open, onClose, mode, tenant, simError, onDone }: {
  open: boolean; onClose: () => void;
  mode: "suspend" | "activate" | "delete" | null;
  tenant: ITenantDetail | undefined; simError: boolean; onDone: () => void;
}) {
  const [loading, setLoading] = useState(false);
  if (!open || !mode || !tenant) return null;
  const cfg = {
    suspend:  { title: "تعليق الحساب", desc: `هل أنت متأكد من تعليق حساب "${tenant.firmNameAr}"؟ لن يتمكن المستخدمون من تسجيل الدخول.`, btn: "تعليق", btnCls: "bg-red-600 hover:bg-red-700 text-white", isDanger: true },
    activate: { title: "تفعيل الحساب", desc: `هل تريد تفعيل حساب "${tenant.firmNameAr}"؟`, btn: "تفعيل", btnCls: "bg-green-600 hover:bg-green-700 text-white", isDanger: false },
    delete:   { title: "حذف المستأجر نهائياً", desc: `سيتم حذف جميع بيانات "${tenant.firmNameAr}" بشكل نهائي لا يمكن التراجع عنه.`, btn: "حذف نهائي", btnCls: "bg-red-600 hover:bg-red-700 text-white", isDanger: true },
  }[mode];
  const handle = async () => {
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => simError ? rej() : res(), 900));
    setLoading(false);
    if (!simError) { toast.success("تمت العملية بنجاح"); onDone(); onClose(); }
    else toast.error("فشلت العملية");
  };
  return (
    <DialogShell open={open} onClose={onClose} title={cfg.title} maxWidth="max-w-md" danger={cfg.isDanger}>
      <div className="p-6">
        <p className="text-sm text-neutral-600 leading-relaxed mb-4">{cfg.desc}</p>
        <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg p-3">
          <p className="font-medium text-neutral-700 text-sm">{tenant.firmNameAr}</p>
          <p className="text-xs text-neutral-400 font-mono">{tenant.slug}</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
        <button onClick={onClose} className="h-9 px-4 rounded-md text-sm text-neutral-600 hover:bg-neutral-100">إلغاء</button>
        <button onClick={handle} disabled={loading} className={`h-9 px-4 rounded-md text-sm font-medium disabled:opacity-60 flex items-center gap-2 ${cfg.btnCls}`}>
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "جاري التنفيذ..." : cfg.btn}
        </button>
      </div>
    </DialogShell>
  );
}

// ─────────────────────────────────────────────
// 8. USAGE BAR
// ─────────────────────────────────────────────
function UsageBar({ label, used, max, formatUsed, formatMax }: { label: string; used: number; max: number; formatUsed: string; formatMax: string }) {
  const pct = Math.min(100, (used / max) * 100);
  const barCls = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-[#1A7F5A]";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="font-medium text-neutral-600">{label}</span>
        <span className="text-neutral-500 font-mono">{formatUsed} / {formatMax}</span>
      </div>
      <div className="w-full bg-neutral-100 rounded-full h-2">
        <div className={`h-2 rounded-full transition-all ${barCls}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[11px] text-neutral-400 mt-0.5 text-left">{pct.toFixed(0)}%</p>
    </div>
  );
}

// ─────────────────────────────────────────────
// 9. STAT CARD
// ─────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, sub, subGreen }: { title: string; value: string; icon: React.ComponentType<{ className?: string }>; sub?: string; subGreen?: boolean }) {
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">{title}</span>
        <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#0F2544]" />
        </div>
      </div>
      <div className="text-2xl font-bold text-[#0F2544]">{value}</div>
      {sub && <p className={`text-xs mt-1 ${subGreen ? "text-green-600" : "text-neutral-500"}`}>{sub}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. TABS
// ─────────────────────────────────────────────
const TABS: { id: ActiveTab; label: string }[] = [
  { id: "overview",  label: "نظرة عامة" },
  { id: "users",     label: "المستخدمون" },
  { id: "history",   label: "سجل الاشتراكات" },
  { id: "activity",  label: "سجل النشاط" },
];

// ─────────────────────────────────────────────
// 11. TAB PANELS
// ─────────────────────────────────────────────
function OverviewPanel({ tenant }: { tenant: ITenantDetail }) {
  const plan = tenant.subscriptionPlan;
  const daysLeft = tenant.subscriptionEnd
    ? Math.ceil((new Date(tenant.subscriptionEnd).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div className="space-y-6">
      {/* Firm Info Card */}
      <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-6">
        <h3 className="text-[15px] font-semibold text-[#0F2544] mb-4">معلومات المكتب</h3>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          {[
            { icon: Building2, label: "الاسم (عربي)", val: tenant.firmNameAr },
            { icon: Building2, label: "الاسم (إنجليزي)", val: tenant.firmName },
            { icon: CircleUser, label: "المدير المسؤول", val: tenant.adminName },
            { icon: Mail, label: "البريد الإلكتروني", val: tenant.adminEmail },
            { icon: Phone, label: "رقم الهاتف", val: tenant.phone },
            { icon: MapPin, label: "المحافظة", val: tenant.governorate },
            { icon: MapPin, label: "العنوان", val: tenant.address },
            { icon: Activity, label: "المعرف الفريد (Slug)", val: tenant.slug },
          ].map((row, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <row.icon className="w-4 h-4 text-neutral-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-neutral-400">{row.label}</p>
                <p className="text-sm font-medium text-neutral-700 mt-0.5 font-mono">{row.val}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subscription Card */}
      <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[15px] font-semibold text-[#0F2544]">تفاصيل الاشتراك</h3>
          <StatusBadge status={tenant.subscriptionStatus} />
        </div>
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div>
            <p className="text-xs text-neutral-400">الخطة الحالية</p>
            <p className="text-sm font-semibold text-neutral-800 mt-0.5">{plan.nameAr}</p>
            <p className="text-xs text-neutral-500 font-mono">{plan.monthlyPrice} ج.م / شهرياً</p>
          </div>
          <div>
            <p className="text-xs text-neutral-400">تاريخ البداية</p>
            <p className="text-sm font-mono text-neutral-700 mt-0.5">{tenant.subscriptionStart ? formatDate(tenant.subscriptionStart) : "—"}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-400">تاريخ الانتهاء</p>
            <p className="text-sm font-mono text-neutral-700 mt-0.5">{tenant.subscriptionEnd ? formatDate(tenant.subscriptionEnd) : "—"}</p>
            {daysLeft !== null && (
              <p className={`text-xs mt-0.5 font-medium ${daysLeft < 0 ? "text-red-600" : daysLeft <= 14 ? "text-amber-600" : "text-green-600"}`}>
                {daysLeft < 0 ? `منتهي منذ ${Math.abs(daysLeft)} أيام` : `متبقي ${daysLeft} يوم`}
              </p>
            )}
          </div>
        </div>
        {/* Usage bars */}
        <div className="space-y-4 pt-4 border-t border-[#E4E2DC]">
          <UsageBar label="المستخدمون" used={tenant.usersCount} max={plan.maxUsers} formatUsed={String(tenant.usersCount)} formatMax={String(plan.maxUsers)} />
          <UsageBar label="القضايا النشطة" used={tenant.casesCount} max={plan.maxActiveCases} formatUsed={String(tenant.casesCount)} formatMax={String(plan.maxActiveCases)} />
          <UsageBar label="التخزين" used={tenant.storageUsedMb} max={plan.maxStorageMb} formatUsed={formatMb(tenant.storageUsedMb)} formatMax={formatMb(plan.maxStorageMb)} />
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard title="المستخدمون" value={String(tenant.usersCount)} icon={Users} sub={`من ${plan.maxUsers} مسموح`} />
        <StatCard title="القضايا" value={String(tenant.casesCount)} icon={Briefcase} sub="قضية نشطة" />
        <StatCard title="التخزين" value={formatMb(tenant.storageUsedMb)} icon={HardDrive} sub={`من ${formatMb(plan.maxStorageMb)}`} />
        <StatCard title="إجمالي الإيرادات" value={formatCurrency(tenant.totalRevenue)} icon={ReceiptText} sub="منذ الانضمام" subGreen />
      </div>
    </div>
  );
}

function UsersPanel({ users }: { users: ITenantUser[] }) {
  const roleColors: Record<string, string> = {
    "مدير":  "bg-[#0F2544]/10 text-[#0F2544]",
    "محامي": "bg-blue-100 text-blue-800",
    "مساعد": "bg-neutral-100 text-neutral-600",
  };
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E4E2DC] bg-neutral-50">
        <div className="grid grid-cols-4 gap-4 text-xs font-medium uppercase tracking-wider text-neutral-500">
          <span>المستخدم</span><span>الدور</span><span>آخر تسجيل دخول</span><span>الحالة</span>
        </div>
      </div>
      {users.map(u => (
        <div key={u._id} className="grid grid-cols-4 gap-4 items-center px-6 h-14 border-b border-[#E4E2DC]/60 last:border-0 hover:bg-neutral-50/60 transition-colors">
          <div>
            <p className="text-sm font-medium text-neutral-800">{u.name}</p>
            <p className="text-xs text-neutral-400">{u.email}</p>
          </div>
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold w-fit ${roleColors[u.role] ?? ""}`}>{u.role}</span>
          <span className="text-xs text-neutral-500 font-mono">{u.lastLogin ? formatRelative(u.lastLogin) : "لم يسجل دخول"}</span>
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold w-fit ${u.isActive ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-500"}`}>
            {u.isActive ? "نشط" : "معطل"}
          </span>
        </div>
      ))}
    </div>
  );
}

function HistoryPanel({ history }: { history: ISubscriptionHistoryEntry[] }) {
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E4E2DC] bg-neutral-50">
        <div className="grid grid-cols-5 gap-4 text-xs font-medium uppercase tracking-wider text-neutral-500">
          <span>الخطة</span><span>الحالة</span><span>تاريخ البداية</span><span>تاريخ الانتهاء</span><span>المبلغ</span>
        </div>
      </div>
      {history.map(h => (
        <div key={h._id} className="grid grid-cols-5 gap-4 items-center px-6 h-14 border-b border-[#E4E2DC]/60 last:border-0 hover:bg-neutral-50/60 transition-colors">
          <span className="text-sm font-medium text-neutral-800">{h.planNameAr}</span>
          <StatusBadge status={h.status} />
          <span className="text-xs font-mono text-neutral-500">{formatDate(h.startDate)}</span>
          <span className="text-xs font-mono text-neutral-500">{h.endDate ? formatDate(h.endDate) : "—"}</span>
          <div>
            <span className="text-sm font-mono text-neutral-700">{h.amount > 0 ? formatCurrency(h.amount) : "مجاني"}</span>
            <p className="text-xs text-neutral-400">{h.method}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivityPanel({ activity }: { activity: ITenantActivity[] }) {
  return (
    <div className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-6">
      <div className="space-y-0">
        {activity.map((a, idx) => {
          const cfg = ACTIVITY_ICONS[a.type];
          return (
            <div key={a._id} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.cls}`}>
                  <cfg.icon className="w-4 h-4" />
                </div>
                {idx < activity.length - 1 && <div className="w-px flex-1 bg-[#E4E2DC] my-1" />}
              </div>
              <div className="flex-1 pb-6">
                <p className="text-sm font-medium text-neutral-800">{a.description}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-neutral-400">{a.performedBy}</span>
                  <span className="text-xs text-neutral-300">·</span>
                  <span className="text-xs text-neutral-400 font-mono">{formatRelative(a.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 12. SKELETON
// ─────────────────────────────────────────────
function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-xl bg-neutral-100 animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-6 w-64 bg-neutral-100 rounded animate-pulse" />
            <div className="h-4 w-40 bg-neutral-100 rounded animate-pulse" />
          </div>
          <div className="flex gap-2">
            {[1,2,3].map(i => <div key={i} className="h-9 w-24 bg-neutral-100 rounded-md animate-pulse" />)}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <div key={i} className="h-24 bg-neutral-100 rounded-lg animate-pulse" />)}
      </div>
      <div className="h-64 bg-neutral-100 rounded-lg animate-pulse" />
    </div>
  );
}

// ─────────────────────────────────────────────
// 13. DEV CONTROLS
// ─────────────────────────────────────────────
interface DevState { simLoad: boolean; simError: boolean; simMutError: boolean; }
function DevControls({ state, onChange }: { state: DevState; onChange: (p: Partial<DevState>) => void }) {
  const T = ({ label, on, toggle, color = "bg-[#C9A84C]" }: { label: string; on: boolean; toggle: () => void; color?: string }) => (
    <label className="flex items-center justify-between mb-2 cursor-pointer">
      <span className="text-white/70 text-[11px]">{label}</span>
      <button onClick={toggle} className={`w-9 h-5 rounded-full relative transition-colors ${on ? color : "bg-white/20"}`}>
        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${on ? "left-4" : "left-0.5"}`} />
      </button>
    </label>
  );
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl shadow-2xl p-4 w-56 border border-white/10 font-mono">
      <p className="text-[#C9A84C] font-semibold mb-3 text-[11px] uppercase tracking-widest">⚙ Dev Controls</p>
      <T label="Simulate Loading"  on={state.simLoad}     toggle={() => onChange({ simLoad: !state.simLoad, simError: false })} />
      <T label="Simulate Fetch Error" on={state.simError} toggle={() => onChange({ simError: !state.simError, simLoad: false })} color="bg-red-500" />
      <T label="Mutation Error"    on={state.simMutError} toggle={() => onChange({ simMutError: !state.simMutError })} color="bg-orange-500" />
    </div>
  );
}

// ─────────────────────────────────────────────
// 14. ACTION DROPDOWN (header)
// ─────────────────────────────────────────────
function HeaderActions({ tenant, onAction }: { tenant: ITenantDetail; onAction: (m: DialogMode) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div className="flex items-center gap-2">
      <button onClick={() => onAction("changePlan")} className="h-9 px-4 rounded-md border border-[#E4E2DC] bg-white text-sm font-medium text-neutral-600 hover:bg-neutral-50 flex items-center gap-2 transition-colors">
        <CreditCard className="w-4 h-4" />
        تغيير الخطة
      </button>
      <button onClick={() => onAction("edit")} className="h-9 px-4 rounded-md border border-[#0F2544] text-[#0F2544] text-sm font-medium hover:bg-[#0F2544]/5 flex items-center gap-2 transition-colors">
        <Pencil className="w-4 h-4" />
        تعديل
      </button>
      {tenant.subscriptionStatus === "suspended"
        ? <button onClick={() => onAction("activate")} className="h-9 px-4 rounded-md bg-green-600 text-white text-sm font-medium hover:bg-green-700 flex items-center gap-2 transition-colors"><CheckCircle className="w-4 h-4" />تفعيل</button>
        : <button onClick={() => onAction("suspend")} className="h-9 px-4 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 flex items-center gap-2 transition-colors"><Ban className="w-4 h-4" />تعليق</button>
      }
      <div className="relative" ref={ref}>
        <button onClick={() => setOpen(o => !o)} className="h-9 w-9 flex items-center justify-center rounded-md border border-[#E4E2DC] bg-white hover:bg-neutral-50 transition-colors">
          <MoreHorizontal className="w-4 h-4 text-neutral-500" />
        </button>
        {open && (
          <div className="absolute left-0 top-10 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 min-w-[160px]">
            <button onClick={() => { onAction("delete"); setOpen(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 text-right">
              <Trash2 className="w-4 h-4" />حذف نهائي
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 15. PAGE (DEFAULT EXPORT)
// ─────────────────────────────────────────────
export default function TenantDetailPage() {
  const TENANT_ID = "t2"; // simulated route param
  const [devState, setDevState] = useState<DevState>({ simLoad: false, simError: false, simMutError: false });
  const [ui, dispatch] = useReducer(uiReducer, { dialog: null, activeTab: "overview" });

  const { data, isLoading, isError, refetch } = useGetTenantByIdQuery(TENANT_ID, devState.simLoad, devState.simError);

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      <Sidebar activeNav="tenants" />
      <TopBar firmNameAr={data?.firmNameAr} />
      <ToastContainer />

      <main className="min-h-screen pt-14" style={{ marginRight: 260 }}>
        <div className="px-8 py-6">

          {/* ── LOADING ── */}
          {isLoading && <DetailSkeleton />}

          {/* ── ERROR ── */}
          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل بيانات المستأجر</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً.</p>
              <button onClick={refetch} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829]">إعادة المحاولة</button>
            </div>
          )}

          {/* ── LOADED ── */}
          {data && !isLoading && !isError && (
            <div className="space-y-6">
              {/* HERO HEADER */}
              <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-6">
                <div className="flex items-start gap-5">
                  {/* Logo avatar */}
                  <div className="w-16 h-16 rounded-xl bg-[#0F2544] flex items-center justify-center flex-shrink-0 shadow">
                    <span className="text-white text-xl font-bold">
                      {data.firmNameAr.trim().split(" ").slice(0, 2).map(w => w[0]).join("")}
                    </span>
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h1 className="text-[22px] font-bold text-[#0F2544]">{data.firmNameAr}</h1>
                      <StatusBadge status={data.subscriptionStatus} />
                      {!data.isActive && <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700">معطل</span>}
                    </div>
                    <p className="text-sm text-neutral-400 mt-0.5">{data.firmName}</p>
                    <div className="flex items-center gap-4 mt-2 flex-wrap">
                      <span className="flex items-center gap-1.5 text-xs text-neutral-500"><MapPin className="w-3.5 h-3.5" />{data.governorate}</span>
                      <span className="flex items-center gap-1.5 text-xs text-neutral-500 font-mono"><Mail className="w-3.5 h-3.5" />{data.adminEmail}</span>
                      <span className="flex items-center gap-1.5 text-xs text-neutral-500 font-mono"><Phone className="w-3.5 h-3.5" />{data.phone}</span>
                      <span className="flex items-center gap-1.5 text-xs text-neutral-500"><Calendar className="w-3.5 h-3.5" />انضم {formatDate(data.createdAt)}</span>
                    </div>
                    <div className="mt-2">
                      <code className="font-mono text-sm bg-neutral-100 px-2 py-0.5 rounded text-neutral-600">{data.slug}</code>
                    </div>
                  </div>
                  {/* Actions */}
                  <HeaderActions tenant={data} onAction={m => dispatch({ type: "OPEN_DIALOG", mode: m })} />
                </div>
              </div>

              {/* TABS */}
              <div className="border-b border-[#E4E2DC]">
                <div className="flex gap-0">
                  {TABS.map(tab => (
                    <button key={tab.id} onClick={() => dispatch({ type: "SET_TAB", tab: tab.id })}
                      className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${ui.activeTab === tab.id ? "border-[#0F2544] text-[#0F2544]" : "border-transparent text-neutral-500 hover:text-neutral-700"}`}>
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* TAB CONTENT */}
              {ui.activeTab === "overview"  && <OverviewPanel  tenant={data} />}
              {ui.activeTab === "users"     && <UsersPanel     users={data.recentUsers} />}
              {ui.activeTab === "history"   && <HistoryPanel   history={data.subscriptionHistory} />}
              {ui.activeTab === "activity"  && <ActivityPanel  activity={data.recentActivity} />}
            </div>
          )}
        </div>
      </main>

      {/* DIALOGS */}
      <ChangePlanDialog
        open={ui.dialog === "changePlan"}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
        tenant={data}
        simError={devState.simMutError}
        onDone={refetch}
      />
      <ConfirmActionDialog
        open={ui.dialog === "suspend" || ui.dialog === "activate" || ui.dialog === "delete"}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
        mode={ui.dialog === "suspend" ? "suspend" : ui.dialog === "activate" ? "activate" : ui.dialog === "delete" ? "delete" : null}
        tenant={data}
        simError={devState.simMutError}
        onDone={refetch}
      />

      <DevControls state={devState} onChange={p => setDevState(s => ({ ...s, ...p }))} />
    </div>
  );
}
