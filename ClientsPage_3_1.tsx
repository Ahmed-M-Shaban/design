"use client";

// ─────────────────────────────────────────────────────────────────────────────
// Screen 3.1 — Client List  (/clients)
// Stack : Next.js 15 · Tailwind CSS v4 · Shadcn/UI · TypeScript (strict)
// RTL   : dir="rtl"  lang="ar"
// Fonts : Cairo (Arabic) · JetBrains Mono (IDs/codes)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useReducer, useEffect, useState, useRef } from "react";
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
  Download,
  Plus,
  Eye,
  Pencil,
  Trash2,
  MoreHorizontal,
  UserX,
  UserCheck,
  AlertTriangle,
  Building2,
  RefreshCw,
  X,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type ClientType = "individual" | "company";

interface IGovernorateRef {
  _id: string;
  nameAr: string;
}

interface ILawyerRef {
  _id: string;
  firstName: string;
  lastName: string;
}

interface IClientListItem {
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
  governorate?: IGovernorateRef;
  assignedLawyer?: ILawyerRef;
  isActive: boolean;
  createdAt: string;
  activeCasesCount: number;
  totalCasesCount: number;
  outstandingBalance: number;
}

interface IGovernorate {
  _id: string;
  nameAr: string;
}

interface ILawyer {
  _id: string;
  firstName: string;
  lastName: string;
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

interface ClientsQueryParams {
  page: number;
  limit: number;
  search: string;
  clientType: string;
  governorateId: string;
  assignedLawyerId: string;
  isActive: string;
}

type DialogMode = "deactivate" | "activate" | "delete" | null;

interface ClientsUiState {
  filters: {
    search: string;
    clientType: string;
    governorateId: string;
    assignedLawyerId: string;
    isActive: string;
  };
  pagination: { page: number; limit: number };
  dialogMode: DialogMode;
  selectedClientId: string | null;
}

type ClientsUiAction =
  | { type: "SET_FILTER"; payload: Partial<ClientsUiState["filters"]> }
  | { type: "CLEAR_FILTERS" }
  | { type: "SET_PAGE"; payload: number }
  | { type: "OPEN_DIALOG"; payload: { mode: NonNullable<DialogMode>; clientId: string } }
  | { type: "CLOSE_DIALOG" };

interface DevControls {
  simulateLoading: boolean;
  simulateError: boolean;
  simulateEmpty: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_CLIENTS_SOURCE: IClientListItem[] = [
  {
    _id: "cl1",
    fullNameAr: "أحمد منصور كمال",
    fullNameEn: "Ahmed Mansour Kamal",
    clientType: "individual",
    nationalId: "29901011234567",
    phone: "+201012345678",
    email: "ahmed@email.com",
    governorate: { _id: "g1", nameAr: "القاهرة" },
    assignedLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    isActive: true,
    createdAt: "2024-03-15",
    activeCasesCount: 2,
    totalCasesCount: 3,
    outstandingBalance: 8500,
  },
  {
    _id: "cl2",
    fullNameAr: "شركة النيل للتجارة والتوريدات",
    fullNameEn: "Nile Trading Company",
    clientType: "company",
    companyName: "شركة النيل للتجارة",
    taxId: "123456789",
    phone: "+20222345678",
    phone2: "+201198765432",
    email: "info@niletrading.eg",
    governorate: { _id: "g1", nameAr: "القاهرة" },
    assignedLawyer: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    isActive: true,
    createdAt: "2024-01-10",
    activeCasesCount: 3,
    totalCasesCount: 5,
    outstandingBalance: 24000,
  },
  {
    _id: "cl3",
    fullNameAr: "سارة علي محمود",
    fullNameEn: "Sara Ali Mahmoud",
    clientType: "individual",
    nationalId: "29805151234568",
    phone: "+201234567890",
    governorate: { _id: "g2", nameAr: "الجيزة" },
    assignedLawyer: { _id: "u3", firstName: "نورا", lastName: "أحمد" },
    isActive: true,
    createdAt: "2024-05-22",
    activeCasesCount: 1,
    totalCasesCount: 1,
    outstandingBalance: 0,
  },
  {
    _id: "cl4",
    fullNameAr: "مجموعة الفجر للاستثمار العقاري",
    fullNameEn: "Al-Fajr Real Estate Group",
    clientType: "company",
    companyName: "مجموعة الفجر للاستثمار",
    taxId: "987654321",
    phone: "+20233456789",
    email: "legal@alfajr.com",
    governorate: { _id: "g3", nameAr: "الإسكندرية" },
    assignedLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    isActive: true,
    createdAt: "2023-11-05",
    activeCasesCount: 4,
    totalCasesCount: 7,
    outstandingBalance: 42500,
  },
  {
    _id: "cl5",
    fullNameAr: "خالد إبراهيم ناصر",
    fullNameEn: "Khaled Ibrahim Nasser",
    clientType: "individual",
    nationalId: "29601201234560",
    phone: "+201567890123",
    email: "khaled@email.com",
    governorate: { _id: "g1", nameAr: "القاهرة" },
    assignedLawyer: { _id: "u3", firstName: "نورا", lastName: "أحمد" },
    isActive: true,
    createdAt: "2024-07-08",
    activeCasesCount: 1,
    totalCasesCount: 2,
    outstandingBalance: 5000,
  },
  {
    _id: "cl6",
    fullNameAr: "هبة وليد شاكر",
    fullNameEn: "Heba Walid Shaker",
    clientType: "individual",
    nationalId: "30102031234561",
    phone: "+201109876543",
    governorate: { _id: "g2", nameAr: "الجيزة" },
    assignedLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    isActive: false,
    createdAt: "2023-08-14",
    activeCasesCount: 0,
    totalCasesCount: 2,
    outstandingBalance: 0,
  },
  {
    _id: "cl7",
    fullNameAr: "مصنع الإخلاص للملابس الجاهزة",
    clientType: "company",
    companyName: "مصنع الإخلاص",
    taxId: "456789123",
    phone: "+20245678901",
    email: "factory@ikhlas.eg",
    governorate: { _id: "g4", nameAr: "الدقهلية" },
    assignedLawyer: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    isActive: true,
    createdAt: "2024-02-20",
    activeCasesCount: 2,
    totalCasesCount: 3,
    outstandingBalance: 15000,
  },
  {
    _id: "cl8",
    fullNameAr: "عمر سامي البرعي",
    fullNameEn: "Omar Sami Al-Barei",
    clientType: "individual",
    nationalId: "29702121234562",
    phone: "+201333444555",
    governorate: { _id: "g1", nameAr: "القاهرة" },
    assignedLawyer: { _id: "u3", firstName: "نورا", lastName: "أحمد" },
    isActive: true,
    createdAt: "2024-09-01",
    activeCasesCount: 1,
    totalCasesCount: 1,
    outstandingBalance: 3200,
  },
];

// Mutable copy so mutations reflect in UI
const MOCK_CLIENTS: IClientListItem[] = MOCK_CLIENTS_SOURCE.map((c) => ({ ...c }));

const MOCK_GOVERNORATES: IGovernorate[] = [
  { _id: "g1", nameAr: "القاهرة" },
  { _id: "g2", nameAr: "الجيزة" },
  { _id: "g3", nameAr: "الإسكندرية" },
  { _id: "g4", nameAr: "الدقهلية" },
];

const MOCK_LAWYERS: ILawyer[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];

// ─────────────────────────────────────────────────────────────────────────────
// 3. MOCK RTK QUERY HOOKS
// ─────────────────────────────────────────────────────────────────────────────

interface UseGetClientsQueryResult {
  data: PaginatedResponse<IClientListItem> | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

interface UseMutationResult<TArg> {
  mutate: (arg: TArg) => Promise<void>;
  isLoading: boolean;
}

function useGetClientsQuery(
  params: ClientsQueryParams,
  opts: { simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean }
): UseGetClientsQueryResult {
  const [result, setResult] = useState<UseGetClientsQueryResult>({
    data: undefined,
    isLoading: true,
    isError: false,
    refetch: () => void 0,
  });

  const refetch = () => {
    setResult((prev) => ({ ...prev, isLoading: true, isError: false }));
    const timer = setTimeout(() => {
      if (opts.simulateError) {
        setResult((prev) => ({ ...prev, isLoading: false, isError: true }));
        return;
      }
      if (opts.simulateEmpty) {
        setResult((prev) => ({
          ...prev,
          data: { data: [], total: 0, page: 1, limit: params.limit },
          isLoading: false,
        }));
        return;
      }
      let list = [...MOCK_CLIENTS];
      if (params.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (c) =>
            c.fullNameAr.includes(params.search) ||
            (c.fullNameEn ?? "").toLowerCase().includes(q) ||
            (c.nationalId ?? "").includes(params.search) ||
            (c.taxId ?? "").includes(params.search) ||
            (c.email ?? "").toLowerCase().includes(q) ||
            c.phone.includes(params.search)
        );
      }
      if (params.clientType) list = list.filter((c) => c.clientType === params.clientType);
      if (params.governorateId) list = list.filter((c) => c.governorate?._id === params.governorateId);
      if (params.assignedLawyerId) list = list.filter((c) => c.assignedLawyer?._id === params.assignedLawyerId);
      if (params.isActive === "true") list = list.filter((c) => c.isActive);
      if (params.isActive === "false") list = list.filter((c) => !c.isActive);
      const total = list.length;
      const paged = list.slice((params.page - 1) * params.limit, params.page * params.limit);
      setResult((prev) => ({
        ...prev,
        data: { data: paged, total, page: params.page, limit: params.limit },
        isLoading: false,
        isError: false,
      }));
    }, 800);
    return () => clearTimeout(timer);
  };

  useEffect(() => {
    if (opts.simulateLoading) {
      setResult((prev) => ({ ...prev, isLoading: true, isError: false }));
      return;
    }
    const cleanup = refetch();
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.search,
    params.clientType,
    params.governorateId,
    params.assignedLawyerId,
    params.isActive,
    opts.simulateLoading,
    opts.simulateError,
    opts.simulateEmpty,
  ]);

  return { ...result, refetch };
}

function useDeactivateClientMutation(): UseMutationResult<string> {
  const [isLoading, setIsLoading] = useState(false);
  return {
    mutate: async (id: string) => {
      setIsLoading(true);
      await new Promise((r) => setTimeout(r, 600));
      const idx = MOCK_CLIENTS.findIndex((c) => c._id === id);
      if (idx >= 0 && MOCK_CLIENTS[idx] !== undefined) {
        MOCK_CLIENTS[idx]!.isActive = false;
      }
      setIsLoading(false);
    },
    isLoading,
  };
}

function useActivateClientMutation(): UseMutationResult<string> {
  const [isLoading, setIsLoading] = useState(false);
  return {
    mutate: async (id: string) => {
      setIsLoading(true);
      await new Promise((r) => setTimeout(r, 600));
      const idx = MOCK_CLIENTS.findIndex((c) => c._id === id);
      if (idx >= 0 && MOCK_CLIENTS[idx] !== undefined) {
        MOCK_CLIENTS[idx]!.isActive = true;
      }
      setIsLoading(false);
    },
    isLoading,
  };
}

function useDeleteClientMutation(): UseMutationResult<string> {
  const [isLoading, setIsLoading] = useState(false);
  return {
    mutate: async (id: string) => {
      setIsLoading(true);
      await new Promise((r) => setTimeout(r, 600));
      const idx = MOCK_CLIENTS.findIndex((c) => c._id === id);
      if (idx >= 0) MOCK_CLIENTS.splice(idx, 1);
      setIsLoading(false);
    },
    isLoading,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`;
  }
  return name.substring(0, 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. UI REDUCER
// ─────────────────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 5;

const initialUiState: ClientsUiState = {
  filters: { search: "", clientType: "", governorateId: "", assignedLawyerId: "", isActive: "" },
  pagination: { page: 1, limit: PAGE_LIMIT },
  dialogMode: null,
  selectedClientId: null,
};

function clientsReducer(state: ClientsUiState, action: ClientsUiAction): ClientsUiState {
  switch (action.type) {
    case "SET_FILTER":
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
        pagination: { ...state.pagination, page: 1 },
      };
    case "CLEAR_FILTERS":
      return { ...state, filters: initialUiState.filters, pagination: { ...state.pagination, page: 1 } };
    case "SET_PAGE":
      return { ...state, pagination: { ...state.pagination, page: action.payload } };
    case "OPEN_DIALOG":
      return { ...state, dialogMode: action.payload.mode, selectedClientId: action.payload.clientId };
    case "CLOSE_DIALOG":
      return { ...state, dialogMode: null, selectedClientId: null };
    default:
      return state;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TOAST (lightweight — replace with Sonner in the real project)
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

  const show = (message: string, opts?: { description?: string; type?: ToastState["type"] }) => {
    setToast({ message, description: opts?.description, type: opts?.type ?? "success", visible: true });
    setTimeout(() => setToast((p) => ({ ...p, visible: false })), opts?.type === "error" ? 6000 : 4000);
  };

  return { toast, show };
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

// ── Sidebar ──────────────────────────────────────────────────────────────────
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
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <div className="w-10 h-10 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-base shrink-0">
          ح
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-sm truncate">مكتب الحق للمحاماة</p>
          <p className="text-white/45 text-xs">Al-Haq Law</p>
        </div>
      </div>

      {/* Nav */}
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

      {/* Bottom user */}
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

// ── Topbar ────────────────────────────────────────────────────────────────────
function Topbar() {
  return (
    <header className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-40">
      <nav className="flex items-center gap-1.5 text-sm text-[#6B7280]">
        <span>الرئيسية</span>
        <ChevronLeft className="w-3.5 h-3.5" />
        <span className="text-[#0F2544] font-semibold">الموكلون</span>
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

// ── ClientAvatar ──────────────────────────────────────────────────────────────
interface ClientAvatarProps {
  client: Pick<IClientListItem, "fullNameAr" | "clientType">;
  size?: "sm" | "md";
}

function ClientAvatar({ client, size = "md" }: ClientAvatarProps) {
  const dim = size === "md" ? "w-10 h-10" : "w-8 h-8";
  if (client.clientType === "company") {
    return (
      <div className={`${dim} rounded-full bg-violet-100 flex items-center justify-center shrink-0`}>
        <Building2 className="w-5 h-5 text-violet-700" />
      </div>
    );
  }
  return (
    <div className={`${dim} rounded-full bg-sky-100 flex items-center justify-center shrink-0 text-sky-700 text-xs font-semibold`}>
      {getInitials(client.fullNameAr)}
    </div>
  );
}

// ── ClientTypeBadge ───────────────────────────────────────────────────────────
interface ClientTypeBadgeProps {
  type: ClientType;
}

function ClientTypeBadge({ type }: ClientTypeBadgeProps) {
  return type === "company" ? (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-violet-100 text-violet-800">
      شركة
    </span>
  ) : (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800">
      فرد
    </span>
  );
}

// ── MonoPill ──────────────────────────────────────────────────────────────────
function MonoPill({ children }: { children: React.ReactNode }) {
  return (
    <code className="font-mono text-[12px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded">
      {children}
    </code>
  );
}

// ── SummaryPills ──────────────────────────────────────────────────────────────
interface SummaryPillsProps {
  all: IClientListItem[];
  filters: ClientsUiState["filters"];
  onFilter: (payload: Partial<ClientsUiState["filters"]>) => void;
  onClear: () => void;
}

function SummaryPills({ all, filters, onFilter, onClear }: SummaryPillsProps) {
  const totalAll = all.length;
  const totalInd = all.filter((c) => c.clientType === "individual").length;
  const totalComp = all.filter((c) => c.clientType === "company").length;
  const totalInactive = all.filter((c) => !c.isActive).length;

  const pillBase = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border-[1.5px] cursor-pointer transition-all select-none";

  const isNoneActive = !filters.clientType && !filters.isActive;

  return (
    <div className="flex items-center gap-2 flex-wrap mb-4">
      <button
        onClick={onClear}
        className={`${pillBase} bg-neutral-100 text-neutral-700 border-neutral-200 ${isNoneActive ? "ring-2 ring-[#0F2544] border-[#0F2544]" : ""}`}
      >
        <Users className="w-3 h-3" />
        {totalAll} موكل إجمالاً
      </button>
      <button
        onClick={() => onFilter({ clientType: filters.clientType === "individual" ? "" : "individual", isActive: "" })}
        className={`${pillBase} bg-sky-50 text-sky-800 border-sky-200 ${filters.clientType === "individual" ? "ring-2 ring-[#0F2544] border-[#0F2544]" : ""}`}
      >
        {totalInd} فرد
      </button>
      <button
        onClick={() => onFilter({ clientType: filters.clientType === "company" ? "" : "company", isActive: "" })}
        className={`${pillBase} bg-violet-50 text-violet-800 border-violet-200 ${filters.clientType === "company" ? "ring-2 ring-[#0F2544] border-[#0F2544]" : ""}`}
      >
        {totalComp} شركة
      </button>
      <button
        onClick={() => onFilter({ isActive: filters.isActive === "false" ? "" : "false", clientType: "" })}
        className={`${pillBase} bg-red-50 text-red-800 border-red-200 ${filters.isActive === "false" ? "ring-2 ring-[#0F2544] border-[#0F2544]" : ""}`}
      >
        {totalInactive} غير نشط
      </button>
    </div>
  );
}

// ── FiltersRow ────────────────────────────────────────────────────────────────
interface FiltersRowProps {
  filters: ClientsUiState["filters"];
  total: number;
  allTotal: number;
  onFilter: (payload: Partial<ClientsUiState["filters"]>) => void;
  onClear: () => void;
}

function FiltersRow({ filters, total, allTotal, onFilter, onClear }: FiltersRowProps) {
  const hasActive = Object.values(filters).some(Boolean);

  const inputCls =
    "h-9 rounded-lg border border-[#E4E2DC] bg-white text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/40 font-[Cairo,sans-serif] px-3";

  return (
    <div className="flex items-center gap-2 flex-wrap mb-4">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute top-1/2 -translate-y-1/2 right-3 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onFilter({ search: e.target.value })}
          placeholder="ابحث بالاسم أو الرقم القومي أو البريد الإلكتروني"
          className={`${inputCls} w-full pr-9`}
        />
      </div>

      {/* Type */}
      <select
        value={filters.clientType}
        onChange={(e) => onFilter({ clientType: e.target.value })}
        className={`${inputCls} min-w-[120px] cursor-pointer`}
      >
        <option value="">النوع — الكل</option>
        <option value="individual">فرد</option>
        <option value="company">شركة</option>
      </select>

      {/* Governorate */}
      <select
        value={filters.governorateId}
        onChange={(e) => onFilter({ governorateId: e.target.value })}
        className={`${inputCls} min-w-[120px] cursor-pointer`}
      >
        <option value="">المحافظة — الكل</option>
        {MOCK_GOVERNORATES.map((g) => (
          <option key={g._id} value={g._id}>
            {g.nameAr}
          </option>
        ))}
      </select>

      {/* Lawyer */}
      <select
        value={filters.assignedLawyerId}
        onChange={(e) => onFilter({ assignedLawyerId: e.target.value })}
        className={`${inputCls} min-w-[140px] cursor-pointer`}
      >
        <option value="">المحامي — الكل</option>
        {MOCK_LAWYERS.map((l) => (
          <option key={l._id} value={l._id}>
            {l.firstName} {l.lastName}
          </option>
        ))}
      </select>

      {/* Status */}
      <select
        value={filters.isActive}
        onChange={(e) => onFilter({ isActive: e.target.value })}
        className={`${inputCls} min-w-[120px] cursor-pointer`}
      >
        <option value="">الحالة — الكل</option>
        <option value="true">نشط</option>
        <option value="false">غير نشط</option>
      </select>

      {hasActive && (
        <button
          onClick={onClear}
          className="h-9 px-3 flex items-center gap-1.5 text-sm text-neutral-600 border border-[#E4E2DC] rounded-lg bg-white hover:bg-neutral-50 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          مسح الفلاتر
        </button>
      )}

      <span className="text-xs text-neutral-500 mr-auto">
        عرض {total} من أصل {allTotal} موكل
      </span>
    </div>
  );
}

// ── TableSkeleton ─────────────────────────────────────────────────────────────
function TableSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 bg-neutral-100 rounded-lg mb-2 animate-pulse" />
      ))}
    </div>
  );
}

// ── EmptyState ────────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}

function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-neutral-400" />
      </div>
      <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">{title}</h3>
      <p className="text-sm text-neutral-500 mb-6 max-w-xs">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="h-9 px-4 bg-[#0F2544] text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 hover:bg-[#071829] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {action.label}
        </button>
      )}
    </div>
  );
}

// ── RowActions (dropdown menu per row) ────────────────────────────────────────
interface RowActionsProps {
  client: IClientListItem;
  onDeactivate: () => void;
  onActivate: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onView: () => void;
  onAddPoa: () => void;
}

function RowActions({ client, onDeactivate, onActivate, onDelete, onEdit, onView, onAddPoa }: RowActionsProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const menuItemCls =
    "w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 rounded-md hover:bg-neutral-100 transition-colors font-[Cairo,sans-serif] text-right";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="w-8 h-8 flex items-center justify-center rounded-md border border-[#E4E2DC] bg-white hover:bg-neutral-50 text-neutral-500 transition-colors"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute left-0 top-9 min-w-[180px] bg-white border border-[#E4E2DC] rounded-xl shadow-lg z-50 py-1">
          <button onClick={() => { onView(); setOpen(false); }} className={menuItemCls}>
            <Eye className="w-3.5 h-3.5 shrink-0" /> عرض الملف الكامل
          </button>
          <button onClick={() => { onEdit(); setOpen(false); }} className={menuItemCls}>
            <Pencil className="w-3.5 h-3.5 shrink-0" /> تعديل البيانات
          </button>
          <button onClick={() => { onAddPoa(); setOpen(false); }} className={menuItemCls}>
            <ScrollText className="w-3.5 h-3.5 shrink-0" /> إضافة توكيل
          </button>

          <div className="h-px bg-[#E4E2DC] my-1" />

          {client.isActive ? (
            <button onClick={() => { onDeactivate(); setOpen(false); }} className={`${menuItemCls} text-orange-600 hover:bg-orange-50`}>
              <UserX className="w-3.5 h-3.5 shrink-0" /> إيقاف
            </button>
          ) : (
            <button onClick={() => { onActivate(); setOpen(false); }} className={`${menuItemCls} text-green-700 hover:bg-green-50`}>
              <UserCheck className="w-3.5 h-3.5 shrink-0" /> تفعيل
            </button>
          )}

          <div className="h-px bg-[#E4E2DC] my-1" />

          <button
            onClick={() => { if (client.activeCasesCount === 0) { onDelete(); setOpen(false); } }}
            disabled={client.activeCasesCount > 0}
            title={client.activeCasesCount > 0 ? "لا يمكن الحذف لوجود قضايا نشطة" : undefined}
            className={`${menuItemCls} text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent`}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" /> حذف الموكل
          </button>
        </div>
      )}
    </div>
  );
}

// ── ClientsTable ──────────────────────────────────────────────────────────────
interface ClientsTableProps {
  clients: IClientListItem[];
  total: number;
  page: number;
  limit: number;
  onPage: (p: number) => void;
  onOpenDialog: (mode: NonNullable<DialogMode>, clientId: string) => void;
  onNavigate: (id: string) => void;
  showToast: (msg: string, opts?: { type?: "success" | "error" | "info" }) => void;
}

function ClientsTable({ clients, total, page, limit, onPage, onOpenDialog, onNavigate, showToast }: ClientsTableProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const thCls = "py-3 px-4 text-right text-[11px] font-medium uppercase tracking-wider text-neutral-500 whitespace-nowrap";
  const tdCls = "px-4 align-middle";

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
              <th className={thCls}>الموكل</th>
              <th className={thCls}>المعرّف</th>
              <th className={thCls}>التواصل</th>
              <th className={thCls}>المحامي المسؤول</th>
              <th className={thCls}>القضايا</th>
              <th className={thCls}>الرصيد المستحق</th>
              <th className={thCls}>الحالة</th>
              <th className={thCls}>تاريخ الإضافة</th>
              <th className={thCls}></th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr
                key={client._id}
                onClick={() => onNavigate(client._id)}
                className={`h-14 border-b border-[#E4E2DC]/60 hover:bg-neutral-50/60 cursor-pointer transition-colors ${!client.isActive ? "opacity-60" : ""}`}
              >
                {/* Name */}
                <td className={tdCls}>
                  <div className="flex items-center gap-2.5">
                    <ClientAvatar client={client} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-[#0F2544] truncate max-w-[160px]">
                          {client.fullNameAr}
                        </span>
                        <ClientTypeBadge type={client.clientType} />
                      </div>
                      {client.fullNameEn && (
                        <p className="text-[11px] text-neutral-400 truncate max-w-[180px]">{client.fullNameEn}</p>
                      )}
                      {client.clientType === "company" && client.companyName && (
                        <p className="text-[11px] text-violet-600 font-medium truncate max-w-[180px]">{client.companyName}</p>
                      )}
                    </div>
                  </div>
                </td>

                {/* ID */}
                <td className={tdCls}>
                  {client.clientType === "individual" && client.nationalId ? (
                    <span title={client.nationalId}>
                      <MonoPill>{client.nationalId.substring(0, 8)}...</MonoPill>
                    </span>
                  ) : client.clientType === "company" && client.taxId ? (
                    <MonoPill>{client.taxId}</MonoPill>
                  ) : (
                    <span className="text-neutral-400">—</span>
                  )}
                </td>

                {/* Contact */}
                <td className={tdCls}>
                  <p dir="ltr" className="font-mono text-sm text-neutral-800">{client.phone}</p>
                  {client.email && (
                    <p className="text-[11px] text-neutral-400 truncate max-w-[160px]">{client.email}</p>
                  )}
                </td>

                {/* Lawyer */}
                <td className={tdCls}>
                  {client.assignedLawyer ? (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[10px] font-semibold shrink-0">
                        {client.assignedLawyer.firstName[0]}
                      </div>
                      <span className="text-sm">{client.assignedLawyer.firstName} {client.assignedLawyer.lastName}</span>
                    </div>
                  ) : (
                    <span className="text-neutral-400">—</span>
                  )}
                </td>

                {/* Cases */}
                <td className={tdCls}>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#0F2544]/8 text-[#0F2544] font-mono text-[11px] font-bold">
                    {client.activeCasesCount} نشطة
                  </span>
                  <p className="text-[11px] text-neutral-400 mt-0.5">من أصل {client.totalCasesCount}</p>
                </td>

                {/* Balance */}
                <td className={tdCls}>
                  {client.outstandingBalance > 0 ? (
                    <span className="text-sm font-semibold text-orange-600">
                      {formatCurrency(client.outstandingBalance)}
                    </span>
                  ) : (
                    <span className="text-xs text-green-600">لا يوجد</span>
                  )}
                </td>

                {/* Status */}
                <td className={tdCls}>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${client.isActive ? "bg-green-500" : "bg-red-500"}`} />
                    <span className={`text-xs ${client.isActive ? "text-green-700" : "text-red-600"}`}>
                      {client.isActive ? "نشط" : "غير نشط"}
                    </span>
                  </div>
                </td>

                {/* Date */}
                <td className={tdCls}>
                  <span className="font-mono text-[11px] text-neutral-400">{formatDate(client.createdAt)}</span>
                </td>

                {/* Actions */}
                <td
                  className={`${tdCls} text-left`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <RowActions
                    client={client}
                    onView={() => showToast(`عرض ملف: ${client.fullNameAr}`, { type: "info" })}
                    onEdit={() => showToast(`تعديل: ${client.fullNameAr}`, { type: "info" })}
                    onAddPoa={() => showToast(`إضافة توكيل لـ: ${client.fullNameAr}`, { type: "info" })}
                    onDeactivate={() => onOpenDialog("deactivate", client._id)}
                    onActivate={() => onOpenDialog("activate", client._id)}
                    onDelete={() => onOpenDialog("delete", client._id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-[#E4E2DC]">
        <span className="text-xs text-neutral-500">
          عرض {(page - 1) * limit + 1}–{Math.min(page * limit, total)} من {total}
        </span>
        <div className="flex items-center gap-1">
          <button
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-colors border ${
                p === page
                  ? "bg-[#0F2544] text-white border-[#0F2544]"
                  : "border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              {p}
            </button>
          ))}
          <button
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── ClientActionDialog ────────────────────────────────────────────────────────
interface ClientActionDialogProps {
  mode: NonNullable<DialogMode>;
  client: IClientListItem;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
}

function ClientActionDialog({ mode, client, onClose, onConfirm, isSubmitting }: ClientActionDialogProps) {
  const hasCases = client.activeCasesCount > 0;

  const dialogContent = {
    deactivate: {
      icon: <UserX className="w-5 h-5 text-orange-600" />,
      iconBg: "bg-orange-50",
      title: "إيقاف حساب الموكل",
      description: `هل تريد إيقاف حساب ${client.fullNameAr}؟ لن يؤثر ذلك على القضايا المرتبطة به. يمكن إعادة تفعيله لاحقاً.`,
      confirmLabel: "إيقاف الحساب",
      confirmCls: "bg-orange-600 hover:bg-orange-700 text-white",
    },
    activate: {
      icon: <UserCheck className="w-5 h-5 text-green-700" />,
      iconBg: "bg-green-50",
      title: "تفعيل حساب الموكل",
      description: `هل تريد إعادة تفعيل حساب ${client.fullNameAr}؟`,
      confirmLabel: "تفعيل الحساب",
      confirmCls: "bg-[#0F2544] hover:bg-[#071829] text-white",
    },
    delete: {
      icon: <Trash2 className="w-5 h-5 text-red-600" />,
      iconBg: "bg-red-50",
      title: hasCases ? "لا يمكن حذف هذا الموكل" : "حذف الموكل نهائياً",
      description: hasCases
        ? `لدى ${client.fullNameAr} ${client.activeCasesCount} قضية نشطة. أغلق جميع قضاياه أولاً ثم أعد المحاولة.`
        : `هل أنت متأكد من حذف ${client.fullNameAr}؟ سيتم حذف جميع بيانات الموكل. هذا الإجراء لا يمكن التراجع عنه.`,
      confirmLabel: "حذف نهائياً",
      confirmCls: "bg-red-600 hover:bg-red-700 text-white",
    },
  }[mode];

  return (
    <div
      className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-sm w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl ${dialogContent.iconBg} flex items-center justify-center shrink-0`}>
            {dialogContent.icon}
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-[#0F2544]">{dialogContent.title}</h3>
            <p className="text-sm text-neutral-500 mt-1.5 leading-relaxed">{dialogContent.description}</p>
          </div>
        </div>

        {mode === "delete" && hasCases && (
          <div className="mx-5 mb-4 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700">
              لا يمكن حذف موكل لديه قضايا نشطة
            </p>
          </div>
        )}

        <div className="px-5 pb-5 flex gap-2 border-t border-[#E4E2DC] pt-4">
          {!(mode === "delete" && hasCases) && (
            <button
              onClick={onConfirm}
              disabled={isSubmitting}
              className={`h-9 px-4 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-70 ${dialogContent.confirmCls}`}
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {dialogContent.confirmLabel}
            </button>
          )}
          <button
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-sm font-medium text-neutral-600 border border-[#E4E2DC] hover:bg-neutral-50 transition-colors"
          >
            {mode === "delete" && hasCases ? "حسناً، فهمت" : "إلغاء"}
          </button>
        </div>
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
  const rows: { label: string; key: keyof DevControls }[] = [
    { label: "تحميل", key: "simulateLoading" },
    { label: "خطأ", key: "simulateError" },
    { label: "فارغ", key: "simulateEmpty" },
  ];

  return (
    <div className="fixed bottom-4 left-4 bg-[#071829]/95 text-white rounded-xl p-3.5 z-50 min-w-[180px] backdrop-blur-sm">
      <p className="text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest mb-2.5">⚡ Dev Controls</p>
      {rows.map(({ label, key }) => (
        <div key={key} className="flex items-center justify-between mb-2 last:mb-0 gap-3">
          <span className="text-xs text-white/70">{label}</span>
          <button
            role="switch"
            aria-checked={controls[key]}
            onClick={() => onChange({ [key]: !controls[key] })}
            className={`relative w-8 h-[18px] rounded-full transition-colors ${controls[key] ? "bg-[#C9A84C]" : "bg-neutral-600"}`}
          >
            <span
              className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-all ${controls[key] ? "right-0.5" : "right-[14px]"}`}
            />
          </button>
        </div>
      ))}
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
interface ToastDisplayProps {
  toast: ToastState;
}

function ToastDisplay({ toast }: ToastDisplayProps) {
  const bg =
    toast.type === "success" ? "bg-[#1A7F5A]" : toast.type === "error" ? "bg-[#B91C1C]" : "bg-[#1D4ED8]";

  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[999] transition-all duration-300 ${toast.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"}`}
    >
      <div className={`${bg} text-white rounded-xl px-5 py-3 shadow-xl text-sm font-medium`}>
        {toast.message}
        {toast.description && <p className="text-white/80 text-xs mt-0.5">{toast.description}</p>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. CLIENT MANAGEMENT PAGE  (default export)
// ─────────────────────────────────────────────────────────────────────────────

export default function ClientsPage() {
  const [uiState, dispatch] = useReducer(clientsReducer, initialUiState);
  const [devControls, setDevControls] = useState<DevControls>({
    simulateLoading: false,
    simulateError: false,
    simulateEmpty: false,
  });
  const { toast, show: showToast } = useToast();

  // RTK Query hooks (simulated)
  const { data, isLoading, isError, refetch } = useGetClientsQuery(
    {
      page: uiState.pagination.page,
      limit: uiState.pagination.limit,
      search: uiState.filters.search,
      clientType: uiState.filters.clientType,
      governorateId: uiState.filters.governorateId,
      assignedLawyerId: uiState.filters.assignedLawyerId,
      isActive: uiState.filters.isActive,
    },
    devControls
  );

  const deactivateMutation = useDeactivateClientMutation();
  const activateMutation = useActivateClientMutation();
  const deleteMutation = useDeleteClientMutation();

  // Find selected client from mock data
  const selectedClient = uiState.selectedClientId
    ? MOCK_CLIENTS.find((c) => c._id === uiState.selectedClientId) ?? null
    : null;

  const isSubmitting =
    deactivateMutation.isLoading || activateMutation.isLoading || deleteMutation.isLoading;

  async function handleConfirmAction() {
    if (!selectedClient || !uiState.dialogMode) return;
    const id = selectedClient._id;
    const name = selectedClient.fullNameAr;

    try {
      if (uiState.dialogMode === "deactivate") {
        await deactivateMutation.mutate(id);
        showToast(`تم إيقاف حساب ${name} بنجاح`);
      } else if (uiState.dialogMode === "activate") {
        await activateMutation.mutate(id);
        showToast(`تم تفعيل حساب ${name} بنجاح`);
      } else if (uiState.dialogMode === "delete") {
        await deleteMutation.mutate(id);
        showToast(`تم حذف ${name} بنجاح`);
      }
      dispatch({ type: "CLOSE_DIALOG" });
      refetch();
    } catch (error) {
      const msg =
        (error as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      showToast("فشل الإجراء", { description: msg, type: "error" });
    }
  }

  function handleNavigate(id: string) {
    showToast(`الانتقال إلى ملف الموكل...`, { type: "info" });
    console.log(`[Navigate] /clients/${id}`);
  }

  const renderContent = () => {
    if (isLoading) return <TableSkeleton />;

    if (isError) {
      return (
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm">
          <EmptyState
            icon={AlertTriangle}
            title="تعذّر تحميل قائمة الموكلين"
            description="حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً."
            action={{ label: "إعادة المحاولة", onClick: refetch }}
          />
        </div>
      );
    }

    const clients = data?.data ?? [];
    const total = data?.total ?? 0;

    if (clients.length === 0) {
      const isFiltered = Object.values(uiState.filters).some(Boolean);
      return (
        <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm">
          <EmptyState
            icon={Users}
            title={isFiltered ? "لا توجد نتائج" : "لا يوجد موكلون بعد"}
            description={
              isFiltered
                ? "لم يتم العثور على موكلين يطابقون معايير البحث"
                : "ابدأ بإضافة أول موكل لمكتبك وإدارة قضاياه"
            }
            action={
              isFiltered
                ? { label: "مسح الفلاتر", onClick: () => dispatch({ type: "CLEAR_FILTERS" }) }
                : {
                    label: "إضافة موكل جديد",
                    onClick: () => showToast("الانتقال لصفحة إضافة موكل...", { type: "info" }),
                  }
            }
          />
        </div>
      );
    }

    return (
      <ClientsTable
        clients={clients}
        total={total}
        page={uiState.pagination.page}
        limit={uiState.pagination.limit}
        onPage={(p) => dispatch({ type: "SET_PAGE", payload: p })}
        onOpenDialog={(mode, clientId) => dispatch({ type: "OPEN_DIALOG", payload: { mode, clientId } })}
        onNavigate={handleNavigate}
        showToast={showToast}
      />
    );
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8F7F4] font-[Cairo,sans-serif]">
      <Sidebar />
      <Topbar />

      <main className="mr-[260px] mt-14 px-8 py-6">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الموكلون</h1>
            <p className="text-sm text-neutral-500 mt-1">إدارة موكلي المكتب والأفراد والشركات</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => showToast("جاري تحضير الملف...", { type: "info" })}
              className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium text-neutral-600 border border-[#E4E2DC] rounded-lg bg-white hover:bg-neutral-50 transition-colors"
            >
              <Download className="w-4 h-4" />
              تصدير
            </button>
            <button
              onClick={() => showToast("الانتقال لصفحة إضافة موكل جديد...", { type: "info" })}
              className="h-9 px-4 flex items-center gap-1.5 text-sm font-semibold text-white bg-[#0F2544] rounded-lg hover:bg-[#071829] transition-colors"
            >
              <Plus className="w-4 h-4" />
              إضافة موكل جديد
            </button>
          </div>
        </div>

        {/* Summary Pills */}
        <SummaryPills
          all={MOCK_CLIENTS}
          filters={uiState.filters}
          onFilter={(payload) => dispatch({ type: "SET_FILTER", payload })}
          onClear={() => dispatch({ type: "CLEAR_FILTERS" })}
        />

        {/* Filters */}
        <FiltersRow
          filters={uiState.filters}
          total={data?.total ?? MOCK_CLIENTS.length}
          allTotal={MOCK_CLIENTS.length}
          onFilter={(payload) => dispatch({ type: "SET_FILTER", payload })}
          onClear={() => dispatch({ type: "CLEAR_FILTERS" })}
        />

        {/* Content */}
        {renderContent()}
      </main>

      {/* Dialog */}
      {uiState.dialogMode !== null && selectedClient !== null && (
        <ClientActionDialog
          mode={uiState.dialogMode}
          client={selectedClient}
          onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
          onConfirm={handleConfirmAction}
          isSubmitting={isSubmitting}
        />
      )}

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
// 1. Replace mock hooks with real RTK Query imports:
//    import { useGetClientsQuery, useDeactivateClientMutation, ... }
//      from "@/features/clients/clientsApi";
//
// 2. Replace useReducer with useAppSelector / useAppDispatch from Redux store:
//    const uiState = useAppSelector(s => s.clients);
//    const dispatch = useAppDispatch();
//
// 3. Replace showToast with Sonner:
//    import { toast } from "sonner";
//    toast.success("تم بنجاح", { description: "..." });
//
// 4. Replace navigation handlers with Next.js router:
//    import { useRouter } from "next/navigation";
//    router.push(`/clients/${id}`);
//
// 5. Remove DevControlsPanel in production builds (process.env.NODE_ENV check).
//
// 6. Add tailwind.config.ts custom colors as per the manifesto:
//    brand: { navy: '#0F2544', dark: '#071829' }
//    accent: { gold: '#C9A84C' }
//    surface: { parchment: '#F8F7F4' }
//    border: { fog: '#E4E2DC' }
//
// 7. Add Cairo + JetBrains Mono to next/font or globals.css.
// ─────────────────────────────────────────────────────────────────────────────
