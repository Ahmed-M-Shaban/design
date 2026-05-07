"use client";

// ─────────────────────────────────────────────────────────────────────────────
// Screen 3.3 — Client Detail  (/clients/[clientId])
// Stack : Next.js 15 · Tailwind CSS v4 · TypeScript (strict)
// RTL   : dir="rtl"  lang="ar"
// Tabs  : Info · Cases · POAs · Tasks · Payments · Activity
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useReducer, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Bell, Search,
  ChevronLeft, Pencil, MoreHorizontal, Phone, Mail, MapPin,
  Building2, StickyNote, Trophy, AlertCircle, CheckCircle2,
  ExternalLink, FileText, Clock, UserX, UserCheck, Trash2,
  Plus, AlertTriangle, Loader2, RefreshCw, X, User,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type ClientType     = "individual" | "company";
type CaseStatus     = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
type PoaType        = "general" | "special";
type TaskStatus     = "pending" | "in_progress" | "completed" | "cancelled";
type TaskPriority   = "low" | "medium" | "high" | "urgent";
type PaymentType    = "fee" | "payment_received" | "expense" | "refund";
type PaymentMethod  = "cash" | "bank_transfer" | "paymob" | "check";
type ActivityType   =
  | "case_created" | "case_status_changed" | "session_scheduled"
  | "payment_received" | "task_created" | "task_completed"
  | "poa_added" | "document_uploaded" | "client_updated";
type TabKey = "info" | "cases" | "poas" | "tasks" | "payments" | "activity";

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
  createdBy: { _id: string; firstName: string; lastName: string };
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface IClientCase {
  _id: string;
  internalFileNumber: string;
  courtCaseNumber?: string;
  caseYear?: number;
  caseSubject: string;
  caseType?: string;
  status: CaseStatus;
  litigationDegree: "جزئي" | "ابتدائي" | "استئناف" | "نقض";
  court: { nameAr: string };
  department?: { nameAr: string };
  responsibleLawyer: { _id: string; firstName: string; lastName: string };
  filingDate?: string;
  totalFees: number;
  totalPaid: number;
  nextHearingDate?: string;
  createdAt: string;
}

interface IClientPoa {
  _id: string;
  poaNumber: string;
  poaYear: number;
  poaType: PoaType;
  notaryOffice: string;
  notaryOfficeCity?: string;
  issueDate: string;
  expiryDate?: string | null;
  scopeDescription?: string;
  isActive: boolean;
  documentUrl?: string;
  createdAt: string;
}

interface IClientTask {
  _id: string;
  title: string;
  taskType: string;
  case?: { _id: string; internalFileNumber: string };
  assignedTo: { _id: string; firstName: string; lastName: string };
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

interface IClientPayment {
  _id: string;
  type: PaymentType;
  amount: number;
  currency: string;
  description: string;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  invoiceNumber?: string | null;
  case: { _id: string; internalFileNumber: string };
  recordedBy: { _id: string; firstName: string; lastName: string };
}

interface IClientActivity {
  _id: string;
  type: ActivityType;
  description: string;
  performedBy: { firstName: string; lastName: string };
  meta?: string;
  createdAt: string;
}

interface IClientStats {
  totalCases: number;
  activeCases: number;
  wonCases: number;
  totalFees: number;
  totalPaid: number;
  outstandingBalance: number;
  totalPoas: number;
  activePoas: number;
  pendingTasks: number;
}

interface DevControlsState {
  simulateLoading: boolean;
  simulateError: boolean;
  clientType: ClientType;
  clientStatus: "active" | "inactive";
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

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
  createdBy: { _id: "u1", firstName: "محمد", lastName: "السيد" },
  notes: "موكل ذو أولوية — نزاعات تجارية متكررة مع موردين.",
  isActive: true,
  createdAt: "2024-01-10T09:00:00Z",
  updatedAt: "2025-02-20T14:00:00Z",
};

const MOCK_CLIENT_INDIVIDUAL: IClientDetail = {
  _id: "cl1",
  fullNameAr: "أحمد منصور كمال",
  fullNameEn: "Ahmed Mansour Kamal",
  clientType: "individual",
  nationalId: "29901011234567",
  phone: "+201012345678",
  email: "ahmed@email.com",
  governorate: { _id: "g1", nameAr: "القاهرة" },
  assignedLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
  createdBy: { _id: "u1", firstName: "محمد", lastName: "السيد" },
  notes: "موكل قديم — يفضل التواصل عبر الواتساب.",
  isActive: true,
  createdAt: "2024-03-15T10:00:00Z",
  updatedAt: "2025-01-10T11:00:00Z",
};

const MOCK_STATS: IClientStats = {
  totalCases: 5, activeCases: 3, wonCases: 1,
  totalFees: 65000, totalPaid: 41000, outstandingBalance: 24000,
  totalPoas: 2, activePoas: 1, pendingTasks: 3,
};

const MOCK_CASES: IClientCase[] = [
  {
    _id: "c1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥",
    caseYear: 2025, caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري",
    status: "active", litigationDegree: "ابتدائي",
    court: { nameAr: "محكمة القاهرة التجارية" },
    department: { nameAr: "الدائرة التجارية الثالثة" },
    responsibleLawyer: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    filingDate: "2025-01-15",
    totalFees: 25000, totalPaid: 15000,
    nextHearingDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    createdAt: "2025-01-15",
  },
  {
    _id: "c2", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٥٦٧/٢٠٢٤",
    caseYear: 2024, caseSubject: "دعوى مطالبة بسداد مديونية", caseType: "مدني",
    status: "adjourned", litigationDegree: "جزئي",
    court: { nameAr: "محكمة الجيزة الجزئية" },
    responsibleLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    filingDate: "2024-08-20",
    totalFees: 18000, totalPaid: 12000,
    createdAt: "2024-08-20",
  },
  {
    _id: "c3", internalFileNumber: "MLF-2024-041",
    caseSubject: "نزاع على علامة تجارية", caseType: "تجاري",
    status: "active", litigationDegree: "ابتدائي",
    court: { nameAr: "محكمة القاهرة الاقتصادية" },
    responsibleLawyer: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    totalFees: 12000, totalPaid: 8000,
    createdAt: "2024-05-10",
  },
  {
    _id: "c4", internalFileNumber: "MLF-2023-112",
    caseSubject: "استئناف حكم ابتدائي في قضية عمالية", caseType: "عمالي",
    status: "won", litigationDegree: "استئناف",
    court: { nameAr: "محكمة استئناف القاهرة" },
    responsibleLawyer: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    filingDate: "2023-11-01",
    totalFees: 7000, totalPaid: 7000,
    createdAt: "2023-11-01",
  },
  {
    _id: "c5", internalFileNumber: "MLF-2024-058",
    caseSubject: "دعوى فسخ عقد إيجار تجاري", caseType: "تجاري",
    status: "active", litigationDegree: "ابتدائي",
    court: { nameAr: "محكمة الجيزة الابتدائية" },
    responsibleLawyer: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    totalFees: 3000, totalPaid: 5000,
    createdAt: "2024-06-01",
  },
];

const MOCK_POAS: IClientPoa[] = [
  {
    _id: "p1", poaNumber: "١٢٣٤", poaYear: 2024, poaType: "general",
    notaryOffice: "التوثيق بالدقي", notaryOfficeCity: "الجيزة",
    issueDate: "2024-01-15", expiryDate: null,
    scopeDescription: "توكيل عام في جميع الشؤون القانونية والتقاضي أمام كافة المحاكم والجهات الرسمية وتوقيع العقود",
    isActive: true, documentUrl: "https://example.com/poa1.pdf",
    createdAt: "2024-01-15",
  },
  {
    _id: "p2", poaNumber: "٧٨٩", poaYear: 2023, poaType: "special",
    notaryOffice: "التوثيق بالجيزة", notaryOfficeCity: "الجيزة",
    issueDate: "2023-08-10", expiryDate: "2024-08-10",
    scopeDescription: "توكيل خاص للتقاضي في القضية رقم ٤٥٦/٢٠٢٣ أمام محكمة الجيزة الابتدائية",
    isActive: false, createdAt: "2023-08-10",
  },
];

const MOCK_TASKS: IClientTask[] = [
  {
    _id: "t1", title: "متابعة موعد الجلسة القادمة", taskType: "client_meeting",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047" },
    assignedTo: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    status: "pending", priority: "high",
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
    createdAt: "2025-04-01",
  },
  {
    _id: "t2", title: "استخراج شهادة ميلاد المفوض", taskType: "extract_certificate",
    case: { _id: "c2", internalFileNumber: "MLF-2024-089" },
    assignedTo: { _id: "u2", firstName: "رامي", lastName: "حسن" },
    status: "in_progress", priority: "urgent",
    dueDate: new Date(Date.now() - 1 * 86400000).toISOString(),
    createdAt: "2025-03-28",
  },
  {
    _id: "t3", title: "تجهيز مذكرة الدفع للمحكمة", taskType: "court_submission",
    case: { _id: "c3", internalFileNumber: "MLF-2024-041" },
    assignedTo: { _id: "u3", firstName: "نورا", lastName: "أحمد" },
    status: "pending", priority: "medium",
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    createdAt: "2025-03-25",
  },
  {
    _id: "t4", title: "إرسال إخطار رسمي للطرف الخصم", taskType: "serve_notice",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047" },
    assignedTo: { _id: "u1", firstName: "محمد", lastName: "السيد" },
    status: "completed", priority: "high",
    dueDate: new Date(Date.now() - 5 * 86400000).toISOString(),
    completedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    createdAt: "2025-03-20",
  },
];

const MOCK_PAYMENTS: IClientPayment[] = [
  {
    _id: "pay1", type: "fee", amount: 12000, currency: "EGP",
    description: "أتعاب المرحلة الأولى — قضية عقد التوريد",
    paymentMethod: "bank_transfer", paymentDate: "2025-01-20",
    invoiceNumber: "INV-2025-0047",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047" },
    recordedBy: { _id: "u1", firstName: "محمد", lastName: "السيد" },
  },
  {
    _id: "pay2", type: "payment_received", amount: 8000, currency: "EGP",
    description: "دفعة مقدمة من الموكل",
    paymentMethod: "cash", paymentDate: "2025-02-05",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047" },
    recordedBy: { _id: "u2", firstName: "رامي", lastName: "حسن" },
  },
  {
    _id: "pay3", type: "payment_received", amount: 7000, currency: "EGP",
    description: "قسط ثاني", paymentMethod: "bank_transfer",
    paymentDate: "2025-03-10",
    case: { _id: "c1", internalFileNumber: "MLF-2025-047" },
    recordedBy: { _id: "u1", firstName: "محمد", lastName: "السيد" },
  },
  {
    _id: "pay4", type: "expense", amount: 850, currency: "EGP",
    description: "رسوم قضائية وطوابع",
    paymentMethod: "cash", paymentDate: "2025-01-16",
    case: { _id: "c2", internalFileNumber: "MLF-2024-089" },
    recordedBy: { _id: "u1", firstName: "محمد", lastName: "السيد" },
  },
  {
    _id: "pay5", type: "fee", amount: 7000, currency: "EGP",
    description: "أتعاب قضية الاستئناف العمالي",
    paymentMethod: "check", paymentDate: "2023-11-05",
    case: { _id: "c4", internalFileNumber: "MLF-2023-112" },
    recordedBy: { _id: "u2", firstName: "رامي", lastName: "حسن" },
  },
];

const MOCK_ACTIVITY: IClientActivity[] = [
  {
    _id: "act1", type: "payment_received",
    description: "تم تسجيل دفعة مستلمة",
    performedBy: { firstName: "محمد", lastName: "السيد" },
    meta: "٧٬٠٠٠ ج.م. — MLF-2025-047",
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    _id: "act2", type: "session_scheduled",
    description: "تم جدولة جلسة قادمة",
    performedBy: { firstName: "محمد", lastName: "السيد" },
    meta: "MLF-2025-047 — ١٦ أبريل ٢٠٢٥",
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
  {
    _id: "act3", type: "task_created",
    description: "تم إنشاء مهمة جديدة",
    performedBy: { firstName: "نورا", lastName: "أحمد" },
    meta: "تجهيز مذكرة الدفع",
    createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
  },
  {
    _id: "act4", type: "case_created",
    description: "تم إضافة قضية جديدة",
    performedBy: { firstName: "محمد", lastName: "السيد" },
    meta: "MLF-2025-047 — نزاع تجاري",
    createdAt: "2025-01-15T09:00:00Z",
  },
  {
    _id: "act5", type: "poa_added",
    description: "تم إضافة توكيل جديد",
    performedBy: { firstName: "محمد", lastName: "السيد" },
    meta: "توكيل عام رقم ١٢٣٤/٢٠٢٤",
    createdAt: "2024-01-15T10:30:00Z",
  },
  {
    _id: "act6", type: "case_status_changed",
    description: "تم تحديث حالة قضية",
    performedBy: { firstName: "رامي", lastName: "حسن" },
    meta: "MLF-2023-112 → مكسوبة",
    createdAt: "2024-05-20T14:00:00Z",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 3. MOCK RTK QUERY HOOKS
// ─────────────────────────────────────────────────────────────────────────────

interface QueryResult<T> {
  data: T | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

function useMockQuery<T>(
  value: T,
  simLoading: boolean,
  simError: boolean,
  delay = 900
): QueryResult<T> {
  const [state, setState] = useState<QueryResult<T>>({
    data: undefined, isLoading: true, isError: false, refetch: () => void 0,
  });

  const load = useCallback(() => {
    setState((p) => ({ ...p, isLoading: true, isError: false, data: undefined }));
    const t = setTimeout(() => {
      if (simError) { setState((p) => ({ ...p, isLoading: false, isError: true })); return; }
      setState((p) => ({ ...p, isLoading: false, isError: false, data: value }));
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simLoading, simError, delay]);

  useEffect(() => {
    if (simLoading) { setState((p) => ({ ...p, isLoading: true, data: undefined })); return; }
    return load();
  }, [simLoading, load]);

  return { ...state, refetch: load };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const GOV_CODE_MAP: Record<string, string> = {
  "01": "القاهرة", "02": "الإسكندرية", "03": "بورسعيد", "04": "السويس",
  "11": "دمياط", "12": "الدقهلية", "13": "الشرقية", "14": "القليوبية",
  "16": "الغربية", "17": "المنوفية", "18": "البحيرة", "21": "الجيزة",
  "25": "أسيوط", "26": "سوهاج",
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

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function formatRelativeTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "الآن";
  if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
  if (diff < 604800) return `منذ ${Math.floor(diff / 86400)} يوم`;
  if (diff < 2592000) return `منذ ${Math.floor(diff / 604800)} أسبوع`;
  return `منذ ${Math.floor(diff / 2592000)} شهر`;
}

function getInitials(name: string): string {
  const p = name.trim().split(" ");
  return p.length >= 2 ? `${p[0]?.[0] ?? ""}${p[1]?.[0] ?? ""}` : name.substring(0, 2);
}

// Config maps
const CASE_STATUS: Record<CaseStatus, { cls: string; label: string }> = {
  active:   { cls: "bg-green-100 text-green-800",    label: "نشطة" },
  adjourned:{ cls: "bg-blue-100 text-blue-800",      label: "مؤجلة" },
  closed:   { cls: "bg-neutral-100 text-neutral-600",label: "مغلقة" },
  won:      { cls: "bg-emerald-100 text-emerald-800",label: "مكسوبة" },
  lost:     { cls: "bg-red-100 text-red-800",        label: "خاسرة" },
  settled:  { cls: "bg-purple-100 text-purple-800",  label: "تسوية" },
  archived: { cls: "bg-neutral-100 text-neutral-500",label: "مؤرشفة" },
};

const POA_TYPE: Record<PoaType, { cls: string; label: string }> = {
  general: { cls: "bg-amber-100 text-amber-800", label: "عام" },
  special: { cls: "bg-blue-100 text-blue-800",   label: "خاص" },
};

const TASK_STATUS: Record<TaskStatus, { cls: string; label: string }> = {
  pending:     { cls: "bg-amber-100 text-amber-800",  label: "معلقة" },
  in_progress: { cls: "bg-blue-100 text-blue-800",    label: "جارية" },
  completed:   { cls: "bg-green-100 text-green-800",  label: "مكتملة" },
  cancelled:   { cls: "bg-neutral-100 text-neutral-500",label: "ملغاة" },
};

const PAYMENT_TYPE: Record<PaymentType, { cls: string; label: string; dir: string }> = {
  fee:              { cls: "bg-blue-100 text-blue-800",    label: "أتعاب",          dir: "↑" },
  payment_received: { cls: "bg-green-100 text-green-800",  label: "دفعة مستلمة",    dir: "↓" },
  expense:          { cls: "bg-orange-100 text-orange-800",label: "مصروف",          dir: "↓" },
  refund:           { cls: "bg-purple-100 text-purple-800",label: "استرداد",        dir: "↑" },
};

const PAYMENT_METHOD: Record<PaymentMethod, { cls: string; label: string }> = {
  cash:          { cls: "bg-neutral-100 text-neutral-600",label: "نقداً" },
  bank_transfer: { cls: "bg-blue-100 text-blue-800",     label: "تحويل بنكي" },
  paymob:        { cls: "bg-violet-100 text-violet-800", label: "بايموب" },
  check:         { cls: "bg-amber-100 text-amber-800",   label: "شيك" },
};

const ACTIVITY_DOT: Record<ActivityType, string> = {
  case_created:        "bg-[#0F2544]",
  case_status_changed: "bg-[#0F2544]",
  session_scheduled:   "bg-blue-500",
  payment_received:    "bg-green-500",
  task_created:        "bg-amber-500",
  task_completed:      "bg-amber-500",
  poa_added:           "bg-violet-500",
  document_uploaded:   "bg-sky-500",
  client_updated:      "bg-neutral-500",
};

const TASK_TYPE_LABEL: Record<string, string> = {
  extract_certificate: "استخراج شهادة",
  file_appeal:         "تقديم استئناف",
  court_submission:    "تقديم للمحكمة",
  serve_notice:        "إخطار رسمي",
  client_meeting:      "اجتماع موكل",
  document_collection: "تجميع مستندات",
  other:               "أخرى",
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. TOAST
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
// 6. SHARED ATOMS
// ─────────────────────────────────────────────────────────────────────────────

function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>{children}</span>;
}

function MonoPill({ children }: { children: React.ReactNode }) {
  return <code className="font-mono text-[12px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded">{children}</code>;
}

function EmptyState({ icon: Icon, title, desc, action }: { icon: React.ElementType; title: string; desc: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-neutral-400" />
      </div>
      <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">{title}</h3>
      <p className="text-sm text-neutral-500 mb-5 max-w-xs">{desc}</p>
      {action && (
        <button onClick={action.onClick} className="h-9 px-4 bg-[#0F2544] text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 hover:bg-[#071829] transition-colors">
          <Plus className="w-4 h-4" />{action.label}
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. SHELL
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
        <span className="text-[#0F2544] font-semibold truncate max-w-[200px]">{clientName}</span>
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
// 8. HERO CARD
// ─────────────────────────────────────────────────────────────────────────────

interface HeroCardProps {
  client: IClientDetail;
  onEdit: () => void;
  onAction: (action: string) => void;
}

function ClientHeroCard({ client, onEdit, onAction }: HeroCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const isCompany = client.clientType === "company";

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-6 mb-5">
      <div className="flex items-start justify-between gap-4">
        {/* Avatar + Info */}
        <div className="flex items-start gap-5">
          <div className={`w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0 ${isCompany ? "bg-violet-100" : "bg-sky-100"} ${!client.isActive ? "grayscale opacity-60" : ""}`}>
            {isCompany
              ? <Building2 className="w-8 h-8 text-violet-600" />
              : <span className="text-sky-700 text-xl font-bold">{getInitials(client.fullNameAr)}</span>}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <h1 className="text-xl font-bold text-[#0F2544]">{client.fullNameAr}</h1>
              <Badge cls={isCompany ? "bg-violet-100 text-violet-800" : "bg-sky-100 text-sky-800"}>
                {isCompany ? "شركة / جهة" : "فرد"}
              </Badge>
              {!client.isActive && <Badge cls="bg-red-100 text-red-700">غير نشط</Badge>}
            </div>

            {isCompany && (
              <p className="text-sm text-violet-600 font-medium mb-0.5">{client.companyName}</p>
            )}
            {client.fullNameEn && (
              <p className="text-sm text-neutral-400 mb-2">{client.fullNameEn}</p>
            )}

            {/* Contact pills */}
            <div className="flex items-center gap-3 flex-wrap mt-1.5">
              <span className="flex items-center gap-1.5 text-xs text-neutral-600 bg-neutral-50 border border-[#E4E2DC] rounded-full px-3 py-1">
                <Phone className="w-3 h-3 text-neutral-400" />
                <span className="font-mono" dir="ltr">{client.phone}</span>
              </span>
              {client.email && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-600 bg-neutral-50 border border-[#E4E2DC] rounded-full px-3 py-1">
                  <Mail className="w-3 h-3 text-neutral-400" />{client.email}
                </span>
              )}
              {client.governorate && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-600 bg-neutral-50 border border-[#E4E2DC] rounded-full px-3 py-1">
                  <MapPin className="w-3 h-3 text-neutral-400" />{client.governorate.nameAr}
                </span>
              )}
            </div>

            <p className="text-xs text-neutral-400 mt-2">
              أضيف بواسطة {client.createdBy.firstName} {client.createdBy.lastName} | {formatDate(client.createdAt)}
            </p>

            {client.notes && (
              <div className="flex items-start gap-2 mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3 max-w-xl">
                <StickyNote className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 leading-relaxed">{client.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={onEdit} className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium text-[#0F2544] border-2 border-[#0F2544] rounded-lg hover:bg-[#0F2544]/5 transition-colors">
            <Pencil className="w-4 h-4" />تعديل البيانات
          </button>
          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenuOpen((o) => !o)} className="w-9 h-9 flex items-center justify-center border border-[#E4E2DC] rounded-lg bg-white hover:bg-neutral-50 text-neutral-600 transition-colors">
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <div className="absolute left-0 top-10 min-w-[180px] bg-white border border-[#E4E2DC] rounded-xl shadow-lg z-50 py-1">
                {[
                  { icon: Briefcase, label: "إضافة قضية", key: "add_case" },
                  { icon: ScrollText, label: "إضافة توكيل", key: "add_poa" },
                  { icon: CheckSquare, label: "إضافة مهمة", key: "add_task" },
                ].map(({ icon: Icon, label, key }) => (
                  <button key={key} onClick={() => { onAction(key); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 rounded-md hover:bg-neutral-100 transition-colors font-[Cairo,sans-serif] text-right">
                    <Icon className="w-3.5 h-3.5 shrink-0" />{label}
                  </button>
                ))}
                <div className="h-px bg-[#E4E2DC] my-1" />
                {client.isActive
                  ? <button onClick={() => { onAction("deactivate"); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-orange-600 rounded-md hover:bg-orange-50 font-[Cairo,sans-serif] text-right">
                      <UserX className="w-3.5 h-3.5 shrink-0" />إيقاف الموكل
                    </button>
                  : <button onClick={() => { onAction("activate"); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-green-700 rounded-md hover:bg-green-50 font-[Cairo,sans-serif] text-right">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />تفعيل الموكل
                    </button>}
                <div className="h-px bg-[#E4E2DC] my-1" />
                <button onClick={() => { onAction("delete"); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 rounded-md hover:bg-red-50 font-[Cairo,sans-serif] text-right">
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />حذف الموكل
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. STATS ROW
// ─────────────────────────────────────────────────────────────────────────────

function ClientStatsRow({ stats }: { stats: IClientStats }) {
  const cards = [
    {
      label: "القضايا النشطة",
      value: <span className="text-2xl font-bold text-[#0F2544]">{stats.activeCases}<span className="text-sm font-normal text-neutral-400"> / {stats.totalCases}</span></span>,
      sub: `${stats.activeCases} نشطة من أصل ${stats.totalCases}`,
      icon: Briefcase, iconCls: "text-[#0F2544] bg-[#0F2544]/8",
    },
    {
      label: "القضايا المكسوبة",
      value: <span className="text-2xl font-bold text-emerald-700">{stats.wonCases}</span>,
      sub: "قضية مكسوبة",
      icon: Trophy, iconCls: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "الأتعاب الكلية",
      value: <span className="text-xl font-bold text-[#0F2544]">{formatCurrency(stats.totalFees)}</span>,
      sub: `تحصّل: ${formatCurrency(stats.totalPaid)}`,
      subCls: "text-green-600",
      icon: Wallet, iconCls: "text-[#0F2544] bg-[#0F2544]/8",
    },
    {
      label: "الرصيد المستحق",
      value: stats.outstandingBalance > 0
        ? <span className="text-xl font-bold text-orange-600">{formatCurrency(stats.outstandingBalance)}</span>
        : <span className="text-xl font-bold text-green-600">لا يوجد</span>,
      icon: stats.outstandingBalance > 0 ? AlertCircle : CheckCircle2,
      iconCls: stats.outstandingBalance > 0 ? "text-orange-500 bg-orange-50" : "text-green-600 bg-green-50",
    },
    {
      label: "التوكيلات",
      value: <span className="text-2xl font-bold text-amber-700">{stats.activePoas}<span className="text-sm font-normal text-neutral-400"> / {stats.totalPoas}</span></span>,
      sub: `${stats.activePoas} توكيل نشط`,
      icon: ScrollText, iconCls: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div className="grid grid-cols-5 gap-4 mb-5">
      {cards.map(({ label, value, sub, subCls, icon: Icon, iconCls }) => (
        <div key={label} className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4 text-center">
          <div className={`w-9 h-9 rounded-lg ${iconCls} flex items-center justify-center mx-auto mb-3`}>
            <Icon className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider mb-1">{label}</p>
          <div className="mb-1">{value}</div>
          {sub && <p className={`text-[11px] ${subCls ?? "text-neutral-400"}`}>{sub}</p>}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. TAB 1 — INFO
// ─────────────────────────────────────────────────────────────────────────────

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-2.5 border-b border-[#E4E2DC]/50 last:border-0">
      <span className="text-xs text-neutral-500 w-36 shrink-0 pt-0.5">{label}</span>
      <div className="flex-1 text-sm text-neutral-800">{children}</div>
    </div>
  );
}

function InfoTab({ client }: { client: IClientDetail }) {
  const isCompany = client.clientType === "company";
  const parsed = client.nationalId ? parseNationalId(client.nationalId) : null;

  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Left: client data */}
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-5">
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">بيانات الموكل</h3>
        <InfoRow label="النوع">
          <Badge cls={isCompany ? "bg-violet-100 text-violet-800" : "bg-sky-100 text-sky-800"}>
            {isCompany ? "شركة / جهة" : "فرد"}
          </Badge>
        </InfoRow>

        {isCompany && (
          <>
            <InfoRow label="اسم الشركة"><span className="font-medium">{client.companyName ?? "—"}</span></InfoRow>
            <InfoRow label="الرقم الضريبي">
              {client.taxId ? <MonoPill>{client.taxId}</MonoPill> : <span className="text-neutral-400">—</span>}
            </InfoRow>
          </>
        )}

        {!isCompany && client.nationalId && (
          <InfoRow label="الرقم القومي">
            <div>
              <MonoPill>{client.nationalId}</MonoPill>
              {parsed?.isValid && (
                <div className="mt-1.5 bg-sky-50 border border-sky-200 rounded-md p-2 flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3 text-sky-500 shrink-0" />
                  <p className="text-[11px] text-sky-700">
                    <span className="font-medium">الميلاد:</span> {parsed.birthDate}
                    {parsed.governorate && <> | <span className="font-medium">المحافظة:</span> {parsed.governorate}</>}
                  </p>
                </div>
              )}
            </div>
          </InfoRow>
        )}

        <InfoRow label="الهاتف الأساسي">
          <span className="font-mono" dir="ltr">{client.phone}</span>
        </InfoRow>
        <InfoRow label="الهاتف الثانوي">
          {client.phone2 ? <span className="font-mono" dir="ltr">{client.phone2}</span> : <span className="text-neutral-400">—</span>}
        </InfoRow>
        <InfoRow label="البريد الإلكتروني">
          {client.email ?? <span className="text-neutral-400">—</span>}
        </InfoRow>
        <InfoRow label="المحافظة">
          {client.governorate?.nameAr ?? <span className="text-neutral-400">—</span>}
        </InfoRow>
        <InfoRow label="العنوان">
          {client.address ?? <span className="text-neutral-400">—</span>}
        </InfoRow>
      </div>

      {/* Right: file settings */}
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-5">
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">إعدادات الملف</h3>
        <InfoRow label="المحامي المسؤول">
          {client.assignedLawyer ? (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[10px] font-semibold">
                {client.assignedLawyer.firstName[0]}
              </div>
              <span>{client.assignedLawyer.firstName} {client.assignedLawyer.lastName}</span>
            </div>
          ) : <span className="text-neutral-400">—</span>}
        </InfoRow>
        <InfoRow label="تاريخ الإضافة">
          <span className="font-mono text-sm">{formatDate(client.createdAt)}</span>
        </InfoRow>
        <InfoRow label="آخر تحديث">
          <span className="font-mono text-sm">{formatDate(client.updatedAt)}</span>
        </InfoRow>
        <InfoRow label="الحالة">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${client.isActive ? "bg-green-500" : "bg-red-500"}`} />
            <span className={`text-sm ${client.isActive ? "text-green-700" : "text-red-600"}`}>
              {client.isActive ? "نشط" : "غير نشط"}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">لتغيير الحالة استخدم القائمة أعلاه</p>
        </InfoRow>

        {client.notes && (
          <div className="mt-4 pt-4 border-t border-[#E4E2DC]">
            <p className="text-xs font-medium text-neutral-500 mb-2">ملاحظات</p>
            <p className="text-sm text-neutral-700 leading-relaxed">{client.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. TAB 2 — CASES
// ─────────────────────────────────────────────────────────────────────────────

function CasesTab({ cases, onAdd }: { cases: IClientCase[]; onAdd: () => void }) {
  const [filter, setFilter] = useState<CaseStatus | "all">("all");
  const filters: { key: CaseStatus | "all"; label: string }[] = [
    { key: "all", label: "الكل" }, { key: "active", label: "نشطة" },
    { key: "adjourned", label: "مؤجلة" }, { key: "closed", label: "مغلقة" },
    { key: "won", label: "مكسوبة" },
  ];
  const filtered = filter === "all" ? cases : cases.filter((c) => c.status === filter);

  const thCls = "py-3 px-4 text-right text-[11px] font-medium uppercase tracking-wider text-neutral-500 whitespace-nowrap";
  const tdCls = "px-4 align-middle text-sm";

  if (cases.length === 0) return <EmptyState icon={Briefcase} title="لا توجد قضايا لهذا الموكل" desc="ابدأ بإضافة أول قضية" action={{ label: "إضافة قضية", onClick: onAdd }} />;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {filters.map(({ key, label }) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filter === key ? "bg-[#0F2544] text-white border-[#0F2544]" : "bg-white text-neutral-600 border-[#E4E2DC] hover:border-[#0F2544]/30"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                <th className={thCls}>رقم الملف</th>
                <th className={thCls}>موضوع القضية</th>
                <th className={thCls}>درجة التقاضي</th>
                <th className={thCls}>المحكمة</th>
                <th className={thCls}>المحامي</th>
                <th className={thCls}>الجلسة القادمة</th>
                <th className={thCls}>الرصيد</th>
                <th className={thCls}>الحالة</th>
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const balance = c.totalFees - c.totalPaid;
                const st = CASE_STATUS[c.status];
                return (
                  <tr key={c._id} className="h-14 border-b border-[#E4E2DC]/60 hover:bg-neutral-50/60 cursor-pointer transition-colors">
                    <td className={tdCls}><MonoPill>{c.internalFileNumber}</MonoPill></td>
                    <td className={`${tdCls} max-w-[200px]`}><p className="truncate font-medium">{c.caseSubject}</p></td>
                    <td className={tdCls}><span className="text-xs bg-[#0F2544]/8 text-[#0F2544] px-2 py-0.5 rounded-full font-medium">{c.litigationDegree}</span></td>
                    <td className={tdCls}><span className="text-neutral-500 text-xs">{c.court.nameAr}</span></td>
                    <td className={tdCls}><span className="text-xs">{c.responsibleLawyer.firstName} {c.responsibleLawyer.lastName}</span></td>
                    <td className={tdCls}>
                      {c.nextHearingDate
                        ? <span className="font-mono text-xs text-blue-700 font-medium">{formatDate(c.nextHearingDate)}</span>
                        : <span className="text-neutral-400 text-xs">—</span>}
                    </td>
                    <td className={tdCls}>
                      <span className={`text-xs font-semibold ${balance > 0 ? "text-orange-600" : balance < 0 ? "text-green-600" : "text-neutral-500"}`}>
                        {balance === 0 ? "مسدّد" : formatCurrency(Math.abs(balance))}
                      </span>
                    </td>
                    <td className={tdCls}><Badge cls={st.cls}>{st.label}</Badge></td>
                    <td className={tdCls}><ExternalLink className="w-4 h-4 text-neutral-400 hover:text-[#0F2544]" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. TAB 3 — POAs
// ─────────────────────────────────────────────────────────────────────────────

function PoaCard({ poa, onAction }: { poa: IClientPoa; onAction: (action: string, id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const now = Date.now();
  const expiry = poa.expiryDate ? new Date(poa.expiryDate).getTime() : null;
  const isExpired = expiry !== null && expiry < now;
  const isExpiringSoon = expiry !== null && !isExpired && (expiry - now) < 30 * 86400000;

  const pt = POA_TYPE[poa.poaType];
  const scope = poa.scopeDescription ?? "";
  const truncated = scope.length > 100 && !expanded;

  return (
    <div className={`bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-5 ${!poa.isActive ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <Badge cls={pt.cls}>{pt.label}</Badge>
          <span className={`flex items-center gap-1 text-[11px] font-medium ${poa.isActive ? "text-green-700" : "text-neutral-500"}`}>
            <span className={`w-2 h-2 rounded-full ${poa.isActive ? "bg-green-500" : "bg-neutral-400"}`} />
            {poa.isActive ? "نشط" : "غير نشط"}
          </span>
          {isExpired && <Badge cls="bg-red-100 text-red-700">منتهي</Badge>}
          {isExpiringSoon && <Badge cls="bg-amber-100 text-amber-700">ينتهي قريباً</Badge>}
        </div>
        <div className="relative">
          <button onClick={() => setMenuOpen((o) => !o)} className="w-7 h-7 flex items-center justify-center rounded text-neutral-400 hover:bg-neutral-100">
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute left-0 top-8 min-w-[140px] bg-white border border-[#E4E2DC] rounded-xl shadow-lg py-1 z-50">
              {["عرض", "تعديل", "حذف"].map((l) => (
                <button key={l} onClick={() => { onAction(l, poa._id); setMenuOpen(false); }}
                  className={`w-full text-right px-3 py-2 text-sm hover:bg-neutral-100 transition-colors font-[Cairo,sans-serif] ${l === "حذف" ? "text-red-600 hover:bg-red-50" : "text-neutral-700"}`}>
                  {l}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <p className="font-mono text-lg font-bold text-[#0F2544] mb-0.5">
        توكيل رقم {poa.poaNumber} / {poa.poaYear}
      </p>
      <p className="text-sm text-neutral-500 mb-3">
        {poa.notaryOffice}{poa.notaryOfficeCity ? ` — ${poa.notaryOfficeCity}` : ""}
      </p>

      <div className="flex items-center gap-4 mb-3 flex-wrap">
        <span className="flex items-center gap-1.5 text-sm text-neutral-600">
          <CalendarDays className="w-3.5 h-3.5 text-neutral-400" />
          صدر في: <span className="font-mono">{formatDate(poa.issueDate)}</span>
        </span>
        {poa.expiryDate ? (
          <span className={`flex items-center gap-1.5 text-sm ${isExpired ? "text-red-600 line-through" : "text-neutral-600"}`}>
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            ينتهي في: <span className="font-mono">{formatDate(poa.expiryDate)}</span>
          </span>
        ) : (
          <span className="text-sm text-neutral-400 italic">غير محدود المدة</span>
        )}
      </div>

      {scope && (
        <div className="mb-3">
          <p className="text-[11px] font-medium text-neutral-500 mb-1">نطاق التوكيل:</p>
          <p className="text-sm text-neutral-700 leading-relaxed">
            {truncated ? scope.substring(0, 100) + "..." : scope}
          </p>
          {scope.length > 100 && (
            <button onClick={() => setExpanded((e) => !e)} className="text-xs text-[#0F2544] font-medium mt-1 hover:underline">
              {expanded ? "عرض أقل" : "عرض المزيد"}
            </button>
          )}
        </div>
      )}

      <div className="pt-3 border-t border-[#E4E2DC]">
        {poa.documentUrl ? (
          <a href={poa.documentUrl} target="_blank" rel="noreferrer"
            className={`flex items-center gap-1.5 text-sm font-medium ${isExpired ? "text-neutral-400 line-through" : "text-[#C9A84C]"} hover:underline`}>
            <FileText className="w-4 h-4" />عرض المستند
          </a>
        ) : (
          <p className="text-xs text-neutral-400">لا يوجد مستند مرفق</p>
        )}
      </div>
    </div>
  );
}

function PoasTab({ poas, onAdd, onAction }: { poas: IClientPoa[]; onAdd: () => void; onAction: (action: string, id: string) => void }) {
  if (poas.length === 0) return <EmptyState icon={ScrollText} title="لا توجد توكيلات لهذا الموكل" desc="أضف أول توكيل لهذا الموكل" action={{ label: "إضافة توكيل", onClick: onAdd }} />;
  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={onAdd} className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium text-[#0F2544] border border-[#0F2544] rounded-lg hover:bg-[#0F2544]/5 transition-colors">
          <Plus className="w-4 h-4" />إضافة توكيل
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {poas.map((poa) => <PoaCard key={poa._id} poa={poa} onAction={onAction} />)}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. TAB 4 — TASKS
// ─────────────────────────────────────────────────────────────────────────────

const PRIORITY_DOT: Record<TaskPriority, string> = {
  low: "bg-neutral-400", medium: "bg-blue-500", high: "bg-orange-500", urgent: "bg-red-500",
};

function TaskItem({ task }: { task: IClientTask }) {
  const now = Date.now();
  const due = task.dueDate ? new Date(task.dueDate).getTime() : null;
  const overdueDays = due && !task.completedAt ? Math.floor((now - due) / 86400000) : 0;
  const st = TASK_STATUS[task.status];

  return (
    <div className="flex items-start gap-4 p-4 bg-white rounded-xl border border-[#E4E2DC] shadow-sm mb-3">
      <span className={`w-2 h-2 rounded-full ${PRIORITY_DOT[task.priority]} mt-2 shrink-0`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-sm font-semibold text-neutral-800 truncate">{task.title}</p>
          <Badge cls={st.cls}>{st.label}</Badge>
        </div>
        <div className="flex items-center gap-3 text-xs text-neutral-500 mb-0.5">
          {task.case && <MonoPill>{task.case.internalFileNumber}</MonoPill>}
          <span>{TASK_TYPE_LABEL[task.taskType] ?? task.taskType}</span>
        </div>
        <p className="text-xs text-neutral-400">مُكلَّف: {task.assignedTo.firstName} {task.assignedTo.lastName}</p>
      </div>
      <div className="shrink-0 text-left">
        {task.completedAt ? (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="text-xs">{formatDate(task.completedAt)}</span>
          </div>
        ) : overdueDays > 0 ? (
          <span className="text-xs text-red-600 font-medium">متأخرة {overdueDays} يوم</span>
        ) : task.dueDate ? (
          <span className="text-xs text-neutral-500">مستحقة: {formatDate(task.dueDate)}</span>
        ) : null}
      </div>
    </div>
  );
}

function TasksTab({ tasks, onAdd }: { tasks: IClientTask[]; onAdd: () => void }) {
  const [filter, setFilter] = useState<TaskStatus | "all">("all");
  const filters: { key: TaskStatus | "all"; label: string }[] = [
    { key: "all", label: "الكل" }, { key: "pending", label: "معلقة" },
    { key: "in_progress", label: "جارية" }, { key: "completed", label: "مكتملة" },
    { key: "cancelled", label: "ملغاة" },
  ];
  const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  if (tasks.length === 0) return <EmptyState icon={CheckSquare} title="لا توجد مهام لهذا الموكل" desc="أضف أول مهمة مرتبطة بهذا الموكل" action={{ label: "إضافة مهمة", onClick: onAdd }} />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          {filters.map(({ key, label }) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filter === key ? "bg-[#0F2544] text-white border-[#0F2544]" : "bg-white text-neutral-600 border-[#E4E2DC] hover:border-[#0F2544]/30"}`}>
              {label}
            </button>
          ))}
        </div>
        <button onClick={onAdd} className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium text-[#0F2544] border border-[#0F2544] rounded-lg hover:bg-[#0F2544]/5 transition-colors">
          <Plus className="w-4 h-4" />إضافة مهمة
        </button>
      </div>
      {filtered.length === 0
        ? <p className="text-sm text-neutral-400 text-center py-12">لا توجد مهام بهذه الحالة</p>
        : filtered.map((t) => <TaskItem key={t._id} task={t} />)}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. TAB 5 — PAYMENTS
// ─────────────────────────────────────────────────────────────────────────────

function PaymentsSummaryStrip({ stats }: { stats: IClientStats }) {
  return (
    <div className="flex items-center gap-6 bg-neutral-50 rounded-xl border border-[#E4E2DC] p-4 mb-4 flex-wrap">
      <div>
        <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider mb-0.5">إجمالي الأتعاب</p>
        <p className="text-base font-bold text-[#0F2544]">{formatCurrency(stats.totalFees)}</p>
      </div>
      <div className="w-px h-8 bg-[#E4E2DC]" />
      <div>
        <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider mb-0.5">إجمالي المحصّل</p>
        <p className="text-base font-bold text-green-600">{formatCurrency(stats.totalPaid)}</p>
      </div>
      <div className="w-px h-8 bg-[#E4E2DC]" />
      <div>
        <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider mb-0.5">الرصيد المستحق</p>
        <p className={`text-base font-bold ${stats.outstandingBalance > 0 ? "text-orange-600" : "text-green-600"}`}>
          {stats.outstandingBalance > 0 ? formatCurrency(stats.outstandingBalance) : "لا يوجد"}
        </p>
      </div>
    </div>
  );
}

function PaymentsTab({ payments, stats }: { payments: IClientPayment[]; stats: IClientStats }) {
  const [filter, setFilter] = useState<PaymentType | "all">("all");
  const filters: { key: PaymentType | "all"; label: string }[] = [
    { key: "all", label: "الكل" }, { key: "fee", label: "أتعاب" },
    { key: "payment_received", label: "دفعات مستلمة" }, { key: "expense", label: "مصروفات" },
    { key: "refund", label: "استردادات" },
  ];
  const filtered = filter === "all" ? payments : payments.filter((p) => p.type === filter);

  const amtCls: Record<PaymentType, string> = {
    fee:              "text-[#0F2544] font-semibold",
    payment_received: "text-green-600 font-semibold",
    expense:          "text-orange-600",
    refund:           "text-purple-600",
  };

  const thCls = "py-3 px-4 text-right text-[11px] font-medium uppercase tracking-wider text-neutral-500 whitespace-nowrap";
  const tdCls = "px-4 align-middle text-sm";

  if (payments.length === 0) return (
    <>
      <PaymentsSummaryStrip stats={stats} />
      <EmptyState icon={Wallet} title="لا توجد معاملات مالية" desc="لم يتم تسجيل أي معاملات مالية لهذا الموكل بعد" />
    </>
  );

  return (
    <div>
      <PaymentsSummaryStrip stats={stats} />
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {filters.map(({ key, label }) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${filter === key ? "bg-[#0F2544] text-white border-[#0F2544]" : "bg-white text-neutral-600 border-[#E4E2DC] hover:border-[#0F2544]/30"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                <th className={thCls}>النوع</th>
                <th className={thCls}>الوصف</th>
                <th className={thCls}>القضية</th>
                <th className={thCls}>المبلغ</th>
                <th className={thCls}>طريقة الدفع</th>
                <th className={thCls}>التاريخ</th>
                <th className={thCls}>رقم الفاتورة</th>
                <th className={thCls}>سجّله</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const pt = PAYMENT_TYPE[p.type];
                const pm = PAYMENT_METHOD[p.paymentMethod];
                return (
                  <tr key={p._id} className="h-14 border-b border-[#E4E2DC]/60 hover:bg-neutral-50/60 transition-colors">
                    <td className={tdCls}>
                      <Badge cls={pt.cls}>{pt.label}</Badge>
                    </td>
                    <td className={`${tdCls} max-w-[200px]`}>
                      <p className="truncate text-neutral-700">{p.description}</p>
                    </td>
                    <td className={tdCls}><MonoPill>{p.case.internalFileNumber}</MonoPill></td>
                    <td className={tdCls}>
                      <span className={amtCls[p.type]}>
                        {pt.dir} {formatCurrency(p.amount)}
                      </span>
                    </td>
                    <td className={tdCls}><Badge cls={pm.cls}>{pm.label}</Badge></td>
                    <td className={tdCls}><span className="font-mono text-xs text-neutral-500">{formatDate(p.paymentDate)}</span></td>
                    <td className={tdCls}>
                      {p.invoiceNumber ? <MonoPill>{p.invoiceNumber}</MonoPill> : <span className="text-neutral-400">—</span>}
                    </td>
                    <td className={tdCls}><span className="text-xs text-neutral-500">{p.recordedBy.firstName}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. TAB 6 — ACTIVITY
// ─────────────────────────────────────────────────────────────────────────────

function ActivityTimeline({ activities }: { activities: IClientActivity[] }) {
  if (activities.length === 0) return <EmptyState icon={Clock} title="لا يوجد سجل نشاط بعد" desc="ستظهر هنا جميع التغييرات والإجراءات المتعلقة بهذا الموكل" />;

  return (
    <div className="relative">
      {/* Vertical line on right (RTL) */}
      <div className="absolute right-[5px] top-0 bottom-0 w-px bg-[#E4E2DC]" />
      {activities.map((act) => {
        const dot = ACTIVITY_DOT[act.type];
        return (
          <div key={act._id} className="relative flex items-start gap-4 mb-4 pr-8">
            <div className={`absolute right-0 top-4 w-3 h-3 rounded-full ${dot} border-2 border-white shadow-sm`} />
            <div className="flex-1 bg-white rounded-xl border border-[#E4E2DC] shadow-sm p-4">
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="text-sm font-medium text-neutral-800">{act.description}</p>
                <span className="text-xs text-neutral-400 shrink-0 whitespace-nowrap">{formatRelativeTime(act.createdAt)}</span>
              </div>
              {act.meta && <p className="text-xs text-[#C9A84C] font-medium mb-1">{act.meta}</p>}
              <p className="text-xs text-neutral-500">
                {act.performedBy.firstName} {act.performedBy.lastName}
                <span className="text-neutral-300 mx-1.5">·</span>
                <span className="font-mono">{formatDate(act.createdAt)}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. EDIT CLIENT DIALOG (Screen 3.4 inline)
// ─────────────────────────────────────────────────────────────────────────────

const editSchema = z.object({
  fullNameAr: z.string().min(3, "الاسم بالعربية مطلوب (٣ أحرف على الأقل)"),
  fullNameEn: z.string().optional().or(z.literal("")),
  companyName: z.string().optional().or(z.literal("")),
  taxId: z.string().optional().or(z.literal("")),
  phone: z.string().regex(/^\+20[0-9]{10}$/, "مثال: +201012345678"),
  phone2: z.string().optional().or(z.literal("")),
  email: z.string().email("بريد إلكتروني غير صالح").optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  governorateId: z.string().optional().or(z.literal("")),
  assignedLawyerId: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});

type EditFormValues = z.infer<typeof editSchema>;

const MOCK_GOVERNORATES = [
  { _id: "g1", nameAr: "القاهرة" }, { _id: "g2", nameAr: "الجيزة" },
  { _id: "g3", nameAr: "الإسكندرية" }, { _id: "g4", nameAr: "الدقهلية" },
];

const MOCK_LAWYERS_EDIT = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];

interface EditDialogProps {
  client: IClientDetail;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  showToast: (msg: string, opts?: { description?: string; type?: "success" | "error" | "info" }) => void;
}

function EditClientDialog({ client, isOpen, onClose, onSuccess, showToast }: EditDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const isCompany = client.clientType === "company";

  const form = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      fullNameAr: client.fullNameAr,
      fullNameEn: client.fullNameEn ?? "",
      companyName: client.companyName ?? "",
      taxId: client.taxId ?? "",
      phone: client.phone,
      phone2: client.phone2 ?? "",
      email: client.email ?? "",
      address: client.address ?? "",
      governorateId: client.governorate?._id ?? "",
      assignedLawyerId: client.assignedLawyer?._id ?? "",
      notes: client.notes ?? "",
    },
  });

  if (!isOpen) return null;

  const inputCls = "w-full h-10 rounded-lg border border-[#E4E2DC] bg-white px-3 text-sm font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 focus:border-[#0F2544]/50 disabled:bg-neutral-50";
  const selectCls = "w-full h-10 rounded-lg border border-[#E4E2DC] bg-white px-3 text-sm font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 cursor-pointer disabled:bg-neutral-50";
  const labelCls = "block text-xs font-medium text-neutral-700 mb-1";
  const { formState: { errors }, register, handleSubmit } = form;

  const onSubmit = async (values: EditFormValues) => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSubmitting(false);
    console.log("[Mock PATCH] /clients/", client._id, values);
    showToast("تم تحديث بيانات الموكل بنجاح");
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <div>
            <h2 className="text-[15px] font-bold text-[#0F2544]">تعديل بيانات الموكل</h2>
            <p className="text-xs text-neutral-500 mt-0.5">{client.fullNameAr}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          <form id="edit-form" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-2 gap-4">
              {isCompany && (
                <div className="col-span-2">
                  <label className={labelCls}>اسم الشركة / الجهة <span className="text-red-500">*</span></label>
                  <input {...register("companyName")} disabled={submitting} className={inputCls} />
                  {errors.companyName && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.companyName.message}</p>}
                </div>
              )}

              <div>
                <label className={labelCls}>{isCompany ? "اسم جهة التواصل بالعربية" : "الاسم الكامل بالعربية"} <span className="text-red-500">*</span></label>
                <input {...register("fullNameAr")} disabled={submitting} className={inputCls} />
                {errors.fullNameAr && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.fullNameAr.message}</p>}
              </div>

              <div>
                <label className={labelCls}>{isCompany ? "اسم جهة التواصل بالإنجليزية" : "الاسم الكامل بالإنجليزية"}</label>
                <input {...register("fullNameEn")} disabled={submitting} dir="ltr" className={inputCls} />
              </div>

              {isCompany && (
                <div>
                  <label className={labelCls}>الرقم الضريبي</label>
                  <input {...register("taxId")} disabled={submitting} dir="ltr" className={`${inputCls} font-mono`} />
                </div>
              )}

              <div>
                <label className={labelCls}>رقم الهاتف الأساسي <span className="text-red-500">*</span></label>
                <input {...register("phone")} disabled={submitting} dir="ltr" className={`${inputCls} font-mono`} />
                {errors.phone && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.phone.message}</p>}
              </div>

              <div>
                <label className={labelCls}>رقم الهاتف الثانوي</label>
                <input {...register("phone2")} disabled={submitting} dir="ltr" className={`${inputCls} font-mono`} />
              </div>

              <div>
                <label className={labelCls}>البريد الإلكتروني</label>
                <input {...register("email")} type="email" disabled={submitting} dir="ltr" className={inputCls} />
                {errors.email && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.email.message}</p>}
              </div>

              <div>
                <label className={labelCls}>المحافظة</label>
                <select {...register("governorateId")} disabled={submitting} className={selectCls}>
                  <option value="">اختر المحافظة</option>
                  {MOCK_GOVERNORATES.map((g) => <option key={g._id} value={g._id}>{g.nameAr}</option>)}
                </select>
              </div>

              <div className="col-span-2">
                <label className={labelCls}>العنوان التفصيلي</label>
                <input {...register("address")} disabled={submitting} className={inputCls} />
              </div>

              <div>
                <label className={labelCls}>المحامي المسؤول</label>
                <select {...register("assignedLawyerId")} disabled={submitting} className={selectCls}>
                  <option value="">اختر محامياً</option>
                  {MOCK_LAWYERS_EDIT.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
                </select>
              </div>

              <div className="col-span-2">
                <label className={labelCls}>ملاحظات</label>
                <textarea {...register("notes")} disabled={submitting} rows={3}
                  className="w-full rounded-lg border border-[#E4E2DC] px-3 py-2.5 text-sm font-[Cairo,sans-serif] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-y disabled:bg-neutral-50" />
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button type="submit" form="edit-form" disabled={submitting}
            className="h-9 px-5 flex items-center gap-2 text-sm font-semibold text-white bg-[#0F2544] rounded-lg hover:bg-[#071829] transition-colors disabled:opacity-60">
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "حفظ التغييرات"}
          </button>
          <button onClick={onClose} disabled={submitting}
            className="h-9 px-4 text-sm font-medium text-neutral-600 border border-[#E4E2DC] rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 17. DEV CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

function DevControlsPanel({ controls, onChange }: { controls: DevControlsState; onChange: (p: Partial<DevControlsState>) => void }) {
  const toggles: { key: keyof DevControlsState; label: string; type?: "boolean" }[] = [
    { key: "simulateLoading", label: "تحميل", type: "boolean" },
    { key: "simulateError",   label: "خطأ",   type: "boolean" },
  ];

  return (
    <div className="fixed bottom-4 left-4 bg-[#071829]/95 text-white rounded-xl p-3.5 z-50 min-w-[200px] backdrop-blur-sm">
      <p className="text-[10px] font-bold text-[#C9A84C] uppercase tracking-widest mb-2.5">⚡ Dev Controls</p>
      {toggles.map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between mb-2 gap-3">
          <span className="text-xs text-white/70">{label}</span>
          <button role="switch" aria-checked={controls[key] as boolean} onClick={() => onChange({ [key]: !controls[key] })}
            className={`relative w-8 h-[18px] rounded-full transition-colors ${controls[key] ? "bg-[#C9A84C]" : "bg-neutral-600"}`}>
            <span className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-all ${controls[key] ? "right-0.5" : "right-[14px]"}`} />
          </button>
        </div>
      ))}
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
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-white/70">الحالة</span>
        <div className="flex gap-1">
          {(["active", "inactive"] as const).map((s) => (
            <button key={s} onClick={() => onChange({ clientStatus: s })}
              className={`text-[10px] px-2 py-1 rounded ${controls.clientStatus === s ? "bg-[#C9A84C] text-[#071829]" : "bg-neutral-700 text-white/60"}`}>
              {s === "active" ? "نشط" : "غير نشط"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 18. PAGE SKELETON
// ─────────────────────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-[#E4E2DC] h-40 animate-pulse" />
      <div className="grid grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-[#E4E2DC] h-24 animate-pulse" />
        ))}
      </div>
      <div className="bg-white rounded-xl border border-[#E4E2DC] h-80 animate-pulse" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 19. CLIENT DETAIL PAGE  (default export)
// ─────────────────────────────────────────────────────────────────────────────

const TABS: { key: TabKey; label: string }[] = [
  { key: "info",     label: "المعلومات الشخصية" },
  { key: "cases",    label: "القضايا" },
  { key: "poas",     label: "التوكيلات" },
  { key: "tasks",    label: "المهام" },
  { key: "payments", label: "المدفوعات" },
  { key: "activity", label: "سجل النشاط" },
];

export default function ClientDetailPage() {
  const [devControls, setDevControls] = useState<DevControlsState>({
    simulateLoading: false,
    simulateError: false,
    clientType: "company",
    clientStatus: "active",
  });
  const [activeTab, setActiveTab] = useState<TabKey>("info");
  const [editOpen, setEditOpen] = useState(false);
  const { toast, show: showToast } = useToast();

  // Derive mock client from dev controls
  const baseClient = devControls.clientType === "company" ? MOCK_CLIENT_COMPANY : MOCK_CLIENT_INDIVIDUAL;
  const mockClient: IClientDetail = { ...baseClient, isActive: devControls.clientStatus === "active" };

  // Simulated queries
  const clientQ  = useMockQuery(mockClient, devControls.simulateLoading, devControls.simulateError);
  const statsQ   = useMockQuery(MOCK_STATS, devControls.simulateLoading, devControls.simulateError, 1000);
  const casesQ   = useMockQuery(MOCK_CASES, devControls.simulateLoading, devControls.simulateError, 1100);
  const poasQ    = useMockQuery(MOCK_POAS, devControls.simulateLoading, devControls.simulateError, 1100);
  const tasksQ   = useMockQuery(MOCK_TASKS, devControls.simulateLoading, devControls.simulateError, 1100);
  const paymentsQ= useMockQuery(MOCK_PAYMENTS, devControls.simulateLoading, devControls.simulateError, 1100);
  const activityQ= useMockQuery(MOCK_ACTIVITY, devControls.simulateLoading, devControls.simulateError, 1100);

  const isLoading = clientQ.isLoading;
  const isError   = clientQ.isError;
  const client    = clientQ.data;

  function handleAction(action: string) {
    showToast(`الإجراء: ${action}`, { type: "info" });
  }

  const renderTabContent = () => {
    if (!client) return null;
    switch (activeTab) {
      case "info":
        return <InfoTab client={client} />;
      case "cases":
        return <CasesTab cases={casesQ.data ?? []} onAdd={() => handleAction("add_case")} />;
      case "poas":
        return <PoasTab poas={poasQ.data ?? []} onAdd={() => handleAction("add_poa")} onAction={(a, id) => showToast(`${a} توكيل ${id}`, { type: "info" })} />;
      case "tasks":
        return <TasksTab tasks={tasksQ.data ?? []} onAdd={() => handleAction("add_task")} />;
      case "payments":
        return <PaymentsTab payments={paymentsQ.data ?? []} stats={statsQ.data ?? MOCK_STATS} />;
      case "activity":
        return <ActivityTimeline activities={activityQ.data ?? []} />;
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8F7F4] font-[Cairo,sans-serif]">
      <Sidebar />
      <Topbar clientName={client?.fullNameAr ?? "..."} />

      <main className="mr-[260px] mt-14 px-8 py-6">
        {isLoading ? (
          <PageSkeleton />
        ) : isError ? (
          <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm">
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center mb-4">
                <AlertTriangle className="w-7 h-7 text-amber-500" />
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل بيانات الموكل</h3>
              <p className="text-sm text-neutral-500 mb-5">حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً.</p>
              <button onClick={clientQ.refetch} className="h-9 px-4 flex items-center gap-2 text-sm font-medium text-neutral-600 border border-[#E4E2DC] rounded-lg hover:bg-neutral-50 transition-colors">
                <RefreshCw className="w-4 h-4" />إعادة المحاولة
              </button>
            </div>
          </div>
        ) : client ? (
          <>
            {/* Hero */}
            <ClientHeroCard client={client} onEdit={() => setEditOpen(true)} onAction={handleAction} />

            {/* Stats */}
            {statsQ.data && <ClientStatsRow stats={statsQ.data} />}

            {/* Tabs */}
            <div className="bg-white rounded-xl border border-[#E4E2DC] shadow-sm">
              {/* Tab bar */}
              <div className="flex border-b border-[#E4E2DC] px-2 overflow-x-auto">
                {TABS.map(({ key, label }) => (
                  <button key={key} onClick={() => setActiveTab(key)}
                    className={`px-5 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px ${
                      activeTab === key
                        ? "border-[#0F2544] text-[#0F2544]"
                        : "border-transparent text-neutral-500 hover:text-neutral-800"
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
              {/* Tab content */}
              <div className="p-6">{renderTabContent()}</div>
            </div>
          </>
        ) : null}
      </main>

      {/* Edit Dialog (Screen 3.4 inline) */}
      {client && (
        <EditClientDialog
          client={client}
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          onSuccess={() => clientQ.refetch()}
          showToast={showToast}
        />
      )}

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
// 1. Replace all useMockQuery() calls with real RTK Query hooks:
//    import { useGetClientByIdQuery, useGetClientStatsQuery, ... }
//      from "@/features/clients/clientsApi";
//
// 2. Replace showToast with Sonner:
//    import { toast } from "sonner";
//
// 3. Replace console.log("[Navigate]"...) / console.log("[Mock PATCH]"...) with:
//    import { useRouter } from "next/navigation";
//    const [updateClient] = useUpdateClientMutation();
//    await updateClient({ id, body }).unwrap();
//    router.push("/clients");
//
// 4. The page receives `params.clientId` from Next.js:
//    export default function Page({ params }: { params: { clientId: string } }) {
//      const { data: client } = useGetClientByIdQuery(params.clientId);
//    }
//
// 5. Tab URL hashing — in real project use searchParams:
//    const searchParams = useSearchParams();
//    const tab = searchParams.get("tab") as TabKey ?? "info";
//    router.push(`/clients/${id}?tab=${key}`, { scroll: false });
//
// 6. Extract EditClientDialog to its own file:
//    src/features/clients/components/EditClientDialog.tsx
//
// 7. Remove DevControlsPanel in production builds.
// ─────────────────────────────────────────────────────────────────────────────
