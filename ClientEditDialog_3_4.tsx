"use client";

// ─────────────────────────────────────────────────────────────────────────────
// Screen 3.4 — Client Edit Dialog
// Triggered from: Screen 3.1 (table row action) · Screen 3.3 (hero card button)
// Stack : Next.js 15 · Tailwind CSS v4 · TypeScript (strict)
// RTL   : dir="rtl"  lang="ar"
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Bell, Search,
  ChevronLeft, Pencil, User, Building2, Lock, AlertCircle,
  CheckCircle2, Loader2, X, Phone, Mail, MapPin, StickyNote,
  UserCheck, UserX,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type ClientType = "individual" | "company";

interface IClientDetail {
  _id: string;
  fullNameAr: string;
  fullNameEn?: string;
  clientType: ClientType;
  nationalId?: string;
  companyName?: string;
  taxId?: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  governorate?: { _id: string; nameAr: string };
  assignedLawyer?: { _id: string; firstName: string; lastName: string };
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface IUpdateClientDto {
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
  isActive: boolean;
}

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

type EditTab = "data" | "settings";

interface DevControlsState {
  clientType: ClientType;
  simulateError: boolean;
  startDirty: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ZOD SCHEMAS
// ─────────────────────────────────────────────────────────────────────────────

const phoneRegex = /^\+20[0-9]{10}$/;

const sharedEditFields = {
  fullNameAr: z.string().min(3, "الاسم بالعربية مطلوب (٣ أحرف على الأقل)"),
  fullNameEn: z.string().optional().or(z.literal("")),
  phone: z.string().regex(phoneRegex, "مثال: +201012345678"),
  phone2: z.string().regex(phoneRegex, "مثال: +201012345678").optional().or(z.literal("")),
  email: z.string().email("بريد إلكتروني غير صالح").optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  governorateId: z.string().optional().or(z.literal("")),
  assignedLawyerId: z.string().optional().or(z.literal("")),
  notes: z.string().max(500, "الحد الأقصى ٥٠٠ حرف").optional().or(z.literal("")),
  isActive: z.boolean(),
};

const individualEditSchema = z.object({
  clientType: z.literal("individual"),
  ...sharedEditFields,
  nationalId: z
    .string()
    .refine((v) => v === "" || (v.length === 14 && /^[23]\d{13}$/.test(v)), "الرقم القومي يجب أن يتكون من ١٤ رقماً ويبدأ بـ ٢ أو ٣")
    .optional()
    .or(z.literal("")),
});

const companyEditSchema = z.object({
  clientType: z.literal("company"),
  ...sharedEditFields,
  companyName: z.string().min(2, "اسم الشركة أو الجهة مطلوب"),
  taxId: z.string().optional().or(z.literal("")),
});

type IndividualEditValues = z.infer<typeof individualEditSchema>;
type CompanyEditValues    = z.infer<typeof companyEditSchema>;
type EditFormValues       = IndividualEditValues | CompanyEditValues;

// ─────────────────────────────────────────────────────────────────────────────
// 3. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_CLIENT_INDIVIDUAL: IClientDetail = {
  _id: "cl1",
  fullNameAr: "أحمد منصور كمال",
  fullNameEn: "Ahmed Mansour Kamal",
  clientType: "individual",
  nationalId: "29901011234567",
  phone: "+201012345678",
  phone2: "",
  email: "ahmed@email.com",
  address: "١٢ شارع الجمهورية، مصر الجديدة، القاهرة",
  governorate: { _id: "g1", nameAr: "القاهرة" },
  assignedLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
  notes: "موكل قديم — يفضل التواصل عبر الواتساب.",
  isActive: true,
  createdAt: "2024-03-15T10:00:00Z",
  updatedAt: "2025-01-10T11:00:00Z",
};

const MOCK_CLIENT_COMPANY: IClientDetail = {
  _id: "cl2",
  fullNameAr: "شركة النيل للتجارة والتوريدات",
  fullNameEn: "Nile Trading & Supplies Co.",
  clientType: "company",
  companyName: "شركة النيل للتجارة والتوريدات",
  taxId: "123456789",
  phone: "+20222345678",
  phone2: "+201198765432",
  email: "info@niletrading.eg",
  address: "٤٥ شارع التحرير، الدقي، الجيزة",
  governorate: { _id: "g2", nameAr: "الجيزة" },
  assignedLawyer: { _id: "u1", firstName: "محمد", lastName: "السيد" },
  notes: "موكل ذو أولوية — نزاعات تجارية متكررة.",
  isActive: true,
  createdAt: "2024-01-10T09:00:00Z",
  updatedAt: "2025-02-20T14:00:00Z",
};

const MOCK_GOVERNORATES: IGovernorate[] = [
  { _id: "g1", nameAr: "القاهرة" },
  { _id: "g2", nameAr: "الجيزة" },
  { _id: "g3", nameAr: "الإسكندرية" },
  { _id: "g4", nameAr: "الدقهلية" },
  { _id: "g5", nameAr: "الشرقية" },
  { _id: "g6", nameAr: "المنوفية" },
];

const MOCK_LAWYERS: ILawyer[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد",  role: "firm_admin" },
  { _id: "u2", firstName: "رامي",  lastName: "حسن",    role: "lawyer" },
  { _id: "u3", firstName: "نورا",  lastName: "أحمد",   role: "lawyer" },
];

// ─────────────────────────────────────────────────────────────────────────────
// 4. MOCK RTK QUERY HOOK
// ─────────────────────────────────────────────────────────────────────────────

interface MutationResult {
  mutate: (id: string, dto: IUpdateClientDto) => Promise<IClientDetail>;
  isLoading: boolean;
}

function useUpdateClientMutation(simulateError: boolean): MutationResult {
  const [isLoading, setIsLoading] = useState(false);

  const mutate = async (id: string, dto: IUpdateClientDto): Promise<IClientDetail> => {
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setIsLoading(false);
    if (simulateError) {
      throw { data: { message: "تعذّر الاتصال بالخادم. يرجى المحاولة مجدداً." } };
    }
    console.log("[Mock PATCH] /clients/", id, dto);
    return { ...MOCK_CLIENT_INDIVIDUAL, ...dto, _id: id, updatedAt: new Date().toISOString() };
  };

  return { mutate, isLoading };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. NATIONAL ID PARSING HELPER
// ─────────────────────────────────────────────────────────────────────────────

const GOV_CODE_MAP: Record<string, string> = {
  "01": "القاهرة", "02": "الإسكندرية", "03": "بورسعيد", "04": "السويس",
  "11": "دمياط",   "12": "الدقهلية",   "13": "الشرقية",  "14": "القليوبية",
  "15": "كفر الشيخ","16": "الغربية",   "17": "المنوفية", "18": "البحيرة",
  "19": "الإسماعيلية","21": "الجيزة", "23": "بني سويف",  "24": "الفيوم",
  "25": "المنيا",   "26": "أسيوط",     "27": "سوهاج",    "28": "قنا",
  "29": "أسوان",    "31": "الوادي الجديد","88": "أجنبي",
};

function parseNationalId(id: string): { birthDate: string | null; governorate: string | null; isValid: boolean } {
  if (id.length !== 14 || !/^[23]\d{13}$/.test(id)) return { birthDate: null, governorate: null, isValid: false };
  const century = id[0] === "2" ? "19" : "20";
  const yy = id.substring(1, 3);
  const mm = id.substring(3, 5);
  const dd = id.substring(5, 7);
  const govCode = id.substring(7, 9);
  return {
    birthDate: `${dd}/${mm}/${century}${yy}`,
    governorate: GOV_CODE_MAP[govCode] ?? null,
    isValid: true,
  };
}

function getInitials(name: string): string {
  const p = name.trim().split(" ");
  return p.length >= 2 ? `${p[0]?.[0] ?? ""}${p[1]?.[0] ?? ""}` : name.substring(0, 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TOAST
// ─────────────────────────────────────────────────────────────────────────────

interface ToastState { message: string; description?: string; type: "success" | "error" | "info"; visible: boolean }

function useToast() {
  const [toast, setToast] = useState<ToastState>({ message: "", type: "success", visible: false });
  const show = useCallback((msg: string, opts?: { description?: string; type?: ToastState["type"] }) => {
    setToast({ message: msg, description: opts?.description, type: opts?.type ?? "success", visible: true });
    setTimeout(() => setToast((p) => ({ ...p, visible: false })), opts?.type === "error" ? 6000 : 4000);
  }, []);
  return { toast, show };
}

function ToastDisplay({ toast }: { toast: ToastState }) {
  const bg = toast.type === "success" ? "bg-[#1A7F5A]" : toast.type === "error" ? "bg-[#B91C1C]" : "bg-[#1D4ED8]";
  return (
    <div className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[999] transition-all duration-300 ${toast.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"}`}>
      <div className={`${bg} text-white rounded-xl px-5 py-3 shadow-xl min-w-[240px]`}>
        <p className="text-sm font-semibold">{toast.message}</p>
        {toast.description && <p className="text-white/80 text-xs mt-0.5">{toast.description}</p>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. SHELL (Sidebar + Topbar — identical to other Module 3 screens)
// ─────────────────────────────────────────────────────────────────────────────

function Sidebar() {
  const groups = [
    { label: "الرئيسية", items: [{ icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
    { label: "إدارة القضايا", items: [
        { icon: Users, label: "العملاء", active: true },
        { icon: ScrollText, label: "التوكيلات", active: false },
        { icon: Briefcase, label: "القضايا", active: false },
        { icon: CalendarDays, label: "الجلسات", active: false },
    ]},
    { label: "التشغيل", items: [
        { icon: CheckSquare, label: "المهام", active: false },
        { icon: Wallet, label: "المالية", active: false },
    ]},
    { label: "الإعدادات", items: [{ icon: Settings2, label: "إعدادات المكتب", active: false }] },
  ];
  return (
    <aside className="fixed top-0 right-0 h-screen w-[260px] bg-[#0F2544] flex flex-col z-50">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <div className="w-10 h-10 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-base shrink-0">ح</div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-sm truncate">مكتب الحق للمحاماة</p>
          <p className="text-white/45 text-xs">Al-Haq Law</p>
        </div>
      </div>
      <nav className="flex-1 px-2 py-3 overflow-y-auto">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] font-medium uppercase tracking-widest px-3 mb-1 mt-3 first:mt-1">{g.label}</p>
            {g.items.map((item) => (
              <button key={item.label} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-0.5 transition-colors ${item.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/8"}`}>
                <item.icon className="w-4 h-4 shrink-0" />{item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-xs font-semibold shrink-0">م</div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium truncate">محمد السيد</p>
          <p className="text-white/45 text-xs">مدير المكتب</p>
        </div>
        <button className="text-white/35 hover:text-white p-1 rounded transition-colors"><LogOut className="w-4 h-4" /></button>
      </div>
    </aside>
  );
}

function Topbar({ clientName }: { clientName: string }) {
  return (
    <header className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-40">
      <nav className="flex items-center gap-1.5 text-sm text-[#6B7280]">
        <span>الرئيسية</span>
        <ChevronLeft className="w-3.5 h-3.5" />
        <button className="hover:text-[#0F2544] transition-colors">الموكلون</button>
        <ChevronLeft className="w-3.5 h-3.5" />
        <button className="hover:text-[#0F2544] transition-colors truncate max-w-[180px]">{clientName}</button>
        <ChevronLeft className="w-3.5 h-3.5" />
        <span className="text-[#0F2544] font-semibold">تعديل البيانات</span>
      </nav>
      <div className="flex items-center gap-2">
        <button className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-neutral-100 transition-colors"><Search className="w-4 h-4" /></button>
        <div className="relative">
          <button className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-neutral-100 transition-colors"><Bell className="w-4 h-4" /></button>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
        </div>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-semibold cursor-pointer">م</div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. FORM ATOMS
// ─────────────────────────────────────────────────────────────────────────────

const inputCls =
  "w-full h-10 rounded-lg border border-[#E4E2DC] bg-white px-3 text-sm text-neutral-800 font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50 disabled:text-neutral-400 transition-colors placeholder:text-neutral-300";
const selectCls =
  "w-full h-10 rounded-lg border border-[#E4E2DC] bg-white px-3 text-sm text-neutral-800 font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50 cursor-pointer";
const textareaCls =
  "w-full rounded-lg border border-[#E4E2DC] bg-white px-3 py-2.5 text-sm text-neutral-800 font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50 resize-y placeholder:text-neutral-300";

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  fullWidth?: boolean;
}

function Field({ label, required, error, children, fullWidth }: FieldProps) {
  return (
    <div className={fullWidth ? "col-span-2" : ""}>
      <label className="block text-xs font-medium text-neutral-700 mb-1">
        {label}{required && <span className="text-red-500 mr-0.5">*</span>}
      </label>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
          <AlertCircle className="w-3 h-3 shrink-0" />{error}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. CLIENT TYPE READ-ONLY BANNER
// ─────────────────────────────────────────────────────────────────────────────

function ClientTypeReadOnlyBanner({ clientType }: { clientType: ClientType }) {
  const isCompany = clientType === "company";
  return (
    <div className="flex items-center justify-between bg-neutral-50 rounded-lg border border-[#E4E2DC] p-3 mb-5">
      <div className="flex items-center gap-2.5">
        {isCompany
          ? <Building2 className="w-4 h-4 text-violet-600" />
          : <User className="w-4 h-4 text-sky-600" />}
        <span className="text-sm text-neutral-700">
          نوع الموكل:{" "}
          <span className={`font-semibold ${isCompany ? "text-violet-700" : "text-sky-700"}`}>
            {isCompany ? "شركة / جهة" : "فرد"}
          </span>
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-neutral-400">
        <Lock className="w-3.5 h-3.5" />
        <span className="text-xs">لا يمكن تغيير نوع الموكل بعد الإنشاء</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. NATIONAL ID FIELD (with live counter + parse card)
// ─────────────────────────────────────────────────────────────────────────────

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
    len === 0 ? "text-neutral-400"
    : len < 10 ? "text-neutral-500"
    : len < 14 ? "text-amber-600"
    : /^[23]\d{13}$/.test(value) ? "text-green-600"
    : "text-red-600";

  const parsed = len === 14 ? parseNationalId(value) : null;

  return (
    <div>
      <div className="relative">
        <input
          type="text" inputMode="numeric" dir="ltr" maxLength={14}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 14))}
          onBlur={onBlur}
          disabled={disabled}
          placeholder="29XXXXXXXXXXXX"
          className={`${inputCls} font-mono pr-3 pl-14`}
        />
        <span className={`absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-mono tabular-nums ${counterColor}`}>
          {len}/١٤
        </span>
      </div>
      {error && !parsed?.isValid && (
        <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
          <AlertCircle className="w-3 h-3 shrink-0" />{error}
        </p>
      )}
      {parsed?.isValid && (
        <div className="mt-1.5 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2 flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <p className="text-xs text-sky-700">
            <span className="font-medium">الميلاد:</span> {parsed.birthDate}
            {parsed.governorate && <> | <span className="font-medium">المحافظة:</span> {parsed.governorate}</>}
          </p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. INDIVIDUAL EDIT FIELDS (Tab 1)
// ─────────────────────────────────────────────────────────────────────────────

interface IndividualEditFieldsProps {
  form: ReturnType<typeof useForm<IndividualEditValues>>;
  disabled: boolean;
}

function IndividualEditFields({ form, disabled }: IndividualEditFieldsProps) {
  const { register, control, formState: { errors } } = form;

  return (
    <div className="space-y-5">
      {/* Identity */}
      <div>
        <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">بيانات التعريف</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="الاسم الكامل بالعربية" required error={errors.fullNameAr?.message}>
            <input {...register("fullNameAr")} disabled={disabled} placeholder="مثال: أحمد محمد علي" className={inputCls} />
          </Field>
          <Field label="الاسم الكامل بالإنجليزية" error={errors.fullNameEn?.message}>
            <input {...register("fullNameEn")} disabled={disabled} dir="ltr" placeholder="Ahmed Mohamed Ali" className={inputCls} />
          </Field>
          <Field label="الرقم القومي" error={errors.nationalId?.message} fullWidth>
            <Controller name="nationalId" control={control}
              render={({ field }) => (
                <NationalIdField value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur}
                  error={errors.nationalId?.message} disabled={disabled} />
              )} />
          </Field>
        </div>
      </div>

      {/* Contact */}
      <div>
        <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">بيانات التواصل</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="رقم الهاتف الأساسي" required error={errors.phone?.message}>
            <input {...register("phone")} disabled={disabled} dir="ltr" placeholder="+201012345678" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="رقم الهاتف الثانوي" error={errors.phone2?.message}>
            <input {...register("phone2")} disabled={disabled} dir="ltr" placeholder="+201012345678" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="البريد الإلكتروني" error={errors.email?.message}>
            <input {...register("email")} disabled={disabled} type="email" dir="ltr" placeholder="example@email.com" className={inputCls} />
          </Field>
          <Field label="المحافظة">
            <select {...register("governorateId")} disabled={disabled} className={selectCls}>
              <option value="">اختر المحافظة</option>
              {MOCK_GOVERNORATES.map((g) => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
            </select>
          </Field>
          <Field label="العنوان التفصيلي" fullWidth>
            <textarea {...register("address")} disabled={disabled} rows={2}
              placeholder="الشارع، الحي، المدينة..." className={textareaCls} />
          </Field>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. COMPANY EDIT FIELDS (Tab 1)
// ─────────────────────────────────────────────────────────────────────────────

interface CompanyEditFieldsProps {
  form: ReturnType<typeof useForm<CompanyEditValues>>;
  disabled: boolean;
}

function CompanyEditFields({ form, disabled }: CompanyEditFieldsProps) {
  const { register, formState: { errors } } = form;

  return (
    <div className="space-y-5">
      {/* Company identity */}
      <div>
        <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">بيانات الشركة</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="اسم الشركة / الجهة" required error={errors.companyName?.message} fullWidth>
            <input {...register("companyName")} disabled={disabled} placeholder="مثال: شركة النيل للتجارة" className={inputCls} />
          </Field>
          <Field label="الرقم الضريبي" error={errors.taxId?.message}>
            <input {...register("taxId")} disabled={disabled} dir="ltr" placeholder="123456789" className={`${inputCls} font-mono`} />
          </Field>
          <div /> {/* spacer */}
          <Field label="اسم جهة التواصل بالعربية" required error={errors.fullNameAr?.message}>
            <input {...register("fullNameAr")} disabled={disabled} placeholder="اسم المسؤول القانوني" className={inputCls} />
          </Field>
          <Field label="اسم جهة التواصل بالإنجليزية" error={errors.fullNameEn?.message}>
            <input {...register("fullNameEn")} disabled={disabled} dir="ltr" placeholder="Legal contact name" className={inputCls} />
          </Field>
        </div>
      </div>

      {/* Contact */}
      <div>
        <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">بيانات التواصل</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="رقم الهاتف الأساسي" required error={errors.phone?.message}>
            <input {...register("phone")} disabled={disabled} dir="ltr" placeholder="+201012345678" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="رقم الهاتف الثانوي" error={errors.phone2?.message}>
            <input {...register("phone2")} disabled={disabled} dir="ltr" placeholder="+201012345678" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="البريد الإلكتروني" error={errors.email?.message}>
            <input {...register("email")} disabled={disabled} type="email" dir="ltr" placeholder="info@company.eg" className={inputCls} />
          </Field>
          <Field label="المحافظة">
            <select {...register("governorateId")} disabled={disabled} className={selectCls}>
              <option value="">اختر المحافظة</option>
              {MOCK_GOVERNORATES.map((g) => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
            </select>
          </Field>
          <Field label="العنوان التفصيلي" fullWidth>
            <textarea {...register("address")} disabled={disabled} rows={2}
              placeholder="الشارع، الحي، المدينة..." className={textareaCls} />
          </Field>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. SETTINGS TAB (Tab 2)
// ─────────────────────────────────────────────────────────────────────────────

interface SettingsTabProps {
  isActiveValue: boolean;
  onToggleActive: (v: boolean) => void;
  assignedLawyerId: string;
  onChangeLawyer: (id: string) => void;
  notesValue: string;
  onChangeNotes: (v: string) => void;
  notesError?: string;
  disabled: boolean;
}

function SettingsTab({
  isActiveValue, onToggleActive, assignedLawyerId, onChangeLawyer,
  notesValue, onChangeNotes, notesError, disabled,
}: SettingsTabProps) {
  const currentLawyer = MOCK_LAWYERS.find((l) => l._id === assignedLawyerId);
  const noteCount = notesValue.length;
  const counterColor = noteCount > 450 ? "text-red-500" : noteCount > 350 ? "text-amber-600" : "text-neutral-400";

  return (
    <div className="space-y-6">
      {/* Assigned Lawyer */}
      <div className="bg-white rounded-xl border border-[#E4E2DC] p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[#0F2544]/8 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-[#0F2544]" />
          </div>
          <h4 className="text-sm font-semibold text-neutral-700">المحامي المسؤول</h4>
        </div>

        {currentLawyer && (
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold shrink-0">
              {currentLawyer.firstName[0]}
            </div>
            <span className="text-sm font-medium text-neutral-800">{currentLawyer.firstName} {currentLawyer.lastName}</span>
            <span className="text-xs text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded-full">
              {currentLawyer.role === "firm_admin" ? "مدير المكتب" : "محامي"}
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChangeLawyer("")}
              className="mr-auto text-neutral-400 hover:text-red-500 transition-colors disabled:opacity-40"
              title="إلغاء التعيين"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <select
          value={assignedLawyerId}
          onChange={(e) => onChangeLawyer(e.target.value)}
          disabled={disabled}
          className={`${selectCls} mt-1`}
        >
          <option value="">بدون محامٍ مسؤول</option>
          {MOCK_LAWYERS.map((l) => (
            <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>
          ))}
        </select>
      </div>

      {/* Client Status */}
      <div className="bg-white rounded-xl border border-[#E4E2DC] p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isActiveValue ? "bg-green-50" : "bg-red-50"}`}>
            {isActiveValue ? <UserCheck className="w-3.5 h-3.5 text-green-600" /> : <UserX className="w-3.5 h-3.5 text-red-500" />}
          </div>
          <h4 className="text-sm font-semibold text-neutral-700">حالة الموكل</h4>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm font-medium ${isActiveValue ? "text-green-700" : "text-red-600"}`}>
              {isActiveValue ? "الموكل نشط — يظهر في قوائم البحث" : "الموكل غير نشط — مخفي من قوائم البحث"}
            </p>
            {!isActiveValue && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-2 inline-block">
                إيقاف الموكل لن يؤثر على قضاياه المرتبطة
              </p>
            )}
          </div>
          {/* Toggle switch */}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onToggleActive(!isActiveValue)}
            role="switch"
            aria-checked={isActiveValue}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 mr-4 disabled:opacity-50 ${isActiveValue ? "bg-green-500" : "bg-neutral-300"}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all ${isActiveValue ? "right-0.5" : "right-5"}`} />
          </button>
        </div>
      </div>

      {/* Notes */}
      <div className="bg-white rounded-xl border border-[#E4E2DC] p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
            <StickyNote className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <h4 className="text-sm font-semibold text-neutral-700">ملاحظات</h4>
        </div>
        <textarea
          value={notesValue}
          onChange={(e) => onChangeNotes(e.target.value)}
          disabled={disabled}
          rows={4}
          maxLength={500}
          placeholder="أي معلومات إضافية عن الموكل..."
          className={textareaCls}
        />
        {notesError && (
          <p className="flex items-center gap-1 text-xs text-red-600 mt-1">
            <AlertCircle className="w-3 h-3 shrink-0" />{notesError}
          </p>
        )}
        <div className="flex justify-end mt-1">
          <span className={`text-[11px] tabular-nums ${counterColor}`}>{noteCount} / ٥٠٠ حرف</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. DISCARD CONFIRM BANNER (inline, not a nested dialog)
// ─────────────────────────────────────────────────────────────────────────────

interface DiscardConfirmBannerProps {
  onDiscard: () => void;
  onKeepEditing: () => void;
}

function DiscardConfirmBanner({ onDiscard, onKeepEditing }: DiscardConfirmBannerProps) {
  return (
    <div className="mx-0 mb-3 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start justify-between gap-3">
      <p className="text-sm text-amber-800 leading-relaxed flex-1">
        لديك تغييرات غير محفوظة. هل تريد الإغلاق وتجاهل التعديلات؟
      </p>
      <div className="flex items-center gap-2 shrink-0">
        <button onClick={onKeepEditing}
          className="h-8 px-3 text-xs font-medium text-neutral-700 border border-[#E4E2DC] rounded-lg bg-white hover:bg-neutral-50 transition-colors whitespace-nowrap">
          تراجع
        </button>
        <button onClick={onDiscard}
          className="h-8 px-3 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap">
          تجاهل وإغلاق
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. DEV CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

function DevControlsPanel({ controls, onChange }: {
  controls: DevControlsState;
  onChange: (p: Partial<DevControlsState>) => void;
}) {
  return (
    <div className="fixed bottom-4 left-4 bg-[#071829]/95 text-white rounded-xl p-3.5 z-50 min-w-[210px] backdrop-blur-sm">
      <p className="text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest mb-2.5">⚡ Dev Controls</p>

      {/* Client Type */}
      <div className="flex items-center justify-between mb-2 gap-2">
        <span className="text-xs text-white/70">نوع الموكل</span>
        <div className="flex gap-1">
          {(["individual", "company"] as ClientType[]).map((t) => (
            <button key={t} onClick={() => onChange({ clientType: t })}
              className={`text-[10px] px-2 py-1 rounded ${controls.clientType === t ? "bg-[#C9A84C] text-[#071829]" : "bg-neutral-700 text-white/60"}`}>
              {t === "individual" ? "فرد" : "شركة"}
            </button>
          ))}
        </div>
      </div>

      {/* Simulate Error */}
      <div className="flex items-center justify-between mb-2 gap-3">
        <span className="text-xs text-white/70">محاكاة خطأ</span>
        <button role="switch" aria-checked={controls.simulateError} onClick={() => onChange({ simulateError: !controls.simulateError })}
          className={`relative w-8 h-[18px] rounded-full transition-colors ${controls.simulateError ? "bg-red-500" : "bg-neutral-600"}`}>
          <span className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-all ${controls.simulateError ? "right-0.5" : "right-[14px]"}`} />
        </button>
      </div>

      {/* Start Dirty */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-white/70">حالة معدّلة</span>
        <button role="switch" aria-checked={controls.startDirty} onClick={() => onChange({ startDirty: !controls.startDirty })}
          className={`relative w-8 h-[18px] rounded-full transition-colors ${controls.startDirty ? "bg-[#C9A84C]" : "bg-neutral-600"}`}>
          <span className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-all ${controls.startDirty ? "right-0.5" : "right-[14px]"}`} />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. EDIT CLIENT DIALOG  (primary export — embed in 3.1 / 3.3)
// ─────────────────────────────────────────────────────────────────────────────

interface EditClientDialogProps {
  client: IClientDetail;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updated: IClientDetail) => void;
  simulateError?: boolean;
  showToast: (msg: string, opts?: { description?: string; type?: "success" | "error" | "info" }) => void;
}

export function EditClientDialog({
  client, isOpen, onClose, onSuccess, simulateError = false, showToast,
}: EditClientDialogProps) {
  const [activeTab, setActiveTab] = useState<EditTab>("data");
  const [showDiscard, setShowDiscard] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isCompany = client.clientType === "company";
  const { mutate: updateClient } = useUpdateClientMutation(simulateError);

  // ── Individual form ──────────────────────────────────────────────────────
  const indForm = useForm<IndividualEditValues>({
    resolver: zodResolver(individualEditSchema),
    defaultValues: {
      clientType: "individual",
      fullNameAr: client.fullNameAr,
      fullNameEn: client.fullNameEn ?? "",
      nationalId: client.nationalId ?? "",
      phone: client.phone,
      phone2: client.phone2 ?? "",
      email: client.email ?? "",
      address: client.address ?? "",
      governorateId: client.governorate?._id ?? "",
      assignedLawyerId: client.assignedLawyer?._id ?? "",
      notes: client.notes ?? "",
      isActive: client.isActive,
    },
    mode: "onBlur",
  });

  // ── Company form ─────────────────────────────────────────────────────────
  const compForm = useForm<CompanyEditValues>({
    resolver: zodResolver(companyEditSchema),
    defaultValues: {
      clientType: "company",
      companyName: client.companyName ?? "",
      taxId: client.taxId ?? "",
      fullNameAr: client.fullNameAr,
      fullNameEn: client.fullNameEn ?? "",
      phone: client.phone,
      phone2: client.phone2 ?? "",
      email: client.email ?? "",
      address: client.address ?? "",
      governorateId: client.governorate?._id ?? "",
      assignedLawyerId: client.assignedLawyer?._id ?? "",
      notes: client.notes ?? "",
      isActive: client.isActive,
    },
    mode: "onBlur",
  });

  const activeForm = isCompany ? compForm : indForm;
  const isDirty = activeForm.formState.isDirty;

  // Reset when client changes
  useEffect(() => {
    if (!isOpen) return;
    indForm.reset({
      clientType: "individual",
      fullNameAr: client.fullNameAr,
      fullNameEn: client.fullNameEn ?? "",
      nationalId: client.nationalId ?? "",
      phone: client.phone,
      phone2: client.phone2 ?? "",
      email: client.email ?? "",
      address: client.address ?? "",
      governorateId: client.governorate?._id ?? "",
      assignedLawyerId: client.assignedLawyer?._id ?? "",
      notes: client.notes ?? "",
      isActive: client.isActive,
    });
    compForm.reset({
      clientType: "company",
      companyName: client.companyName ?? "",
      taxId: client.taxId ?? "",
      fullNameAr: client.fullNameAr,
      fullNameEn: client.fullNameEn ?? "",
      phone: client.phone,
      phone2: client.phone2 ?? "",
      email: client.email ?? "",
      address: client.address ?? "",
      governorateId: client.governorate?._id ?? "",
      assignedLawyerId: client.assignedLawyer?._id ?? "",
      notes: client.notes ?? "",
      isActive: client.isActive,
    });
    setActiveTab("data");
    setShowDiscard(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, client._id]);

  function handleCancelClick() {
    if (isDirty) { setShowDiscard(true); return; }
    onClose();
  }

  function handleDiscard() { setShowDiscard(false); onClose(); }
  function handleKeepEditing() { setShowDiscard(false); }

  async function doSubmit(values: EditFormValues) {
    setSubmitting(true);
    try {
      const dto: IUpdateClientDto = {
        fullNameAr:       values.fullNameAr,
        fullNameEn:       values.fullNameEn || undefined,
        phone:            values.phone,
        phone2:           values.phone2 || undefined,
        email:            values.email || undefined,
        address:          values.address || undefined,
        governorateId:    values.governorateId || undefined,
        assignedLawyerId: values.assignedLawyerId || undefined,
        notes:            values.notes || undefined,
        isActive:         values.isActive,
        ...("nationalId"  in values ? { nationalId:  values.nationalId || undefined } : {}),
        ...("companyName" in values ? { companyName: values.companyName } : {}),
        ...("taxId"       in values ? { taxId:       (values as CompanyEditValues).taxId || undefined } : {}),
      };
      const updated = await updateClient(client._id, dto);
      showToast("تم حفظ التعديلات بنجاح");
      onSuccess(updated);
      onClose();
    } catch (error) {
      const msg = (error as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      showToast("فشل الحفظ", { description: msg, type: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  // Settings tab — watch values managed separately to keep type safety clean
  const indIsActive      = indForm.watch("isActive");
  const indLawyerId      = indForm.watch("assignedLawyerId") ?? "";
  const indNotes         = indForm.watch("notes") ?? "";
  const compIsActive     = compForm.watch("isActive");
  const compLawyerId     = compForm.watch("assignedLawyerId") ?? "";
  const compNotes        = compForm.watch("notes") ?? "";

  if (!isOpen) return null;

  const tabCls = (key: EditTab) =>
    `px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap ${
      activeTab === key
        ? "border-[#0F2544] text-[#0F2544]"
        : "border-transparent text-neutral-500 hover:text-neutral-800"
    }`;

  return (
    <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4" onClick={() => { if (!isDirty) onClose(); else setShowDiscard(true); }}>
      <div className="bg-white rounded-xl w-full max-w-2xl shadow-2xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}>

        {/* ── Dialog Header ───────────────────────────────────────────── */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-[#E4E2DC]">
          <div className="flex items-start gap-3">
            {/* Client mini-avatar */}
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${isCompany ? "bg-violet-100 text-violet-700" : "bg-sky-100 text-sky-700"}`}>
              {isCompany ? <Building2 className="w-5 h-5" /> : getInitials(client.fullNameAr)}
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#0F2544]">
                تعديل بيانات: <span className="text-[#0F2544]">{client.fullNameAr}</span>
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                يمكنك تعديل جميع البيانات باستثناء نوع الموكل
              </p>
            </div>
          </div>
          <button onClick={handleCancelClick}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 transition-colors mt-0.5">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Body ────────────────────────────────────────────────────── */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {/* Read-only type banner */}
          <ClientTypeReadOnlyBanner clientType={client.clientType} />

          {/* Internal tabs */}
          <div className="flex border-b border-[#E4E2DC] mb-5">
            <button className={tabCls("data")}    onClick={() => setActiveTab("data")}>البيانات الأساسية</button>
            <button className={tabCls("settings")} onClick={() => setActiveTab("settings")}>الإعدادات</button>
            {isDirty && (
              <span className="mr-auto self-center text-[11px] font-medium text-amber-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                تغييرات غير محفوظة
              </span>
            )}
          </div>

          {/* Tab 1 — Data */}
          {activeTab === "data" && (
            <>
              {isCompany
                ? <CompanyEditFields form={compForm} disabled={submitting} />
                : <IndividualEditFields form={indForm} disabled={submitting} />}
            </>
          )}

          {/* Tab 2 — Settings */}
          {activeTab === "settings" && (
            isCompany ? (
              <SettingsTab
                isActiveValue={compIsActive}
                onToggleActive={(v) => compForm.setValue("isActive", v, { shouldDirty: true })}
                assignedLawyerId={compLawyerId}
                onChangeLawyer={(id) => compForm.setValue("assignedLawyerId", id, { shouldDirty: true })}
                notesValue={compNotes}
                onChangeNotes={(v) => compForm.setValue("notes", v, { shouldDirty: true })}
                notesError={compForm.formState.errors.notes?.message}
                disabled={submitting}
              />
            ) : (
              <SettingsTab
                isActiveValue={indIsActive}
                onToggleActive={(v) => indForm.setValue("isActive", v, { shouldDirty: true })}
                assignedLawyerId={indLawyerId}
                onChangeLawyer={(id) => indForm.setValue("assignedLawyerId", id, { shouldDirty: true })}
                notesValue={indNotes}
                onChangeNotes={(v) => indForm.setValue("notes", v, { shouldDirty: true })}
                notesError={indForm.formState.errors.notes?.message}
                disabled={submitting}
              />
            )
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────── */}
        <div className="px-6 pb-5 border-t border-[#E4E2DC] pt-4">
          {/* Inline discard confirm */}
          {showDiscard && (
            <DiscardConfirmBanner onDiscard={handleDiscard} onKeepEditing={handleKeepEditing} />
          )}

          <div className="flex items-center gap-3">
            {/* Save button */}
            <button
              type="button"
              disabled={submitting}
              onClick={isCompany
                ? compForm.handleSubmit(doSubmit)
                : indForm.handleSubmit(doSubmit)}
              title={isDirty ? "لديك تغييرات غير محفوظة" : undefined}
              className="h-9 px-5 flex items-center gap-2 text-sm font-semibold text-white bg-[#0F2544] rounded-lg hover:bg-[#071829] transition-colors disabled:opacity-60 relative"
            >
              {submitting
                ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</>
                : <>
                    حفظ التعديلات
                    {isDirty && <span className="w-2 h-2 bg-amber-400 rounded-full mr-1" />}
                  </>}
            </button>

            {/* Cancel */}
            <button
              type="button"
              disabled={submitting}
              onClick={handleCancelClick}
              className="h-9 px-4 text-sm font-medium text-neutral-600 border border-[#E4E2DC] rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50"
            >
              إلغاء
            </button>

            {/* Validation hint */}
            {(Object.keys(activeForm.formState.errors).length > 0) && (
              <p className="mr-auto text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                يرجى تصحيح الأخطاء أولاً
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 17. PAGE WRAPPER  (default export — for standalone preview / demo)
// ─────────────────────────────────────────────────────────────────────────────

// Simulated "live" client record that updates on success
function useLiveClient(initial: IClientDetail) {
  const [client, setClient] = useState<IClientDetail>(initial);
  useEffect(() => { setClient(initial); }, [initial._id]);
  return { client, update: setClient };
}

export default function ClientEditDialogPage() {
  const [devControls, setDevControls] = useState<DevControlsState>({
    clientType: "individual",
    simulateError: false,
    startDirty: false,
  });
  const [dialogOpen, setDialogOpen] = useState(true);
  const { toast, show: showToast } = useToast();

  const baseClient = devControls.clientType === "company" ? MOCK_CLIENT_COMPANY : MOCK_CLIENT_INDIVIDUAL;
  const { client, update: updateClient } = useLiveClient(baseClient);

  // Re-open dialog when type switches in dev controls
  useEffect(() => { setDialogOpen(true); }, [devControls.clientType]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8F7F4] font-[Cairo,sans-serif]">
      <Sidebar />
      <Topbar clientName={client.fullNameAr} />

      {/* Background page content (dimmed behind dialog) */}
      <main className="mr-[260px] mt-14 px-8 py-6">
        {/* Simulated client detail hero behind the dialog */}
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-6 opacity-40 pointer-events-none select-none">
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${client.clientType === "company" ? "bg-violet-100" : "bg-sky-100"}`}>
              {client.clientType === "company"
                ? <Building2 className="w-7 h-7 text-violet-600" />
                : <span className="text-sky-700 text-lg font-bold">{getInitials(client.fullNameAr)}</span>}
            </div>
            <div>
              <p className="text-xl font-bold text-[#0F2544]">{client.fullNameAr}</p>
              <p className="text-sm text-neutral-400">{client.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <Phone className="w-3.5 h-3.5 text-neutral-400" />
                <span className="font-mono text-sm" dir="ltr">{client.phone}</span>
                {client.governorate && (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-neutral-400 mr-2" />
                    <span className="text-sm">{client.governorate.nameAr}</span>
                  </>
                )}
              </div>
            </div>
            <div className="mr-auto flex items-center gap-2">
              <button className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium text-[#0F2544] border-2 border-[#0F2544] rounded-lg opacity-50">
                <Pencil className="w-4 h-4" />تعديل البيانات
              </button>
            </div>
          </div>
        </div>

        {/* Reopen button if dialog is closed */}
        {!dialogOpen && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={() => setDialogOpen(true)}
              className="h-10 px-6 bg-[#0F2544] text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-[#071829] transition-colors"
            >
              <Pencil className="w-4 h-4" />فتح نافذة التعديل
            </button>
          </div>
        )}
      </main>

      {/* THE DIALOG */}
      <EditClientDialog
        client={client}
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSuccess={(updated) => { updateClient(updated); }}
        simulateError={devControls.simulateError}
        showToast={showToast}
      />

      <ToastDisplay toast={toast} />

      <DevControlsPanel
        controls={devControls}
        onChange={(p) => setDevControls((prev) => ({ ...prev, ...p }))}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// REAL-PROJECT REPLACEMENT NOTES
// ─────────────────────────────────────────────────────────────────────────────
//
// 1. Replace mock mutation with real RTK Query:
//    import { useUpdateClientMutation } from "@/features/clients/clientsApi";
//    const [updateClient, { isLoading }] = useUpdateClientMutation();
//    await updateClient({ id: client._id, body: dto }).unwrap();
//
// 2. Replace showToast with Sonner:
//    import { toast } from "sonner";
//    toast.success("تم حفظ التعديلات بنجاح");
//    toast.error("فشل الحفظ", { description: msg });
//
// 3. Export only EditClientDialog — remove the page wrapper:
//    // src/features/clients/components/EditClientDialog.tsx
//    export { EditClientDialog };
//
// 4. Consume from Screen 3.1 (table row):
//    const [editId, setEditId] = useState<string | null>(null);
//    const client = clients.find(c => c._id === editId);
//    <EditClientDialog client={client} isOpen={!!editId}
//      onClose={() => setEditId(null)} onSuccess={() => refetch()} showToast={showToast} />
//
// 5. Consume from Screen 3.3 (hero card):
//    <EditClientDialog client={client} isOpen={editOpen}
//      onClose={() => setEditOpen(false)} onSuccess={(u) => setClient(u)} showToast={showToast} />
//
// 6. Move schemas to: src/features/clients/schemas.ts
//    Move types to:   src/features/clients/types.ts
//
// 7. "startDirty" dev control → in the real project use:
//    indForm.setValue("fullNameAr", "...", { shouldDirty: true }) in useEffect
//    (only in development storybook / Cypress fixture setup)
// ─────────────────────────────────────────────────────────────────────────────
