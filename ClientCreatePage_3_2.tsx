"use client";

// ─────────────────────────────────────────────────────────────────────────────
// Screen 3.2 — Client Create  (/clients/new)
// Stack : Next.js 15 · Tailwind CSS v4 · Shadcn/UI · TypeScript (strict)
// RTL   : dir="rtl"  lang="ar"
// Fonts : Cairo (Arabic) · JetBrains Mono (IDs/codes)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback } from "react";
import { useForm, Controller, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard,
  Users,
  ScrollText,
  Briefcase,
  CalendarDays,
  CheckSquare,
  Wallet,
  Settings2,
  LogOut,
  Bell,
  Search,
  ChevronLeft,
  User,
  Building2,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  StickyNote,
  UserCircle,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  FileText,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type ClientType = "individual" | "company";

interface IGovernorate {
  _id: string;
  nameAr: string;
}

interface ILawyer {
  _id: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface ICreateClientDto {
  clientType: ClientType;
  fullNameAr: string;
  fullNameEn?: string;
  nationalId?: string;
  companyName?: string;
  taxId?: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  governorateId?: string;
  assignedLawyerId?: string;
  notes?: string;
}

interface NationalIdInfo {
  birthDate: string | null;
  governorate: string | null;
  isValid: boolean;
}

interface DevControls {
  simulateError: boolean;
  defaultType: ClientType;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ZOD SCHEMAS
// ─────────────────────────────────────────────────────────────────────────────

const phoneRegex = /^\+20[0-9]{10}$/;

const sharedFields = {
  fullNameAr: z.string().min(3, "الاسم بالعربية مطلوب (٣ أحرف على الأقل)"),
  fullNameEn: z.string().optional().or(z.literal("")),
  phone: z.string().regex(phoneRegex, "مثال: +201012345678"),
  phone2: z
    .string()
    .regex(phoneRegex, "مثال: +201012345678")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .email("بريد إلكتروني غير صالح")
    .optional()
    .or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  governorateId: z.string().optional().or(z.literal("")),
  assignedLawyerId: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
};

const individualSchema = z.object({
  clientType: z.literal("individual"),
  ...sharedFields,
  nationalId: z
    .string()
    .refine(
      (v) => v === "" || (v.length === 14 && /^[23]\d{13}$/.test(v)),
      "الرقم القومي يجب أن يتكون من ١٤ رقماً ويبدأ بـ ٢ أو ٣"
    )
    .optional()
    .or(z.literal("")),
});

const companySchema = z.object({
  clientType: z.literal("company"),
  ...sharedFields,
  companyName: z.string().min(2, "اسم الشركة أو الجهة مطلوب"),
  taxId: z.string().optional().or(z.literal("")),
});

type IndividualFormValues = z.infer<typeof individualSchema>;
type CompanyFormValues = z.infer<typeof companySchema>;
type ClientFormValues = IndividualFormValues | CompanyFormValues;

// ─────────────────────────────────────────────────────────────────────────────
// 3. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_GOVERNORATES: IGovernorate[] = [
  { _id: "g1", nameAr: "القاهرة" },
  { _id: "g2", nameAr: "الجيزة" },
  { _id: "g3", nameAr: "الإسكندرية" },
  { _id: "g4", nameAr: "الدقهلية" },
  { _id: "g5", nameAr: "الشرقية" },
  { _id: "g6", nameAr: "المنوفية" },
  { _id: "g7", nameAr: "الغربية" },
  { _id: "g8", nameAr: "القليوبية" },
  { _id: "g9", nameAr: "أسيوط" },
  { _id: "g10", nameAr: "سوهاج" },
];

const MOCK_LAWYERS: ILawyer[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد", role: "firm_admin" },
  { _id: "u2", firstName: "رامي", lastName: "حسن", role: "lawyer" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد", role: "lawyer" },
];

// ─────────────────────────────────────────────────────────────────────────────
// 4. MOCK RTK QUERY HOOKS
// ─────────────────────────────────────────────────────────────────────────────

interface MutationResult {
  mutate: (dto: ICreateClientDto) => Promise<{ _id: string }>;
  isLoading: boolean;
}

function useCreateClientMutation(simulateError: boolean): MutationResult {
  const [isLoading, setIsLoading] = useState(false);

  const mutate = async (dto: ICreateClientDto): Promise<{ _id: string }> => {
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsLoading(false);

    if (simulateError) {
      throw {
        data: { message: "حدث خطأ في الخادم. يرجى المحاولة مجدداً لاحقاً." },
      };
    }

    console.log("[Mock API] POST /clients →", dto);
    return { _id: `cl_${Date.now()}` };
  };

  return { mutate, isLoading };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

// Egyptian governorate codes (digits 8-9 of National ID)
const GOV_CODE_MAP: Record<string, string> = {
  "01": "القاهرة",
  "02": "الإسكندرية",
  "03": "بورسعيد",
  "04": "السويس",
  "11": "دمياط",
  "12": "الدقهلية",
  "13": "الشرقية",
  "14": "القليوبية",
  "15": "كفر الشيخ",
  "16": "الغربية",
  "17": "المنوفية",
  "18": "البحيرة",
  "19": "الإسماعيلية",
  "21": "الجيزة",
  "22": "بني سويف",
  "23": "الفيوم",
  "24": "المنيا",
  "25": "أسيوط",
  "26": "سوهاج",
  "27": "قنا",
  "28": "أسوان",
  "29": "الأقصر",
  "31": "البحر الأحمر",
  "32": "الوادي الجديد",
  "33": "مطروح",
  "34": "شمال سيناء",
  "35": "جنوب سيناء",
  "88": "خارج الجمهورية",
};

function parseNationalId(id: string): NationalIdInfo {
  if (id.length !== 14 || !/^[23]\d{13}$/.test(id)) {
    return { birthDate: null, governorate: null, isValid: false };
  }

  const century = id[0] === "2" ? "19" : "20";
  const yy = id.substring(1, 3);
  const mm = id.substring(3, 5);
  const dd = id.substring(5, 7);
  const birthDate = `${dd}/${mm}/${century}${yy}`;

  const govCode = id.substring(7, 9);
  const governorate = GOV_CODE_MAP[govCode] ?? null;

  return { birthDate, governorate, isValid: true };
}

function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`;
  }
  return name.substring(0, 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TOAST (lightweight — replace with Sonner in real project)
// ─────────────────────────────────────────────────────────────────────────────

interface ToastState {
  message: string;
  description?: string;
  type: "success" | "error" | "info";
  visible: boolean;
}

function useToast() {
  const [toast, setToast] = useState<ToastState>({
    message: "",
    type: "success",
    visible: false,
  });

  const show = useCallback(
    (
      message: string,
      opts?: { description?: string; type?: ToastState["type"] }
    ) => {
      setToast({
        message,
        description: opts?.description,
        type: opts?.type ?? "success",
        visible: true,
      });
      setTimeout(
        () => setToast((p) => ({ ...p, visible: false })),
        opts?.type === "error" ? 6000 : 4000
      );
    },
    []
  );

  return { toast, show };
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. SHELL COMPONENTS (Sidebar + Topbar)
// ─────────────────────────────────────────────────────────────────────────────

function Sidebar() {
  const navGroups = [
    {
      label: "الرئيسية",
      items: [{ icon: LayoutDashboard, label: "لوحة التحكم", active: false }],
    },
    {
      label: "إدارة القضايا",
      items: [
        { icon: Users, label: "العملاء", active: true },
        { icon: ScrollText, label: "التوكيلات", active: false },
        { icon: Briefcase, label: "القضايا", active: false },
        { icon: CalendarDays, label: "الجلسات", active: false },
      ],
    },
    {
      label: "التشغيل",
      items: [
        { icon: CheckSquare, label: "المهام", active: false },
        { icon: Wallet, label: "المالية", active: false },
      ],
    },
    {
      label: "الإعدادات",
      items: [{ icon: Settings2, label: "إعدادات المكتب", active: false }],
    },
  ];

  return (
    <aside className="fixed top-0 right-0 h-screen w-[260px] bg-[#0F2544] flex flex-col z-50">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <div className="w-10 h-10 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-base shrink-0">
          ح
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-sm truncate">
            مكتب الحق للمحاماة
          </p>
          <p className="text-white/45 text-xs">Al-Haq Law</p>
        </div>
      </div>

      <nav className="flex-1 px-2 py-3 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-1">
            <p className="text-white/30 text-[10px] font-medium uppercase tracking-widest px-3 mb-1 mt-3 first:mt-1">
              {group.label}
            </p>
            {group.items.map((item) => (
              <button
                key={item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-0.5 transition-colors ${
                  item.active
                    ? "bg-white/10 text-[#C9A84C]"
                    : "text-white/60 hover:text-white hover:bg-white/8"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-xs font-semibold shrink-0">
          م
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium truncate">محمد السيد</p>
          <p className="text-white/45 text-xs">مدير المكتب</p>
        </div>
        <button className="text-white/35 hover:text-white p-1 rounded transition-colors">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}

function Topbar() {
  return (
    <header className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-40">
      <nav className="flex items-center gap-1.5 text-sm text-[#6B7280]">
        <span>الرئيسية</span>
        <ChevronLeft className="w-3.5 h-3.5" />
        <button className="hover:text-[#0F2544] transition-colors">الموكلون</button>
        <ChevronLeft className="w-3.5 h-3.5" />
        <span className="text-[#0F2544] font-semibold">إضافة موكل جديد</span>
      </nav>
      <div className="flex items-center gap-2">
        <button className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-neutral-100 transition-colors">
          <Search className="w-4 h-4" />
        </button>
        <div className="relative">
          <button className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-neutral-100 transition-colors">
            <Bell className="w-4 h-4" />
          </button>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
        </div>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-semibold cursor-pointer">
          م
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. FORM SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

// ── Field wrapper ─────────────────────────────────────────────────────────────
interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  fullWidth?: boolean;
}

function Field({ label, required, error, hint, children, fullWidth }: FieldProps) {
  return (
    <div className={fullWidth ? "col-span-2" : ""}>
      <label className="block text-xs font-medium text-neutral-700 mb-1">
        {label}
        {required && <span className="text-red-500 mr-0.5">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="text-[11px] text-neutral-400 mt-1">{hint}</p>
      )}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

const inputCls =
  "w-full h-10 rounded-lg border border-[#E4E2DC] bg-white px-3 text-sm text-neutral-800 font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50 disabled:text-neutral-400 transition-colors placeholder:text-neutral-300";

const selectCls =
  "w-full h-10 rounded-lg border border-[#E4E2DC] bg-white px-3 text-sm text-neutral-800 font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50 cursor-pointer";

const textareaCls =
  "w-full rounded-lg border border-[#E4E2DC] bg-white px-3 py-2.5 text-sm text-neutral-800 font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50 resize-y placeholder:text-neutral-300";

// ── Section header ────────────────────────────────────────────────────────────
interface SectionHeaderProps {
  icon: React.ElementType;
  label: string;
  color?: string;
}

function SectionHeader({ icon: Icon, label, color = "text-[#0F2544]" }: SectionHeaderProps) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon className={`w-4 h-4 ${color}`} />
      <h3 className="text-sm font-semibold text-neutral-700">{label}</h3>
    </div>
  );
}

// ── ClientTypeSwitcher ────────────────────────────────────────────────────────
interface ClientTypeSwitcherProps {
  selected: ClientType;
  onChange: (t: ClientType) => void;
  disabled?: boolean;
}

function ClientTypeSwitcher({ selected, onChange, disabled }: ClientTypeSwitcherProps) {
  const opts: { type: ClientType; icon: React.ElementType; label: string; sub: string; activeColor: string; activeBg: string; activeBorder: string }[] = [
    {
      type: "individual",
      icon: User,
      label: "فرد",
      sub: "شخص طبيعي",
      activeColor: "text-sky-600",
      activeBg: "bg-sky-50",
      activeBorder: "border-sky-500",
    },
    {
      type: "company",
      icon: Building2,
      label: "شركة / جهة",
      sub: "شخص اعتباري",
      activeColor: "text-violet-600",
      activeBg: "bg-violet-50",
      activeBorder: "border-violet-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 mb-8">
      {opts.map((opt) => {
        const isActive = selected === opt.type;
        return (
          <button
            key={opt.type}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.type)}
            className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-right ${
              isActive
                ? `${opt.activeBg} ${opt.activeBorder}`
                : "border-[#E4E2DC] bg-neutral-50 hover:bg-neutral-100"
            } disabled:cursor-not-allowed`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isActive ? opt.activeBg : "bg-neutral-100"
              }`}
            >
              <opt.icon
                className={`w-5 h-5 ${isActive ? opt.activeColor : "text-neutral-400"}`}
              />
            </div>
            <div>
              <p className={`text-sm font-semibold ${isActive ? "text-neutral-800" : "text-neutral-600"}`}>
                {opt.label}
              </p>
              <p className="text-xs text-neutral-500">{opt.sub}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ── NationalIdField ───────────────────────────────────────────────────────────
interface NationalIdFieldProps {
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  error?: string;
  disabled?: boolean;
}

function NationalIdField({ value, onChange, onBlur, error, disabled }: NationalIdFieldProps) {
  const len = value.length;

  const counterColor =
    len === 0
      ? "text-neutral-400"
      : len < 10
      ? "text-neutral-500"
      : len < 14
      ? "text-amber-600"
      : len === 14 && /^[23]\d{13}$/.test(value)
      ? "text-green-600"
      : "text-red-600";

  const parsed = len === 14 ? parseNationalId(value) : null;

  return (
    <div>
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          dir="ltr"
          maxLength={14}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 14))}
          onBlur={onBlur}
          disabled={disabled}
          placeholder="29XXXXXXXXXXXX"
          className={`${inputCls} font-mono pr-3 pl-14`}
        />
        <span
          className={`absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-mono tabular-nums ${counterColor}`}
        >
          {len}/١٤
        </span>
      </div>

      {error && (
        <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          {error}
        </p>
      )}

      {parsed?.isValid && (
        <div className="mt-1.5 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2 flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <p className="text-xs text-sky-700">
            <span className="font-medium">تاريخ الميلاد:</span> {parsed.birthDate}
            {parsed.governorate && (
              <>
                <span className="mx-2 text-sky-300">|</span>
                <span className="font-medium">المحافظة:</span> {parsed.governorate}
              </>
            )}
          </p>
        </div>
      )}

      {!error && len > 0 && len < 14 && (
        <p className="text-[11px] text-neutral-400 mt-1">
          أدخل {14 - len} أرقام إضافية
        </p>
      )}
    </div>
  );
}

// ── ClientPreviewCard ─────────────────────────────────────────────────────────
interface ClientPreviewCardProps {
  clientType: ClientType;
  fullNameAr: string;
  fullNameEn: string;
  companyName: string;
  phone: string;
  email: string;
  governorateId: string;
  nationalId: string;
  assignedLawyerId: string;
  saved: boolean;
}

function ClientPreviewCard(props: ClientPreviewCardProps) {
  const {
    clientType,
    fullNameAr,
    fullNameEn,
    companyName,
    phone,
    email,
    governorateId,
    nationalId,
    assignedLawyerId,
    saved,
  } = props;

  const gov = MOCK_GOVERNORATES.find((g) => g._id === governorateId);
  const lawyer = MOCK_LAWYERS.find((l) => l._id === assignedLawyerId);
  const isCompany = clientType === "company";

  const displayName = fullNameAr.trim() || null;
  const displaySub = isCompany
    ? companyName.trim() || null
    : fullNameEn.trim() || null;

  const rows: { icon: React.ElementType; value: string; mono?: boolean }[] = [
    ...(phone ? [{ icon: Phone, value: phone, mono: true }] : []),
    ...(email ? [{ icon: Mail, value: email }] : []),
    ...(gov ? [{ icon: MapPin, value: gov.nameAr }] : []),
    ...(!isCompany && nationalId.length === 14
      ? [{ icon: CreditCard, value: nationalId, mono: true }]
      : []),
    ...(lawyer
      ? [{ icon: User, value: `${lawyer.firstName} ${lawyer.lastName}` }]
      : []),
  ];

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-5 sticky top-24">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-neutral-700">
          معاينة بيانات الموكل
        </h3>
        {saved && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
            <CheckCircle2 className="w-3 h-3" />
            تم الحفظ
          </span>
        )}
      </div>

      {/* Avatar */}
      <div className="flex flex-col items-center py-4 border-b border-[#E4E2DC] mb-4">
        {isCompany ? (
          <div className="w-14 h-14 rounded-full bg-violet-100 flex items-center justify-center mb-3">
            <Building2 className="w-7 h-7 text-violet-600" />
          </div>
        ) : (
          <div className="w-14 h-14 rounded-full bg-sky-100 flex items-center justify-center mb-3">
            {displayName ? (
              <span className="text-sky-700 text-lg font-bold">
                {getInitials(displayName)}
              </span>
            ) : (
              <UserCircle className="w-7 h-7 text-sky-400" />
            )}
          </div>
        )}

        <p
          className={`text-sm font-semibold text-center ${displayName ? "text-[#0F2544]" : "text-neutral-300"}`}
        >
          {displayName ?? "الاسم الكامل"}
        </p>
        {displaySub && (
          <p className="text-xs text-neutral-500 mt-0.5 text-center">{displaySub}</p>
        )}

        <span
          className={`mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
            isCompany
              ? "bg-violet-100 text-violet-800"
              : "bg-sky-100 text-sky-800"
          }`}
        >
          {isCompany ? "شركة / جهة" : "فرد"}
        </span>
      </div>

      {/* Detail rows */}
      {rows.length > 0 ? (
        <div className="space-y-2.5 mb-4">
          {rows.map(({ icon: Icon, value, mono }, i) => (
            <div key={i} className="flex items-center gap-2">
              <Icon className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span
                className={`text-xs text-neutral-600 truncate ${mono ? "font-mono" : ""}`}
              >
                {value}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-neutral-400 text-center py-2 mb-4">
          أدخل بيانات الموكل لمشاهدة المعاينة
        </p>
      )}

      <div className="pt-3 border-t border-[#E4E2DC]">
        <p className="text-[11px] text-neutral-400">
          سيتم الحفظ في مكتب:{" "}
          <span className="font-medium text-neutral-600">
            مكتب الحق للمحاماة
          </span>
        </p>
      </div>
    </div>
  );
}

// ── DevControlsPanel ──────────────────────────────────────────────────────────
interface DevControlsPanelProps {
  controls: DevControls;
  onChange: (partial: Partial<DevControls>) => void;
}

function DevControlsPanel({ controls, onChange }: DevControlsPanelProps) {
  return (
    <div className="fixed bottom-4 left-4 bg-[#071829]/95 text-white rounded-xl p-3.5 z-50 min-w-[200px] backdrop-blur-sm">
      <p className="text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest mb-2.5">
        ⚡ Dev Controls
      </p>
      <div className="flex items-center justify-between mb-2 gap-3">
        <span className="text-xs text-white/70">محاكاة خطأ الحفظ</span>
        <button
          role="switch"
          aria-checked={controls.simulateError}
          onClick={() => onChange({ simulateError: !controls.simulateError })}
          className={`relative w-8 h-[18px] rounded-full transition-colors ${
            controls.simulateError ? "bg-red-500" : "bg-neutral-600"
          }`}
        >
          <span
            className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-all ${
              controls.simulateError ? "right-0.5" : "right-[14px]"
            }`}
          />
        </button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-white/70">نوع مبدئي</span>
        <div className="flex gap-1">
          <button
            onClick={() => onChange({ defaultType: "individual" })}
            className={`text-[10px] px-2 py-1 rounded ${
              controls.defaultType === "individual"
                ? "bg-[#C9A84C] text-[#071829]"
                : "bg-neutral-700 text-white/60"
            }`}
          >
            فرد
          </button>
          <button
            onClick={() => onChange({ defaultType: "company" })}
            className={`text-[10px] px-2 py-1 rounded ${
              controls.defaultType === "company"
                ? "bg-[#C9A84C] text-[#071829]"
                : "bg-neutral-700 text-white/60"
            }`}
          >
            شركة
          </button>
        </div>
      </div>
    </div>
  );
}

// ── ToastDisplay ──────────────────────────────────────────────────────────────
function ToastDisplay({ toast }: { toast: ToastState }) {
  const bg =
    toast.type === "success"
      ? "bg-[#1A7F5A]"
      : toast.type === "error"
      ? "bg-[#B91C1C]"
      : "bg-[#1D4ED8]";

  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[999] transition-all duration-300 ${
        toast.visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      <div className={`${bg} text-white rounded-xl px-5 py-3 shadow-xl min-w-[220px]`}>
        <p className="text-sm font-semibold">{toast.message}</p>
        {toast.description && (
          <p className="text-white/80 text-xs mt-0.5">{toast.description}</p>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. INDIVIDUAL FIELDS
// ─────────────────────────────────────────────────────────────────────────────

interface IndividualFieldsProps {
  form: ReturnType<typeof useForm<IndividualFormValues>>;
  disabled: boolean;
}

function IndividualFields({ form, disabled }: IndividualFieldsProps) {
  const {
    register,
    control,
    watch,
    formState: { errors },
  } = form;

  const nationalIdValue = watch("nationalId") ?? "";

  return (
    <>
      {/* Section: بيانات التعريف */}
      <div className="mb-8">
        <SectionHeader icon={UserCircle} label="بيانات التعريف" color="text-sky-600" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="الاسم الكامل بالعربية" required error={errors.fullNameAr?.message}>
            <input
              {...register("fullNameAr")}
              disabled={disabled}
              placeholder="مثال: أحمد محمد علي"
              className={inputCls}
            />
          </Field>

          <Field label="الاسم الكامل بالإنجليزية" error={errors.fullNameEn?.message}>
            <input
              {...register("fullNameEn")}
              disabled={disabled}
              placeholder="e.g. Ahmed Mohamed Ali"
              className={inputCls}
              dir="ltr"
            />
          </Field>

          <Field
            label="الرقم القومي"
            error={errors.nationalId?.message}
            fullWidth
          >
            <Controller
              name="nationalId"
              control={control}
              render={({ field }) => (
                <NationalIdField
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.nationalId?.message}
                  disabled={disabled}
                />
              )}
            />
          </Field>
        </div>
      </div>

      {/* Section: بيانات التواصل */}
      <div className="mb-8">
        <SectionHeader icon={Phone} label="بيانات التواصل" color="text-[#0F2544]" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="رقم الهاتف الأساسي" required error={errors.phone?.message}>
            <input
              {...register("phone")}
              disabled={disabled}
              placeholder="+201012345678"
              dir="ltr"
              className={`${inputCls} font-mono`}
            />
          </Field>

          <Field label="رقم الهاتف الثانوي" error={errors.phone2?.message}>
            <input
              {...register("phone2")}
              disabled={disabled}
              placeholder="+201012345678"
              dir="ltr"
              className={`${inputCls} font-mono`}
            />
          </Field>

          <Field label="البريد الإلكتروني" error={errors.email?.message}>
            <input
              {...register("email")}
              disabled={disabled}
              type="email"
              placeholder="example@email.com"
              dir="ltr"
              className={inputCls}
            />
          </Field>

          <Field label="المحافظة" error={errors.governorateId?.message}>
            <select {...register("governorateId")} disabled={disabled} className={selectCls}>
              <option value="">اختر المحافظة</option>
              {MOCK_GOVERNORATES.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.nameAr}
                </option>
              ))}
            </select>
          </Field>

          <Field label="العنوان التفصيلي" fullWidth>
            <textarea
              {...register("address")}
              disabled={disabled}
              rows={2}
              placeholder="الشارع، الحي، المدينة..."
              className={textareaCls}
            />
          </Field>
        </div>
      </div>

      {/* Section: إعدادات الإضافة */}
      <div>
        <SectionHeader icon={Settings2} label="إعدادات الإضافة" color="text-neutral-500" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="المحامي المسؤول" error={errors.assignedLawyerId?.message}>
            <select {...register("assignedLawyerId")} disabled={disabled} className={selectCls}>
              <option value="">اختر محامياً (اختياري)</option>
              {MOCK_LAWYERS.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.firstName} {l.lastName}
                </option>
              ))}
            </select>
          </Field>

          <div /> {/* empty col */}

          <Field label="ملاحظات" fullWidth>
            <textarea
              {...register("notes")}
              disabled={disabled}
              rows={3}
              placeholder="أي معلومات إضافية عن الموكل..."
              className={textareaCls}
            />
          </Field>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. COMPANY FIELDS
// ─────────────────────────────────────────────────────────────────────────────

interface CompanyFieldsProps {
  form: ReturnType<typeof useForm<CompanyFormValues>>;
  disabled: boolean;
}

function CompanyFields({ form, disabled }: CompanyFieldsProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <>
      {/* Section: بيانات الشركة */}
      <div className="mb-8">
        <SectionHeader icon={Building2} label="بيانات الشركة / الجهة" color="text-violet-600" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="اسم الشركة / الجهة" required error={errors.companyName?.message} fullWidth>
            <input
              {...register("companyName")}
              disabled={disabled}
              placeholder="مثال: شركة النيل للتجارة والتوريدات"
              className={inputCls}
            />
          </Field>

          <Field label="الرقم الضريبي" error={errors.taxId?.message}>
            <input
              {...register("taxId")}
              disabled={disabled}
              placeholder="123456789"
              dir="ltr"
              className={`${inputCls} font-mono`}
            />
          </Field>

          <div /> {/* spacer */}

          <Field label="اسم جهة التواصل بالعربية" required error={errors.fullNameAr?.message}>
            <input
              {...register("fullNameAr")}
              disabled={disabled}
              placeholder="اسم الشخص المسؤول بالعربية"
              className={inputCls}
            />
          </Field>

          <Field label="اسم جهة التواصل بالإنجليزية" error={errors.fullNameEn?.message}>
            <input
              {...register("fullNameEn")}
              disabled={disabled}
              placeholder="Contact person name"
              dir="ltr"
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      {/* Section: بيانات التواصل */}
      <div className="mb-8">
        <SectionHeader icon={Phone} label="بيانات التواصل" color="text-[#0F2544]" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="رقم الهاتف الأساسي" required error={errors.phone?.message}>
            <input
              {...register("phone")}
              disabled={disabled}
              placeholder="+201012345678"
              dir="ltr"
              className={`${inputCls} font-mono`}
            />
          </Field>

          <Field label="رقم الهاتف الثانوي" error={errors.phone2?.message}>
            <input
              {...register("phone2")}
              disabled={disabled}
              placeholder="+201012345678"
              dir="ltr"
              className={`${inputCls} font-mono`}
            />
          </Field>

          <Field label="البريد الإلكتروني" error={errors.email?.message}>
            <input
              {...register("email")}
              disabled={disabled}
              type="email"
              placeholder="info@company.eg"
              dir="ltr"
              className={inputCls}
            />
          </Field>

          <Field label="المحافظة" error={errors.governorateId?.message}>
            <select {...register("governorateId")} disabled={disabled} className={selectCls}>
              <option value="">اختر المحافظة</option>
              {MOCK_GOVERNORATES.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.nameAr}
                </option>
              ))}
            </select>
          </Field>

          <Field label="العنوان التفصيلي" fullWidth>
            <textarea
              {...register("address")}
              disabled={disabled}
              rows={2}
              placeholder="الشارع، الحي، المدينة..."
              className={textareaCls}
            />
          </Field>
        </div>
      </div>

      {/* Section: إعدادات الإضافة */}
      <div>
        <SectionHeader icon={Settings2} label="إعدادات الإضافة" color="text-neutral-500" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="المحامي المسؤول" error={errors.assignedLawyerId?.message}>
            <select {...register("assignedLawyerId")} disabled={disabled} className={selectCls}>
              <option value="">اختر محامياً (اختياري)</option>
              {MOCK_LAWYERS.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.firstName} {l.lastName}
                </option>
              ))}
            </select>
          </Field>

          <div />

          <Field label="ملاحظات" fullWidth>
            <textarea
              {...register("notes")}
              disabled={disabled}
              rows={3}
              placeholder="أي معلومات إضافية عن الشركة..."
              className={textareaCls}
            />
          </Field>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. CLIENT CREATE PAGE  (default export)
// ─────────────────────────────────────────────────────────────────────────────

export default function ClientCreatePage() {
  const [devControls, setDevControls] = useState<DevControls>({
    simulateError: false,
    defaultType: "individual",
  });

  const [clientType, setClientType] = useState<ClientType>(devControls.defaultType);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const { toast, show: showToast } = useToast();

  const { mutate: createClient } = useCreateClientMutation(devControls.simulateError);

  // ── Individual form ──────────────────────────────────────────────────────
  const individualForm = useForm<IndividualFormValues>({
    resolver: zodResolver(individualSchema),
    defaultValues: {
      clientType: "individual",
      fullNameAr: "",
      fullNameEn: "",
      nationalId: "",
      phone: "",
      phone2: "",
      email: "",
      address: "",
      governorateId: "",
      assignedLawyerId: "",
      notes: "",
    },
    mode: "onBlur",
  });

  // ── Company form ─────────────────────────────────────────────────────────
  const companyForm = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      clientType: "company",
      companyName: "",
      taxId: "",
      fullNameAr: "",
      fullNameEn: "",
      phone: "",
      phone2: "",
      email: "",
      address: "",
      governorateId: "",
      assignedLawyerId: "",
      notes: "",
    },
    mode: "onBlur",
  });

  // Apply dev defaultType change
  useEffect(() => {
    setClientType(devControls.defaultType);
  }, [devControls.defaultType]);

  // ── Live preview values ──────────────────────────────────────────────────
  const indWatched = individualForm.watch();
  const compWatched = companyForm.watch();

  const previewProps =
    clientType === "individual"
      ? {
          clientType: "individual" as ClientType,
          fullNameAr: indWatched.fullNameAr ?? "",
          fullNameEn: indWatched.fullNameEn ?? "",
          companyName: "",
          phone: indWatched.phone ?? "",
          email: indWatched.email ?? "",
          governorateId: indWatched.governorateId ?? "",
          nationalId: indWatched.nationalId ?? "",
          assignedLawyerId: indWatched.assignedLawyerId ?? "",
          saved,
        }
      : {
          clientType: "company" as ClientType,
          fullNameAr: compWatched.fullNameAr ?? "",
          fullNameEn: compWatched.companyName ?? "",
          companyName: compWatched.companyName ?? "",
          phone: compWatched.phone ?? "",
          email: compWatched.email ?? "",
          governorateId: compWatched.governorateId ?? "",
          nationalId: "",
          assignedLawyerId: compWatched.assignedLawyerId ?? "",
          saved,
        };

  // ── Type switch ──────────────────────────────────────────────────────────
  function handleTypeChange(t: ClientType) {
    setClientType(t);
    setSaved(false);
    // Preserve shared contact fields when switching
    if (t === "company") {
      const shared = {
        phone: indWatched.phone ?? "",
        phone2: indWatched.phone2 ?? "",
        email: indWatched.email ?? "",
        address: indWatched.address ?? "",
        governorateId: indWatched.governorateId ?? "",
        assignedLawyerId: indWatched.assignedLawyerId ?? "",
        notes: indWatched.notes ?? "",
      };
      companyForm.reset({ clientType: "company", companyName: "", taxId: "", fullNameAr: "", fullNameEn: "", ...shared });
    } else {
      const shared = {
        phone: compWatched.phone ?? "",
        phone2: compWatched.phone2 ?? "",
        email: compWatched.email ?? "",
        address: compWatched.address ?? "",
        governorateId: compWatched.governorateId ?? "",
        assignedLawyerId: compWatched.assignedLawyerId ?? "",
        notes: compWatched.notes ?? "",
      };
      individualForm.reset({ clientType: "individual", fullNameAr: "", fullNameEn: "", nationalId: "", ...shared });
    }
  }

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleIndividualSubmit: SubmitHandler<IndividualFormValues> = async (values) => {
    setSubmitting(true);
    try {
      const dto: ICreateClientDto = {
        clientType: "individual",
        fullNameAr: values.fullNameAr,
        fullNameEn: values.fullNameEn || undefined,
        nationalId: values.nationalId || undefined,
        phone: values.phone,
        phone2: values.phone2 || undefined,
        email: values.email || undefined,
        address: values.address || undefined,
        governorateId: values.governorateId || undefined,
        assignedLawyerId: values.assignedLawyerId || undefined,
        notes: values.notes || undefined,
      };
      await createClient(dto);
      showToast("تم إضافة الموكل بنجاح");
      setSaved(true);
      setNavigating(true);
      setTimeout(() => {
        console.log("[Navigate] /clients/cl_new");
        setNavigating(false);
      }, 800);
    } catch (error) {
      const msg =
        (error as { data?: { message?: string } }).data?.message ??
        "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      showToast("فشل الحفظ", { description: msg, type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompanySubmit: SubmitHandler<CompanyFormValues> = async (values) => {
    setSubmitting(true);
    try {
      const dto: ICreateClientDto = {
        clientType: "company",
        fullNameAr: values.fullNameAr,
        fullNameEn: values.fullNameEn || undefined,
        companyName: values.companyName,
        taxId: values.taxId || undefined,
        phone: values.phone,
        phone2: values.phone2 || undefined,
        email: values.email || undefined,
        address: values.address || undefined,
        governorateId: values.governorateId || undefined,
        assignedLawyerId: values.assignedLawyerId || undefined,
        notes: values.notes || undefined,
      };
      await createClient(dto);
      showToast("تم إضافة الموكل بنجاح");
      setSaved(true);
      setNavigating(true);
      setTimeout(() => {
        console.log("[Navigate] /clients/cl_new");
        setNavigating(false);
      }, 800);
    } catch (error) {
      const msg =
        (error as { data?: { message?: string } }).data?.message ??
        "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      showToast("فشل الحفظ", { description: msg, type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = submitting || saved;

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8F7F4] font-[Cairo,sans-serif]">
      <Sidebar />
      <Topbar />

      <main className="mr-[260px] mt-14 px-8 py-6">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">إضافة موكل جديد</h1>
            <p className="text-sm text-neutral-500 mt-1">
              أدخل بيانات الموكل لإضافته إلى نظام المكتب
            </p>
          </div>
          <button
            type="button"
            onClick={() => console.log("[Navigate] /clients")}
            className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium text-neutral-600 border border-[#E4E2DC] rounded-lg bg-white hover:bg-neutral-50 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            عودة للقائمة
          </button>
        </div>

        {/* Two-column layout */}
        <div className="flex gap-6 items-start">
          {/* ── MAIN FORM ─────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-8">
              {/* Type Switcher */}
              <ClientTypeSwitcher
                selected={clientType}
                onChange={handleTypeChange}
                disabled={isDisabled}
              />

              {/* Individual Form */}
              {clientType === "individual" && (
                <form
                  id="client-form"
                  onSubmit={individualForm.handleSubmit(handleIndividualSubmit)}
                >
                  <IndividualFields form={individualForm} disabled={isDisabled} />
                </form>
              )}

              {/* Company Form */}
              {clientType === "company" && (
                <form
                  id="client-form"
                  onSubmit={companyForm.handleSubmit(handleCompanySubmit)}
                >
                  <CompanyFields form={companyForm} disabled={isDisabled} />
                </form>
              )}

              {/* Form Footer */}
              <div className="border-t border-[#E4E2DC] mt-8 pt-6 flex items-center gap-3">
                <button
                  type="submit"
                  form="client-form"
                  disabled={isDisabled}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold text-white bg-[#0F2544] rounded-lg hover:bg-[#071829] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري الحفظ...
                    </>
                  ) : saved ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      تم الحفظ
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      إضافة الموكل
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => console.log("[Navigate] /clients")}
                  className="h-9 px-4 text-sm font-medium text-neutral-600 border border-[#E4E2DC] rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50"
                >
                  إلغاء
                </button>

                {navigating && (
                  <p className="text-sm text-neutral-500 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F2544]" />
                    جاري الانتقال إلى ملف الموكل...
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ── STICKY PREVIEW CARD ───────────────────────────────────── */}
          <div className="w-72 shrink-0">
            <ClientPreviewCard {...previewProps} />
          </div>
        </div>
      </main>

      {/* Toast */}
      <ToastDisplay toast={toast} />

      {/* Dev Controls */}
      <DevControlsPanel
        controls={devControls}
        onChange={(partial) => setDevControls((prev) => ({ ...prev, ...partial }))}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// REAL-PROJECT REPLACEMENT NOTES
// ─────────────────────────────────────────────────────────────────────────────
//
// 1. Replace mock hook with real RTK Query:
//    import { useCreateClientMutation } from "@/features/clients/clientsApi";
//    const [createClient, { isLoading }] = useCreateClientMutation();
//    await createClient(dto).unwrap();
//
// 2. Replace console.log navigation with Next.js router:
//    import { useRouter } from "next/navigation";
//    const router = useRouter();
//    router.push(`/clients/${newClient._id}`);
//    router.push("/clients");  // for cancel / back
//
// 3. Replace showToast with Sonner:
//    import { toast } from "sonner";
//    toast.success("تم إضافة الموكل بنجاح");
//    toast.error("فشل الحفظ", { description: msg });
//
// 4. Replace MOCK_GOVERNORATES / MOCK_LAWYERS with real RTK Query:
//    const { data: govs } = useGetGovernoratesQuery();
//    const { data: lawyers } = useGetLawyersQuery();
//
// 5. Move individualSchema / companySchema to:
//    src/features/clients/schemas.ts
//
// 6. Move ICreateClientDto, ClientType to:
//    src/features/clients/types.ts
//
// 7. Remove DevControlsPanel in production:
//    {process.env.NODE_ENV === "development" && <DevControlsPanel ... />}
// ─────────────────────────────────────────────────────────────────────────────
