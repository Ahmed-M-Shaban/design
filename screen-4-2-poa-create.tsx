"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";

// ─── ICON SYSTEM ──────────────────────────────────────────────────────────────
const Ic = ({ d, size = 16, cls = "", sw = 2 }: { d: string | string[]; size?: number; cls?: string; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" className={cls} style={{ flexShrink: 0 }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  LayoutDashboard: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"]} />,
  Users: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75", "M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0"]} />,
  ScrollText: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4", "M19 3H9.5A1.5 1.5 0 0 0 8 4.5v11", "M12 11h6", "M12 7h6", "M12 15h4"]} />,
  Briefcase: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M21 16V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z", "M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2", "M3 10h18"]} />,
  CalendarDays: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M8 2v4", "M16 2v4", "M3 8h18", "M21 6H3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z", "M8 14h.01", "M12 14h.01", "M16 14h.01", "M8 18h.01", "M12 18h.01"]} />,
  CheckSquare: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M9 11l3 3L22 4", "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"]} />,
  Wallet: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M21 12V7H5a2 2 0 0 1 0-4h14v4", "M3 5v14a2 2 0 0 0 2 2h16v-5", "M18 12a2 2 0 0 0 0 4h4v-4z"]} />,
  Settings2: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M20 7h-9", "M14 17H5", "M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M7 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  LogOut: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"]} />,
  Bell: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"]} />,
  Search: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M21 21l-4.35-4.35", "M17 11A6 6 0 1 0 5 11a6 6 0 0 0 12 0z"]} />,
  Plus: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M12 5v14", "M5 12h14"]} />,
  X: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M18 6 6 18", "M6 6l12 12"]} />,
  Lock: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z", "M7 11V7a5 5 0 0 1 10 0v4"]} />,
  Building2: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18z", "M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2", "M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2", "M10 6h4", "M10 10h4", "M10 14h4", "M10 18h4"]} />,
  MapPin: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z", "M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  Calendar: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M8 2v4", "M16 2v4", "M3 10h18", "M21 8H3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2z"]} />,
  FileText: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M16 13H8", "M16 17H8", "M10 9H8"]} />,
  FileUp: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M12 18v-6", "M9 15l3-3 3 3"]} />,
  Upload: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"]} />,
  AlertTriangle: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z", "M12 9v4", "M12 17h.01"]} />,
  AlertCircle: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 8v4", "M12 16h.01"]} />,
  CheckCircle2: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M9 12l2 2 4-4"]} />,
  ChevronDown: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M6 9l6 6 6-6"]} />,
  ChevronLeft: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M15 18l-6-6 6-6"]} />,
  Check: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M20 6 9 17l-5-5"]} />,
  FileCheck: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M9 15l2 2 4-4"]} />,
  Loader2: (p: { size?: number; cls?: string }) => (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 1s linear infinite", flexShrink: 0 }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  ArrowRight: (p: { size?: number; cls?: string }) => <Ic size={p.size} cls={p.cls} d={["M5 12h14", "M12 5l7 7-7 7"]} />,
};

// ─── TYPES ────────────────────────────────────────────────────────────────────
type PoaType = "general" | "special";
type ClientType = "individual" | "company";

interface IGovernorateRef { _id: string; nameAr: string; nameEn: string; }
interface IClientRef {
  _id: string; fullNameAr: string; fullNameEn?: string;
  clientType: ClientType; companyName?: string; phone: string; nationalId?: string;
}
interface IUserRef { _id: string; firstName: string; lastName: string; }

interface CreatePoaFormValues {
  clientId: string; poaNumber: string; poaYear: number;
  notaryOffice: string; notaryOfficeCity: string; governorateId: string;
  poaType: PoaType | ""; issueDate: string;
  hasExpiry: boolean; expiryDate: string; scopeDescription: string;
}

interface FormErrors {
  clientId?: string; poaNumber?: string; poaYear?: string;
  notaryOffice?: string; governorateId?: string; poaType?: string;
  issueDate?: string; expiryDate?: string;
}

interface DevControls {
  hasPreSelectedClient: boolean;
  simulateNumberTaken: boolean;
  simulateError: boolean;
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const MOCK_GOVERNORATES: IGovernorateRef[] = [
  { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" },
  { _id: "g2", nameAr: "الجيزة", nameEn: "Giza" },
  { _id: "g3", nameAr: "الإسكندرية", nameEn: "Alexandria" },
  { _id: "g4", nameAr: "الدقهلية", nameEn: "Dakahlia" },
  { _id: "g5", nameAr: "البحيرة", nameEn: "Beheira" },
  { _id: "g6", nameAr: "الشرقية", nameEn: "Sharqia" },
  { _id: "g7", nameAr: "المنوفية", nameEn: "Monufia" },
  { _id: "g8", nameAr: "أسيوط", nameEn: "Asyut" },
];

const MOCK_CLIENTS_REF: IClientRef[] = [
  { _id: "cl1", fullNameAr: "أحمد منصور كمال", clientType: "individual", phone: "+201012345678", nationalId: "29901011234567" },
  { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير", clientType: "company", phone: "+20222345678", companyName: "شركة النيل للتجارة والتصدير" },
  { _id: "cl3", fullNameAr: "سارة علي محمود", clientType: "individual", phone: "+201234567890", nationalId: "30005152198765" },
  { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر", clientType: "individual", phone: "+201567890123", nationalId: "27803041987654" },
  { _id: "cl5", fullNameAr: "مجموعة الفجر للاستثمار العقاري", clientType: "company", phone: "+20333456789", companyName: "مجموعة الفجر للاستثمار العقاري" },
  { _id: "cl7", fullNameAr: "عمر طارق الشافعي", clientType: "individual", phone: "+201444555666", nationalId: "30112151456789" },
];

const MOCK_CURRENT_USER = {
  _id: "u1", firstName: "محمد", lastName: "السيد",
  role: "firm_admin" as const,
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

const NOTARY_SUGGESTIONS = [
  "الشهر العقاري — الزمالك",
  "التوثيق بمدينة نصر",
  "الشهر العقاري — المعادي",
  "التوثيق بوسط البلد",
  "الشهر العقاري — الدقي",
  "التوثيق بالمعادي",
];

const POA_TEMPLATES = [
  {
    label: "توكيل عام شامل",
    text: "توكيل عام لاتخاذ جميع الإجراءات القانونية اللازمة أمام المحاكم بجميع درجاتها وهيئات التحكيم والجهات الإدارية والحكومية، بما في ذلك رفع الدعاوى والطعن في الأحكام والتنفيذ عليها وإبرام التسويات.",
  },
  {
    label: "توكيل تقاضٍ خاص",
    text: "توكيل خاص للحضور والتقاضي أمام المحاكم الابتدائية ومحاكم الاستئناف في القضية المحددة، وذلك بكافة إجراءات التقاضي من حضور جلسات وتقديم مذكرات ودفوع واستئناف الأحكام وتنفيذها.",
  },
  {
    label: "توكيل استخراج مستندات",
    text: "توكيل خاص لاستخراج جميع المستندات والوثائق الرسمية وشهادات القيد والسجلات من الجهات الحكومية والوزارات والمصالح والهيئات العامة، وتوقيع جميع الأوراق اللازمة لذلك.",
  },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatDate(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function today(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

function daysUntil(dateStr: string): number {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
}

function getClientInitials(name: string): string {
  const parts = name.trim().split(" ");
  return parts.length >= 2 ? `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}` : parts[0]![0] ?? "؟";
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
interface ToastItem { id: number; type: "success" | "error"; title: string; description?: string; }
const ToastCtx = React.createContext<{ show: (t: Omit<ToastItem, "id">) => void }>({ show: () => {} });

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const show = useCallback((t: Omit<ToastItem, "id">) => {
    const id = Date.now();
    setToasts(p => [...p, { ...t, id }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.type === "success" ? 4000 : 6000);
  }, []);
  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div style={{ position: "fixed", bottom: 24, left: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
        {toasts.map(t => (
          <div key={t.id} style={{ background: t.type === "success" ? "#f0fdf4" : "#fef2f2", border: `1px solid ${t.type === "success" ? "#bbf7d0" : "#fecaca"}`, borderRadius: 10, padding: "12px 16px", minWidth: 280, boxShadow: "0 4px 12px rgba(0,0,0,0.1)", animation: "toastSlide 0.25s ease" }}>
            <div style={{ fontWeight: 600, color: t.type === "success" ? "#15803d" : "#b91c1c", fontSize: 14, marginBottom: t.description ? 3 : 0 }}>{t.title}</div>
            {t.description && <div style={{ fontSize: 13, color: t.type === "success" ? "#166534" : "#991b1b" }}>{t.description}</div>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
const useToast = () => React.useContext(ToastCtx);

// ─── MOCK HOOKS ───────────────────────────────────────────────────────────────
function useCreatePoaMutation(simulateError: boolean): [(data: Partial<CreatePoaFormValues>) => { unwrap: () => Promise<{ _id: string }> }, { isLoading: boolean }] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback((data: Partial<CreatePoaFormValues>) => ({
    unwrap: () => new Promise<{ _id: string }>((resolve, reject) => {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        if (simulateError) reject({ data: { message: "خطأ في الخادم. يرجى المحاولة لاحقاً." } });
        else resolve({ _id: `poa_${Date.now()}` });
      }, 1400);
    }),
  }), [simulateError]);
  return [mutate, { isLoading }];
}

// Number uniqueness check
function useCheckPoaNumber(poaNumber: string, poaYear: number, simulateTaken: boolean): { status: "idle" | "checking" | "taken" | "available" } {
  const [status, setStatus] = useState<"idle" | "checking" | "taken" | "available">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!poaNumber || !poaYear) { setStatus("idle"); return; }
    setStatus("checking");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      // simulate: "و/٤٥٢١" in 2024 is taken
      if (simulateTaken || (poaNumber === "و/٤٥٢١" && poaYear === 2024)) setStatus("taken");
      else setStatus("available");
    }, 700);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [poaNumber, poaYear, simulateTaken]);

  return { status };
}

// ─── VALIDATION ───────────────────────────────────────────────────────────────
function validate(values: CreatePoaFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.clientId) errors.clientId = "يرجى اختيار الموكل";
  if (!values.poaNumber) errors.poaNumber = "رقم التوكيل مطلوب";
  if (!values.poaYear || values.poaYear < 2000 || values.poaYear > new Date().getFullYear() + 1) errors.poaYear = "سنة غير صحيحة";
  if (!values.notaryOffice || values.notaryOffice.length < 2) errors.notaryOffice = "مكتب التوثيق مطلوب";
  if (!values.governorateId) errors.governorateId = "المحافظة مطلوبة";
  if (!values.poaType) errors.poaType = "نوع التوكيل مطلوب";
  if (!values.issueDate) errors.issueDate = "تاريخ الإصدار مطلوب";
  if (values.hasExpiry && !values.expiryDate) errors.expiryDate = "تاريخ الانتهاء مطلوب";
  if (values.hasExpiry && values.expiryDate && values.expiryDate <= values.issueDate) errors.expiryDate = "تاريخ الانتهاء يجب أن يكون بعد تاريخ الإصدار";
  return errors;
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const navGroups = [
  { label: "الرئيسية", items: [{ icon: <Icons.LayoutDashboard />, label: "لوحة التحكم", id: "dashboard" }] },
  { label: "إدارة القضايا", items: [
    { icon: <Icons.Users />, label: "العملاء", id: "clients" },
    { icon: <Icons.ScrollText />, label: "التوكيلات", id: "poa" },
    { icon: <Icons.Briefcase />, label: "القضايا", id: "cases" },
    { icon: <Icons.CalendarDays />, label: "الجلسات", id: "sessions" },
  ]},
  { label: "التشغيل", items: [
    { icon: <Icons.CheckSquare />, label: "المهام", id: "tasks" },
    { icon: <Icons.Wallet />, label: "المالية", id: "finance" },
  ]},
  { label: "الإعدادات", items: [{ icon: <Icons.Settings2 />, label: "إعدادات المكتب", id: "settings" }] },
];

function Sidebar() {
  return (
    <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 260, background: "#0F2544", display: "flex", flexDirection: "column", zIndex: 200 }}>
      <div style={{ padding: "20px 16px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icons.ScrollText size={20} cls="" />
          </div>
          <div>
            <div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{MOCK_CURRENT_USER.tenant.firmNameAr}</div>
            <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>{MOCK_CURRENT_USER.tenant.firmName}</div>
          </div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.08)" }} />
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "0 8px" }}>
        {navGroups.map(group => (
          <div key={group.label} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 10, fontWeight: 500, color: "rgba(255,255,255,0.25)", letterSpacing: "0.1em", textTransform: "uppercase", padding: "0 8px", marginBottom: 4 }}>{group.label}</div>
            {group.items.map(item => {
              const isActive = item.id === "poa";
              return (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 8, marginBottom: 2, cursor: "pointer", background: isActive ? "rgba(255,255,255,0.1)" : "transparent", color: isActive ? "#C9A84C" : "rgba(255,255,255,0.55)", fontSize: 13, fontWeight: 500 }}>
                  {item.icon}{item.label}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#C9A84C" }}>{MOCK_CURRENT_USER.firstName[0]}</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: "#fff", fontSize: 13, fontWeight: 500 }}>{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</div>
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>مدير المكتب</div>
        </div>
        <button style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)", padding: 4 }}><Icons.LogOut size={15} /></button>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 260, height: 56, background: "#fff", borderBottom: "1px solid #E4E2DC", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", zIndex: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#6b7280" }}>
        <span>الرئيسية</span><span style={{ color: "#9ca3af" }}>‹</span>
        <span style={{ cursor: "pointer" }}>التوكيلات</span><span style={{ color: "#9ca3af" }}>‹</span>
        <span style={{ color: "#0F2544", fontWeight: 500 }}>إضافة توكيل جديد</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ position: "relative" }}>
          <Icons.Search size={14} cls="" />
          <input placeholder="بحث..." style={{ height: 32, paddingRight: 30, paddingLeft: 12, borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 12, width: 180, outline: "none", position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", paddingTop: 0, paddingBottom: 0 }} />
        </div>
        <div style={{ position: "relative", cursor: "pointer" }}>
          <Icons.Bell size={18} cls="" />
          <div style={{ position: "absolute", top: -4, right: -4, width: 14, height: 14, borderRadius: "50%", background: "#b91c1c", border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 8, color: "#fff", fontWeight: 700 }}>٣</span>
          </div>
        </div>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#0F2544", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#C9A84C", cursor: "pointer" }}>م</div>
      </div>
    </div>
  );
}

// ─── POA PREVIEW CARD ─────────────────────────────────────────────────────────
function PoaPreviewCard({ values, selectedClient }: { values: CreatePoaFormValues; selectedClient: IClientRef | null }) {
  const govName = MOCK_GOVERNORATES.find(g => g._id === values.governorateId)?.nameAr ?? "";
  const hasNumber = values.poaNumber.length > 0;
  const hasClient = selectedClient !== null;

  return (
    <div style={{ background: "linear-gradient(135deg, #0F2544 0%, #071829 100%)", borderRadius: 16, padding: 20, color: "#fff", boxShadow: "0 8px 32px rgba(15,37,68,0.35)" }}>
      {/* Top row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icons.ScrollText size={18} cls="" />
          <span style={{ color: "#C9A84C", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>توكيل</span>
        </div>
        {values.poaType ? (
          <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, background: values.poaType === "general" ? "rgba(251,191,36,0.2)" : "rgba(59,130,246,0.2)", color: values.poaType === "general" ? "#fbbf24" : "#93c5fd" }}>
            {values.poaType === "general" ? "عام" : "خاص"}
          </span>
        ) : (
          <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.3)" }}>نوع التوكيل</span>
        )}
      </div>

      {/* POA number */}
      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700, color: hasNumber ? "#fff" : "rgba(255,255,255,0.2)", marginBottom: 6 }}>
        {hasNumber ? `${values.poaNumber} / ${values.poaYear}` : "و/٠٠٠٠ / ٢٠٢٥"}
      </div>

      {/* Client */}
      <div style={{ fontSize: 14, color: hasClient ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.25)", marginBottom: 16 }}>
        {hasClient ? selectedClient.fullNameAr : "اختر الموكل..."}
      </div>

      {/* Divider */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.15)", marginBottom: 14 }} />

      {/* Info grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 12px" }}>
        {[
          { label: "مكتب التوثيق", value: values.notaryOffice || "..." },
          { label: "المحافظة", value: govName || "..." },
          { label: "تاريخ الإصدار", value: values.issueDate ? formatDate(values.issueDate) : "..." },
          { label: "تاريخ الانتهاء", value: values.hasExpiry && values.expiryDate ? formatDate(values.expiryDate) : "غير محدد" },
        ].map(({ label, value }) => (
          <div key={label}>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginBottom: 2 }}>{label}</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", fontFamily: label.includes("تاريخ") ? "'JetBrains Mono', monospace" : "inherit" }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Scope preview */}
      {values.scopeDescription && (
        <div style={{ marginTop: 14, fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {values.scopeDescription}
        </div>
      )}
      {!values.scopeDescription && (
        <div style={{ marginTop: 14, fontSize: 11, color: "rgba(255,255,255,0.2)", fontStyle: "italic" }}>وصف نطاق التوكيل...</div>
      )}
    </div>
  );
}

// ─── CLIENT COMBOBOX ──────────────────────────────────────────────────────────
function ClientCombobox({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = MOCK_CLIENTS_REF.find(c => c._id === value) ?? null;

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = MOCK_CLIENTS_REF.filter(c => !search || c.fullNameAr.includes(search) || (c.companyName ?? "").includes(search));

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: `1px solid ${open ? "#0F2544" : "#E4E2DC"}`, background: "#fff", display: "flex", alignItems: "center", gap: 8, cursor: "pointer", boxShadow: open ? "0 0 0 3px rgba(15,37,68,0.08)" : "none", transition: "all 0.15s" }}
      >
        {selected ? (
          <>
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: selected.clientType === "company" ? "#f3e8ff" : "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: selected.clientType === "company" ? "#7e22ce" : "#1e40af", flexShrink: 0 }}>
              {selected.clientType === "company" ? <Icons.Building2 size={12} /> : getClientInitials(selected.fullNameAr)}
            </div>
            <span style={{ flex: 1, fontSize: 13, color: "#111827", textAlign: "right" }}>{selected.fullNameAr}</span>
            <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 20, background: selected.clientType === "company" ? "#f3e8ff" : "#dbeafe", color: selected.clientType === "company" ? "#7e22ce" : "#1e40af" }}>
              {selected.clientType === "company" ? "شركة" : "فرد"}
            </span>
          </>
        ) : (
          <span style={{ fontSize: 13, color: "#9ca3af", flex: 1, textAlign: "right" }}>اختر الموكل...</span>
        )}
        <Icons.ChevronDown size={14} cls="" />
      </button>

      {open && (
        <div style={{ position: "absolute", top: "100%", right: 0, left: 0, marginTop: 4, background: "#fff", border: "1px solid #E4E2DC", borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.10)", zIndex: 200, overflow: "hidden" }}>
          <div style={{ padding: 8, borderBottom: "1px solid #f3f4f6" }}>
            <div style={{ position: "relative" }}>
              <Icons.Search size={14} cls="" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="ابحث عن موكل..."
                style={{ width: "100%", height: 34, paddingRight: 32, paddingLeft: 10, borderRadius: 6, border: "1px solid #E4E2DC", fontSize: 13, outline: "none", boxSizing: "border-box" }}
              />
              <div style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#9ca3af" }}>
                <Icons.Search size={14} />
              </div>
            </div>
          </div>
          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ padding: "20px 16px", textAlign: "center", fontSize: 13, color: "#9ca3af" }}>لا توجد نتائج</div>
            ) : filtered.map(c => (
              <div
                key={c._id}
                onClick={() => { onChange(c._id); setOpen(false); setSearch(""); }}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer", background: c._id === value ? "#f0f9ff" : "#fff", borderBottom: "1px solid #f9fafb" }}
                onMouseEnter={e => { if (c._id !== value) (e.currentTarget as HTMLElement).style.background = "#f9fafb"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = c._id === value ? "#f0f9ff" : "#fff"; }}
              >
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: c.clientType === "company" ? "#f3e8ff" : "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: c.clientType === "company" ? "#7e22ce" : "#1e40af", flexShrink: 0 }}>
                  {c.clientType === "company" ? <Icons.Building2 size={13} /> : getClientInitials(c.fullNameAr)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>{c.fullNameAr}</div>
                  <div style={{ fontSize: 11, color: "#9ca3af" }}>{c.clientType === "company" ? c.companyName : c.phone}</div>
                </div>
                <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 20, background: c.clientType === "company" ? "#f3e8ff" : "#dbeafe", color: c.clientType === "company" ? "#7e22ce" : "#1e40af" }}>
                  {c.clientType === "company" ? "شركة" : "فرد"}
                </span>
                {c._id === value && <Icons.Check size={14} cls="" />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── POA TYPE SELECTOR ────────────────────────────────────────────────────────
function PoaTypeSelector({ value, onChange }: { value: PoaType | ""; onChange: (v: PoaType) => void }) {
  const options: { type: PoaType; icon: React.ReactNode; title: string; desc: string; borderColor: string; bg: string }[] = [
    { type: "general", icon: <Icons.ScrollText size={24} />, title: "عام", desc: "توكيل شامل لجميع الإجراءات القانونية دون تقييد", borderColor: "#f59e0b", bg: "#fffbeb" },
    { type: "special", icon: <Icons.FileCheck size={24} />, title: "خاص", desc: "توكيل محدد لإجراء أو قضية بعينها", borderColor: "#3b82f6", bg: "#eff6ff" },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      {options.map(opt => {
        const isSelected = value === opt.type;
        return (
          <div
            key={opt.type}
            onClick={() => onChange(opt.type)}
            style={{ padding: 16, borderRadius: 10, border: `2px solid ${isSelected ? opt.borderColor : "#E4E2DC"}`, background: isSelected ? opt.bg : "#fff", cursor: "pointer", transition: "all 0.15s", position: "relative" }}
          >
            <div style={{ color: isSelected ? opt.borderColor : "#9ca3af", marginBottom: 8 }}>{opt.icon}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: isSelected ? "#111827" : "#374151", marginBottom: 4 }}>{opt.title}</div>
            <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>{opt.desc}</div>
            {isSelected && (
              <div style={{ position: "absolute", top: 10, left: 10, width: 18, height: 18, borderRadius: "50%", background: opt.borderColor, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icons.Check size={11} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── SECTION HEADER ───────────────────────────────────────────────────────────
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid #f3f4f6" }}>
      <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(15,37,68,0.06)", display: "flex", alignItems: "center", justifyContent: "center", color: "#0F2544" }}>{icon}</div>
      <span style={{ fontSize: 15, fontWeight: 600, color: "#0F2544" }}>{title}</span>
    </div>
  );
}

// ─── FORM FIELD ───────────────────────────────────────────────────────────────
function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#374151", marginBottom: 5 }}>
      {children}{required && <span style={{ color: "#b91c1c", marginRight: 2 }}>*</span>}
    </label>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 12, color: "#b91c1c" }}>
      <Icons.AlertCircle size={12} />{msg}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type = "text", dir, min, max, disabled }: { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string; dir?: string; min?: string; max?: string; disabled?: boolean }) {
  return (
    <input
      type={type} value={value} placeholder={placeholder} dir={dir} min={min} max={max} disabled={disabled}
      onChange={e => onChange(e.target.value)}
      style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, outline: "none", background: disabled ? "#f9fafb" : "#fff", boxSizing: "border-box", color: "#111827" }}
      onFocus={e => { (e.target as HTMLInputElement).style.borderColor = "#0F2544"; (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px rgba(15,37,68,0.08)"; }}
      onBlur={e => { (e.target as HTMLInputElement).style.borderColor = "#E4E2DC"; (e.target as HTMLInputElement).style.boxShadow = "none"; }}
    />
  );
}

// ─── NOTARY SUGGESTIONS ───────────────────────────────────────────────────────
function NotaryOfficeSuggestions({ visible, onSelect }: { visible: boolean; onSelect: (s: string) => void }) {
  if (!visible) return null;
  return (
    <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 6 }}>
      {NOTARY_SUGGESTIONS.map(s => (
        <button key={s} type="button" onMouseDown={e => { e.preventDefault(); onSelect(s); }} style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, border: "1px solid #E4E2DC", background: "#f9fafb", color: "#374151", cursor: "pointer", whiteSpace: "nowrap" }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "#0F2544"; (e.currentTarget as HTMLButtonElement).style.color = "#fff"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "#f9fafb"; (e.currentTarget as HTMLButtonElement).style.color = "#374151"; }}>
          {s}
        </button>
      ))}
    </div>
  );
}

// ─── DOCUMENT UPLOAD ZONE ─────────────────────────────────────────────────────
function DocumentUploadZone({ file, onChange }: { file: File | null; onChange: (f: File | null) => void }) {
  const [dragging, setDragging] = useState(false);
  return (
    <div>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) onChange(f); }}
        onClick={() => document.getElementById("doc-upload")?.click()}
        style={{ border: `2px dashed ${dragging ? "#C9A84C" : "#E4E2DC"}`, borderRadius: 10, padding: "20px 16px", textAlign: "center", background: dragging ? "#fffbeb" : "#fafaf9", cursor: "pointer", transition: "all 0.15s" }}
      >
        <input id="doc-upload" type="file" accept=".pdf" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) onChange(f); }} />
        {!file ? (
          <>
            <Icons.Upload size={28} cls="" />
            <div style={{ fontSize: 13, fontWeight: 500, color: "#374151", marginTop: 8, marginBottom: 3 }}>رفع صورة التوكيل الممسوح (PDF)</div>
            <div style={{ fontSize: 12, color: "#9ca3af" }}>يمكنك رفع المستند لاحقاً</div>
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <Icons.FileText size={24} cls="" />
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>{file.name}</div>
              <div style={{ fontSize: 11, color: "#9ca3af" }}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
            </div>
            <button type="button" onClick={e => { e.stopPropagation(); onChange(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 4, borderRadius: 4, marginRight: "auto" }}>
              <Icons.X size={14} />
            </button>
          </div>
        )}
      </div>
      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 5 }}>PDF فقط · الحد الأقصى: ١٠ ميجابايت</div>
    </div>
  );
}

// ─── SCOPE TEMPLATES ──────────────────────────────────────────────────────────
function ScopeTemplates({ onSelect }: { onSelect: (text: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div style={{ marginTop: 8 }}>
      <button type="button" onClick={() => setExpanded(e => !e)} style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", color: "#C9A84C", fontSize: 13, fontWeight: 500, padding: 0 }}>
        <Icons.ChevronDown size={14} cls="" />
        استخدام نص جاهز
        <span style={{ fontSize: 11, color: "#9ca3af", fontWeight: 400 }}>(٣ قوالب متاحة)</span>
      </button>
      {expanded && (
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6, animation: "expandDown 0.2s ease" }}>
          {POA_TEMPLATES.map(t => (
            <button
              key={t.label}
              type="button"
              onClick={() => { onSelect(t.text); setExpanded(false); }}
              style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #E4E2DC", background: "#fff", cursor: "pointer", fontSize: 13, color: "#374151", textAlign: "right", lineHeight: 1.5, transition: "all 0.15s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "#0F2544"; (e.currentTarget as HTMLButtonElement).style.background = "#f9fafb"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "#E4E2DC"; (e.currentTarget as HTMLButtonElement).style.background = "#fff"; }}
            >
              <div style={{ fontWeight: 600, color: "#0F2544", marginBottom: 3 }}>{t.label}</div>
              <div style={{ fontSize: 12, color: "#6b7280", display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{t.text}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SWITCH ───────────────────────────────────────────────────────────────────
function Switch({ checked, onChange, label, helper }: { checked: boolean; onChange: (v: boolean) => void; label: string; helper?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <div onClick={() => onChange(!checked)} style={{ width: 40, height: 22, borderRadius: 11, background: checked ? "#0F2544" : "#d1d5db", position: "relative", cursor: "pointer", flexShrink: 0, transition: "background 0.2s", marginTop: 2 }}>
        <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#fff", position: "absolute", top: 2, left: checked ? 20 : 2, transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 500, color: "#111827" }}>{label}</div>
        {helper && <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{helper}</div>}
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
function PoaCreatePage() {
  const toast = useToast();
  const [dev, setDev] = useState<DevControls>({ hasPreSelectedClient: false, simulateNumberTaken: false, simulateError: false });
  const [devOpen, setDevOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [successState, setSuccessState] = useState(false);
  const [notaryFocused, setNotaryFocused] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  // Pre-selected client from ?clientId simulation
  const preSelectedClient = dev.hasPreSelectedClient ? MOCK_CLIENTS_REF[1] ?? null : null;

  const [values, setValues] = useState<CreatePoaFormValues>({
    clientId: dev.hasPreSelectedClient ? (MOCK_CLIENTS_REF[1]?._id ?? "") : "",
    poaNumber: "", poaYear: new Date().getFullYear(),
    notaryOffice: "", notaryOfficeCity: "",
    governorateId: "", poaType: "",
    issueDate: today(), hasExpiry: false, expiryDate: "",
    scopeDescription: "",
  });

  // Sync pre-selected client toggle
  useEffect(() => {
    setValues(v => ({
      ...v,
      clientId: dev.hasPreSelectedClient ? (MOCK_CLIENTS_REF[1]?._id ?? "") : "",
    }));
  }, [dev.hasPreSelectedClient]);

  const set = useCallback((key: keyof CreatePoaFormValues, val: unknown) => {
    setValues(v => ({ ...v, [key]: val }));
    if (submitted) setErrors(e => ({ ...e, [key]: undefined }));
  }, [submitted]);

  const selectedClient = MOCK_CLIENTS_REF.find(c => c._id === values.clientId) ?? null;

  // POA number uniqueness
  const { status: numStatus } = useCheckPoaNumber(values.poaNumber, values.poaYear, dev.simulateNumberTaken);

  const [createPoa, { isLoading: isSubmitting }] = useCreatePoaMutation(dev.simulateError);

  const handleSubmit = async () => {
    setSubmitted(true);
    const errs = validate(values);
    if (numStatus === "taken") errs.poaNumber = "هذا الرقم مستخدم بالفعل لهذه السنة";
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    try {
      await createPoa(values).unwrap();
      toast.show({ type: "success", title: "تم إضافة التوكيل بنجاح" });
      setSuccessState(true);
    } catch (error) {
      const msg = (error as { data?: { message?: string } }).data?.message ?? "حدث خطأ. يرجى المحاولة مجدداً.";
      toast.show({ type: "error", title: "فشل الحفظ", description: msg });
    }
  };

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", background: "#F8F7F4", minHeight: "100vh" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes toastSlide { from { transform: translateX(-20px); opacity: 0; } to { transform: none; opacity: 1; } }
        @keyframes expandDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
        @keyframes slideDown { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 120px; } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input, select, textarea, button { font-family: inherit; }
        textarea { resize: vertical; }
        select:focus, input:focus { outline: none; }
      `}</style>

      <Sidebar />
      <TopBar />

      {/* MAIN CONTENT */}
      <div style={{ marginRight: 260, marginTop: 56, padding: "28px 32px", minHeight: "calc(100vh - 56px)" }}>

        {/* PAGE HEADER */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F2544", marginBottom: 4 }}>إضافة توكيل جديد</h1>
            <p style={{ fontSize: 13, color: "#6b7280" }}>تسجيل توكيل رسمي وربطه بموكل</p>
          </div>
          <button type="button" onClick={() => toast.show({ type: "success", title: "العودة إلى /poa" })} style={{ display: "flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, border: "1px solid #E4E2DC", background: "#fff", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>
            <Icons.ArrowRight size={14} />العودة للقائمة
          </button>
        </div>

        {/* TWO-COLUMN LAYOUT */}
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>

          {/* LEFT: PREVIEW PANEL */}
          <div style={{ width: 280, flexShrink: 0 }}>
            <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC", padding: 20, position: "sticky", top: 80 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 }}>معاينة بطاقة التوكيل</div>
              <PoaPreviewCard values={values} selectedClient={selectedClient} />
              <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 12, lineHeight: 1.6, padding: "10px 12px", background: "#f9fafb", borderRadius: 8 }}>
                رقم التوكيل + السنة يجب أن يكون فريداً لكل موكل في مكتبك
              </div>
            </div>
          </div>

          {/* RIGHT: FORM */}
          <div style={{ flex: 1 }}>
            <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC", overflow: "hidden" }}>
              <div style={{ padding: 28 }}>

                {/* PRE-SELECTED CLIENT BANNER */}
                {dev.hasPreSelectedClient && preSelectedClient && (
                  <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 10, padding: "12px 14px", marginBottom: 24, display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: preSelectedClient.clientType === "company" ? "#f3e8ff" : "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center", color: preSelectedClient.clientType === "company" ? "#7e22ce" : "#1e40af", flexShrink: 0 }}>
                      {preSelectedClient.clientType === "company" ? <Icons.Building2 size={16} /> : <span style={{ fontSize: 12, fontWeight: 700 }}>{getClientInitials(preSelectedClient.fullNameAr)}</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: "#1e40af" }}>{preSelectedClient.fullNameAr}</span>
                        <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 20, background: "#dbeafe", color: "#1e40af" }}>فرد</span>
                      </div>
                      <div style={{ fontSize: 11, color: "#3b82f6", marginTop: 2 }}>تم تحديد الموكل مسبقاً</div>
                    </div>
                    <Icons.Lock size={14} cls="" />
                  </div>
                )}

                {/* SECTION 1 — CLIENT */}
                {!dev.hasPreSelectedClient && (
                  <div style={{ marginBottom: 28 }}>
                    <SectionHeader icon={<Icons.Users size={16} />} title="اختيار الموكل" />
                    <FieldLabel required>الموكل</FieldLabel>
                    <ClientCombobox value={values.clientId} onChange={id => set("clientId", id)} />
                    <FieldError msg={errors.clientId} />
                  </div>
                )}

                {/* SECTION 2 — POA DATA */}
                <div style={{ marginBottom: 28 }}>
                  <SectionHeader icon={<Icons.ScrollText size={16} />} title="بيانات التوكيل" />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                    {/* POA Number */}
                    <div>
                      <FieldLabel required>رقم التوكيل</FieldLabel>
                      <div style={{ position: "relative" }}>
                        <TextInput
                          value={values.poaNumber}
                          onChange={v => set("poaNumber", v)}
                          placeholder="و/١٢٣٤"
                          disabled={isSubmitting}
                        />
                        {numStatus === "checking" && values.poaNumber && (
                          <div style={{ position: "absolute", top: "50%", left: 10, transform: "translateY(-50%)" }}>
                            <Icons.Loader2 size={14} />
                          </div>
                        )}
                        {numStatus === "available" && values.poaNumber && (
                          <div style={{ position: "absolute", top: "50%", left: 10, transform: "translateY(-50%)", color: "#15803d" }}>
                            <Icons.CheckCircle2 size={14} />
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>مثال: و/٤٥٢١ أو ت/١١٠٢</div>
                      {numStatus === "taken" && values.poaNumber && (
                        <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 12, color: "#b91c1c" }}>
                          <Icons.AlertCircle size={12} />هذا الرقم مستخدم بالفعل لهذه السنة
                        </div>
                      )}
                      {numStatus === "available" && values.poaNumber && (
                        <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 12, color: "#15803d" }}>
                          <Icons.CheckCircle2 size={12} />متاح
                        </div>
                      )}
                      <FieldError msg={errors.poaNumber} />
                    </div>

                    {/* POA Year */}
                    <div>
                      <FieldLabel required>سنة التوكيل</FieldLabel>
                      <input
                        type="number"
                        value={values.poaYear}
                        min={2000}
                        max={new Date().getFullYear() + 1}
                        onChange={e => set("poaYear", parseInt(e.target.value) || new Date().getFullYear())}
                        disabled={isSubmitting}
                        style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 14, fontFamily: "'JetBrains Mono', monospace", textAlign: "center", outline: "none", fontWeight: 600, color: "#0F2544", direction: "ltr", boxSizing: "border-box" }}
                        onFocus={e => { e.target.style.borderColor = "#0F2544"; e.target.style.boxShadow = "0 0 0 3px rgba(15,37,68,0.08)"; }}
                        onBlur={e => { e.target.style.borderColor = "#E4E2DC"; e.target.style.boxShadow = "none"; }}
                      />
                      <FieldError msg={errors.poaYear} />
                    </div>
                  </div>

                  {/* POA Type */}
                  <FieldLabel required>نوع التوكيل</FieldLabel>
                  <PoaTypeSelector value={values.poaType} onChange={v => set("poaType", v)} />
                  <FieldError msg={errors.poaType} />
                </div>

                {/* SECTION 3 — NOTARY OFFICE */}
                <div style={{ marginBottom: 28 }}>
                  <SectionHeader icon={<Icons.MapPin size={16} />} title="مكتب التوثيق والموقع" />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 14 }}>
                    <div>
                      <FieldLabel required>مكتب التوثيق</FieldLabel>
                      <input
                        type="text"
                        value={values.notaryOffice}
                        placeholder="الشهر العقاري — الزمالك"
                        disabled={isSubmitting}
                        onChange={e => set("notaryOffice", e.target.value)}
                        onFocus={() => setNotaryFocused(true)}
                        onBlur={() => setTimeout(() => setNotaryFocused(false), 150)}
                        style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, outline: "none", boxSizing: "border-box" }}
                      />
                      <NotaryOfficeSuggestions visible={notaryFocused} onSelect={s => { set("notaryOffice", s); }} />
                      <FieldError msg={errors.notaryOffice} />
                    </div>
                    <div>
                      <FieldLabel>مدينة المكتب</FieldLabel>
                      <TextInput value={values.notaryOfficeCity} onChange={v => set("notaryOfficeCity", v)} placeholder="القاهرة" disabled={isSubmitting} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <FieldLabel required>المحافظة</FieldLabel>
                      <select
                        value={values.governorateId}
                        onChange={e => set("governorateId", e.target.value)}
                        disabled={isSubmitting}
                        style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, background: "#fff", color: values.governorateId ? "#111827" : "#9ca3af", cursor: "pointer", boxSizing: "border-box" }}
                      >
                        <option value="">اختر المحافظة...</option>
                        {MOCK_GOVERNORATES.map(g => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
                      </select>
                      <FieldError msg={errors.governorateId} />
                    </div>
                  </div>
                </div>

                {/* SECTION 4 — DATES */}
                <div style={{ marginBottom: 28 }}>
                  <SectionHeader icon={<Icons.Calendar size={16} />} title="التواريخ والمدة" />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                    <div>
                      <FieldLabel required>تاريخ الإصدار</FieldLabel>
                      <input
                        type="date"
                        value={values.issueDate}
                        onChange={e => set("issueDate", e.target.value)}
                        disabled={isSubmitting}
                        dir="ltr"
                        style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, fontFamily: "'JetBrains Mono', monospace", outline: "none", boxSizing: "border-box", color: "#111827" }}
                      />
                      <FieldError msg={errors.issueDate} />
                    </div>
                  </div>

                  {/* Expiry toggle */}
                  <Switch
                    checked={values.hasExpiry}
                    onChange={v => set("hasExpiry", v)}
                    label="تحديد تاريخ انتهاء للتوكيل"
                    helper="اتركه بدون تحديد للتوكيلات العامة غير المحددة المدة"
                  />

                  {/* Expiry date field (animated) */}
                  {values.hasExpiry && (
                    <div style={{ marginTop: 16, animation: "slideDown 0.2s ease" }}>
                      <FieldLabel required>تاريخ الانتهاء</FieldLabel>
                      <input
                        type="date"
                        value={values.expiryDate}
                        min={values.issueDate}
                        onChange={e => set("expiryDate", e.target.value)}
                        disabled={isSubmitting}
                        dir="ltr"
                        style={{ width: "100%", height: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, fontFamily: "'JetBrains Mono', monospace", outline: "none", boxSizing: "border-box", color: "#111827", maxWidth: 240 }}
                      />
                      {values.expiryDate && daysUntil(values.expiryDate) >= 0 && daysUntil(values.expiryDate) <= 30 && (
                        <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 6, fontSize: 12, color: "#b45309" }}>
                          <Icons.AlertTriangle size={12} />
                          هذا التوكيل سينتهي خلال {daysUntil(values.expiryDate)} يوم من اليوم
                        </div>
                      )}
                      <FieldError msg={errors.expiryDate} />
                    </div>
                  )}
                </div>

                {/* SECTION 5 — SCOPE */}
                <div style={{ marginBottom: 28 }}>
                  <SectionHeader icon={<Icons.FileText size={16} />} title="نطاق التوكيل" />
                  <FieldLabel>نطاق ومضمون التوكيل</FieldLabel>
                  <div style={{ position: "relative" }}>
                    <textarea
                      value={values.scopeDescription}
                      onChange={e => { if (e.target.value.length <= 1000) set("scopeDescription", e.target.value); }}
                      rows={4}
                      disabled={isSubmitting}
                      placeholder="اكتب وصفاً لما يتضمنه هذا التوكيل من صلاحيات وإجراءات..."
                      style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, lineHeight: 1.7, outline: "none", boxSizing: "border-box", background: "#fff", color: "#111827" }}
                      onFocus={e => { e.target.style.borderColor = "#0F2544"; e.target.style.boxShadow = "0 0 0 3px rgba(15,37,68,0.08)"; }}
                      onBlur={e => { e.target.style.borderColor = "#E4E2DC"; e.target.style.boxShadow = "none"; }}
                    />
                    <div style={{ textAlign: "left", fontSize: 11, color: "#9ca3af", marginTop: 4 }}>{values.scopeDescription.length} / ١٠٠٠</div>
                  </div>
                  <ScopeTemplates onSelect={text => set("scopeDescription", text)} />
                </div>

                {/* SECTION 6 — DOCUMENT */}
                <div style={{ marginBottom: 8 }}>
                  <SectionHeader icon={<Icons.FileUp size={16} />} title="مستند التوكيل (اختياري)" />
                  <DocumentUploadZone file={docFile} onChange={setDocFile} />
                </div>
              </div>

              {/* STICKY FOOTER */}
              <div style={{ borderTop: "1px solid #E4E2DC", padding: "16px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", boxShadow: "0 -4px 12px rgba(0,0,0,0.05)", position: "sticky", bottom: 0 }}>
                <button type="button" onClick={() => toast.show({ type: "success", title: "العودة إلى /poa" })} style={{ height: 36, padding: "0 16px", borderRadius: 8, border: "1px solid #E4E2DC", background: "transparent", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>
                  إلغاء
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {successState && (
                    <span style={{ fontSize: 13, color: "#15803d", display: "flex", alignItems: "center", gap: 5 }}>
                      <Icons.CheckCircle2 size={14} />جاري التوجيه لصفحة التوكيل...
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSubmitting || successState}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 20px", borderRadius: 8, border: "none", background: isSubmitting || successState ? "#6b7280" : "#0F2544", color: "#fff", fontSize: 13, fontWeight: 500, cursor: isSubmitting || successState ? "not-allowed" : "pointer" }}
                  >
                    {isSubmitting && <Icons.Loader2 size={14} />}
                    {isSubmitting ? "جاري الحفظ..." : "حفظ التوكيل"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DEV CONTROLS */}
      <div style={{ position: "fixed", bottom: 16, right: 16, zIndex: 2000 }}>
        <button onClick={() => setDevOpen(o => !o)} style={{ background: "#0F2544", color: "#C9A84C", border: "none", borderRadius: 10, padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
          🛠 Dev Controls
        </button>
        {devOpen && (
          <div style={{ position: "absolute", bottom: 44, right: 0, background: "#0F2544", borderRadius: 12, padding: 16, minWidth: 240, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#C9A84C", marginBottom: 12, letterSpacing: "0.05em" }}>SIMULATION CONTROLS</div>
            {[
              { key: "hasPreSelectedClient", label: "Pre-selected Client (?clientId)" },
              { key: "simulateNumberTaken", label: "POA Number Already Taken" },
              { key: "simulateError", label: "API Submit Error" },
            ].map(({ key, label }) => (
              <label key={key} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", marginBottom: 10 }}>
                <div onClick={() => setDev(c => ({ ...c, [key]: !c[key as keyof DevControls] }))} style={{ width: 36, height: 20, borderRadius: 10, background: dev[key as keyof DevControls] ? "#C9A84C" : "rgba(255,255,255,0.2)", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
                  <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 2, left: dev[key as keyof DevControls] ? 18 : 2, transition: "left 0.2s" }} />
                </div>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.8)" }}>{label}</span>
              </label>
            ))}
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", marginTop: 8, paddingTop: 10 }}>
              <button onClick={() => { setErrors({}); setSubmitted(false); setSuccessState(false); setValues({ clientId: dev.hasPreSelectedClient ? (MOCK_CLIENTS_REF[1]?._id ?? "") : "", poaNumber: "", poaYear: new Date().getFullYear(), notaryOffice: "", notaryOfficeCity: "", governorateId: "", poaType: "", issueDate: today(), hasExpiry: false, expiryDate: "", scopeDescription: "" }); }} style={{ width: "100%", padding: "6px 0", borderRadius: 6, border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "rgba(255,255,255,0.7)", fontSize: 12, cursor: "pointer" }}>
                ↺ إعادة تعيين النموذج
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return <ToastProvider><PoaCreatePage /></ToastProvider>;
}
