"use client";

import React, { useReducer, useState, useCallback, useMemo } from "react";

// ─── LUCIDE ICONS (inline SVG stubs for artifact portability) ─────────────────
const Icon = ({
  d,
  size = 16,
  className = "",
  strokeWidth = 2,
}: {
  d: string | string[];
  size?: number;
  className?: string;
  strokeWidth?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  LayoutDashboard: (p: any) => <Icon size={p.size} className={p.className} d={["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z","M9 22V12h6v10"]} />,
  Users: (p: any) => <Icon size={p.size} className={p.className} d={["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2","M23 21v-2a4 4 0 0 0-3-3.87","M16 3.13a4 4 0 0 1 0 7.75","M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0"]} />,
  ScrollText: (p: any) => <Icon size={p.size} className={p.className} d={["M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4","M19 3H9.5A1.5 1.5 0 0 0 8 4.5v11","M12 11h6","M12 7h6","M12 15h4"]} />,
  Briefcase: (p: any) => <Icon size={p.size} className={p.className} d={["M21 16V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z","M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2","M3 10h18"]} />,
  CalendarDays: (p: any) => <Icon size={p.size} className={p.className} d={["M8 2v4","M16 2v4","M3 8h18","M21 6H3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z","M8 14h.01","M12 14h.01","M16 14h.01","M8 18h.01","M12 18h.01"]} />,
  CheckSquare: (p: any) => <Icon size={p.size} className={p.className} d={["M9 11l3 3L22 4","M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"]} />,
  Wallet: (p: any) => <Icon size={p.size} className={p.className} d={["M21 12V7H5a2 2 0 0 1 0-4h14v4","M3 5v14a2 2 0 0 0 2 2h16v-5","M18 12a2 2 0 0 0 0 4h4v-4z"]} />,
  Settings2: (p: any) => <Icon size={p.size} className={p.className} d={["M20 7h-9","M14 17H5","M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","M7 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  LogOut: (p: any) => <Icon size={p.size} className={p.className} d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4","M16 17l5-5-5-5","M21 12H9"]} />,
  Bell: (p: any) => <Icon size={p.size} className={p.className} d={["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9","M13.73 21a2 2 0 0 1-3.46 0"]} />,
  Search: (p: any) => <Icon size={p.size} className={p.className} d={["M21 21l-4.35-4.35","M17 11A6 6 0 1 0 5 11a6 6 0 0 0 12 0z"]} />,
  Plus: (p: any) => <Icon size={p.size} className={p.className} d={["M12 5v14","M5 12h14"]} />,
  Download: (p: any) => <Icon size={p.size} className={p.className} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M7 10l5 5 5-5","M12 15V3"]} />,
  Eye: (p: any) => <Icon size={p.size} className={p.className} d={["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z","M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"]} />,
  Pencil: (p: any) => <Icon size={p.size} className={p.className} d={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7","M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]} />,
  FileUp: (p: any) => <Icon size={p.size} className={p.className} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M12 18v-6","M9 15l3-3 3 3"]} />,
  ShieldCheck: (p: any) => <Icon size={p.size} className={p.className} d={["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z","M9 12l2 2 4-4"]} />,
  ShieldOff: (p: any) => <Icon size={p.size} className={p.className} d={["M19.7 14a6.9 6.9 0 0 0 .3-2V5l-8-3-3.2 1.2","M4.7 4.7 4 5v7c0 6 8 10 8 10a20.3 20.3 0 0 0 5.62-4.38","M1 1l22 22"]} />,
  Trash2: (p: any) => <Icon size={p.size} className={p.className} d={["M3 6h18","M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2","M10 11v6","M14 11v6"]} />,
  FileText: (p: any) => <Icon size={p.size} className={p.className} d={["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M16 13H8","M16 17H8","M10 9H8"]} />,
  AlertTriangle: (p: any) => <Icon size={p.size} className={p.className} d={["M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z","M12 9v4","M12 17h.01"]} />,
  XCircle: (p: any) => <Icon size={p.size} className={p.className} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M15 9l-6 6","M9 9l6 6"]} />,
  X: (p: any) => <Icon size={p.size} className={p.className} d={["M18 6 6 18","M6 6l12 12"]} />,
  MoreHorizontal: (p: any) => <Icon size={p.size} className={p.className} d={["M5 12h.01","M12 12h.01","M19 12h.01"]} strokeWidth={2.5} />,
  Building2: (p: any) => <Icon size={p.size} className={p.className} d={["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18z","M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2","M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2","M10 6h4","M10 10h4","M10 14h4","M10 18h4"]} />,
  Check: (p: any) => <Icon size={p.size} className={p.className} d={["M20 6 9 17l-5-5"]} />,
  ChevronLeft: (p: any) => <Icon size={p.size} className={p.className} d={["M15 18l-6-6 6-6"]} />,
  ChevronRight: (p: any) => <Icon size={p.size} className={p.className} d={["M9 18l6-6-6-6"]} />,
  Loader2: (p: any) => (
    <svg width={p.size || 16} height={p.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`animate-spin ${p.className || ""}`}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  Upload: (p: any) => <Icon size={p.size} className={p.className} d={["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M17 8l-5-5-5 5","M12 3v12"]} />,
  AlertCircle: (p: any) => <Icon size={p.size} className={p.className} d={["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z","M12 8v4","M12 16h.01"]} />,
};

// ─── TYPES ────────────────────────────────────────────────────────────────────

type PoaType = "general" | "special";
type ClientType = "individual" | "company";

interface IUserRef {
  _id: string;
  firstName: string;
  lastName: string;
}
interface IGovernorateRef {
  _id: string;
  nameAr: string;
  nameEn: string;
}
interface IClientRef {
  _id: string;
  fullNameAr: string;
  fullNameEn?: string;
  clientType: ClientType;
  companyName?: string;
  phone: string;
  nationalId?: string;
}
interface IPoa {
  _id: string;
  tenant: string;
  client: IClientRef;
  poaNumber: string;
  poaYear: number;
  notaryOffice: string;
  notaryOfficeCity: string;
  governorate: IGovernorateRef;
  poaType: PoaType;
  issueDate: string;
  expiryDate: string | null;
  scopeDescription: string;
  documentUrl?: string;
  isActive: boolean;
  createdBy: IUserRef;
  createdAt: string;
  updatedAt: string;
  linkedCasesCount?: number;
}

interface PoaUiState {
  dialogMode: "deactivate" | "activate" | "delete" | "upload" | null;
  selectedPoaId: string | null;
  filters: {
    search: string;
    poaType: string;
    clientId: string;
    governorateId: string;
    expiryStatus: string;
    isActive: string;
  };
  pagination: { page: number; limit: number };
}

type PoaUiAction =
  | { type: "SET_FILTER"; payload: Partial<PoaUiState["filters"]> }
  | { type: "CLEAR_FILTERS" }
  | { type: "SET_PAGE"; payload: number }
  | { type: "OPEN_DIALOG"; payload: { mode: "deactivate" | "activate" | "delete" | "upload"; id: string } }
  | { type: "CLOSE_DIALOG" };

interface DevControls {
  simulateLoading: boolean;
  simulateError: boolean;
  simulateEmpty: boolean;
  showExpiryBanner: boolean;
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const MOCK_GOVERNORATES: IGovernorateRef[] = [
  { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" },
  { _id: "g2", nameAr: "الجيزة", nameEn: "Giza" },
  { _id: "g3", nameAr: "الإسكندرية", nameEn: "Alexandria" },
  { _id: "g4", nameAr: "الدقهلية", nameEn: "Dakahlia" },
];

const MOCK_CLIENTS_REF: IClientRef[] = [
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

const NOW = Date.now();

const MOCK_POAS: IPoa[] = [
  {
    _id: "poa1", tenant: "t1",
    client: MOCK_CLIENTS_REF[1]!,
    poaNumber: "و/٤٥٢١", poaYear: 2024,
    notaryOffice: "الشهر العقاري — الزمالك", notaryOfficeCity: "القاهرة",
    governorate: MOCK_GOVERNORATES[0]!,
    poaType: "general",
    issueDate: "2024-03-01", expiryDate: null,
    scopeDescription: "توكيل عام لاتخاذ جميع الإجراءات القانونية اللازمة أمام المحاكم وهيئات التحكيم",
    documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
    isActive: true,
    createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-03-01", updatedAt: "2024-03-01",
    linkedCasesCount: 3,
  },
  {
    _id: "poa2", tenant: "t1",
    client: MOCK_CLIENTS_REF[1]!,
    poaNumber: "و/٧٧٨٣", poaYear: 2025,
    notaryOffice: "التوثيق بمدينة نصر", notaryOfficeCity: "القاهرة",
    governorate: MOCK_GOVERNORATES[0]!,
    poaType: "special",
    issueDate: "2025-01-15", expiryDate: "2025-12-31",
    scopeDescription: "توكيل خاص للتقاضي في القضية رقم ١٢٣٤/٢٠٢٥ أمام محكمة القاهرة التجارية فقط",
    documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
    isActive: true,
    createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-15", updatedAt: "2025-01-15",
    linkedCasesCount: 1,
  },
  {
    _id: "poa3", tenant: "t1",
    client: MOCK_CLIENTS_REF[0]!,
    poaNumber: "ت/١١٠٢", poaYear: 2024,
    notaryOffice: "الشهر العقاري — المعادي", notaryOfficeCity: "القاهرة",
    governorate: MOCK_GOVERNORATES[0]!,
    poaType: "special",
    issueDate: "2024-05-10",
    expiryDate: new Date(NOW + 15 * 86400000).toISOString().split("T")[0]!,
    scopeDescription: "توكيل خاص لاستخراج المستندات الرسمية وشهادات القيد من الجهات الحكومية",
    documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
    isActive: true,
    createdBy: MOCK_LAWYERS[1]!, createdAt: "2024-05-10", updatedAt: "2024-05-10",
    linkedCasesCount: 2,
  },
  {
    _id: "poa4", tenant: "t1",
    client: MOCK_CLIENTS_REF[2]!,
    poaNumber: "و/٢٢٤٥", poaYear: 2023,
    notaryOffice: "الشهر العقاري — الدقي", notaryOfficeCity: "الجيزة",
    governorate: MOCK_GOVERNORATES[1]!,
    poaType: "general",
    issueDate: "2023-09-01", expiryDate: "2024-09-01",
    scopeDescription: "توكيل عام للتمثيل في إجراءات الطلاق والحضانة أمام محاكم الأحوال الشخصية",
    documentUrl: undefined,
    isActive: true,
    createdBy: MOCK_LAWYERS[2]!, createdAt: "2023-09-01", updatedAt: "2023-09-01",
    linkedCasesCount: 1,
  },
  {
    _id: "poa5", tenant: "t1",
    client: MOCK_CLIENTS_REF[4]!,
    poaNumber: "م/٠٠٣١", poaYear: 2024,
    notaryOffice: "التوثيق بوسط البلد", notaryOfficeCity: "القاهرة",
    governorate: MOCK_GOVERNORATES[0]!,
    poaType: "general",
    issueDate: "2024-01-10", expiryDate: null,
    scopeDescription: "توكيل عام للتعامل في جميع العقارات والاستثمارات العقارية والتقاضي بشأنها",
    documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
    isActive: false,
    createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-01-10", updatedAt: "2024-08-15",
    linkedCasesCount: 4,
  },
  {
    _id: "poa6", tenant: "t1",
    client: MOCK_CLIENTS_REF[3]!,
    poaNumber: "ت/٣٣٨٨", poaYear: 2025,
    notaryOffice: "الشهر العقاري — الإسكندرية", notaryOfficeCity: "الإسكندرية",
    governorate: MOCK_GOVERNORATES[2]!,
    poaType: "special",
    issueDate: "2025-02-01",
    expiryDate: new Date(NOW + 90 * 86400000).toISOString().split("T")[0]!,
    scopeDescription: "توكيل خاص لمتابعة قضية الاستئناف رقم ٧٨٩/٢٠٢٥ أمام محكمة استئناف الإسكندرية",
    documentUrl: "https://res.cloudinary.com/demo/image/upload/sample.pdf",
    isActive: true,
    createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-02-01", updatedAt: "2025-02-01",
    linkedCasesCount: 1,
  },
  {
    _id: "poa7", tenant: "t1",
    client: MOCK_CLIENTS_REF[5]!,
    poaNumber: "و/٥٥١٧", poaYear: 2025,
    notaryOffice: "التوثيق بالجيزة", notaryOfficeCity: "الجيزة",
    governorate: MOCK_GOVERNORATES[1]!,
    poaType: "general",
    issueDate: "2025-03-10", expiryDate: null,
    scopeDescription: "توكيل عام لاتخاذ الإجراءات القانونية في النزاع العقاري المتعلق بملكية الشقة",
    documentUrl: undefined,
    isActive: true,
    createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10",
    linkedCasesCount: 0,
  },
];

const MOCK_CURRENT_USER = {
  _id: "u1", firstName: "محمد", lastName: "السيد",
  role: "firm_admin" as const,
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

// ─── HELPER FUNCTIONS ─────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function getPoaExpiryStatus(expiryDate: string | null, isActive: boolean): {
  label: string; color: "green" | "amber" | "red" | "neutral"; daysRemaining: number | null;
} {
  if (!isActive) return { label: "موقوف", color: "neutral", daysRemaining: null };
  if (!expiryDate) return { label: "نشط — غير محدد المدة", color: "green", daysRemaining: null };
  const days = Math.ceil((new Date(expiryDate).getTime() - NOW) / 86400000);
  if (days < 0) return { label: "منتهي الصلاحية", color: "red", daysRemaining: days };
  if (days <= 30) return { label: `ينتهي خلال ${days} يوم`, color: "amber", daysRemaining: days };
  return { label: "نشط", color: "green", daysRemaining: days };
}

function getClientInitials(fullNameAr: string): string {
  const parts = fullNameAr.trim().split(" ");
  return parts.length >= 2 ? `${parts[0]![0]}${parts[1]![0]}` : parts[0]![0] ?? "؟";
}

function maskNationalId(id: string): string {
  return id.replace(/(.{3})(.+)(.{4})/, "$1••••••$3");
}

// ─── MOCK RTK QUERY HOOKS ─────────────────────────────────────────────────────

interface PaginatedResponse<T> { data: T[]; total: number; page: number; limit: number; }

function useGetPoasQuery(
  params: { page: number; limit: number; search: string; poaType: string; clientId: string; governorateId: string; expiryStatus: string; isActive: string },
  options: { simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean }
): { data: PaginatedResponse<IPoa> | undefined; isLoading: boolean; isError: boolean; refetch: () => void } {
  const [state, setState] = React.useState<{ data: PaginatedResponse<IPoa> | undefined; isLoading: boolean; isError: boolean }>({
    data: undefined, isLoading: true, isError: false,
  });
  const refetchKey = JSON.stringify(params);
  const [refetchCount, setRefetchCount] = React.useState(0);

  React.useEffect(() => {
    if (options.simulateError) { setState({ data: undefined, isLoading: false, isError: true }); return; }
    setState({ data: undefined, isLoading: true, isError: false });
    const timer = setTimeout(() => {
      if (options.simulateLoading) return;
      if (options.simulateEmpty) {
        setState({ data: { data: [], total: 0, page: 1, limit: 25 }, isLoading: false, isError: false });
        return;
      }
      let filtered = [...MOCK_POAS];
      if (params.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(p =>
          p.poaNumber.toLowerCase().includes(q) ||
          p.client.fullNameAr.includes(params.search) ||
          p.notaryOffice.includes(params.search)
        );
      }
      if (params.poaType) filtered = filtered.filter(p => p.poaType === params.poaType);
      if (params.clientId) filtered = filtered.filter(p => p.client._id === params.clientId);
      if (params.governorateId) filtered = filtered.filter(p => p.governorate._id === params.governorateId);
      if (params.isActive === "true") filtered = filtered.filter(p => p.isActive);
      if (params.isActive === "false") filtered = filtered.filter(p => !p.isActive);
      if (params.expiryStatus) {
        filtered = filtered.filter(p => {
          const st = getPoaExpiryStatus(p.expiryDate, p.isActive);
          if (params.expiryStatus === "active") return st.color === "green" && p.expiryDate !== null;
          if (params.expiryStatus === "expiring_soon") return st.color === "amber";
          if (params.expiryStatus === "expired") return st.color === "red";
          if (params.expiryStatus === "no_expiry") return p.expiryDate === null;
          return true;
        });
      }
      const total = filtered.length;
      const start = (params.page - 1) * params.limit;
      const paged = filtered.slice(start, start + params.limit);
      setState({ data: { data: paged, total, page: params.page, limit: params.limit }, isLoading: false, isError: false });
    }, 1200);
    return () => clearTimeout(timer);
  }, [refetchKey, refetchCount, options.simulateLoading, options.simulateError, options.simulateEmpty]);

  return { ...state, refetch: () => setRefetchCount(c => c + 1) };
}

function useMutation<TArg>(name: string, delay = 1200): [(arg: TArg) => { unwrap: () => Promise<void> }, { isLoading: boolean }] {
  const [isLoading, setIsLoading] = React.useState(false);
  const mutate = useCallback((arg: TArg) => ({
    unwrap: () => new Promise<void>((resolve, reject) => {
      setIsLoading(true);
      setTimeout(() => { setIsLoading(false); resolve(); }, delay);
    }),
  }), [delay]);
  return [mutate, { isLoading }];
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

interface ToastItem { id: number; type: "success" | "error"; title: string; description?: string; }
const ToastContext = React.createContext<{ show: (t: Omit<ToastItem, "id">) => void }>({ show: () => {} });

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const show = useCallback((t: Omit<ToastItem, "id">) => {
    const id = Date.now();
    setToasts(prev => [...prev, { ...t, id }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), t.type === "success" ? 4000 : 6000);
  }, []);
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div style={{ position: "fixed", bottom: 24, left: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            background: t.type === "success" ? "#f0fdf4" : "#fef2f2",
            border: `1px solid ${t.type === "success" ? "#bbf7d0" : "#fecaca"}`,
            borderRadius: 10, padding: "12px 16px", minWidth: 280, maxWidth: 360,
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            animation: "slideIn 0.2s ease",
          }}>
            <div style={{ fontWeight: 600, color: t.type === "success" ? "#15803d" : "#b91c1c", fontSize: 14, marginBottom: t.description ? 4 : 0 }}>{t.title}</div>
            {t.description && <div style={{ color: t.type === "success" ? "#166534" : "#991b1b", fontSize: 13 }}>{t.description}</div>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
const useToast = () => React.useContext(ToastContext);

// ─── UI STATE REDUCER ─────────────────────────────────────────────────────────

const initialFilters = { search: "", poaType: "", clientId: "", governorateId: "", expiryStatus: "", isActive: "" };
const initialState: PoaUiState = {
  dialogMode: null, selectedPoaId: null,
  filters: initialFilters,
  pagination: { page: 1, limit: 5 },
};

function poaReducer(state: PoaUiState, action: PoaUiAction): PoaUiState {
  switch (action.type) {
    case "SET_FILTER": return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 } };
    case "CLEAR_FILTERS": return { ...state, filters: initialFilters, pagination: { ...state.pagination, page: 1 } };
    case "SET_PAGE": return { ...state, pagination: { ...state.pagination, page: action.payload } };
    case "OPEN_DIALOG": return { ...state, dialogMode: action.payload.mode, selectedPoaId: action.payload.id };
    case "CLOSE_DIALOG": return { ...state, dialogMode: null, selectedPoaId: null };
    default: return state;
  }
}

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function PoaTypeBadge({ type }: { type: PoaType }) {
  return type === "general"
    ? <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: "#fef3c7", color: "#92400e" }}>عام</span>
    : <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: "#dbeafe", color: "#1e40af" }}>خاص</span>;
}

function PoaNumberPill({ poaNumber, poaYear }: { poaNumber: string; poaYear: number }) {
  return (
    <code style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, background: "#fffbeb", border: "1px solid #fcd34d", padding: "2px 8px", borderRadius: 6, color: "#78350f", whiteSpace: "nowrap" }}>
      {poaNumber} / {poaYear}
    </code>
  );
}

function ClientRefCell({ client }: { client: IClientRef }) {
  const isCompany = client.clientType === "company";
  const initials = isCompany ? null : getClientInitials(client.fullNameAr);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: 36, height: 36, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: isCompany ? "#f3e8ff" : "#dbeafe", color: isCompany ? "#7e22ce" : "#1e40af" }}>
        {isCompany ? <Icons.Building2 size={16} /> : <span style={{ fontSize: 12, fontWeight: 700 }}>{initials}</span>}
      </div>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 500, color: "#111827" }}>{client.fullNameAr}</span>
          {isCompany
            ? <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 20, background: "#f3e8ff", color: "#7e22ce" }}>شركة</span>
            : <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 20, background: "#dbeafe", color: "#1e40af" }}>فرد</span>
          }
        </div>
        <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 1 }}>
          {isCompany ? client.companyName : client.nationalId ? maskNationalId(client.nationalId) : client.phone}
        </div>
      </div>
    </div>
  );
}

function PoaExpiryCell({ expiryDate, isActive }: { expiryDate: string | null; isActive: boolean }) {
  const st = getPoaExpiryStatus(expiryDate, isActive);
  const colorMap = {
    green: { text: "#15803d", bg: "#f0fdf4" },
    amber: { text: "#b45309", bg: "#fffbeb" },
    red: { text: "#b91c1c", bg: "#fef2f2" },
    neutral: { text: "#6b7280", bg: "#f9fafb" },
  };
  const c = colorMap[st.color];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
        {st.color === "amber" && <Icons.AlertTriangle size={14} className="" style={{ color: c.text }} />}
        {st.color === "red" && <Icons.XCircle size={14} className="" style={{ color: c.text }} />}
        {(st.color === "green" || st.color === "neutral") && (
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: c.text }} />
        )}
        <span style={{ fontSize: 12, fontWeight: st.color === "amber" ? 600 : 400, color: c.text }}>{st.label}</span>
      </div>
      {expiryDate && (
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#9ca3af" }}>{formatDate(expiryDate)}</span>
      )}
    </div>
  );
}

function ExpiryAlertBanner({ poas, onDismiss, onFilter }: { poas: IPoa[]; onDismiss: () => void; onFilter: () => void }) {
  const expiring = poas.filter(p => { const st = getPoaExpiryStatus(p.expiryDate, p.isActive); return st.color === "amber"; });
  if (!expiring.length) return null;
  return (
    <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: 12, padding: 16, marginBottom: 16, display: "flex", alignItems: "flex-start", gap: 12, position: "relative" }}>
      <Icons.AlertTriangle size={20} className="" style={{ color: "#d97706", flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#92400e", marginBottom: 6 }}>
          {expiring.length} توكيلات تنتهي صلاحيتها خلال ٣٠ يوماً
        </div>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {expiring.slice(0, 3).map(p => {
            const st = getPoaExpiryStatus(p.expiryDate, p.isActive);
            return (
              <li key={p._id} style={{ fontSize: 12, color: "#b45309", marginBottom: 2 }}>
                • {p.client.fullNameAr} — {p.poaNumber}/{p.poaYear} · {st.label}
              </li>
            );
          })}
          {expiring.length > 3 && (
            <li style={{ fontSize: 12, color: "#b45309", cursor: "pointer", textDecoration: "underline" }} onClick={onFilter}>
              و {expiring.length - 3} أخرى...
            </li>
          )}
        </ul>
      </div>
      <button onClick={onDismiss} style={{ position: "absolute", top: 12, left: 12, background: "none", border: "none", cursor: "pointer", color: "#d97706", padding: 2, borderRadius: 4 }}>
        <Icons.X size={16} />
      </button>
    </div>
  );
}

function SummaryPills({ poas, activeFilter, onFilter }: { poas: IPoa[]; activeFilter: string; onFilter: (f: string) => void }) {
  const total = poas.length;
  const general = poas.filter(p => p.poaType === "general").length;
  const special = poas.filter(p => p.poaType === "special").length;
  const expiringSoon = poas.filter(p => getPoaExpiryStatus(p.expiryDate, p.isActive).color === "amber").length;
  const expired = poas.filter(p => getPoaExpiryStatus(p.expiryDate, p.isActive).color === "red").length;

  const pills = [
    { key: "", label: `${total} توكيلات إجمالاً`, bg: "#f9fafb", text: "#374151", border: "#e5e7eb", activeBg: "#1f2937", activeText: "#fff" },
    { key: "general", label: `${general} توكيلات عامة`, bg: "#fffbeb", text: "#92400e", border: "#fcd34d", activeBg: "#f59e0b", activeText: "#fff" },
    { key: "special", label: `${special} توكيلات خاصة`, bg: "#eff6ff", text: "#1e40af", border: "#bfdbfe", activeBg: "#3b82f6", activeText: "#fff" },
    ...(expiringSoon > 0 ? [{ key: "expiring_soon", label: `${expiringSoon} تنتهي قريباً`, bg: "#fff7ed", text: "#c2410c", border: "#fed7aa", activeBg: "#f97316", activeText: "#fff" }] : []),
    ...(expired > 0 ? [{ key: "expired", label: `${expired} منتهية الصلاحية`, bg: "#fef2f2", text: "#b91c1c", border: "#fecaca", activeBg: "#ef4444", activeText: "#fff" }] : []),
  ];

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
      {pills.map(p => {
        const isActive = activeFilter === p.key;
        return (
          <button key={p.key} onClick={() => onFilter(p.key)} style={{
            padding: "5px 12px", borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: "pointer",
            border: `1px solid ${isActive ? "transparent" : p.border}`,
            background: isActive ? p.activeBg : p.bg, color: isActive ? p.activeText : p.text,
            display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s",
          }}>
            {isActive && <Icons.Check size={12} />}
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

function Select({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder: string }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} style={{
      height: 36, padding: "0 12px", borderRadius: 8, border: "1px solid #E4E2DC",
      background: "#fff", fontSize: 13, color: value ? "#111827" : "#9ca3af",
      cursor: "pointer", outline: "none", minWidth: 130,
    }}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function PoaFiltersRow({ filters, dispatch }: { filters: PoaUiState["filters"]; dispatch: React.Dispatch<PoaUiAction> }) {
  const hasAnyFilter = Object.values(filters).some(v => v !== "");
  return (
    <div style={{ background: "#fff", border: "1px solid #E4E2DC", borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
      <div style={{ position: "relative", flex: "1 1 200px" }}>
        <Icons.Search size={15} className="" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
        <input
          type="text" placeholder="بحث برقم التوكيل، الموكل، مكتب التوثيق..."
          value={filters.search}
          onChange={e => dispatch({ type: "SET_FILTER", payload: { search: e.target.value } })}
          style={{ width: "100%", height: 36, paddingRight: 34, paddingLeft: 12, borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 13, outline: "none", boxSizing: "border-box" }}
        />
      </div>
      <Select value={filters.poaType} onChange={v => dispatch({ type: "SET_FILTER", payload: { poaType: v } })} placeholder="النوع" options={[{ value: "general", label: "عام" }, { value: "special", label: "خاص" }]} />
      <Select value={filters.clientId} onChange={v => dispatch({ type: "SET_FILTER", payload: { clientId: v } })} placeholder="الموكل" options={MOCK_CLIENTS_REF.map(c => ({ value: c._id, label: c.fullNameAr }))} />
      <Select value={filters.governorateId} onChange={v => dispatch({ type: "SET_FILTER", payload: { governorateId: v } })} placeholder="المحافظة" options={MOCK_GOVERNORATES.map(g => ({ value: g._id, label: g.nameAr }))} />
      <Select value={filters.expiryStatus} onChange={v => dispatch({ type: "SET_FILTER", payload: { expiryStatus: v } })} placeholder="حالة الصلاحية" options={[{ value: "active", label: "نشط" }, { value: "expiring_soon", label: "ينتهي قريباً" }, { value: "expired", label: "منتهي الصلاحية" }, { value: "no_expiry", label: "بدون تاريخ انتهاء" }]} />
      <Select value={filters.isActive} onChange={v => dispatch({ type: "SET_FILTER", payload: { isActive: v } })} placeholder="الحالة" options={[{ value: "true", label: "نشط" }, { value: "false", label: "موقوف" }]} />
      {hasAnyFilter && (
        <button onClick={() => dispatch({ type: "CLEAR_FILTERS" })} style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8, border: "1px solid #E4E2DC", background: "#f9fafb", fontSize: 13, color: "#6b7280", cursor: "pointer" }}>
          <Icons.X size={13} /> مسح الفلاتر
        </button>
      )}
    </div>
  );
}

function DropdownMenu({ children, items }: { children: React.ReactNode; items: React.ReactNode[] }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div onClick={e => { e.stopPropagation(); setOpen(o => !o); }}>{children}</div>
      {open && (
        <div style={{ position: "absolute", left: 0, top: "100%", marginTop: 4, background: "#fff", border: "1px solid #E4E2DC", borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.10)", minWidth: 200, zIndex: 100, overflow: "hidden" }}>
          {items.map((item, i) => <div key={i} onClick={() => setOpen(false)}>{item}</div>)}
        </div>
      )}
    </div>
  );
}

function DropdownItem({ icon, label, danger, disabled, disabledTooltip, onClick }: { icon: React.ReactNode; label: string; danger?: boolean; disabled?: boolean; disabledTooltip?: string; onClick?: () => void }) {
  return (
    <div
      title={disabled ? disabledTooltip : undefined}
      onClick={disabled ? undefined : onClick}
      style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", fontSize: 13, color: disabled ? "#d1d5db" : danger ? "#b91c1c" : "#374151", cursor: disabled ? "not-allowed" : "pointer", transition: "background 0.1s" }}
      onMouseEnter={e => { if (!disabled) (e.currentTarget as HTMLElement).style.background = danger ? "#fef2f2" : "#f9fafb"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
}

function DropdownSeparator() {
  return <div style={{ height: 1, background: "#f3f4f6", margin: "4px 0" }} />;
}

function Btn({ onClick, variant = "primary", loading = false, disabled = false, children, style: extraStyle }: { onClick?: () => void; variant?: "primary" | "secondary" | "ghost" | "danger" | "gold"; loading?: boolean; disabled?: boolean; children: React.ReactNode; style?: React.CSSProperties }) {
  const styles: Record<string, React.CSSProperties> = {
    primary: { background: "#0F2544", color: "#fff" },
    secondary: { background: "#fff", color: "#0F2544", border: "1px solid #0F2544" },
    ghost: { background: "transparent", color: "#6b7280", border: "1px solid #E4E2DC" },
    danger: { background: "#b91c1c", color: "#fff" },
    gold: { background: "#C9A84C", color: "#fff" },
  };
  return (
    <button onClick={onClick} disabled={disabled || loading} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: disabled || loading ? "not-allowed" : "pointer", border: "none", opacity: disabled ? 0.6 : 1, transition: "all 0.15s", ...styles[variant], ...extraStyle }}>
      {loading && <Icons.Loader2 size={14} />}
      {children}
    </button>
  );
}

// ─── DIALOGS ──────────────────────────────────────────────────────────────────

function Modal({ open, onClose, children, maxWidth = 480 }: { open: boolean; onClose: () => void; children: React.ReactNode; maxWidth?: number }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth, boxShadow: "0 20px 60px rgba(0,0,0,0.15)", animation: "modalIn 0.2s ease" }}>
        {children}
      </div>
    </div>
  );
}

function PoaActionDialog({ mode, poa, onClose, onAction }: { mode: "deactivate" | "activate" | "delete" | null; poa: IPoa | null; onClose: () => void; onAction: () => void }) {
  const toast = useToast();
  const [deactivate, { isLoading: isDeactivating }] = useMutation<string>("deactivate");
  const [activate, { isLoading: isActivating }] = useMutation<string>("activate");
  const [deleteMut, { isLoading: isDeleting }] = useMutation<string>("delete");

  if (!mode || !poa) return null;
  const isLoading = isDeactivating || isActivating || isDeleting;
  const linkedCount = poa.linkedCasesCount ?? 0;

  const handleConfirm = async () => {
    try {
      if (mode === "deactivate") await deactivate(poa._id).unwrap();
      if (mode === "activate") await activate(poa._id).unwrap();
      if (mode === "delete") await deleteMut(poa._id).unwrap();
      const msgs = { deactivate: "تم إيقاف التوكيل بنجاح", activate: "تم تفعيل التوكيل بنجاح", delete: "تم حذف التوكيل نهائياً" };
      toast.show({ type: "success", title: msgs[mode] });
      onAction();
      onClose();
    } catch (error) {
      toast.show({ type: "error", title: "فشل الإجراء", description: "يرجى المحاولة مجدداً" });
    }
  };

  const headerStyles: Record<string, React.CSSProperties> = {
    deactivate: { background: "#fef2f2", borderBottom: "1px solid #fecaca" },
    activate: { background: "#f0fdf4", borderBottom: "1px solid #bbf7d0" },
    delete: { background: "#fef2f2", borderBottom: "1px solid #fecaca" },
  };
  const headerIcons: Record<string, React.ReactNode> = {
    deactivate: <Icons.ShieldOff size={22} className="" style={{ color: "#b91c1c" }} />,
    activate: <Icons.ShieldCheck size={22} className="" style={{ color: "#15803d" }} />,
    delete: <Icons.Trash2 size={22} className="" style={{ color: "#b91c1c" }} />,
  };
  const headerTitles: Record<string, string> = { deactivate: "إيقاف التوكيل", activate: "تفعيل التوكيل", delete: "حذف التوكيل نهائياً" };

  const cannotDelete = mode === "delete" && linkedCount > 0;

  return (
    <Modal open onClose={onClose} maxWidth={440}>
      <div style={{ ...headerStyles[mode], padding: "16px 20px", borderRadius: "14px 14px 0 0", display: "flex", alignItems: "center", gap: 10 }}>
        {headerIcons[mode]}
        <span style={{ fontSize: 16, fontWeight: 600, color: "#0F2544" }}>{headerTitles[mode]}</span>
      </div>
      <div style={{ padding: 20 }}>
        {mode === "deactivate" && (
          <>
            <p style={{ fontSize: 14, color: "#374151", marginBottom: 12 }}>
              هل تريد إيقاف توكيل <strong>{poa.poaNumber}/{poa.poaYear}</strong> للموكل <strong>{poa.client.fullNameAr}</strong>؟
            </p>
            {linkedCount > 0 && (
              <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: 8, padding: 12, fontSize: 12, color: "#92400e" }}>
                هذا التوكيل مرتبط بـ {linkedCount} قضية — ستظل القضايا نشطة بعد الإيقاف
              </div>
            )}
          </>
        )}
        {mode === "activate" && (
          <p style={{ fontSize: 14, color: "#374151" }}>
            هل تريد تفعيل توكيل <strong>{poa.poaNumber}/{poa.poaYear}</strong> للموكل <strong>{poa.client.fullNameAr}</strong>؟
          </p>
        )}
        {mode === "delete" && (
          <>
            {cannotDelete ? (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 12, fontSize: 13, color: "#b91c1c" }}>
                لا يمكن حذف التوكيل لأنه مرتبط بـ {linkedCount} قضية. افصل التوكيل عن القضايا أولاً.
              </div>
            ) : (
              <p style={{ fontSize: 14, color: "#374151" }}>
                سيتم حذف هذا التوكيل نهائياً. لا يمكن التراجع عن هذا الإجراء.
              </p>
            )}
          </>
        )}
      </div>
      <div style={{ padding: "12px 20px", borderTop: "1px solid #f3f4f6", display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
        {!cannotDelete && (
          <Btn variant={mode === "activate" ? "primary" : "danger"} loading={isLoading} onClick={handleConfirm}>
            {mode === "deactivate" && "إيقاف التوكيل"}
            {mode === "activate" && "تفعيل"}
            {mode === "delete" && "حذف نهائياً"}
          </Btn>
        )}
        {cannotDelete && <Btn variant="ghost" onClick={onClose}>إغلاق</Btn>}
      </div>
    </Modal>
  );
}

function DocumentUploadDialog({ poaId, onClose, onSuccess }: { poaId: string; onClose: () => void; onSuccess: () => void }) {
  const toast = useToast();
  const [file, setFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const handleFile = (f: File) => {
    if (f.type !== "application/pdf") { toast.show({ type: "error", title: "نوع الملف غير مدعوم", description: "يُقبل ملفات PDF فقط" }); return; }
    if (f.size > 10 * 1024 * 1024) { toast.show({ type: "error", title: "الملف كبير جداً", description: "الحد الأقصى ١٠ ميجابايت" }); return; }
    setFile(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    await new Promise(r => setTimeout(r, 2000));
    setUploading(false);
    toast.show({ type: "success", title: "تم رفع المستند بنجاح" });
    onSuccess();
    onClose();
  };

  return (
    <Modal open onClose={onClose} maxWidth={460}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid #f3f4f6", display: "flex", alignItems: "center", gap: 10 }}>
        <Icons.FileUp size={20} className="" style={{ color: "#0F2544" }} />
        <span style={{ fontSize: 16, fontWeight: 600, color: "#0F2544" }}>رفع مستند التوكيل</span>
      </div>
      <div style={{ padding: 20 }}>
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
          style={{ border: `2px dashed ${dragging ? "#C9A84C" : "#E4E2DC"}`, borderRadius: 12, padding: 32, textAlign: "center", background: dragging ? "#fffbeb" : "#fafaf9", transition: "all 0.15s", cursor: "pointer" }}
          onClick={() => document.getElementById("poa-file-input")?.click()}
        >
          <input id="poa-file-input" type="file" accept=".pdf" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {!file ? (
            <>
              <Icons.Upload size={32} className="" style={{ color: "#9ca3af", margin: "0 auto 12px" }} />
              <p style={{ fontSize: 14, fontWeight: 500, color: "#374151", marginBottom: 4 }}>اسحب وأفلت ملف PDF هنا</p>
              <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 8 }}>أو تصفح الملفات</p>
              <p style={{ fontSize: 11, color: "#9ca3af" }}>PDF فقط · الحد الأقصى: ١٠ ميجابايت</p>
            </>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <Icons.FileText size={28} className="" style={{ color: "#dc2626" }} />
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>{file.name}</p>
                <p style={{ fontSize: 12, color: "#9ca3af" }}>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button onClick={e => { e.stopPropagation(); setFile(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 4, borderRadius: 4, marginRight: "auto" }}>
                <Icons.X size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div style={{ padding: "12px 20px", borderTop: "1px solid #f3f4f6", display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
        <Btn variant="primary" loading={uploading} disabled={!file} onClick={handleUpload}>رفع المستند</Btn>
      </div>
    </Modal>
  );
}

// ─── TABLE SKELETON ───────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} style={{ height: 56, background: "#f3f4f6", borderRadius: 8, marginBottom: 8, animation: "pulse 1.5s ease-in-out infinite" }} />
      ))}
    </div>
  );
}

function EmptyState({ icon, title, description, action }: { icon: React.ReactNode; title: string; description: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 24px", textAlign: "center" }}>
      <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, color: "#9ca3af" }}>
        {icon}
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 600, color: "#374151", marginBottom: 8 }}>{title}</h3>
      <p style={{ fontSize: 13, color: "#6b7280", maxWidth: 280, marginBottom: action ? 24 : 0 }}>{description}</p>
      {action && <Btn variant="primary" onClick={action.onClick}><Icons.Plus size={14} />{action.label}</Btn>}
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

const navGroups = [
  { label: "الرئيسية", items: [{ icon: <Icons.LayoutDashboard size={16} />, label: "لوحة التحكم", id: "dashboard" }] },
  { label: "إدارة القضايا", items: [
    { icon: <Icons.Users size={16} />, label: "العملاء", id: "clients" },
    { icon: <Icons.ScrollText size={16} />, label: "التوكيلات", id: "poa" },
    { icon: <Icons.Briefcase size={16} />, label: "القضايا", id: "cases" },
    { icon: <Icons.CalendarDays size={16} />, label: "الجلسات", id: "sessions" },
  ]},
  { label: "التشغيل", items: [
    { icon: <Icons.CheckSquare size={16} />, label: "المهام", id: "tasks" },
    { icon: <Icons.Wallet size={16} />, label: "المالية", id: "finance" },
  ]},
  { label: "الإعدادات", items: [{ icon: <Icons.Settings2 size={16} />, label: "إعدادات المكتب", id: "settings" }] },
];

function Sidebar({ activeNav }: { activeNav: string }) {
  return (
    <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 260, background: "#0F2544", display: "flex", flexDirection: "column", zIndex: 200 }}>
      {/* Logo */}
      <div style={{ padding: "20px 16px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icons.ScrollText size={20} className="" style={{ color: "#C9A84C" }} />
          </div>
          <div>
            <div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{MOCK_CURRENT_USER.tenant.firmNameAr}</div>
            <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>{MOCK_CURRENT_USER.tenant.firmName}</div>
          </div>
        </div>
        <div style={{ height: 1, background: "rgba(255,255,255,0.08)" }} />
      </div>
      {/* Nav */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 8px" }}>
        {navGroups.map(group => (
          <div key={group.label} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 10, fontWeight: 500, color: "rgba(255,255,255,0.25)", letterSpacing: "0.1em", textTransform: "uppercase", padding: "0 8px", marginBottom: 4 }}>{group.label}</div>
            {group.items.map(item => {
              const isActive = item.id === activeNav;
              return (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 8, marginBottom: 2, cursor: "pointer", background: isActive ? "rgba(255,255,255,0.1)" : "transparent", color: isActive ? "#C9A84C" : "rgba(255,255,255,0.55)", transition: "all 0.15s", fontSize: 13, fontWeight: 500 }}>
                  {item.icon}
                  {item.label}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {/* Bottom user */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(201,168,76,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#C9A84C" }}>
            {MOCK_CURRENT_USER.firstName[0]}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: "#fff", fontSize: 13, fontWeight: 500 }}>{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</div>
            <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>مدير المكتب</div>
          </div>
          <button style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.4)", padding: 4 }}>
            <Icons.LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 260, height: 56, background: "#fff", borderBottom: "1px solid #E4E2DC", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", zIndex: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#6b7280" }}>
        <span>الرئيسية</span>
        <span style={{ color: "#9ca3af" }}>‹</span>
        <span style={{ color: "#0F2544", fontWeight: 500 }}>التوكيلات</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ position: "relative" }}>
          <Icons.Search size={15} className="" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
          <input placeholder="بحث شامل..." style={{ height: 32, paddingRight: 32, paddingLeft: 12, borderRadius: 8, border: "1px solid #E4E2DC", fontSize: 12, width: 200, outline: "none" }} />
        </div>
        <div style={{ position: "relative" }}>
          <Icons.Bell size={18} className="" style={{ color: "#6b7280", cursor: "pointer" }} />
          <div style={{ position: "absolute", top: -4, right: -4, width: 14, height: 14, borderRadius: "50%", background: "#b91c1c", border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 8, color: "#fff", fontWeight: 700 }}>٣</span>
          </div>
        </div>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#0F2544", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#C9A84C", cursor: "pointer" }}>م</div>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

function PoaListPage() {
  const toast = useToast();
  const [uiState, dispatch] = useReducer(poaReducer, initialState);
  const [devControls, setDevControls] = useState<DevControls>({ simulateLoading: false, simulateError: false, simulateEmpty: false, showExpiryBanner: true });
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [devPanelOpen, setDevPanelOpen] = useState(false);
  const [localPoas, setLocalPoas] = useState(MOCK_POAS);

  const { data, isLoading, isError, refetch } = useGetPoasQuery(
    { ...uiState.filters, ...uiState.pagination },
    devControls
  );

  const selectedPoa = useMemo(() => localPoas.find(p => p._id === uiState.selectedPoaId) ?? null, [localPoas, uiState.selectedPoaId]);

  const showBanner = devControls.showExpiryBanner && !bannerDismissed;

  const totalPages = data ? Math.ceil(data.total / uiState.pagination.limit) : 1;

  const getRowStyle = (poa: IPoa): React.CSSProperties => {
    const st = getPoaExpiryStatus(poa.expiryDate, poa.isActive);
    const base: React.CSSProperties = { opacity: poa.isActive ? 1 : 0.6 };
    if (st.color === "red") return { ...base, background: "rgba(254,226,226,0.3)" };
    if (st.color === "amber") return { ...base, background: "rgba(255,251,235,0.5)" };
    return base;
  };

  return (
    <div dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif", background: "#F8F7F4", minHeight: "100vh" }}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @keyframes slideIn { from{transform:translateX(-20px);opacity:0} to{transform:none;opacity:1} }
        @keyframes modalIn { from{transform:scale(0.95);opacity:0} to{transform:scale(1);opacity:1} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input,select,button { font-family: inherit; }
      `}</style>

      <Sidebar activeNav="poa" />
      <TopBar />

      {/* MAIN CONTENT */}
      <div style={{ marginRight: 260, marginTop: 56, padding: "24px 32px", minHeight: "calc(100vh - 56px)" }}>

        {/* PAGE HEADER */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0F2544", marginBottom: 4 }}>التوكيلات</h1>
            <p style={{ fontSize: 13, color: "#6b7280" }}>إدارة توكيلات موكلي المكتب</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Btn variant="ghost" onClick={() => toast.show({ type: "success", title: "جاري تحضير ملف التصدير..." })}>
              <Icons.Download size={14} /> تصدير
            </Btn>
            <Btn variant="primary" onClick={() => toast.show({ type: "success", title: "الانتقال إلى /poa/new" })}>
              <Icons.Plus size={14} /> إضافة توكيل
            </Btn>
          </div>
        </div>

        {/* EXPIRY BANNER */}
        {showBanner && (
          <ExpiryAlertBanner
            poas={localPoas}
            onDismiss={() => setBannerDismissed(true)}
            onFilter={() => { dispatch({ type: "SET_FILTER", payload: { expiryStatus: "expiring_soon" } }); setBannerDismissed(true); }}
          />
        )}

        {/* SUMMARY PILLS */}
        <SummaryPills
          poas={localPoas}
          activeFilter={uiState.filters.expiryStatus || uiState.filters.poaType || ""}
          onFilter={key => {
            if (!key) { dispatch({ type: "CLEAR_FILTERS" }); return; }
            if (key === "general" || key === "special") dispatch({ type: "SET_FILTER", payload: { poaType: key } });
            else dispatch({ type: "SET_FILTER", payload: { expiryStatus: key } });
          }}
        />

        {/* FILTERS */}
        <PoaFiltersRow filters={uiState.filters} dispatch={dispatch} />

        {/* TABLE CARD */}
        <div style={{ background: "#fff", border: "1px solid #E4E2DC", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.04)", overflow: "hidden" }}>
          {isLoading ? (
            <div style={{ padding: 16 }}><TableSkeleton /></div>
          ) : isError ? (
            <EmptyState icon={<Icons.AlertTriangle size={28} />} title="تعذّر تحميل التوكيلات" description="حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً." action={{ label: "إعادة المحاولة", onClick: refetch }} />
          ) : !data || data.data.length === 0 ? (
            <EmptyState icon={<Icons.ScrollText size={28} />} title="لا توجد توكيلات بعد" description="ابدأ بإضافة أول توكيل لإدارة تفويضات موكليك." action={{ label: "إضافة توكيل", onClick: () => toast.show({ type: "success", title: "الانتقال إلى /poa/new" }) }} />
          ) : (
            <>
              {/* Table Header */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1.2fr 100px 140px 90px 80px 48px", gap: 0, padding: "10px 16px", background: "#f9fafb", borderBottom: "1px solid #E4E2DC" }}>
                {["رقم التوكيل", "الموكل", "مكتب التوثيق", "تاريخ الإصدار", "الصلاحية", "القضايا", "المستند", ""].map((h, i) => (
                  <div key={i} style={{ fontSize: 11, fontWeight: 500, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</div>
                ))}
              </div>

              {/* Table Rows */}
              {data.data.map(poa => (
                <div
                  key={poa._id}
                  onClick={() => toast.show({ type: "success", title: `عرض تفاصيل التوكيل /poa/${poa._id}` })}
                  style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1.2fr 100px 140px 90px 80px 48px", gap: 0, padding: "12px 16px", borderBottom: "1px solid rgba(228,226,220,0.6)", cursor: "pointer", transition: "background 0.1s", alignItems: "center", ...getRowStyle(poa) }}
                  onMouseEnter={e => { if (!getRowStyle(poa).background) (e.currentTarget as HTMLElement).style.background = "rgba(249,250,251,0.8)"; }}
                  onMouseLeave={e => { const s = getRowStyle(poa); (e.currentTarget as HTMLElement).style.background = s.background as string ?? ""; }}
                >
                  {/* POA Number */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <PoaNumberPill poaNumber={poa.poaNumber} poaYear={poa.poaYear} />
                    <PoaTypeBadge type={poa.poaType} />
                  </div>

                  {/* Client */}
                  <ClientRefCell client={poa.client} />

                  {/* Notary Office */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>{poa.notaryOffice}</div>
                    <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{poa.notaryOfficeCity} — {poa.governorate.nameAr}</div>
                  </div>

                  {/* Issue Date */}
                  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#6b7280" }}>{formatDate(poa.issueDate)}</div>

                  {/* Expiry */}
                  <PoaExpiryCell expiryDate={poa.expiryDate} isActive={poa.isActive} />

                  {/* Linked Cases */}
                  <div>
                    {(poa.linkedCasesCount ?? 0) > 0 ? (
                      <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 20, background: "rgba(15,37,68,0.08)", color: "#0F2544" }}>
                        {poa.linkedCasesCount} قضايا
                      </span>
                    ) : (
                      <span style={{ color: "#d1d5db", fontSize: 14 }}>—</span>
                    )}
                  </div>

                  {/* Document */}
                  <div>
                    {poa.documentUrl ? (
                      <button onClick={e => { e.stopPropagation(); window.open(poa.documentUrl, "_blank"); }} style={{ display: "flex", alignItems: "center", gap: 4, background: "none", border: "none", cursor: "pointer", color: "#2563eb", fontSize: 12 }}>
                        <Icons.FileText size={16} /> عرض
                      </button>
                    ) : (
                      <span style={{ fontSize: 11, color: "#9ca3af" }}>لا يوجد</span>
                    )}
                  </div>

                  {/* Actions */}
                  <div onClick={e => e.stopPropagation()}>
                    <DropdownMenu
                      items={[
                        <DropdownItem icon={<Icons.Eye size={14} />} label="عرض التفاصيل" onClick={() => toast.show({ type: "success", title: `عرض /poa/${poa._id}` })} />,
                        <DropdownItem icon={<Icons.Pencil size={14} />} label="تعديل" onClick={() => toast.show({ type: "success", title: `تعديل /poa/${poa._id}/edit` })} />,
                        <DropdownItem icon={<Icons.FileUp size={14} />} label={poa.documentUrl ? "استبدال المستند" : "رفع مستند"} onClick={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "upload", id: poa._id } })} />,
                        <DropdownSeparator />,
                        poa.isActive
                          ? <DropdownItem icon={<Icons.ShieldOff size={14} />} label="إيقاف" danger onClick={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "deactivate", id: poa._id } })} />
                          : <DropdownItem icon={<Icons.ShieldCheck size={14} />} label="تفعيل" onClick={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "activate", id: poa._id } })} />,
                        <DropdownSeparator />,
                        <DropdownItem icon={<Icons.Trash2 size={14} />} label="حذف" danger disabled={(poa.linkedCasesCount ?? 0) > 0} disabledTooltip="لا يمكن حذف التوكيل المرتبط بقضايا" onClick={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "delete", id: poa._id } })} />,
                      ]}
                    >
                      <button style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid #E4E2DC", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#6b7280" }}>
                        <Icons.MoreHorizontal size={15} />
                      </button>
                    </DropdownMenu>
                  </div>
                </div>
              ))}

              {/* Footer */}
              <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #f3f4f6" }}>
                <span style={{ fontSize: 13, color: "#6b7280" }}>عرض {data.data.length} من أصل {data.total} توكيلات</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button disabled={uiState.pagination.page <= 1} onClick={() => dispatch({ type: "SET_PAGE", payload: uiState.pagination.page - 1 })} style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid #E4E2DC", background: uiState.pagination.page <= 1 ? "#f9fafb" : "#fff", cursor: uiState.pagination.page <= 1 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280" }}>
                    <Icons.ChevronRight size={14} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <button key={p} onClick={() => dispatch({ type: "SET_PAGE", payload: p })} style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid", borderColor: p === uiState.pagination.page ? "#0F2544" : "#E4E2DC", background: p === uiState.pagination.page ? "#0F2544" : "#fff", color: p === uiState.pagination.page ? "#fff" : "#374151", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>{p}</button>
                  ))}
                  <button disabled={uiState.pagination.page >= totalPages} onClick={() => dispatch({ type: "SET_PAGE", payload: uiState.pagination.page + 1 })} style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid #E4E2DC", background: uiState.pagination.page >= totalPages ? "#f9fafb" : "#fff", cursor: uiState.pagination.page >= totalPages ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280" }}>
                    <Icons.ChevronLeft size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* DIALOGS */}
      {(uiState.dialogMode === "deactivate" || uiState.dialogMode === "activate" || uiState.dialogMode === "delete") && (
        <PoaActionDialog
          mode={uiState.dialogMode}
          poa={selectedPoa}
          onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
          onAction={refetch}
        />
      )}
      {uiState.dialogMode === "upload" && uiState.selectedPoaId && (
        <DocumentUploadDialog
          poaId={uiState.selectedPoaId}
          onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
          onSuccess={refetch}
        />
      )}

      {/* DEV CONTROLS */}
      <div style={{ position: "fixed", bottom: 16, right: 16, zIndex: 2000 }}>
        <button onClick={() => setDevPanelOpen(o => !o)} style={{ background: "#0F2544", color: "#C9A84C", border: "none", borderRadius: 10, padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
          🛠 Dev Controls
        </button>
        {devPanelOpen && (
          <div style={{ position: "absolute", bottom: 44, right: 0, background: "#0F2544", borderRadius: 12, padding: 16, minWidth: 220, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#C9A84C", marginBottom: 12, letterSpacing: "0.05em" }}>SIMULATION CONTROLS</div>
            {[
              { key: "simulateLoading", label: "Loading State" },
              { key: "simulateError", label: "Error State" },
              { key: "simulateEmpty", label: "Empty State" },
              { key: "showExpiryBanner", label: "Expiry Banner" },
            ].map(({ key, label }) => (
              <label key={key} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", marginBottom: 10 }}>
                <div
                  onClick={() => setDevControls(c => ({ ...c, [key]: !c[key as keyof DevControls] }))}
                  style={{ width: 36, height: 20, borderRadius: 10, background: devControls[key as keyof DevControls] ? "#C9A84C" : "rgba(255,255,255,0.2)", position: "relative", transition: "background 0.2s", cursor: "pointer" }}
                >
                  <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 2, left: devControls[key as keyof DevControls] ? 18 : 2, transition: "left 0.2s" }} />
                </div>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.8)" }}>{label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <PoaListPage />
    </ToastProvider>
  );
}
