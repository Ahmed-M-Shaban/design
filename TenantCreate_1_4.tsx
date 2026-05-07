"use client";

import React, { useReducer, useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft,
  CheckCircle2, XCircle, AlertCircle, Loader2, ArrowRight,
  Users, Briefcase, HardDrive, Check, Info,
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
        <div key={t.id} className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm min-w-[260px] max-w-sm bg-white ${t.type === "success" ? "border-green-200" : "border-red-200"}`}>
          <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${t.type === "success" ? "bg-green-500" : "bg-red-500"}`} />
          <div><p className="font-semibold text-neutral-800">{t.title}</p>{t.description && <p className="text-neutral-500 text-xs mt-0.5">{t.description}</p>}</div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 1. TYPES + ZOD-LIKE VALIDATION
// ─────────────────────────────────────────────
export type BillingCycle = "monthly" | "annual";
export type WizardStep = 1 | 2 | 3;

export interface IGovernorate { _id: string; nameAr: string; nameEn: string; code: string; }
export interface ISubscriptionPlan {
  _id: string; name: string; nameAr: string;
  monthlyPrice: number; annualPrice: number;
  maxUsers: number; maxActiveCases: number; maxStorageMb: number;
  features: string[];
}

export interface FirmInfoFields {
  firmNameAr: string; firmName: string; slug: string;
  phone: string; address: string; governorateId: string;
}
export interface AdminInfoFields {
  adminName: string; adminEmail: string; adminPhone: string;
}
export interface PlanInfoFields {
  planId: string; billingCycle: BillingCycle;
}

type Step1Errors = Partial<Record<keyof FirmInfoFields, string>>;
type Step2Errors = Partial<Record<keyof AdminInfoFields, string>>;
type Step3Errors = Partial<Record<keyof PlanInfoFields, string>>;

// ─────────────────────────────────────────────
// VALIDATION
// ─────────────────────────────────────────────
function validateStep1(f: FirmInfoFields): Step1Errors {
  const e: Step1Errors = {};
  if (f.firmNameAr.trim().length < 3)  e.firmNameAr = "الاسم العربي مطلوب (٣ أحرف على الأقل)";
  if (f.firmName.trim().length < 2)    e.firmName   = "الاسم الإنجليزي مطلوب";
  if (!f.slug.match(/^[a-z0-9-]{2,}$/)) e.slug = "أحرف إنجليزية صغيرة وأرقام وشرطات فقط";
  if (!f.phone.match(/^\+20[0-9]{10}$/)) e.phone = "مثال: +201012345678";
  if (!f.governorateId)                e.governorateId = "يرجى اختيار المحافظة";
  return e;
}
function validateStep2(f: AdminInfoFields, emailTaken: boolean): Step2Errors {
  const e: Step2Errors = {};
  if (f.adminName.trim().length < 3)       e.adminName  = "الاسم الكامل مطلوب";
  if (!f.adminEmail.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.adminEmail = "بريد إلكتروني غير صالح";
  else if (emailTaken)                      e.adminEmail = "هذا البريد الإلكتروني مستخدم بالفعل";
  if (!f.adminPhone.match(/^\+20[0-9]{10}$/)) e.adminPhone = "مثال: +201012345678";
  return e;
}
function validateStep3(f: PlanInfoFields): Step3Errors {
  const e: Step3Errors = {};
  if (!f.planId) e.planId = "يرجى اختيار خطة الاشتراك";
  return e;
}

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const MOCK_GOVERNORATES: IGovernorate[] = [
  { _id: "g1", nameAr: "القاهرة",     nameEn: "Cairo",       code: "CAI" },
  { _id: "g2", nameAr: "الجيزة",      nameEn: "Giza",        code: "GIZ" },
  { _id: "g3", nameAr: "الإسكندرية",  nameEn: "Alexandria",  code: "ALX" },
  { _id: "g4", nameAr: "الدقهلية",    nameEn: "Dakahlia",    code: "DAK" },
  { _id: "g5", nameAr: "البحيرة",     nameEn: "Beheira",     code: "BEH" },
  { _id: "g6", nameAr: "الشرقية",     nameEn: "Sharqia",     code: "SHA" },
  { _id: "g7", nameAr: "المنوفية",    nameEn: "Monufia",     code: "MON" },
  { _id: "g8", nameAr: "سوهاج",       nameEn: "Sohag",       code: "SOH" },
];

const MOCK_PLANS: ISubscriptionPlan[] = [
  {
    _id: "plan_1", name: "Basic", nameAr: "الأساسية",
    monthlyPrice: 299, annualPrice: 2990,
    maxUsers: 3, maxActiveCases: 30, maxStorageMb: 512,
    features: ["إدارة القضايا الأساسية", "إدارة العملاء", "تقويم الجلسات", "دعم بالبريد الإلكتروني"],
  },
  {
    _id: "plan_2", name: "Professional", nameAr: "الاحترافية",
    monthlyPrice: 699, annualPrice: 6990,
    maxUsers: 10, maxActiveCases: 150, maxStorageMb: 2048,
    features: ["كل ميزات الأساسية", "إدارة مالية متقدمة", "إشعارات واتساب", "تقارير مفصلة", "دعم ذو أولوية"],
  },
  {
    _id: "plan_3", name: "Enterprise", nameAr: "المؤسسية",
    monthlyPrice: 1499, annualPrice: 14990,
    maxUsers: -1, maxActiveCases: -1, maxStorageMb: 10240,
    features: ["مستخدمون غير محدودون", "قضايا غير محدودة", "تخزين ١٠ جيجابايت", "دعم بايموب", "مدير حساب مخصص", "دعم ٢٤/٧"],
  },
];

// ─────────────────────────────────────────────
// 3. MOCK HOOKS
// ─────────────────────────────────────────────
function useCreateTenantMutation(simError: boolean) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback((payload: FirmInfoFields & AdminInfoFields & PlanInfoFields) => ({
    unwrap: () => new Promise<{ _id: string }>((res, rej) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        if (simError) rej({ data: { message: "حدث خطأ في الاتصال بالخادم." } });
        else res({ _id: "new-tenant-id" });
      }, 1500);
    }),
  }), [simError]);
  return [mutate, { isLoading }] as const;
}

// ─────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────
function slugify(str: string): string {
  return str.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-");
}
function formatCurrency(n: number): string {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
}
function formatMb(mb: number): string {
  if (mb < 0) return "غير محدود";
  if (mb >= 1024) return `${(mb / 1024).toFixed(0)} جيجابايت`;
  return `${mb} ميجابايت`;
}
function formatLimit(n: number): string { return n < 0 ? "غير محدود" : String(n); }

// ─────────────────────────────────────────────
// 5. SIDEBAR + TOPBAR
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
        <span className="text-neutral-400 cursor-pointer hover:text-[#0F2544]">إدارة المستأجرين</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-[#0F2544] font-medium">إضافة مستأجر جديد</span>
      </div>
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-md hover:bg-neutral-100">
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
// 6. STEP INDICATOR
// ─────────────────────────────────────────────
const STEPS = [
  { num: 1 as WizardStep, title: "بيانات المكتب",    sub: "الاسم والعنوان والتواصل" },
  { num: 2 as WizardStep, title: "بيانات المسؤول",   sub: "حساب مدير المكتب" },
  { num: 3 as WizardStep, title: "خطة الاشتراك",     sub: "اختيار الباقة والدفع" },
];

function StepIndicator({ current }: { current: WizardStep }) {
  const pct = ((current - 1) / 2) * 100;
  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-6 sticky top-20">
      <p className="text-sm font-semibold text-neutral-700 mb-6">خطوات الإنشاء</p>
      <div className="space-y-0">
        {STEPS.map((step, idx) => {
          const done    = current > step.num;
          const active  = current === step.num;
          const pending = current < step.num;
          return (
            <div key={step.num} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold transition-colors ${done ? "bg-[#1A7F5A] text-white" : active ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-400"}`}>
                  {done ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                </div>
                {idx < 2 && <div className={`w-0.5 h-10 mt-1 transition-colors ${done ? "bg-[#1A7F5A]/40" : "bg-neutral-200"}`} />}
              </div>
              <div className={`pb-10 pt-1 ${idx === 2 ? "pb-0" : ""}`}>
                <p className={`text-sm font-semibold leading-tight ${done ? "text-[#1A7F5A]" : active ? "text-[#0F2544]" : "text-neutral-400"}`}>{step.title}</p>
                <p className={`text-xs mt-0.5 ${active ? "text-neutral-500" : "text-neutral-400"}`}>{step.sub}</p>
              </div>
            </div>
          );
        })}
      </div>
      {/* Progress */}
      <div className="mt-6 pt-5 border-t border-[#E4E2DC]">
        <p className="text-xs text-neutral-500 mb-2">الخطوة {current} من ٣</p>
        <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
          <div className="h-full bg-[#C9A84C] rounded-full transition-all duration-500" style={{ width: `${pct + 34}%` }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 7. FORM FIELD COMPONENTS
// ─────────────────────────────────────────────
interface InputFieldProps {
  label: string; value: string; onChange: (v: string) => void;
  error?: string; placeholder?: string; type?: string;
  dir?: "ltr" | "rtl"; required?: boolean; hint?: React.ReactNode;
}
function InputField({ label, value, onChange, error, placeholder, type = "text", dir, required, hint }: InputFieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">
        {label}{required && <span className="text-red-500 mr-0.5">*</span>}
      </label>
      <input
        type={type} value={value} dir={dir}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 transition-colors ${error ? "border-red-400 bg-red-50/50" : "border-[#E4E2DC] bg-white"}`}
      />
      {hint && <div className="mt-1">{hint}</div>}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />{error}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 8. STEP 1
// ─────────────────────────────────────────────
interface Step1Props {
  fields: FirmInfoFields; errors: Step1Errors;
  onChange: (f: Partial<FirmInfoFields>) => void;
  onNext: () => void; slugTaken: boolean;
}
function Step1FirmInfo({ fields, errors, onChange, onNext, slugTaken }: Step1Props) {
  // Auto-slug from English name
  const handleFirmName = (v: string) => {
    onChange({ firmName: v, slug: slugify(v) });
  };

  const slugOk = fields.slug.length > 1 && !slugTaken && !errors.slug;
  const slugBad = slugTaken || (!!errors.slug && fields.slug.length > 0);

  return (
    <div>
      <div className="flex items-center gap-2.5 mb-6 pb-5 border-b border-[#E4E2DC]">
        <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <Building2 className="w-5 h-5 text-[#0F2544]" />
        </div>
        <div>
          <h2 className="text-[17px] font-semibold text-[#0F2544]">معلومات مكتب المحاماة</h2>
          <p className="text-xs text-neutral-500">أدخل البيانات الرسمية للمكتب</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <InputField label="الاسم العربي للمكتب" value={fields.firmNameAr} onChange={v => onChange({ firmNameAr: v })} error={errors.firmNameAr} placeholder="مكتب العدل للمحاماة والاستشارات" required />
        <InputField label="الاسم الإنجليزي للمكتب" value={fields.firmName} onChange={handleFirmName} error={errors.firmName} placeholder="Al-Adl Law Firm" required />

        {/* Slug field */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            المعرف الفريد (Slug)<span className="text-red-500 mr-0.5">*</span>
          </label>
          <input
            value={fields.slug} dir="ltr"
            onChange={e => onChange({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
            placeholder="al-adl-law"
            className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 font-mono ${errors.slug || slugTaken ? "border-red-400 bg-red-50/50" : "border-[#E4E2DC] bg-white"}`}
          />
          {/* Live preview + availability */}
          {fields.slug.length > 1 && (
            <div className="flex items-center gap-1.5 mt-1.5">
              {slugOk && <CheckCircle2 className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />}
              {slugBad && <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />}
              <span className={`text-xs ${slugOk ? "text-green-600" : slugBad ? "text-red-600" : "text-neutral-500"}`}>
                {slugBad ? "هذا المعرف مستخدم بالفعل" : `رابطك: app.lms.eg/${fields.slug}`}
              </span>
            </div>
          )}
          {errors.slug && !slugTaken && (
            <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><AlertCircle className="w-3 h-3" />{errors.slug}</p>
          )}
        </div>

        {/* Governorate */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            المحافظة<span className="text-red-500 mr-0.5">*</span>
          </label>
          <select
            value={fields.governorateId}
            onChange={e => onChange({ governorateId: e.target.value })}
            className={`w-full h-10 px-3 rounded-md border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${errors.governorateId ? "border-red-400" : "border-[#E4E2DC]"}`}
          >
            <option value="">اختر المحافظة</option>
            {MOCK_GOVERNORATES.map(g => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
          </select>
          {errors.governorateId && <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><AlertCircle className="w-3 h-3" />{errors.governorateId}</p>}
        </div>

        <InputField label="رقم الهاتف" value={fields.phone} onChange={v => onChange({ phone: v })} error={errors.phone} placeholder="+201012345678" dir="ltr" required />
        <div /> {/* spacer */}

        {/* Address full-width */}
        <div className="col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">العنوان التفصيلي <span className="text-neutral-400">(اختياري)</span></label>
          <textarea
            value={fields.address}
            onChange={e => onChange({ address: e.target.value })}
            placeholder="١٢ شارع القصر العيني، وسط البلد، القاهرة"
            rows={2}
            className="w-full px-3 py-2 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none"
          />
        </div>
      </div>

      <div className="flex justify-end mt-8 pt-5 border-t border-[#E4E2DC]">
        <button onClick={onNext} className="h-9 px-6 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2 transition-colors">
          التالي
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 9. STEP 2
// ─────────────────────────────────────────────
interface Step2Props {
  fields: AdminInfoFields; errors: Step2Errors;
  onChange: (f: Partial<AdminInfoFields>) => void;
  onNext: () => void; onBack: () => void;
}
function Step2AdminInfo({ fields, errors, onChange, onNext, onBack }: Step2Props) {
  return (
    <div>
      <div className="flex items-center gap-2.5 mb-6 pb-5 border-b border-[#E4E2DC]">
        <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <CircleUser className="w-5 h-5 text-[#0F2544]" />
        </div>
        <div>
          <h2 className="text-[17px] font-semibold text-[#0F2544]">حساب مدير المكتب</h2>
          <p className="text-xs text-neutral-500">سيحصل المدير على دعوة لإنشاء كلمة مروره</p>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-2.5 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 mb-6">
        <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700 leading-relaxed">سيتم إرسال بريد إلكتروني لهذا المسؤول بدعوة لإنشاء كلمة مرور الحساب وتفعيل الاشتراك.</p>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="col-span-2">
          <InputField label="الاسم الكامل للمسؤول" value={fields.adminName} onChange={v => onChange({ adminName: v })} error={errors.adminName} placeholder="محمد أحمد العدل" required />
        </div>
        <InputField label="البريد الإلكتروني" value={fields.adminEmail} onChange={v => onChange({ adminEmail: v })} error={errors.adminEmail} placeholder="admin@firm.eg" type="email" required />
        <InputField label="رقم هاتف المسؤول" value={fields.adminPhone} onChange={v => onChange({ adminPhone: v })} error={errors.adminPhone} placeholder="+201012345678" dir="ltr" required />
      </div>

      <div className="flex items-center justify-between mt-8 pt-5 border-t border-[#E4E2DC]">
        <button onClick={onBack} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">رجوع</button>
        <button onClick={onNext} className="h-9 px-6 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] flex items-center gap-2 transition-colors">
          التالي
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. PLAN CARD
// ─────────────────────────────────────────────
interface PlanCardProps {
  plan: ISubscriptionPlan; isSelected: boolean;
  billingCycle: BillingCycle; onSelect: () => void;
}
function PlanCard({ plan, isSelected, billingCycle, onSelect }: PlanCardProps) {
  const price  = billingCycle === "annual" ? plan.annualPrice / 12 : plan.monthlyPrice;
  const isPopular    = plan._id === "plan_2";
  const isEnterprise = plan._id === "plan_3";

  return (
    <div
      onClick={onSelect}
      className={`relative rounded-xl border-2 p-5 cursor-pointer transition-all flex flex-col ${isSelected ? "border-[#0F2544] bg-[#0F2544]/[0.04] shadow-md" : "border-[#E4E2DC] bg-white hover:border-[#0F2544]/30 hover:shadow-sm"}`}
    >
      {/* Badge */}
      {isPopular && (
        <span className="absolute -top-3 right-4 bg-[#C9A84C] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">الأكثر شيوعاً</span>
      )}
      {isEnterprise && (
        <span className="absolute -top-3 right-4 bg-[#0F2544] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">للمكاتب الكبيرة</span>
      )}

      <div className="mb-3">
        <p className="font-bold text-neutral-800 text-base">{plan.nameAr}</p>
        {billingCycle === "annual" && (
          <p className="text-[11px] text-neutral-400 line-through font-mono">{plan.monthlyPrice} ج.م/شهر</p>
        )}
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-2xl font-bold text-[#0F2544]">{Math.round(price)}</span>
          <span className="text-xs text-neutral-500">ج.م / شهر</span>
        </div>
        {billingCycle === "annual" && (
          <p className="text-[11px] text-green-600 font-medium mt-0.5">يُدفع سنوياً: {plan.annualPrice} ج.م</p>
        )}
      </div>

      {/* Limits */}
      <div className="flex items-center gap-3 text-xs text-neutral-500 py-3 border-t border-b border-[#E4E2DC] mb-3">
        <div className="flex items-center gap-1"><Users className="w-3 h-3" /> {formatLimit(plan.maxUsers)} مستخدم</div>
        <div className="flex items-center gap-1"><Briefcase className="w-3 h-3" /> {formatLimit(plan.maxActiveCases)} قضية</div>
        <div className="flex items-center gap-1"><HardDrive className="w-3 h-3" /> {formatMb(plan.maxStorageMb)}</div>
      </div>

      {/* Features */}
      <ul className="space-y-1.5 flex-1 mb-4">
        {plan.features.map((f, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-neutral-600">
            <Check className="w-3.5 h-3.5 text-[#1A7F5A] flex-shrink-0 mt-0.5" />
            {f}
          </li>
        ))}
      </ul>

      <button
        onClick={e => { e.stopPropagation(); onSelect(); }}
        className={`w-full h-9 rounded-md text-sm font-medium transition-colors ${isSelected ? "bg-[#0F2544] text-white" : "border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5"}`}
      >
        {isSelected ? "✓ تم الاختيار" : "اختيار هذه الخطة"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────
// 11. REVIEW SUMMARY
// ─────────────────────────────────────────────
interface ReviewSummaryProps {
  firmInfo: FirmInfoFields; adminInfo: AdminInfoFields;
  planInfo: PlanInfoFields;
}
function ReviewSummary({ firmInfo, adminInfo, planInfo }: ReviewSummaryProps) {
  const plan = MOCK_PLANS.find(p => p._id === planInfo.planId);
  if (!plan) return null;
  const price = planInfo.billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice;
  const today = new Date().toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <div className="bg-neutral-50 rounded-xl border border-[#E4E2DC] p-5 mt-5">
      <p className="text-sm font-semibold text-[#0F2544] mb-3">ملخص الطلب</p>
      <div className="space-y-2">
        {[
          { label: "اسم المكتب",       val: firmInfo.firmNameAr || "—" },
          { label: "المعرف الفريد",    val: firmInfo.slug || "—", mono: true },
          { label: "البريد الإلكتروني", val: adminInfo.adminEmail || "—", mono: true },
          { label: "الخطة المختارة",   val: plan.nameAr },
          { label: "دورة الفوترة",     val: planInfo.billingCycle === "annual" ? "سنوي" : "شهري" },
          { label: "المبلغ الإجمالي",  val: formatCurrency(price), bold: true },
          { label: "تاريخ أول اشتراك", val: today, mono: true },
        ].map((row, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-neutral-500">{row.label}</span>
            <span className={`${row.mono ? "font-mono text-xs" : ""} ${row.bold ? "font-bold text-[#0F2544]" : "text-neutral-700"}`}>{row.val}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-neutral-400 mt-3 pt-3 border-t border-[#E4E2DC]">
        ستبدأ الخطة فور إنشاء الحساب — يمكن تغييرها لاحقاً من صفحة المستأجر.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────
// 12. STEP 3
// ─────────────────────────────────────────────
interface Step3Props {
  fields: PlanInfoFields; errors: Step3Errors;
  onChange: (f: Partial<PlanInfoFields>) => void;
  onBack: () => void; onSubmit: () => void; isSubmitting: boolean;
  firmInfo: FirmInfoFields; adminInfo: AdminInfoFields;
}
function Step3PlanSelection({ fields, errors, onChange, onBack, onSubmit, isSubmitting, firmInfo, adminInfo }: Step3Props) {
  return (
    <div>
      <div className="flex items-center gap-2.5 mb-6 pb-5 border-b border-[#E4E2DC]">
        <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center">
          <CreditCard className="w-5 h-5 text-[#0F2544]" />
        </div>
        <div>
          <h2 className="text-[17px] font-semibold text-[#0F2544]">اختيار خطة الاشتراك</h2>
          <p className="text-xs text-neutral-500">اختر الباقة المناسبة للمكتب</p>
        </div>
      </div>

      {/* Billing Toggle */}
      <div className="flex items-center gap-2 mb-6">
        <span className="text-sm text-neutral-600">دورة الفوترة:</span>
        <div className="flex bg-neutral-100 rounded-lg p-0.5 gap-0.5">
          {(["monthly", "annual"] as BillingCycle[]).map(cycle => (
            <button key={cycle} onClick={() => onChange({ billingCycle: cycle })}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${fields.billingCycle === cycle ? "bg-white shadow text-[#0F2544]" : "text-neutral-500 hover:text-neutral-700"}`}>
              {cycle === "monthly" ? "شهري" : "سنوي (وفر ١٧٪)"}
            </button>
          ))}
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-3 gap-4 pt-4">
        {MOCK_PLANS.map(plan => (
          <PlanCard
            key={plan._id} plan={plan}
            isSelected={fields.planId === plan._id}
            billingCycle={fields.billingCycle}
            onSelect={() => onChange({ planId: plan._id })}
          />
        ))}
      </div>

      {errors.planId && (
        <p className="flex items-center gap-1 text-xs text-red-600 mt-3"><AlertCircle className="w-3 h-3" />{errors.planId}</p>
      )}

      {/* Review summary */}
      {fields.planId && (
        <ReviewSummary firmInfo={firmInfo} adminInfo={adminInfo} planInfo={fields} />
      )}

      <div className="flex items-center justify-between mt-8 pt-5 border-t border-[#E4E2DC]">
        <button onClick={onBack} disabled={isSubmitting} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 disabled:opacity-50 transition-colors">رجوع</button>
        <button onClick={onSubmit} disabled={isSubmitting}
          className="h-9 px-6 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-60 flex items-center gap-2 transition-colors">
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {isSubmitting ? "جاري الإنشاء..." : "إنشاء المستأجر"}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 13. SUCCESS PANEL
// ─────────────────────────────────────────────
interface SuccessPanelProps {
  firmInfo: FirmInfoFields; adminInfo: AdminInfoFields; planInfo: PlanInfoFields;
  onAddAnother: () => void;
}
function SuccessPanel({ firmInfo, adminInfo, planInfo, onAddAnother }: SuccessPanelProps) {
  const plan = MOCK_PLANS.find(p => p._id === planInfo.planId);
  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-10 text-center">
      <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
        <CheckCircle2 className="w-10 h-10 text-[#1A7F5A]" />
      </div>
      <h2 className="text-[22px] font-bold text-[#0F2544] mb-1">تم إنشاء المستأجر بنجاح!</h2>
      <p className="text-sm text-neutral-500 mb-6">تم تسجيل مكتب المحاماة وإرسال بريد الترحيب</p>

      {/* Summary card */}
      <div className="bg-neutral-50 rounded-xl border border-[#E4E2DC] p-5 text-right max-w-md mx-auto mb-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-[#0F2544] flex items-center justify-center">
            <span className="text-white text-sm font-bold">
              {firmInfo.firmNameAr.trim().split(" ").slice(0, 2).map(w => w[0]).join("")}
            </span>
          </div>
          <div>
            <p className="font-bold text-neutral-800">{firmInfo.firmNameAr}</p>
            <code className="text-xs font-mono bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-500">{firmInfo.slug}</code>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-neutral-500">المسؤول</span><span className="text-neutral-700">{adminInfo.adminName}</span></div>
          <div className="flex justify-between"><span className="text-neutral-500">البريد الإلكتروني</span><span className="text-neutral-700 font-mono text-xs">{adminInfo.adminEmail}</span></div>
          <div className="flex justify-between"><span className="text-neutral-500">الخطة</span><span className="text-neutral-700">{plan?.nameAr ?? "—"}</span></div>
          <div className="flex justify-between"><span className="text-neutral-500">الفوترة</span><span className="text-neutral-700">{planInfo.billingCycle === "annual" ? "سنوي" : "شهري"}</span></div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2 max-w-sm mx-auto mb-6">
        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
        تم إرسال بريد الترحيب والدعوة إلى {adminInfo.adminEmail}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button onClick={onAddAnother} className="h-9 px-5 rounded-md border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">
          إضافة مستأجر آخر
        </button>
        <button className="h-9 px-5 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors flex items-center gap-2">
          عرض صفحة المستأجر
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 14. WIZARD STATE REDUCER
// ─────────────────────────────────────────────
interface WizardState {
  step: WizardStep;
  succeeded: boolean;
  firmInfo: FirmInfoFields;
  adminInfo: AdminInfoFields;
  planInfo: PlanInfoFields;
  step1Errors: Step1Errors;
  step2Errors: Step2Errors;
  step3Errors: Step3Errors;
}

const defaultWizardState: WizardState = {
  step: 1, succeeded: false,
  firmInfo:  { firmNameAr: "", firmName: "", slug: "", phone: "", address: "", governorateId: "" },
  adminInfo: { adminName: "", adminEmail: "", adminPhone: "" },
  planInfo:  { planId: "", billingCycle: "monthly" },
  step1Errors: {}, step2Errors: {}, step3Errors: {},
};

type WizardAction =
  | { type: "SET_FIRM";  payload: Partial<FirmInfoFields> }
  | { type: "SET_ADMIN"; payload: Partial<AdminInfoFields> }
  | { type: "SET_PLAN";  payload: Partial<PlanInfoFields> }
  | { type: "SET_STEP1_ERRORS"; errors: Step1Errors }
  | { type: "SET_STEP2_ERRORS"; errors: Step2Errors }
  | { type: "SET_STEP3_ERRORS"; errors: Step3Errors }
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SUCCEED" }
  | { type: "RESET" };

function wizardReducer(s: WizardState, a: WizardAction): WizardState {
  switch (a.type) {
    case "SET_FIRM":  return { ...s, firmInfo:  { ...s.firmInfo,  ...a.payload } };
    case "SET_ADMIN": return { ...s, adminInfo: { ...s.adminInfo, ...a.payload } };
    case "SET_PLAN":  return { ...s, planInfo:  { ...s.planInfo,  ...a.payload } };
    case "SET_STEP1_ERRORS": return { ...s, step1Errors: a.errors };
    case "SET_STEP2_ERRORS": return { ...s, step2Errors: a.errors };
    case "SET_STEP3_ERRORS": return { ...s, step3Errors: a.errors };
    case "NEXT": return { ...s, step: (Math.min(s.step + 1, 3)) as WizardStep };
    case "BACK": return { ...s, step: (Math.max(s.step - 1, 1)) as WizardStep };
    case "SUCCEED": return { ...s, succeeded: true };
    case "RESET": return defaultWizardState;
  }
}

// ─────────────────────────────────────────────
// 15. DEV CONTROLS
// ─────────────────────────────────────────────
interface DevState { slugTaken: boolean; emailTaken: boolean; simError: boolean; }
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
    <div className="fixed bottom-4 left-4 z-50 bg-[#071829] text-white rounded-xl shadow-2xl p-4 w-58 border border-white/10 font-mono">
      <p className="text-[#C9A84C] font-semibold mb-3 text-[11px] uppercase tracking-widest">⚙ Dev Controls</p>
      <T label="Slug Taken"       on={state.slugTaken}  toggle={() => onChange({ slugTaken:  !state.slugTaken })}  />
      <T label="Email Taken"      on={state.emailTaken} toggle={() => onChange({ emailTaken: !state.emailTaken })} color="bg-orange-500" />
      <T label="Submit Error"     on={state.simError}   toggle={() => onChange({ simError:   !state.simError })}   color="bg-red-500" />
    </div>
  );
}

// ─────────────────────────────────────────────
// 16. PAGE (DEFAULT EXPORT)
// ─────────────────────────────────────────────
export default function TenantCreatePage() {
  const [dev, setDev] = useState<DevState>({ slugTaken: false, emailTaken: false, simError: false });
  const [wiz, dispatch] = useReducer(wizardReducer, defaultWizardState);
  const [createTenant, { isLoading: isSubmitting }] = useCreateTenantMutation(dev.simError);

  const handleStep1Next = () => {
    const errs = validateStep1(wiz.firmInfo);
    if (dev.slugTaken) errs.slug = "مستخدم";        // trigger taken state
    dispatch({ type: "SET_STEP1_ERRORS", errors: errs });
    const hasSlugIssue = dev.slugTaken && !errs.firmNameAr && !errs.firmName && !errs.phone && !errs.governorateId && !errs.slug;
    if (Object.keys(errs).length === 0 && !dev.slugTaken) dispatch({ type: "NEXT" });
  };

  const handleStep2Next = () => {
    const errs = validateStep2(wiz.adminInfo, dev.emailTaken);
    dispatch({ type: "SET_STEP2_ERRORS", errors: errs });
    if (Object.keys(errs).length === 0) dispatch({ type: "NEXT" });
  };

  const handleStep3Submit = async () => {
    const errs = validateStep3(wiz.planInfo);
    dispatch({ type: "SET_STEP3_ERRORS", errors: errs });
    if (Object.keys(errs).length > 0) return;
    try {
      await createTenant({ ...wiz.firmInfo, ...wiz.adminInfo, ...wiz.planInfo }).unwrap();
      toast.success("تم إنشاء المستأجر بنجاح");
      dispatch({ type: "SUCCEED" });
    } catch (error) {
      const message = (error as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      toast.error("فشل الإنشاء", { description: message });
    }
  };

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      <Sidebar activeNav="tenants" />
      <TopBar />
      <ToastContainer />

      <main className="min-h-screen pt-14" style={{ marginRight: 260 }}>
        <div className="px-8 py-6">
          {/* Page header */}
          <div className="mb-6">
            <h1 className="text-[22px] font-bold text-[#0F2544]">إضافة مستأجر جديد</h1>
            <p className="text-sm text-neutral-500 mt-1">إنشاء حساب مكتب محاماة جديد في المنظومة</p>
          </div>

          {/* SUCCESS STATE */}
          {wiz.succeeded ? (
            <SuccessPanel
              firmInfo={wiz.firmInfo} adminInfo={wiz.adminInfo} planInfo={wiz.planInfo}
              onAddAnother={() => dispatch({ type: "RESET" })}
            />
          ) : (
            <div className="flex gap-6 items-start">
              {/* LEFT: Step Indicator */}
              <div className="w-64 flex-shrink-0">
                <StepIndicator current={wiz.step} />
              </div>

              {/* RIGHT: Form Card */}
              <div className="flex-1 bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-8">
                {wiz.step === 1 && (
                  <Step1FirmInfo
                    fields={wiz.firmInfo}
                    errors={wiz.step1Errors}
                    onChange={p => dispatch({ type: "SET_FIRM", payload: p })}
                    onNext={handleStep1Next}
                    slugTaken={dev.slugTaken && wiz.firmInfo.slug.length > 1}
                  />
                )}
                {wiz.step === 2 && (
                  <Step2AdminInfo
                    fields={wiz.adminInfo}
                    errors={wiz.step2Errors}
                    onChange={p => dispatch({ type: "SET_ADMIN", payload: p })}
                    onNext={handleStep2Next}
                    onBack={() => dispatch({ type: "BACK" })}
                  />
                )}
                {wiz.step === 3 && (
                  <Step3PlanSelection
                    fields={wiz.planInfo}
                    errors={wiz.step3Errors}
                    onChange={p => dispatch({ type: "SET_PLAN", payload: p })}
                    onBack={() => dispatch({ type: "BACK" })}
                    onSubmit={handleStep3Submit}
                    isSubmitting={isSubmitting}
                    firmInfo={wiz.firmInfo}
                    adminInfo={wiz.adminInfo}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <DevControls state={dev} onChange={p => setDev(s => ({ ...s, ...p }))} />
    </div>
  );
}
