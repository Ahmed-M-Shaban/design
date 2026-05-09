"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Ic = ({ d, size = 16, style: s, sw = 2 }: { d: string | string[]; size?: number; style?: React.CSSProperties; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, ...s }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const I = {
  LayoutDashboard:(p:any)=><Ic {...p} d={["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z","M9 22V12h6v10"]}/>,
  Users:      (p:any)=><Ic {...p} d={["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2","M23 21v-2a4 4 0 0 0-3-3.87","M16 3.13a4 4 0 0 1 0 7.75","M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0"]}/>,
  ScrollText: (p:any)=><Ic {...p} d={["M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4","M19 3H9.5A1.5 1.5 0 0 0 8 4.5v11","M12 11h6","M12 7h6","M12 15h4"]}/>,
  Briefcase:  (p:any)=><Ic {...p} d={["M21 16V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z","M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2","M3 10h18"]}/>,
  CalendarDays:(p:any)=><Ic {...p} d={["M8 2v4","M16 2v4","M3 8h18","M21 6H3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z","M8 14h.01","M12 14h.01","M16 14h.01","M8 18h.01","M12 18h.01"]}/>,
  CheckSquare:(p:any)=><Ic {...p} d={["M9 11l3 3L22 4","M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"]}/>,
  Wallet:     (p:any)=><Ic {...p} d={["M21 12V7H5a2 2 0 0 1 0-4h14v4","M3 5v14a2 2 0 0 0 2 2h16v-5","M18 12a2 2 0 0 0 0 4h4v-4z"]}/>,
  Settings2:  (p:any)=><Ic {...p} d={["M20 7h-9","M14 17H5","M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","M7 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]}/>,
  LogOut:     (p:any)=><Ic {...p} d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4","M16 17l5-5-5-5","M21 12H9"]}/>,
  Bell:       (p:any)=><Ic {...p} d={["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9","M13.73 21a2 2 0 0 1-3.46 0"]}/>,
  Search:     (p:any)=><Ic {...p} d={["M21 21l-4.35-4.35","M17 11A6 6 0 1 0 5 11a6 6 0 0 0 12 0z"]}/>,
  Lock:       (p:any)=><Ic {...p} d={["M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z","M7 11V7a5 5 0 0 1 10 0v4"]}/>,
  Building2:  (p:any)=><Ic {...p} d={["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18z","M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2","M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2","M10 6h4","M10 10h4","M10 14h4","M10 18h4"]}/>,
  MapPin:     (p:any)=><Ic {...p} d={["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z","M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]}/>,
  Calendar:   (p:any)=><Ic {...p} d={["M8 2v4","M16 2v4","M3 10h18","M21 8H3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2z"]}/>,
  FileText:   (p:any)=><Ic {...p} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M16 13H8","M16 17H8","M10 9H8"]}/>,
  FileUp:     (p:any)=><Ic {...p} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M12 18v-6","M9 15l3-3 3 3"]}/>,
  FileCheck:  (p:any)=><Ic {...p} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M9 15l2 2 4-4"]}/>,
  Upload:     (p:any)=><Ic {...p} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M17 8l-5-5-5 5","M12 3v12"]}/>,
  Download:   (p:any)=><Ic {...p} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M7 10l5 5 5-5","M12 15V3"]}/>,
  RefreshCw:  (p:any)=><Ic {...p} d={["M23 4v6h-6","M1 20v-6h6","M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"]}/>,
  AlertTriangle:(p:any)=><Ic {...p} d={["M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z","M12 9v4","M12 17h.01"]}/>,
  AlertCircle:(p:any)=><Ic {...p} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M12 8v4","M12 16h.01"]}/>,
  CheckCircle2:(p:any)=><Ic {...p} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M9 12l2 2 4-4"]}/>,
  ChevronDown:(p:any)=><Ic {...p} d={["M6 9l6 6 6-6"]}/>,
  ChevronLeft:(p:any)=><Ic {...p} d={["M15 18l-6-6 6-6"]}/>,
  Check:      (p:any)=><Ic {...p} d={["M20 6 9 17l-5-5"]}/>,
  X:          (p:any)=><Ic {...p} d={["M18 6 6 18","M6 6l12 12"]}/>,
  Info:       (p:any)=><Ic {...p} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M12 16v-4","M12 8h.01"]}/>,
  Pencil:     (p:any)=><Ic {...p} d={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7","M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]}/>,
  Save:       (p:any)=><Ic {...p} d={["M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z","M17 21v-8H7v8","M7 3v5h8"]}/>,
  Trash2:     (p:any)=><Ic {...p} d={["M3 6h18","M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2","M10 11v6","M14 11v6"]}/>,
  Loader2:    (p:any)=><svg width={p.size??16} height={p.size??16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{animation:"spin 1s linear infinite",flexShrink:0,...p.style}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
};

// ─── TYPES ────────────────────────────────────────────────────────────────────
type PoaType = "general" | "special";
type ClientType = "individual" | "company";
interface IGovernorateRef { _id: string; nameAr: string; nameEn: string; }
interface IClientRef { _id: string; fullNameAr: string; clientType: ClientType; companyName?: string; phone: string; nationalId?: string; }
interface IUserRef { _id: string; firstName: string; lastName: string; }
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
interface EditPoaFormValues {
  notaryOffice: string; notaryOfficeCity: string; governorateId: string;
  poaType: PoaType; issueDate: string;
  hasExpiry: boolean; expiryDate: string;
  scopeDescription: string; isActive: boolean;
}
interface FormErrors {
  notaryOffice?: string; governorateId?: string; poaType?: string;
  issueDate?: string; expiryDate?: string;
}
interface DevControls { poaIndex: number; simulateError: boolean; simulateDirtyLeave: boolean; }

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const NOW = Date.now();
const MOCK_GOV: IGovernorateRef[] = [
  { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" },
  { _id: "g2", nameAr: "الجيزة", nameEn: "Giza" },
  { _id: "g3", nameAr: "الإسكندرية", nameEn: "Alexandria" },
  { _id: "g4", nameAr: "الدقهلية", nameEn: "Dakahlia" },
  { _id: "g5", nameAr: "البحيرة", nameEn: "Beheira" },
  { _id: "g6", nameAr: "الشرقية", nameEn: "Sharqia" },
  { _id: "g7", nameAr: "المنوفية", nameEn: "Monufia" },
  { _id: "g8", nameAr: "أسيوط", nameEn: "Asyut" },
];
const MOCK_CL: IClientRef[] = [
  { _id: "cl1", fullNameAr: "أحمد منصور كمال", clientType: "individual", phone: "+201012345678", nationalId: "29901011234567" },
  { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير", clientType: "company", phone: "+20222345678", companyName: "شركة النيل للتجارة والتصدير" },
  { _id: "cl3", fullNameAr: "سارة علي محمود", clientType: "individual", phone: "+201234567890", nationalId: "30005152198765" },
  { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر", clientType: "individual", phone: "+201567890123", nationalId: "27803041987654" },
  { _id: "cl5", fullNameAr: "مجموعة الفجر للاستثمار العقاري", clientType: "company", phone: "+20333456789", companyName: "مجموعة الفجر للاستثمار العقاري" },
  { _id: "cl7", fullNameAr: "عمر طارق الشافعي", clientType: "individual", phone: "+201444555666", nationalId: "30112151456789" },
];
const MOCK_LAW: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];
const MOCK_POAS: IPoa[] = [
  { _id: "poa1", tenant: "t1", client: MOCK_CL[1]!, poaNumber: "و/٤٥٢١", poaYear: 2024, notaryOffice: "الشهر العقاري — الزمالك", notaryOfficeCity: "القاهرة", governorate: MOCK_GOV[0]!, poaType: "general", issueDate: "2024-03-01", expiryDate: null, scopeDescription: "توكيل عام لاتخاذ جميع الإجراءات القانونية اللازمة أمام المحاكم وهيئات التحكيم والجهات الإدارية.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAW[0]!, createdAt: "2024-03-01", updatedAt: "2024-03-01", linkedCasesCount: 3 },
  { _id: "poa2", tenant: "t1", client: MOCK_CL[1]!, poaNumber: "و/٧٧٨٣", poaYear: 2025, notaryOffice: "التوثيق بمدينة نصر", notaryOfficeCity: "القاهرة", governorate: MOCK_GOV[0]!, poaType: "special", issueDate: "2025-01-15", expiryDate: "2025-12-31", scopeDescription: "توكيل خاص للتقاضي في القضية رقم ١٢٣٤/٢٠٢٥ أمام محكمة القاهرة التجارية فقط.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAW[0]!, createdAt: "2025-01-15", updatedAt: "2025-01-15", linkedCasesCount: 1 },
  { _id: "poa3", tenant: "t1", client: MOCK_CL[0]!, poaNumber: "ت/١١٠٢", poaYear: 2024, notaryOffice: "الشهر العقاري — المعادي", notaryOfficeCity: "القاهرة", governorate: MOCK_GOV[0]!, poaType: "special", issueDate: "2024-05-10", expiryDate: new Date(NOW + 15 * 86400000).toISOString().split("T")[0]!, scopeDescription: "توكيل خاص لاستخراج المستندات الرسمية وشهادات القيد من الجهات الحكومية.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAW[1]!, createdAt: "2024-05-10", updatedAt: "2024-05-10", linkedCasesCount: 2 },
  { _id: "poa4", tenant: "t1", client: MOCK_CL[2]!, poaNumber: "و/٢٢٤٥", poaYear: 2023, notaryOffice: "الشهر العقاري — الدقي", notaryOfficeCity: "الجيزة", governorate: MOCK_GOV[1]!, poaType: "general", issueDate: "2023-09-01", expiryDate: "2024-09-01", scopeDescription: "توكيل عام للتمثيل في إجراءات الطلاق والحضانة أمام محاكم الأحوال الشخصية.", documentUrl: undefined, isActive: true, createdBy: MOCK_LAW[2]!, createdAt: "2023-09-01", updatedAt: "2023-09-01", linkedCasesCount: 1 },
  { _id: "poa5", tenant: "t1", client: MOCK_CL[4]!, poaNumber: "م/٠٠٣١", poaYear: 2024, notaryOffice: "التوثيق بوسط البلد", notaryOfficeCity: "القاهرة", governorate: MOCK_GOV[0]!, poaType: "general", issueDate: "2024-01-10", expiryDate: null, scopeDescription: "توكيل عام للتعامل في جميع العقارات والاستثمارات العقارية والتقاضي بشأنها.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: false, createdBy: MOCK_LAW[0]!, createdAt: "2024-01-10", updatedAt: "2024-08-15", linkedCasesCount: 4 },
  { _id: "poa6", tenant: "t1", client: MOCK_CL[3]!, poaNumber: "ت/٣٣٨٨", poaYear: 2025, notaryOffice: "الشهر العقاري — الإسكندرية", notaryOfficeCity: "الإسكندرية", governorate: MOCK_GOV[2]!, poaType: "special", issueDate: "2025-02-01", expiryDate: new Date(NOW + 90 * 86400000).toISOString().split("T")[0]!, scopeDescription: "توكيل خاص لمتابعة قضية الاستئناف رقم ٧٨٩/٢٠٢٥ أمام محكمة استئناف الإسكندرية.", documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf", isActive: true, createdBy: MOCK_LAW[1]!, createdAt: "2025-02-01", updatedAt: "2025-02-01", linkedCasesCount: 1 },
  { _id: "poa7", tenant: "t1", client: MOCK_CL[5]!, poaNumber: "و/٥٥١٧", poaYear: 2025, notaryOffice: "التوثيق بالجيزة", notaryOfficeCity: "الجيزة", governorate: MOCK_GOV[1]!, poaType: "general", issueDate: "2025-03-10", expiryDate: null, scopeDescription: "توكيل عام لاتخاذ الإجراءات القانونية في النزاع العقاري المتعلق بملكية الشقة.", documentUrl: undefined, isActive: true, createdBy: MOCK_LAW[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10", linkedCasesCount: 0 },
];
const MOCK_USER = { _id: "u1", firstName: "محمد", lastName: "السيد", role: "firm_admin" as const, tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" } };
const NOTARY_CHIPS = ["الشهر العقاري — الزمالك","التوثيق بمدينة نصر","الشهر العقاري — المعادي","التوثيق بوسط البلد","الشهر العقاري — الدقي"];
const POA_TEMPLATES = [
  { label: "توكيل عام شامل", text: "توكيل عام لاتخاذ جميع الإجراءات القانونية اللازمة أمام المحاكم بجميع درجاتها وهيئات التحكيم والجهات الإدارية والحكومية، بما في ذلك رفع الدعاوى والطعن في الأحكام والتنفيذ عليها وإبرام التسويات." },
  { label: "توكيل تقاضٍ خاص", text: "توكيل خاص للحضور والتقاضي أمام المحاكم الابتدائية ومحاكم الاستئناف في القضية المحددة، وذلك بكافة إجراءات التقاضي من حضور جلسات وتقديم مذكرات ودفوع واستئناف الأحكام وتنفيذها." },
  { label: "توكيل استخراج مستندات", text: "توكيل خاص لاستخراج جميع المستندات والوثائق الرسمية وشهادات القيد والسجلات من الجهات الحكومية والوزارات والمصالح والهيئات العامة، وتوقيع جميع الأوراق اللازمة لذلك." },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatDate(iso: string): string { return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }); }
function daysUntil(d: string): number { return Math.ceil((new Date(d).getTime() - NOW) / 86400000); }
function getClientInitials(n: string): string { const p = n.trim().split(" "); return p.length >= 2 ? `${p[0]![0]??''}${p[1]![0]??''}` : p[0]![0] ?? "؟"; }
function getPoaExpiryStatus(expiryDate: string | null, isActive: boolean): { label: string; color: "green"|"amber"|"red"|"neutral"; daysRemaining: number|null } {
  if (!isActive) return { label: "موقوف", color: "neutral", daysRemaining: null };
  if (!expiryDate) return { label: "نشط — غير محدد المدة", color: "green", daysRemaining: null };
  const days = Math.ceil((new Date(expiryDate).getTime() - NOW) / 86400000);
  if (days < 0) return { label: "منتهي الصلاحية", color: "red", daysRemaining: days };
  if (days <= 30) return { label: `ينتهي خلال ${days} يوم`, color: "amber", daysRemaining: days };
  return { label: "نشط", color: "green", daysRemaining: days };
}
function makeInitialValues(poa: IPoa): EditPoaFormValues {
  return {
    notaryOffice: poa.notaryOffice,
    notaryOfficeCity: poa.notaryOfficeCity ?? "",
    governorateId: poa.governorate._id,
    poaType: poa.poaType,
    issueDate: poa.issueDate.split("T")[0] ?? poa.issueDate,
    hasExpiry: poa.expiryDate !== null,
    expiryDate: poa.expiryDate?.split("T")[0] ?? "",
    scopeDescription: poa.scopeDescription ?? "",
    isActive: poa.isActive,
  };
}
function validate(v: EditPoaFormValues): FormErrors {
  const e: FormErrors = {};
  if (!v.notaryOffice || v.notaryOffice.length < 2) e.notaryOffice = "مكتب التوثيق مطلوب";
  if (!v.governorateId) e.governorateId = "المحافظة مطلوبة";
  if (!v.issueDate) e.issueDate = "تاريخ الإصدار مطلوب";
  if (v.hasExpiry && !v.expiryDate) e.expiryDate = "تاريخ الانتهاء مطلوب";
  if (v.hasExpiry && v.expiryDate && v.expiryDate <= v.issueDate) e.expiryDate = "تاريخ الانتهاء يجب أن يكون بعد تاريخ الإصدار";
  return e;
}
function isDirtyCheck(current: EditPoaFormValues, original: EditPoaFormValues): boolean {
  return JSON.stringify(current) !== JSON.stringify(original);
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
interface ToastItem { id: number; type: "success"|"error"; title: string; description?: string; }
const ToastCtx = React.createContext<{show:(t:Omit<ToastItem,"id">)=>void}>({show:()=>{}});
function ToastProvider({ children }: { children: React.ReactNode }) {
  const [ts, setTs] = useState<ToastItem[]>([]);
  const show = useCallback((t: Omit<ToastItem,"id">) => { const id=Date.now(); setTs(p=>[...p,{...t,id}]); setTimeout(()=>setTs(p=>p.filter(x=>x.id!==id)),t.type==="success"?4000:6000); },[]);
  return (
    <ToastCtx.Provider value={{show}}>
      {children}
      <div style={{position:"fixed",bottom:24,left:24,zIndex:9999,display:"flex",flexDirection:"column",gap:8}}>
        {ts.map(t=>(
          <div key={t.id} style={{background:t.type==="success"?"#f0fdf4":"#fef2f2",border:`1px solid ${t.type==="success"?"#bbf7d0":"#fecaca"}`,borderRadius:10,padding:"12px 16px",minWidth:280,boxShadow:"0 4px 12px rgba(0,0,0,0.1)",animation:"toastIn 0.2s ease"}}>
            <div style={{fontWeight:600,color:t.type==="success"?"#15803d":"#b91c1c",fontSize:14,marginBottom:t.description?3:0}}>{t.title}</div>
            {t.description&&<div style={{fontSize:13,color:t.type==="success"?"#166534":"#991b1b"}}>{t.description}</div>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
const useToast = () => React.useContext(ToastCtx);

// ─── MODAL ────────────────────────────────────────────────────────────────────
function Modal({ open, onClose, children, maxWidth=480 }: { open:boolean; onClose:()=>void; children:React.ReactNode; maxWidth?:number }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#fff",borderRadius:14,width:"100%",maxWidth,boxShadow:"0 20px 60px rgba(0,0,0,0.15)",animation:"modalIn 0.2s ease"}}>{children}</div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV = [
  {label:"الرئيسية",items:[{icon:<I.LayoutDashboard size={16}/>,label:"لوحة التحكم",id:"d"}]},
  {label:"إدارة القضايا",items:[{icon:<I.Users size={16}/>,label:"العملاء",id:"cl"},{icon:<I.ScrollText size={16}/>,label:"التوكيلات",id:"poa"},{icon:<I.Briefcase size={16}/>,label:"القضايا",id:"ca"},{icon:<I.CalendarDays size={16}/>,label:"الجلسات",id:"se"}]},
  {label:"التشغيل",items:[{icon:<I.CheckSquare size={16}/>,label:"المهام",id:"ta"},{icon:<I.Wallet size={16}/>,label:"المالية",id:"fi"}]},
  {label:"الإعدادات",items:[{icon:<I.Settings2 size={16}/>,label:"إعدادات المكتب",id:"st"}]},
];
function Sidebar() {
  return (
    <div style={{position:"fixed",right:0,top:0,bottom:0,width:260,background:"#0F2544",display:"flex",flexDirection:"column",zIndex:200}}>
      <div style={{padding:"20px 16px 16px"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
          <div style={{width:40,height:40,borderRadius:10,background:"rgba(201,168,76,0.2)",display:"flex",alignItems:"center",justifyContent:"center"}}><I.ScrollText size={20}/></div>
          <div><div style={{color:"#fff",fontWeight:600,fontSize:13}}>{MOCK_USER.tenant.firmNameAr}</div><div style={{color:"rgba(255,255,255,0.4)",fontSize:11}}>{MOCK_USER.tenant.firmName}</div></div>
        </div>
        <div style={{height:1,background:"rgba(255,255,255,0.08)"}}/>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"0 8px"}}>
        {NAV.map(g=>(
          <div key={g.label} style={{marginBottom:20}}>
            <div style={{fontSize:10,fontWeight:500,color:"rgba(255,255,255,0.25)",letterSpacing:"0.1em",textTransform:"uppercase",padding:"0 8px",marginBottom:4}}>{g.label}</div>
            {g.items.map(item=>{const a=item.id==="poa";return<div key={item.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",borderRadius:8,marginBottom:2,cursor:"pointer",background:a?"rgba(255,255,255,0.1)":"transparent",color:a?"#C9A84C":"rgba(255,255,255,0.55)",fontSize:13,fontWeight:500}}>{item.icon}{item.label}</div>;})}
          </div>
        ))}
      </div>
      <div style={{borderTop:"1px solid rgba(255,255,255,0.08)",padding:12,display:"flex",alignItems:"center",gap:10}}>
        <div style={{width:32,height:32,borderRadius:"50%",background:"rgba(201,168,76,0.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"#C9A84C"}}>{MOCK_USER.firstName[0]}</div>
        <div style={{flex:1}}><div style={{color:"#fff",fontSize:13,fontWeight:500}}>{MOCK_USER.firstName} {MOCK_USER.lastName}</div><div style={{color:"rgba(255,255,255,0.4)",fontSize:11}}>مدير المكتب</div></div>
        <button style={{background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,0.4)",padding:4}}><I.LogOut size={15}/></button>
      </div>
    </div>
  );
}

function TopBar({ poa }: { poa: IPoa }) {
  return (
    <div style={{position:"fixed",top:0,left:0,right:260,height:56,background:"#fff",borderBottom:"1px solid #E4E2DC",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",zIndex:100}}>
      <div style={{display:"flex",alignItems:"center",gap:6,fontSize:13,color:"#6b7280"}}>
        <span>الرئيسية</span><span style={{color:"#9ca3af"}}>‹</span>
        <span style={{cursor:"pointer"}}>التوكيلات</span><span style={{color:"#9ca3af"}}>‹</span>
        <code style={{fontFamily:"'JetBrains Mono',monospace",color:"#0F2544",background:"#fffbeb",border:"1px solid #fcd34d",padding:"2px 7px",borderRadius:5,fontSize:12}}>{poa.poaNumber} / {poa.poaYear}</code>
        <span style={{color:"#9ca3af"}}>‹</span>
        <span style={{color:"#0F2544",fontWeight:500}}>تعديل</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <div style={{position:"relative",cursor:"pointer"}}>
          <I.Bell size={18}/>
          <div style={{position:"absolute",top:-4,right:-4,width:14,height:14,borderRadius:"50%",background:"#b91c1c",border:"2px solid #fff",display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{fontSize:8,color:"#fff",fontWeight:700}}>٣</span></div>
        </div>
        <div style={{width:30,height:30,borderRadius:"50%",background:"#0F2544",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:"#C9A84C",cursor:"pointer"}}>م</div>
      </div>
    </div>
  );
}

// ─── REUSABLE FORM ATOMS ──────────────────────────────────────────────────────
function FieldLabel({ children, required, locked }: { children: React.ReactNode; required?: boolean; locked?: boolean }) {
  return (
    <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,fontWeight:500,color:"#374151",marginBottom:5}}>
      {children}
      {required && <span style={{color:"#b91c1c"}}>*</span>}
      {locked && (
        <span title="هذا الحقل لا يمكن تعديله بعد الإنشاء" style={{cursor:"help"}}>
          <I.Lock size={12} style={{color:"#9ca3af"}}/>
        </span>
      )}
    </label>
  );
}
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <div style={{display:"flex",alignItems:"center",gap:4,marginTop:4,fontSize:12,color:"#b91c1c"}}><I.AlertCircle size={12}/>{msg}</div>;
}
function LockedInput({ value }: { value: string }) {
  return (
    <input readOnly value={value} title="هذا الحقل لا يمكن تعديله بعد الإنشاء"
      style={{width:"100%",height:40,padding:"0 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,background:"#f9fafb",color:"#9ca3af",cursor:"not-allowed",outline:"none",boxSizing:"border-box",fontFamily:"'JetBrains Mono',monospace"}}
    />
  );
}
function TextInput({ value, onChange, placeholder, type="text", dir, disabled }: { value:string|number; onChange:(v:string)=>void; placeholder?:string; type?:string; dir?:string; disabled?:boolean }) {
  return <input type={type} value={value} placeholder={placeholder} dir={dir} disabled={disabled} onChange={e=>onChange(e.target.value)}
    style={{width:"100%",height:40,padding:"0 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,outline:"none",background:disabled?"#f9fafb":"#fff",color:"#111827",boxSizing:"border-box",cursor:disabled?"not-allowed":"text"}}
    onFocus={e=>{if(!disabled){(e.target as HTMLInputElement).style.borderColor="#0F2544";(e.target as HTMLInputElement).style.boxShadow="0 0 0 3px rgba(15,37,68,0.08)";}}}
    onBlur={e=>{(e.target as HTMLInputElement).style.borderColor="#E4E2DC";(e.target as HTMLInputElement).style.boxShadow="none";}}
  />;
}
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:"1px solid #f3f4f6"}}>
      <div style={{width:32,height:32,borderRadius:8,background:"rgba(15,37,68,0.06)",display:"flex",alignItems:"center",justifyContent:"center",color:"#0F2544"}}>{icon}</div>
      <span style={{fontSize:15,fontWeight:600,color:"#0F2544"}}>{title}</span>
    </div>
  );
}
function Switch({ checked, onChange, label, helper }: { checked:boolean; onChange:(v:boolean)=>void; label:string; helper?:string }) {
  return (
    <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
      <div onClick={()=>onChange(!checked)} style={{width:40,height:22,borderRadius:11,background:checked?"#0F2544":"#d1d5db",position:"relative",cursor:"pointer",flexShrink:0,transition:"background 0.2s",marginTop:2}}>
        <div style={{width:18,height:18,borderRadius:"50%",background:"#fff",position:"absolute",top:2,left:checked?20:2,transition:"left 0.2s",boxShadow:"0 1px 3px rgba(0,0,0,0.2)"}}/>
      </div>
      <div><div style={{fontSize:14,fontWeight:500,color:"#111827"}}>{label}</div>{helper&&<div style={{fontSize:12,color:"#9ca3af",marginTop:2}}>{helper}</div>}</div>
    </div>
  );
}

// ─── POA TYPE SELECTOR ────────────────────────────────────────────────────────
function PoaTypeSelector({ value, onChange, disabled }: { value: PoaType; onChange:(v:PoaType)=>void; disabled?:boolean }) {
  const opts = [
    { type: "general" as PoaType, icon: <I.ScrollText size={22}/>, title: "عام", desc: "توكيل شامل لجميع الإجراءات القانونية دون تقييد", border: "#f59e0b", bg: "#fffbeb", checkColor: "#f59e0b" },
    { type: "special" as PoaType, icon: <I.FileCheck size={22}/>, title: "خاص", desc: "توكيل محدد لإجراء أو قضية بعينها", border: "#3b82f6", bg: "#eff6ff", checkColor: "#3b82f6" },
  ];
  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
      {opts.map(o=>{const sel=value===o.type;return(
        <div key={o.type} onClick={()=>!disabled&&onChange(o.type)} style={{padding:16,borderRadius:10,border:`2px solid ${sel?o.border:"#E4E2DC"}`,background:sel?o.bg:"#fff",cursor:disabled?"not-allowed":"pointer",transition:"all 0.15s",position:"relative",opacity:disabled?0.7:1}}>
          <div style={{color:sel?o.border:"#9ca3af",marginBottom:8}}>{o.icon}</div>
          <div style={{fontSize:14,fontWeight:600,color:sel?"#111827":"#374151",marginBottom:4}}>{o.title}</div>
          <div style={{fontSize:12,color:"#6b7280",lineHeight:1.5}}>{o.desc}</div>
          {sel&&<div style={{position:"absolute",top:10,left:10,width:18,height:18,borderRadius:"50%",background:o.border,display:"flex",alignItems:"center",justifyContent:"center"}}><I.Check size={11} style={{color:"#fff"}}/></div>}
        </div>
      );})}
    </div>
  );
}

// ─── PREVIEW CARD ─────────────────────────────────────────────────────────────
function PoaPreviewCard({ poa, values }: { poa: IPoa; values: EditPoaFormValues }) {
  const govName = MOCK_GOV.find(g=>g._id===values.governorateId)?.nameAr ?? "";
  const exp = getPoaExpiryStatus(values.hasExpiry && values.expiryDate ? values.expiryDate : null, values.isActive);
  return (
    <div style={{background:"linear-gradient(135deg,#0F2544 0%,#071829 100%)",borderRadius:16,padding:20,color:"#fff",boxShadow:"0 8px 32px rgba(15,37,68,0.35)"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <I.ScrollText size={18} style={{color:"#C9A84C"}}/>
          <span style={{color:"#C9A84C",fontSize:10,fontWeight:700,letterSpacing:"0.08em",textTransform:"uppercase"}}>توكيل</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:20,background:"rgba(201,168,76,0.2)",color:"#C9A84C"}}>وضع التعديل</span>
          <span style={{fontSize:11,fontWeight:600,padding:"3px 10px",borderRadius:20,background:values.poaType==="general"?"rgba(251,191,36,0.2)":"rgba(96,165,250,0.2)",color:values.poaType==="general"?"#fbbf24":"#93c5fd"}}>
            {values.poaType==="general"?"عام":"خاص"}
          </span>
        </div>
      </div>
      <div style={{fontFamily:"'JetBrains Mono',monospace",marginBottom:10}}>
        <div style={{fontSize:24,fontWeight:700,color:"#fff"}}>{poa.poaNumber}</div>
        <div style={{fontSize:17,fontWeight:600,color:"#C9A84C"}}>/ {poa.poaYear}</div>
      </div>
      <div style={{fontSize:13,color:"rgba(255,255,255,0.8)",marginBottom:6}}>{poa.client.fullNameAr}</div>
      <div style={{display:"inline-flex",alignItems:"center",gap:6,padding:"4px 10px",borderRadius:20,background:exp.color==="green"?"rgba(74,222,128,0.15)":exp.color==="amber"?"rgba(251,191,36,0.15)":exp.color==="red"?"rgba(248,113,113,0.15)":"rgba(156,163,175,0.15)",marginBottom:16}}>
        <div style={{width:7,height:7,borderRadius:"50%",background:exp.color==="green"?"#4ade80":exp.color==="amber"?"#fbbf24":exp.color==="red"?"#f87171":"#9ca3af"}}/>
        <span style={{fontSize:11,fontWeight:600,color:exp.color==="green"?"#4ade80":exp.color==="amber"?"#fbbf24":exp.color==="red"?"#f87171":"#9ca3af"}}>{exp.label}</span>
      </div>
      <div style={{borderTop:"1px solid rgba(255,255,255,0.12)",paddingTop:12,display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px 12px"}}>
        {[{l:"مكتب التوثيق",v:values.notaryOffice||"..."},{l:"المحافظة",v:govName||"..."},{l:"تاريخ الإصدار",v:values.issueDate?formatDate(values.issueDate):"..."},{l:"تاريخ الانتهاء",v:values.hasExpiry&&values.expiryDate?formatDate(values.expiryDate):"غير محدد"}].map(({l,v})=>(
          <div key={l}><div style={{fontSize:10,color:"rgba(255,255,255,0.4)",marginBottom:2}}>{l}</div><div style={{fontSize:11,color:"rgba(255,255,255,0.75)"}}>{v}</div></div>
        ))}
      </div>
      {values.scopeDescription&&<div style={{marginTop:12,fontSize:11,color:"rgba(255,255,255,0.5)",lineHeight:1.6,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{values.scopeDescription}</div>}
    </div>
  );
}

// ─── LOCKED FIELDS BANNER ─────────────────────────────────────────────────────
function LockedFieldsBanner({ poa }: { poa: IPoa }) {
  return (
    <div style={{background:"#f9fafb",border:"1px solid #E4E2DC",borderRadius:10,padding:16,marginBottom:24}}>
      <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:12,fontSize:13,fontWeight:500,color:"#6b7280"}}>
        <I.Lock size={14} style={{color:"#9ca3af"}}/>
        الحقول التالية لا يمكن تعديلها بعد الإنشاء:
      </div>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:8,background:"#fff",border:"1px solid #E4E2DC",borderRadius:8,padding:"8px 12px"}}>
          <div style={{width:28,height:28,borderRadius:"50%",background:poa.client.clientType==="company"?"#f3e8ff":"#dbeafe",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:poa.client.clientType==="company"?"#7e22ce":"#1e40af",flexShrink:0}}>
            {poa.client.clientType==="company"?<I.Building2 size={13}/>:getClientInitials(poa.client.fullNameAr)}
          </div>
          <div>
            <div style={{fontSize:11,color:"#9ca3af",marginBottom:1}}>الموكل</div>
            <div style={{fontSize:13,fontWeight:500,color:"#111827"}}>{poa.client.fullNameAr}</div>
          </div>
          <I.Lock size={12} style={{color:"#d1d5db",marginRight:4}}/>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8,background:"#fff",border:"1px solid #E4E2DC",borderRadius:8,padding:"8px 12px"}}>
          <div>
            <div style={{fontSize:11,color:"#9ca3af",marginBottom:1}}>رقم التوكيل</div>
            <code style={{fontFamily:"'JetBrains Mono',monospace",fontSize:14,fontWeight:700,color:"#92400e",background:"#fffbeb",border:"1px solid #fcd34d",padding:"1px 8px",borderRadius:5}}>{poa.poaNumber} / {poa.poaYear}</code>
          </div>
          <I.Lock size={12} style={{color:"#d1d5db",marginRight:4}}/>
        </div>
      </div>
    </div>
  );
}

// ─── SCOPE TEMPLATES ──────────────────────────────────────────────────────────
function ScopeTemplates({ onSelect }: { onSelect: (t:string)=>void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{marginTop:8}}>
      <button type="button" onClick={()=>setOpen(o=>!o)} style={{display:"flex",alignItems:"center",gap:5,background:"none",border:"none",cursor:"pointer",color:"#C9A84C",fontSize:13,fontWeight:500,padding:0}}>
        <I.ChevronDown size={14}/> استخدام نص جاهز <span style={{fontSize:11,color:"#9ca3af",fontWeight:400}}>(٣ قوالب)</span>
      </button>
      {open&&(
        <div style={{marginTop:10,display:"flex",flexDirection:"column",gap:6,animation:"expandDown 0.2s ease"}}>
          {POA_TEMPLATES.map(t=>(
            <button key={t.label} type="button" onClick={()=>{onSelect(t.text);setOpen(false);}} style={{padding:"8px 14px",borderRadius:8,border:"1px solid #E4E2DC",background:"#fff",cursor:"pointer",fontSize:13,color:"#374151",textAlign:"right",lineHeight:1.5,transition:"all 0.15s"}}
              onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.borderColor="#0F2544";(e.currentTarget as HTMLButtonElement).style.background="#f9fafb";}}
              onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.borderColor="#E4E2DC";(e.currentTarget as HTMLButtonElement).style.background="#fff";}}>
              <div style={{fontWeight:600,color:"#0F2544",marginBottom:3}}>{t.label}</div>
              <div style={{fontSize:12,color:"#6b7280",overflow:"hidden",display:"-webkit-box",WebkitLineClamp:1,WebkitBoxOrient:"vertical"}}>{t.text}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── DOCUMENT EDIT SECTION ────────────────────────────────────────────────────
function DocumentEditSection({ hasDoc, onUpload, onDelete }: { hasDoc:boolean; onUpload:()=>void; onDelete:()=>void }) {
  if (hasDoc) return (
    <div style={{border:"1px solid #E4E2DC",borderRadius:10,padding:16}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:40,height:40,background:"#fef2f2",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center"}}><I.FileText size={20} style={{color:"#dc2626"}}/></div>
          <div>
            <div style={{fontSize:13,fontWeight:500,color:"#111827"}}>مستند التوكيل.pdf</div>
            <div style={{fontSize:11,color:"#9ca3af"}}>مرفوع — اضغط لاستبدال أو حذف</div>
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button type="button" onClick={onUpload} style={{display:"inline-flex",alignItems:"center",gap:5,height:32,padding:"0 12px",borderRadius:7,border:"1px solid #E4E2DC",background:"#fff",fontSize:12,color:"#374151",cursor:"pointer"}}><I.RefreshCw size={13}/>استبدال</button>
          <button type="button" onClick={onDelete} style={{display:"inline-flex",alignItems:"center",gap:5,height:32,padding:"0 12px",borderRadius:7,border:"1px solid #fecaca",background:"#fff",fontSize:12,color:"#b91c1c",cursor:"pointer"}}><I.Trash2 size={13}/>حذف</button>
        </div>
      </div>
    </div>
  );
  return (
    <div onClick={onUpload} style={{border:"2px dashed #E4E2DC",borderRadius:10,padding:"20px 16px",textAlign:"center",background:"#fafaf9",cursor:"pointer",transition:"all 0.15s"}}
      onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor="#C9A84C";(e.currentTarget as HTMLElement).style.background="#fffbeb";}}
      onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor="#E4E2DC";(e.currentTarget as HTMLElement).style.background="#fafaf9";}}>
      <I.Upload size={28} style={{color:"#9ca3af",margin:"0 auto 10px",display:"block"}}/>
      <div style={{fontSize:13,fontWeight:500,color:"#374151",marginBottom:4}}>رفع صورة التوكيل الممسوح (PDF)</div>
      <div style={{fontSize:12,color:"#9ca3af"}}>PDF فقط · الحد الأقصى: ١٠ ميجابايت</div>
    </div>
  );
}

// ─── DIRTY LEAVE GUARD DIALOG ─────────────────────────────────────────────────
function DirtyLeaveGuard({ open, onLeave, onStay }: { open:boolean; onLeave:()=>void; onStay:()=>void }) {
  return (
    <Modal open={open} onClose={onStay} maxWidth={420}>
      <div style={{padding:"20px 24px 0"}}>
        <div style={{width:48,height:48,borderRadius:"50%",background:"#fef3c7",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:16}}><I.AlertTriangle size={22} style={{color:"#b45309"}}/></div>
        <h3 style={{fontSize:16,fontWeight:700,color:"#0F2544",marginBottom:8}}>تعديلات غير محفوظة</h3>
        <p style={{fontSize:14,color:"#374151",lineHeight:1.6,marginBottom:20}}>لديك تعديلات غير محفوظة. إذا غادرت الصفحة الآن، ستفقد جميع التغييرات.</p>
      </div>
      <div style={{padding:"16px 24px",borderTop:"1px solid #f3f4f6",display:"flex",gap:8,justifyContent:"flex-end"}}>
        <button onClick={onLeave} style={{height:36,padding:"0 14px",borderRadius:8,border:"1px solid #E4E2DC",background:"transparent",fontSize:13,color:"#6b7280",cursor:"pointer"}}>مغادرة بدون حفظ</button>
        <button onClick={onStay} style={{height:36,padding:"0 14px",borderRadius:8,border:"none",background:"#0F2544",color:"#fff",fontSize:13,fontWeight:500,cursor:"pointer"}}>البقاء والحفظ</button>
      </div>
    </Modal>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────
function Sk({ h=16, w="100%", mb=0 }: { h?:number; w?:string|number; mb?:number }) {
  return <div style={{width:w,height:h,borderRadius:8,background:"#e5e7eb",marginBottom:mb,animation:"pulse 1.5s ease-in-out infinite"}}/>;
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
function PoaEditPage() {
  const toast = useToast();
  const [dev, setDev] = useState<DevControls>({ poaIndex: 0, simulateError: false, simulateDirtyLeave: false });
  const [devOpen, setDevOpen] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [poa, setPoa] = useState<IPoa | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successState, setSuccessState] = useState(false);
  const [showDirtyGuard, setShowDirtyGuard] = useState(false);
  const [notaryFocused, setNotaryFocused] = useState(false);
  const [hasDoc, setHasDoc] = useState(true);
  const [values, setValues] = useState<EditPoaFormValues>({ notaryOffice:"", notaryOfficeCity:"", governorateId:"", poaType:"general", issueDate:"", hasExpiry:false, expiryDate:"", scopeDescription:"", isActive:true });
  const originalRef = useRef<EditPoaFormValues | null>(null);

  // Load POA on mount / dev switch
  useEffect(() => {
    setPageLoading(true); setPoa(null); setSuccessState(false); setSubmitted(false); setErrors({});
    const timer = setTimeout(() => {
      const p = MOCK_POAS[dev.poaIndex] ?? MOCK_POAS[0]!;
      setPoa(p);
      setHasDoc(!!p.documentUrl);
      const iv = makeInitialValues(p);
      setValues(iv);
      originalRef.current = iv;
      setPageLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [dev.poaIndex]);

  const set = useCallback((key: keyof EditPoaFormValues, val: unknown) => {
    setValues(v => ({ ...v, [key]: val }));
    if (submitted) setErrors(e => ({ ...e, [key]: undefined }));
  }, [submitted]);

  const isDirty = poa ? isDirtyCheck(values, originalRef.current ?? makeInitialValues(poa)) : false;

  // Original hasExpiry for change detection
  const originalHasExpiry = originalRef.current?.hasExpiry ?? false;
  const expiryRemoved = originalHasExpiry && !values.hasExpiry;
  const expiryAdded = !originalHasExpiry && values.hasExpiry;

  const handleCancel = () => {
    if (isDirty || dev.simulateDirtyLeave) { setShowDirtyGuard(true); return; }
    toast.show({ type: "success", title: "العودة إلى /poa/[id]" });
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    const errs = validate(values);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setIsSubmitting(true);
    await new Promise(r => setTimeout(r, 1400));
    setIsSubmitting(false);
    if (dev.simulateError) { toast.show({ type: "error", title: "فشل الحفظ", description: "خطأ في الخادم. يرجى المحاولة لاحقاً." }); return; }
    toast.show({ type: "success", title: "تم تحديث التوكيل بنجاح" });
    setSuccessState(true);
    if (poa) { setPoa({ ...poa, ...values, governorate: MOCK_GOV.find(g=>g._id===values.governorateId)??poa.governorate, expiryDate: values.hasExpiry && values.expiryDate ? values.expiryDate : null }); }
    originalRef.current = { ...values };
  };

  return (
    <div dir="rtl" style={{fontFamily:"'Cairo','Noto Sans Arabic',system-ui,sans-serif",background:"#F8F7F4",minHeight:"100vh"}}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes toastIn{from{transform:translateX(-16px);opacity:0}to{transform:none;opacity:1}}
        @keyframes modalIn{from{transform:scale(0.95);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        @keyframes expandDown{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
        @keyframes slideDown{from{opacity:0;max-height:0}to{opacity:1;max-height:120px}}
        *{box-sizing:border-box;margin:0;padding:0}
        button,input,select,textarea{font-family:inherit}
        textarea{resize:vertical}
      `}</style>

      <Sidebar />
      <TopBar poa={poa ?? MOCK_POAS[0]!} />

      <div style={{marginRight:260,marginTop:56,padding:"24px 28px",minHeight:"calc(100vh - 56px)"}}>
        {/* PAGE HEADER */}
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:24}}>
          <div>
            <h1 style={{fontSize:22,fontWeight:700,color:"#0F2544",marginBottom:4}}>تعديل التوكيل</h1>
            <p style={{fontSize:13,color:"#6b7280"}}>
              {poa ? `تعديل بيانات التوكيل ${poa.poaNumber} / ${poa.poaYear} — ${poa.client.fullNameAr}` : "جاري التحميل..."}
            </p>
          </div>
          <button onClick={handleCancel} style={{display:"inline-flex",alignItems:"center",gap:6,height:36,padding:"0 14px",borderRadius:8,border:"1px solid #E4E2DC",background:"#fff",fontSize:13,color:"#6b7280",cursor:"pointer"}}>
            <I.ChevronLeft size={14}/>العودة للتوكيل
          </button>
        </div>

        {pageLoading ? (
          <div style={{display:"grid",gridTemplateColumns:"280px 1fr",gap:24}}>
            <div style={{background:"linear-gradient(135deg,#0F2544,#071829)",borderRadius:16,padding:24}}>
              <Sk h={12} w="50%" mb={20}/><Sk h={28} w="80%" mb={8}/><Sk h={20} w="40%" mb={20}/>
              <Sk h={1} mb={16}/><Sk h={40} mb={12}/><Sk h={12} mb={6}/><Sk h={12} w="70%"/>
            </div>
            <div style={{background:"#fff",borderRadius:12,border:"1px solid #E4E2DC",padding:28}}>
              <Sk h={60} mb={24}/><Sk h={14} w="30%" mb={12}/><Sk h={80} mb={24}/><Sk h={14} w="30%" mb={12}/><Sk h={40} mb={8}/><Sk h={40}/>
            </div>
          </div>
        ) : poa ? (
          <div style={{display:"flex",gap:24,alignItems:"flex-start"}}>
            {/* LEFT: Preview */}
            <div style={{width:280,flexShrink:0,position:"sticky",top:80}}>
              <div style={{background:"#fff",borderRadius:12,border:"1px solid #E4E2DC",padding:20}}>
                <div style={{fontSize:10,fontWeight:600,color:"#9ca3af",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:14}}>معاينة بطاقة التوكيل</div>
                <PoaPreviewCard poa={poa} values={values}/>
                <div style={{marginTop:12,fontSize:11,color:"#9ca3af",padding:"8px 12px",background:"#f9fafb",borderRadius:8,lineHeight:1.6}}>
                  التغييرات تُطبَّق على المعاينة فورياً. الحقول المقفلة ثابتة.
                </div>
              </div>
            </div>

            {/* RIGHT: Form */}
            <div style={{flex:1}}>
              <div style={{background:"#fff",borderRadius:12,border:"1px solid #E4E2DC",overflow:"hidden"}}>
                <div style={{padding:28}}>

                  {/* Locked Fields Banner */}
                  <LockedFieldsBanner poa={poa}/>

                  {/* SECTION 1 — POA Type */}
                  <div style={{marginBottom:28}}>
                    <SectionHeader icon={<I.ScrollText size={16}/>} title="نوع التوكيل"/>
                    <PoaTypeSelector value={values.poaType} onChange={v=>set("poaType",v)} disabled={isSubmitting}/>
                    <FieldError msg={errors.poaType}/>
                  </div>

                  {/* SECTION 2 — Notary */}
                  <div style={{marginBottom:28}}>
                    <SectionHeader icon={<I.MapPin size={16}/>} title="مكتب التوثيق والموقع"/>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:14}}>
                      <div>
                        <FieldLabel required>مكتب التوثيق</FieldLabel>
                        <input value={values.notaryOffice} onChange={e=>set("notaryOffice",e.target.value)} disabled={isSubmitting}
                          onFocus={()=>setNotaryFocused(true)} onBlur={()=>setTimeout(()=>setNotaryFocused(false),150)}
                          placeholder="الشهر العقاري — الزمالك"
                          style={{width:"100%",height:40,padding:"0 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,outline:"none",boxSizing:"border-box"}}
                        />
                        {notaryFocused&&(
                          <div style={{marginTop:6,display:"flex",flexWrap:"wrap",gap:6}}>
                            {NOTARY_CHIPS.map(s=>(
                              <button key={s} type="button" onMouseDown={e=>{e.preventDefault();set("notaryOffice",s);}}
                                style={{fontSize:11,padding:"3px 10px",borderRadius:20,border:"1px solid #E4E2DC",background:"#f9fafb",color:"#374151",cursor:"pointer",whiteSpace:"nowrap"}}
                                onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.background="#0F2544";(e.currentTarget as HTMLButtonElement).style.color="#fff";}}
                                onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.background="#f9fafb";(e.currentTarget as HTMLButtonElement).style.color="#374151";}}>
                                {s}
                              </button>
                            ))}
                          </div>
                        )}
                        <FieldError msg={errors.notaryOffice}/>
                      </div>
                      <div>
                        <FieldLabel>مدينة المكتب</FieldLabel>
                        <TextInput value={values.notaryOfficeCity} onChange={v=>set("notaryOfficeCity",v)} placeholder="القاهرة" disabled={isSubmitting}/>
                      </div>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
                      <div>
                        <FieldLabel required>المحافظة</FieldLabel>
                        <select value={values.governorateId} onChange={e=>set("governorateId",e.target.value)} disabled={isSubmitting}
                          style={{width:"100%",height:40,padding:"0 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,background:"#fff",color:values.governorateId?"#111827":"#9ca3af",cursor:"pointer",boxSizing:"border-box"}}>
                          <option value="">اختر المحافظة...</option>
                          {MOCK_GOV.map(g=><option key={g._id} value={g._id}>{g.nameAr}</option>)}
                        </select>
                        <FieldError msg={errors.governorateId}/>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 3 — Dates */}
                  <div style={{marginBottom:28}}>
                    <SectionHeader icon={<I.Calendar size={16}/>} title="التواريخ والمدة"/>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
                      <div>
                        <FieldLabel required>تاريخ الإصدار</FieldLabel>
                        <input type="date" value={values.issueDate} onChange={e=>set("issueDate",e.target.value)} disabled={isSubmitting} dir="ltr"
                          style={{width:"100%",height:40,padding:"0 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,fontFamily:"'JetBrains Mono',monospace",outline:"none",boxSizing:"border-box",color:"#111827"}}/>
                        <FieldError msg={errors.issueDate}/>
                      </div>
                    </div>
                    <Switch checked={values.hasExpiry} onChange={v=>set("hasExpiry",v)} label="تحديد تاريخ انتهاء للتوكيل" helper="اتركه بدون تحديد للتوكيلات العامة غير المحددة المدة"/>
                    {/* Expiry change warnings */}
                    {expiryRemoved&&(
                      <div style={{marginTop:12,display:"flex",alignItems:"center",gap:8,padding:"10px 14px",background:"#fffbeb",border:"1px solid #fcd34d",borderRadius:8,fontSize:12,color:"#b45309",animation:"slideDown 0.2s ease"}}>
                        <I.AlertTriangle size={14} style={{color:"#b45309",flexShrink:0}}/>
                        ستُزال مدة انتهاء التوكيل — سيصبح التوكيل غير محدد المدة
                      </div>
                    )}
                    {expiryAdded&&(
                      <div style={{marginTop:12,display:"flex",alignItems:"center",gap:8,padding:"10px 14px",background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:8,fontSize:12,color:"#1e40af",animation:"slideDown 0.2s ease"}}>
                        <I.Info size={14} style={{color:"#1e40af",flexShrink:0}}/>
                        ستُضاف مدة انتهاء للتوكيل
                      </div>
                    )}
                    {values.hasExpiry&&(
                      <div style={{marginTop:16,animation:"slideDown 0.2s ease"}}>
                        <FieldLabel required>تاريخ الانتهاء</FieldLabel>
                        <input type="date" value={values.expiryDate} min={values.issueDate} onChange={e=>set("expiryDate",e.target.value)} disabled={isSubmitting} dir="ltr"
                          style={{width:"100%",height:40,padding:"0 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,fontFamily:"'JetBrains Mono',monospace",outline:"none",boxSizing:"border-box",color:"#111827",maxWidth:240}}/>
                        {values.expiryDate&&daysUntil(values.expiryDate)>=0&&daysUntil(values.expiryDate)<=30&&(
                          <div style={{display:"flex",alignItems:"center",gap:5,marginTop:6,fontSize:12,color:"#b45309"}}>
                            <I.AlertTriangle size={12}/>
                            هذا التوكيل سينتهي خلال {daysUntil(values.expiryDate)} يوم من اليوم
                          </div>
                        )}
                        <FieldError msg={errors.expiryDate}/>
                      </div>
                    )}
                  </div>

                  {/* SECTION 4 — Scope */}
                  <div style={{marginBottom:28}}>
                    <SectionHeader icon={<I.FileText size={16}/>} title="نطاق التوكيل"/>
                    <FieldLabel>نطاق ومضمون التوكيل</FieldLabel>
                    <textarea value={values.scopeDescription} onChange={e=>{if(e.target.value.length<=1000)set("scopeDescription",e.target.value);}} rows={4} disabled={isSubmitting}
                      placeholder="اكتب وصفاً لما يتضمنه هذا التوكيل..."
                      style={{width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #E4E2DC",fontSize:13,lineHeight:1.7,outline:"none",boxSizing:"border-box",background:"#fff",color:"#111827"}}
                      onFocus={e=>{e.target.style.borderColor="#0F2544";e.target.style.boxShadow="0 0 0 3px rgba(15,37,68,0.08)";}}
                      onBlur={e=>{e.target.style.borderColor="#E4E2DC";e.target.style.boxShadow="none";}}
                    />
                    <div style={{textAlign:"left",fontSize:11,color:"#9ca3af",marginTop:4}}>{values.scopeDescription.length} / ١٠٠٠</div>
                    <ScopeTemplates onSelect={t=>set("scopeDescription",t)}/>
                  </div>

                  {/* SECTION 5 — Status (edit-only) */}
                  <div style={{marginBottom:28}}>
                    <SectionHeader icon={<I.CheckCircle2 size={16}/>} title="حالة التوكيل"/>
                    <div style={{background:"#f9fafb",borderRadius:10,padding:"14px 16px"}}>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                        <div>
                          <div style={{fontSize:14,fontWeight:500,color:"#111827",marginBottom:3}}>التوكيل نشط</div>
                          <div style={{fontSize:12,color:"#9ca3af"}}>إيقاف التوكيل يمنع استخدامه في قضايا جديدة</div>
                        </div>
                        <Switch checked={values.isActive} onChange={v=>set("isActive",v)} label="" helper=""/>
                      </div>
                      {!values.isActive&&(poa.linkedCasesCount??0)>0&&(
                        <div style={{marginTop:12,display:"flex",alignItems:"center",gap:8,padding:"8px 12px",background:"#fffbeb",border:"1px solid #fcd34d",borderRadius:8,fontSize:12,color:"#b45309"}}>
                          <I.AlertTriangle size={13} style={{flexShrink:0}}/>
                          هذا التوكيل مستخدم في {poa.linkedCasesCount} قضايا — ستظل القضايا نشطة بعد الإيقاف
                        </div>
                      )}
                    </div>
                  </div>

                  {/* SECTION 6 — Document */}
                  <div style={{marginBottom:8}}>
                    <SectionHeader icon={<I.FileUp size={16}/>} title="مستند التوكيل"/>
                    <DocumentEditSection
                      hasDoc={hasDoc}
                      onUpload={()=>toast.show({type:"success",title:"فتح نافذة رفع المستند..."})}
                      onDelete={()=>{setHasDoc(false);toast.show({type:"success",title:"تم إزالة المستند"});}}
                    />
                  </div>
                </div>

                {/* STICKY FOOTER */}
                <div style={{borderTop:"1px solid #E4E2DC",padding:"14px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",background:"#fff",boxShadow:"0 -4px 12px rgba(0,0,0,0.04)",position:"sticky",bottom:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    {isDirty&&!successState&&(
                      <div style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:"#b45309"}}>
                        <div style={{width:8,height:8,borderRadius:"50%",background:"#f59e0b"}}/>
                        تعديلات غير محفوظة
                      </div>
                    )}
                    {successState&&(
                      <div style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:"#15803d"}}>
                        <I.CheckCircle2 size={14}/>تم الحفظ بنجاح
                      </div>
                    )}
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <button type="button" onClick={handleCancel} disabled={isSubmitting} style={{height:36,padding:"0 16px",borderRadius:8,border:"1px solid #E4E2DC",background:"transparent",fontSize:13,color:"#6b7280",cursor:isSubmitting?"not-allowed":"pointer"}}>إلغاء</button>
                    <button type="button" onClick={handleSubmit} disabled={isSubmitting||successState}
                      style={{display:"inline-flex",alignItems:"center",gap:6,height:36,padding:"0 20px",borderRadius:8,border:"none",background:isSubmitting||successState?"#6b7280":"#0F2544",color:"#fff",fontSize:13,fontWeight:500,cursor:isSubmitting||successState?"not-allowed":"pointer"}}>
                      {isSubmitting&&<I.Loader2 size={14}/>}
                      {isSubmitting?"جاري الحفظ...":"حفظ التعديلات"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Dirty Leave Guard */}
      <DirtyLeaveGuard open={showDirtyGuard} onLeave={()=>{setShowDirtyGuard(false);toast.show({type:"success",title:"العودة إلى /poa/[id]"});}} onStay={()=>setShowDirtyGuard(false)}/>

      {/* DEV CONTROLS */}
      <div style={{position:"fixed",bottom:16,right:16,zIndex:2000}}>
        <button onClick={()=>setDevOpen(o=>!o)} style={{background:"#0F2544",color:"#C9A84C",border:"none",borderRadius:10,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",boxShadow:"0 4px 12px rgba(0,0,0,0.2)"}}>🛠 Dev Controls</button>
        {devOpen&&(
          <div style={{position:"absolute",bottom:48,right:0,background:"#0F2544",borderRadius:12,padding:16,minWidth:260,boxShadow:"0 8px 32px rgba(0,0,0,0.3)"}}>
            <div style={{fontSize:11,fontWeight:700,color:"#C9A84C",marginBottom:12,letterSpacing:"0.05em"}}>SIMULATION CONTROLS</div>
            {[{key:"simulateError",label:"API Submit Error"},{key:"simulateDirtyLeave",label:"Force Dirty Leave Guard"}].map(({key,label})=>(
              <label key={key} style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer",marginBottom:10}}>
                <div onClick={()=>setDev(d=>({...d,[key]:!d[key as keyof DevControls]}))} style={{width:36,height:20,borderRadius:10,background:dev[key as keyof DevControls]?"#C9A84C":"rgba(255,255,255,0.2)",position:"relative",cursor:"pointer",transition:"background 0.2s"}}>
                  <div style={{width:16,height:16,borderRadius:"50%",background:"#fff",position:"absolute",top:2,left:dev[key as keyof DevControls]?18:2,transition:"left 0.2s"}}/>
                </div>
                <span style={{fontSize:12,color:"rgba(255,255,255,0.8)"}}>{label}</span>
              </label>
            ))}
            <div style={{borderTop:"1px solid rgba(255,255,255,0.1)",marginTop:8,paddingTop:12}}>
              <div style={{fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:8}}>Switch POA (index {dev.poaIndex})</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:4}}>
                {MOCK_POAS.map((p,i)=>(
                  <button key={i} onClick={()=>setDev(d=>({...d,poaIndex:i}))} style={{padding:"4px 2px",borderRadius:5,border:"none",background:dev.poaIndex===i?"#C9A84C":"rgba(255,255,255,0.1)",color:dev.poaIndex===i?"#fff":"rgba(255,255,255,0.6)",fontSize:10,cursor:"pointer"}}>
                    poa{i+1}
                  </button>
                ))}
              </div>
              <div style={{marginTop:6,fontSize:10,color:"rgba(255,255,255,0.4)"}}>
                {MOCK_POAS[dev.poaIndex]?.poaNumber} / {MOCK_POAS[dev.poaIndex]?.poaYear}
                {!MOCK_POAS[dev.poaIndex]?.isActive?" · موقوف":""}
                {MOCK_POAS[dev.poaIndex]?.expiryDate&&new Date(MOCK_POAS[dev.poaIndex]!.expiryDate!).getTime()<NOW?" · منتهي":""}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() { return <ToastProvider><PoaEditPage/></ToastProvider>; }
