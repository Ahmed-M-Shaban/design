"use client";

import React, { useReducer, useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, Plus, Download,
  MoreHorizontal, Eye, Pencil, Archive, XCircle, Trash2,
  ChevronDown, X, AlertTriangle, Loader2, Check, Building2, LogOut,
} from "lucide-react";

// ─── TYPES ────────────────────────────────────────────────────────────────────

export type CaseStatus = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
export type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";

export interface IUserRef { _id: string; firstName: string; lastName: string; }
export interface IClientRef {
  _id: string; fullNameAr: string; fullNameEn?: string;
  clientType: "individual" | "company"; companyName?: string; phone: string;
}
export interface ICourtRef { _id: string; nameAr: string; courtType: string; }
export interface IDepartmentRef { _id: string; nameAr: string; specialization: string; }
export interface IPoaRef { _id: string; poaNumber: string; poaYear: number; poaType: "general" | "special"; }

export interface ICase {
  _id: string; tenant: string;
  internalFileNumber: string; courtCaseNumber?: string; caseYear?: number;
  litigationDegree: LitigationDegree;
  court: ICourtRef; department?: IDepartmentRef;
  caseSubject: string; caseType?: string; status: CaseStatus;
  client: IClientRef; poa?: IPoaRef | null;
  opponentName?: string; opponentLawyer?: string; opponentAddress?: string;
  responsibleLawyer: IUserRef; assignedLawyers: IUserRef[];
  filingDate?: string; closedAt?: string | null;
  totalFees: number; totalPaid: number; totalExpenses: number;
  description?: string; notes?: string;
  documents: { name: string; url: string; uploadedBy: IUserRef; uploadedAt: string; }[];
  createdBy: IUserRef; createdAt: string; updatedAt: string;
}

interface PaginatedResponse<T> { data: T[]; total: number; page: number; limit: number; }

interface CasesQueryParams {
  page: number; limit: number; search: string;
  status: string; litigationDegree: string;
  courtId: string; lawyerId: string; clientId: string;
  dateFrom: string; dateTo: string;
}

type DialogMode = "close" | "archive" | "delete" | null;

interface CasesUiState {
  dialogMode: DialogMode;
  selectedCaseId: string | null;
  activePill: string;
  showAdvancedFilters: boolean;
  filters: {
    search: string; status: string; litigationDegree: string;
    courtId: string; lawyerId: string; clientId: string;
    dateFrom: string; dateTo: string;
  };
  pagination: { page: number; limit: number; };
}

type CasesUiAction =
  | { type: "SET_FILTER"; payload: Partial<CasesUiState["filters"]> }
  | { type: "CLEAR_FILTERS" }
  | { type: "SET_PAGE"; payload: number }
  | { type: "SET_PILL"; payload: string }
  | { type: "TOGGLE_ADVANCED" }
  | { type: "OPEN_DIALOG"; payload: { mode: DialogMode; id: string } }
  | { type: "CLOSE_DIALOG" };

interface DevControls {
  simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean;
}

// ─── MOCK DATA ─────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];
const MOCK_COURTS: ICourtRef[] = [
  { _id: "ct1", nameAr: "محكمة القاهرة الابتدائية",        courtType: "ابتدائي" },
  { _id: "ct2", nameAr: "محكمة استئناف القاهرة",           courtType: "استئناف" },
  { _id: "ct3", nameAr: "محكمة القاهرة التجارية",          courtType: "تجاري"   },
  { _id: "ct4", nameAr: "محكمة الجيزة الابتدائية",         courtType: "ابتدائي" },
  { _id: "ct5", nameAr: "محكمة العمال بالقاهرة",           courtType: "عمالي"   },
  { _id: "ct6", nameAr: "محكمة القاهرة الجزئية — المعادي", courtType: "جزئي"   },
  { _id: "ct7", nameAr: "محكمة النقض",                     courtType: "نقض"     },
];
const MOCK_CLIENTS_REF: IClientRef[] = [
  { _id: "cl1", fullNameAr: "أحمد منصور كمال",                clientType: "individual", phone: "+201012345678" },
  { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير",    clientType: "company",    phone: "+20222345678", companyName: "شركة النيل" },
  { _id: "cl3", fullNameAr: "سارة علي محمود",                 clientType: "individual", phone: "+201234567890" },
  { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر",              clientType: "individual", phone: "+201567890123" },
  { _id: "cl5", fullNameAr: "مجموعة الفجر للاستثمار العقاري", clientType: "company",    phone: "+20333456789", companyName: "مجموعة الفجر" },
];

const INITIAL_MOCK_CASES: ICase[] = [
  { _id: "c1", tenant: "t1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseYear: 2025, litigationDegree: "ابتدائي", court: MOCK_COURTS[2]!, department: { _id: "d2", nameAr: "الدائرة التجارية الثالثة", specialization: "تجاري" }, caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", status: "active", client: MOCK_CLIENTS_REF[1]!, poa: { _id: "poa1", poaNumber: "و/٤٥٢١", poaYear: 2024, poaType: "general" }, opponentName: "شركة الأمل للمقاولات", opponentLawyer: "أ/ محمود عبد الله", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!], filingDate: "2025-01-08", closedAt: null, totalFees: 15000, totalPaid: 8000, totalExpenses: 1200, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-03-15" },
  { _id: "c2", tenant: "t1", internalFileNumber: "MLF-2025-031", courtCaseNumber: "٧٨٩/٢٠٢٥",  caseYear: 2025, litigationDegree: "ابتدائي", court: MOCK_COURTS[0]!, department: { _id: "d1", nameAr: "الدائرة المدنية الأولى",    specialization: "مدني"  }, caseSubject: "دعوى إخلاء مسكن لعدم سداد الإيجار",       caseType: "مدني",          status: "adjourned", client: MOCK_CLIENTS_REF[0]!, poa: { _id: "poa3", poaNumber: "ت/١١٠٢", poaYear: 2024, poaType: "special" }, opponentName: "سعيد محمد عوض",      responsibleLawyer: MOCK_LAWYERS[1]!, assignedLawyers: [MOCK_LAWYERS[1]!],                       filingDate: "2025-01-20", closedAt: null,         totalFees: 6000,  totalPaid: 6000,  totalExpenses: 400,  documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-20", updatedAt: "2025-02-28" },
  { _id: "c3", tenant: "t1", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseYear: 2024, litigationDegree: "استئناف", court: MOCK_COURTS[1]!, department: { _id: "d1", nameAr: "الدائرة المدنية الأولى",    specialization: "مدني"  }, caseSubject: "استئناف حكم ابتدائي — دعوى استرداد أموال", caseType: "تجاري",         status: "won",      client: MOCK_CLIENTS_REF[1]!, poa: { _id: "poa1", poaNumber: "و/٤٥٢١", poaYear: 2024, poaType: "general" }, opponentName: "شركة البناء الحديث",  responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!],                       filingDate: "2024-06-15", closedAt: "2024-12-20", totalFees: 22000, totalPaid: 22000, totalExpenses: 2800, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-06-15", updatedAt: "2024-12-20" },
  { _id: "c4", tenant: "t1", internalFileNumber: "MLF-2024-055", caseYear: 2024,                  litigationDegree: "ابتدائي", court: MOCK_COURTS[0]!, department: { _id: "d3", nameAr: "دائرة الأحوال الشخصية",  specialization: "أحوال" }, caseSubject: "قضية طلاق وحضانة أطفال",                   caseType: "أحوال شخصية",   status: "settled",  client: MOCK_CLIENTS_REF[2]!, poa: null,                                                                              opponentName: "محمود فريد سالم",     responsibleLawyer: MOCK_LAWYERS[2]!, assignedLawyers: [MOCK_LAWYERS[2]!],                       filingDate: "2024-03-10", closedAt: "2024-11-05", totalFees: 8500,  totalPaid: 8500,  totalExpenses: 600,  documents: [], createdBy: MOCK_LAWYERS[2]!, createdAt: "2024-03-10", updatedAt: "2024-11-05" },
  { _id: "c5", tenant: "t1", internalFileNumber: "MLF-2024-031", caseYear: 2024,                  litigationDegree: "ابتدائي", court: MOCK_COURTS[4]!,                                                                                                                                      caseSubject: "نزاع عمالي — فصل تعسفي وحرمان من مكافأة", caseType: "عمالي",         status: "won",      client: MOCK_CLIENTS_REF[1]!,                                                                          opponentName: "شركة الخليج للتصنيع", responsibleLawyer: MOCK_LAWYERS[1]!, assignedLawyers: [MOCK_LAWYERS[1]!],                       filingDate: "2024-02-10", closedAt: "2024-09-30", totalFees: 8000,  totalPaid: 8000,  totalExpenses: 500,  documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-02-10", updatedAt: "2024-09-30" },
  { _id: "c6", tenant: "t1", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥",   caseYear: 2025, litigationDegree: "جزئي",   court: MOCK_COURTS[5]!,                                                                                                                      caseSubject: "مطالبة بدين — شيك مرتجع",                  caseType: "جنائي",         status: "active",   client: MOCK_CLIENTS_REF[3]!, poa: { _id: "poa3", poaNumber: "ت/١١٠٢", poaYear: 2024, poaType: "special" }, opponentName: "كريم أنور حسين",      responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!],                       filingDate: "2025-02-20", closedAt: null,         totalFees: 4500,  totalPaid: 0,     totalExpenses: 0,    documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-20", updatedAt: "2025-03-01" },
  { _id: "c7", tenant: "t1", internalFileNumber: "MLF-2023-008", caseYear: 2023,                  litigationDegree: "نقض",    court: MOCK_COURTS[6]!,                                                                                                                                      caseSubject: "طعن بالنقض على حكم استئنافي — نزاع عقاري", caseType: "عقاري",         status: "lost",     client: MOCK_CLIENTS_REF[4]!,                                                                          opponentName: "مصطفى سمير الدين",    responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!],  filingDate: "2023-05-01", closedAt: "2024-01-15", totalFees: 35000, totalPaid: 35000, totalExpenses: 5200, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2023-05-01", updatedAt: "2024-01-15" },
  { _id: "c8", tenant: "t1", internalFileNumber: "MLF-2022-044", caseYear: 2022,                  litigationDegree: "ابتدائي", court: MOCK_COURTS[3]!,                                                                                                                                     caseSubject: "نزاع ميراث — قسمة تركة",                   caseType: "أحوال شخصية",   status: "archived", client: MOCK_CLIENTS_REF[0]!,                                                                          responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [],                                         filingDate: "2022-08-15", closedAt: "2023-06-20", totalFees: 12000, totalPaid: 12000, totalExpenses: 1100, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2022-08-15", updatedAt: "2023-06-20" },
];

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(amount);
}

function getStatusConfig(status: CaseStatus): { label: string; cls: string } {
  const map: Record<CaseStatus, { label: string; cls: string }> = {
    active:   { label: "نشطة",   cls: "bg-green-100 text-green-800"    },
    adjourned:{ label: "مؤجلة",  cls: "bg-blue-100 text-blue-800"      },
    closed:   { label: "مغلقة",  cls: "bg-neutral-100 text-neutral-600" },
    won:      { label: "كسب",    cls: "bg-green-100 text-green-800"    },
    lost:     { label: "خسارة",  cls: "bg-red-100 text-red-800"        },
    settled:  { label: "تسوية",  cls: "bg-purple-100 text-purple-800"  },
    archived: { label: "مؤرشفة", cls: "bg-neutral-100 text-neutral-400" },
  };
  return map[status];
}

function getDegreeConfig(degree: LitigationDegree): { label: string; cls: string } {
  const map: Record<LitigationDegree, { label: string; cls: string }> = {
    "جزئي":   { label: "جزئي",    cls: "bg-sky-100 text-sky-800"        },
    "ابتدائي":{ label: "ابتدائي", cls: "bg-blue-100 text-blue-800"      },
    "استئناف":{ label: "استئناف", cls: "bg-indigo-100 text-indigo-800"  },
    "نقض":    { label: "نقض",     cls: "bg-violet-100 text-violet-800"  },
  };
  return map[degree];
}

function clientInitials(c: IClientRef): string {
  if (c.clientType === "company") return "ش";
  const parts = c.fullNameAr.split(" ");
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
}

function lawyerInitials(u: IUserRef): string {
  return (u.firstName[0] ?? "") + (u.lastName[0] ?? "");
}

// ─── MOCK RTK QUERY HOOKS (replace with real imports in project) ───────────────

function useGetCasesQuery(params: CasesQueryParams): {
  data: PaginatedResponse<ICase> | undefined;
  isLoading: boolean; isError: boolean; refetch: () => void;
} {
  const [state, setState] = React.useState<{
    data: PaginatedResponse<ICase> | undefined; isLoading: boolean; isError: boolean;
  }>({ data: undefined, isLoading: true, isError: false });

  const paramsKey = JSON.stringify(params);
  React.useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    const timer = setTimeout(() => {
      setState({
        data: { data: INITIAL_MOCK_CASES, total: INITIAL_MOCK_CASES.length, page: 1, limit: 25 },
        isLoading: false, isError: false,
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [paramsKey]);
  return { ...state, refetch: () => {} };
}

type MutationTuple<TArg, TResult> = [
  (arg: TArg) => { unwrap: () => Promise<TResult> },
  { isLoading: boolean }
];

function useCloseCaseMutation(): MutationTuple<{ id: string; outcome: CaseStatus; notes?: string }, ICase> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [(arg) => ({ unwrap: () => { setIsLoading(true); return new Promise((res) => setTimeout(() => { setIsLoading(false); res({ _id: arg.id } as ICase); }, 900)); } }), { isLoading }];
}
function useArchiveCaseMutation(): MutationTuple<string, ICase> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [(id) => ({ unwrap: () => { setIsLoading(true); return new Promise((res) => setTimeout(() => { setIsLoading(false); res({ _id: id } as ICase); }, 900)); } }), { isLoading }];
}
function useDeleteCaseMutation(): MutationTuple<string, void> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [(id) => ({ unwrap: () => { setIsLoading(true); return new Promise((res) => setTimeout(() => { setIsLoading(false); res(); }, 900)); } }), { isLoading }];
}

// ─── REDUCER ───────────────────────────────────────────────────────────────────

const initialUiState: CasesUiState = {
  dialogMode: null, selectedCaseId: null, activePill: "", showAdvancedFilters: false,
  filters: { search: "", status: "", litigationDegree: "", courtId: "", lawyerId: "", clientId: "", dateFrom: "", dateTo: "" },
  pagination: { page: 1, limit: 5 },
};

function casesReducer(state: CasesUiState, action: CasesUiAction): CasesUiState {
  switch (action.type) {
    case "SET_FILTER":
      return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 }, activePill: "" };
    case "CLEAR_FILTERS":
      return { ...state, filters: initialUiState.filters, pagination: { ...state.pagination, page: 1 }, activePill: "" };
    case "SET_PAGE":
      return { ...state, pagination: { ...state.pagination, page: action.payload } };
    case "SET_PILL":
      return { ...state, activePill: action.payload, pagination: { ...state.pagination, page: 1 }, filters: { ...initialUiState.filters, status: action.payload === "active" ? "active" : action.payload === "adjourned" ? "adjourned" : "" } };
    case "TOGGLE_ADVANCED":
      return { ...state, showAdvancedFilters: !state.showAdvancedFilters };
    case "OPEN_DIALOG":
      return { ...state, dialogMode: action.payload.mode, selectedCaseId: action.payload.id };
    case "CLOSE_DIALOG":
      return { ...state, dialogMode: null, selectedCaseId: null };
    default:
      return state;
  }
}

// ─── TOAST (minimal — replace with Sonner in real project) ───────────────────

function useToast() {
  const [toasts, setToasts] = React.useState<{ id: number; msg: string; type: "success" | "error" }[]>([]);
  const show = (msg: string, type: "success" | "error" = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), type === "success" ? 4000 : 6000);
  };
  return { toasts, success: (m: string) => show(m, "success"), error: (m: string) => show(m, "error") };
}

function ToastContainer({ toasts }: { toasts: { id: number; msg: string; type: "success" | "error" }[] }) {
  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg transition-all ${t.type === "success" ? "bg-[#1A7F5A]" : "bg-[#B91C1C]"}`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── BADGE COMPONENTS ─────────────────────────────────────────────────────────

function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const { label, cls } = getStatusConfig(status);
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>{label}</span>;
}

function LitigationDegreeBadge({ degree }: { degree: LitigationDegree }) {
  const { label, cls } = getDegreeConfig(degree);
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>{label}</span>;
}

// ─── FINANCIAL PROGRESS CELL ──────────────────────────────────────────────────

function FinancialProgressCell({ totalFees, totalPaid }: { totalFees: number; totalPaid: number }) {
  if (totalFees === 0) return <span className="text-neutral-300">—</span>;
  const pct = Math.round((totalPaid / totalFees) * 100);
  const barCls = pct < 50 ? "bg-red-400" : pct < 100 ? "bg-amber-400" : "bg-[#1A7F5A]";
  return (
    <div className="w-20">
      <div className="h-1.5 bg-neutral-200 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barCls}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="font-mono text-[10px] text-neutral-500 mt-1 text-right" dir="ltr">
        {formatCurrency(totalPaid).replace("ج.م.", "").trim()} / {formatCurrency(totalFees).replace("ج.م.", "").trim()}
      </p>
    </div>
  );
}

// ─── SUMMARY PILLS ────────────────────────────────────────────────────────────

interface SummaryPillsProps {
  cases: ICase[];
  activeFilter: string;
  onFilter: (key: string) => void;
}

function SummaryPills({ cases, activeFilter, onFilter }: SummaryPillsProps) {
  const counts = cases.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});
  const pills = [
    { key: "",            label: `${cases.length} قضايا إجمالاً`,                       cls: "bg-neutral-100 text-neutral-600 border-neutral-200" },
    { key: "active",      label: `${counts["active"] ?? 0} نشطة`,                        cls: "bg-green-50 text-green-700 border-green-200"         },
    { key: "adjourned",   label: `${counts["adjourned"] ?? 0} مؤجلة`,                    cls: "bg-blue-50 text-blue-700 border-blue-200"            },
    { key: "won_settled", label: `${(counts["won"] ?? 0) + (counts["settled"] ?? 0)} كسب وتسوية`, cls: "bg-purple-50 text-purple-700 border-purple-200" },
    { key: "lost_closed", label: `${(counts["lost"] ?? 0) + (counts["closed"] ?? 0)} خسارة ومغلقة`, cls: "bg-red-50 text-red-700 border-red-200"      },
  ];
  return (
    <div className="flex items-center gap-2 mb-4 flex-wrap">
      {pills.map((p) => (
        <button
          key={p.key}
          onClick={() => onFilter(p.key)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-all ${p.cls} ${activeFilter === p.key ? "ring-2 ring-offset-1 ring-current" : "hover:opacity-80"}`}
        >
          {activeFilter === p.key && <Check className="w-3 h-3" />}
          {p.label}
        </button>
      ))}
    </div>
  );
}

// ─── FILTERS ROW ──────────────────────────────────────────────────────────────

interface FiltersRowProps {
  filters: CasesUiState["filters"];
  showAdvanced: boolean;
  hasActive: boolean;
  onChange: (patch: Partial<CasesUiState["filters"]>) => void;
  onClear: () => void;
  onToggleAdvanced: () => void;
}

function CaseFiltersRow({ filters, showAdvanced, hasActive, onChange, onClear, onToggleAdvanced }: FiltersRowProps) {
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-lg p-4 mb-4 shadow-sm">
      {/* Row 1 */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="ابحث برقم الملف أو رقم القضية أو موضوعها أو اسم الخصم..."
            className="w-full h-9 pr-8 pl-3 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10"
          />
        </div>
        <select value={filters.status} onChange={(e) => onChange({ status: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 min-w-[130px]">
          <option value="">الحالة — الكل</option>
          {(["active","adjourned","closed","won","lost","settled","archived"] as CaseStatus[]).map((s) => (
            <option key={s} value={s}>{getStatusConfig(s).label}</option>
          ))}
        </select>
        <select value={filters.litigationDegree} onChange={(e) => onChange({ litigationDegree: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 min-w-[140px]">
          <option value="">درجة التقاضي — الكل</option>
          {(["جزئي","ابتدائي","استئناف","نقض"] as LitigationDegree[]).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <button onClick={onToggleAdvanced} className="inline-flex items-center gap-1 h-9 px-3 border border-[#E4E2DC] rounded-md text-xs font-medium text-[#0F2544] bg-white hover:bg-neutral-50 transition-colors">
          <ChevronDown className={`w-3 h-3 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
          فلاتر إضافية
        </button>
        {hasActive && (
          <button onClick={onClear} className="inline-flex items-center gap-1 h-9 px-3 border border-red-200 rounded-md text-xs font-medium text-red-600 bg-white hover:bg-red-50 transition-colors">
            <X className="w-3 h-3" />
            مسح الفلاتر
          </button>
        )}
      </div>
      {/* Row 2 — Advanced */}
      {showAdvanced && (
        <div className="flex items-center gap-2 flex-wrap mt-3 pt-3 border-t border-[#E4E2DC]">
          <select value={filters.courtId} onChange={(e) => onChange({ courtId: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 min-w-[160px]">
            <option value="">المحكمة — الكل</option>
            {MOCK_COURTS.map((ct) => <option key={ct._id} value={ct._id}>{ct.nameAr}</option>)}
          </select>
          <select value={filters.lawyerId} onChange={(e) => onChange({ lawyerId: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 min-w-[130px]">
            <option value="">المحامي — الكل</option>
            {MOCK_LAWYERS.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
          </select>
          <select value={filters.clientId} onChange={(e) => onChange({ clientId: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 min-w-[160px]">
            <option value="">الموكل — الكل</option>
            {MOCK_CLIENTS_REF.map((cl) => <option key={cl._id} value={cl._id}>{cl.fullNameAr}</option>)}
          </select>
          <input type="date" value={filters.dateFrom} onChange={(e) => onChange({ dateFrom: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-mono outline-none bg-white focus:border-[#0F2544]/40 min-w-[130px]" dir="ltr" />
          <input type="date" value={filters.dateTo} onChange={(e) => onChange({ dateTo: e.target.value })} className="h-9 px-2 border border-[#E4E2DC] rounded-md text-sm font-mono outline-none bg-white focus:border-[#0F2544]/40 min-w-[130px]" dir="ltr" />
        </div>
      )}
    </div>
  );
}

// ─── ACTION DIALOGS ───────────────────────────────────────────────────────────

interface CloseCaseDialogProps {
  open: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (outcome: CaseStatus, notes: string) => void;
}

function CloseCaseDialog({ open, isLoading, onClose, onConfirm }: CloseCaseDialogProps) {
  const [outcome, setOutcome] = React.useState<string>("");
  const [notes, setNotes] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-amber-200 bg-amber-50 rounded-t-xl">
          <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
            <XCircle className="w-5 h-5 text-amber-600" />
          </div>
          <h2 className="text-base font-bold text-[#0F2544]">إغلاق القضية</h2>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1.5">نتيجة الإغلاق <span className="text-red-500">*</span></label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className={`w-full h-9 px-2 border rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10 ${touched && !outcome ? "border-red-400" : "border-[#E4E2DC]"}`}
            >
              <option value="">— اختر النتيجة —</option>
              <option value="won">كسب</option>
              <option value="lost">خسارة</option>
              <option value="settled">تسوية</option>
              <option value="closed">مغلقة (بدون حكم)</option>
            </select>
            {touched && !outcome && <p className="text-xs text-red-600 mt-1">يرجى اختيار نتيجة الإغلاق</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1.5">ملاحظات الإغلاق</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="أدخل أي ملاحظات إضافية..." className="w-full px-3 py-2 border border-[#E4E2DC] rounded-md text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10 resize-none" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
          <button
            onClick={() => { setTouched(true); if (!outcome) return; onConfirm(outcome as CaseStatus, notes); }}
            disabled={isLoading}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-md text-sm font-medium bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 transition-colors"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
            إغلاق القضية
          </button>
        </div>
      </div>
    </div>
  );
}

function ArchiveDialog({ open, isLoading, onClose, onConfirm }: { open: boolean; isLoading: boolean; onClose: () => void; onConfirm: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC]">
          <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center">
            <Archive className="w-5 h-5 text-neutral-500" />
          </div>
          <h2 className="text-base font-bold text-[#0F2544]">أرشفة القضية</h2>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-neutral-600 leading-relaxed">ستُنقل القضية إلى الأرشيف وستكون للاطلاع فقط. لن تُحسب ضمن القضايا النشطة.</p>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
          <button onClick={onConfirm} disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-md text-sm font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 disabled:opacity-50 transition-colors">
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
            أرشفة
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteDialog({ open, isLoading, onClose, onConfirm }: { open: boolean; isLoading: boolean; onClose: () => void; onConfirm: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-red-200 bg-red-50 rounded-t-xl">
          <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center">
            <Trash2 className="w-5 h-5 text-red-600" />
          </div>
          <h2 className="text-base font-bold text-[#0F2544]">حذف القضية نهائياً</h2>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-neutral-600 leading-relaxed">سيتم حذف جميع بيانات القضية بما فيها الجلسات والمستندات والمدفوعات. هذا الإجراء لا يمكن التراجع عنه.</p>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
          <button onClick={onConfirm} disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors">
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            حذف نهائياً
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CASE TABLE SKELETON ───────────────────────────────────────────────────────

function CaseTableSkeleton() {
  return (
    <div className="p-2 space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 bg-neutral-100 rounded-md animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />
      ))}
    </div>
  );
}

// ─── ROW ACTION DROPDOWN ───────────────────────────────────────────────────────

function RowActions({ caseId, onAction }: { caseId: string; onAction: (action: "view" | "edit" | "close" | "archive" | "delete", id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setOpen((v) => !v)} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors border border-transparent hover:border-[#E4E2DC]">
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 bg-white border border-[#E4E2DC] rounded-xl shadow-xl min-w-[160px] z-30 py-1" style={{ direction: "rtl" }}>
          {[
            { action: "view"    as const, Icon: Eye,     label: "عرض التفاصيل" },
            { action: "edit"    as const, Icon: Pencil,  label: "تعديل"         },
          ].map(({ action, Icon, label }) => (
            <button key={action} onClick={() => { onAction(action, caseId); setOpen(false); }} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors">
              <Icon className="w-3.5 h-3.5 text-neutral-400" />{label}
            </button>
          ))}
          <div className="h-px bg-[#E4E2DC] my-1" />
          {[
            { action: "archive" as const, Icon: Archive, label: "أرشفة",          cls: "text-neutral-700" },
            { action: "close"   as const, Icon: XCircle, label: "إغلاق القضية",  cls: "text-neutral-700" },
          ].map(({ action, Icon, label, cls }) => (
            <button key={action} onClick={() => { onAction(action, caseId); setOpen(false); }} className={`flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-neutral-50 transition-colors ${cls}`}>
              <Icon className="w-3.5 h-3.5 text-neutral-400" />{label}
            </button>
          ))}
          <div className="h-px bg-[#E4E2DC] my-1" />
          <button onClick={() => { onAction("delete", caseId); setOpen(false); }} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />حذف
          </button>
        </div>
      )}
    </div>
  );
}

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function CaseListPage() {
  const [uiState, dispatch] = useReducer(casesReducer, initialUiState);
  const [dev, setDev] = useState<DevControls>({ simulateLoading: false, simulateError: false, simulateEmpty: false });
  const [localCases, setLocalCases] = useState<ICase[]>(INITIAL_MOCK_CASES);
  const toast = useToast();

  // RTK Query hook (params wired to UI state)
  const queryParams: CasesQueryParams = {
    page: uiState.pagination.page, limit: uiState.pagination.limit,
    search: uiState.filters.search, status: uiState.filters.status,
    litigationDegree: uiState.filters.litigationDegree, courtId: uiState.filters.courtId,
    lawyerId: uiState.filters.lawyerId, clientId: uiState.filters.clientId,
    dateFrom: uiState.filters.dateFrom, dateTo: uiState.filters.dateTo,
  };
  const { isLoading: queryLoading, isError: queryError, refetch } = useGetCasesQuery(queryParams);

  const [closeCase, { isLoading: isClosing }] = useCloseCaseMutation();
  const [archiveCase, { isLoading: isArchiving }] = useArchiveCaseMutation();
  const [deleteCase, { isLoading: isDeleting }] = useDeleteCaseMutation();

  const isLoading = dev.simulateLoading || queryLoading;
  const isError = dev.simulateError || queryError;
  const isEmpty = dev.simulateEmpty;

  // Client-side filter on localCases (in real project, server does this)
  const filteredCases = isEmpty ? [] : localCases.filter((c) => {
    const f = uiState.filters;
    const searchLower = f.search.toLowerCase();
    if (f.search && !(
      c.internalFileNumber.toLowerCase().includes(searchLower) ||
      (c.courtCaseNumber ?? "").includes(f.search) ||
      c.caseSubject.includes(f.search) ||
      (c.opponentName ?? "").includes(f.search)
    )) return false;
    if (uiState.activePill === "won_settled" && c.status !== "won" && c.status !== "settled") return false;
    if (uiState.activePill === "lost_closed" && c.status !== "lost" && c.status !== "closed") return false;
    if (f.status && uiState.activePill !== "won_settled" && uiState.activePill !== "lost_closed" && c.status !== f.status) return false;
    if (f.litigationDegree && c.litigationDegree !== f.litigationDegree) return false;
    if (f.courtId && c.court._id !== f.courtId) return false;
    if (f.lawyerId && c.responsibleLawyer._id !== f.lawyerId) return false;
    if (f.clientId && c.client._id !== f.clientId) return false;
    if (f.dateFrom && c.filingDate && c.filingDate < f.dateFrom) return false;
    if (f.dateTo && c.filingDate && c.filingDate > f.dateTo) return false;
    return true;
  });

  const totalFiltered = filteredCases.length;
  const pageSize = uiState.pagination.limit;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const currentPage = Math.min(uiState.pagination.page, totalPages);
  const pageSlice = filteredCases.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const hasActiveFilters = !!(
    uiState.filters.search || uiState.filters.status || uiState.filters.litigationDegree ||
    uiState.filters.courtId || uiState.filters.lawyerId || uiState.filters.clientId ||
    uiState.filters.dateFrom || uiState.filters.dateTo
  );

  const handleRowAction = (action: "view" | "edit" | "close" | "archive" | "delete", id: string) => {
    if (action === "view" || action === "edit") {
      // router.push(`/cases/${id}${action === "edit" ? "/edit" : ""}`);
      toast.success(action === "view" ? `عرض تفاصيل القضية ${id}` : `تعديل القضية ${id}`);
      return;
    }
    dispatch({ type: "OPEN_DIALOG", payload: { mode: action as DialogMode, id } });
  };

  const handleCloseCase = async (outcome: CaseStatus, notes: string) => {
    if (!uiState.selectedCaseId) return;
    try {
      await closeCase({ id: uiState.selectedCaseId, outcome, notes }).unwrap();
      setLocalCases((prev) => prev.map((c) => c._id === uiState.selectedCaseId ? { ...c, status: outcome, closedAt: new Date().toISOString().split("T")[0] } : c));
      toast.success("تم إغلاق القضية بنجاح");
      dispatch({ type: "CLOSE_DIALOG" });
    } catch {
      toast.error("فشل إغلاق القضية. يرجى المحاولة مجدداً.");
    }
  };

  const handleArchive = async () => {
    if (!uiState.selectedCaseId) return;
    try {
      await archiveCase(uiState.selectedCaseId).unwrap();
      setLocalCases((prev) => prev.map((c) => c._id === uiState.selectedCaseId ? { ...c, status: "archived" } : c));
      toast.success("تمت أرشفة القضية");
      dispatch({ type: "CLOSE_DIALOG" });
    } catch {
      toast.error("فشل أرشفة القضية. يرجى المحاولة مجدداً.");
    }
  };

  const handleDelete = async () => {
    if (!uiState.selectedCaseId) return;
    try {
      await deleteCase(uiState.selectedCaseId).unwrap();
      setLocalCases((prev) => prev.filter((c) => c._id !== uiState.selectedCaseId));
      toast.success("تم حذف القضية نهائياً");
      dispatch({ type: "CLOSE_DIALOG" });
    } catch {
      toast.error("فشل حذف القضية. يرجى المحاولة مجدداً.");
    }
  };

  // ── Sidebar Nav Items ──
  const navGroups = [
    { label: "الرئيسية", items: [{ icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
    { label: "إدارة القضايا", items: [
      { icon: Users,       label: "العملاء",    active: false },
      { icon: ScrollText,  label: "التوكيلات",  active: false },
      { icon: Briefcase,   label: "القضايا",    active: true  },
      { icon: CalendarDays,label: "الجلسات",    active: false },
    ]},
    { label: "التشغيل", items: [
      { icon: CheckSquare, label: "المهام",    active: false },
      { icon: Wallet,      label: "المالية",   active: false },
    ]},
    { label: "الإعدادات", items: [
      { icon: Settings2, label: "إعدادات المكتب", active: false },
    ]},
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]" dir="rtl" lang="ar">
      {/* ── SIDEBAR ── */}
      <aside className="w-[260px] min-w-[260px] bg-[#0F2544] flex flex-col h-screen fixed right-0 top-0 bottom-0 z-50 overflow-y-auto">
        <div className="px-4 py-5 border-b border-white/10">
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-lg mb-2">ح</div>
          <p className="text-white font-semibold text-sm">مكتب الحق للمحاماة</p>
          <p className="text-white/45 text-xs">Al-Haq Law Firm</p>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="text-white/30 text-[10px] uppercase tracking-widest px-3 py-2">{group.label}</p>
              {group.items.map(({ icon: Icon, label, active }) => (
                <button key={label} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] transition-colors ${active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/8"}`}>
                  <Icon className="w-4 h-4 shrink-0" />{label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-[11px] font-bold shrink-0">مس</div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-[13px] font-medium">محمد السيد</p>
              <p className="text-white/45 text-[11px]">مدير المكتب</p>
            </div>
            <button className="text-white/40 hover:text-white/70 transition-colors"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div className="flex flex-col flex-1 mr-[260px] h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 shrink-0 z-40">
          <nav className="flex items-center gap-1.5 text-[13px] text-neutral-500">
            <span>الرئيسية</span>
            <span className="text-neutral-300">‹</span>
            <span className="text-[#0F2544] font-medium">القضايا</span>
          </nav>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors">
              <Search className="w-4 h-4" />
            </button>
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B91C1C] rounded-full text-white text-[9px] flex items-center justify-center font-bold">٣</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[11px] font-bold cursor-pointer">مس</div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-8 py-6 bg-[#F8F7F4]">
          {/* Page Header */}
          <div className="flex items-start justify-between mb-5">
            <div>
              <h1 className="text-[22px] font-bold text-[#0F2544]">القضايا</h1>
              <p className="text-sm text-neutral-500 mt-1">إدارة جميع قضايا المكتب</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button onClick={() => toast.success("جاري تحضير ملف التصدير...")} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-[#E4E2DC] text-[13px] font-medium text-neutral-600 bg-white hover:bg-neutral-50 transition-colors">
                <Download className="w-3.5 h-3.5" />تصدير
              </button>
              <button className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-[13px] font-medium text-white hover:bg-[#071829] transition-colors">
                <Plus className="w-3.5 h-3.5" />إضافة قضية
              </button>
            </div>
          </div>

          {/* Summary Pills */}
          <SummaryPills
            cases={localCases}
            activeFilter={uiState.activePill}
            onFilter={(key) => dispatch({ type: "SET_PILL", payload: key })}
          />

          {/* Filters */}
          <CaseFiltersRow
            filters={uiState.filters}
            showAdvanced={uiState.showAdvancedFilters}
            hasActive={hasActiveFilters}
            onChange={(patch) => dispatch({ type: "SET_FILTER", payload: patch })}
            onClear={() => dispatch({ type: "CLEAR_FILTERS" })}
            onToggleAdvanced={() => dispatch({ type: "TOGGLE_ADVANCED" })}
          />

          {/* Filter Meta */}
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] text-neutral-500">
              عرض <span className="font-semibold text-[#0F2544]">{totalFiltered}</span> من أصل <span className="font-semibold text-[#0F2544]">{localCases.length}</span> قضايا
            </p>
          </div>

          {/* Table Card */}
          <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-sm overflow-hidden">
            {isLoading ? (
              <CaseTableSkeleton />
            ) : isError ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                  <AlertTriangle className="w-8 h-8 text-neutral-400" />
                </div>
                <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل البيانات</h3>
                <p className="text-sm text-neutral-500 mb-6 max-w-xs">حدث خطأ أثناء جلب بيانات القضايا. يرجى المحاولة مجدداً.</p>
                <button onClick={refetch} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-[#E4E2DC] text-[13px] font-medium text-neutral-600 bg-white hover:bg-neutral-50 transition-colors">
                  إعادة المحاولة
                </button>
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                  <Briefcase className="w-8 h-8 text-neutral-400" />
                </div>
                <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد قضايا بعد</h3>
                <p className="text-sm text-neutral-500 mb-6 max-w-xs">ابدأ بإضافة أول قضية لإدارة قضايا المكتب.</p>
                <button className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-[13px] font-medium text-white hover:bg-[#071829] transition-colors">
                  <Plus className="w-3.5 h-3.5" />إضافة قضية
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-neutral-50">
                      <tr>
                        {["رقم الملف", "موضوع القضية", "الموكل", "المحكمة والدرجة", "المحامي المسؤول", "الحالة", "المالية", "تاريخ الرفع", ""].map((h) => (
                          <th key={h} className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 text-right border-b border-[#E4E2DC] whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pageSlice.map((c) => {
                        const extraLawyers = c.assignedLawyers.length > 1 ? c.assignedLawyers.length - 1 : 0;
                        const balance = c.totalFees - c.totalPaid;
                        const rowCls = [
                          "border-b border-[#E4E2DC]/50 cursor-pointer transition-colors",
                          c.status === "archived" ? "opacity-50" : "",
                          c.status === "won" ? "bg-green-50/40 hover:bg-green-50/70" : "",
                          c.status === "lost" ? "bg-red-50/30 hover:bg-red-50/60" : "",
                          balance > 10000 && c.status !== "won" && c.status !== "lost" ? "bg-amber-50/40 hover:bg-amber-50/70" : "",
                          c.status !== "won" && c.status !== "lost" && balance <= 10000 ? "hover:bg-neutral-50/70" : "",
                        ].join(" ");
                        return (
                          <tr key={c._id} className={rowCls} onClick={() => toast.success(`عرض القضية ${c.internalFileNumber}`)}>
                            {/* File Number */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <div className="flex flex-col gap-0.5">
                                <code className="font-mono text-[12px] bg-neutral-100 text-[#0F2544] px-2 py-0.5 rounded font-semibold self-start">{c.internalFileNumber}</code>
                                <span className="font-mono text-[11px] text-neutral-400">{c.courtCaseNumber ?? String(c.caseYear)}</span>
                              </div>
                            </td>
                            {/* Subject */}
                            <td className="px-3.5 h-[58px] align-middle max-w-[220px]">
                              <div className="flex flex-col gap-1">
                                <span className="text-[13px] font-medium text-neutral-800 line-clamp-2 leading-snug">{c.caseSubject}</span>
                                {c.caseType && <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] bg-neutral-100 text-neutral-600 self-start">{c.caseType}</span>}
                              </div>
                            </td>
                            {/* Client */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <div className="flex items-center gap-2">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${c.client.clientType === "company" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
                                  {c.client.clientType === "company" ? <Building2 className="w-4 h-4" /> : clientInitials(c.client)}
                                </div>
                                <span className="text-[13px] text-neutral-700 max-w-[120px] truncate">{c.client.fullNameAr}</span>
                              </div>
                            </td>
                            {/* Court + Degree */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <div className="flex flex-col gap-1">
                                <LitigationDegreeBadge degree={c.litigationDegree} />
                                <span className="text-[11px] text-neutral-400 max-w-[150px] truncate">{c.court.nameAr}</span>
                              </div>
                            </td>
                            {/* Lawyer */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-bold text-[#0F2544] shrink-0">
                                  {lawyerInitials(c.responsibleLawyer)}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[13px] text-neutral-700">{c.responsibleLawyer.firstName} {c.responsibleLawyer.lastName}</span>
                                  {extraLawyers > 0 && <span className="text-[11px] text-neutral-400">+{extraLawyers} آخرون</span>}
                                </div>
                              </div>
                            </td>
                            {/* Status */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <CaseStatusBadge status={c.status} />
                            </td>
                            {/* Financial */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <FinancialProgressCell totalFees={c.totalFees} totalPaid={c.totalPaid} />
                            </td>
                            {/* Filing Date */}
                            <td className="px-3.5 h-[58px] align-middle">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-mono text-[12px] text-neutral-500">{formatDate(c.filingDate)}</span>
                                {c.closedAt && <span className="font-mono text-[11px] text-neutral-400">أُغلقت: {formatDate(c.closedAt)}</span>}
                              </div>
                            </td>
                            {/* Actions */}
                            <td className="px-2 h-[58px] align-middle w-10" onClick={(e) => e.stopPropagation()}>
                              <RowActions caseId={c._id} onAction={handleRowAction} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-[#E4E2DC]">
                    <p className="text-[13px] text-neutral-500">
                      الصفحة <span className="font-semibold text-[#0F2544]">{currentPage}</span> من <span className="font-semibold text-[#0F2544]">{totalPages}</span> — {totalFiltered} قضية
                    </p>
                    <div className="flex items-center gap-1">
                      <button onClick={() => dispatch({ type: "SET_PAGE", payload: currentPage - 1 })} disabled={currentPage <= 1} className="w-8 h-8 rounded-md border border-[#E4E2DC] bg-white flex items-center justify-center text-[13px] text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">›</button>
                      {Array.from({ length: totalPages }, (_, i) => (
                        <button key={i + 1} onClick={() => dispatch({ type: "SET_PAGE", payload: i + 1 })} className={`w-8 h-8 rounded-md border text-[13px] font-medium transition-colors ${currentPage === i + 1 ? "bg-[#0F2544] text-white border-[#0F2544]" : "border-[#E4E2DC] bg-white text-neutral-600 hover:bg-neutral-50"}`}>{i + 1}</button>
                      ))}
                      <button onClick={() => dispatch({ type: "SET_PAGE", payload: currentPage + 1 })} disabled={currentPage >= totalPages} className="w-8 h-8 rounded-md border border-[#E4E2DC] bg-white flex items-center justify-center text-[13px] text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">‹</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* ── DIALOGS ── */}
      <CloseCaseDialog
        open={uiState.dialogMode === "close"}
        isLoading={isClosing}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
        onConfirm={handleCloseCase}
      />
      <ArchiveDialog
        open={uiState.dialogMode === "archive"}
        isLoading={isArchiving}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
        onConfirm={handleArchive}
      />
      <DeleteDialog
        open={uiState.dialogMode === "delete"}
        isLoading={isDeleting}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
        onConfirm={handleDelete}
      />

      {/* ── TOASTS ── */}
      <ToastContainer toasts={toast.toasts} />

      {/* ── DEV CONTROLS ── */}
      <div className="fixed bottom-5 left-5 bg-[#071829] text-white rounded-xl p-3.5 z-[999] min-w-[210px] shadow-2xl" dir="ltr">
        <p className="text-[#C9A84C] text-[10px] uppercase tracking-widest font-semibold mb-3">⚙ Dev Controls</p>
        {(["simulateLoading", "simulateError", "simulateEmpty"] as const).map((key) => (
          <div key={key} className="flex items-center justify-between mb-2 gap-3">
            <span className="text-white/70 text-[11px]">{{ simulateLoading: "Loading", simulateError: "Error", simulateEmpty: "Empty" }[key]}</span>
            <button
              onClick={() => setDev((d) => ({ simulateLoading: false, simulateError: false, simulateEmpty: false, [key]: !d[key] }))}
              className={`w-9 h-5 rounded-full transition-colors relative ${dev[key] ? "bg-[#C9A84C]" : "bg-[#374151]"}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${dev[key] ? "left-0.5 translate-x-4" : "left-0.5"}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
