"use client";

import React, { useReducer, useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, Building2, CreditCard, Scale, Settings2,
  CircleUser, LogOut, Bell, ChevronLeft,
  Globe, FlaskConical, BellRing, ShieldCheck, Puzzle,
  Eye, EyeOff, Copy, Mail, Loader2, AlertTriangle,
  CheckCircle2, XCircle, RefreshCw, Check,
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
    const h = (t: ToastItem) => { setToasts(p => [...p, t]); setTimeout(() => setToasts(p => p.filter(x => x.id !== t.id)), t.type === "error" ? 6000 : 4000); };
    _tl.push(h); return () => { const i = _tl.indexOf(h); if (i > -1) _tl.splice(i, 1); };
  }, []);
  return (
    <div className="fixed bottom-4 left-64 z-[100] space-y-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm min-w-[280px] max-w-sm bg-white ${t.type === "success" ? "border-green-200" : t.type === "error" ? "border-red-200" : "border-blue-200"}`}>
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
export type DefaultLanguage = "ar" | "en";

export interface ISystemSettings {
  platform: {
    platformName: string; platformNameAr: string;
    supportEmail: string; supportPhone: string;
    defaultLanguage: DefaultLanguage; defaultTimezone: string; defaultCurrency: string;
    maintenanceMode: boolean; maintenanceMessage: string;
  };
  trial: {
    trialDurationDays: number; defaultTrialPlanId: string;
    allowTrialExtension: boolean; maxTrialExtensionDays: number;
  };
  notifications: {
    emailNotificationsEnabled: boolean; senderEmail: string; senderName: string;
    whatsappEnabled: boolean; whatsappBusinessNumber: string;
    sessionReminderHours: number; subscriptionExpiryReminderDays: number;
  };
  security: {
    requireEmailVerification: boolean; require2FAForAdmins: boolean;
    sessionTimeoutMinutes: number; maxLoginAttempts: number;
    lockoutDurationMinutes: number; passwordMinLength: number;
    passwordRequireUppercase: boolean; passwordRequireNumbers: boolean; passwordRequireSpecial: boolean;
  };
  integrations: {
    paymobApiKey: string; paymobEnabled: boolean;
    cloudinaryCloudName: string; cloudinaryEnabled: boolean;
    whatsappApiToken: string;
  };
}

type SectionId = "platform" | "trial" | "notifications" | "security" | "integrations";

// ─────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────
const MOCK_SETTINGS: ISystemSettings = {
  platform: {
    platformName: "LMS — Lawyer Management System",
    platformNameAr: "منظومة إدارة المكاتب القانونية",
    supportEmail: "support@lms.eg",
    supportPhone: "+20222345678",
    defaultLanguage: "ar",
    defaultTimezone: "Africa/Cairo",
    defaultCurrency: "EGP",
    maintenanceMode: false,
    maintenanceMessage: "",
  },
  trial: {
    trialDurationDays: 14,
    defaultTrialPlanId: "plan_1",
    allowTrialExtension: true,
    maxTrialExtensionDays: 7,
  },
  notifications: {
    emailNotificationsEnabled: true,
    senderEmail: "noreply@lms.eg",
    senderName: "منظومة LMS",
    whatsappEnabled: false,
    whatsappBusinessNumber: "",
    sessionReminderHours: 24,
    subscriptionExpiryReminderDays: 7,
  },
  security: {
    requireEmailVerification: true,
    require2FAForAdmins: false,
    sessionTimeoutMinutes: 60,
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecial: true,
  },
  integrations: {
    paymobApiKey: "pk_live_••••••••••••••••3F9A",
    paymobEnabled: true,
    cloudinaryCloudName: "lms-egypt",
    cloudinaryEnabled: true,
    whatsappApiToken: "••••••••••••••••••••••",
  },
};

const MOCK_PLANS = [
  { _id: "plan_1", nameAr: "الأساسية" },
  { _id: "plan_2", nameAr: "الاحترافية" },
  { _id: "plan_3", nameAr: "المؤسسية" },
];

const TIMEZONES = ["Africa/Cairo", "Asia/Riyadh", "Asia/Dubai", "Europe/London", "UTC"];
const CURRENCIES = ["EGP", "USD", "EUR", "SAR", "AED"];

// ─────────────────────────────────────────────
// 3. SHELL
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
        <span className="text-neutral-400 hover:text-[#0F2544] cursor-pointer">الرئيسية</span>
        <ChevronLeft className="w-4 h-4 text-neutral-300" />
        <span className="text-[#0F2544] font-medium">إعدادات النظام</span>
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
// 4. SHARED FIELD COMPONENTS
// ─────────────────────────────────────────────
function Switch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button onClick={() => !disabled && onChange(!checked)} disabled={disabled}
      className={`relative inline-flex h-5 w-9 rounded-full transition-colors flex-shrink-0 ${checked ? "bg-[#1A7F5A]" : "bg-neutral-300"} ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}>
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${checked ? "left-4" : "left-0.5"}`} />
    </button>
  );
}

interface TextInputProps { label: string; value: string; onChange: (v: string) => void; error?: string; placeholder?: string; dir?: "ltr" | "rtl"; type?: string; disabled?: boolean; hint?: string; }
function TextInput({ label, value, onChange, error, placeholder, dir, type = "text", disabled, hint }: TextInputProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} dir={dir} disabled={disabled}
        className={`w-full h-10 px-3 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 transition-colors ${disabled ? "bg-neutral-50 text-neutral-400 cursor-not-allowed" : "bg-white"} ${error ? "border-red-400" : "border-[#E4E2DC]"}`} />
      {hint && <p className="text-xs text-neutral-400 mt-0.5">{hint}</p>}
      {error && <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

interface NumberInputProps { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; disabled?: boolean; suffix?: string; }
function NumberInput({ label, value, onChange, min = 0, max, disabled, suffix }: NumberInputProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}</label>
      <div className="flex items-center">
        <input type="number" value={value} onChange={e => onChange(Number(e.target.value))} min={min} max={max} disabled={disabled}
          className={`flex-1 h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${disabled ? "bg-neutral-50 text-neutral-400" : "bg-white"} ${suffix ? "rounded-l-none" : ""}`} />
        {suffix && <span className="h-10 px-3 flex items-center bg-neutral-50 border border-r-0 border-[#E4E2DC] rounded-r-md text-xs text-neutral-500 rounded-l-md">{suffix}</span>}
      </div>
    </div>
  );
}

interface SwitchRowProps { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; warning?: string; }
function SwitchRow({ label, description, checked, onChange, disabled, warning }: SwitchRowProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-[#E4E2DC]/60 last:border-0">
      <div className="flex-1 min-w-0 ml-4">
        <p className="text-sm font-medium text-neutral-700">{label}</p>
        {description && <p className="text-xs text-neutral-500 mt-0.5">{description}</p>}
        {warning && checked && <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{warning}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

interface SelectInputProps { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; disabled?: boolean; }
function SelectInput({ label, value, onChange, options, disabled }: SelectInputProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled}
        className={`w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// ─────────────────────────────────────────────
// 5. SECTION CARD SHELL
// ─────────────────────────────────────────────
interface SectionCardProps {
  id: SectionId; icon: React.ComponentType<{ className?: string }>; title: string; subtitle: string;
  hasUnsaved: boolean; saving: boolean; onSave: () => void; onCancel: () => void;
  children: React.ReactNode; saveLabel?: string;
}
function SectionCard({ id, icon: Icon, title, subtitle, hasUnsaved, saving, onSave, onCancel, children, saveLabel = "حفظ الإعدادات" }: SectionCardProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={sectionRef} id={id} className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden mb-6 scroll-mt-20">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-[#E4E2DC]">
        <div className="w-9 h-9 rounded-md bg-[#0F2544]/10 flex items-center justify-center flex-shrink-0">
          <Icon className="w-4 h-4 text-[#0F2544]" />
        </div>
        <div className="flex-1">
          <h2 className="text-[16px] font-semibold text-[#0F2544]">{title}</h2>
          <p className="text-xs text-neutral-500">{subtitle}</p>
        </div>
        {hasUnsaved && (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
            تغييرات غير محفوظة
          </span>
        )}
      </div>
      <div className="p-6">{children}</div>
      {hasUnsaved && (
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/50">
          <button onClick={onCancel} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء التغييرات</button>
          <button onClick={onSave} disabled={saving}
            className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-60 flex items-center gap-2 transition-colors">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? "جاري الحفظ..." : saveLabel}
          </button>
        </div>
      )}
    </div>
  );
}

function SubsectionHeader({ title }: { title: string }) {
  return <h3 className="text-sm font-semibold text-neutral-600 mb-4 uppercase tracking-wide">{title}</h3>;
}

// ─────────────────────────────────────────────
// 6. MAINTENANCE BANNER
// ─────────────────────────────────────────────
function MaintenanceBanner({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-3 bg-amber-50 border border-amber-300 rounded-lg px-5 py-3 mb-6">
      <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
      <div>
        <p className="text-sm font-semibold text-amber-800">المنظومة حالياً في وضع الصيانة</p>
        <p className="text-xs text-amber-700 mt-0.5">المستأجرون لا يستطيعون تسجيل الدخول حالياً.{message ? ` الرسالة: "${message}"` : ""}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 7. MASKED API KEY INPUT
// ─────────────────────────────────────────────
interface MaskedKeyProps { label: string; value: string; onChange: (v: string) => void; onTest: () => Promise<void>; testState: "idle" | "loading" | "success" | "error"; }
function MaskedApiKeyInput({ label, value, onChange, onTest, testState }: MaskedKeyProps) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const handleCopy = () => { setCopied(true); setTimeout(() => setCopied(false), 2000); toast.info("تم نسخ المفتاح"); };
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <input type={show ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} dir="ltr"
          className="flex-1 h-10 px-3 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 font-mono" />
        <button onClick={() => setShow(s => !s)} className="h-10 px-3 rounded-md border border-[#E4E2DC] bg-white text-neutral-500 hover:bg-neutral-50 transition-colors">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <button onClick={handleCopy} className="h-10 px-3 rounded-md border border-[#E4E2DC] bg-white text-neutral-500 hover:bg-neutral-50 transition-colors">
          {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
        </button>
        <button onClick={onTest} disabled={testState === "loading"}
          className="h-10 px-3 rounded-md border border-[#E4E2DC] bg-white text-sm text-neutral-600 hover:bg-neutral-50 disabled:opacity-60 flex items-center gap-2 transition-colors whitespace-nowrap">
          {testState === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          اختبار الاتصال
        </button>
      </div>
      {testState === "success" && <p className="flex items-center gap-1.5 text-xs text-green-700 mt-1.5"><CheckCircle2 className="w-3.5 h-3.5" />الاتصال ناجح</p>}
      {testState === "error"   && <p className="flex items-center gap-1.5 text-xs text-red-600 mt-1.5"><XCircle className="w-3.5 h-3.5" />فشل الاتصال. تحقق من المفتاح.</p>}
    </div>
  );
}

// ─────────────────────────────────────────────
// 8. INTEGRATION CARD
// ─────────────────────────────────────────────
function IntegrationCard({ name, color, enabled, onToggle, children }: {
  name: string; color: string; enabled: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className={`border rounded-lg p-5 mb-4 last:mb-0 transition-all ${enabled ? "border-[#E4E2DC]" : "border-[#E4E2DC] opacity-70"}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-8 rounded-md flex items-center justify-center text-white text-xs font-bold tracking-wide ${color}`}>{name}</div>
          <div className={`w-2 h-2 rounded-full ${enabled ? "bg-green-500" : "bg-neutral-300"}`} />
          <span className={`text-xs font-medium ${enabled ? "text-green-700" : "text-neutral-400"}`}>{enabled ? "متصل" : "غير متصل"}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-500">{enabled ? "مفعّل" : "معطّل"}</span>
          <Switch checked={enabled} onChange={onToggle} />
        </div>
      </div>
      <div className={`space-y-3 ${!enabled ? "opacity-50 pointer-events-none" : ""}`}>{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 9. SKELETON
// ─────────────────────────────────────────────
function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-md bg-neutral-100 animate-pulse" />
            <div className="space-y-1.5"><div className="h-4 w-36 bg-neutral-100 rounded animate-pulse" /><div className="h-3 w-56 bg-neutral-100 rounded animate-pulse" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, j) => <div key={j} className="h-10 bg-neutral-100 rounded-md animate-pulse" />)}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 10. SETTINGS SECTION NAV
// ─────────────────────────────────────────────
const SECTIONS: { id: SectionId; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
  { id: "platform",      icon: Globe,          label: "بيانات المنصة" },
  { id: "trial",         icon: FlaskConical,   label: "التجربة المجانية" },
  { id: "notifications", icon: BellRing,       label: "الإشعارات" },
  { id: "security",      icon: ShieldCheck,    label: "الأمان" },
  { id: "integrations",  icon: Puzzle,         label: "التكاملات" },
];

function SettingsSectionNav({ activeSection, onSectionChange, unsavedSections }: {
  activeSection: SectionId; onSectionChange: (id: SectionId) => void; unsavedSections: Set<SectionId>;
}) {
  const scrollToSection = (id: SectionId) => {
    onSectionChange(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-3 sticky top-20">
      <p className="text-xs font-semibold text-neutral-500 uppercase tracking-widest px-2 mb-2">الأقسام</p>
      <nav className="space-y-0.5">
        {SECTIONS.map(s => (
          <button key={s.id} onClick={() => scrollToSection(s.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-right transition-all ${activeSection === s.id ? "bg-[#0F2544]/5 text-[#0F2544]" : "text-neutral-500 hover:bg-neutral-50 hover:text-neutral-700"}`}>
            <s.icon className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1">{s.label}</span>
            {unsavedSections.has(s.id) && <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />}
          </button>
        ))}
      </nav>
    </div>
  );
}

// ─────────────────────────────────────────────
// 11. SECTION COMPONENTS
// ─────────────────────────────────────────────

// ── PLATFORM ──
function PlatformSection({ settings, simError }: { settings: ISystemSettings["platform"]; simError: boolean }) {
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const hasUnsaved = JSON.stringify(f) !== JSON.stringify(settings);

  const save = async () => {
    setSaving(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setSaving(false); simError ? rej() : res(); }, 1400));
    if (!simError) toast.success("تم حفظ إعدادات المنصة");
    else toast.error("فشل الحفظ", { description: "حدث خطأ في الخادم." });
  };

  return (
    <SectionCard id="platform" icon={Globe} title="بيانات المنصة" subtitle="المعلومات الأساسية والهوية العامة للمنظومة"
      hasUnsaved={hasUnsaved} saving={saving} onSave={save} onCancel={() => setF(settings)} saveLabel="حفظ إعدادات المنصة">
      <SubsectionHeader title="المعلومات العامة" />
      <div className="grid grid-cols-2 gap-5 mb-6">
        <TextInput label="اسم المنظومة بالعربية" value={f.platformNameAr} onChange={v => setF(s => ({ ...s, platformNameAr: v }))} placeholder="منظومة إدارة المكاتب القانونية" />
        <TextInput label="اسم المنظومة بالإنجليزية" value={f.platformName} onChange={v => setF(s => ({ ...s, platformName: v }))} placeholder="LMS Platform" dir="ltr" />
        <TextInput label="بريد الدعم الفني" value={f.supportEmail} onChange={v => setF(s => ({ ...s, supportEmail: v }))} type="email" dir="ltr" />
        <TextInput label="هاتف الدعم الفني" value={f.supportPhone} onChange={v => setF(s => ({ ...s, supportPhone: v }))} dir="ltr" />
        <SelectInput label="اللغة الافتراضية" value={f.defaultLanguage} onChange={v => setF(s => ({ ...s, defaultLanguage: v as DefaultLanguage }))}
          options={[{ value: "ar", label: "العربية" }, { value: "en", label: "English" }]} />
        <SelectInput label="المنطقة الزمنية" value={f.defaultTimezone} onChange={v => setF(s => ({ ...s, defaultTimezone: v }))}
          options={TIMEZONES.map(t => ({ value: t, label: t }))} />
        <SelectInput label="العملة الافتراضية" value={f.defaultCurrency} onChange={v => setF(s => ({ ...s, defaultCurrency: v }))}
          options={CURRENCIES.map(c => ({ value: c, label: c }))} />
      </div>

      <div className="pt-5 border-t border-[#E4E2DC]">
        <SubsectionHeader title="وضع الصيانة" />
        <SwitchRow
          label="تفعيل وضع الصيانة"
          description="عند التفعيل، لن يتمكن المستأجرون من تسجيل الدخول"
          checked={f.maintenanceMode}
          onChange={v => setF(s => ({ ...s, maintenanceMode: v }))}
          warning="المستأجرون لا يستطيعون الوصول حالياً"
        />
        {f.maintenanceMode && (
          <div className="mt-3">
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-3 flex items-center gap-2 text-sm text-amber-700">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              وضع الصيانة مفعّل — سيُعرض على المستأجرين عند محاولة الدخول
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">رسالة الصيانة</label>
              <textarea value={f.maintenanceMessage} onChange={e => setF(s => ({ ...s, maintenanceMessage: e.target.value }))}
                rows={2} placeholder="المنظومة في وضع الصيانة. يرجى المحاولة لاحقاً."
                className="w-full px-3 py-2 rounded-md border border-[#E4E2DC] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none" />
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

// ── TRIAL ──
function TrialSection({ settings, simError }: { settings: ISystemSettings["trial"]; simError: boolean }) {
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const hasUnsaved = JSON.stringify(f) !== JSON.stringify(settings);
  const save = async () => {
    setSaving(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setSaving(false); simError ? rej() : res(); }, 1200));
    if (!simError) toast.success("تم حفظ إعدادات التجربة المجانية");
    else toast.error("فشل الحفظ");
  };
  return (
    <SectionCard id="trial" icon={FlaskConical} title="إعدادات التجربة المجانية" subtitle="ضبط مدة وشروط حسابات التجربة"
      hasUnsaved={hasUnsaved} saving={saving} onSave={save} onCancel={() => setF(settings)}>
      <div className="grid grid-cols-2 gap-5 mb-5">
        <NumberInput label="مدة التجربة (أيام)" value={f.trialDurationDays} min={1} max={90} onChange={v => setF(s => ({ ...s, trialDurationDays: v }))} suffix="يوم" />
        <SelectInput label="الخطة الافتراضية للتجربة" value={f.defaultTrialPlanId} onChange={v => setF(s => ({ ...s, defaultTrialPlanId: v }))}
          options={MOCK_PLANS.map(p => ({ value: p._id, label: p.nameAr }))} />
      </div>
      <div className="space-y-0 border border-[#E4E2DC] rounded-lg px-4">
        <SwitchRow label="السماح بتمديد فترة التجربة" description="يتيح لمديري المكاتب طلب تمديد إضافي"
          checked={f.allowTrialExtension} onChange={v => setF(s => ({ ...s, allowTrialExtension: v }))} />
      </div>
      {f.allowTrialExtension && (
        <div className="mt-4 max-w-xs">
          <NumberInput label="أقصى مدة للتمديد (أيام)" value={f.maxTrialExtensionDays} min={1} max={30}
            onChange={v => setF(s => ({ ...s, maxTrialExtensionDays: v }))} suffix="يوم" />
        </div>
      )}
    </SectionCard>
  );
}

// ── NOTIFICATIONS ──
function NotificationsSection({ settings, simError }: { settings: ISystemSettings["notifications"]; simError: boolean }) {
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const hasUnsaved = JSON.stringify(f) !== JSON.stringify(settings);

  const save = async () => {
    setSaving(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setSaving(false); simError ? rej() : res(); }, 1200));
    if (!simError) toast.success("تم حفظ إعدادات الإشعارات");
    else toast.error("فشل الحفظ");
  };

  const sendTestEmail = async () => {
    setTestEmailLoading(true);
    await new Promise(res => setTimeout(res, 1500));
    setTestEmailLoading(false);
    toast.success("تم إرسال البريد التجريبي", { description: `تم الإرسال إلى ${f.senderEmail}` });
  };

  return (
    <SectionCard id="notifications" icon={BellRing} title="الإشعارات والتواصل" subtitle="ضبط البريد الإلكتروني وواتساب وتوقيت الإشعارات"
      hasUnsaved={hasUnsaved} saving={saving} onSave={save} onCancel={() => setF(settings)}>
      {/* Email */}
      <SubsectionHeader title="البريد الإلكتروني" />
      <div className="border border-[#E4E2DC] rounded-lg px-4 mb-5">
        <SwitchRow label="تفعيل إشعارات البريد الإلكتروني" checked={f.emailNotificationsEnabled} onChange={v => setF(s => ({ ...s, emailNotificationsEnabled: v }))} />
      </div>
      <div className={`grid grid-cols-2 gap-5 mb-2 ${!f.emailNotificationsEnabled ? "opacity-50 pointer-events-none" : ""}`}>
        <TextInput label="بريد المرسل" value={f.senderEmail} onChange={v => setF(s => ({ ...s, senderEmail: v }))} dir="ltr" disabled={!f.emailNotificationsEnabled} />
        <TextInput label="اسم المرسل" value={f.senderName} onChange={v => setF(s => ({ ...s, senderName: v }))} disabled={!f.emailNotificationsEnabled} />
      </div>
      <button onClick={sendTestEmail} disabled={testEmailLoading || !f.emailNotificationsEnabled}
        className="flex items-center gap-2 text-sm text-[#0F2544] hover:text-[#071829] border border-[#E4E2DC] rounded-md px-3 py-2 hover:bg-neutral-50 disabled:opacity-40 transition-colors mb-6">
        {testEmailLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
        إرسال بريد تجريبي
      </button>

      {/* WhatsApp */}
      <div className="pt-5 border-t border-[#E4E2DC] mb-5">
        <SubsectionHeader title="واتساب" />
        <div className="border border-[#E4E2DC] rounded-lg px-4 mb-4">
          <SwitchRow label="تفعيل إشعارات واتساب" checked={f.whatsappEnabled} onChange={v => setF(s => ({ ...s, whatsappEnabled: v }))} />
        </div>
        <div className={!f.whatsappEnabled ? "opacity-50 pointer-events-none" : ""}>
          <TextInput label="رقم الأعمال على واتساب" value={f.whatsappBusinessNumber} onChange={v => setF(s => ({ ...s, whatsappBusinessNumber: v }))}
            dir="ltr" placeholder="+201xxxxxxxxx" disabled={!f.whatsappEnabled} />
        </div>
      </div>

      {/* Timing */}
      <div className="pt-5 border-t border-[#E4E2DC]">
        <SubsectionHeader title="توقيت الإشعارات" />
        <div className="grid grid-cols-2 gap-5">
          <SelectInput label="إشعار الجلسات قبل" value={String(f.sessionReminderHours)}
            onChange={v => setF(s => ({ ...s, sessionReminderHours: Number(v) }))}
            options={[{ value: "12", label: "١٢ ساعة" }, { value: "24", label: "٢٤ ساعة" }, { value: "48", label: "٤٨ ساعة" }]} />
          <SelectInput label="إشعار انتهاء الاشتراك قبل" value={String(f.subscriptionExpiryReminderDays)}
            onChange={v => setF(s => ({ ...s, subscriptionExpiryReminderDays: Number(v) }))}
            options={[{ value: "3", label: "٣ أيام" }, { value: "7", label: "٧ أيام" }, { value: "14", label: "١٤ يوماً" }, { value: "30", label: "٣٠ يوماً" }]} />
        </div>
      </div>
    </SectionCard>
  );
}

// ── SECURITY ──
function SecuritySection({ settings, simError }: { settings: ISystemSettings["security"]; simError: boolean }) {
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const hasUnsaved = JSON.stringify(f) !== JSON.stringify(settings);

  const save = async () => {
    setSaving(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setSaving(false); simError ? rej() : res(); }, 1200));
    if (!simError) toast.success("تم حفظ إعدادات الأمان");
    else toast.error("فشل الحفظ");
  };

  const examplePassword = [
    f.passwordRequireUppercase ? "A" : "a",
    f.passwordRequireNumbers   ? "1" : "",
    f.passwordRequireSpecial   ? "@" : "",
  ].join("") + "dmin2025";

  return (
    <SectionCard id="security" icon={ShieldCheck} title="الأمان والمصادقة" subtitle="إعدادات كلمة المرور والجلسات والتحقق"
      hasUnsaved={hasUnsaved} saving={saving} onSave={save} onCancel={() => setF(settings)}>
      {/* Auth switches */}
      <div className="border border-[#E4E2DC] rounded-lg px-4 mb-6">
        <SwitchRow label="إلزامية التحقق من البريد الإلكتروني" description="يجب على المستخدمين الجدد تأكيد بريدهم الإلكتروني"
          checked={f.requireEmailVerification} onChange={v => setF(s => ({ ...s, requireEmailVerification: v }))} />
        <SwitchRow label="إلزامية المصادقة الثنائية للمديرين" description="يلزم مديري المكاتب باستخدام TOTP أو رمز النسخ الاحتياطي"
          checked={f.require2FAForAdmins} onChange={v => setF(s => ({ ...s, require2FAForAdmins: v }))} />
      </div>

      {/* Number fields */}
      <SubsectionHeader title="الجلسات والقيود" />
      <div className="grid grid-cols-2 gap-5 mb-6">
        <NumberInput label="مهلة انتهاء الجلسة" value={f.sessionTimeoutMinutes} min={5} max={480} onChange={v => setF(s => ({ ...s, sessionTimeoutMinutes: v }))} suffix="دقيقة" />
        <NumberInput label="أقصى محاولات تسجيل دخول" value={f.maxLoginAttempts} min={3} max={20} onChange={v => setF(s => ({ ...s, maxLoginAttempts: v }))} />
        <NumberInput label="مدة الحظر عند التجاوز" value={f.lockoutDurationMinutes} min={5} max={120} onChange={v => setF(s => ({ ...s, lockoutDurationMinutes: v }))} suffix="دقيقة" />
        <NumberInput label="الحد الأدنى لطول كلمة المرور" value={f.passwordMinLength} min={6} max={32} onChange={v => setF(s => ({ ...s, passwordMinLength: v }))} suffix="حرف" />
      </div>

      {/* Password requirements */}
      <div className="pt-5 border-t border-[#E4E2DC]">
        <SubsectionHeader title="متطلبات كلمة المرور" />
        <div className="border border-[#E4E2DC] rounded-lg px-4 mb-4">
          <SwitchRow label="حرف كبير مطلوب (A-Z)" checked={f.passwordRequireUppercase} onChange={v => setF(s => ({ ...s, passwordRequireUppercase: v }))} />
          <SwitchRow label="رقم مطلوب (0-9)" checked={f.passwordRequireNumbers} onChange={v => setF(s => ({ ...s, passwordRequireNumbers: v }))} />
          <SwitchRow label="رمز خاص مطلوب (@#$...)" checked={f.passwordRequireSpecial} onChange={v => setF(s => ({ ...s, passwordRequireSpecial: v }))} />
        </div>
        <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg px-4 py-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1A7F5A] flex-shrink-0" />
          <p className="text-xs text-neutral-600">
            مثال على كلمة مرور مقبولة: <code className="font-mono bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-700">{examplePassword}</code>
            {" "}(الحد الأدنى {f.passwordMinLength} أحرف)
          </p>
        </div>
      </div>
    </SectionCard>
  );
}

// ── INTEGRATIONS ──
type TestState = "idle" | "loading" | "success" | "error";
function IntegrationsSection({ settings, simError }: { settings: ISystemSettings["integrations"]; simError: boolean }) {
  const [f, setF] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [tests, setTests] = useState<Record<string, TestState>>({ paymob: "idle", cloudinary: "idle", whatsapp: "idle" });
  const hasUnsaved = JSON.stringify(f) !== JSON.stringify(settings);

  const save = async () => {
    setSaving(true);
    await new Promise<void>((res, rej) => setTimeout(() => { setSaving(false); simError ? rej() : res(); }, 1300));
    if (!simError) toast.success("تم حفظ إعدادات التكاملات");
    else toast.error("فشل الحفظ");
  };

  const testConnection = async (service: string) => {
    setTests(t => ({ ...t, [service]: "loading" }));
    await new Promise(res => setTimeout(res, 1500));
    const result: TestState = simError ? "error" : "success";
    setTests(t => ({ ...t, [service]: result }));
    if (result === "success") toast.success(`${service}: الاتصال ناجح`);
    else toast.error(`${service}: فشل الاتصال`);
    setTimeout(() => setTests(t => ({ ...t, [service]: "idle" })), 4000);
  };

  return (
    <SectionCard id="integrations" icon={Puzzle} title="التكاملات والـ APIs" subtitle="ربط المنظومة بخدمات الدفع والتخزين والتواصل"
      hasUnsaved={hasUnsaved} saving={saving} onSave={save} onCancel={() => setF(settings)} saveLabel="حفظ إعدادات التكاملات">

      <IntegrationCard name="PAYMOB" color="bg-[#0F2544]" enabled={f.paymobEnabled} onToggle={() => setF(s => ({ ...s, paymobEnabled: !s.paymobEnabled }))}>
        <MaskedApiKeyInput label="Paymob API Key" value={f.paymobApiKey} onChange={v => setF(s => ({ ...s, paymobApiKey: v }))}
          onTest={() => testConnection("paymob")} testState={tests["paymob"] ?? "idle"} />
      </IntegrationCard>

      <IntegrationCard name="CLOUDINARY" color="bg-[#3448C5]" enabled={f.cloudinaryEnabled} onToggle={() => setF(s => ({ ...s, cloudinaryEnabled: !s.cloudinaryEnabled }))}>
        <TextInput label="Cloud Name" value={f.cloudinaryCloudName} onChange={v => setF(s => ({ ...s, cloudinaryCloudName: v }))} dir="ltr" placeholder="your-cloud-name" />
        <div className="pt-2">
          <button onClick={() => testConnection("cloudinary")} disabled={tests["cloudinary"] === "loading"}
            className="flex items-center gap-2 text-sm text-neutral-600 border border-[#E4E2DC] rounded-md px-3 py-2 hover:bg-neutral-50 disabled:opacity-50 transition-colors">
            {tests["cloudinary"] === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            اختبار الاتصال
          </button>
          {tests["cloudinary"] === "success" && <p className="flex items-center gap-1 text-xs text-green-700 mt-1"><CheckCircle2 className="w-3 h-3" />الاتصال ناجح</p>}
          {tests["cloudinary"] === "error"   && <p className="flex items-center gap-1 text-xs text-red-600 mt-1"><XCircle className="w-3 h-3" />فشل الاتصال</p>}
        </div>
      </IntegrationCard>

      <IntegrationCard name="WHATSAPP" color="bg-green-600" enabled={!!f.whatsappApiToken} onToggle={() => setF(s => ({ ...s, whatsappApiToken: s.whatsappApiToken ? "" : "••••••••••••" }))}>
        <MaskedApiKeyInput label="WhatsApp API Token" value={f.whatsappApiToken} onChange={v => setF(s => ({ ...s, whatsappApiToken: v }))}
          onTest={() => testConnection("whatsapp")} testState={tests["whatsapp"] ?? "idle"} />
      </IntegrationCard>
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// 12. DEV CONTROLS
// ─────────────────────────────────────────────
interface DevState { simLoad: boolean; simSaveError: boolean; }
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
      <T label="Simulate Loading"  on={state.simLoad}      toggle={() => onChange({ simLoad: !state.simLoad })} />
      <T label="Simulate Save Error" on={state.simSaveError} toggle={() => onChange({ simSaveError: !state.simSaveError })} color="bg-red-500" />
    </div>
  );
}

// ─────────────────────────────────────────────
// 13. PAGE (DEFAULT EXPORT)
// ─────────────────────────────────────────────
export default function SystemSettingsPage() {
  const [dev, setDev] = useState<DevState>({ simLoad: false, simSaveError: false });
  const [activeSection, setActiveSection] = useState<SectionId>("platform");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (dev.simLoad) { setLoaded(false); return; }
    const t = setTimeout(() => setLoaded(true), 900);
    return () => clearTimeout(t);
  }, [dev.simLoad]);

  // Track active section on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActiveSection(entry.target.id as SectionId);
      });
    }, { threshold: 0.3, rootMargin: "-80px 0px 0px 0px" });
    SECTIONS.forEach(s => { const el = document.getElementById(s.id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [loaded]);

  const settings = MOCK_SETTINGS;
  const maintenanceOn = settings.platform.maintenanceMode;

  return (
    <div dir="rtl" className="min-h-screen" style={{ background: "#F8F7F4", fontFamily: "Cairo, system-ui, sans-serif" }}>
      <Sidebar activeNav="settings" />
      <TopBar />
      <ToastContainer />

      <main className="min-h-screen pt-14" style={{ marginRight: 260 }}>
        <div className="px-8 py-6">
          {/* Page header */}
          <div className="mb-6">
            <h1 className="text-[22px] font-bold text-[#0F2544]">إعدادات النظام</h1>
            <p className="text-sm text-neutral-500 mt-1">ضبط الإعدادات العامة للمنظومة</p>
          </div>

          {/* Maintenance banner */}
          {maintenanceOn && <MaintenanceBanner message={settings.platform.maintenanceMessage} />}

          {/* Loading skeleton */}
          {!loaded && <SettingsSkeleton />}

          {/* Loaded content */}
          {loaded && (
            <div className="flex gap-6 items-start">
              {/* LEFT: Section Nav */}
              <div className="w-52 flex-shrink-0">
                <SettingsSectionNav
                  activeSection={activeSection}
                  onSectionChange={setActiveSection}
                  unsavedSections={new Set<SectionId>()}
                />
              </div>

              {/* RIGHT: Sections */}
              <div className="flex-1 min-w-0">
                <PlatformSection settings={settings.platform} simError={dev.simSaveError} />
                <TrialSection settings={settings.trial} simError={dev.simSaveError} />
                <NotificationsSection settings={settings.notifications} simError={dev.simSaveError} />
                <SecuritySection settings={settings.security} simError={dev.simSaveError} />
                <IntegrationsSection settings={settings.integrations} simError={dev.simSaveError} />
              </div>
            </div>
          )}
        </div>
      </main>

      <DevControls state={dev} onChange={p => setDev(s => ({ ...s, ...p }))} />
    </div>
  );
}
