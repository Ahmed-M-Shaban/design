"use client";

import React, { useState, useReducer, useEffect, useRef } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Search, Bell,
  ChevronLeft, CircleUser, ImageIcon, Lock, ShieldCheck, Monitor,
  Smartphone, Eye, EyeOff, Mail, MessageCircle, Newspaper,
  FileUp, Trash2, XCircle, Copy, Check, Loader2, AlertCircle,
  Shield, AlertTriangle, X, TrendingUp,
} from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// ─── TYPES ────────────────────────────────────────────────────────────────────

type UserRole = "firm_admin" | "lawyer" | "secretary";

interface IUserProfile {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  nationalId?: string;
  role: UserRole;
  avatarUrl?: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  preferences: {
    emailNotifications: boolean;
    whatsappNotifications: boolean;
    sessionReminderHours: 12 | 24 | 48;
    taskDueReminderDays: 1 | 2 | 3 | 7;
    weeklyDigest: boolean;
  };
}

interface IActiveSession {
  _id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  isCurrent: boolean;
}

// ─── ZOD SCHEMAS ──────────────────────────────────────────────────────────────

const profileSchema = z.object({
  firstName:  z.string().min(2, "الاسم الأول مطلوب"),
  lastName:   z.string().min(2, "اسم العائلة مطلوب"),
  phone:      z.string().regex(/^\+20[0-9]{10}$/, "مثال: +201012345678").optional().or(z.literal("")),
  nationalId: z.string().length(14).regex(/^\d{14}$/, "يجب أن يكون 14 رقماً").optional().or(z.literal("")),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "كلمة المرور الحالية مطلوبة"),
  newPassword:     z.string()
    .min(8, "٨ أحرف على الأقل")
    .regex(/[A-Z]/, "حرف كبير مطلوب")
    .regex(/[0-9]/, "رقم مطلوب")
    .regex(/[^A-Za-z0-9]/, "رمز خاص مطلوب"),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: "كلمتا المرور غير متطابقتين",
  path: ["confirmPassword"],
});

const notifPrefsSchema = z.object({
  emailNotifications:    z.boolean(),
  whatsappNotifications: z.boolean(),
  sessionReminderHours:  z.enum(["12","24","48"]),
  taskDueReminderDays:   z.enum(["1","2","3","7"]),
  weeklyDigest:          z.boolean(),
});

type ProfileForm        = z.infer<typeof profileSchema>;
type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
type NotifPrefsForm     = z.infer<typeof notifPrefsSchema>;

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const D = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const M = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "أمس";
  if (days < 7) return `منذ ${days} أيام`;
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const MOCK_USER_PROFILE: IUserProfile = {
  _id: "u1", firstName: "محمد", lastName: "السيد",
  email: "admin@alhaq.com", phone: "+201012345678", nationalId: "29901011234567",
  role: "firm_admin", avatarUrl: undefined,
  isEmailVerified: true, twoFactorEnabled: false,
  lastLoginAt: M(30),
  createdAt: "2024-03-10",
  preferences: {
    emailNotifications: true, whatsappNotifications: false,
    sessionReminderHours: 24, taskDueReminderDays: 2, weeklyDigest: true,
  },
};

const MOCK_SESSIONS: IActiveSession[] = [
  { _id: "sess1", userAgent: "Chrome 123 — Windows 11", ip: "197.48.xx.xx", createdAt: M(30),  isCurrent: true  },
  { _id: "sess2", userAgent: "Safari 17 — iPhone 15",   ip: "197.48.xx.xx", createdAt: D(-2), isCurrent: false },
];

// ─── TOAST ────────────────────────────────────────────────────────────────────

interface ToastMsg { id: string; type: "success" | "error" | "info"; title: string; desc?: string; }

function useToast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const add = (t: Omit<ToastMsg,"id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { ...t, id }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.type === "error" ? 6000 : 4000);
  };
  return {
    toasts,
    toast: {
      success: (title: string, desc?: string) => add({ type:"success", title, desc }),
      error:   (title: string, desc?: string) => add({ type:"error",   title, desc }),
      info:    (title: string, desc?: string) => add({ type:"info",    title, desc }),
    },
  };
}

function ToastContainer({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-2 w-72" dir="rtl">
      {toasts.map(t => (
        <div key={t.id} className={`rounded-xl px-4 py-3 shadow-lg text-white text-sm animate-slideUp ${t.type==="success"?"bg-[#1A7F5A]":t.type==="error"?"bg-[#B91C1C]":"bg-[#1D4ED8]"}`}>
          <div className="font-semibold">{t.title}</div>
          {t.desc && <div className="text-white/80 text-xs mt-0.5">{t.desc}</div>}
        </div>
      ))}
    </div>
  );
}

// ─── MOCK HOOKS ───────────────────────────────────────────────────────────────

function useGetProfileQuery(simulateLoading: boolean) {
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    if (simulateLoading) { setIsLoading(true); return; }
    const t = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(t);
  }, [simulateLoading]);
  return { data: MOCK_USER_PROFILE, isLoading };
}

function useMutation(simulateError: boolean, delay = 1200) {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = (cb: () => void) => ({
    unwrap: () => new Promise<void>((res, rej) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        if (simulateError) rej({ data: { message: "حدث خطأ في الخادم. يرجى المحاولة لاحقاً." } });
        else { cb(); res(); }
      }, delay);
    }),
  });
  return [mutate, { isLoading }] as const;
}

// ─── PASSWORD STRENGTH METER ──────────────────────────────────────────────────

function PasswordStrengthMeter({ password }: { password: string }) {
  const criteria = [
    { label: "٨ أحرف على الأقل",  met: password.length >= 8 },
    { label: "حرف كبير (A-Z)",    met: /[A-Z]/.test(password) },
    { label: "رقم (0-9)",          met: /[0-9]/.test(password) },
    { label: "رمز خاص (!@#...)",   met: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = criteria.filter(c => c.met).length;
  const colors = ["bg-red-400","bg-orange-400","bg-yellow-400","bg-green-500"];
  const labels = ["ضعيفة","مقبولة","جيدة","قوية"];
  if (!password) return null;
  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-1">
        {[0,1,2,3].map(i => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? colors[score-1] ?? "bg-neutral-200" : "bg-neutral-200"}`} />
        ))}
      </div>
      {score > 0 && <span className={`text-xs font-medium ${score===4?"text-green-600":score===3?"text-yellow-600":score===2?"text-orange-500":"text-red-500"}`}>{labels[score-1]}</span>}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {criteria.map(c => (
          <div key={c.label} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-full flex items-center justify-center flex-shrink-0 ${c.met?"bg-green-500":"bg-neutral-200"}`}>
              {c.met && <Check className="w-2 h-2 text-white" />}
            </div>
            <span className={`text-xs ${c.met?"text-green-600":"text-neutral-400"}`}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── OTP INPUT ────────────────────────────────────────────────────────────────

function OtpInput({ onComplete }: { onComplete: (code: string) => void }) {
  const [values, setValues] = useState(["","","","","",""]);
  const refs = Array.from({ length: 6 }, () => useRef<HTMLInputElement>(null));

  const handleChange = (i: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...values];
    next[i] = val.slice(-1);
    setValues(next);
    if (val && i < 5) refs[i+1]?.current?.focus();
    if (next.every(v => v)) onComplete(next.join(""));
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !values[i] && i > 0) refs[i-1]?.current?.focus();
  };

  return (
    <div className="flex gap-2 justify-center" dir="ltr">
      {values.map((v, i) => (
        <input
          key={i}
          ref={refs[i]}
          value={v}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          maxLength={1}
          className="w-11 h-12 text-center text-lg font-bold border-2 border-[#E4E2DC] rounded-xl focus:border-[#0F2544] focus:ring-2 focus:ring-[#0F2544]/20 outline-none transition-all"
        />
      ))}
    </div>
  );
}

// ─── FAKE QR CODE ─────────────────────────────────────────────────────────────

function FakeQRCode() {
  const pattern = [
    [1,1,1,1,1,1,1,0,1,0,0,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,0,1,0,0,1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1,0,1,0,1,0,1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0],
    [1,0,1,1,0,1,0,1,0,1,0,1,0,1,0,1,1,0,1],
    [0,1,0,0,1,0,1,0,1,0,1,0,1,0,1,0,0,1,0],
    [1,0,1,0,1,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
    [0,1,0,1,0,0,1,0,1,0,1,0,1,0,1,0,1,0,1],
    [0,0,0,0,0,0,0,0,1,0,1,0,0,1,0,0,1,0,0],
    [1,1,1,1,1,1,1,0,0,1,0,0,1,0,1,1,0,1,1],
    [1,0,0,0,0,0,1,0,1,0,1,0,0,1,0,0,1,0,1],
    [1,0,1,1,1,0,1,0,0,1,0,1,1,0,1,0,0,1,0],
    [1,0,1,1,1,0,1,0,1,0,1,0,0,1,0,1,1,0,1],
    [1,0,0,0,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,0,1,1],
  ];
  return (
    <div className="inline-block bg-white p-3 rounded-xl border-2 border-[#E4E2DC] shadow-sm">
      <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${pattern[0]?.length ?? 19}, 8px)` }}>
        {pattern.map((row, ri) =>
          row.map((cell, ci) => (
            <div key={`${ri}-${ci}`} className={`w-2 h-2 ${cell ? "bg-[#0F2544]" : "bg-white"}`} />
          ))
        )}
      </div>
    </div>
  );
}

// ─── SECTION CARD ─────────────────────────────────────────────────────────────

function SectionCard({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div id={id} className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E4E2DC] bg-neutral-50/50">
        <h2 className="text-[15px] font-bold text-[#0F2544]">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

// ─── FORM FIELD ───────────────────────────────────────────────────────────────

interface FieldProps {
  label: string; error?: string; required?: boolean;
  children: React.ReactNode;
}
function Field({ label, error, required, children }: FieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">
        {label}{required && <span className="text-red-500 mr-1">*</span>}
      </label>
      {children}
      {error && (
        <div className="flex items-center gap-1 mt-1">
          <AlertCircle className="w-3 h-3 text-red-500 flex-shrink-0" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
}

// ─── TOGGLE SWITCH ────────────────────────────────────────────────────────────

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${checked ? "bg-[#0F2544]" : "bg-neutral-200"}`}
    >
      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${checked ? "right-0.5" : "left-0.5"}`} />
    </button>
  );
}

// ─── SECTION 1 — PERSONAL INFO ────────────────────────────────────────────────

function PersonalInfoSection({ simulateError }: { simulateError: boolean }) {
  const { toast } = useToast();
  const [saveProfile, { isLoading }] = useMutation(simulateError);
  const [saved, setSaved] = useState(false);

  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName:  MOCK_USER_PROFILE.firstName,
      lastName:   MOCK_USER_PROFILE.lastName,
      phone:      MOCK_USER_PROFILE.phone ?? "",
      nationalId: MOCK_USER_PROFILE.nationalId ?? "",
    },
  });

  const { toasts, toast: localToast } = useToast();

  const onSubmit = async (data: ProfileForm) => {
    try {
      await saveProfile(() => setSaved(true)).unwrap();
      localToast.success("تم حفظ البيانات الشخصية");
    } catch (e) {
      localToast.error("فشل الحفظ", (e as { data?: { message?: string } }).data?.message ?? "حدث خطأ");
    }
  };

  const roleLabel: Record<UserRole, string> = {
    firm_admin: "مدير المكتب",
    lawyer:     "محامي",
    secretary:  "سكرتير",
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="الاسم الأول" required error={errors.firstName?.message}>
            <input {...register("firstName")} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </Field>
          <Field label="اسم العائلة" required error={errors.lastName?.message}>
            <input {...register("lastName")} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </Field>
        </div>

        <Field label="البريد الإلكتروني">
          <div className="relative">
            <input
              value={MOCK_USER_PROFILE.email}
              readOnly
              className="w-full h-10 px-3 pl-8 rounded-md border border-[#E4E2DC] text-sm bg-neutral-50 opacity-70 cursor-not-allowed"
            />
            <Lock className="absolute left-2.5 top-2.5 w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-xs text-neutral-400 mt-1">البريد الإلكتروني لا يمكن تغييره. تواصل مع مسؤول النظام.</p>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="رقم الهاتف" error={errors.phone?.message}>
            <input {...register("phone")} dir="ltr" placeholder="+20 10 xxxx xxxx" className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </Field>
          <Field label="الرقم القومي" error={errors.nationalId?.message}>
            <input {...register("nationalId")} dir="ltr" maxLength={14} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20" />
          </Field>
        </div>

        <div className="bg-neutral-50 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-neutral-600">الدور الوظيفي:</span>
            <span className="text-xs font-semibold bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full">{roleLabel[MOCK_USER_PROFILE.role]}</span>
          </div>
          <span className="text-xs text-neutral-400">لا يمكن تغيير الدور. تواصل مع مسؤول النظام.</span>
        </div>

        <div className="flex justify-start">
          <button type="submit" disabled={isLoading || !isDirty} className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "حفظ البيانات الشخصية"}
          </button>
        </div>
      </form>
      <ToastContainer toasts={localToast === undefined ? [] : []} />
    </>
  );
}

// ─── SECTION 2 — AVATAR ───────────────────────────────────────────────────────

function AvatarUploadSection({ hasAvatar, simulateError }: { hasAvatar: boolean; simulateError: boolean }) {
  const [showUploadZone, setShowUploadZone] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(hasAvatar ? "https://i.pravatar.cc/200?u=u1" : null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toasts, toast } = useToast();

  const initials = "م";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = ev => setPreviewUrl(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleUpload = () => {
    setIsUploading(true);
    setTimeout(() => {
      setIsUploading(false);
      if (simulateError) { toast.error("فشل الرفع"); return; }
      setShowUploadZone(false);
      setSelectedFile(null);
      toast.success("تم تحديث الصورة الشخصية");
    }, 1200);
  };

  const handleDelete = () => {
    setPreviewUrl(null);
    toast.success("تم حذف الصورة الشخصية");
  };

  const contexts = [
    { label: "في الشريط الجانبي", size: 16 },
    { label: "في الجداول",         size: 32 },
    { label: "في بطاقة المستخدم",  size: 48 },
  ];

  return (
    <>
      <div className="flex items-center gap-6 mb-5">
        <div className="relative flex-shrink-0">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-[#0F2544] flex items-center justify-center shadow-md">
            {previewUrl
              ? <img src={previewUrl} alt="avatar" className="w-full h-full object-cover" />
              : <span className="text-white text-2xl font-bold">{initials}</span>
            }
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-neutral-700 mb-1">الصورة الشخصية الحالية</p>
          <p className="text-xs text-neutral-400 mb-3">PNG أو JPG · الحد الأقصى: 2 ميجابايت · مقاس مثالي: 200×200</p>
          <div className="flex gap-2">
            <button
              onClick={() => { setShowUploadZone(!showUploadZone); fileInputRef.current?.click(); }}
              className="flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#0F2544] text-[#0F2544] text-xs font-medium hover:bg-[#0F2544]/5 transition-colors"
            >
              <FileUp className="w-3.5 h-3.5" />
              تغيير الصورة
            </button>
            {previewUrl && (
              <button
                onClick={handleDelete}
                className="flex items-center gap-1.5 h-8 px-3 rounded-md text-red-600 text-xs font-medium hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                حذف الصورة
              </button>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      {selectedFile && (
        <div className="border-2 border-dashed border-[#E4E2DC] rounded-xl p-5 mb-5 text-center space-y-3 transition-all">
          <div className="flex items-center justify-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-neutral-100 flex-shrink-0">
              {previewUrl && <img src={previewUrl} alt="preview" className="w-full h-full object-cover" />}
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-neutral-700">{selectedFile.name}</p>
              <p className="text-xs text-neutral-400">{(selectedFile.size / 1024).toFixed(0)} KB</p>
            </div>
          </div>
          <div className="flex gap-2 justify-center">
            <button onClick={handleUpload} disabled={isUploading} className="flex items-center gap-2 h-8 px-4 rounded-md bg-[#0F2544] text-white text-xs font-medium hover:bg-[#071829] disabled:opacity-50 transition-colors">
              {isUploading ? <><Loader2 className="w-3 h-3 animate-spin" />جاري الرفع...</> : "رفع الصورة"}
            </button>
            <button onClick={() => { setSelectedFile(null); setPreviewUrl(hasAvatar ? "https://i.pravatar.cc/200?u=u1" : null); }} className="h-8 px-3 rounded-md text-neutral-600 text-xs hover:bg-neutral-100 transition-colors">
              إلغاء
            </button>
          </div>
        </div>
      )}

      <div className="bg-neutral-50 rounded-xl p-4">
        <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">معاينة الصورة في المنظومة</p>
        <div className="flex items-center gap-6">
          {contexts.map(ctx => (
            <div key={ctx.label} className="flex flex-col items-center gap-2">
              <div
                className="rounded-full overflow-hidden bg-[#0F2544] flex items-center justify-center flex-shrink-0"
                style={{ width: ctx.size, height: ctx.size }}
              >
                {previewUrl
                  ? <img src={previewUrl} alt="" className="w-full h-full object-cover" />
                  : <span className="text-white font-bold" style={{ fontSize: ctx.size * 0.4 }}>{initials}</span>
                }
              </div>
              <span className="text-[10px] text-neutral-400 text-center whitespace-nowrap">{ctx.label}</span>
            </div>
          ))}
        </div>
      </div>
      <ToastContainer toasts={toasts} />
    </>
  );
}

// ─── SECTION 3 — NOTIF PREFS ──────────────────────────────────────────────────

function NotifPrefsSection({ simulateError }: { simulateError: boolean }) {
  const { toasts, toast } = useToast();
  const [prefs, setPrefs] = useState(MOCK_USER_PROFILE.preferences);
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      if (simulateError) { toast.error("فشل الحفظ"); return; }
      toast.success("تم حفظ تفضيلات الإشعارات");
    }, 1200);
  };

  return (
    <>
      <div className="space-y-3 mb-5">
        {[
          { key: "emailNotifications" as const,    Icon: Mail,          color: "text-blue-600",  bg: "bg-blue-50",  label: "إشعارات البريد الإلكتروني",  desc: "تلقي إشعارات عبر بريدك الإلكتروني" },
          { key: "whatsappNotifications" as const, Icon: MessageCircle, color: "text-green-600", bg: "bg-green-50", label: "إشعارات واتساب",               desc: "تلقي إشعارات عبر واتساب" },
        ].map(({ key, Icon, color, bg, label, desc }) => (
          <div key={key} className={`flex items-center justify-between p-3.5 rounded-xl border border-[#E4E2DC] ${prefs[key] ? bg : "bg-neutral-50"} transition-colors`}>
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${prefs[key] ? bg : "bg-neutral-100"}`}>
                <Icon className={`w-4 h-4 ${prefs[key] ? color : "text-neutral-400"}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-800">{label}</p>
                <p className="text-xs text-neutral-500">{desc}</p>
                {key === "whatsappNotifications" && !prefs[key] && (
                  <p className="text-xs text-amber-600 mt-0.5">يتطلب تفعيل واتساب من إعدادات المكتب</p>
                )}
              </div>
            </div>
            <Toggle checked={prefs[key]} onChange={v => setPrefs(p => ({ ...p, [key]: v }))} />
          </div>
        ))}
      </div>

      <div className="border-t border-[#E4E2DC] pt-5 mb-5">
        <p className="text-sm font-semibold text-[#0F2544] mb-3">توقيت التذكيرات</p>
        <div className="grid grid-cols-2 gap-4">
          <Field label="تذكير الجلسات قبل">
            <select
              value={String(prefs.sessionReminderHours)}
              onChange={e => setPrefs(p => ({ ...p, sessionReminderHours: Number(e.target.value) as 12|24|48 }))}
              className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white"
            >
              <option value="12">١٢ ساعة</option>
              <option value="24">٢٤ ساعة</option>
              <option value="48">٤٨ ساعة</option>
            </select>
          </Field>
          <Field label="تذكير المهام قبل">
            <select
              value={String(prefs.taskDueReminderDays)}
              onChange={e => setPrefs(p => ({ ...p, taskDueReminderDays: Number(e.target.value) as 1|2|3|7 }))}
              className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white"
            >
              <option value="1">يوم واحد</option>
              <option value="2">٢ أيام</option>
              <option value="3">٣ أيام</option>
              <option value="7">أسبوع</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#E4E2DC] bg-neutral-50 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center">
            <Newspaper className="w-4 h-4 text-neutral-500" />
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-800">ملخص أسبوعي</p>
            <p className="text-xs text-neutral-500">تلقي ملخص أسبوعي بأبرز النشاطات كل يوم أحد</p>
          </div>
        </div>
        <Toggle checked={prefs.weeklyDigest} onChange={v => setPrefs(p => ({ ...p, weeklyDigest: v }))} />
      </div>

      <div className="flex justify-start">
        <button onClick={handleSave} disabled={isLoading} className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-50 transition-colors">
          {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "حفظ تفضيلات الإشعارات"}
        </button>
      </div>
      <ToastContainer toasts={toasts} />
    </>
  );
}

// ─── SECTION 4 — CHANGE PASSWORD ──────────────────────────────────────────────

function ChangePasswordSection({ simulateError }: { simulateError: boolean }) {
  const { toasts, toast } = useToast();
  const [showCurrent,  setShowCurrent]  = useState(false);
  const [showNew,      setShowNew]      = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [isSaving,     setIsSaving]     = useState(false);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  const newPassword     = watch("newPassword") ?? "";
  const confirmPassword = watch("confirmPassword") ?? "";
  const passwordsMatch  = newPassword && confirmPassword && newPassword === confirmPassword;

  const onSubmit = (_data: ChangePasswordForm) => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      if (simulateError) { toast.error("فشل تغيير كلمة المرور"); return; }
      toast.success("تم تغيير كلمة المرور بنجاح");
      reset();
    }, 1200);
  };

  const pwScore = [newPassword.length >= 8, /[A-Z]/.test(newPassword), /[0-9]/.test(newPassword), /[^A-Za-z0-9]/.test(newPassword)].filter(Boolean).length;

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {([
          { name: "currentPassword" as const, label: "كلمة المرور الحالية", show: showCurrent, toggle: () => setShowCurrent(!showCurrent) },
          { name: "newPassword"     as const, label: "كلمة المرور الجديدة",  show: showNew,     toggle: () => setShowNew(!showNew)         },
          { name: "confirmPassword" as const, label: "تأكيد كلمة المرور الجديدة", show: showConfirm, toggle: () => setShowConfirm(!showConfirm) },
        ] as const).map(({ name, label, show, toggle }) => (
          <div key={name}>
            <Field label={label} required error={errors[name]?.message}>
              <div className="relative">
                <input
                  {...register(name)}
                  type={show ? "text" : "password"}
                  className="w-full h-10 px-3 pr-10 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
                />
                <button type="button" onClick={toggle} className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-600">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>
            {name === "newPassword" && <PasswordStrengthMeter password={newPassword} />}
            {name === "confirmPassword" && passwordsMatch && (
              <div className="flex items-center gap-1 mt-1">
                <Check className="w-3 h-3 text-green-600" />
                <span className="text-xs text-green-600">كلمتا المرور متطابقتان</span>
              </div>
            )}
          </div>
        ))}

        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700">سيتم تسجيل خروجك من جميع الجلسات الأخرى بعد تغيير كلمة المرور.</p>
        </div>

        <div className="flex justify-start">
          <button
            type="submit"
            disabled={isSaving || pwScore < 3}
            className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-50 transition-colors"
          >
            {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" />جاري التغيير...</> : "تغيير كلمة المرور"}
          </button>
        </div>
      </form>
      <ToastContainer toasts={toasts} />
    </>
  );
}

// ─── 2FA SETUP DIALOG ─────────────────────────────────────────────────────────

function TwoFactorSetupDialog({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const [step, setStep] = useState(1);
  const [isVerifying, setIsVerifying] = useState(false);
  const [copied, setCopied] = useState(false);
  const secret = "JBSW Y3DP EHPK 3PXP";

  const handleOtpComplete = (code: string) => {
    setIsVerifying(true);
    setTimeout(() => { setIsVerifying(false); onSuccess(); }, 1200);
  };

  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E2DC] flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#0F2544]">إعداد المصادقة الثنائية</h3>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="px-6 pt-4 flex items-center gap-2">
          {[1,2,3].map(s => (
            <React.Fragment key={s}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step >= s ? "bg-[#0F2544] text-white" : "bg-neutral-200 text-neutral-400"}`}>
                {step > s ? <Check className="w-3 h-3" /> : s}
              </div>
              {s < 3 && <div className={`flex-1 h-0.5 transition-colors ${step > s ? "bg-[#0F2544]" : "bg-neutral-200"}`} />}
            </React.Fragment>
          ))}
        </div>

        <div className="p-6">
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#0F2544]">الخطوة ١: تثبيت تطبيق المصادقة</p>
              <p className="text-sm text-neutral-600">قم بتنزيل أحد تطبيقات المصادقة على هاتفك:</p>
              <div className="grid grid-cols-2 gap-3">
                {["Google Authenticator","Authy"].map(app => (
                  <div key={app} className="border border-[#E4E2DC] rounded-xl p-3 text-center">
                    <div className="w-10 h-10 bg-neutral-100 rounded-xl mx-auto mb-2 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-neutral-400" />
                    </div>
                    <p className="text-xs font-medium text-neutral-700">{app}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-start pt-2">
                <button onClick={() => setStep(2)} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">
                  التالي
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#0F2544]">الخطوة ٢: مسح رمز QR</p>
              <div className="flex justify-center">
                <FakeQRCode />
              </div>
              <p className="text-xs text-neutral-500 text-center">أو أدخل الرمز يدوياً:</p>
              <div className="flex items-center gap-2 bg-neutral-50 rounded-lg p-3 justify-between">
                <code className="font-mono text-base tracking-widest text-[#0F2544] font-bold">{secret}</code>
                <button onClick={handleCopy} className="flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0F2544] transition-colors flex-shrink-0">
                  {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "تم" : "نسخ"}
                </button>
              </div>
              <div className="flex gap-2 justify-start pt-2">
                <button onClick={() => setStep(3)} className="h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors">التالي</button>
                <button onClick={() => setStep(1)} className="h-9 px-3 rounded-md text-neutral-600 text-sm hover:bg-neutral-100 transition-colors">رجوع</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#0F2544]">الخطوة ٣: التحقق</p>
              <p className="text-sm text-neutral-600 text-center">أدخل الرمز من تطبيق المصادقة</p>
              <OtpInput onComplete={handleOtpComplete} />
              <div className="flex gap-2 justify-start pt-2">
                <button
                  disabled={isVerifying}
                  className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-50 transition-colors"
                >
                  {isVerifying ? <><Loader2 className="w-4 h-4 animate-spin" />جاري التحقق...</> : "تأكيد التفعيل"}
                </button>
                <button onClick={() => setStep(2)} className="h-9 px-3 rounded-md text-neutral-600 text-sm hover:bg-neutral-100 transition-colors">رجوع</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── SECTION 5 — 2FA ─────────────────────────────────────────────────────────

function TwoFactorSection({ twoFactorEnabled: initEnabled }: { twoFactorEnabled: boolean }) {
  const { toasts, toast } = useToast();
  const [enabled, setEnabled] = useState(initEnabled);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [isDisabling, setIsDisabling] = useState(false);

  useEffect(() => { setEnabled(initEnabled); }, [initEnabled]);

  const handleEnable  = () => { setEnabled(true); setWizardOpen(false); toast.success("تم تفعيل المصادقة الثنائية"); };
  const handleDisable = () => {
    setIsDisabling(true);
    setTimeout(() => {
      setIsDisabling(false);
      setEnabled(false);
      setConfirmDisable(false);
      toast.success("تم إلغاء تفعيل المصادقة الثنائية");
    }, 1000);
  };

  return (
    <>
      {!enabled ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
            <Shield className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-800 mb-1">المصادقة الثنائية غير مفعّلة</p>
            <p className="text-sm text-amber-700 mb-3">تفعيل المصادقة الثنائية يضيف طبقة حماية إضافية لحسابك</p>
            <button
              onClick={() => setWizardOpen(true)}
              className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] transition-colors"
            >
              <Shield className="w-4 h-4" />
              تفعيل المصادقة الثنائية
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-xl p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-800 mb-1">المصادقة الثنائية مفعّلة</p>
            <p className="text-sm text-green-700 mb-3">حسابك محمي بطبقة إضافية من الأمان</p>
            {!confirmDisable ? (
              <button
                onClick={() => setConfirmDisable(true)}
                className="flex items-center gap-1.5 h-8 px-3 rounded-md text-red-600 text-xs font-medium hover:bg-red-50 transition-colors border border-red-200"
              >
                إلغاء تفعيل المصادقة
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600">تأكيد الإلغاء؟</span>
                <button onClick={handleDisable} disabled={isDisabling} className="flex items-center gap-1 h-7 px-3 rounded-md bg-red-600 text-white text-xs hover:bg-red-700 disabled:opacity-50 transition-colors">
                  {isDisabling ? <Loader2 className="w-3 h-3 animate-spin" /> : "نعم، إلغاء"}
                </button>
                <button onClick={() => setConfirmDisable(false)} className="h-7 px-2 rounded-md text-neutral-500 text-xs hover:bg-neutral-100 transition-colors">لا</button>
              </div>
            )}
          </div>
        </div>
      )}

      <TwoFactorSetupDialog isOpen={wizardOpen} onClose={() => setWizardOpen(false)} onSuccess={handleEnable} />
      <ToastContainer toasts={toasts} />
    </>
  );
}

// ─── SECTION 6 — ACTIVE SESSIONS ─────────────────────────────────────────────

function ActiveSessionsSection() {
  const { toasts, toast } = useToast();
  const [sessions, setSessions] = useState<IActiveSession[]>(MOCK_SESSIONS);
  const [confirmAll, setConfirmAll] = useState(false);
  const [terminatingId, setTerminatingId] = useState<string | null>(null);

  const handleTerminate = (id: string) => {
    setTerminatingId(id);
    setTimeout(() => {
      setSessions(p => p.filter(s => s._id !== id));
      setTerminatingId(null);
      toast.success("تم إنهاء الجلسة");
    }, 800);
  };

  const handleTerminateAll = () => {
    setSessions(p => p.filter(s => s.isCurrent));
    setConfirmAll(false);
    toast.success("تم إنهاء جميع الجلسات الأخرى");
  };

  const isMobile = (ua: string) => ua.toLowerCase().includes("iphone") || ua.toLowerCase().includes("android");

  return (
    <>
      <p className="text-xs text-neutral-400 mb-4">الأجهزة والمتصفحات التي سجّلت دخولها حالياً</p>
      <div className="space-y-3 mb-4">
        {sessions.map(s => (
          <div key={s._id} className="flex items-center gap-4 p-4 bg-white rounded-xl border border-[#E4E2DC]">
            <div className="w-9 h-9 rounded-lg bg-[#0F2544]/10 flex items-center justify-center flex-shrink-0">
              {isMobile(s.userAgent)
                ? <Smartphone className="w-4 h-4 text-[#0F2544]" />
                : <Monitor    className="w-4 h-4 text-[#0F2544]" />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-neutral-800">{s.userAgent}</p>
              <p className="text-xs text-neutral-400">IP: {s.ip} · {formatRelativeTime(s.createdAt)}</p>
            </div>
            {s.isCurrent ? (
              <span className="text-xs font-semibold bg-green-100 text-green-700 px-2.5 py-1 rounded-full flex-shrink-0">الجلسة الحالية</span>
            ) : (
              <button
                onClick={() => handleTerminate(s._id)}
                disabled={terminatingId === s._id}
                className="flex items-center gap-1.5 text-xs text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50 flex-shrink-0"
              >
                {terminatingId === s._id
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <XCircle className="w-3.5 h-3.5" />
                }
                إنهاء الجلسة
              </button>
            )}
          </div>
        ))}
        {sessions.filter(s => !s.isCurrent).length === 0 && (
          <p className="text-sm text-neutral-400 italic text-center py-2">لا توجد جلسات أخرى نشطة</p>
        )}
      </div>

      {sessions.some(s => !s.isCurrent) && (
        <div>
          {!confirmAll ? (
            <button
              onClick={() => setConfirmAll(true)}
              className="flex items-center gap-2 text-sm text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              إنهاء جميع الجلسات الأخرى
            </button>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-sm text-red-700 mb-3">سيتم تسجيل الخروج من جميع الأجهزة الأخرى ماعدا هذه الجلسة الحالية.</p>
              <div className="flex gap-2">
                <button onClick={handleTerminateAll} className="h-8 px-3 rounded-md bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors">تأكيد الإنهاء</button>
                <button onClick={() => setConfirmAll(false)} className="h-8 px-3 rounded-md text-neutral-600 text-xs hover:bg-neutral-100 transition-colors">إلغاء</button>
              </div>
            </div>
          )}
        </div>
      )}
      <ToastContainer toasts={toasts} />
    </>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar() {
  return (
    <div className="fixed right-0 top-0 h-screen w-[260px] bg-[#0F2544] flex flex-col z-30">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center">
            <ScaleIcon className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div>
            <div className="text-white font-bold text-sm">مكتب الحق للمحاماة</div>
            <div className="text-white/50 text-xs">Al-Haq Law</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {[
          { label: "الرئيسية",      items: [{ Icon: LayoutDashboard, label: "لوحة التحكم" }] },
          { label: "إدارة القضايا", items: [
            { Icon: Users,        label: "العملاء"    },
            { Icon: ScrollText,   label: "التوكيلات"  },
            { Icon: Briefcase,    label: "القضايا"    },
            { Icon: CalendarDays, label: "الجلسات"    },
          ]},
          { label: "التشغيل",       items: [
            { Icon: CheckSquare, label: "المهام"    },
            { Icon: Wallet,      label: "المالية"   },
          ]},
          { label: "الإعدادات",     items: [{ Icon: Settings2, label: "إعدادات المكتب" }] },
        ].map(g => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">{g.label}</p>
            {g.items.map(item => (
              <button key={item.label} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 text-sm transition-colors text-right">
                <item.Icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="px-4 py-4 border-t border-white/10 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/30 flex items-center justify-center flex-shrink-0">
          <span className="text-[#C9A84C] text-xs font-bold">م</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-white text-xs font-semibold truncate">محمد السيد</div>
          <div className="text-white/40 text-[10px]">مدير المكتب</div>
        </div>
        <button className="text-white/30 hover:text-white/70 transition-colors">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ScaleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 16 L8 16" /><path d="M12 3 L12 16" /><path d="M5 7 L19 7" />
      <circle cx="5" cy="10" r="3" /><circle cx="19" cy="10" r="3" />
      <path d="M12 3 L3 7" /><path d="M12 3 L21 7" />
    </svg>
  );
}

// ─── TOP BAR ──────────────────────────────────────────────────────────────────

function TopBar() {
  return (
    <div className="fixed top-0 left-0 right-[260px] h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-20">
      <div className="flex items-center gap-1 text-sm text-neutral-500">
        <span className="text-[#0F2544] font-medium">الملف الشخصي والأمان</span>
        <ChevronLeft className="w-4 h-4 rtl:scale-x-[-1]" />
        <span>الرئيسية</span>
      </div>
      <div className="flex items-center gap-3">
        <button className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-500 transition-colors">
          <Search className="w-4 h-4" />
        </button>
        <button className="relative w-8 h-8 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-500 transition-colors">
          <Bell className="w-4 h-4" />
        </button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center cursor-pointer">
          <span className="text-[#0F2544] text-xs font-bold">م</span>
        </div>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

interface DevState {
  simulateLoading: boolean;
  simulateSaveError: boolean;
  twoFactorEnabled: boolean;
  hasAvatar: boolean;
}

function DevControls({ state, onToggle }: { state: DevState; onToggle: (k: keyof DevState) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-6 right-6 z-50" dir="ltr">
      <button onClick={() => setOpen(!open)} className="bg-[#0F2544] text-white text-xs px-3 py-1.5 rounded-full shadow-lg hover:bg-[#071829] transition-colors">
        ⚙ Dev Controls
      </button>
      {open && (
        <div className="absolute bottom-9 right-0 bg-white border border-[#E4E2DC] rounded-xl shadow-xl p-4 w-56 space-y-2">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Simulation</p>
          {(Object.keys(state) as (keyof DevState)[]).map(k => (
            <label key={k} className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-neutral-600">{k}</span>
              <button onClick={() => onToggle(k)} className={`w-8 h-4 rounded-full transition-colors relative ${state[k] ? "bg-[#0F2544]" : "bg-neutral-200"}`}>
                <div className="w-3 h-3 bg-white rounded-full absolute top-0.5 transition-all" style={{ left: state[k] ? "calc(100% - 14px)" : "2px" }} />
              </button>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SECTION NAV ──────────────────────────────────────────────────────────────

type SectionId = "personal" | "avatar" | "notifs" | "password" | "2fa" | "sessions";

const SECTIONS: { id: SectionId; Icon: React.ElementType; label: string }[] = [
  { id: "personal", Icon: CircleUser,  label: "البيانات الشخصية"      },
  { id: "avatar",   Icon: ImageIcon,   label: "الصورة الشخصية"        },
  { id: "notifs",   Icon: Bell,        label: "تفضيلات الإشعارات"     },
  { id: "password", Icon: Lock,        label: "تغيير كلمة المرور"     },
  { id: "2fa",      Icon: ShieldCheck, label: "المصادقة الثنائية 2FA" },
  { id: "sessions", Icon: Monitor,     label: "الجلسات النشطة"        },
];

// ─── PAGE ─────────────────────────────────────────────────────────────────────

export default function UserProfilePage() {
  const [devState, setDevState] = useState<DevState>({
    simulateLoading: false,
    simulateSaveError: false,
    twoFactorEnabled: false,
    hasAvatar: false,
  });

  const [activeSection, setActiveSection] = useState<SectionId>("personal");
  const { isLoading } = useGetProfileQuery(devState.simulateLoading);

  const toggleDev = (k: keyof DevState) => setDevState(p => ({ ...p, [k]: !p[k] }));

  const scrollTo = (id: SectionId) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&display=swap');
        @keyframes slideUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .animate-slideUp { animation: slideUp 0.25s ease; }
      `}</style>

      <Sidebar />
      <TopBar />

      <div className="mr-[260px] mt-14 px-8 py-6">
        {/* Page header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الملف الشخصي والأمان</h1>
            <p className="text-sm text-neutral-500 mt-1">إدارة بياناتك الشخصية وإعدادات الأمان</p>
          </div>
        </div>

        <div className="flex gap-6 items-start">
          {/* Section nav */}
          <div className="w-56 flex-shrink-0">
            <div className="bg-white rounded-xl border border-[#E4E2DC] p-3 sticky top-24">
              {SECTIONS.map(({ id, Icon, label }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors text-right mb-0.5 ${activeSection === id ? "bg-[#0F2544]/5 text-[#0F2544] font-medium" : "text-neutral-600 hover:bg-neutral-50"}`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="text-xs leading-snug">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sections */}
          <div className="flex-1 space-y-6">
            {isLoading ? (
              <div className="space-y-6">
                {[1,2,3,4].map(i => (
                  <div key={i} className="bg-white rounded-xl border border-[#E4E2DC] p-6 animate-pulse space-y-4">
                    <div className="h-4 bg-neutral-100 rounded w-1/3" />
                    <div className="grid grid-cols-2 gap-4">
                      <div className="h-10 bg-neutral-100 rounded-md" />
                      <div className="h-10 bg-neutral-100 rounded-md" />
                    </div>
                    <div className="h-10 bg-neutral-100 rounded-md" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <SectionCard id="personal" title="البيانات الشخصية">
                  <PersonalInfoSection simulateError={devState.simulateSaveError} />
                </SectionCard>

                <SectionCard id="avatar" title="الصورة الشخصية">
                  <AvatarUploadSection hasAvatar={devState.hasAvatar} simulateError={devState.simulateSaveError} />
                </SectionCard>

                <SectionCard id="notifs" title="تفضيلات الإشعارات">
                  <NotifPrefsSection simulateError={devState.simulateSaveError} />
                </SectionCard>

                <SectionCard id="password" title="تغيير كلمة المرور">
                  <ChangePasswordSection simulateError={devState.simulateSaveError} />
                </SectionCard>

                <SectionCard id="2fa" title="المصادقة الثنائية (2FA)">
                  <TwoFactorSection twoFactorEnabled={devState.twoFactorEnabled} />
                </SectionCard>

                <SectionCard id="sessions" title="الجلسات النشطة">
                  <ActiveSessionsSection />
                </SectionCard>
              </>
            )}
          </div>
        </div>
      </div>

      <DevControls state={devState} onToggle={toggleDev} />
    </div>
  );
}
