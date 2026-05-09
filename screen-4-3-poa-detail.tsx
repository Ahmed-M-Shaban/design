"use client";

import React, { useState, useCallback, useReducer } from "react";

// ─── ICON SYSTEM ──────────────────────────────────────────────────────────────
const Ic = ({ d, size = 16, style: s, sw = 2 }: { d: string | string[]; size?: number; style?: React.CSSProperties; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, ...s }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const I = {
  LayoutDashboard: (p: { size?: number; style?: React.CSSProperties }) => <Ic {...p} d={["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z","M9 22V12h6v10"]} />,
  Users:       (p: any) => <Ic {...p} d={["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2","M23 21v-2a4 4 0 0 0-3-3.87","M16 3.13a4 4 0 0 1 0 7.75","M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0"]} />,
  ScrollText:  (p: any) => <Ic {...p} d={["M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4","M19 3H9.5A1.5 1.5 0 0 0 8 4.5v11","M12 11h6","M12 7h6","M12 15h4"]} />,
  Briefcase:   (p: any) => <Ic {...p} d={["M21 16V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z","M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2","M3 10h18"]} />,
  CalendarDays:(p: any) => <Ic {...p} d={["M8 2v4","M16 2v4","M3 8h18","M21 6H3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z","M8 14h.01","M12 14h.01","M16 14h.01","M8 18h.01","M12 18h.01"]} />,
  CheckSquare: (p: any) => <Ic {...p} d={["M9 11l3 3L22 4","M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"]} />,
  Wallet:      (p: any) => <Ic {...p} d={["M21 12V7H5a2 2 0 0 1 0-4h14v4","M3 5v14a2 2 0 0 0 2 2h16v-5","M18 12a2 2 0 0 0 0 4h4v-4z"]} />,
  Settings2:   (p: any) => <Ic {...p} d={["M20 7h-9","M14 17H5","M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","M7 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  LogOut:      (p: any) => <Ic {...p} d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4","M16 17l5-5-5-5","M21 12H9"]} />,
  Bell:        (p: any) => <Ic {...p} d={["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9","M13.73 21a2 2 0 0 1-3.46 0"]} />,
  Search:      (p: any) => <Ic {...p} d={["M21 21l-4.35-4.35","M17 11A6 6 0 1 0 5 11a6 6 0 0 0 12 0z"]} />,
  Pencil:      (p: any) => <Ic {...p} d={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7","M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]} />,
  Eye:         (p: any) => <Ic {...p} d={["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z","M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  FileUp:      (p: any) => <Ic {...p} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M12 18v-6","M9 15l3-3 3 3"]} />,
  FileText:    (p: any) => <Ic {...p} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M16 13H8","M16 17H8","M10 9H8"]} />,
  FileQuestion:(p: any) => <Ic {...p} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M12 17h.01","M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"]} />,
  Download:    (p: any) => <Ic {...p} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M7 10l5 5 5-5","M12 15V3"]} />,
  RefreshCw:   (p: any) => <Ic {...p} d={["M23 4v6h-6","M1 20v-6h6","M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"]} />,
  Building2:   (p: any) => <Ic {...p} d={["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18z","M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2","M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2","M10 6h4","M10 10h4","M10 14h4","M10 18h4"]} />,
  MapPin:      (p: any) => <Ic {...p} d={["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z","M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  Calendar:    (p: any) => <Ic {...p} d={["M8 2v4","M16 2v4","M3 10h18","M21 8H3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2z"]} />,
  Clock:       (p: any) => <Ic {...p} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M12 6v6l4 2"]} />,
  MoreHorizontal:(p: any) => <Ic {...p} d={["M5 12h.01","M12 12h.01","M19 12h.01"]} sw={2.5} />,
  AlertTriangle:(p: any) => <Ic {...p} d={["M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z","M12 9v4","M12 17h.01"]} />,
  XCircle:     (p: any) => <Ic {...p} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M15 9l-6 6","M9 9l6 6"]} />,
  ShieldCheck: (p: any) => <Ic {...p} d={["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z","M9 12l2 2 4-4"]} />,
  ShieldOff:   (p: any) => <Ic {...p} d={["M19.7 14a6.9 6.9 0 0 0 .3-2V5l-8-3-3.2 1.2","M4.7 4.7 4 5v7c0 6 8 10 8 10a20.3 20.3 0 0 0 5.62-4.38","M1 1l22 22"]} />,
  Trash2:      (p: any) => <Ic {...p} d={["M3 6h18","M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2","M10 11v6","M14 11v6"]} />,
  Link:        (p: any) => <Ic {...p} d={["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71","M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"]} />,
  History:     (p: any) => <Ic {...p} d={["M3 3v5h5","M3.05 13A9 9 0 1 0 6 5.3L3 8","M12 7v5l4 2"]} />,
  Upload:      (p: any) => <Ic {...p} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M17 8l-5-5-5 5","M12 3v12"]} />,
  X:           (p: any) => <Ic {...p} d={["M18 6 6 18","M6 6l12 12"]} />,
  Loader2:     (p: any) => <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 1s linear infinite", flexShrink: 0, ...p.style }}><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>,
  ArrowRight:  (p: any) => <Ic {...p} d={["M5 12h14","M12 5l7 7-7 7"]} />,
  ChevronLeft: (p: any) => <Ic {...p} d={["M15 18l-6-6 6-6"]} />,
};

// ─── TYPES ────────────────────────────────────────────────────────────────────
type PoaType = "general" | "special";
type ClientType = "individual" | "company";
type CaseStatus = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
interface IUserRef { _id: string; firstName: string; lastName: string; }
interface IGovernorateRef { _id: string; nameAr: string; nameEn: string; }
interface IClientRef { _id: string; fullNameAr: string; clientType: ClientType; companyName?: string; phone: string; nationalId?: string; }
interface IPoa {
  _id: string; tenant: string; client: IClientRef;
  poaNumber: string; poaYear: number;
  notaryOffice: string; notaryOfficeCity: string;
  governorate: IGovernorateRef; poaType: PoaType;
  issueDate: string; expiryDate: string | null;
  scopeDescription: string; documentUrl?: string;
  isActive: boolean; createdBy: IUserRef;
  createdAt: string; updatedAt: string;
  linkedCasesCount?: number;
}
interface ILinkedCase {
  _id: string; internalFileNumber: string; courtCaseNumber?: string;
  caseSubject: string; caseType?: string;
  litigationDegree: "جزئي" | "ابتدائي" | "استئناف" | "نقض";
  court: { _id: string; nameAr: string };
  status: CaseStatus; responsibleLawyer: IUserRef; filingDate?: string;
}
type DialogMode = "deactivate" | "activate" | "delete" | "upload" | null;
interface UiState { dialogMode: DialogMode; }
type UiAction = { type: "OPEN"; mode: DialogMode } | { type: "CLOSE" };

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const NOW = Date.now();
const MOCK_GOVERNORATES: IGovernorateRef[] = [
  { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" },
  { _id: "g2", nameAr: "الجيزة", nameEn: "Giza" },
  { _id: "g3", nameAr: "الإسكندرية", nameEn: "Alexandria" },
];
const MOCK_CLIENTS: IClientRef[] = [
  { _id: "cl1", fullNameAr: "أحمد منصور كمال", clientType: "individual", phone: "+201012345678", nationalId: "29901011234567" },
  { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير", clientType: "company", phone: "+20222345678", companyName: "شركة النيل للتجارة والتصدير" },
  { _id: "cl3", fullNameAr: "سارة علي محمود", clientType: "individual", phone: "+201234567890", nationalId: "30005152198765" },
  { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر", clientType: "individual", phone: "+201567890123", nationalId: "27803041987654" },
  { _id: "cl5", fullNameAr: "مجموعة الفجر للاستثمار العقاري", clientType: "company", phone: "+20333456789", companyName: "مجموعة الفجر للاستثمار العقاري" },
  { _id: "cl7", fullNameAr: "عمر طارق الشافعي", clientType: "individual", phone: "+201444555666", nationalId: "30112151456789" },
];
const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];
const MOCK_POAS: IPoa[] = [
  { _id: "poa1", tenant: "t1", client: MOCK_CLIENTS[1]!, poaNumber: "و/٤٥٢١", poaYear: 2024, notaryOffice: "الشهر العقاري — الزمالك", notaryOfficeCity: "القاهرة", governorate: MOCK_GOVERNORATES[0]!, poaType: "general", issueDate: "2024-03-01", expiryDate: null, scopeDescription: "توكيل عام لاتخاذ جميع الإجراءات القانونية اللازمة أمام المحاكم وهيئات التحكيم والجهات الإدارية والحكومية، بما في ذلك رفع الدعاوى والطعن في الأحكام والتنفيذ عليها وإبرام التسويات.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-03-01", updatedAt: "2024-03-01", linkedCasesCount: 3 },
  { _id: "poa2", tenant: "t1", client: MOCK_CLIENTS[1]!, poaNumber: "و/٧٧٨٣", poaYear: 2025, notaryOffice: "التوثيق بمدينة نصر", notaryOfficeCity: "القاهرة", governorate: MOCK_GOVERNORATES[0]!, poaType: "special", issueDate: "2025-01-15", expiryDate: "2025-12-31", scopeDescription: "توكيل خاص للتقاضي في القضية رقم ١٢٣٤/٢٠٢٥ أمام محكمة القاهرة التجارية فقط.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-15", updatedAt: "2025-01-15", linkedCasesCount: 1 },
  { _id: "poa3", tenant: "t1", client: MOCK_CLIENTS[0]!, poaNumber: "ت/١١٠٢", poaYear: 2024, notaryOffice: "الشهر العقاري — المعادي", notaryOfficeCity: "القاهرة", governorate: MOCK_GOVERNORATES[0]!, poaType: "special", issueDate: "2024-05-10", expiryDate: new Date(NOW + 15 * 86400000).toISOString().split("T")[0]!, scopeDescription: "توكيل خاص لاستخراج المستندات الرسمية وشهادات القيد من الجهات الحكومية.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAWYERS[1]!, createdAt: "2024-05-10", updatedAt: "2024-05-10", linkedCasesCount: 2 },
  { _id: "poa4", tenant: "t1", client: MOCK_CLIENTS[2]!, poaNumber: "و/٢٢٤٥", poaYear: 2023, notaryOffice: "الشهر العقاري — الدقي", notaryOfficeCity: "الجيزة", governorate: MOCK_GOVERNORATES[1]!, poaType: "general", issueDate: "2023-09-01", expiryDate: "2024-09-01", scopeDescription: "توكيل عام للتمثيل في إجراءات الطلاق والحضانة أمام محاكم الأحوال الشخصية.", documentUrl: undefined, isActive: true, createdBy: MOCK_LAWYERS[2]!, createdAt: "2023-09-01", updatedAt: "2023-09-01", linkedCasesCount: 1 },
  { _id: "poa5", tenant: "t1", client: MOCK_CLIENTS[4]!, poaNumber: "م/٠٠٣١", poaYear: 2024, notaryOffice: "التوثيق بوسط البلد", notaryOfficeCity: "القاهرة", governorate: MOCK_GOVERNORATES[0]!, poaType: "general", issueDate: "2024-01-10", expiryDate: null, scopeDescription: "توكيل عام للتعامل في جميع العقارات والاستثمارات العقارية والتقاضي بشأنها.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: false, createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-01-10", updatedAt: "2024-08-15", linkedCasesCount: 4 },
  { _id: "poa6", tenant: "t1", client: MOCK_CLIENTS[3]!, poaNumber: "ت/٣٣٨٨", poaYear: 2025, notaryOffice: "الشهر العقاري — الإسكندرية", notaryOfficeCity: "الإسكندرية", governorate: MOCK_GOVERNORATES[2]!, poaType: "special", issueDate: "2025-02-01", expiryDate: new Date(NOW + 90 * 86400000).toISOString().split("T")[0]!, scopeDescription: "توكيل خاص لمتابعة قضية الاستئناف رقم ٧٨٩/٢٠٢٥ أمام محكمة استئناف الإسكندرية.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-02-01", updatedAt: "2025-02-01", linkedCasesCount: 1 },
  { _id: "poa7", tenant: "t1", client: MOCK_CLIENTS[5]!, poaNumber: "و/٥٥١٧", poaYear: 2025, notaryOffice: "التوثيق بالجيزة", notaryOfficeCity: "الجيزة", governorate: MOCK_GOVERNORATES[1]!, poaType: "general", issueDate: "2025-03-10", expiryDate: null, scopeDescription: "توكيل عام لاتخاذ الإجراءات القانونية في النزاع العقاري المتعلق بملكية الشقة.", documentUrl: undefined, isActive: true, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10", linkedCasesCount: 0 },
];
const MOCK_LINKED_CASES: ILinkedCase[] = [
  { _id: "c1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", litigationDegree: "ابتدائي", court: { _id: "ct1", nameAr: "محكمة القاهرة التجارية" }, status: "active", responsibleLawyer: MOCK_LAWYERS[0]!, filingDate: "2025-01-08" },
  { _id: "c2", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseSubject: "دعوى استرداد أموال — عقد مقاولة", caseType: "تجاري", litigationDegree: "استئناف", court: { _id: "ct2", nameAr: "محكمة استئناف القاهرة" }, status: "adjourned", responsibleLawyer: MOCK_LAWYERS[0]!, filingDate: "2024-06-15" },
  { _id: "c3", internalFileNumber: "MLF-2024-031", caseSubject: "نزاع عمالي — فصل تعسفي", caseType: "عمالي", litigationDegree: "ابتدائي", court: { _id: "ct3", nameAr: "محكمة العمال" }, status: "won", responsibleLawyer: MOCK_LAWYERS[1]!, filingDate: "2024-02-10" },
];
const MOCK_USER = { _id: "u1", firstName: "محمد", lastName: "السيد", role: "firm_admin" as const, tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" } };

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatDate(iso: string): string { return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }); }
function getPoaExpiryStatus(expiryDate: string | null, isActive: boolean): { label: string; color: "green" | "amber" | "red" | "neutral"; daysRemaining: number | null } {
  if (!isActive) return { label: "موقوف", color: "neutral", daysRemaining: null };
  if (!expiryDate) return { label: "نشط — غير محدد المدة", color: "green", daysRemaining: null };
  const days = Math.ceil((new Date(expiryDate).getTime() - NOW) / 86400000);
  if (days < 0) return { label: "منتهي الصلاحية", color: "red", daysRemaining: days };
  if (days <= 30) return { label: `ينتهي خلال ${days} يوم`, color: "amber", daysRemaining: days };
  return { label: "نشط", color: "green", daysRemaining: days };
}
function getClientInitials(name: string): string { const p = name.trim().split(" "); return p.length >= 2 ? `${p[0]![0] ?? ""}${p[1]![0] ?? ""}` : p[0]![0] ?? "؟"; }

const caseStatusConfig: Record<CaseStatus, { label: string; bg: string; color: string }> = {
  active:   { label: "نشط",      bg: "#dcfce7", color: "#15803d" },
  adjourned:{ label: "مؤجل",     bg: "#dbeafe", color: "#1e40af" },
  closed:   { label: "مغلق",     bg: "#f3f4f6", color: "#6b7280" },
  won:      { label: "كسب",      bg: "#dcfce7", color: "#15803d" },
  lost:     { label: "خسارة",    bg: "#fee2e2", color: "#b91c1c" },
  settled:  { label: "تسوية",    bg: "#f3e8ff", color: "#7e22ce" },
  archived: { label: "مؤرشف",    bg: "#f3f4f6", color: "#6b7280" },
};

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
          <div key={t.id} style={{ background: t.type === "success" ? "#f0fdf4" : "#fef2f2", border: `1px solid ${t.type === "success" ? "#bbf7d0" : "#fecaca"}`, borderRadius: 10, padding: "12px 16px", minWidth: 280, boxShadow: "0 4px 12px rgba(0,0,0,0.1)", animation: "toastIn 0.2s ease" }}>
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
function useMut(simError: boolean): (arg: string) => { unwrap: () => Promise<void> } {
  return useCallback((arg: string) => ({
    unwrap: () => new Promise<void>((res, rej) => { setTimeout(() => { simError ? rej({ data: { message: "خطأ في الخادم" } }) : res(); }, 1200); }),
  }), [simError]);
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV = [
  { label: "الرئيسية", items: [{ icon: <I.LayoutDashboard size={16} />, label: "لوحة التحكم", id: "dash" }] },
  { label: "إدارة القضايا", items: [{ icon: <I.Users size={16} />, label: "العملاء", id: "cl" }, { icon: <I.ScrollText size={16} />, label: "التوكيلات", id: "poa" }, { icon: <I.Briefcase size={16} />, label: "القضايا", id: "ca" }, { icon: <I.CalendarDays size={16} />, label: "الجلسات", id: "se" }] },
  { label: "التشغيل", items: [{ icon: <I.CheckSquare size={16} />, label: "المهام", id: "ta" }, { icon: <I.Wallet size={16} />, label: "المالية", id: "fi" }] },
  { label: "الإعدادات", items: [{ icon: <I.Settings2 size={16} />, label: "إعدادات المكتب", id: "st" }] },
];
function Sidebar() {
  return (
    <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 260, background: "#0F2544", display: "flex", flexDirection: "column", zIndex: 200 }}>
      <div style={{ padding: "20px 16px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}><I.ScrollText size={20} /></div>
          <div><div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{MOCK_USER.tenant.firmNameAr}</div><div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>{MOCK_USER.tenant.firmName}</div></div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.08)" }} />
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "0 8px" }}>
        {NAV.map(g => (
          <div key={g.label} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 10, fontWeight: 500, color: "rgba(255,255,255,0.25)", letterSpacing: "0.1em", textTransform: "uppercase", padding: "0 8px", marginBottom: 4 }}>{g.label}</div>
            {g.items.map(item => {
              const active = item.id === "poa";
              return <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 8, marginBottom: 2, cursor: "pointer", background: active ? "rgba(255,255,255,0.1)" : "transparent", color: active ? "#C9A84C" : "rgba(255,255,255,0.55)", fontSize: 13, fontWeight: 500 }}>{item.icon}{item.label}</div>;
            })}
          </div>
        ))}
      </div>
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#C9A84C" }}>{MOCK_USER.firstName[0]}</div>
        <div style={{ flex: 1 }}><div style={{ color: "#fff", fontSize: 13, fontWeight: 500 }}>{MOCK_USER.firstName} {MOCK_USER.lastName}</div><div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>مدير المكتب</div></div>
        <button style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)", padding: 4 }}><I.LogOut size={15} /></button>
      </div>
    </div>
  );
}

function TopBar({ poa }: { poa: IPoa | null }) {
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 260, height: 56, background: "#fff", borderBottom: "1px solid #E4E2DC", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", zIndex: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#6b7280" }}>
        <span>الرئيسية</span><span style={{ color: "#9ca3af" }}>‹</span>
        <span style={{ cursor: "pointer" }}>التوكيلات</span><span style={{ color: "#9ca3af" }}>‹</span>
        <code style={{ fontFamily: "'JetBrains Mono', monospace", color: "#0F2544", fontWeight: 600, background: "#fffbeb", border: "1px solid #fcd34d", padding: "2px 8px", borderRadius: 5, fontSize: 12 }}>{poa ? `${poa.poaNumber} / ${poa.poaYear}` : "..."}</code>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ position: "relative" }}><I.Search size={16} style={{ color: "#9ca3af" }} /></div>
        <div style={{ position: "relative", cursor: "pointer" }}>
          <I.Bell size={18} />
          <div style={{ position: "absolute", top: -4, right: -4, width: 14, height: 14, borderRadius: "50%", background: "#b91c1c", border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 8, color: "#fff", fontWeight: 700 }}>٣</span></div>
        </div>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#0F2544", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#C9A84C", cursor: "pointer" }}>م</div>
      </div>
    </div>
  );
}

// ─── DROPDOWN MENU ────────────────────────────────────────────────────────────
function Dropdown({ trigger, items }: { trigger: React.ReactNode; items: React.ReactNode[] }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div onClick={e => { e.stopPropagation(); setOpen(o => !o); }}>{trigger}</div>
      {open && <div style={{ position: "absolute", top: "100%", left: 0, marginTop: 4, background: "#fff", border: "1px solid #E4E2DC", borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.10)", minWidth: 180, zIndex: 300, overflow: "hidden" }}>{items.map((it, i) => <div key={i} onClick={() => setOpen(false)}>{it}</div>)}</div>}
    </div>
  );
}
function DItem({ icon, label, danger, onClick }: { icon: React.ReactNode; label: string; danger?: boolean; onClick?: () => void }) {
  return <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", fontSize: 13, color: danger ? "#b91c1c" : "#374151", cursor: "pointer" }} onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = danger ? "#fef2f2" : "#f9fafb"; }} onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}>{icon}<span>{label}</span></div>;
}
function DSep() { return <div style={{ height: 1, background: "#f3f4f6", margin: "4px 0" }} />; }

// ─── MODAL ────────────────────────────────────────────────────────────────────
function Modal({ open, onClose, children, maxWidth = 480 }: { open: boolean; onClose: () => void; children: React.ReactNode; maxWidth?: number }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", animation: "modalIn 0.2s ease" }}>{children}</div>
    </div>
  );
}

// ─── ACTION DIALOG ────────────────────────────────────────────────────────────
function ActionDialog({ mode, poa, onClose, onDone }: { mode: DialogMode; poa: IPoa; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  if (!mode || mode === "upload") return null;
  const linkedCount = poa.linkedCasesCount ?? 0;
  const cannotDelete = mode === "delete" && linkedCount > 0;

  const hdrs: Record<string, { bg: string; border: string; icon: React.ReactNode; title: string }> = {
    deactivate: { bg: "#fef2f2", border: "#fecaca", icon: <I.ShieldOff size={22} style={{ color: "#b91c1c" }} />, title: "إيقاف التوكيل" },
    activate:   { bg: "#f0fdf4", border: "#bbf7d0", icon: <I.ShieldCheck size={22} style={{ color: "#15803d" }} />, title: "تفعيل التوكيل" },
    delete:     { bg: "#fef2f2", border: "#fecaca", icon: <I.Trash2 size={22} style={{ color: "#b91c1c" }} />, title: "حذف التوكيل نهائياً" },
  };
  const h = hdrs[mode]!;

  const handleConfirm = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setLoading(false);
    toast.show({ type: "success", title: mode === "deactivate" ? "تم إيقاف التوكيل" : mode === "activate" ? "تم تفعيل التوكيل" : "تم حذف التوكيل" });
    onDone(); onClose();
  };

  return (
    <Modal open onClose={onClose}>
      <div style={{ background: h.bg, borderBottom: `1px solid ${h.border}`, padding: "16px 20px", borderRadius: "14px 14px 0 0", display: "flex", alignItems: "center", gap: 10 }}>{h.icon}<span style={{ fontSize: 16, fontWeight: 600, color: "#0F2544" }}>{h.title}</span></div>
      <div style={{ padding: 20 }}>
        {mode === "deactivate" && <><p style={{ fontSize: 14, color: "#374151", marginBottom: 12 }}>هل تريد إيقاف توكيل <strong>{poa.poaNumber}/{poa.poaYear}</strong> للموكل <strong>{poa.client.fullNameAr}</strong>؟</p>{linkedCount > 0 && <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: 8, padding: 12, fontSize: 12, color: "#92400e" }}>هذا التوكيل مرتبط بـ {linkedCount} قضية — ستظل القضايا نشطة بعد الإيقاف</div>}</>}
        {mode === "activate" && <p style={{ fontSize: 14, color: "#374151" }}>هل تريد تفعيل توكيل <strong>{poa.poaNumber}/{poa.poaYear}</strong>؟</p>}
        {mode === "delete" && (cannotDelete ? <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 12, fontSize: 13, color: "#b91c1c" }}>لا يمكن حذف التوكيل لأنه مرتبط بـ {linkedCount} قضية. افصل التوكيل عن القضايا أولاً.</div> : <p style={{ fontSize: 14, color: "#374151" }}>سيتم حذف هذا التوكيل نهائياً. لا يمكن التراجع عن هذا الإجراء.</p>)}
      </div>
      <div style={{ padding: "12px 20px", borderTop: "1px solid #f3f4f6", display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <button onClick={onClose} style={{ height: 36, padding: "0 14px", borderRadius: 8, border: "1px solid #E4E2DC", background: "transparent", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>إلغاء</button>
        {!cannotDelete && <button onClick={handleConfirm} disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, border: "none", background: mode === "activate" ? "#0F2544" : "#b91c1c", color: "#fff", fontSize: 13, fontWeight: 500, cursor: loading ? "not-allowed" : "pointer" }}>{loading && <I.Loader2 size={14} />}{mode === "deactivate" ? "إيقاف التوكيل" : mode === "activate" ? "تفعيل" : "حذف نهائياً"}</button>}
        {cannotDelete && <button onClick={onClose} style={{ height: 36, padding: "0 14px", borderRadius: 8, border: "1px solid #E4E2DC", background: "transparent", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>إغلاق</button>}
      </div>
    </Modal>
  );
}

// ─── UPLOAD DIALOG ────────────────────────────────────────────────────────────
function UploadDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const handleFile = (f: File) => { if (f.type !== "application/pdf") { toast.show({ type: "error", title: "PDF فقط" }); return; } setFile(f); };
  const handleUpload = async () => { if (!file) return; setUploading(true); await new Promise(r => setTimeout(r, 2000)); setUploading(false); toast.show({ type: "success", title: "تم رفع المستند بنجاح" }); onDone(); onClose(); };
  return (
    <Modal open onClose={onClose} maxWidth={460}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid #f3f4f6", display: "flex", alignItems: "center", gap: 10 }}><I.FileUp size={20} /><span style={{ fontSize: 16, fontWeight: 600, color: "#0F2544" }}>رفع مستند التوكيل</span></div>
      <div style={{ padding: 20 }}>
        <div onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }} onClick={() => document.getElementById("dlg-upload")?.click()} style={{ border: `2px dashed ${dragging ? "#C9A84C" : "#E4E2DC"}`, borderRadius: 12, padding: 28, textAlign: "center", background: dragging ? "#fffbeb" : "#fafaf9", cursor: "pointer", transition: "all 0.15s" }}>
          <input id="dlg-upload" type="file" accept=".pdf" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {!file ? <><I.Upload size={28} style={{ margin: "0 auto 10px", display: "block", color: "#9ca3af" }} /><p style={{ fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>اسحب وأفلت ملف PDF هنا</p><p style={{ fontSize: 12, color: "#9ca3af" }}>أو تصفح الملفات</p></>
            : <div style={{ display: "flex", alignItems: "center", gap: 12 }}><I.FileText size={24} style={{ color: "#dc2626" }} /><div style={{ textAlign: "right" }}><p style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>{file.name}</p><p style={{ fontSize: 11, color: "#9ca3af" }}>{(file.size / 1024 / 1024).toFixed(2)} MB</p></div><button type="button" onClick={e => { e.stopPropagation(); setFile(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", marginRight: "auto" }}><I.X size={16} /></button></div>}
        </div>
        <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 8 }}>PDF فقط · الحد الأقصى: ١٠ ميجابايت</p>
      </div>
      <div style={{ padding: "12px 20px", borderTop: "1px solid #f3f4f6", display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <button onClick={onClose} style={{ height: 36, padding: "0 14px", borderRadius: 8, border: "1px solid #E4E2DC", background: "transparent", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>إلغاء</button>
        <button onClick={handleUpload} disabled={!file || uploading} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, border: "none", background: !file || uploading ? "#6b7280" : "#0F2544", color: "#fff", fontSize: 13, fontWeight: 500, cursor: !file || uploading ? "not-allowed" : "pointer" }}>{uploading && <I.Loader2 size={14} />}رفع المستند</button>
      </div>
    </Modal>
  );
}

// ─── POA IDENTITY CARD ────────────────────────────────────────────────────────
function PoaIdentityCard({ poa, hasDoc, onAction }: { poa: IPoa; hasDoc: boolean; onAction: (m: DialogMode) => void }) {
  const exp = getPoaExpiryStatus(poa.expiryDate, poa.isActive);
  const expColorMap = { green: "#4ade80", amber: "#fbbf24", red: "#f87171", neutral: "#9ca3af" };
  const expBgMap =   { green: "rgba(74,222,128,0.15)", amber: "rgba(251,191,36,0.15)", red: "rgba(248,113,113,0.15)", neutral: "rgba(156,163,175,0.15)" };
  const isCompany = poa.client.clientType === "company";

  return (
    <div style={{ background: "linear-gradient(145deg, #0F2544 0%, #071829 100%)", borderRadius: 16, padding: 24, color: "#fff", boxShadow: "0 12px 40px rgba(15,37,68,0.4)" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <I.ScrollText size={20} style={{ color: "#C9A84C" }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: "#C9A84C", letterSpacing: "0.1em", textTransform: "uppercase" }}>توكيل</span>
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, background: poa.poaType === "general" ? "rgba(251,191,36,0.2)" : "rgba(96,165,250,0.2)", color: poa.poaType === "general" ? "#fbbf24" : "#93c5fd" }}>
          {poa.poaType === "general" ? "عام" : "خاص"}
        </span>
      </div>

      {/* POA Number */}
      <div style={{ fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.2, marginBottom: 16 }}>
        <div style={{ fontSize: 26, fontWeight: 700, color: "#fff" }}>{poa.poaNumber}</div>
        <div style={{ fontSize: 18, fontWeight: 600, color: "#C9A84C" }}>/ {poa.poaYear}</div>
      </div>

      {/* Status */}
      <div style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 20, background: expBgMap[exp.color], marginBottom: 20 }}>
        {exp.color === "amber" && <I.AlertTriangle size={13} style={{ color: expColorMap[exp.color] }} />}
        {exp.color === "red" && <I.XCircle size={13} style={{ color: expColorMap[exp.color] }} />}
        {(exp.color === "green" || exp.color === "neutral") && <div style={{ width: 7, height: 7, borderRadius: "50%", background: expColorMap[exp.color] }} />}
        <span style={{ fontSize: 12, fontWeight: 600, color: expColorMap[exp.color] }}>{exp.label}</span>
      </div>

      {/* Client */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: 16, marginTop: 0, display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{ width: 42, height: 42, borderRadius: "50%", background: "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {isCompany ? <I.Building2 size={18} style={{ color: "#fff" }} /> : <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{getClientInitials(poa.client.fullNameAr)}</span>}
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 3 }}>{poa.client.fullNameAr}</div>
          <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 8px", borderRadius: 20, background: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.7)" }}>{isCompany ? "شركة" : "فرد"}</span>
        </div>
      </div>

      {/* Dates */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
          <I.Calendar size={13} style={{ color: "rgba(255,255,255,0.4)" }} />
          <span>الإصدار:</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "rgba(255,255,255,0.8)" }}>{formatDate(poa.issueDate)}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
          <I.Clock size={13} style={{ color: "rgba(255,255,255,0.4)" }} />
          <span>الانتهاء:</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", color: poa.expiryDate ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.4)" }}>{poa.expiryDate ? formatDate(poa.expiryDate) : "غير محدد"}</span>
        </div>
      </div>

      {/* Notary */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 14, marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
          <I.MapPin size={13} style={{ color: "rgba(255,255,255,0.4)", marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }}>{poa.notaryOffice}</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{poa.notaryOfficeCity} — {poa.governorate.nameAr}</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <button onClick={() => useToast} style={{ width: "100%", height: 36, borderRadius: 8, border: "none", background: "rgba(255,255,255,0.1)", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
          <I.Pencil size={14} />تعديل التوكيل
        </button>
        {hasDoc ? (
          <button onClick={() => window.open(poa.documentUrl, "_blank")} style={{ width: "100%", height: 36, borderRadius: 8, border: "none", background: "#C9A84C", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
            <I.Eye size={14} />عرض المستند
          </button>
        ) : (
          <button onClick={() => onAction("upload")} style={{ width: "100%", height: 36, borderRadius: 8, border: "none", background: "rgba(255,255,255,0.1)", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
            <I.FileUp size={14} />رفع المستند
          </button>
        )}
        <Dropdown
          trigger={
            <button style={{ width: "100%", height: 36, borderRadius: 8, border: "none", background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
              <I.MoreHorizontal size={14} />المزيد
            </button>
          }
          items={[
            poa.isActive
              ? <DItem icon={<I.ShieldOff size={14} />} label="إيقاف التوكيل" onClick={() => onAction("deactivate")} />
              : <DItem icon={<I.ShieldCheck size={14} />} label="تفعيل التوكيل" onClick={() => onAction("activate")} />,
            <DSep />,
            <DItem icon={<I.Trash2 size={14} />} label="حذف التوكيل" danger onClick={() => onAction("delete")} />,
          ]}
        />
      </div>
    </div>
  );
}

// ─── DOCUMENT VIEWER PANEL ────────────────────────────────────────────────────
function DocumentViewerPanel({ hasDoc, onUpload }: { hasDoc: boolean; onUpload: () => void }) {
  const [pdfError, setPdfError] = useState(false);
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC", padding: 16, marginTop: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 12, display: "flex", alignItems: "center", gap: 7 }}>
        <I.FileText size={14} style={{ color: "#0F2544" }} />مستند التوكيل
      </div>
      {hasDoc ? (
        <>
          <div style={{ borderRadius: 8, overflow: "hidden", border: "1px solid #E4E2DC", height: 280, background: "#f9fafb" }}>
            {!pdfError ? (
              <iframe
                src="https://www.africau.edu/images/general/sample.pdf"
                style={{ width: "100%", height: "100%", border: "none" }}
                title="مستند التوكيل"
                onError={() => setPdfError(true)}
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 10 }}>
                <I.FileText size={40} style={{ color: "#dc2626" }} />
                <div style={{ fontSize: 13, color: "#374151", fontWeight: 500 }}>تعذّر عرض المستند</div>
                <a href="#" style={{ fontSize: 12, color: "#2563eb", textDecoration: "none" }}>فتح في نافذة جديدة</a>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={() => {}} style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, padding: "0 12px", borderRadius: 7, border: "1px solid #E4E2DC", background: "#fff", fontSize: 12, color: "#374151", cursor: "pointer" }}><I.Download size={13} />تحميل المستند</button>
            <button onClick={onUpload} style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, padding: "0 12px", borderRadius: 7, border: "1px solid #E4E2DC", background: "#fff", fontSize: 12, color: "#374151", cursor: "pointer" }}><I.RefreshCw size={13} />استبدال المستند</button>
          </div>
        </>
      ) : (
        <div style={{ border: "2px dashed #E4E2DC", borderRadius: 10, padding: "28px 16px", textAlign: "center" }}>
          <I.FileQuestion size={40} style={{ color: "#d1d5db", margin: "0 auto 10px", display: "block" }} />
          <div style={{ fontSize: 13, fontWeight: 500, color: "#6b7280", marginBottom: 12 }}>لم يتم رفع مستند بعد</div>
          <button onClick={onUpload} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 34, padding: "0 14px", borderRadius: 8, border: "none", background: "#0F2544", color: "#fff", fontSize: 12, fontWeight: 500, cursor: "pointer" }}><I.Upload size={13} />رفع المستند الآن</button>
        </div>
      )}
    </div>
  );
}

// ─── SCOPE CARD ───────────────────────────────────────────────────────────────
function ScopeCard({ poa }: { poa: IPoa }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC", padding: "20px 24px", marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><I.FileText size={16} style={{ color: "#0F2544" }} /><span style={{ fontSize: 15, fontWeight: 600, color: "#0F2544" }}>نطاق ومضمون التوكيل</span></div>
        <button style={{ fontSize: 12, color: "#C9A84C", background: "none", border: "none", cursor: "pointer", fontWeight: 500 }}>تعديل النطاق</button>
      </div>
      {poa.scopeDescription ? (
        <div style={{ borderRight: "4px solid #C9A84C", paddingRight: 16, marginRight: 4 }}>
          <p style={{ fontSize: 14, color: "#374151", lineHeight: 1.85 }}>{poa.scopeDescription}</p>
        </div>
      ) : (
        <p style={{ fontSize: 14, color: "#9ca3af", fontStyle: "italic" }}>لم يتم إضافة وصف لنطاق هذا التوكيل.</p>
      )}
    </div>
  );
}

// ─── LINKED CASES TAB ────────────────────────────────────────────────────────
function LinkedCasesTab({ cases, poa }: { cases: ILinkedCase[]; poa: IPoa }) {
  const toast = useToast();
  if (cases.length === 0) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "52px 24px", textAlign: "center" }}>
      <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}><I.Briefcase size={24} style={{ color: "#9ca3af" }} /></div>
      <h3 style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginBottom: 8 }}>لا توجد قضايا مرتبطة بهذا التوكيل</h3>
      <p style={{ fontSize: 13, color: "#6b7280", maxWidth: 280 }}>يمكن ربط التوكيل بقضية من خلال تعديل بيانات القضية.</p>
    </div>
  );
  return (
    <div>
      {/* Table */}
      <div style={{ borderRadius: 10, border: "1px solid #E4E2DC", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.6fr 100px 1fr 90px 90px 80px 40px", padding: "9px 14px", background: "#f9fafb", borderBottom: "1px solid #E4E2DC" }}>
          {["رقم الملف", "موضوع القضية", "درجة التقاضي", "المحكمة", "الحالة", "المحامي", "التاريخ", ""].map((h, i) => (
            <div key={i} style={{ fontSize: 10, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</div>
          ))}
        </div>
        {cases.map(c => (
          <div key={c._id} onClick={() => toast.show({ type: "success", title: `عرض /cases/${c._id}` })} style={{ display: "grid", gridTemplateColumns: "1.2fr 1.6fr 100px 1fr 90px 90px 80px 40px", padding: "12px 14px", borderBottom: "1px solid rgba(228,226,220,0.5)", cursor: "pointer", alignItems: "center" }} onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#f9fafb"; }} onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "#fff"; }}>
            <div>
              <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, background: "#f3f4f6", padding: "2px 7px", borderRadius: 5, display: "block" }}>{c.internalFileNumber}</code>
              {c.courtCaseNumber && <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{c.courtCaseNumber}</div>}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>{c.caseSubject}</div>
              {c.caseType && <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 7px", borderRadius: 20, background: "#f3f4f6", color: "#6b7280" }}>{c.caseType}</span>}
            </div>
            <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: "#dbeafe", color: "#1e40af" }}>{c.litigationDegree}</span>
            <div style={{ fontSize: 12, color: "#374151" }}>{c.court.nameAr}</div>
            <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: caseStatusConfig[c.status]?.bg ?? "#f3f4f6", color: caseStatusConfig[c.status]?.color ?? "#6b7280" }}>{caseStatusConfig[c.status]?.label ?? c.status}</span>
            <div style={{ fontSize: 12, color: "#6b7280" }}>{c.responsibleLawyer.firstName} {c.responsibleLawyer.lastName}</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#9ca3af" }}>{c.filingDate ? formatDate(c.filingDate) : "—"}</div>
            <button onClick={e => { e.stopPropagation(); toast.show({ type: "success", title: `عرض /cases/${c._id}` }); }} style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid #E4E2DC", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><I.Eye size={13} /></button>
          </div>
        ))}
      </div>
      {/* Info note */}
      <div style={{ background: "#eff6ff", borderRadius: 8, padding: "10px 14px", marginTop: 12, fontSize: 12, color: "#1e40af" }}>
        هذا التوكيل مستخدم في {cases.length} قضايا. لإزالة التوكيل من قضية، عدّل القضية مباشرةً.
      </div>
    </div>
  );
}

// ─── NOTARY INFO TAB ──────────────────────────────────────────────────────────
function NotaryInfoTab({ poa }: { poa: IPoa }) {
  const exp = getPoaExpiryStatus(poa.expiryDate, poa.isActive);
  const rows1 = [
    { label: "مكتب التوثيق", value: poa.notaryOffice },
    { label: "مدينة المكتب", value: poa.notaryOfficeCity },
    { label: "المحافظة", value: poa.governorate.nameAr },
    { label: "نوع التوكيل", value: poa.poaType === "general" ? "عام" : "خاص", badge: true, badgeBg: poa.poaType === "general" ? "#fef3c7" : "#dbeafe", badgeColor: poa.poaType === "general" ? "#92400e" : "#1e40af" },
    { label: "تاريخ الإصدار", value: formatDate(poa.issueDate), mono: true },
    { label: "تاريخ الانتهاء", value: poa.expiryDate ? `${formatDate(poa.expiryDate)} (${exp.daysRemaining !== null && exp.daysRemaining >= 0 ? `متبقي ${exp.daysRemaining} يوم` : "منتهي"})` : "غير محدد", mono: !!poa.expiryDate },
  ];
  const rows2 = [
    { label: "أضافه", value: `${poa.createdBy.firstName} ${poa.createdBy.lastName}` },
    { label: "تاريخ الإضافة", value: formatDate(poa.createdAt), mono: true },
    { label: "آخر تعديل", value: formatDate(poa.updatedAt), mono: true },
    { label: "رقم التوكيل", value: `${poa.poaNumber}`, pill: true },
    { label: "السنة", value: `${poa.poaYear}`, mono: true },
    { label: "الحالة", value: poa.isActive ? "نشط" : "موقوف", statusColor: poa.isActive ? "#15803d" : "#b91c1c" },
  ];
  const Row = ({ label, value, mono, badge, badgeBg, badgeColor, pill, statusColor }: { label: string; value: string; mono?: boolean; badge?: boolean; badgeBg?: string; badgeColor?: string; pill?: boolean; statusColor?: string }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f3f4f6" }}>
      <span style={{ fontSize: 12, color: "#9ca3af", fontWeight: 500 }}>{label}</span>
      {pill ? <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, background: "#fffbeb", border: "1px solid #fcd34d", padding: "2px 8px", borderRadius: 5, color: "#92400e" }}>{value}</code>
        : badge ? <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: badgeBg, color: badgeColor }}>{value}</span>
        : statusColor ? <span style={{ fontSize: 12, fontWeight: 600, color: statusColor }}>{value}</span>
        : <span style={{ fontSize: 13, color: "#111827", fontFamily: mono ? "'JetBrains Mono', monospace" : "inherit" }}>{value}</span>}
    </div>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <div><div style={{ fontSize: 13, fontWeight: 600, color: "#0F2544", marginBottom: 8 }}>بيانات التوثيق</div>{rows1.map(r => <Row key={r.label} {...r} />)}</div>
      <div><div style={{ fontSize: 13, fontWeight: 600, color: "#0F2544", marginBottom: 8 }}>بيانات الإضافة والتعديل</div>{rows2.map(r => <Row key={r.label} {...r} />)}</div>
    </div>
  );
}

// ─── ACTIVITY TIMELINE ────────────────────────────────────────────────────────
function ActivityTimeline({ poa }: { poa: IPoa }) {
  const events = [
    { type: "created", icon: <I.ScrollText size={14} />, label: "تم إنشاء التوكيل", by: poa.createdBy, date: poa.createdAt, color: "#0F2544", bg: "rgba(15,37,68,0.08)" },
    { type: "doc", icon: <I.FileUp size={14} />, label: "تم رفع مستند التوكيل", by: poa.createdBy, date: poa.issueDate, color: "#7e22ce", bg: "#f3e8ff" },
    { type: "link1", icon: <I.Link size={14} />, label: "تم ربط التوكيل بقضية MLF-2025-047", by: poa.createdBy, date: "2025-01-08", color: "#1e40af", bg: "#dbeafe" },
    { type: "link2", icon: <I.Link size={14} />, label: "تم ربط التوكيل بقضية MLF-2024-089", by: MOCK_LAWYERS[1]!, date: "2024-06-15", color: "#1e40af", bg: "#dbeafe" },
  ];
  return (
    <div style={{ position: "relative" }}>
      <div style={{ position: "absolute", right: 15, top: 0, bottom: 20, width: 2, background: "#E4E2DC" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {events.map((ev, i) => (
          <div key={i} style={{ display: "flex", gap: 14, position: "relative" }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: ev.bg, border: `2px solid #E4E2DC`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 1, color: ev.color }}>
              {ev.icon}
            </div>
            <div style={{ flex: 1, background: "#fff", border: "1px solid #E4E2DC", borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>{ev.label}</div>
                <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 3 }}>بواسطة: {ev.by.firstName} {ev.by.lastName}</div>
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#9ca3af", flexShrink: 0 }}>{formatDate(ev.date)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────
function Skeleton({ w = "100%", h = 16, r = 6, mb = 0 }: { w?: string | number; h?: number; r?: number; mb?: number }) {
  return <div style={{ width: w, height: h, borderRadius: r, background: "#e5e7eb", marginBottom: mb, animation: "pulse 1.5s ease-in-out infinite" }} />;
}

// ─── TABS ─────────────────────────────────────────────────────────────────────
type TabKey = "cases" | "notary" | "activity";
interface Tab { key: TabKey; label: string; icon: React.ReactNode; badge?: number }

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
function PoaDetailPage() {
  const toast = useToast();
  const [dev, setDev] = useState({ simulateLoading: false, simulateError: false, poaIndex: 0, hasDocument: true });
  const [devOpen, setDevOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("cases");
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [localPoa, setLocalPoa] = useState<IPoa | null>(null);

  // Simulate loading
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  React.useEffect(() => {
    setLoading(true); setError(false); setLocalPoa(null);
    if (dev.simulateError) { setTimeout(() => { setLoading(false); setError(true); }, 1000); return; }
    const timer = setTimeout(() => {
      setLoading(false);
      const p = MOCK_POAS[dev.poaIndex] ?? MOCK_POAS[0]!;
      setLocalPoa({ ...p, documentUrl: dev.hasDocument ? (p.documentUrl ?? "https://res.cloudinary.com/demo/image/upload/sample.pdf") : undefined });
    }, dev.simulateLoading ? 99999 : 900);
    return () => clearTimeout(timer);
  }, [dev.simulateLoading, dev.simulateError, dev.poaIndex, dev.hasDocument]);

  const tabs: Tab[] = [
    { key: "cases", label: "القضايا المرتبطة", icon: <I.Briefcase size={14} />, badge: localPoa?.linkedCasesCount ?? 0 },
    { key: "notary", label: "معلومات التوثيق", icon: <I.Building2 size={14} /> },
    { key: "activity", label: "سجل النشاط", icon: <I.History size={14} /> },
  ];

  const exp = localPoa ? getPoaExpiryStatus(localPoa.expiryDate, localPoa.isActive) : null;

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", background: "#F8F7F4", minHeight: "100vh" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes toastIn { from { transform: translateX(-16px); opacity: 0; } to { transform: none; opacity: 1; } }
        @keyframes modalIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.5} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button, input, select { font-family: inherit; }
      `}</style>

      <Sidebar />
      <TopBar poa={localPoa} />

      <div style={{ marginRight: 260, marginTop: 56, padding: "24px 28px", minHeight: "calc(100vh - 56px)" }}>

        {/* PAGE HEADER */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F2544" }}>
                {localPoa ? `${localPoa.poaNumber} / ${localPoa.poaYear}` : "تفاصيل التوكيل"}
              </h1>
              {!loading && localPoa && exp && (
                <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, background: exp.color === "green" ? "#dcfce7" : exp.color === "amber" ? "#fef3c7" : exp.color === "red" ? "#fee2e2" : "#f3f4f6", color: exp.color === "green" ? "#15803d" : exp.color === "amber" ? "#92400e" : exp.color === "red" ? "#b91c1c" : "#6b7280" }}>
                  {exp.label}
                </span>
              )}
            </div>
            <p style={{ fontSize: 13, color: "#6b7280" }}>{localPoa?.client.fullNameAr ?? ""}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button onClick={() => toast.show({ type: "success", title: "العودة إلى /poa" })} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, border: "1px solid #E4E2DC", background: "#fff", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>
              <I.ChevronLeft size={14} />التوكيلات
            </button>
            <button onClick={() => toast.show({ type: "success", title: "تعديل /poa/[id]/edit" })} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, border: "none", background: "#0F2544", color: "#fff", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
              <I.Pencil size={14} />تعديل التوكيل
            </button>
          </div>
        </div>

        {/* ERROR STATE */}
        {error && !loading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 24px", textAlign: "center" }}>
            <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}><I.AlertTriangle size={28} style={{ color: "#b91c1c" }} /></div>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: "#374151", marginBottom: 8 }}>تعذّر تحميل بيانات التوكيل</h3>
            <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 20 }}>حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً.</p>
            <button onClick={() => setDev(d => ({ ...d, simulateError: false }))} style={{ height: 36, padding: "0 16px", borderRadius: 8, border: "none", background: "#0F2544", color: "#fff", fontSize: 13, cursor: "pointer" }}>إعادة المحاولة</button>
          </div>
        )}

        {/* CONTENT */}
        {!error && (
          <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 24, alignItems: "flex-start" }}>

            {/* LEFT: Identity Card + Document Viewer */}
            <div style={{ position: "sticky", top: 80 }}>
              {loading ? (
                <div style={{ background: "linear-gradient(145deg, #0F2544, #071829)", borderRadius: 16, padding: 24 }}>
                  <Skeleton h={12} w="60%" mb={20} /><Skeleton h={30} w="80%" mb={8} /><Skeleton h={20} w="40%" mb={20} />
                  <Skeleton h={1} mb={16} /><Skeleton h={40} mb={12} /><Skeleton h={12} mb={6} /><Skeleton h={12} w="70%" mb={20} />
                  <Skeleton h={36} mb={8} /><Skeleton h={36} mb={8} /><Skeleton h={36} />
                </div>
              ) : localPoa ? (
                <>
                  <PoaIdentityCard poa={localPoa} hasDoc={!!localPoa.documentUrl} onAction={m => setDialogMode(m)} />
                  <DocumentViewerPanel hasDoc={!!localPoa.documentUrl} onUpload={() => setDialogMode("upload")} />
                </>
              ) : null}
            </div>

            {/* RIGHT: Scope + Tabs */}
            {loading ? (
              <div>
                <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC", padding: 24, marginBottom: 16 }}>
                  <Skeleton h={14} w="40%" mb={16} /><Skeleton h={12} mb={8} /><Skeleton h={12} mb={8} /><Skeleton h={12} w="70%" />
                </div>
                <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC" }}>
                  <div style={{ padding: "0 24px", borderBottom: "1px solid #E4E2DC", display: "flex", gap: 0 }}>
                    {[1, 2, 3].map(i => <Skeleton key={i} h={40} w={100} mb={0} />)}
                  </div>
                  <div style={{ padding: 24 }}>{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} h={48} mb={8} />)}</div>
                </div>
              </div>
            ) : localPoa ? (
              <div>
                <ScopeCard poa={localPoa} />
                {/* TABS */}
                <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E2DC", overflow: "hidden" }}>
                  {/* Tab Bar */}
                  <div style={{ display: "flex", borderBottom: "1px solid #E4E2DC", padding: "0 8px" }}>
                    {tabs.map(tab => (
                      <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "14px 16px", border: "none", background: "transparent", fontSize: 13, fontWeight: activeTab === tab.key ? 600 : 400, color: activeTab === tab.key ? "#0F2544" : "#6b7280", cursor: "pointer", borderBottom: `2px solid ${activeTab === tab.key ? "#0F2544" : "transparent"}`, marginBottom: -1, transition: "all 0.15s", whiteSpace: "nowrap" }}>
                        {tab.icon}{tab.label}
                        {tab.badge !== undefined && tab.badge > 0 && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 20, background: activeTab === tab.key ? "#0F2544" : "#f3f4f6", color: activeTab === tab.key ? "#fff" : "#6b7280" }}>{tab.badge}</span>
                        )}
                      </button>
                    ))}
                  </div>
                  {/* Tab Content */}
                  <div style={{ padding: 20 }}>
                    {activeTab === "cases" && <LinkedCasesTab cases={MOCK_LINKED_CASES.slice(0, localPoa.linkedCasesCount ?? 0)} poa={localPoa} />}
                    {activeTab === "notary" && <NotaryInfoTab poa={localPoa} />}
                    {activeTab === "activity" && <ActivityTimeline poa={localPoa} />}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* DIALOGS */}
      {localPoa && dialogMode && dialogMode !== "upload" && (
        <ActionDialog mode={dialogMode} poa={localPoa} onClose={() => setDialogMode(null)} onDone={() => toast.show({ type: "success", title: "تم تحديث التوكيل" })} />
      )}
      {localPoa && dialogMode === "upload" && (
        <UploadDialog onClose={() => setDialogMode(null)} onDone={() => setLocalPoa(p => p ? { ...p, documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf" } : p)} />
      )}

      {/* DEV CONTROLS */}
      <div style={{ position: "fixed", bottom: 16, right: 16, zIndex: 2000 }}>
        <button onClick={() => setDevOpen(o => !o)} style={{ background: "#0F2544", color: "#C9A84C", border: "none", borderRadius: 10, padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.25)" }}>🛠 Dev Controls</button>
        {devOpen && (
          <div style={{ position: "absolute", bottom: 48, right: 0, background: "#0F2544", borderRadius: 12, padding: 16, minWidth: 260, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#C9A84C", marginBottom: 12, letterSpacing: "0.05em" }}>SIMULATION CONTROLS</div>
            {/* Toggles */}
            {[{ key: "simulateLoading", label: "Loading State" }, { key: "simulateError", label: "Error State" }, { key: "hasDocument", label: "Has Document" }].map(({ key, label }) => (
              <label key={key} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", marginBottom: 10 }}>
                <div onClick={() => setDev(d => ({ ...d, [key]: !d[key as keyof typeof d] }))} style={{ width: 36, height: 20, borderRadius: 10, background: dev[key as keyof typeof dev] ? "#C9A84C" : "rgba(255,255,255,0.2)", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
                  <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 2, left: dev[key as keyof typeof dev] ? 18 : 2, transition: "left 0.2s" }} />
                </div>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.8)" }}>{label}</span>
              </label>
            ))}
            {/* POA Selector */}
            <div style={{ marginTop: 8, borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 12 }}>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>Switch POA (index {dev.poaIndex})</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4 }}>
                {MOCK_POAS.map((p, i) => (
                  <button key={i} onClick={() => setDev(d => ({ ...d, poaIndex: i }))} style={{ padding: "4px 2px", borderRadius: 5, border: "none", background: dev.poaIndex === i ? "#C9A84C" : "rgba(255,255,255,0.1)", color: dev.poaIndex === i ? "#fff" : "rgba(255,255,255,0.6)", fontSize: 10, cursor: "pointer" }}>
                    poa{i + 1}
                  </button>
                ))}
              </div>
              <div style={{ marginTop: 6, fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
                {MOCK_POAS[dev.poaIndex]?.poaNumber} / {MOCK_POAS[dev.poaIndex]?.poaYear}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return <ToastProvider><PoaDetailPage /></ToastProvider>;
}
