"use client";

import React, { useReducer, useState, useEffect, useRef, useCallback } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft,
  Plus, Pencil, Trash2, Copy, MoreHorizontal,
  CheckCircle2, AlertCircle, Loader2, X, Star,
  Users, Briefcase, HardDrive, LayoutGrid, List,
  AlertTriangle,
} from "lucide-react";

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
type ToastType = "success" | "error" | "info";
interface ToastItem { id: number; type: ToastType; title: string; description?: string; }
let _tid = 0;
const _tl: Array<(t: ToastItem) => void> = [];
const toast = {
  success: (title: string, o?: { description?: string }) => _tl.forEach(l => l({ id: ++_tid, type: "success", title, description: o?.description })),
  error:   (title: string, o?: { description?: string }) => _tl.forEach(l => l({ id: ++_tid, type: "error",   title, description: o?.description })),
  info:    (title: string, o?: { description?: string }) => _tl.forEach(l => l({ id: ++_tid, type: "info",    title, description: o?.description })),
};
function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    const h = (t: ToastItem) => {
      setToasts(p => [...p, t]);
      setTimeout(() => setToasts(p => p.filter(x => x.id !== t.id)), t.type === "error" ? 6000 : 4000);
    };
    _tl.push(h);
    return () => { const i = _tl.indexOf(h); if (i > -1) _tl.splice(i, 1); };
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
export interface ISubscriptionPlan {
  _id: string; name: string; nameAr: string;
  monthlyPrice: number; annualPrice: number;
  maxUsers: number; maxActiveCases: number; maxStorageMb: number;
  features: string[];
  isActive: boolean; isDefault: boolean;
  tenantCount: number; createdAt: string;
}

export interface PlanFormValues {
  name: string; nameAr: string;
  monthlyPrice: number; annualPrice: number;
  maxUsers: number; maxActiveCases: number; maxStorageMb: number;
  features: string[];
  isActive: boolean; isDefault: boolean;
  unlimitedUsers: boolean; unlimitedCases: boolean;
}

type ViewMode   = "cards" | "table";
type DialogMode = "create" | "edit" | "delete" | "toggleActive" | "setDefault" | null;

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const BASE_PLANS: ISubscriptionPlan[] = [
  { _id: "plan_1", name: "Basic", nameAr: "الأساسية", monthlyPrice: 299, annualPrice: 2990, maxUsers: 3, maxActiveCases: 30, maxStorageMb: 512, features: ["إدارة القضايا الأساسية", "إدارة العملاء", "تقويم الجلسات", "دعم بالبريد الإلكتروني"], isActive: true, isDefault: true, tenantCount: 18, createdAt: "2023-01-01" },
  { _id: "plan_2", name: "Professional", nameAr: "الاحترافية", monthlyPrice: 699, annualPrice: 6990, maxUsers: 10, maxActiveCases: 150, maxStorageMb: 2048, features: ["كل ميزات الأساسية", "إدارة مالية متقدمة", "إشعارات واتساب", "تقارير مفصلة", "دعم ذو أولوية"], isActive: true, isDefault: false, tenantCount: 22, createdAt: "2023-01-01" },
  { _id: "plan_3", name: "Enterprise", nameAr: "المؤسسية", monthlyPrice: 1499, annualPrice: 14990, maxUsers: -1, maxActiveCases: -1, maxStorageMb: 10240, features: ["مستخدمون غير محدودون", "قضايا غير محدودة", "تخزين ١٠ جيجابايت", "دعم بايموب", "مدير حساب مخصص", "دعم على مدار الساعة"], isActive: true, isDefault: false, tenantCount: 7, createdAt: "2023-01-01" },
  { _id: "plan_4", name: "Starter", nameAr: "المبتدئ", monthlyPrice: 149, annualPrice: 1490, maxUsers: 1, maxActiveCases: 10, maxStorageMb: 256, features: ["إدارة القضايا الأساسية", "عميل واحد فقط"], isActive: false, isDefault: false, tenantCount: 0, createdAt: "2023-06-01" },
];

// ─────────────────────────────────────────────
// 3. MOCK HOOKS
// ─────────────────────────────────────────────
function useGetSubscriptionPlansQuery(simLoad: boolean, simError: boolean, tick: number) {
  const [state, setState] = useState<{ data: ISubscriptionPlan[] | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  useEffect(() => {
    if (simLoad) { setState({ data: undefined, isLoading: true, isError: false }); return; }
    setState(s => ({ ...s, isLoading: true }));
    const t = setTimeout(() => {
      if (simError) setState({ data: undefined, isLoading: false, isError: true });
      else setState({ data: BASE_PLANS, isLoading: false, isError: false });
    }, 800);
    return () => clearTimeout(t);
  }, [simLoad, simError, tick]);
  return state;
}

function makeMut<TArg>(simError: boolean, delay = 1000) {
  const [isLoading, setLoading] = useState(false);
  const mutate = useCallback((_arg: TArg) => ({
    unwrap: () => new Promise<void>((res, rej) => {
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        if (simError) rej({ data: { message: "حدث خطأ في الاتصال بالخادم." } });
        else res();
      }, delay);
    }),
  }), [simError]);
  return [mutate, { isLoading }] as const;
}

// ─────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────
function formatCurrency(n: number) {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
}
function formatMb(mb: number) {
  if (mb < 0) return "∞ غير محدود";
  if (mb >= 1024) return `${(mb / 1024).toFixed(0)} جيجابايت`;
  return `${mb} ميجابايت`;
}
function formatLimit(n: number) { return n < 0 ? "∞" : String(n); }
function savingsPct(monthly: number, annual: number) {
  if (!monthly) return 0;
  return Math.round(((monthly * 12 - annual) / (monthly * 12)) * 100);
}

// ─────────────────────────────────────────────
// 5. SIDEBAR + TOPBAR
// ─────────────────────────────────────────────
const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "نظرة عامة على المنصة", id: "dashboard" },
  { icon: Building2,       label: "إدارة المستأجرين",      id: "tenants"  },
  { icon: CreditCard,      label: "خطط الاشتراك",          id: "plans"    },
  { icon: Scale,           label: "المحافظات والمحاكم",     id: "courts"   },
  { icon: Settings2,       label: "إعدادات النظام",         id: "settings" },
];
function Sidebar({ activeNav }: { activeNav: string }) {
  return (
    <div className="fixed top-0 right-0 h-full w-[260px] flex flex-col z-40" style={{ background: "#071829" }}>
      <div className="px-5 pt-6 pb-5">
        <div className="flex items-center gap-2.5 mb-3"><Scale className="w-6 h-6 text-[#C9A84C]" /><span className="text-white font-bold text-lg">LMS</span></div>
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#C9A84C]/20 text-[#C9A84C]">Super Admin</span>
      </div>
      <div className="mx-4 border-t border-white/10 mb-3" />
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <button key={item.id} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-right transition-colors ${activeNav === item.id ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/[0.08]"}`}>
            <item.icon className="w-4 h-4 flex-shrink-0" />{item.label}
          </button>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5">
          <CircleUser className="w-8 h-8 text-white/70 flex-shrink-0" />
          <div className="flex-1 min-w-0"><p className="text-white text-sm font-medium">مدير النظام</p><p className="text-white/40 text-xs truncate">super@lms.eg</p></div>
          <button className="text-white/40 hover:text-white"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </div>
  );
}
function TopBar() {
  return (
    <div className="fixed top-0 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center px-6 z-30" style={{ right: 260 }}>
      <div className="flex items-center gap-1.5 text-sm flex-1">
        <span className="text-neutral-400 cursor-pointer hover:text-[#0F2544]">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-[#0F2544] font-medium">خطط الاشتراك</span>
      </div>
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-md hover:bg-neutral-100"><Bell className="w-5 h-5 text-neutral-500" /><span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#C9A84C] rounded-full" /></button>
        <div className="w-px h-5 bg-neutral-200" />
        <div className="w-8 h-8 rounded-full bg-[#0F2544] flex items-center justify-center"><span className="text-white text-xs font-bold">م.ن</span></div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 6. VIEW MODE TOGGLE
// ─────────────────────────────────────────────
function ViewModeToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div className="flex bg-neutral-100 rounded-lg p-0.5 gap-0.5">
      {([["cards", LayoutGrid, "بطاقات"], ["table", List, "جدول"]] as const).map(([mode, Icon, label]) => (
        <button key={mode} onClick={() => onChange(mode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${value === mode ? "bg-white shadow text-[#0F2544]" : "text-neutral-500 hover:text-neutral-700"}`}>
          <Icon className="w-4 h-4" />{label}
        </button>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 7. INLINE SWITCH
// ─────────────────────────────────────────────
function Switch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button onClick={() => !disabled && onChange(!checked)} disabled={disabled}
      className={`relative inline-flex h-5 w-9 rounded-full transition-colors flex-shrink-0 ${checked ? "bg-[#1A7F5A]" : "bg-neutral-300"} ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}>
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${checked ? "left-4" : "left-0.5"}`} />
    </button>
  );
}

// ─────────────────────────────────────────────
// 8. ACTION DROPDOWN
// ─────────────────────────────────────────────
interface DropItem { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void; danger?: boolean; disabled?: boolean; disabledReason?: string; }
function ActionDropdown({ items }: { items: DropItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-neutral-100 transition-colors">
        <MoreHorizontal className="w-4 h-4 text-neutral-500" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 min-w-[160px]">
          {items.map((item, i) => (
            <button key={i} onClick={() => { if (!item.disabled) { item.onClick(); setOpen(false); } }}
              title={item.disabled ? item.disabledReason : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-right transition-colors ${item.disabled ? "opacity-40 cursor-not-allowed text-neutral-400" : item.danger ? "text-red-600 hover:bg-red-50" : "text-neutral-700 hover:bg-neutral-50"}`}>
              <item.icon className="w-4 h-4 flex-shrink-0" />{item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 9. PLAN CARD
// ─────────────────────────────────────────────
interface PlanCardProps {
  plan: ISubscriptionPlan;
  onEdit: () => void; onDuplicate: () => void; onDelete: () => void;
  onToggleActive: () => void; onSetDefault: () => void;
}
function PlanCard({ plan, onEdit, onDuplicate, onDelete, onToggleActive, onSetDefault }: PlanCardProps) {
  const [expanded, setExpanded] = useState(false);
  const visibleFeatures = expanded ? plan.features : plan.features.slice(0, 4);
  const savings = savingsPct(plan.monthlyPrice, plan.annualPrice);

  return (
    <div className={`bg-white rounded-xl border-2 shadow-sm flex flex-col transition-all ${plan.isActive ? "border-[#E4E2DC]" : "border-[#E4E2DC] opacity-70"}`}>
      {/* Header */}
      <div className="p-5 pb-4">
        <div className="flex items-start justify-between mb-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl font-bold text-neutral-800">{plan.nameAr}</h3>
            {plan.isDefault && <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">افتراضي</span>}
            {!plan.isActive && <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-100 text-neutral-500">معطّل</span>}
          </div>
          <Switch checked={plan.isActive} onChange={onToggleActive} />
        </div>
        <p className="text-xs text-neutral-400 font-mono">{plan.name}</p>
      </div>

      {/* Pricing */}
      <div className="px-5 pb-4">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-bold text-[#0F2544]">{formatCurrency(plan.monthlyPrice)}</span>
          <span className="text-sm text-neutral-500">/شهر</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <span className="font-mono">{formatCurrency(plan.annualPrice)}/سنة</span>
          {savings > 0 && <span className="inline-flex px-1.5 py-0.5 rounded text-[11px] font-semibold bg-green-100 text-green-700">وفر {savings}%</span>}
        </div>
      </div>

      <div className="mx-5 border-t border-[#E4E2DC]" />

      {/* Limits */}
      <div className="px-5 py-3 flex items-center gap-2 flex-wrap">
        {[
          { icon: Users, label: `${formatLimit(plan.maxUsers)} مستخدم` },
          { icon: Briefcase, label: `${formatLimit(plan.maxActiveCases)} قضية` },
          { icon: HardDrive, label: formatMb(plan.maxStorageMb) },
        ].map((item, i) => (
          <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-50 border border-[#E4E2DC] text-xs text-neutral-600">
            <item.icon className="w-3 h-3 text-neutral-400" />{item.label}
          </span>
        ))}
      </div>

      {/* Features */}
      <div className="px-5 pb-4 flex-1">
        <ul className="space-y-1.5">
          {visibleFeatures.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-neutral-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7F5A] flex-shrink-0 mt-0.5" />{f}
            </li>
          ))}
        </ul>
        {plan.features.length > 4 && (
          <button onClick={() => setExpanded(e => !e)} className="text-xs text-[#C9A84C] hover:text-[#B8942E] mt-2 font-medium">
            {expanded ? "عرض أقل" : `+${plan.features.length - 4} ميزة أخرى`}
          </button>
        )}
      </div>

      <div className="mx-5 border-t border-[#E4E2DC]" />

      {/* Tenant count + actions */}
      <div className="px-5 py-3 flex items-center justify-between">
        <p className="text-xs text-neutral-500">
          {plan.tenantCount > 0 ? `يستخدمه ${plan.tenantCount} مكتب محاماة` : "لا يستخدمه أي مكتب بعد"}
        </p>
        <div className="flex items-center gap-1">
          <button onClick={onSetDefault} title={plan.isDefault ? "الخطة الافتراضية الحالية" : "تعيين كافتراضي"}
            className={`h-7 w-7 flex items-center justify-center rounded-md transition-colors ${plan.isDefault ? "text-amber-500" : "text-neutral-300 hover:text-amber-400"}`}>
            <Star className="w-4 h-4" fill={plan.isDefault ? "currentColor" : "none"} />
          </button>
          <button onClick={onEdit} className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-neutral-100 text-neutral-500 transition-colors">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDuplicate} className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-neutral-100 text-neutral-500 transition-colors">
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDelete}
            disabled={plan.tenantCount > 0}
            title={plan.tenantCount > 0 ? "لا يمكن حذف خطة يستخدمها مستأجرون" : "حذف الخطة"}
            className="h-7 w-7 flex items-center justify-center rounded-md hover:bg-red-50 text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. PLAN TABLE
// ─────────────────────────────────────────────
function PlanTable({ plans, onEdit, onDuplicate, onDelete, onToggleActive, onSetDefault }: {
  plans: ISubscriptionPlan[];
  onEdit: (p: ISubscriptionPlan) => void; onDuplicate: (p: ISubscriptionPlan) => void;
  onDelete: (p: ISubscriptionPlan) => void; onToggleActive: (p: ISubscriptionPlan) => void;
  onSetDefault: (p: ISubscriptionPlan) => void;
}) {
  return (
    <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
            {["الاسم", "السعر الشهري", "السعر السنوي", "الحدود", "المستأجرون", "الحالة", "افتراضي", ""].map((h, i) => (
              <th key={i} className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-neutral-500 text-right">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {plans.map(plan => (
            <tr key={plan._id} className="h-14 hover:bg-neutral-50/60 border-b border-[#E4E2DC]/60 last:border-0 transition-colors">
              <td className="px-4">
                <p className="text-sm font-semibold text-neutral-800">{plan.nameAr}</p>
                <p className="text-xs text-neutral-400 font-mono">{plan.name}</p>
              </td>
              <td className="px-4 text-sm font-mono text-neutral-700">{formatCurrency(plan.monthlyPrice)}</td>
              <td className="px-4 text-sm font-mono text-neutral-700">
                {formatCurrency(plan.annualPrice)}
                {savingsPct(plan.monthlyPrice, plan.annualPrice) > 0 && (
                  <span className="mr-1.5 text-[11px] text-green-700 bg-green-100 px-1.5 py-0.5 rounded font-semibold">
                    وفر {savingsPct(plan.monthlyPrice, plan.annualPrice)}%
                  </span>
                )}
              </td>
              <td className="px-4">
                <span className="text-xs text-neutral-600">
                  {formatLimit(plan.maxUsers)} مستخدم · {formatLimit(plan.maxActiveCases)} قضية · {formatMb(plan.maxStorageMb)}
                </span>
              </td>
              <td className="px-4 text-sm text-neutral-600">{plan.tenantCount}</td>
              <td className="px-4"><Switch checked={plan.isActive} onChange={() => onToggleActive(plan)} /></td>
              <td className="px-4">
                <button onClick={() => onSetDefault(plan)} className={`h-7 w-7 flex items-center justify-center rounded-md transition-colors ${plan.isDefault ? "text-amber-500" : "text-neutral-300 hover:text-amber-400"}`}>
                  <Star className="w-4 h-4" fill={plan.isDefault ? "currentColor" : "none"} />
                </button>
              </td>
              <td className="px-4">
                <ActionDropdown items={[
                  { label: "تعديل", icon: Pencil, onClick: () => onEdit(plan) },
                  { label: "نسخ", icon: Copy, onClick: () => onDuplicate(plan) },
                  { label: "حذف", icon: Trash2, onClick: () => onDelete(plan), danger: true, disabled: plan.tenantCount > 0, disabledReason: "لا يمكن حذف خطة يستخدمها مستأجرون" },
                ]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────
// 11. FEATURES INPUT
// ─────────────────────────────────────────────
function FeaturesInput({ features, onChange }: { features: string[]; onChange: (f: string[]) => void }) {
  const addFeature  = () => onChange([...features, ""]);
  const removeFeature = (i: number) => onChange(features.filter((_, idx) => idx !== i));
  const updateFeature = (i: number, v: string) => onChange(features.map((f, idx) => idx === i ? v : f));
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-2">الميزات المضمنة في الخطة <span className="text-red-500">*</span></label>
      <div className="space-y-2">
        {features.map((f, i) => (
          <div key={i} className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1A7F5A] flex-shrink-0" />
            <input value={f} onChange={e => updateFeature(i, e.target.value)} placeholder="أدخل ميزة..."
              className="flex-1 h-9 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
            <button onClick={() => removeFeature(i)} className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-red-50 text-neutral-400 hover:text-red-500 transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
      <button onClick={addFeature} className="mt-3 flex items-center gap-1.5 text-sm text-[#0F2544] hover:text-[#071829] font-medium transition-colors">
        <Plus className="w-4 h-4" />إضافة ميزة
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────
// 12. PLAN FORM DIALOG
// ─────────────────────────────────────────────
function PlanFormDialog({ mode, plan, onClose, simError, hasExistingDefault, onSaved }: {
  mode: "create" | "edit"; plan?: ISubscriptionPlan | null;
  onClose: () => void; simError: boolean; hasExistingDefault: boolean; onSaved: () => void;
}) {
  const isEdit = mode === "edit";
  const [fields, setFields] = useState<PlanFormValues>(() => ({
    name: plan?.name ?? "", nameAr: plan?.nameAr ?? "",
    monthlyPrice: plan?.monthlyPrice ?? 0, annualPrice: plan?.annualPrice ?? 0,
    maxUsers: Math.max(plan?.maxUsers ?? 3, 0), maxActiveCases: Math.max(plan?.maxActiveCases ?? 30, 0),
    maxStorageMb: plan?.maxStorageMb ?? 512,
    features: plan?.features ?? [""],
    isActive: plan?.isActive ?? true, isDefault: plan?.isDefault ?? false,
    unlimitedUsers: (plan?.maxUsers ?? 0) < 0,
    unlimitedCases: (plan?.maxActiveCases ?? 0) < 0,
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof PlanFormValues | "features_empty", string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!fields.nameAr.trim()) e.nameAr = "الاسم العربي مطلوب";
    if (!fields.name.trim())   e.name   = "الاسم الإنجليزي مطلوب";
    if (fields.monthlyPrice < 0) e.monthlyPrice = "السعر لا يمكن أن يكون سالباً";
    if (fields.annualPrice < 0)  e.annualPrice  = "السعر لا يمكن أن يكون سالباً";
    if (fields.maxStorageMb < 1) e.maxStorageMb = "يجب أن يكون أكبر من صفر";
    if (fields.features.filter(f => f.trim()).length === 0) e.features_empty = "أضف ميزة واحدة على الأقل";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    await new Promise<void>((res, rej) => setTimeout(() => {
      setSubmitting(false);
      if (simError) rej({ data: { message: "حدث خطأ في الاتصال بالخادم." } });
      else res();
    }, 1000));
    if (!simError) {
      toast.success(isEdit ? "تم تحديث الخطة بنجاح" : "تم إنشاء الخطة بنجاح");
      onSaved(); onClose();
    } else {
      toast.error("فشل الحفظ", { description: "حدث خطأ في الاتصال بالخادم." });
    }
  };

  const F = ({ name, label, type = "text", dir, hint }: { name: keyof PlanFormValues; label: string; type?: string; dir?: "ltr" | "rtl"; hint?: string }) => (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}</label>
      <input type={type} dir={dir}
        value={String(fields[name] ?? "")}
        onChange={e => setFields(s => ({ ...s, [name]: type === "number" ? Number(e.target.value) : e.target.value }))}
        className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors[name] ? "border-red-400 bg-red-50/30" : "border-[#E4E2DC]"}`}
      />
      {hint && <p className="text-xs text-neutral-400 mt-0.5">{hint}</p>}
      {errors[name] && <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><AlertCircle className="w-3 h-3" />{errors[name]}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-[#E4E2DC] flex flex-col max-h-[90vh]">
        <div className="flex items-start justify-between p-6 border-b border-[#E4E2DC]">
          <div>
            <h2 className="text-[18px] font-semibold text-[#0F2544]">{isEdit ? "تعديل خطة الاشتراك" : "إنشاء خطة اشتراك جديدة"}</h2>
            {isEdit && <p className="text-sm text-neutral-500 mt-0.5">{plan?.nameAr}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-neutral-100"><X className="w-4 h-4 text-neutral-400" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <F name="nameAr" label="الاسم العربي" />
            <F name="name"   label="الاسم الإنجليزي" dir="ltr" />
            <F name="monthlyPrice" label="السعر الشهري (ج.م.)" type="number" />
            <F name="annualPrice"  label="السعر السنوي (ج.م.)"  type="number"
               hint={fields.monthlyPrice > 0 ? `(شهري × ١٠ = ${fields.monthlyPrice * 10} ج.م. — وفر شهرين)` : undefined} />
          </div>
          {/* Limits */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">الحد الأقصى للمستخدمين</label>
              <div className="flex items-center gap-2">
                <input type="number" value={fields.unlimitedUsers ? "" : fields.maxUsers} disabled={fields.unlimitedUsers}
                  onChange={e => setFields(s => ({ ...s, maxUsers: Number(e.target.value) }))}
                  className="flex-1 h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:bg-neutral-50" />
                <label className="flex items-center gap-1.5 text-xs text-neutral-600 cursor-pointer whitespace-nowrap">
                  <input type="checkbox" checked={fields.unlimitedUsers} onChange={e => setFields(s => ({ ...s, unlimitedUsers: e.target.checked, maxUsers: e.target.checked ? -1 : 0 }))} className="accent-[#0F2544]" />
                  غير محدود
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">الحد الأقصى للقضايا</label>
              <div className="flex items-center gap-2">
                <input type="number" value={fields.unlimitedCases ? "" : fields.maxActiveCases} disabled={fields.unlimitedCases}
                  onChange={e => setFields(s => ({ ...s, maxActiveCases: Number(e.target.value) }))}
                  className="flex-1 h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:bg-neutral-50" />
                <label className="flex items-center gap-1.5 text-xs text-neutral-600 cursor-pointer whitespace-nowrap">
                  <input type="checkbox" checked={fields.unlimitedCases} onChange={e => setFields(s => ({ ...s, unlimitedCases: e.target.checked, maxActiveCases: e.target.checked ? -1 : 0 }))} className="accent-[#0F2544]" />
                  غير محدود
                </label>
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">التخزين (ميجابايت)</label>
              <input type="number" value={fields.maxStorageMb}
                onChange={e => setFields(s => ({ ...s, maxStorageMb: Number(e.target.value) }))}
                className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.maxStorageMb ? "border-red-400" : "border-[#E4E2DC]"}`} />
              <p className="text-xs text-neutral-400 mt-0.5">= {formatMb(fields.maxStorageMb)}</p>
              {errors.maxStorageMb && <p className="text-xs text-red-600 mt-1">{errors.maxStorageMb}</p>}
            </div>
          </div>
          {/* Features */}
          <FeaturesInput features={fields.features} onChange={f => setFields(s => ({ ...s, features: f }))} />
          {errors.features_empty && <p className="flex items-center gap-1 text-xs text-red-600"><AlertCircle className="w-3 h-3" />{errors.features_empty}</p>}
          {/* Settings */}
          <div className="space-y-3 pt-3 border-t border-[#E4E2DC]">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-medium text-neutral-700">الخطة مفعّلة</p>
                <p className="text-xs text-neutral-500">تظهر للمستأجرين الجدد عند الاشتراك</p>
              </div>
              <Switch checked={fields.isActive} onChange={v => setFields(s => ({ ...s, isActive: v }))} />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-medium text-neutral-700">الخطة الافتراضية للتجربة</p>
                <p className="text-xs text-neutral-500">تُعيَّن تلقائياً للحسابات التجريبية الجديدة</p>
                {fields.isDefault && hasExistingDefault && !plan?.isDefault && (
                  <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />سيؤدي هذا إلى إلغاء تعيين الخطة الافتراضية الحالية</p>
                )}
              </div>
              <Switch checked={fields.isDefault} onChange={v => setFields(s => ({ ...s, isDefault: v }))} />
            </label>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100">إلغاء</button>
          <button onClick={handleSubmit} disabled={submitting}
            className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-60 flex items-center gap-2">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? "جاري الحفظ..." : isEdit ? "حفظ التغييرات" : "إنشاء الخطة"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 13. DELETE DIALOG
// ─────────────────────────────────────────────
function DeletePlanDialog({ plan, onClose, simError, onDeleted }: {
  plan: ISubscriptionPlan; onClose: () => void; simError: boolean; onDeleted: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const canDelete = plan.tenantCount === 0;

  const handle = async () => {
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => {
      setLoading(false);
      if (simError) rej();
      else res();
    }, 900));
    if (!simError) { toast.success("تم حذف الخطة بنجاح"); onDeleted(); onClose(); }
    else toast.error("فشل الحذف");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full max-w-md bg-white rounded-xl shadow-2xl border ${canDelete ? "border-red-200" : "border-[#E4E2DC]"} overflow-hidden`}>
        <div className={`flex items-start justify-between p-6 border-b ${canDelete ? "border-red-100 bg-red-50" : "border-[#E4E2DC]"}`}>
          <h2 className={`text-[18px] font-semibold ${canDelete ? "text-red-700" : "text-[#0F2544]"}`}>
            {canDelete ? "حذف الخطة نهائياً" : "تعذّر حذف الخطة"}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-neutral-100"><X className="w-4 h-4 text-neutral-400" /></button>
        </div>
        <div className="p-6">
          {canDelete ? (
            <>
              <p className="text-sm text-neutral-600 leading-relaxed mb-4">سيتم حذف خطة <strong>{plan.nameAr}</strong> بشكل نهائي لا يمكن التراجع عنه.</p>
              <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg p-3">
                <p className="text-sm font-medium text-neutral-700">{plan.nameAr}</p>
                <p className="text-xs text-neutral-400 font-mono">{plan.name} · {formatCurrency(plan.monthlyPrice)}/شهر</p>
              </div>
            </>
          ) : (
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-neutral-700 leading-relaxed">
                  لا يمكن حذف خطة <strong>{plan.nameAr}</strong> لأن <strong>{plan.tenantCount}</strong> مستأجر يستخدمها حالياً.
                </p>
                <p className="text-xs text-neutral-500 mt-2">قم بتحويل المستأجرين إلى خطة أخرى أولاً، ثم يمكنك حذف هذه الخطة.</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100">
            {canDelete ? "إلغاء" : "إغلاق"}
          </button>
          {canDelete && (
            <button onClick={handle} disabled={loading} className="h-9 px-4 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60 flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? "جاري الحذف..." : "حذف نهائي"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 14. CONFIRM DIALOG (toggle active / set default)
// ─────────────────────────────────────────────
function ConfirmDialog({ open, title, desc, confirmLabel, confirmCls, onClose, onConfirm, simError }: {
  open: boolean; title: string; desc: string; confirmLabel: string; confirmCls: string;
  onClose: () => void; onConfirm: () => Promise<void>; simError: boolean;
}) {
  const [loading, setLoading] = useState(false);
  if (!open) return null;
  const handle = async () => {
    setLoading(true);
    try { await onConfirm(); } finally { setLoading(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-[#E4E2DC] overflow-hidden">
        <div className="p-6 border-b border-[#E4E2DC]">
          <h2 className="text-[17px] font-semibold text-[#0F2544]">{title}</h2>
        </div>
        <div className="p-6"><p className="text-sm text-neutral-600 leading-relaxed">{desc}</p></div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm text-neutral-600 hover:bg-neutral-100">إلغاء</button>
          <button onClick={handle} disabled={loading} className={`h-9 px-4 rounded-md text-sm font-medium disabled:opacity-60 flex items-center gap-2 ${confirmCls}`}>
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "جاري التنفيذ..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 15. SKELETON
// ─────────────────────────────────────────────
function CardsSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-6">
      {[1,2,3].map(i => <div key={i} className="h-80 bg-neutral-100 rounded-xl animate-pulse" />)}
    </div>
  );
}

// ─────────────────────────────────────────────
// 16. DEV CONTROLS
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
// 17. UI STATE
// ─────────────────────────────────────────────
interface UiState {
  viewMode: ViewMode;
  dialog: DialogMode;
  selectedPlan: ISubscriptionPlan | null;
  confirmToggle: ISubscriptionPlan | null;
  confirmDefault: ISubscriptionPlan | null;
}
type UiAction =
  | { type: "SET_VIEW"; mode: ViewMode }
  | { type: "OPEN"; dialog: DialogMode; plan?: ISubscriptionPlan }
  | { type: "CLOSE" }
  | { type: "SET_CONFIRM_TOGGLE"; plan: ISubscriptionPlan | null }
  | { type: "SET_CONFIRM_DEFAULT"; plan: ISubscriptionPlan | null };

function uiReducer(s: UiState, a: UiAction): UiState {
  switch (a.type) {
    case "SET_VIEW":            return { ...s, viewMode: a.mode };
    case "OPEN":                return { ...s, dialog: a.dialog, selectedPlan: a.plan ?? null };
    case "CLOSE":               return { ...s, dialog: null, selectedPlan: null };
    case "SET_CONFIRM_TOGGLE":  return { ...s, confirmToggle: a.plan };
    case "SET_CONFIRM_DEFAULT": return { ...s, confirmDefault: a.plan };
  }
}

// ─────────────────────────────────────────────
// 18. PAGE (DEFAULT EXPORT)
// ─────────────────────────────────────────────
export default function SubscriptionPlansPage() {
  const [dev, setDev] = useState<DevState>({ simLoad: false, simError: false, simMutError: false });
  const [ui, dispatch] = useReducer(uiReducer, {
    viewMode: "cards", dialog: null, selectedPlan: null, confirmToggle: null, confirmDefault: null,
  });
  const [tick, setTick] = useState(0);
  const refetch = () => setTick(v => v + 1);

  const { data: plans, isLoading, isError } = useGetSubscriptionPlansQuery(dev.simLoad, dev.simError, tick);

  const currentDefault = plans?.find(p => p.isDefault);

  const handleDuplicate = (plan: ISubscriptionPlan) => {
    toast.info(`تم نسخ خطة "${plan.nameAr}" — افتح نموذج الإنشاء لحفظها`);
    dispatch({ type: "OPEN", dialog: "create", plan: { ...plan, _id: "", name: `${plan.name} Copy`, nameAr: `${plan.nameAr} (نسخة)`, isDefault: false, tenantCount: 0 } });
  };

  const handleToggleActive = (plan: ISubscriptionPlan) => dispatch({ type: "SET_CONFIRM_TOGGLE", plan });
  const handleSetDefault   = (plan: ISubscriptionPlan) => { if (!plan.isDefault) dispatch({ type: "SET_CONFIRM_DEFAULT", plan }); };

  const doToggle = async () => {
    if (!ui.confirmToggle) return;
    await new Promise<void>((res, rej) => setTimeout(() => dev.simMutError ? rej() : res(), 800));
    if (!dev.simMutError) {
      toast.success(`تم ${ui.confirmToggle.isActive ? "تعطيل" : "تفعيل"} خطة "${ui.confirmToggle.nameAr}"`);
      dispatch({ type: "SET_CONFIRM_TOGGLE", plan: null });
      refetch();
    } else {
      toast.error("فشل تحديث الحالة");
    }
  };

  const doSetDefault = async () => {
    if (!ui.confirmDefault) return;
    await new Promise<void>((res, rej) => setTimeout(() => dev.simMutError ? rej() : res(), 800));
    if (!dev.simMutError) {
      toast.success(`تم تعيين "${ui.confirmDefault.nameAr}" كخطة افتراضية`);
      dispatch({ type: "SET_CONFIRM_DEFAULT", plan: null });
      refetch();
    } else {
      toast.error("فشل تحديث الخطة الافتراضية");
    }
  };

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      <Sidebar activeNav="plans" />
      <TopBar />
      <ToastContainer />

      <main className="min-h-screen pt-14" style={{ marginRight: 260 }}>
        <div className="px-8 py-6">
          {/* Page Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-[22px] font-bold text-[#0F2544]">خطط الاشتراك</h1>
              <p className="text-sm text-neutral-500 mt-1">إدارة باقات الاشتراك المتاحة لمكاتب المحاماة</p>
            </div>
            <div className="flex items-center gap-3">
              <ViewModeToggle value={ui.viewMode} onChange={m => dispatch({ type: "SET_VIEW", mode: m })} />
              <button onClick={() => dispatch({ type: "OPEN", dialog: "create" })}
                className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2 transition-colors">
                <Plus className="w-4 h-4" />إضافة خطة جديدة
              </button>
            </div>
          </div>

          {/* LOADING */}
          {isLoading && <CardsSkeleton />}

          {/* ERROR */}
          {isError && !isLoading && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4"><AlertTriangle className="w-8 h-8 text-red-400" /></div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل الخطط</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">حدث خطأ في جلب البيانات. يرجى المحاولة مجدداً.</p>
              <button onClick={refetch} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829]">إعادة المحاولة</button>
            </div>
          )}

          {/* EMPTY */}
          {plans && plans.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4"><CreditCard className="w-8 h-8 text-neutral-400" /></div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد خطط اشتراك بعد</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">ابدأ بإنشاء أول خطة اشتراك لمكاتب المحاماة.</p>
              <button onClick={() => dispatch({ type: "OPEN", dialog: "create" })} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2">
                <Plus className="w-4 h-4" />إضافة خطة جديدة
              </button>
            </div>
          )}

          {/* CARD VIEW */}
          {plans && plans.length > 0 && !isLoading && !isError && ui.viewMode === "cards" && (
            <div className="grid grid-cols-3 gap-6">
              {plans.map(plan => (
                <PlanCard key={plan._id} plan={plan}
                  onEdit={() => dispatch({ type: "OPEN", dialog: "edit", plan })}
                  onDuplicate={() => handleDuplicate(plan)}
                  onDelete={() => dispatch({ type: "OPEN", dialog: "delete", plan })}
                  onToggleActive={() => handleToggleActive(plan)}
                  onSetDefault={() => handleSetDefault(plan)}
                />
              ))}
            </div>
          )}

          {/* TABLE VIEW */}
          {plans && plans.length > 0 && !isLoading && !isError && ui.viewMode === "table" && (
            <PlanTable
              plans={plans}
              onEdit={p => dispatch({ type: "OPEN", dialog: "edit", plan: p })}
              onDuplicate={handleDuplicate}
              onDelete={p => dispatch({ type: "OPEN", dialog: "delete", plan: p })}
              onToggleActive={handleToggleActive}
              onSetDefault={handleSetDefault}
            />
          )}
        </div>
      </main>

      {/* DIALOGS */}
      {(ui.dialog === "create" || ui.dialog === "edit") && (
        <PlanFormDialog
          mode={ui.dialog}
          plan={ui.selectedPlan}
          onClose={() => dispatch({ type: "CLOSE" })}
          simError={dev.simMutError}
          hasExistingDefault={!!currentDefault}
          onSaved={refetch}
        />
      )}

      {ui.dialog === "delete" && ui.selectedPlan && (
        <DeletePlanDialog
          plan={ui.selectedPlan}
          onClose={() => dispatch({ type: "CLOSE" })}
          simError={dev.simMutError}
          onDeleted={refetch}
        />
      )}

      <ConfirmDialog
        open={!!ui.confirmToggle}
        title={ui.confirmToggle?.isActive ? "تعطيل الخطة" : "تفعيل الخطة"}
        desc={ui.confirmToggle?.isActive
          ? `هل تريد تعطيل خطة "${ui.confirmToggle?.nameAr}"؟ لن تظهر للمستأجرين الجدد.`
          : `هل تريد تفعيل خطة "${ui.confirmToggle?.nameAr}"؟ ستظهر للمستأجرين الجدد.`}
        confirmLabel={ui.confirmToggle?.isActive ? "تعطيل" : "تفعيل"}
        confirmCls={ui.confirmToggle?.isActive ? "bg-red-600 hover:bg-red-700 text-white" : "bg-green-600 hover:bg-green-700 text-white"}
        onClose={() => dispatch({ type: "SET_CONFIRM_TOGGLE", plan: null })}
        onConfirm={doToggle}
        simError={dev.simMutError}
      />

      <ConfirmDialog
        open={!!ui.confirmDefault}
        title="تغيير الخطة الافتراضية"
        desc={currentDefault
          ? `الخطة الافتراضية الحالية هي "${currentDefault.nameAr}". هل تريد تعيين "${ui.confirmDefault?.nameAr}" كخطة افتراضية بدلاً منها؟`
          : `هل تريد تعيين "${ui.confirmDefault?.nameAr}" كخطة افتراضية للحسابات التجريبية؟`}
        confirmLabel="تعيين كافتراضي"
        confirmCls="bg-[#0F2544] hover:bg-[#071829] text-white"
        onClose={() => dispatch({ type: "SET_CONFIRM_DEFAULT", plan: null })}
        onConfirm={doSetDefault}
        simError={dev.simMutError}
      />

      <DevControls state={dev} onChange={p => setDev(s => ({ ...s, ...p }))} />
    </div>
  );
}
