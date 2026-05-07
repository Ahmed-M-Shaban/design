"use client";

import React, { useReducer, useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft,
  Plus, Pencil, Trash2, MoreHorizontal,
  AlertCircle, Loader2, X, AlertTriangle,
  MapPin, Landmark, BookOpen, Search,
  ToggleLeft, ToggleRight, ChevronDown,
} from "lucide-react";

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
type ToastType = "success" | "error";
interface ToastItem { id: number; type: ToastType; title: string; description?: string; }
let _tid = 0;
const _tl: Array<(t: ToastItem) => void> = [];
const toast = {
  success: (t: string, o?: { description?: string }) => _tl.forEach(l => l({ id: ++_tid, type: "success", title: t, description: o?.description })),
  error:   (t: string, o?: { description?: string }) => _tl.forEach(l => l({ id: ++_tid, type: "error",   title: t, description: o?.description })),
};
function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  useEffect(() => {
    const h = (t: ToastItem) => { setToasts(p => [...p, t]); setTimeout(() => setToasts(p => p.filter(x => x.id !== t.id)), t.type === "error" ? 6000 : 4000); };
    _tl.push(h); return () => { const i = _tl.indexOf(h); if (i > -1) _tl.splice(i, 1); };
  }, []);
  return (
    <div className="fixed bottom-4 left-64 z-[100] space-y-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm min-w-[260px] max-w-sm bg-white ${t.type === "success" ? "border-green-200" : "border-red-200"}`}>
          <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${t.type === "success" ? "bg-green-500" : "bg-red-500"}`} />
          <div><p className="font-semibold text-neutral-800">{t.title}</p>{t.description && <p className="text-neutral-500 text-xs mt-0.5">{t.description}</p>}</div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────
export interface IGovernorate {
  _id: string; nameAr: string; nameEn: string; code: string;
  isActive: boolean; courtsCount: number; createdAt: string;
}
export type CourtType = "ابتدائي" | "استئناف" | "نقض" | "إداري" | "عمالي" | "تجاري";
export interface ICourt {
  _id: string; nameAr: string; nameEn: string;
  governorate: { _id: string; nameAr: string };
  courtType: CourtType;
  isActive: boolean; departmentsCount: number; createdAt: string;
}
export interface IDepartment {
  _id: string; nameAr: string; nameEn: string;
  court: { _id: string; nameAr: string; governorate: { nameAr: string } };
  specialization: string; isActive: boolean; createdAt: string;
}

type ActiveTab = "governorates" | "courts" | "departments";

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const MOCK_GOVERNORATES: IGovernorate[] = [
  { _id: "g1", nameAr: "القاهرة",     nameEn: "Cairo",       code: "CAI", isActive: true,  courtsCount: 8,  createdAt: "2023-01-01" },
  { _id: "g2", nameAr: "الجيزة",      nameEn: "Giza",        code: "GIZ", isActive: true,  courtsCount: 5,  createdAt: "2023-01-01" },
  { _id: "g3", nameAr: "الإسكندرية",  nameEn: "Alexandria",  code: "ALX", isActive: true,  courtsCount: 6,  createdAt: "2023-01-01" },
  { _id: "g4", nameAr: "الدقهلية",    nameEn: "Dakahlia",    code: "DAK", isActive: true,  courtsCount: 3,  createdAt: "2023-01-01" },
  { _id: "g5", nameAr: "البحيرة",     nameEn: "Beheira",     code: "BEH", isActive: true,  courtsCount: 2,  createdAt: "2023-01-01" },
  { _id: "g6", nameAr: "الشرقية",     nameEn: "Sharqia",     code: "SHA", isActive: true,  courtsCount: 4,  createdAt: "2023-01-01" },
  { _id: "g7", nameAr: "المنوفية",    nameEn: "Monufia",     code: "MON", isActive: false, courtsCount: 2,  createdAt: "2023-01-01" },
  { _id: "g8", nameAr: "سوهاج",       nameEn: "Sohag",       code: "SOH", isActive: true,  courtsCount: 3,  createdAt: "2023-01-01" },
  { _id: "g9", nameAr: "أسيوط",       nameEn: "Assiut",      code: "ASY", isActive: true,  courtsCount: 2,  createdAt: "2023-01-01" },
  { _id: "g10", nameAr: "المنيا",     nameEn: "Minya",       code: "MIN", isActive: false, courtsCount: 1,  createdAt: "2023-01-01" },
];

const MOCK_COURTS: ICourt[] = [
  { _id: "c1", nameAr: "محكمة جنوب القاهرة الابتدائية",  nameEn: "South Cairo Primary Court",       governorate: { _id: "g1", nameAr: "القاهرة" },    courtType: "ابتدائي", isActive: true,  departmentsCount: 12, createdAt: "2023-01-01" },
  { _id: "c2", nameAr: "محكمة القاهرة الاقتصادية",        nameEn: "Cairo Economic Court",             governorate: { _id: "g1", nameAr: "القاهرة" },    courtType: "تجاري",   isActive: true,  departmentsCount: 5,  createdAt: "2023-01-01" },
  { _id: "c3", nameAr: "محكمة استئناف القاهرة",           nameEn: "Cairo Court of Appeal",            governorate: { _id: "g1", nameAr: "القاهرة" },    courtType: "استئناف", isActive: true,  departmentsCount: 8,  createdAt: "2023-01-01" },
  { _id: "c4", nameAr: "محكمة الإسكندرية الابتدائية",     nameEn: "Alexandria Primary Court",         governorate: { _id: "g3", nameAr: "الإسكندرية" }, courtType: "ابتدائي", isActive: true,  departmentsCount: 9,  createdAt: "2023-01-01" },
  { _id: "c5", nameAr: "محكمة استئناف الإسكندرية",        nameEn: "Alexandria Court of Appeal",       governorate: { _id: "g3", nameAr: "الإسكندرية" }, courtType: "استئناف", isActive: true,  departmentsCount: 6,  createdAt: "2023-01-01" },
  { _id: "c6", nameAr: "محكمة الجيزة الابتدائية",         nameEn: "Giza Primary Court",               governorate: { _id: "g2", nameAr: "الجيزة" },     courtType: "ابتدائي", isActive: true,  departmentsCount: 7,  createdAt: "2023-01-01" },
  { _id: "c7", nameAr: "محكمة المنصورة الابتدائية",        nameEn: "Mansoura Primary Court",           governorate: { _id: "g4", nameAr: "الدقهلية" },   courtType: "ابتدائي", isActive: false, departmentsCount: 4,  createdAt: "2023-01-01" },
  { _id: "c8", nameAr: "محكمة النقض",                     nameEn: "Court of Cassation",               governorate: { _id: "g1", nameAr: "القاهرة" },    courtType: "نقض",     isActive: true,  departmentsCount: 15, createdAt: "2023-01-01" },
];

const MOCK_DEPARTMENTS: IDepartment[] = [
  { _id: "d1", nameAr: "الدائرة المدنية الأولى",     nameEn: "First Civil Circuit",     court: { _id: "c1", nameAr: "محكمة جنوب القاهرة الابتدائية",  governorate: { nameAr: "القاهرة" } },    specialization: "قضايا مدنية",       isActive: true,  createdAt: "2023-01-01" },
  { _id: "d2", nameAr: "الدائرة التجارية",           nameEn: "Commercial Circuit",       court: { _id: "c2", nameAr: "محكمة القاهرة الاقتصادية",        governorate: { nameAr: "القاهرة" } },    specialization: "قضايا تجارية",      isActive: true,  createdAt: "2023-01-01" },
  { _id: "d3", nameAr: "دائرة الأحوال الشخصية",      nameEn: "Personal Status Circuit",  court: { _id: "c1", nameAr: "محكمة جنوب القاهرة الابتدائية",  governorate: { nameAr: "القاهرة" } },    specialization: "أحوال شخصية",       isActive: true,  createdAt: "2023-01-01" },
  { _id: "d4", nameAr: "الدائرة العمالية الأولى",    nameEn: "First Labor Circuit",      court: { _id: "c6", nameAr: "محكمة الجيزة الابتدائية",         governorate: { nameAr: "الجيزة" } },     specialization: "قضايا عمالية",      isActive: true,  createdAt: "2023-01-01" },
  { _id: "d5", nameAr: "الدائرة الجنائية الأولى",    nameEn: "First Criminal Circuit",   court: { _id: "c4", nameAr: "محكمة الإسكندرية الابتدائية",     governorate: { nameAr: "الإسكندرية" } }, specialization: "قضايا جنائية",      isActive: false, createdAt: "2023-01-01" },
  { _id: "d6", nameAr: "دائرة الجرائم الاقتصادية",   nameEn: "Economic Crimes Circuit",  court: { _id: "c2", nameAr: "محكمة القاهرة الاقتصادية",        governorate: { nameAr: "القاهرة" } },    specialization: "جرائم اقتصادية",    isActive: true,  createdAt: "2023-01-01" },
  { _id: "d7", nameAr: "الدائرة المدنية الثانية",    nameEn: "Second Civil Circuit",     court: { _id: "c3", nameAr: "محكمة استئناف القاهرة",           governorate: { nameAr: "القاهرة" } },    specialization: "قضايا مدنية",       isActive: true,  createdAt: "2023-01-01" },
  { _id: "d8", nameAr: "دائرة المواريث",              nameEn: "Inheritance Circuit",      court: { _id: "c1", nameAr: "محكمة جنوب القاهرة الابتدائية",  governorate: { nameAr: "القاهرة" } },    specialization: "مواريث وتركات",     isActive: true,  createdAt: "2023-01-01" },
];

const COURT_TYPES: CourtType[] = ["ابتدائي", "استئناف", "نقض", "إداري", "عمالي", "تجاري"];

// ─────────────────────────────────────────────
// 3. HELPERS
// ─────────────────────────────────────────────
const COURT_TYPE_COLORS: Record<CourtType, string> = {
  ابتدائي: "bg-blue-100 text-blue-800",
  استئناف: "bg-purple-100 text-purple-800",
  نقض:    "bg-[#0F2544]/10 text-[#0F2544]",
  إداري:  "bg-amber-100 text-amber-800",
  عمالي:  "bg-green-100 text-green-800",
  تجاري:  "bg-orange-100 text-orange-800",
};

function CourtTypeBadge({ type }: { type: CourtType }) {
  return <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${COURT_TYPE_COLORS[type]}`}>{type}</span>;
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${active ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-500"}`}>
      {active ? "مفعّل" : "معطّل"}
    </span>
  );
}

// ─────────────────────────────────────────────
// 4. SHELL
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

function TopBar({ breadcrumb }: { breadcrumb: string }) {
  return (
    <div className="fixed top-0 left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center px-6 z-30" style={{ right: 260 }}>
      <div className="flex items-center gap-1.5 text-sm flex-1">
        <span className="text-neutral-400 cursor-pointer hover:text-[#0F2544]">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-[#0F2544] font-medium">{breadcrumb}</span>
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
// 5. SHARED COMPONENTS
// ─────────────────────────────────────────────
function ActionDropdown({ items }: { items: { label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void; danger?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-neutral-100 transition-colors">
        <MoreHorizontal className="w-4 h-4 text-neutral-500" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 min-w-[140px]">
          {items.map((item, i) => (
            <button key={i} onClick={() => { item.onClick(); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-right transition-colors ${item.danger ? "text-red-600 hover:bg-red-50" : "text-neutral-700 hover:bg-neutral-50"}`}>
              <item.icon className="w-4 h-4 flex-shrink-0" />{item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function InlineToggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} className={`relative inline-flex h-5 w-9 rounded-full transition-colors cursor-pointer flex-shrink-0 ${active ? "bg-[#1A7F5A]" : "bg-neutral-300"}`}>
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${active ? "left-4" : "left-0.5"}`} />
    </button>
  );
}

function TableSkeleton({ cols }: { cols: number }) {
  return (
    <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
      <div className="bg-neutral-50 border-b border-[#E4E2DC] h-10" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 border-b border-[#E4E2DC]/60 px-4 flex items-center gap-4">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className={`h-4 bg-neutral-100 rounded animate-pulse ${j === 0 ? "flex-1" : "w-24"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 6. DIALOG SHELL
// ─────────────────────────────────────────────
function DialogShell({ open, onClose, title, subtitle, danger, children }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string; danger?: boolean; children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full max-w-lg bg-white rounded-xl shadow-2xl border ${danger ? "border-red-200" : "border-[#E4E2DC]"} flex flex-col max-h-[90vh]`}>
        <div className={`flex items-start justify-between p-5 border-b ${danger ? "bg-red-50 border-red-100" : "border-[#E4E2DC]"}`}>
          <div>
            <h2 className={`text-[17px] font-semibold ${danger ? "text-red-700" : "text-[#0F2544]"}`}>{title}</h2>
            {subtitle && <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-neutral-100"><X className="w-4 h-4 text-neutral-400" /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function DialogFooter({ onClose, onConfirm, loading, confirmLabel, danger }: {
  onClose: () => void; onConfirm: () => void; loading: boolean; confirmLabel: string; danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[#E4E2DC] bg-neutral-50/50 rounded-b-xl">
      <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100">إلغاء</button>
      <button onClick={onConfirm} disabled={loading}
        className={`h-9 px-4 rounded-md text-sm font-medium disabled:opacity-60 flex items-center gap-2 ${danger ? "bg-red-600 hover:bg-red-700 text-white" : "bg-[#0F2544] hover:bg-[#071829] text-white"}`}>
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {loading ? "جاري الحفظ..." : confirmLabel}
      </button>
    </div>
  );
}

function FieldInput({ label, value, onChange, error, placeholder, dir, required }: {
  label: string; value: string; onChange: (v: string) => void; error?: string;
  placeholder?: string; dir?: "ltr" | "rtl"; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}{required && <span className="text-red-500 mr-0.5">*</span>}</label>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} dir={dir}
        className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${error ? "border-red-400 bg-red-50/30" : "border-[#E4E2DC]"}`} />
      {error && <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────
// ═══════════════════════════════════════════
// SCREEN 1.7 — GOVERNORATES
// ═══════════════════════════════════════════
// ─────────────────────────────────────────────
interface GovFormFields { nameAr: string; nameEn: string; code: string; isActive: boolean; }
type GovFormErrors = Partial<Record<keyof GovFormFields, string>>;

function validateGov(f: GovFormFields): GovFormErrors {
  const e: GovFormErrors = {};
  if (!f.nameAr.trim()) e.nameAr = "الاسم العربي مطلوب";
  if (!f.nameEn.trim()) e.nameEn = "الاسم الإنجليزي مطلوب";
  if (!f.code.match(/^[A-Z]{2,4}$/)) e.code = "كود مكوّن من 2-4 أحرف إنجليزية كبيرة";
  return e;
}

function GovDialog({ mode, gov, onClose, simError, onSaved }: {
  mode: "create" | "edit"; gov?: IGovernorate | null;
  onClose: () => void; simError: boolean; onSaved: () => void;
}) {
  const [f, setF] = useState<GovFormFields>({ nameAr: gov?.nameAr ?? "", nameEn: gov?.nameEn ?? "", code: gov?.code ?? "", isActive: gov?.isActive ?? true });
  const [errors, setErrors] = useState<GovFormErrors>({});
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const e = validateGov(f); setErrors(e);
    if (Object.keys(e).length > 0) return;
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setLoading(false); simError ? rej({ data: { message: "خطأ في الخادم" } }) : res(); }, 1000));
    if (!simError) { toast.success(mode === "create" ? "تم إضافة المحافظة بنجاح" : "تم تحديث المحافظة بنجاح"); onSaved(); onClose(); }
    else toast.error("فشل الحفظ");
  };

  return (
    <DialogShell open onClose={onClose} title={mode === "create" ? "إضافة محافظة جديدة" : "تعديل المحافظة"} subtitle={gov?.nameAr}>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FieldInput label="الاسم العربي" value={f.nameAr} onChange={v => setF(s => ({ ...s, nameAr: v }))} error={errors.nameAr} placeholder="القاهرة" required />
          <FieldInput label="الاسم الإنجليزي" value={f.nameEn} onChange={v => setF(s => ({ ...s, nameEn: v }))} error={errors.nameEn} placeholder="Cairo" dir="ltr" required />
          <FieldInput label="الكود المختصر" value={f.code} onChange={v => setF(s => ({ ...s, code: v.toUpperCase().slice(0, 4) }))} error={errors.code} placeholder="CAI" dir="ltr" required />
          <div className="flex items-center gap-2 pt-5">
            <label className="text-xs font-medium text-neutral-700">مفعّلة</label>
            <InlineToggle active={f.isActive} onToggle={() => setF(s => ({ ...s, isActive: !s.isActive }))} />
          </div>
        </div>
      </div>
      <DialogFooter onClose={onClose} onConfirm={submit} loading={loading} confirmLabel={mode === "create" ? "إضافة المحافظة" : "حفظ التغييرات"} />
    </DialogShell>
  );
}

function GovernoratesTab({ simError }: { simError: boolean }) {
  const [govs, setGovs] = useState(MOCK_GOVERNORATES);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<{ mode: "create" | "edit" | "delete"; gov?: IGovernorate } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { const t = setTimeout(() => setLoading(false), 700); return () => clearTimeout(t); }, []);

  const filtered = govs.filter(g => !search || g.nameAr.includes(search) || g.nameEn.toLowerCase().includes(search.toLowerCase()) || g.code.includes(search));

  const handleToggle = async (gov: IGovernorate) => {
    await new Promise<void>(res => setTimeout(res, 400));
    setGovs(gs => gs.map(g => g._id === gov._id ? { ...g, isActive: !g.isActive } : g));
    toast.success(`تم ${gov.isActive ? "تعطيل" : "تفعيل"} محافظة ${gov.nameAr}`);
  };

  const handleDelete = async (gov: IGovernorate) => {
    await new Promise<void>(res => setTimeout(res, 700));
    setGovs(gs => gs.filter(g => g._id !== gov._id));
    toast.success(`تم حذف محافظة ${gov.nameAr}`);
    setDialog(null);
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث عن محافظة..."
            className="w-full h-10 pr-9 pl-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
        </div>
        <button onClick={() => setDialog({ mode: "create" })} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2">
          <Plus className="w-4 h-4" />إضافة محافظة
        </button>
      </div>

      {loading ? <TableSkeleton cols={5} /> : (
        <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                {["الاسم العربي", "الاسم الإنجليزي", "الكود", "المحاكم", "الحالة", ""].map((h, i) => (
                  <th key={i} className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-neutral-500 text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}><div className="flex flex-col items-center justify-center py-16 text-center">
                  <MapPin className="w-8 h-8 text-neutral-300 mb-3" />
                  <p className="text-sm text-neutral-500">لا توجد محافظات مطابقة</p>
                </div></td></tr>
              ) : filtered.map(gov => (
                <tr key={gov._id} className="h-14 hover:bg-neutral-50/60 border-b border-[#E4E2DC]/60 last:border-0 transition-colors">
                  <td className="px-4 font-medium text-sm text-neutral-800">{gov.nameAr}</td>
                  <td className="px-4 text-sm text-neutral-600 font-mono" dir="ltr">{gov.nameEn}</td>
                  <td className="px-4"><code className="font-mono text-sm bg-neutral-100 px-2 py-0.5 rounded text-neutral-600">{gov.code}</code></td>
                  <td className="px-4 text-sm text-neutral-600">{gov.courtsCount} محكمة</td>
                  <td className="px-4">
                    <div className="flex items-center gap-2">
                      <InlineToggle active={gov.isActive} onToggle={() => handleToggle(gov)} />
                      <ActiveBadge active={gov.isActive} />
                    </div>
                  </td>
                  <td className="px-4">
                    <ActionDropdown items={[
                      { label: "تعديل", icon: Pencil, onClick: () => setDialog({ mode: "edit", gov }) },
                      { label: "حذف", icon: Trash2, onClick: () => setDialog({ mode: "delete", gov }), danger: true },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(dialog?.mode === "create" || dialog?.mode === "edit") && (
        <GovDialog mode={dialog.mode} gov={dialog.gov} onClose={() => setDialog(null)} simError={simError} onSaved={() => setGovs(gs => gs)} />
      )}

      {dialog?.mode === "delete" && dialog.gov && (
        <DialogShell open onClose={() => setDialog(null)} title="حذف المحافظة" danger>
          <div className="p-5">
            <p className="text-sm text-neutral-600 mb-3">هل أنت متأكد من حذف محافظة <strong>{dialog.gov.nameAr}</strong>؟</p>
            {dialog.gov.courtsCount > 0 && (
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                تحتوي على {dialog.gov.courtsCount} محكمة — ستُحذف أيضاً
              </div>
            )}
          </div>
          <DialogFooter onClose={() => setDialog(null)} onConfirm={() => handleDelete(dialog.gov!)} loading={false} confirmLabel="حذف" danger />
        </DialogShell>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// ═══════════════════════════════════════════
// SCREEN 1.8 / 1.9 — COURTS
// ═══════════════════════════════════════════
// ─────────────────────────────────────────────
interface CourtFormFields { nameAr: string; nameEn: string; governorateId: string; courtType: CourtType | ""; isActive: boolean; }
type CourtFormErrors = Partial<Record<keyof CourtFormFields, string>>;

function validateCourt(f: CourtFormFields): CourtFormErrors {
  const e: CourtFormErrors = {};
  if (!f.nameAr.trim()) e.nameAr = "الاسم العربي مطلوب";
  if (!f.nameEn.trim()) e.nameEn = "الاسم الإنجليزي مطلوب";
  if (!f.governorateId)  e.governorateId = "يرجى اختيار المحافظة";
  if (!f.courtType)      e.courtType = "يرجى اختيار نوع المحكمة";
  return e;
}

function CourtDialog({ mode, court, onClose, simError, onSaved }: {
  mode: "create" | "edit"; court?: ICourt | null;
  onClose: () => void; simError: boolean; onSaved: () => void;
}) {
  const [f, setF] = useState<CourtFormFields>({
    nameAr: court?.nameAr ?? "", nameEn: court?.nameEn ?? "",
    governorateId: court?.governorate._id ?? "", courtType: court?.courtType ?? "",
    isActive: court?.isActive ?? true,
  });
  const [errors, setErrors] = useState<CourtFormErrors>({});
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const e = validateCourt(f); setErrors(e);
    if (Object.keys(e).length > 0) return;
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setLoading(false); simError ? rej() : res(); }, 1000));
    if (!simError) { toast.success(mode === "create" ? "تم إضافة المحكمة بنجاح" : "تم تحديث المحكمة بنجاح"); onSaved(); onClose(); }
    else toast.error("فشل الحفظ");
  };

  return (
    <DialogShell open onClose={onClose} title={mode === "create" ? "إضافة محكمة جديدة" : "تعديل المحكمة"} subtitle={court?.nameAr}>
      <div className="p-5 space-y-4">
        <FieldInput label="الاسم العربي" value={f.nameAr} onChange={v => setF(s => ({ ...s, nameAr: v }))} error={errors.nameAr} placeholder="محكمة جنوب القاهرة الابتدائية" required />
        <FieldInput label="الاسم الإنجليزي" value={f.nameEn} onChange={v => setF(s => ({ ...s, nameEn: v }))} error={errors.nameEn} placeholder="South Cairo Primary Court" dir="ltr" required />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">المحافظة <span className="text-red-500">*</span></label>
            <select value={f.governorateId} onChange={e => setF(s => ({ ...s, governorateId: e.target.value }))}
              className={`w-full h-10 px-3 rounded-md border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.governorateId ? "border-red-400" : "border-[#E4E2DC]"}`}>
              <option value="">اختر المحافظة</option>
              {MOCK_GOVERNORATES.filter(g => g.isActive).map(g => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
            </select>
            {errors.governorateId && <p className="text-xs text-red-600 mt-1">{errors.governorateId}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">نوع المحكمة <span className="text-red-500">*</span></label>
            <select value={f.courtType} onChange={e => setF(s => ({ ...s, courtType: e.target.value as CourtType }))}
              className={`w-full h-10 px-3 rounded-md border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.courtType ? "border-red-400" : "border-[#E4E2DC]"}`}>
              <option value="">اختر النوع</option>
              {COURT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            {errors.courtType && <p className="text-xs text-red-600 mt-1">{errors.courtType}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-neutral-700">مفعّلة</label>
          <InlineToggle active={f.isActive} onToggle={() => setF(s => ({ ...s, isActive: !s.isActive }))} />
        </div>
      </div>
      <DialogFooter onClose={onClose} onConfirm={submit} loading={loading} confirmLabel={mode === "create" ? "إضافة المحكمة" : "حفظ التغييرات"} />
    </DialogShell>
  );
}

function CourtsTab({ simError }: { simError: boolean }) {
  const [courts, setCourts] = useState(MOCK_COURTS);
  const [search, setSearch] = useState("");
  const [filterGov, setFilterGov] = useState("");
  const [filterType, setFilterType] = useState<CourtType | "">("");
  const [dialog, setDialog] = useState<{ mode: "create" | "edit" | "delete"; court?: ICourt } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 700); return () => clearTimeout(t); }, []);

  const filtered = courts.filter(c => {
    if (search && !c.nameAr.includes(search) && !c.nameEn.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterGov && c.governorate._id !== filterGov) return false;
    if (filterType && c.courtType !== filterType) return false;
    return true;
  });

  const handleToggle = async (court: ICourt) => {
    await new Promise<void>(res => setTimeout(res, 400));
    setCourts(cs => cs.map(c => c._id === court._id ? { ...c, isActive: !c.isActive } : c));
    toast.success(`تم ${court.isActive ? "تعطيل" : "تفعيل"} ${court.nameAr}`);
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث عن محكمة..."
            className="w-full h-10 pr-9 pl-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
        </div>
        <select value={filterGov} onChange={e => setFilterGov(e.target.value)}
          className="h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none text-neutral-600">
          <option value="">جميع المحافظات</option>
          {MOCK_GOVERNORATES.map(g => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value as CourtType | "")}
          className="h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none text-neutral-600">
          <option value="">جميع الأنواع</option>
          {COURT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button onClick={() => setDialog({ mode: "create" })} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2">
          <Plus className="w-4 h-4" />إضافة محكمة
        </button>
      </div>

      {loading ? <TableSkeleton cols={6} /> : (
        <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                {["اسم المحكمة", "المحافظة", "النوع", "الأقسام", "الحالة", ""].map((h, i) => (
                  <th key={i} className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-neutral-500 text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}><div className="flex flex-col items-center justify-center py-16 text-center"><Landmark className="w-8 h-8 text-neutral-300 mb-3" /><p className="text-sm text-neutral-500">لا توجد محاكم مطابقة</p></div></td></tr>
              ) : filtered.map(court => (
                <tr key={court._id} className="h-14 hover:bg-neutral-50/60 border-b border-[#E4E2DC]/60 last:border-0 transition-colors">
                  <td className="px-4">
                    <p className="text-sm font-medium text-neutral-800 truncate max-w-[240px]">{court.nameAr}</p>
                    <p className="text-xs text-neutral-400 font-mono truncate" dir="ltr">{court.nameEn}</p>
                  </td>
                  <td className="px-4 text-sm text-neutral-600">{court.governorate.nameAr}</td>
                  <td className="px-4"><CourtTypeBadge type={court.courtType} /></td>
                  <td className="px-4 text-sm text-neutral-600">{court.departmentsCount} قسم</td>
                  <td className="px-4">
                    <div className="flex items-center gap-2">
                      <InlineToggle active={court.isActive} onToggle={() => handleToggle(court)} />
                      <ActiveBadge active={court.isActive} />
                    </div>
                  </td>
                  <td className="px-4">
                    <ActionDropdown items={[
                      { label: "تعديل", icon: Pencil, onClick: () => setDialog({ mode: "edit", court }) },
                      { label: "حذف", icon: Trash2, onClick: () => setDialog({ mode: "delete", court }), danger: true },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(dialog?.mode === "create" || dialog?.mode === "edit") && (
        <CourtDialog mode={dialog.mode} court={dialog.court} onClose={() => setDialog(null)} simError={simError} onSaved={() => setCourts(cs => cs)} />
      )}
      {dialog?.mode === "delete" && dialog.court && (
        <DialogShell open onClose={() => setDialog(null)} title="حذف المحكمة" danger>
          <div className="p-5"><p className="text-sm text-neutral-600">هل أنت متأكد من حذف <strong>{dialog.court.nameAr}</strong>؟ سيُحذف جميع أقسامها ({dialog.court.departmentsCount} قسم) أيضاً.</p></div>
          <DialogFooter onClose={() => setDialog(null)} onConfirm={() => { setCourts(cs => cs.filter(c => c._id !== dialog.court!._id)); toast.success("تم حذف المحكمة"); setDialog(null); }} loading={false} confirmLabel="حذف" danger />
        </DialogShell>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// ═══════════════════════════════════════════
// SCREEN 1.10 / 1.11 — DEPARTMENTS
// ═══════════════════════════════════════════
// ─────────────────────────────────────────────
interface DeptFormFields { nameAr: string; nameEn: string; courtId: string; specialization: string; isActive: boolean; }
type DeptFormErrors = Partial<Record<keyof DeptFormFields, string>>;

function DeptDialog({ mode, dept, onClose, simError, onSaved }: {
  mode: "create" | "edit"; dept?: IDepartment | null;
  onClose: () => void; simError: boolean; onSaved: () => void;
}) {
  const [f, setF] = useState<DeptFormFields>({
    nameAr: dept?.nameAr ?? "", nameEn: dept?.nameEn ?? "",
    courtId: dept?.court._id ?? "", specialization: dept?.specialization ?? "",
    isActive: dept?.isActive ?? true,
  });
  const [errors, setErrors] = useState<DeptFormErrors>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const e: DeptFormErrors = {};
    if (!f.nameAr.trim()) e.nameAr = "الاسم العربي مطلوب";
    if (!f.nameEn.trim()) e.nameEn = "الاسم الإنجليزي مطلوب";
    if (!f.courtId)        e.courtId = "يرجى اختيار المحكمة";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setLoading(false); simError ? rej() : res(); }, 1000));
    if (!simError) { toast.success(mode === "create" ? "تم إضافة القسم بنجاح" : "تم تحديث القسم بنجاح"); onSaved(); onClose(); }
    else toast.error("فشل الحفظ");
  };

  return (
    <DialogShell open onClose={onClose} title={mode === "create" ? "إضافة قسم جديد" : "تعديل القسم"} subtitle={dept?.nameAr}>
      <div className="p-5 space-y-4">
        <FieldInput label="اسم القسم (عربي)" value={f.nameAr} onChange={v => setF(s => ({ ...s, nameAr: v }))} error={errors.nameAr} placeholder="الدائرة المدنية الأولى" required />
        <FieldInput label="اسم القسم (إنجليزي)" value={f.nameEn} onChange={v => setF(s => ({ ...s, nameEn: v }))} error={errors.nameEn} placeholder="First Civil Circuit" dir="ltr" required />
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">المحكمة <span className="text-red-500">*</span></label>
          <select value={f.courtId} onChange={e => setF(s => ({ ...s, courtId: e.target.value }))}
            className={`w-full h-10 px-3 rounded-md border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.courtId ? "border-red-400" : "border-[#E4E2DC]"}`}>
            <option value="">اختر المحكمة</option>
            {MOCK_COURTS.filter(c => c.isActive).map(c => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
          </select>
          {errors.courtId && <p className="text-xs text-red-600 mt-1">{errors.courtId}</p>}
        </div>
        <FieldInput label="التخصص" value={f.specialization} onChange={v => setF(s => ({ ...s, specialization: v }))} placeholder="قضايا مدنية" />
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-neutral-700">مفعّل</label>
          <InlineToggle active={f.isActive} onToggle={() => setF(s => ({ ...s, isActive: !s.isActive }))} />
        </div>
      </div>
      <DialogFooter onClose={onClose} onConfirm={submit} loading={loading} confirmLabel={mode === "create" ? "إضافة القسم" : "حفظ التغييرات"} />
    </DialogShell>
  );
}

function DepartmentsTab({ simError }: { simError: boolean }) {
  const [depts, setDepts] = useState(MOCK_DEPARTMENTS);
  const [search, setSearch] = useState("");
  const [filterCourt, setFilterCourt] = useState("");
  const [dialog, setDialog] = useState<{ mode: "create" | "edit" | "delete"; dept?: IDepartment } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 700); return () => clearTimeout(t); }, []);

  const filtered = depts.filter(d => {
    if (search && !d.nameAr.includes(search) && !d.nameEn.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterCourt && d.court._id !== filterCourt) return false;
    return true;
  });

  const handleToggle = async (dept: IDepartment) => {
    await new Promise<void>(res => setTimeout(res, 400));
    setDepts(ds => ds.map(d => d._id === dept._id ? { ...d, isActive: !d.isActive } : d));
    toast.success(`تم ${dept.isActive ? "تعطيل" : "تفعيل"} ${dept.nameAr}`);
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث عن قسم..."
            className="w-full h-10 pr-9 pl-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
        </div>
        <select value={filterCourt} onChange={e => setFilterCourt(e.target.value)}
          className="h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none text-neutral-600 max-w-[220px]">
          <option value="">جميع المحاكم</option>
          {MOCK_COURTS.map(c => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
        </select>
        <button onClick={() => setDialog({ mode: "create" })} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2">
          <Plus className="w-4 h-4" />إضافة قسم
        </button>
      </div>

      {loading ? <TableSkeleton cols={5} /> : (
        <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                {["اسم القسم", "المحكمة", "المحافظة", "التخصص", "الحالة", ""].map((h, i) => (
                  <th key={i} className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-neutral-500 text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}><div className="flex flex-col items-center justify-center py-16 text-center"><BookOpen className="w-8 h-8 text-neutral-300 mb-3" /><p className="text-sm text-neutral-500">لا توجد أقسام مطابقة</p></div></td></tr>
              ) : filtered.map(dept => (
                <tr key={dept._id} className="h-14 hover:bg-neutral-50/60 border-b border-[#E4E2DC]/60 last:border-0 transition-colors">
                  <td className="px-4">
                    <p className="text-sm font-medium text-neutral-800">{dept.nameAr}</p>
                    <p className="text-xs text-neutral-400 font-mono" dir="ltr">{dept.nameEn}</p>
                  </td>
                  <td className="px-4 text-xs text-neutral-600 max-w-[160px] truncate">{dept.court.nameAr}</td>
                  <td className="px-4 text-sm text-neutral-600">{dept.court.governorate.nameAr}</td>
                  <td className="px-4">
                    {dept.specialization
                      ? <span className="inline-flex px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium">{dept.specialization}</span>
                      : <span className="text-neutral-300 text-sm">—</span>}
                  </td>
                  <td className="px-4">
                    <div className="flex items-center gap-2">
                      <InlineToggle active={dept.isActive} onToggle={() => handleToggle(dept)} />
                      <ActiveBadge active={dept.isActive} />
                    </div>
                  </td>
                  <td className="px-4">
                    <ActionDropdown items={[
                      { label: "تعديل", icon: Pencil, onClick: () => setDialog({ mode: "edit", dept }) },
                      { label: "حذف", icon: Trash2, onClick: () => setDialog({ mode: "delete", dept }), danger: true },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(dialog?.mode === "create" || dialog?.mode === "edit") && (
        <DeptDialog mode={dialog.mode} dept={dialog.dept} onClose={() => setDialog(null)} simError={simError} onSaved={() => setDepts(ds => ds)} />
      )}
      {dialog?.mode === "delete" && dialog.dept && (
        <DialogShell open onClose={() => setDialog(null)} title="حذف القسم" danger>
          <div className="p-5"><p className="text-sm text-neutral-600">هل أنت متأكد من حذف قسم <strong>{dialog.dept.nameAr}</strong>؟</p></div>
          <DialogFooter onClose={() => setDialog(null)} onConfirm={() => { setDepts(ds => ds.filter(d => d._id !== dialog.dept!._id)); toast.success("تم حذف القسم"); setDialog(null); }} loading={false} confirmLabel="حذف" danger />
        </DialogShell>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// DEV CONTROLS
// ─────────────────────────────────────────────
function DevControls({ simError, onToggle }: { simError: boolean; onToggle: () => void }) {
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl shadow-2xl p-4 w-52 border border-white/10 font-mono">
      <p className="text-[#C9A84C] font-semibold mb-3 text-[11px] uppercase tracking-widest">⚙ Dev Controls</p>
      <label className="flex items-center justify-between cursor-pointer">
        <span className="text-white/70 text-[11px]">Mutation Error</span>
        <button onClick={onToggle} className={`w-9 h-5 rounded-full relative transition-colors ${simError ? "bg-red-500" : "bg-white/20"}`}>
          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${simError ? "left-4" : "left-0.5"}`} />
        </button>
      </label>
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE (DEFAULT EXPORT)
// ─────────────────────────────────────────────
type TabId = "governorates" | "courts" | "departments";
const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; count: number }[] = [
  { id: "governorates", label: "المحافظات",  icon: MapPin,    count: MOCK_GOVERNORATES.length },
  { id: "courts",       label: "المحاكم",    icon: Landmark,  count: MOCK_COURTS.length },
  { id: "departments",  label: "الأقسام",    icon: BookOpen,  count: MOCK_DEPARTMENTS.length },
];

export default function CourtsGovernoratesPage() {
  const [activeTab, setActiveTab] = useState<TabId>("governorates");
  const [simError, setSimError] = useState(false);

  const tabTitles: Record<TabId, string> = {
    governorates: "المحافظات",
    courts:       "المحاكم",
    departments:  "الأقسام",
  };

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      <Sidebar activeNav="courts" />
      <TopBar breadcrumb="المحافظات والمحاكم" />
      <ToastContainer />

      <main className="min-h-screen pt-14" style={{ marginRight: 260 }}>
        <div className="px-8 py-6">
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="text-[22px] font-bold text-[#0F2544]">المحافظات والمحاكم والأقسام</h1>
            <p className="text-sm text-neutral-500 mt-1">إدارة البنية التحتية القضائية للمنظومة</p>
          </div>

          {/* Summary pills */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: "المحافظات", count: MOCK_GOVERNORATES.length, active: MOCK_GOVERNORATES.filter(g => g.isActive).length, icon: MapPin },
              { label: "المحاكم",   count: MOCK_COURTS.length, active: MOCK_COURTS.filter(c => c.isActive).length, icon: Landmark },
              { label: "الأقسام",   count: MOCK_DEPARTMENTS.length, active: MOCK_DEPARTMENTS.filter(d => d.isActive).length, icon: BookOpen },
            ].map(item => (
              <div key={item.label} className="bg-white rounded-lg border border-[#E4E2DC] shadow-sm p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-4 h-4 text-[#0F2544]" />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">{item.label}</p>
                  <p className="text-xl font-bold text-[#0F2544]">{item.count}</p>
                  <p className="text-xs text-green-600">{item.active} مفعّل</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
            {/* Tab Bar */}
            <div className="flex border-b border-[#E4E2DC]">
              {TABS.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.id ? "border-[#0F2544] text-[#0F2544] bg-neutral-50/50" : "border-transparent text-neutral-500 hover:text-neutral-700"}`}>
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${activeTab === tab.id ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-500"}`}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-6">
              {activeTab === "governorates" && <GovernoratesTab simError={simError} />}
              {activeTab === "courts"       && <CourtsTab simError={simError} />}
              {activeTab === "departments"  && <DepartmentsTab simError={simError} />}
            </div>
          </div>
        </div>
      </main>

      <DevControls simError={simError} onToggle={() => setSimError(s => !s)} />
    </div>
  );
}
