"use client";

import React, { useReducer, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  Pencil, MoreHorizontal, CalendarPlus, Plus, FileUp, XCircle,
  Archive, Trash2, AlertTriangle, CheckCircle2, UserX, UserCheck,
  StickyNote, FolderOpen, History, RefreshCw, Loader2, AlertCircle,
  Receipt, Building2,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

// ─── TYPES ─────────────────────────────────────────────────────────────────────

export type CaseStatus       = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
export type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";
export type SessionStatus    = "scheduled" | "attended" | "adjourned" | "postponed" | "cancelled";
export type TaskStatus       = "pending" | "in_progress" | "completed" | "cancelled";
export type TaskPriority     = "low" | "medium" | "high" | "urgent";
export type TaskType         = "extract_certificate" | "file_appeal" | "court_submission" | "serve_notice" | "client_meeting" | "document_collection" | "other";
export type PaymentType      = "fee" | "payment_received" | "expense" | "refund";
export type PaymentMethod    = "cash" | "bank_transfer" | "paymob" | "check";

export interface IUserRef   { _id: string; firstName: string; lastName: string; }
export interface IClientRef { _id: string; fullNameAr: string; clientType: "individual" | "company"; companyName?: string; phone: string; }
export interface ICourtRef  { _id: string; nameAr: string; courtType: string; }
export interface IDepartmentRef { _id: string; nameAr: string; specialization: string; }
export interface IPoaRef    { _id: string; poaNumber: string; poaYear: number; poaType: "general" | "special"; }
export interface ICaseDocument { name: string; url: string; uploadedBy: IUserRef; uploadedAt: string; }

export interface ICase {
  _id: string; tenant: string;
  internalFileNumber: string; courtCaseNumber?: string; caseYear?: number;
  litigationDegree: LitigationDegree; court: ICourtRef; department?: IDepartmentRef;
  caseSubject: string; caseType?: string; status: CaseStatus;
  client: IClientRef; poa?: IPoaRef | null;
  opponentName?: string; opponentLawyer?: string; opponentAddress?: string;
  responsibleLawyer: IUserRef; assignedLawyers: IUserRef[];
  filingDate?: string; closedAt?: string | null;
  totalFees: number; totalPaid: number; totalExpenses: number;
  description?: string; notes?: string;
  documents: ICaseDocument[];
  createdBy: IUserRef; createdAt: string; updatedAt: string;
}

export interface ISession {
  _id: string; case: string; hearingDate: string;
  court: ICourtRef; department?: IDepartmentRef; courtRoom?: string;
  status: SessionStatus; outcome?: string; nextHearingDate?: string | null;
  adjournmentReason?: string; attendedBy?: IUserRef | null;
  reminderSentAt?: string | null; notes?: string;
  createdBy: IUserRef; createdAt: string;
}

export interface ICaseTask {
  _id: string; title: string; taskType: TaskType;
  assignedTo: IUserRef; assignedBy: IUserRef;
  status: TaskStatus; priority: TaskPriority;
  dueDate: string | null; completedAt: string | null; notes?: string;
}

export interface ICasePayment {
  _id: string; type: PaymentType; amount: number; currency: string;
  description: string; paymentMethod: PaymentMethod; paymentDate: string;
  paymobOrderId?: string | null; invoiceNumber?: string | null;
  receiptUrl?: string | null; recordedBy: IUserRef;
}

export interface ICaseActivity {
  _id: string;
  type: "status_changed" | "session_added" | "document_uploaded" | "payment_recorded" | "task_created" | "task_completed" | "lawyer_assigned" | "case_created" | "note_added";
  description: string; meta: string; performedBy: IUserRef; createdAt: string;
}

// ─── MOCK DATA ──────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد",  lastName: "السيد" },
  { _id: "u2", firstName: "رامي",  lastName: "حسن"   },
  { _id: "u3", firstName: "نورا",  lastName: "أحمد"  },
];

const MOCK_COURTS: ICourtRef[] = [
  { _id: "ct1", nameAr: "محكمة القاهرة الابتدائية",        courtType: "ابتدائي" },
  { _id: "ct2", nameAr: "محكمة استئناف القاهرة",           courtType: "استئناف" },
  { _id: "ct3", nameAr: "محكمة القاهرة التجارية",          courtType: "تجاري"   },
  { _id: "ct4", nameAr: "محكمة الجيزة الابتدائية",         courtType: "ابتدائي" },
  { _id: "ct5", nameAr: "محكمة العمال بالقاهرة",           courtType: "عمالي"   },
  { _id: "ct6", nameAr: "محكمة القاهرة الجزئية — المعادي", courtType: "جزئي"   },
];

const MOCK_DEPARTMENTS: IDepartmentRef[] = [
  { _id: "d1", nameAr: "الدائرة المدنية الأولى",    specialization: "مدني"        },
  { _id: "d2", nameAr: "الدائرة التجارية الثالثة",  specialization: "تجاري"       },
  { _id: "d3", nameAr: "دائرة الأحوال الشخصية",    specialization: "أحوال شخصية" },
  { _id: "d4", nameAr: "الدائرة الجنائية الثانية",  specialization: "جنائي"       },
  { _id: "d5", nameAr: "دائرة العمال",              specialization: "عمالي"       },
];

const MOCK_CLIENTS_REF: IClientRef[] = [
  { _id: "cl1", fullNameAr: "أحمد منصور كمال",                clientType: "individual", phone: "+201012345678" },
  { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير",    clientType: "company",    phone: "+20222345678",  companyName: "شركة النيل" },
  { _id: "cl3", fullNameAr: "سارة علي محمود",                 clientType: "individual", phone: "+201234567890" },
  { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر",              clientType: "individual", phone: "+201567890123" },
  { _id: "cl5", fullNameAr: "مجموعة الفجر للاستثمار العقاري", clientType: "company",    phone: "+20333456789",  companyName: "مجموعة الفجر" },
];

const MOCK_POAS_REF: IPoaRef[] = [
  { _id: "poa1", poaNumber: "و/٤٥٢١", poaYear: 2024, poaType: "general" },
  { _id: "poa2", poaNumber: "و/٧٧٨٣", poaYear: 2025, poaType: "special" },
  { _id: "poa3", poaNumber: "ت/١١٠٢", poaYear: 2024, poaType: "special" },
];

const MOCK_CASES: ICase[] = [
  { _id: "c1", tenant: "t1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseYear: 2025, litigationDegree: "ابتدائي", court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", status: "active", client: MOCK_CLIENTS_REF[1]!, poa: MOCK_POAS_REF[0]!, opponentName: "شركة الأمل للمقاولات", opponentLawyer: "أ/ محمود عبد الله", opponentAddress: "٤ شارع التحرير، وسط البلد، القاهرة", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!], filingDate: "2025-01-08", closedAt: null, totalFees: 15000, totalPaid: 8000, totalExpenses: 1200, description: "نزاع حول عقد توريد بضاعة لم يتم تسليمها في الموعد المحدد مع مطالبة بالتعويض عن الأضرار", notes: "الموكل يطالب بالتعويض الكامل + التسليم الفوري أو الفسخ مع التعويض", documents: [{ name: "عقد التوريد الأصلي.pdf", url: "#", uploadedBy: MOCK_LAWYERS[0]!, uploadedAt: "2025-01-08" }, { name: "إشعار الإخلال بالعقد.pdf", url: "#", uploadedBy: MOCK_LAWYERS[1]!, uploadedAt: "2025-01-10" }], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-03-15" },
  { _id: "c2", tenant: "t1", internalFileNumber: "MLF-2025-031", courtCaseNumber: "٧٨٩/٢٠٢٥", caseYear: 2025, litigationDegree: "ابتدائي", court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, caseSubject: "دعوى إخلاء مسكن لعدم سداد الإيجار", caseType: "مدني", status: "adjourned", client: MOCK_CLIENTS_REF[0]!, poa: MOCK_POAS_REF[2]!, opponentName: "سعيد محمد عوض", responsibleLawyer: MOCK_LAWYERS[1]!, assignedLawyers: [MOCK_LAWYERS[1]!], filingDate: "2025-01-20", closedAt: null, totalFees: 6000, totalPaid: 6000, totalExpenses: 400, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-20", updatedAt: "2025-02-28" },
  { _id: "c3", tenant: "t1", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseYear: 2024, litigationDegree: "استئناف", court: MOCK_COURTS[1]!, department: MOCK_DEPARTMENTS[0]!, caseSubject: "استئناف حكم ابتدائي — دعوى استرداد أموال", caseType: "تجاري", status: "won", client: MOCK_CLIENTS_REF[1]!, poa: MOCK_POAS_REF[0]!, opponentName: "شركة البناء الحديث", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!], filingDate: "2024-06-15", closedAt: "2024-12-20", totalFees: 22000, totalPaid: 22000, totalExpenses: 2800, documents: [{ name: "صحيفة الاستئناف.pdf", url: "#", uploadedBy: MOCK_LAWYERS[0]!, uploadedAt: "2024-06-15" }], createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-06-15", updatedAt: "2024-12-20" },
  { _id: "c4", tenant: "t1", internalFileNumber: "MLF-2024-055", caseYear: 2024, litigationDegree: "ابتدائي", court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[2]!, caseSubject: "قضية طلاق وحضانة أطفال", caseType: "أحوال شخصية", status: "settled", client: MOCK_CLIENTS_REF[2]!, poa: null, opponentName: "محمود فريد سالم", responsibleLawyer: MOCK_LAWYERS[2]!, assignedLawyers: [MOCK_LAWYERS[2]!], filingDate: "2024-03-10", closedAt: "2024-11-05", totalFees: 8500, totalPaid: 8500, totalExpenses: 600, documents: [], createdBy: MOCK_LAWYERS[2]!, createdAt: "2024-03-10", updatedAt: "2024-11-05" },
  { _id: "c5", tenant: "t1", internalFileNumber: "MLF-2024-031", caseYear: 2024, litigationDegree: "ابتدائي", court: MOCK_COURTS[4]!, caseSubject: "نزاع عمالي — فصل تعسفي وحرمان من مكافأة نهاية الخدمة", caseType: "عمالي", status: "won", client: MOCK_CLIENTS_REF[1]!, opponentName: "شركة الخليج للتصنيع", responsibleLawyer: MOCK_LAWYERS[1]!, assignedLawyers: [MOCK_LAWYERS[1]!], filingDate: "2024-02-10", closedAt: "2024-09-30", totalFees: 8000, totalPaid: 8000, totalExpenses: 500, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-02-10", updatedAt: "2024-09-30" },
  { _id: "c6", tenant: "t1", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥", caseYear: 2025, litigationDegree: "جزئي", court: MOCK_COURTS[5]!, caseSubject: "مطالبة بدين — شيك مرتجع", caseType: "جنائي", status: "active", client: MOCK_CLIENTS_REF[3]!, poa: MOCK_POAS_REF[2]!, opponentName: "كريم أنور حسين", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!], filingDate: "2025-02-20", closedAt: null, totalFees: 4500, totalPaid: 0, totalExpenses: 0, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-20", updatedAt: "2025-03-01" },
  { _id: "c7", tenant: "t1", internalFileNumber: "MLF-2023-008", caseYear: 2023, litigationDegree: "نقض", court: { _id: "ct7", nameAr: "محكمة النقض", courtType: "نقض" }, caseSubject: "طعن بالنقض على حكم استئنافي — نزاع عقاري", caseType: "عقاري", status: "lost", client: MOCK_CLIENTS_REF[4]!, opponentName: "مصطفى سمير الدين", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!], filingDate: "2023-05-01", closedAt: "2024-01-15", totalFees: 35000, totalPaid: 35000, totalExpenses: 5200, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2023-05-01", updatedAt: "2024-01-15" },
  { _id: "c8", tenant: "t1", internalFileNumber: "MLF-2022-044", caseYear: 2022, litigationDegree: "ابتدائي", court: MOCK_COURTS[3]!, caseSubject: "نزاع ميراث — قسمة تركة", caseType: "أحوال شخصية", status: "archived", client: MOCK_CLIENTS_REF[0]!, responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [], filingDate: "2022-08-15", closedAt: "2023-06-20", totalFees: 12000, totalPaid: 12000, totalExpenses: 1100, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2022-08-15", updatedAt: "2023-06-20" },
];

const MOCK_SESSIONS: ISession[] = [
  { _id: "s1", case: "c1", hearingDate: new Date(Date.now() + 3 * 86400000).toISOString(), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "قاعة ٥", status: "scheduled", attendedBy: null, notes: "الجلسة الرابعة — مرافعة ختامية", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10" },
  { _id: "s2", case: "c1", hearingDate: new Date(Date.now() - 30 * 86400000).toISOString(), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, status: "attended", outcome: "تم سماع شهادة الشهود وتأجيل النطق بالحكم", nextHearingDate: new Date(Date.now() + 3 * 86400000).toISOString(), attendedBy: MOCK_LAWYERS[0]!, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-08" },
  { _id: "s3", case: "c1", hearingDate: new Date(Date.now() - 60 * 86400000).toISOString(), court: MOCK_COURTS[2]!, status: "adjourned", adjournmentReason: "تأجيل لإعلان الخصم", nextHearingDate: new Date(Date.now() - 30 * 86400000).toISOString(), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08" },
  { _id: "s4", case: "c1", hearingDate: new Date(Date.now() - 90 * 86400000).toISOString(), court: MOCK_COURTS[2]!, status: "attended", outcome: "تقديم صحيفة الدعوى وإيداع المستندات", attendedBy: MOCK_LAWYERS[0]!, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08" },
];

const MOCK_TASKS: ICaseTask[] = [
  { _id: "t1", title: "إعداد مذكرة المرافعة الختامية", taskType: "court_submission", assignedTo: MOCK_LAWYERS[0]!, assignedBy: MOCK_LAWYERS[0]!, status: "in_progress", priority: "urgent", dueDate: new Date(Date.now() + 2 * 86400000).toISOString(), completedAt: null, notes: "يجب تسليمها قبل الجلسة القادمة بـ 24 ساعة" },
  { _id: "t2", title: "تحضير قائمة المستندات للمحكمة", taskType: "document_collection", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!, status: "pending", priority: "high", dueDate: new Date(Date.now() + 5 * 86400000).toISOString(), completedAt: null },
  { _id: "t3", title: "إعلان الخصم بصحيفة الدعوى", taskType: "serve_notice", assignedTo: MOCK_LAWYERS[1]!, assignedBy: MOCK_LAWYERS[0]!, status: "completed", priority: "high", dueDate: new Date(Date.now() - 80 * 86400000).toISOString(), completedAt: new Date(Date.now() - 75 * 86400000).toISOString() },
];

const MOCK_PAYMENTS: ICasePayment[] = [
  { _id: "pay1", type: "fee",              amount: 15000, currency: "EGP", description: "أتعاب المحاكمة — الدرجة الابتدائية",    paymentMethod: "cash",          paymentDate: "2025-01-08", invoiceNumber: null,           recordedBy: MOCK_LAWYERS[0]! },
  { _id: "pay2", type: "payment_received", amount: 8000,  currency: "EGP", description: "دفعة أولى من الأتعاب",                  paymentMethod: "bank_transfer", paymentDate: "2025-01-20", invoiceNumber: "INV-2025-0041", recordedBy: MOCK_LAWYERS[0]! },
  { _id: "pay3", type: "expense",          amount: 800,   currency: "EGP", description: "رسوم دمغة وقيد المحكمة",                paymentMethod: "cash",          paymentDate: "2025-01-09", invoiceNumber: null,           recordedBy: MOCK_LAWYERS[1]! },
  { _id: "pay4", type: "expense",          amount: 400,   currency: "EGP", description: "رسوم الإعلان القضائي",                  paymentMethod: "cash",          paymentDate: "2025-01-25", invoiceNumber: null,           recordedBy: MOCK_LAWYERS[1]! },
];

const MOCK_ACTIVITY: ICaseActivity[] = [
  { _id: "a1", type: "session_added",    description: "تم جدولة جلسة جديدة",   meta: "الجلسة الرابعة — بعد ٣ أيام",    performedBy: MOCK_LAWYERS[0]!, createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
  { _id: "a2", type: "payment_recorded", description: "تم تسجيل دفعة مالية",   meta: "٨٬٠٠٠ ج.م. — تحويل بنكي",       performedBy: MOCK_LAWYERS[0]!, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
  { _id: "a3", type: "task_created",     description: "تم إنشاء مهمة جديدة",   meta: "إعداد مذكرة المرافعة",            performedBy: MOCK_LAWYERS[0]!, createdAt: new Date(Date.now() - 7 * 86400000).toISOString() },
  { _id: "a4", type: "document_uploaded",description: "تم رفع مستند جديد",     meta: "إشعار الإخلال بالعقد.pdf",       performedBy: MOCK_LAWYERS[1]!, createdAt: new Date(Date.now() - 30 * 86400000).toISOString() },
  { _id: "a5", type: "task_completed",   description: "تم إغلاق مهمة",         meta: "إعلان الخصم بصحيفة الدعوى",      performedBy: MOCK_LAWYERS[1]!, createdAt: new Date(Date.now() - 45 * 86400000).toISOString() },
  { _id: "a6", type: "case_created",     description: "تم إنشاء القضية",       meta: "MLF-2025-047",                    performedBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08" },
];

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function formatCurrency(n: number) { return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n); }
function formatDate(iso: string | null | undefined) { if (!iso) return "—"; return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }); }
function formatTime(iso: string) { return new Date(iso).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }); }
function daysFromNow(iso: string) { return Math.round((new Date(iso).getTime() - Date.now()) / 86400000); }
function lawyerInitials(u: IUserRef) { return (u.firstName[0] ?? "") + (u.lastName[0] ?? ""); }
function clientInitials(c: IClientRef) { if (c.clientType === "company") return "ش"; const p = c.fullNameAr.split(" "); return (p[0]?.[0] ?? "") + (p[1]?.[0] ?? ""); }
function formatRelativeTime(iso: string) { const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000); if (d === 0) return "اليوم"; if (d === 1) return "أمس"; if (d < 7) return `منذ ${d} أيام`; if (d < 30) return `منذ ${Math.floor(d / 7)} أسابيع`; return `منذ ${Math.floor(d / 30)} أشهر`; }

function getStatusConfig(status: CaseStatus) {
  const m: Record<CaseStatus, { label: string; cls: string; strip: string }> = {
    active:   { label: "نشطة",   cls: "bg-green-100 text-green-800",    strip: "border-green-500"   },
    adjourned:{ label: "مؤجلة",  cls: "bg-blue-100 text-blue-800",     strip: "border-blue-500"    },
    closed:   { label: "مغلقة",  cls: "bg-neutral-100 text-neutral-600",strip: "border-neutral-400" },
    won:      { label: "كسب",    cls: "bg-green-100 text-green-800",    strip: "border-green-600"   },
    lost:     { label: "خسارة",  cls: "bg-red-100 text-red-800",        strip: "border-red-500"     },
    settled:  { label: "تسوية",  cls: "bg-purple-100 text-purple-800",  strip: "border-purple-500"  },
    archived: { label: "مؤرشفة", cls: "bg-neutral-100 text-neutral-400",strip: "border-neutral-300" },
  };
  return m[status];
}

function getDegreeConfig(degree: LitigationDegree) {
  const m: Record<LitigationDegree, { label: string; cls: string }> = {
    "جزئي":   { label: "جزئي",    cls: "bg-sky-100 text-sky-800"       },
    "ابتدائي":{ label: "ابتدائي", cls: "bg-blue-100 text-blue-800"     },
    "استئناف":{ label: "استئناف", cls: "bg-indigo-100 text-indigo-800" },
    "نقض":    { label: "نقض",     cls: "bg-violet-100 text-violet-800" },
  };
  return m[degree];
}

function getSessionStatusConfig(s: SessionStatus) {
  const m: Record<SessionStatus, { label: string; cls: string; dot: string }> = {
    scheduled:{ label: "مجدول",  cls: "bg-blue-100 text-blue-800",    dot: "bg-blue-500"   },
    attended: { label: "حضر",    cls: "bg-green-100 text-green-800",   dot: "bg-green-500"  },
    adjourned:{ label: "مؤجلة",  cls: "bg-amber-100 text-amber-800",   dot: "bg-amber-500"  },
    postponed:{ label: "مرجأة",  cls: "bg-orange-100 text-orange-800", dot: "bg-orange-500" },
    cancelled:{ label: "ملغاة",  cls: "bg-red-100 text-red-800",       dot: "bg-red-500"    },
  };
  return m[s];
}

function getTaskStatusConfig(s: TaskStatus) {
  const m: Record<TaskStatus, { label: string; cls: string }> = {
    pending:    { label: "قيد الانتظار", cls: "bg-amber-100 text-amber-800"  },
    in_progress:{ label: "قيد التنفيذ",  cls: "bg-blue-100 text-blue-800"    },
    completed:  { label: "مكتمل",        cls: "bg-green-100 text-green-800"  },
    cancelled:  { label: "ملغاة",        cls: "bg-neutral-100 text-neutral-600" },
  };
  return m[s];
}

function getPriorityStrip(p: TaskPriority) {
  const m: Record<TaskPriority, string> = { urgent: "bg-red-500", high: "bg-orange-500", medium: "bg-amber-500", low: "bg-neutral-300" };
  return m[p];
}

function getPaymentConfig(t: PaymentType) {
  const m: Record<PaymentType, { label: string; cls: string }> = {
    fee:              { label: "أتعاب",        cls: "bg-blue-100 text-blue-800"   },
    payment_received: { label: "دفعة مستلمة",  cls: "bg-green-100 text-green-800" },
    expense:          { label: "مصروف",        cls: "bg-orange-100 text-orange-800"},
    refund:           { label: "استرداد",      cls: "bg-purple-100 text-purple-800"},
  };
  return m[t];
}

function getTaskTypeLabel(t: TaskType): string {
  const m: Record<TaskType, string> = { extract_certificate: "استخراج شهادة", file_appeal: "رفع طعن", court_submission: "تقديم مستندات", serve_notice: "إعلان قضائي", client_meeting: "اجتماع موكل", document_collection: "تجميع مستندات", other: "أخرى" };
  return m[t];
}

function getActivityIcon(type: ICaseActivity["type"]): { Icon: React.ElementType; bg: string; color: string } {
  const m: Record<ICaseActivity["type"], { Icon: React.ElementType; bg: string; color: string }> = {
    case_created:      { Icon: Briefcase,   bg: "bg-[#0F2544]/10", color: "text-[#0F2544]"   },
    session_added:     { Icon: CalendarDays,bg: "bg-blue-100",     color: "text-blue-600"     },
    payment_recorded:  { Icon: Wallet,      bg: "bg-green-100",    color: "text-green-600"    },
    document_uploaded: { Icon: FileUp,      bg: "bg-purple-100",   color: "text-purple-600"   },
    task_created:      { Icon: Plus,        bg: "bg-amber-100",    color: "text-amber-700"    },
    task_completed:    { Icon: CheckSquare, bg: "bg-green-100",    color: "text-green-600"    },
    status_changed:    { Icon: RefreshCw,   bg: "bg-orange-100",   color: "text-orange-600"   },
    lawyer_assigned:   { Icon: UserCheck,   bg: "bg-teal-100",     color: "text-teal-600"     },
    note_added:        { Icon: StickyNote,  bg: "bg-yellow-100",   color: "text-yellow-700"   },
  };
  return m[type];
}

// ─── MOCK RTK QUERY HOOKS ──────────────────────────────────────────────────────

type MutationTuple<TArg, TResult> = [(arg: TArg) => { unwrap: () => Promise<TResult> }, { isLoading: boolean }];

function useMockMutation<TArg, TResult>(simulateError = false): MutationTuple<TArg, TResult> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [
    (_arg: TArg) => ({
      unwrap: () => {
        setIsLoading(true);
        return new Promise<TResult>((resolve, reject) => setTimeout(() => {
          setIsLoading(false);
          if (simulateError) reject({ data: { message: "حدث خطأ في الخادم." } });
          else resolve({} as TResult);
        }, 1000));
      },
    }),
    { isLoading },
  ];
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

function useToast() {
  const [toasts, setToasts] = React.useState<{ id: number; msg: string; type: "success" | "error" }[]>([]);
  const show = (msg: string, type: "success" | "error" = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), type === "success" ? 4000 : 6000);
  };
  return { toasts, success: (m: string) => show(m, "success"), error: (m: string) => show(m, "error") };
}

function ToastContainer({ toasts }: { toasts: { id: number; msg: string; type: "success" | "error" }[] }) {
  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg ${t.type === "success" ? "bg-[#1A7F5A]" : "bg-[#B91C1C]"}`}>{t.msg}</div>
      ))}
    </div>
  );
}

// ─── BADGE ────────────────────────────────────────────────────────────────────

function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>{children}</span>;
}

// ─── DIALOG SHELL ─────────────────────────────────────────────────────────────

function Dialog({ open, onClose, title, icon: Icon, iconBg, maxW = "max-w-lg", children, footer }: {
  open: boolean; onClose: () => void; title: string; icon: React.ElementType; iconBg: string;
  maxW?: string; children: React.ReactNode; footer: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className={`bg-white rounded-xl w-full ${maxW} shadow-2xl`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC]">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${iconBg}`}><Icon className="w-5 h-5" /></div>
          <h2 className="text-base font-bold text-[#0F2544]">{title}</h2>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">{footer}</div>
      </div>
    </div>
  );
}

function GhostBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">{children}</button>;
}
function PrimaryBtn({ onClick, disabled, children }: { onClick?: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <button type="submit" onClick={onClick} disabled={disabled} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] disabled:opacity-50 transition-colors">{children}</button>;
}

const inputCls = "w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10";
const selectCls = "w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white focus:border-[#0F2544]/40";
const labelCls = "block text-xs font-medium text-neutral-700 mb-1";

// ─── ADD SESSION DIALOG ───────────────────────────────────────────────────────

function AddSessionDialog({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const [addSession, { isLoading }] = useMockMutation<unknown, unknown>();
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await addSession({}).unwrap(); onSuccess(); onClose(); } catch { /* handled */ }
  };
  return (
    <Dialog open={open} onClose={onClose} title="إضافة جلسة جديدة" icon={CalendarPlus} iconBg="bg-blue-100 text-blue-600"
      footer={<><GhostBtn onClick={onClose}>إلغاء</GhostBtn><PrimaryBtn disabled={isLoading}>{isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "جدولة الجلسة"}</PrimaryBtn></>}>
      <form id="sess-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div><label className={labelCls}>تاريخ الجلسة <span className="text-red-500">*</span></label><input type="date" required className={`${inputCls} font-mono`} dir="ltr" /></div>
          <div><label className={labelCls}>وقت الجلسة <span className="text-red-500">*</span></label><input type="time" required className={`${inputCls} font-mono`} dir="ltr" /></div>
        </div>
        <div><label className={labelCls}>المحكمة</label><select className={selectCls}>{MOCK_COURTS.map((c) => <option key={c._id} value={c._id}>{c.nameAr}</option>)}</select></div>
        <div><label className={labelCls}>الدائرة</label><select className={selectCls}><option value="">— اختياري —</option>{MOCK_DEPARTMENTS.map((d) => <option key={d._id} value={d._id}>{d.nameAr}</option>)}</select></div>
        <div><label className={labelCls}>رقم القاعة</label><input type="text" placeholder="مثال: ٥ أو أ٢" className={inputCls} /></div>
        <div><label className={labelCls}>ملاحظات</label><textarea rows={2} className="w-full px-3 py-2 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white resize-none focus:border-[#0F2544]/40" /></div>
      </form>
    </Dialog>
  );
}

// ─── ADD TASK DIALOG ──────────────────────────────────────────────────────────

function AddTaskDialog({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const [addTask, { isLoading }] = useMockMutation<unknown, unknown>();
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await addTask({}).unwrap(); onSuccess(); onClose(); } catch { /* handled */ }
  };
  const priorities: { value: TaskPriority; label: string; dot: string }[] = [
    { value: "low", label: "منخفضة", dot: "bg-neutral-300" },
    { value: "medium", label: "متوسطة", dot: "bg-amber-500" },
    { value: "high", label: "عالية", dot: "bg-orange-500" },
    { value: "urgent", label: "عاجلة", dot: "bg-red-500" },
  ];
  return (
    <Dialog open={open} onClose={onClose} title="إضافة مهمة جديدة" icon={Plus} iconBg="bg-amber-100 text-amber-700"
      footer={<><GhostBtn onClick={onClose}>إلغاء</GhostBtn><PrimaryBtn disabled={isLoading}>{isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "إضافة المهمة"}</PrimaryBtn></>}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className={labelCls}>عنوان المهمة <span className="text-red-500">*</span></label><input type="text" required className={inputCls} placeholder="وصف موجز للمهمة" /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className={labelCls}>نوع المهمة</label><select className={selectCls}><option value="court_submission">تقديم مستندات</option><option value="document_collection">تجميع مستندات</option><option value="serve_notice">إعلان قضائي</option><option value="client_meeting">اجتماع موكل</option><option value="file_appeal">رفع طعن</option><option value="other">أخرى</option></select></div>
          <div><label className={labelCls}>تعيين إلى <span className="text-red-500">*</span></label><select required className={selectCls}><option value="">اختر محامياً...</option>{MOCK_LAWYERS.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}</select></div>
        </div>
        <div>
          <label className={labelCls}>الأولوية</label>
          <div className="flex gap-2">
            {priorities.map((p) => (
              <button key={p.value} type="button" onClick={() => setPriority(p.value)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${priority === p.value ? "border-[#0F2544] bg-[#0F2544]/5 text-[#0F2544]" : "border-[#E4E2DC] text-neutral-600"}`}>
                <div className={`w-2 h-2 rounded-full ${p.dot}`} />{p.label}
              </button>
            ))}
          </div>
        </div>
        <div><label className={labelCls}>تاريخ الاستحقاق</label><input type="date" className={`${inputCls} font-mono`} dir="ltr" /></div>
        <div><label className={labelCls}>ملاحظات</label><textarea rows={2} className="w-full px-3 py-2 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white resize-none focus:border-[#0F2544]/40" /></div>
      </form>
    </Dialog>
  );
}

// ─── ADD PAYMENT DIALOG ───────────────────────────────────────────────────────

function AddPaymentDialog({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const [addPayment, { isLoading }] = useMockMutation<unknown, unknown>();
  const [type, setType] = useState<PaymentType>("payment_received");
  const today = new Date().toISOString().split("T")[0] ?? "";
  const paymentTypes: { value: PaymentType; label: string; cls: string }[] = [
    { value: "fee",              label: "أتعاب",       cls: "border-blue-400 bg-blue-50 text-blue-700"   },
    { value: "payment_received", label: "دفعة مستلمة", cls: "border-green-400 bg-green-50 text-green-700"},
    { value: "expense",          label: "مصروف",       cls: "border-orange-400 bg-orange-50 text-orange-700"},
    { value: "refund",           label: "استرداد",     cls: "border-purple-400 bg-purple-50 text-purple-700"},
  ];
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await addPayment({}).unwrap(); onSuccess(); onClose(); } catch { /* handled */ }
  };
  return (
    <Dialog open={open} onClose={onClose} title="تسجيل معاملة مالية" icon={Wallet} iconBg="bg-green-100 text-green-600"
      footer={<><GhostBtn onClick={onClose}>إلغاء</GhostBtn><PrimaryBtn disabled={isLoading}>{isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري التسجيل...</> : "تسجيل المعاملة"}</PrimaryBtn></>}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>نوع المعاملة</label>
          <div className="grid grid-cols-4 gap-2">
            {paymentTypes.map((pt) => (
              <button key={pt.value} type="button" onClick={() => setType(pt.value)} className={`px-2 py-2 rounded-lg border-2 text-xs font-semibold transition-all ${type === pt.value ? pt.cls : "border-[#E4E2DC] text-neutral-600 bg-white"}`}>{pt.label}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>المبلغ <span className="text-red-500">*</span></label>
            <div className="relative"><input type="number" required min={1} className={`${inputCls} pl-12`} dir="ltr" /><span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">ج.م.</span></div>
          </div>
          <div><label className={labelCls}>طريقة الدفع</label><select className={selectCls}><option value="cash">نقداً</option><option value="bank_transfer">تحويل بنكي</option><option value="paymob">بايموب</option><option value="check">شيك</option></select></div>
        </div>
        <div><label className={labelCls}>الوصف <span className="text-red-500">*</span></label><input type="text" required className={inputCls} placeholder="وصف موجز للمعاملة" /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className={labelCls}>تاريخ المعاملة</label><input type="date" defaultValue={today} className={`${inputCls} font-mono`} dir="ltr" /></div>
          <div><label className={labelCls}>رقم الفاتورة</label><input type="text" placeholder="INV-2025-XXXX" className={`${inputCls} font-mono`} dir="ltr" /></div>
        </div>
      </form>
    </Dialog>
  );
}

// ─── CLOSE CASE DIALOG ────────────────────────────────────────────────────────

function CloseCaseDialog({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const [closeCase, { isLoading }] = useMockMutation<unknown, unknown>();
  const [outcome, setOutcome] = useState("");
  const [touched, setTouched] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true);
    if (!outcome) return;
    try { await closeCase({}).unwrap(); onSuccess(); onClose(); } catch { /* handled */ }
  };
  return (
    <Dialog open={open} onClose={onClose} title="إغلاق القضية" icon={XCircle} iconBg="bg-amber-100 text-amber-600"
      footer={<><GhostBtn onClick={onClose}>إلغاء</GhostBtn><button type="submit" form="close-form" disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-amber-600 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50">{isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الإغلاق...</> : "إغلاق القضية"}</button></>}>
      <form id="close-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>نتيجة الإغلاق <span className="text-red-500">*</span></label>
          <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className={`${selectCls} ${touched && !outcome ? "border-red-400" : ""}`}>
            <option value="">— اختر النتيجة —</option>
            <option value="won">كسب</option><option value="lost">خسارة</option>
            <option value="settled">تسوية</option><option value="closed">مغلقة (بدون حكم)</option>
          </select>
          {touched && !outcome && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />نتيجة الإغلاق مطلوبة</p>}
        </div>
        <div><label className={labelCls}>ملاحظات الإغلاق</label><textarea rows={3} className="w-full px-3 py-2 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none bg-white resize-none focus:border-[#0F2544]/40" /></div>
      </form>
    </Dialog>
  );
}

// ─── HERO ACTION DROPDOWN ─────────────────────────────────────────────────────

function HeroDropdown({ onAction }: { onAction: (a: string) => void }) {
  const [open, setOpen] = useState(false);
  const items = [
    { icon: CalendarPlus, label: "إضافة جلسة",          action: "add_session",  cls: "text-neutral-700" },
    { icon: Plus,         label: "إضافة مهمة",           action: "add_task",     cls: "text-neutral-700" },
    { icon: Wallet,       label: "تسجيل معاملة مالية",   action: "add_payment",  cls: "text-neutral-700" },
    { icon: FileUp,       label: "رفع مستند",            action: "upload_doc",   cls: "text-neutral-700" },
    { separator: true },
    { icon: XCircle,      label: "إغلاق القضية",         action: "close_case",   cls: "text-amber-700"   },
    { icon: Archive,      label: "أرشفة",                action: "archive",      cls: "text-neutral-700" },
    { separator: true },
    { icon: Trash2,       label: "حذف",                  action: "delete",       cls: "text-red-600"     },
  ];
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors">
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute left-0 top-10 bg-white border border-[#E4E2DC] rounded-xl shadow-xl z-30 min-w-[180px] py-1" style={{ direction: "rtl" }}>
          {items.map((item, i) =>
            "separator" in item ? <div key={i} className="h-px bg-[#E4E2DC] my-1" /> : (
              <button key={item.action} onClick={() => { onAction(item.action); setOpen(false); }} className={`flex items-center gap-2 w-full px-3 py-2.5 text-sm hover:bg-neutral-50 transition-colors ${item.cls}`}>
                <item.icon className="w-3.5 h-3.5" />{item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

// ─── CASE HERO CARD ────────────────────────────────────────────────────────────

function CaseHeroCard({ c, onAction }: { c: ICase; onAction: (a: string) => void }) {
  const sc = getStatusConfig(c.status);
  const dc = getDegreeConfig(c.litigationDegree);
  const extraLawyers = c.assignedLawyers.filter((l) => l._id !== c.responsibleLawyer._id);
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-xl p-6 mb-5 shadow-sm">
      {/* Row 1 */}
      <div className="flex items-start justify-between">
        <div className={`border-r-4 pr-4 ${sc.strip}`}>
          <div className="flex items-center gap-3 mb-1">
            <code className="font-mono text-xl font-bold text-[#0F2544]">{c.internalFileNumber}</code>
            {c.courtCaseNumber && <><span className="text-neutral-300">·</span><code className="font-mono text-sm text-neutral-400">{c.courtCaseNumber}</code></>}
            {c.caseYear && !c.courtCaseNumber && <code className="font-mono text-sm text-neutral-400">· {c.caseYear}</code>}
          </div>
          <p className="text-base font-semibold text-neutral-800 mb-2">{c.caseSubject}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge cls={sc.cls}>{sc.label}</Badge>
            <Badge cls={dc.cls}>{dc.label}</Badge>
            {c.caseType && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-600">{c.caseType}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-[#0F2544] text-sm font-medium text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors">
            <Pencil className="w-3.5 h-3.5" />تعديل القضية
          </button>
          <HeroDropdown onAction={onAction} />
        </div>
      </div>
      {/* Row 2 */}
      <div className="grid grid-cols-4 gap-6 mt-5 pt-5 border-t border-[#E4E2DC]">
        {/* Client */}
        <div>
          <p className="text-[10px] text-neutral-400 uppercase tracking-wider mb-2">الموكل</p>
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 ${c.client.clientType === "company" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
              {c.client.clientType === "company" ? <Building2 className="w-4 h-4" /> : clientInitials(c.client)}
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-800 leading-tight">{c.client.fullNameAr}</p>
              {c.poa && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 mt-1">{c.poa.poaNumber}/{c.poa.poaYear}</span>}
            </div>
          </div>
        </div>
        {/* Lawyers */}
        <div>
          <p className="text-[10px] text-neutral-400 uppercase tracking-wider mb-2">المحامون</p>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[11px] font-bold text-[#0F2544] shrink-0">{lawyerInitials(c.responsibleLawyer)}</div>
            <div>
              <p className="text-sm font-medium text-neutral-800 leading-tight">{c.responsibleLawyer.firstName} {c.responsibleLawyer.lastName}</p>
              <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">مسؤول</span>
              {extraLawyers.length > 0 && <p className="text-[11px] text-neutral-500 mt-0.5">+{extraLawyers.length} محامٍ آخر</p>}
            </div>
          </div>
        </div>
        {/* Court */}
        <div>
          <p className="text-[10px] text-neutral-400 uppercase tracking-wider mb-2">المحكمة والدائرة</p>
          <p className="text-sm font-medium text-neutral-800">{c.court.nameAr}</p>
          {c.department && <p className="text-xs text-neutral-500 mt-0.5">{c.department.nameAr}</p>}
        </div>
        {/* Opponent */}
        <div>
          <p className="text-[10px] text-neutral-400 uppercase tracking-wider mb-2">الخصم</p>
          {c.opponentName ? (
            <div>
              <p className="text-sm font-medium text-neutral-800">{c.opponentName}</p>
              {c.opponentLawyer && <p className="text-xs text-neutral-500 mt-0.5">{c.opponentLawyer}</p>}
            </div>
          ) : <p className="text-sm text-neutral-400">—</p>}
        </div>
      </div>
    </div>
  );
}

// ─── FINANCIAL SUMMARY STRIP ──────────────────────────────────────────────────

function FinancialSummaryStrip({ c }: { c: ICase }) {
  const balance = c.totalFees - c.totalPaid;
  const pct = c.totalFees > 0 ? Math.round((c.totalPaid / c.totalFees) * 100) : 0;
  return (
    <div className="bg-[#0F2544]/5 border border-[#0F2544]/10 rounded-xl p-4 mb-5">
      <div className="grid grid-cols-4 gap-4 mb-4">
        {[
          { label: "الأتعاب المستحقة", value: formatCurrency(c.totalFees), cls: "text-[#0F2544]", iconBg: "bg-[#0F2544]/10", iconColor: "text-[#0F2544]", Icon: Wallet },
          { label: "المبلغ المحصّل",   value: formatCurrency(c.totalPaid), cls: "text-[#1A7F5A]", iconBg: "bg-green-100",     iconColor: "text-green-600",   Icon: CheckCircle2 },
          { label: "الرصيد المستحق",   value: balance > 0 ? formatCurrency(balance) : "مكتمل ✓", cls: balance > 0 ? "text-[#B91C1C]" : "text-[#1A7F5A]", iconBg: balance > 0 ? "bg-red-100" : "bg-green-100", iconColor: balance > 0 ? "text-red-600" : "text-green-600", Icon: balance > 0 ? AlertCircle : CheckCircle2 },
          { label: "المصروفات",        value: formatCurrency(c.totalExpenses), cls: "text-amber-700", iconBg: "bg-amber-100",  iconColor: "text-amber-700",   Icon: Receipt },
        ].map(({ label, value, cls, iconBg, iconColor, Icon }) => (
          <div key={label} className="flex items-start justify-between">
            <div>
              <p className="text-[11px] text-neutral-500 uppercase tracking-wider mb-1">{label}</p>
              <p className={`text-xl font-bold ${cls}`}>{value}</p>
            </div>
            <div className={`w-8 h-8 rounded-full ${iconBg} flex items-center justify-center`}><Icon className={`w-4 h-4 ${iconColor}`} /></div>
          </div>
        ))}
      </div>
      <div className="h-2 rounded-full bg-neutral-200 overflow-hidden">
        <div className="h-full rounded-full bg-[#1A7F5A] transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-neutral-500 mt-1.5 text-left">{pct}% محصّل</p>
    </div>
  );
}

// ─── OVERVIEW TAB ─────────────────────────────────────────────────────────────

function OverviewTab({ c }: { c: ICase }) {
  const dc = getDegreeConfig(c.litigationDegree);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        {/* Case Details */}
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
          <h3 className="text-[13px] font-semibold text-[#0F2544] mb-4">تفاصيل القضية</h3>
          <div className="space-y-0">
            {[
              { label: "رقم الملف الداخلي", value: <code className="font-mono text-sm bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544]">{c.internalFileNumber}</code> },
              { label: "رقم القضية بالمحكمة", value: c.courtCaseNumber ? <code className="font-mono text-sm text-neutral-600">{c.courtCaseNumber}</code> : "—" },
              { label: "درجة التقاضي", value: <Badge cls={dc.cls}>{dc.label}</Badge> },
              { label: "المحكمة", value: c.court.nameAr },
              { label: "الدائرة", value: c.department?.nameAr ?? "—" },
              { label: "نوع القضية", value: c.caseType ?? "—" },
              { label: "تاريخ الرفع", value: c.filingDate ? <code className="font-mono text-sm text-neutral-500">{formatDate(c.filingDate)}</code> : "—" },
              ...(c.closedAt ? [{ label: "تاريخ الإغلاق", value: <code className="font-mono text-sm text-neutral-500">{formatDate(c.closedAt)}</code> }] : []),
            ].map(({ label, value }, i) => (
              <div key={label} className={`flex items-center justify-between py-2.5 text-sm ${i % 2 === 0 ? "bg-neutral-50/60" : ""} px-2 rounded`}>
                <span className="text-neutral-500 text-xs">{label}</span>
                <span className="font-medium text-neutral-800">{value}</span>
              </div>
            ))}
          </div>
          {c.poa && (
            <div className="mt-3 pt-3 border-t border-amber-200 bg-amber-50/40 rounded-lg p-3 flex items-center justify-between">
              <span className="text-xs text-neutral-500">التوكيل المستخدم</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">{c.poa.poaNumber}/{c.poa.poaYear}</span>
                <Badge cls="bg-amber-100 text-amber-800">{c.poa.poaType === "general" ? "عام" : "خاص"}</Badge>
              </div>
            </div>
          )}
        </div>
        {/* Opponent */}
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
          <h3 className="text-[13px] font-semibold text-[#0F2544] mb-4">الخصم</h3>
          {c.opponentName ? (
            <div className="space-y-3">
              {[
                { label: "اسم الخصم", value: c.opponentName },
                { label: "محامي الخصم", value: c.opponentLawyer || "—" },
                { label: "عنوان الخصم", value: c.opponentAddress || "—" },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-sm text-neutral-800">{value}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mb-3"><UserX className="w-6 h-6 text-neutral-400" /></div>
              <p className="text-sm font-medium text-neutral-600 mb-1">لم يتم إدخال بيانات الخصم</p>
              <button className="text-xs text-[#C9A84C] hover:underline mt-1">إضافة بيانات الخصم</button>
            </div>
          )}
        </div>
      </div>
      {/* Description */}
      {c.description && (
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm border-r-4 border-r-[#C9A84C]">
          <p className="text-sm text-neutral-700 leading-relaxed">{c.description}</p>
        </div>
      )}
      {/* Notes */}
      {c.notes && (
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3"><StickyNote className="w-4 h-4 text-amber-600" /><h3 className="text-[13px] font-semibold text-[#0F2544]">ملاحظات داخلية</h3></div>
          <div className="bg-amber-50/50 rounded-lg p-4"><p className="text-sm text-neutral-600 italic leading-relaxed">{c.notes}</p></div>
        </div>
      )}
    </div>
  );
}

// ─── SESSIONS TAB ─────────────────────────────────────────────────────────────

function SessionsTab({ sessions, onAdd }: { sessions: ISession[]; onAdd: () => void }) {
  const sorted = [...sessions].sort((a, b) => new Date(b.hearingDate).getTime() - new Date(a.hearingDate).getTime());
  const next = sorted.find((s) => s.status === "scheduled" && new Date(s.hearingDate) > new Date());
  const daysUntil = next ? daysFromNow(next.hearingDate) : null;
  return (
    <div>
      {next && (
        <div className="flex items-center gap-4 bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
          <CalendarDays className="w-6 h-6 text-blue-600 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-[#0F2544]">الجلسة القادمة: {formatDate(next.hearingDate)} الساعة {formatTime(next.hearingDate)}</p>
            <p className="text-xs text-neutral-600 mt-0.5">{next.court.nameAr}{next.department ? ` — ${next.department.nameAr}` : ""}</p>
          </div>
          {daysUntil !== null && <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${daysUntil <= 1 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>بعد {daysUntil} {daysUntil === 1 ? "يوم" : "أيام"}</span>}
          <button className="text-xs text-[#C9A84C] hover:underline whitespace-nowrap">إضافة تذكير</button>
        </div>
      )}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-neutral-500">{sessions.length} جلسات إجمالاً</p>
        <button onClick={onAdd} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E2DC] text-xs font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"><CalendarPlus className="w-3.5 h-3.5" />إضافة جلسة</button>
      </div>
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center"><div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-3"><CalendarDays className="w-7 h-7 text-neutral-400" /></div><p className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد جلسات مجدولة</p><p className="text-sm text-neutral-500 mb-4">ابدأ بإضافة أول جلسة لهذه القضية</p><button onClick={onAdd} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] transition-colors"><CalendarPlus className="w-3.5 h-3.5" />إضافة جلسة</button></div>
      ) : (
        <div className="relative">
          <div className="absolute right-3.5 top-0 bottom-0 w-0.5 bg-neutral-200" />
          <div className="space-y-4">
            {sorted.map((s) => {
              const sc = getSessionStatusConfig(s.status);
              return (
                <div key={s._id} className="flex gap-4 mr-0">
                  <div className="flex flex-col items-center shrink-0 z-10">
                    <div className={`w-7 h-7 rounded-full border-2 border-white flex items-center justify-center ${sc.dot}`} />
                  </div>
                  <div className="flex-1 bg-white border border-[#E4E2DC] rounded-xl p-4 shadow-sm mb-2">
                    <div className="flex items-center justify-between mb-2">
                      <code className="font-mono text-sm font-semibold text-neutral-700">{formatDate(s.hearingDate)} · {formatTime(s.hearingDate)}</code>
                      <Badge cls={sc.cls}>{sc.label}</Badge>
                    </div>
                    <p className="text-sm text-neutral-600">{s.court.nameAr}{s.department ? ` — ${s.department.nameAr}` : ""}</p>
                    {s.courtRoom && <p className="text-xs text-neutral-400 mt-0.5">{s.courtRoom}</p>}
                    {s.attendedBy && <p className="text-xs text-neutral-500 mt-1">حضر: {s.attendedBy.firstName} {s.attendedBy.lastName}</p>}
                    {s.outcome && <div className="bg-neutral-50 rounded-lg p-3 mt-3"><p className="text-[10px] text-neutral-400 mb-1">ما تم في الجلسة:</p><p className="text-sm text-neutral-700">{s.outcome}</p></div>}
                    {s.adjournmentReason && <div className="bg-amber-50 rounded-lg p-3 mt-3 flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" /><p className="text-sm text-amber-800">{s.adjournmentReason}</p></div>}
                    {s.nextHearingDate && <p className="text-xs text-blue-600 mt-2">الجلسة القادمة: {formatDate(s.nextHearingDate)}</p>}
                    <div className="flex gap-2 mt-3 pt-3 border-t border-[#E4E2DC]/50">
                      {(s.status === "scheduled" || s.status === "attended") && <button className="h-7 px-3 rounded-md border border-[#E4E2DC] text-xs text-neutral-600 hover:bg-neutral-50 transition-colors">تسجيل النتيجة</button>}
                      <button className="h-7 px-3 rounded-md border border-[#E4E2DC] text-xs text-neutral-600 hover:bg-neutral-50 transition-colors">تعديل</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TASKS TAB ────────────────────────────────────────────────────────────────

function TasksTab({ tasks, onAdd }: { tasks: ICaseTask[]; onAdd: () => void }) {
  const [filter, setFilter] = useState<TaskStatus | "all">("all");
  const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
  const pills: { value: TaskStatus | "all"; label: string }[] = [
    { value: "all", label: "الكل" }, { value: "in_progress", label: "قيد التنفيذ" },
    { value: "pending", label: "قيد الانتظار" }, { value: "completed", label: "مكتملة" },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          {pills.map((p) => (
            <button key={p.value} onClick={() => setFilter(p.value)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filter === p.value ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"}`}>{p.label}</button>
          ))}
        </div>
        <button onClick={onAdd} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E2DC] text-xs font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"><Plus className="w-3.5 h-3.5" />إضافة مهمة</button>
      </div>
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center"><div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-3"><CheckSquare className="w-7 h-7 text-neutral-400" /></div><p className="text-[15px] font-semibold text-neutral-700">لا توجد مهام</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const sc = getTaskStatusConfig(t.status);
            const overdue = t.dueDate && t.status !== "completed" && new Date(t.dueDate) < new Date();
            return (
              <div key={t._id} className="flex bg-white border border-[#E4E2DC] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <div className={`w-1 shrink-0 ${getPriorityStrip(t.priority)}`} />
                <div className="flex-1 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-neutral-800">{t.title}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{getTaskTypeLabel(t.taskType)}</p>
                    </div>
                    <Badge cls={sc.cls}>{sc.label}</Badge>
                  </div>
                  <div className="flex items-center gap-4 mt-3">
                    <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[9px] font-bold text-[#0F2544]">{lawyerInitials(t.assignedTo)}</div><span className="text-xs text-neutral-500">{t.assignedTo.firstName} {t.assignedTo.lastName}</span></div>
                    {t.dueDate && <p className={`text-xs font-mono ${overdue ? "text-red-600 font-semibold" : "text-neutral-500"}`}>{overdue ? "⚠ " : ""}{formatDate(t.dueDate)}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── DOCUMENTS TAB ────────────────────────────────────────────────────────────

function DocumentsTab({ docs, onUpload }: { docs: ICaseDocument[]; onUpload: () => void }) {
  if (docs.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 text-center"><div className="w-14 h-14 rounded-full bg-neutral-100 flex items-center justify-center mb-3"><FolderOpen className="w-7 h-7 text-neutral-400" /></div><p className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد مستندات</p><button onClick={onUpload} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] transition-colors mt-2"><FileUp className="w-3.5 h-3.5" />رفع مستند</button></div>
  );
  return (
    <div>
      <div className="flex items-center justify-between mb-4"><p className="text-sm text-neutral-500">{docs.length} مستندات</p><button onClick={onUpload} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E2DC] text-xs font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"><FileUp className="w-3.5 h-3.5" />رفع مستند</button></div>
      <div className="grid grid-cols-2 gap-3">
        {docs.map((d, i) => (
          <div key={i} className="flex items-center gap-3 bg-white border border-[#E4E2DC] rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center shrink-0"><span className="text-[10px] font-bold text-red-600">PDF</span></div>
            <div className="flex-1 min-w-0"><p className="text-sm font-medium text-neutral-800 truncate">{d.name}</p><p className="text-xs text-neutral-400 mt-0.5">{d.uploadedBy.firstName} · {formatDate(d.uploadedAt)}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── FINANCIALS TAB ───────────────────────────────────────────────────────────

function FinancialsTab({ c, payments, onAdd }: { c: ICase; payments: ICasePayment[]; onAdd: () => void }) {
  const chartData = [
    { name: "الأتعاب", value: c.totalFees, fill: "#0F2544" },
    { name: "المحصّل", value: c.totalPaid,  fill: "#1A7F5A" },
    { name: "المصروفات", value: c.totalExpenses, fill: "#B45309" },
  ];
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><p className="text-sm text-neutral-500">{payments.length} معاملات مالية</p><button onClick={onAdd} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E2DC] text-xs font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"><Plus className="w-3.5 h-3.5" />تسجيل معاملة</button></div>
      <div className="bg-white border border-[#E4E2DC] rounded-xl p-4 shadow-sm">
        <h3 className="text-[13px] font-semibold text-[#0F2544] mb-4">ملخص مالي</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 12, fontFamily: "Cairo" }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {chartData.map((d, i) => <rect key={i} fill={d.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm overflow-hidden">
        <div className="bg-neutral-50 px-4 py-3 border-b border-[#E4E2DC]"><div className="grid grid-cols-5 gap-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-500"><span className="col-span-2">الوصف</span><span>النوع</span><span className="text-left" dir="ltr">المبلغ</span><span>التاريخ</span></div></div>
        {payments.map((p) => {
          const pc = getPaymentConfig(p.type);
          return (
            <div key={p._id} className="grid grid-cols-5 gap-4 px-4 py-3.5 border-b border-[#E4E2DC]/50 items-center hover:bg-neutral-50/60 transition-colors">
              <span className="col-span-2 text-sm text-neutral-700">{p.description}</span>
              <span><Badge cls={pc.cls}>{pc.label}</Badge></span>
              <span className={`font-mono text-sm font-semibold text-left ${p.type === "payment_received" ? "text-[#1A7F5A]" : p.type === "expense" ? "text-orange-600" : "text-[#0F2544]"}`} dir="ltr">{formatCurrency(p.amount)}</span>
              <code className="font-mono text-xs text-neutral-500">{formatDate(p.paymentDate)}</code>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ACTIVITY TIMELINE ────────────────────────────────────────────────────────

function ActivityTimeline({ activities }: { activities: ICaseActivity[] }) {
  return (
    <div className="relative">
      <div className="absolute right-3.5 top-0 bottom-0 w-0.5 bg-neutral-200" />
      <div className="space-y-4">
        {activities.map((a) => {
          const { Icon, bg, color } = getActivityIcon(a.type);
          return (
            <div key={a._id} className="flex gap-4">
              <div className={`w-7 h-7 rounded-full ${bg} flex items-center justify-center shrink-0 z-10`}><Icon className={`w-3.5 h-3.5 ${color}`} /></div>
              <div className="flex-1 bg-white border border-[#E4E2DC] rounded-xl p-4 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-neutral-800">{a.description}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{a.meta}</p>
                  </div>
                  <div className="text-left shrink-0 mr-4">
                    <p className="text-xs font-mono text-neutral-400">{formatRelativeTime(a.createdAt)}</p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">{a.performedBy.firstName} {a.performedBy.lastName}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-40 bg-neutral-100 rounded-xl animate-pulse" />
      <div className="h-24 bg-neutral-100 rounded-xl animate-pulse" />
      <div className="h-10 bg-neutral-100 rounded-lg animate-pulse" />
      {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 bg-neutral-100 rounded-md animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />)}
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar() {
  const navGroups = [
    { label: "الرئيسية", items: [{ Icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
    { label: "إدارة القضايا", items: [
      { Icon: Users, label: "العملاء", active: false }, { Icon: ScrollText, label: "التوكيلات", active: false },
      { Icon: Briefcase, label: "القضايا", active: true }, { Icon: CalendarDays, label: "الجلسات", active: false },
    ]},
    { label: "التشغيل", items: [{ Icon: CheckSquare, label: "المهام", active: false }, { Icon: Wallet, label: "المالية", active: false }] },
    { label: "الإعدادات", items: [{ Icon: Settings2, label: "إعدادات المكتب", active: false }] },
  ];
  return (
    <aside className="w-[260px] min-w-[260px] bg-[#0F2544] flex flex-col h-screen fixed right-0 top-0 bottom-0 z-50 overflow-y-auto">
      <div className="px-4 py-5 border-b border-white/10">
        <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-lg mb-2">ح</div>
        <p className="text-white font-semibold text-sm">مكتب الحق للمحاماة</p>
        <p className="text-white/45 text-xs">Al-Haq Law Firm</p>
      </div>
      <nav className="flex-1 px-2 py-3">
        {navGroups.map((g) => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] uppercase tracking-widest px-3 py-2">{g.label}</p>
            {g.items.map(({ Icon, label, active }) => (
              <button key={label} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] mb-0.5 transition-colors ${active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/[0.08]"}`}>
                <Icon className="w-4 h-4 shrink-0" />{label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-[11px] font-bold shrink-0">مس</div>
          <div className="flex-1 min-w-0"><p className="text-white text-[13px] font-medium">محمد السيد</p><p className="text-white/45 text-[11px]">مدير المكتب</p></div>
          <button className="text-white/40 hover:text-white/70 transition-colors"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </aside>
  );
}

// ─── UI STATE ─────────────────────────────────────────────────────────────────

type DialogMode = "add_session" | "add_task" | "add_payment" | "close_case" | "archive" | null;

interface UiState { activeTab: string; dialogMode: DialogMode; }
type UiAction = { type: "SET_TAB"; payload: string } | { type: "OPEN_DIALOG"; payload: DialogMode } | { type: "CLOSE_DIALOG" };

function uiReducer(s: UiState, a: UiAction): UiState {
  switch (a.type) {
    case "SET_TAB": return { ...s, activeTab: a.payload };
    case "OPEN_DIALOG": return { ...s, dialogMode: a.payload };
    case "CLOSE_DIALOG": return { ...s, dialogMode: null };
    default: return s;
  }
}

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function CaseDetailPage() {
  const [ui, uiDispatch] = useReducer(uiReducer, { activeTab: "overview", dialogMode: null });
  const [dev, setDev] = useState({ simulateLoading: false, simulateError: false, caseIndex: 0 });
  const [localSessions, setLocalSessions] = useState<ISession[]>(MOCK_SESSIONS);
  const [localTasks]    = useState<ICaseTask[]>(MOCK_TASKS);
  const [localPayments] = useState<ICasePayment[]>(MOCK_PAYMENTS);
  const toast = useToast();

  const activeCase = MOCK_CASES[dev.caseIndex] ?? MOCK_CASES[0]!;

  const handleAction = (action: string) => {
    if (action === "add_session") uiDispatch({ type: "OPEN_DIALOG", payload: "add_session" });
    else if (action === "add_task") uiDispatch({ type: "OPEN_DIALOG", payload: "add_task" });
    else if (action === "add_payment") uiDispatch({ type: "OPEN_DIALOG", payload: "add_payment" });
    else if (action === "close_case") uiDispatch({ type: "OPEN_DIALOG", payload: "close_case" });
    else if (action === "archive") uiDispatch({ type: "OPEN_DIALOG", payload: "archive" });
    else if (action === "upload_doc") toast.success("افتح حوار رفع المستند (مربوط بـ Cloudinary)");
    else if (action === "delete") toast.error("سيتم تأكيد الحذف في حوار منفصل");
  };

  const TABS = [
    { key: "overview",   label: "نظرة عامة",     Icon: LayoutDashboard,                  count: null },
    { key: "sessions",   label: "الجلسات",        Icon: CalendarDays,  count: localSessions.length },
    { key: "tasks",      label: "المهام",          Icon: CheckSquare,   count: localTasks.filter((t) => t.status !== "completed").length },
    { key: "documents",  label: "المستندات",       Icon: FolderOpen,    count: activeCase.documents.length },
    { key: "financials", label: "المالية",          Icon: Wallet,        count: null },
    { key: "activity",   label: "سجل النشاط",     Icon: History,       count: null },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]" dir="rtl" lang="ar">
      <Sidebar />
      <div className="flex flex-col flex-1 mr-[260px] h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 shrink-0">
          <nav className="flex items-center gap-1.5 text-[13px] text-neutral-500">
            <span>الرئيسية</span><span className="text-neutral-300">‹</span>
            <span className="cursor-pointer hover:text-[#0F2544] transition-colors">القضايا</span><span className="text-neutral-300">‹</span>
            <span className="text-[#0F2544] font-medium">{activeCase.internalFileNumber}</span>
          </nav>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors"><Search className="w-4 h-4" /></button>
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 relative transition-colors"><Bell className="w-4 h-4" /><span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B91C1C] rounded-full text-white text-[9px] flex items-center justify-center font-bold">٣</span></button>
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[11px] font-bold cursor-pointer">مس</div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-8 py-6">
          {dev.simulateLoading ? <PageSkeleton /> : dev.simulateError ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4"><AlertTriangle className="w-8 h-8 text-neutral-400" /></div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل بيانات القضية</h3>
              <button onClick={() => setDev((d) => ({ ...d, simulateError: false }))} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors mt-4">إعادة المحاولة</button>
            </div>
          ) : (
            <>
              <CaseHeroCard c={activeCase} onAction={handleAction} />
              <FinancialSummaryStrip c={activeCase} />
              {/* Tabs */}
              <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm overflow-hidden">
                {/* Tab Bar */}
                <div className="flex border-b border-[#E4E2DC] overflow-x-auto">
                  {TABS.map(({ key, label, Icon, count }) => (
                    <button key={key} onClick={() => uiDispatch({ type: "SET_TAB", payload: key })} className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${ui.activeTab === key ? "border-[#0F2544] text-[#0F2544]" : "border-transparent text-neutral-500 hover:text-neutral-700"}`}>
                      <Icon className="w-4 h-4" />{label}
                      {count !== null && count > 0 && <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${ui.activeTab === key ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-600"}`}>{count}</span>}
                    </button>
                  ))}
                </div>
                {/* Tab Content */}
                <div className="p-6">
                  {ui.activeTab === "overview"   && <OverviewTab c={activeCase} />}
                  {ui.activeTab === "sessions"   && <SessionsTab sessions={localSessions} onAdd={() => uiDispatch({ type: "OPEN_DIALOG", payload: "add_session" })} />}
                  {ui.activeTab === "tasks"      && <TasksTab tasks={localTasks} onAdd={() => uiDispatch({ type: "OPEN_DIALOG", payload: "add_task" })} />}
                  {ui.activeTab === "documents"  && <DocumentsTab docs={activeCase.documents} onUpload={() => toast.success("افتح حوار رفع المستند")} />}
                  {ui.activeTab === "financials" && <FinancialsTab c={activeCase} payments={localPayments} onAdd={() => uiDispatch({ type: "OPEN_DIALOG", payload: "add_payment" })} />}
                  {ui.activeTab === "activity"   && <ActivityTimeline activities={MOCK_ACTIVITY} />}
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Dialogs */}
      <AddSessionDialog open={ui.dialogMode === "add_session"} onClose={() => uiDispatch({ type: "CLOSE_DIALOG" })} onSuccess={() => { toast.success("تم جدولة الجلسة بنجاح"); setLocalSessions((p) => [{ _id: `s_new_${Date.now()}`, case: activeCase._id, hearingDate: new Date(Date.now() + 7 * 86400000).toISOString(), court: activeCase.court, status: "scheduled", createdBy: MOCK_LAWYERS[0]!, createdAt: new Date().toISOString() }, ...p]); }} />
      <AddTaskDialog open={ui.dialogMode === "add_task"} onClose={() => uiDispatch({ type: "CLOSE_DIALOG" })} onSuccess={() => toast.success("تم إضافة المهمة بنجاح")} />
      <AddPaymentDialog open={ui.dialogMode === "add_payment"} onClose={() => uiDispatch({ type: "CLOSE_DIALOG" })} onSuccess={() => toast.success("تم تسجيل المعاملة المالية")} />
      <CloseCaseDialog open={ui.dialogMode === "close_case"} onClose={() => uiDispatch({ type: "CLOSE_DIALOG" })} onSuccess={() => toast.success("تم إغلاق القضية بنجاح")} />
      {ui.dialogMode === "archive" && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={() => uiDispatch({ type: "CLOSE_DIALOG" })}>
          <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC]"><div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center"><Archive className="w-5 h-5 text-neutral-500" /></div><h2 className="text-base font-bold text-[#0F2544]">أرشفة القضية</h2></div>
            <div className="px-6 py-5"><p className="text-sm text-neutral-600 leading-relaxed">ستُنقل القضية إلى الأرشيف وستكون للاطلاع فقط. لن تُحسب ضمن القضايا النشطة.</p></div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]"><GhostBtn onClick={() => uiDispatch({ type: "CLOSE_DIALOG" })}>إلغاء</GhostBtn><button onClick={() => { toast.success("تمت أرشفة القضية"); uiDispatch({ type: "CLOSE_DIALOG" }); }} className="h-9 px-4 rounded-lg border border-[#0F2544] text-sm font-medium text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors">أرشفة</button></div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toast.toasts} />

      {/* Dev Controls */}
      <div className="fixed bottom-5 left-5 bg-[#071829] text-white rounded-xl p-3.5 z-[999] min-w-[230px] shadow-2xl" dir="ltr">
        <p className="text-[#C9A84C] text-[10px] uppercase tracking-widest font-semibold mb-3">⚙ Dev Controls</p>
        {(["simulateLoading", "simulateError"] as const).map((key) => (
          <div key={key} className="flex items-center justify-between mb-2 gap-3">
            <span className="text-white/70 text-[11px]">{{ simulateLoading: "Loading", simulateError: "Error" }[key]}</span>
            <button onClick={() => setDev((d) => ({ ...d, [key]: !d[key] }))} className={`w-9 h-5 rounded-full transition-colors relative ${dev[key] ? "bg-[#C9A84C]" : "bg-[#374151]"}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${dev[key] ? "left-0.5 translate-x-4" : "left-0.5"}`} />
            </button>
          </div>
        ))}
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-white/40 text-[10px] mb-2">Switch Case (0–7)</p>
          <div className="flex flex-wrap gap-1">
            {MOCK_CASES.map((mc, i) => (
              <button key={i} onClick={() => setDev((d) => ({ ...d, caseIndex: i }))} className={`w-7 h-7 rounded text-[11px] font-medium transition-colors ${dev.caseIndex === i ? "bg-[#C9A84C] text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`} title={mc.status}>{i}</button>
            ))}
          </div>
          <p className="text-white/30 text-[10px] mt-2">{MOCK_CASES[dev.caseIndex]?.status ?? ""} · {MOCK_CASES[dev.caseIndex]?.internalFileNumber ?? ""}</p>
        </div>
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-white/40 text-[10px] mb-2">Jump to tab</p>
          <div className="flex flex-wrap gap-1">
            {["overview","sessions","tasks","documents","financials","activity"].map((tab) => (
              <button key={tab} onClick={() => uiDispatch({ type: "SET_TAB", payload: tab })} className={`px-2 py-1 rounded text-[10px] font-medium transition-colors ${ui.activeTab === tab ? "bg-[#C9A84C] text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}>{tab}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
