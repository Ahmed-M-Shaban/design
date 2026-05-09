"use client";

import React, { useState, useEffect, useCallback, useRef, useReducer } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type SessionStatus    = "scheduled" | "attended" | "adjourned" | "postponed" | "cancelled";
type CaseStatus       = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";

interface IUserRef        { _id: string; firstName: string; lastName: string; }
interface IGovernorateRef { _id: string; nameAr: string; nameEn: string; }

interface ICaseRef {
  _id: string;
  internalFileNumber: string;
  courtCaseNumber?: string;
  caseSubject: string;
  caseType?: string;
  litigationDegree: LitigationDegree;
  status: CaseStatus;
  client: { _id: string; fullNameAr: string; clientType: "individual" | "company"; };
  responsibleLawyer: IUserRef;
}

interface ICourtRef {
  _id: string;
  nameAr: string;
  courtType: string;
  governorate: IGovernorateRef;
}

interface IDepartmentRef {
  _id: string;
  nameAr: string;
  specialization: string;
}

interface ISession {
  _id: string;
  tenant: string;
  case: ICaseRef;
  hearingDate: string;
  court: ICourtRef;
  department?: IDepartmentRef;
  courtRoom?: string;
  status: SessionStatus;
  outcome?: string;
  nextHearingDate?: string | null;
  adjournmentReason?: string;
  attendedBy?: IUserRef | null;
  reminderSentAt?: string | null;
  notes?: string;
  createdBy: IUserRef;
  createdAt: string;
  updatedAt: string;
}

interface CreateSessionDialogProps {
  caseId?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface DevControls {
  hasPreSelectedCase: boolean;
  simulateConflict: boolean;
  simulateError: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ZOD SCHEMA
// ─────────────────────────────────────────────────────────────────────────────

const createSessionSchema = z.object({
  caseId:       z.string().min(1, "يرجى اختيار القضية"),
  hearingDate:  z.string().min(1, "تاريخ الجلسة مطلوب"),
  hearingTime:  z.string().min(1, "وقت الجلسة مطلوب"),
  courtId:      z.string().min(1, "المحكمة مطلوبة"),
  departmentId: z.string().optional(),
  courtRoom:    z.string().optional(),
  notes:        z.string().optional(),
  reminderEnabled: z.boolean(),
  reminderTime: z.string().optional(),
}).refine(
  (d) => {
    if (!d.hearingDate || !d.hearingTime) return true;
    const dt = new Date(`${d.hearingDate}T${d.hearingTime}`);
    return dt > new Date();
  },
  { message: "تاريخ ووقت الجلسة يجب أن يكون في المستقبل", path: ["hearingDate"] }
);

type CreateSessionForm = z.infer<typeof createSessionSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// 3. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد",  lastName: "السيد" },
  { _id: "u2", firstName: "رامي",  lastName: "حسن"   },
  { _id: "u3", firstName: "نورا",  lastName: "أحمد"  },
];

const MOCK_COURTS: ICourtRef[] = [
  { _id: "ct1", nameAr: "محكمة القاهرة الابتدائية",          courtType: "ابتدائي", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct2", nameAr: "محكمة استئناف القاهرة",             courtType: "استئناف", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct3", nameAr: "محكمة القاهرة التجارية",            courtType: "تجاري",   governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct4", nameAr: "محكمة الجيزة الابتدائية",           courtType: "ابتدائي", governorate: { _id: "g2", nameAr: "الجيزة",  nameEn: "Giza"  } },
  { _id: "ct5", nameAr: "محكمة القاهرة الجزئية — المعادي",  courtType: "جزئي",    governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
];

const MOCK_DEPARTMENTS: IDepartmentRef[] = [
  { _id: "d1", nameAr: "الدائرة المدنية الأولى",   specialization: "مدني"         },
  { _id: "d2", nameAr: "الدائرة التجارية الثالثة", specialization: "تجاري"        },
  { _id: "d3", nameAr: "دائرة الأحوال الشخصية",   specialization: "أحوال شخصية" },
  { _id: "d4", nameAr: "الدائرة الجنائية الثانية", specialization: "جنائي"        },
];

const MOCK_CASES_REF: ICaseRef[] = [
  { _id: "c1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", litigationDegree: "ابتدائي", status: "active",   client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة",  clientType: "company"    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c2", internalFileNumber: "MLF-2025-031", courtCaseNumber: "٧٨٩/٢٠٢٥",  caseSubject: "دعوى إخلاء مسكن لعدم سداد الإيجار", caseType: "مدني", litigationDegree: "ابتدائي", status: "adjourned", client: { _id: "cl1", fullNameAr: "أحمد منصور كمال",    clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[1]! },
  { _id: "c3", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseSubject: "استئناف حكم ابتدائي — دعوى استرداد أموال", caseType: "تجاري", litigationDegree: "استئناف", status: "active",   client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة",  clientType: "company"    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c4", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥",  caseSubject: "مطالبة بدين — شيك مرتجع", caseType: "جنائي", litigationDegree: "جزئي", status: "active",   client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر",  clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c5", internalFileNumber: "MLF-2024-055", caseSubject: "قضية طلاق وحضانة أطفال", caseType: "أحوال شخصية", litigationDegree: "ابتدائي", status: "settled",  client: { _id: "cl3", fullNameAr: "سارة علي محمود",     clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[2]! },
];

const now = Date.now();
const D = (days: number, hour = 10, minute = 0): string =>
  new Date(new Date(now + days * 86400000).setHours(hour, minute, 0, 0)).toISOString();

const MOCK_SESSIONS: ISession[] = [
  { _id: "s1", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(0, 9, 30),   court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥",  status: "scheduled", attendedBy: null, reminderSentAt: new Date(now - 3600000).toISOString(), createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10" },
  { _id: "s2", tenant: "t1", case: MOCK_CASES_REF[1]!, hearingDate: D(0, 11, 0),   court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "أ١", status: "scheduled", attendedBy: null, reminderSentAt: null,                                    createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-03-12", updatedAt: "2025-03-12" },
  { _id: "s3", tenant: "t1", case: MOCK_CASES_REF[2]!, hearingDate: D(2, 10, 0),   court: MOCK_COURTS[1]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "٣",  status: "scheduled", attendedBy: null, reminderSentAt: null,                                    createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-01", updatedAt: "2025-03-01" },
  { _id: "s4", tenant: "t1", case: MOCK_CASES_REF[3]!, hearingDate: D(4, 9, 0),    court: MOCK_COURTS[4]!, department: MOCK_DEPARTMENTS[3]!, courtRoom: "٢",  status: "scheduled", attendedBy: null, reminderSentAt: null,                                    createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-05", updatedAt: "2025-03-05" },
  { _id: "s5", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(8, 10, 30),  court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥",  status: "postponed", attendedBy: null, reminderSentAt: null,                                    createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-15", updatedAt: "2025-03-20" },
];

const MOCK_CURRENT_USER = {
  _id: "u1", firstName: "محمد", lastName: "السيد", role: "firm_admin" as const,
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatDayOfWeekLong(dateStr: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("ar-EG", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}

function isFriday(dateStr: string): boolean {
  if (!dateStr) return false;
  return new Date(dateStr).getDay() === 5;
}

function todayDateStr(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

const LITIGATION_DEGREE_CLS: Record<LitigationDegree, string> = {
  "جزئي":    "bg-sky-100 text-sky-800",
  "ابتدائي": "bg-blue-100 text-blue-800",
  "استئناف": "bg-indigo-100 text-indigo-800",
  "نقض":     "bg-violet-100 text-violet-800",
};

const CASE_STATUS_CLS: Record<CaseStatus, string> = {
  active:   "bg-green-100 text-green-800",
  adjourned:"bg-blue-100 text-blue-800",
  closed:   "bg-neutral-100 text-neutral-600",
  won:      "bg-green-100 text-green-800",
  lost:     "bg-red-100 text-red-800",
  settled:  "bg-purple-100 text-purple-800",
  archived: "bg-neutral-100 text-neutral-500",
};

const CASE_STATUS_LABEL: Record<CaseStatus, string> = {
  active: "نشطة", adjourned: "مؤجلة", closed: "مغلقة", won: "كسب", lost: "خسارة", settled: "تسوية", archived: "مؤرشفة",
};

const QUICK_TIMES = [
  { label: "٨:٣٠ ص", value: "08:30" },
  { label: "٩:٠٠ ص", value: "09:00" },
  { label: "٩:٣٠ ص", value: "09:30" },
  { label: "١٠:٠٠ ص", value: "10:00" },
  { label: "١١:٠٠ ص", value: "11:00" },
  { label: "١٢:٠٠ م", value: "12:00" },
];

const REMINDER_OPTIONS = [
  { label: "٢٤ ساعة قبل", value: "24h" },
  { label: "٤٨ ساعة قبل", value: "48h" },
  { label: "٣ أيام قبل",  value: "3d"  },
  { label: "أسبوع قبل",   value: "7d"  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 5. MOCK RTK MUTATION
// ─────────────────────────────────────────────────────────────────────────────

function useCreateSessionMutation(simulateError: boolean): [
  (payload: CreateSessionForm) => Promise<void>,
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback(async (_payload: CreateSessionForm) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setIsLoading(false);
    if (simulateError) throw { data: { message: "حدث خطأ في الخادم. يرجى المحاولة مجدداً." } };
  }, [simulateError]);
  return [mutate, { isLoading }];
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. INLINE ICONS
// ─────────────────────────────────────────────────────────────────────────────

const Icon = {
  CalendarPlus:   (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="12" y1="14" x2="12" y2="18"/><line x1="10" y1="16" x2="14" y2="16"/></svg>,
  Briefcase:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>,
  Lock:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  Clock:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  Building2:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M6 12H4a2 2 0 0 0-2 2v8"/><path d="M18 9h2a2 2 0 0 1 2 2v11"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/></svg>,
  StickyNote:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3z"/><polyline points="15 3 15 9 21 9"/></svg>,
  Bell:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  X:              (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  ChevronDown:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 9 12 15 18 9"/></svg>,
  Search:         (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Check:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
  AlertTriangle:  (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  AlertCircle:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  Loader2:        (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  User:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Building:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>,
  LayoutDashboard:(p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  Users:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  ScrollText:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 0 1-4 0"/><path d="M10 7H8a2 2 0 0 0-2 2v10"/><path d="M8 7V5a2 2 0 1 0-4 0v3"/><line x1="14" y1="12" x2="20" y2="12"/><line x1="14" y1="16" x2="20" y2="16"/><line x1="14" y1="8" x2="20" y2="8"/></svg>,
  CalendarDays:   (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>,
  CheckSquare:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  Wallet:         (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>,
  Settings2:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>,
  LogOut:         (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  BellOff:        (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/></svg>,
  ChevronUp:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="18 15 12 9 6 15"/></svg>,
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. MINI TOAST
// ─────────────────────────────────────────────────────────────────────────────

interface ToastMsg { id: string; type: "success" | "error"; title: string; description?: string; }
const ToastCtx = React.createContext<{ addToast: (t: Omit<ToastMsg, "id">) => void }>({ addToast: () => undefined });

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const addToast = useCallback((t: Omit<ToastMsg, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { ...t, id }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.type === "success" ? 4000 : 6000);
  }, []);
  return (
    <ToastCtx.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-4 left-4 z-[300] flex flex-col gap-2 pointer-events-none" dir="rtl">
        {toasts.map(t => (
          <div key={t.id} className={`rounded-lg px-4 py-3 shadow-xl border text-sm flex items-start gap-3 min-w-[280px] pointer-events-auto bg-white ${t.type === "success" ? "border-green-200" : "border-red-200"}`}>
            <span className={`text-base mt-0.5 font-bold ${t.type === "success" ? "text-green-600" : "text-red-600"}`}>{t.type === "success" ? "✓" : "✕"}</span>
            <div><p className="font-semibold text-neutral-800">{t.title}</p>{t.description && <p className="text-xs text-neutral-500 mt-0.5">{t.description}</p>}</div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
function useToast() { return React.useContext(ToastCtx); }

// ─────────────────────────────────────────────────────────────────────────────
// 8. SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

// ── Case Combobox ──────────────────────────────────────────────────────────────
interface CaseComboboxProps {
  cases: ICaseRef[];
  value: string;
  onChange: (caseId: string) => void;
  disabled?: boolean;
  error?: string;
}
function CaseCombobox({ cases, value, onChange, disabled, error }: CaseComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = cases.find(c => c._id === value);

  const filtered = cases
    .filter(c => c.status === "active" || c.status === "adjourned")
    .filter(c =>
      !search ||
      c.internalFileNumber.toLowerCase().includes(search.toLowerCase()) ||
      c.caseSubject.includes(search) ||
      c.client.fullNameAr.includes(search)
    );

  useEffect(() => {
    function handler(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <label className="block text-xs font-medium text-neutral-700 mb-1">القضية <span className="text-red-500">*</span></label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(o => !o)}
        className={`w-full h-10 flex items-center justify-between gap-2 px-3 rounded-md border text-sm transition-all ${error ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"} ${disabled ? "bg-neutral-50 cursor-not-allowed" : "bg-white hover:border-neutral-300"} focus:outline-none focus:ring-2`}
      >
        {selected ? (
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544] shrink-0">{selected.internalFileNumber}</code>
            <span className="text-sm text-neutral-700 truncate">{selected.caseSubject}</span>
          </div>
        ) : (
          <span className="text-neutral-400">اختر القضية...</span>
        )}
        <Icon.ChevronDown className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {error && (
        <div className="flex items-center gap-1 mt-1">
          <Icon.AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
          <span className="text-xs text-red-600">{error}</span>
        </div>
      )}

      {open && (
        <div className="absolute top-full mt-1 right-0 left-0 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-xl overflow-hidden">
          <div className="p-2 border-b border-[#E4E2DC]">
            <div className="relative">
              <Icon.Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                autoFocus
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="ابحث عن قضية..."
                className="w-full h-9 rounded-md border border-[#E4E2DC] pr-9 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
              />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center mb-2">
                  <Icon.Briefcase className="w-5 h-5 text-neutral-400" />
                </div>
                <p className="text-sm text-neutral-500">لا توجد قضايا نشطة مطابقة</p>
              </div>
            ) : (
              filtered.map(c => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => { onChange(c._id); setOpen(false); setSearch(""); }}
                  className={`w-full flex items-center justify-between gap-3 px-3 h-14 hover:bg-neutral-50 transition-colors border-b border-[#E4E2DC]/50 last:border-0 ${value === c._id ? "bg-blue-50/40" : ""}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544] shrink-0">{c.internalFileNumber}</code>
                    <div className="min-w-0">
                      <p className="text-sm text-neutral-800 truncate text-right">{c.caseSubject}</p>
                      <p className="text-xs text-neutral-500 text-right">{c.client.fullNameAr}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${CASE_STATUS_CLS[c.status]}`}>{CASE_STATUS_LABEL[c.status]}</span>
                    {value === c._id && <Icon.Check className="w-4 h-4 text-blue-600" />}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Case Info Strip ────────────────────────────────────────────────────────────
interface CaseInfoStripProps { caseRef: ICaseRef; }
function CaseInfoStrip({ caseRef }: CaseInfoStripProps) {
  return (
    <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg px-3 py-2.5 flex items-center gap-3 mt-2">
      <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-bold shrink-0">
        {caseRef.client.clientType === "company" ? "ش" : caseRef.client.fullNameAr[0]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-neutral-800">{caseRef.client.fullNameAr}</span>
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${caseRef.client.clientType === "company" ? "bg-blue-100 text-blue-700" : "bg-neutral-100 text-neutral-600"}`}>
            {caseRef.client.clientType === "company" ? "شركة" : "فرد"}
          </span>
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${LITIGATION_DEGREE_CLS[caseRef.litigationDegree]}`}>
            {caseRef.litigationDegree}
          </span>
        </div>
        <p className="text-xs text-neutral-500 mt-0.5">المحامي المسؤول: {caseRef.responsibleLawyer.firstName} {caseRef.responsibleLawyer.lastName}</p>
      </div>
    </div>
  );
}

// ── Pre-selected Case Banner ───────────────────────────────────────────────────
interface PreSelectedBannerProps { caseRef: ICaseRef; }
function PreSelectedBanner({ caseRef }: PreSelectedBannerProps) {
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5 flex items-center gap-2.5 mb-4 group relative">
      <Icon.Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
      <code className="font-mono text-sm bg-white border border-blue-200 px-2 py-0.5 rounded text-[#0F2544] font-semibold">{caseRef.internalFileNumber}</code>
      <span className="text-sm text-neutral-700 truncate flex-1">{caseRef.caseSubject}</span>
      <div className="flex items-center gap-1 shrink-0">
        <Icon.Lock className="w-3 h-3 text-neutral-400" />
        <span className="text-xs text-neutral-400">محددة مسبقاً</span>
      </div>
    </div>
  );
}

// ── Time Quick Pills ───────────────────────────────────────────────────────────
interface TimeQuickPillsProps { selected: string; onSelect: (v: string) => void; }
function TimeQuickPills({ selected, onSelect }: TimeQuickPillsProps) {
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {QUICK_TIMES.map(t => (
        <button
          key={t.value}
          type="button"
          onClick={() => onSelect(t.value)}
          className={`text-xs rounded-full px-2.5 py-1 cursor-pointer transition-all ${selected === t.value ? "bg-[#0F2544] text-white shadow-sm" : "bg-neutral-100 text-neutral-600 hover:bg-[#0F2544] hover:text-white"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── Conflict Check ─────────────────────────────────────────────────────────────
interface ConflictCheckProps { sessions: ISession[]; hearingDate: string; hearingTime: string; courtId: string; simulateConflict: boolean; }
function ConflictCheck({ sessions, hearingDate, hearingTime, courtId, simulateConflict }: ConflictCheckProps) {
  if (!hearingDate || !hearingTime) return null;

  const targetDate = hearingDate;

  const conflict = simulateConflict
    ? sessions.find(s => s.court._id === courtId)
    : sessions.find(s => {
        const sd = new Date(s.hearingDate).toISOString().split("T")[0];
        return sd === targetDate && s.court._id === courtId;
      });

  if (conflict) {
    return (
      <div className="flex items-start gap-1.5 mt-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
        <Icon.AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
        <span className="text-xs text-amber-800">
          تعارض محتمل: لديك جلسة في نفس التوقيت في <strong>{conflict.court.nameAr}</strong>
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 mt-2">
      <Icon.Check className="w-3.5 h-3.5 text-green-600" />
      <span className="text-xs text-green-700">لا يوجد تعارض في هذا الموعد</span>
    </div>
  );
}

// ── Section Heading ────────────────────────────────────────────────────────────
interface SectionHeadingProps { icon: React.FC<React.SVGProps<SVGSVGElement>>; label: string; }
function SectionHeading({ icon: Ic, label }: SectionHeadingProps) {
  return (
    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[#E4E2DC]">
      <Ic className="w-4 h-4 text-[#0F2544]" />
      <span className="text-sm font-semibold text-[#0F2544]">{label}</span>
    </div>
  );
}

// ── Reminder Toggle ────────────────────────────────────────────────────────────
interface ReminderToggleProps {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  reminderTime: string;
  onTimeChange: (v: string) => void;
}
function ReminderToggle({ enabled, onToggle, reminderTime, onTimeChange }: ReminderToggleProps) {
  return (
    <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Icon.Bell className={`w-4 h-4 ${enabled ? "text-amber-500" : "text-neutral-400"}`} />
          <div>
            <p className="text-sm font-medium text-neutral-700">إرسال تذكير قبل الجلسة</p>
            <p className="text-xs text-neutral-500 mt-0.5">سيتم إرسال تذكير تلقائي بالبريد الإلكتروني والواتساب</p>
          </div>
        </div>
        {/* Toggle switch */}
        <div
          onClick={() => onToggle(!enabled)}
          className={`relative w-11 h-6 rounded-full cursor-pointer transition-colors shrink-0 ${enabled ? "bg-[#0F2544]" : "bg-neutral-200"}`}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${enabled ? "right-0.5" : "right-5"}`} />
        </div>
      </div>
      {/* Reminder time selector — slide down */}
      <div className={`overflow-hidden transition-all duration-200 ${enabled ? "max-h-20 mt-3" : "max-h-0"}`}>
        <div className="pt-2 border-t border-[#E4E2DC]">
          <label className="text-xs font-medium text-neutral-600 mb-1.5 block">وقت التذكير</label>
          <div className="flex flex-wrap gap-2">
            {REMINDER_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onTimeChange(opt.value)}
                className={`text-xs rounded-full px-3 py-1.5 border transition-all ${reminderTime === opt.value ? "bg-amber-100 border-amber-300 text-amber-800 font-semibold" : "border-[#E4E2DC] text-neutral-600 hover:border-amber-300 hover:bg-amber-50"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Form Error ─────────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <div className="flex items-center gap-1 mt-1">
      <Icon.AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
      <span className="text-xs text-red-600">{msg}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. CREATE SESSION DIALOG
// ─────────────────────────────────────────────────────────────────────────────

function CreateSessionDialog({ caseId, isOpen, onClose }: CreateSessionDialogProps & { simulateError?: boolean }) {
  return null; // overridden below — actual impl is inner component
}

// Exported dialog with full logic
function CreateSessionDialogInner({
  caseId,
  isOpen,
  onClose,
  simulateError,
  simulateConflict,
}: CreateSessionDialogProps & { simulateError: boolean; simulateConflict: boolean }) {
  const { addToast } = useToast();
  const [createSession, { isLoading }] = useCreateSessionMutation(simulateError);

  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("24h");

  // Resolve pre-selected case
  const preSelectedCase = caseId ? MOCK_CASES_REF.find(c => c._id === caseId) : undefined;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateSessionForm>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: {
      caseId:          caseId ?? "",
      hearingDate:     "",
      hearingTime:     "",
      courtId:         preSelectedCase ? (MOCK_COURTS[0]?._id ?? "") : "",
      departmentId:    "",
      courtRoom:       "",
      notes:           "",
      reminderEnabled: true,
      reminderTime:    "24h",
    },
  });

  const watchCaseId      = watch("caseId");
  const watchCourtId     = watch("courtId");
  const watchHearingDate = watch("hearingDate");
  const watchHearingTime = watch("hearingTime");

  const selectedCase = MOCK_CASES_REF.find(c => c._id === watchCaseId);

  // When case changes, auto-fill court
  useEffect(() => {
    if (selectedCase) {
      // Pick first court as mock auto-fill
      setValue("courtId", MOCK_COURTS[0]?._id ?? "");
      setValue("departmentId", MOCK_DEPARTMENTS[0]?._id ?? "");
    }
  }, [selectedCase, setValue]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      reset({
        caseId: caseId ?? "",
        hearingDate: "", hearingTime: "",
        courtId: preSelectedCase ? (MOCK_COURTS[0]?._id ?? "") : "",
        departmentId: "", courtRoom: "", notes: "",
        reminderEnabled: true, reminderTime: "24h",
      });
      setReminderEnabled(true);
      setReminderTime("24h");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const onSubmit = async (data: CreateSessionForm) => {
    try {
      await createSession({ ...data, reminderEnabled, reminderTime });
      addToast({ type: "success", title: "تم جدولة الجلسة بنجاح", description: `جلسة ${selectedCase?.internalFileNumber ?? ""} — ${data.hearingDate}` });
      onClose();
    } catch (error) {
      const msg = (error as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      addToast({ type: "error", title: "فشل جدولة الجلسة", description: msg });
    }
  };

  if (!isOpen) return null;

  const showConflictCheck = !!(watchHearingDate && watchHearingTime && watchCourtId);
  const selectedCourtObj  = MOCK_COURTS.find(c => c._id === watchCourtId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir="rtl">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 z-10 flex flex-col max-h-[92vh]">

        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-[#E4E2DC] shrink-0">
          <div className="w-10 h-10 rounded-lg bg-[#0F2544]/10 flex items-center justify-center shrink-0">
            <Icon.CalendarPlus className="w-5 h-5 text-[#0F2544]" />
          </div>
          <div className="flex-1">
            <h2 className="text-[18px] font-bold text-[#0F2544]">جدولة جلسة جديدة</h2>
            <p className="text-xs text-neutral-500 mt-0.5">حدد القضية والمحكمة وموعد الجلسة</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors">
            <Icon.X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <form id="create-session-form" onSubmit={handleSubmit(onSubmit)} noValidate>

            {/* ── SECTION A: القضية ─────────────────────────────────────────── */}
            <section className="space-y-2">
              <SectionHeading icon={Icon.Briefcase} label="القضية" />

              {preSelectedCase ? (
                <PreSelectedBanner caseRef={preSelectedCase} />
              ) : (
                <>
                  <CaseCombobox
                    cases={MOCK_CASES_REF}
                    value={watchCaseId}
                    onChange={v => setValue("caseId", v, { shouldValidate: true })}
                    disabled={isLoading}
                    error={errors.caseId?.message}
                  />
                  {selectedCase && <CaseInfoStrip caseRef={selectedCase} />}
                </>
              )}
            </section>

            {/* ── SECTION B: موعد الجلسة ─────────────────────────────────────── */}
            <section className={`space-y-2 transition-opacity ${!watchCaseId && !preSelectedCase ? "opacity-40 pointer-events-none" : ""}`}>
              <SectionHeading icon={Icon.Clock} label="موعد الجلسة" />
              <div className="grid grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    تاريخ الجلسة <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    min={todayDateStr()}
                    disabled={isLoading}
                    {...register("hearingDate")}
                    className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 ${errors.hearingDate ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"} disabled:bg-neutral-50`}
                  />
                  {/* Day label */}
                  {watchHearingDate && (
                    <p className={`text-xs mt-1 ${isFriday(watchHearingDate) ? "text-amber-600 font-medium" : "text-neutral-500"}`}>
                      {isFriday(watchHearingDate) && "⚠ "}
                      {formatDayOfWeekLong(watchHearingDate)}
                      {isFriday(watchHearingDate) && " — تحقق من أوقات المحكمة"}
                    </p>
                  )}
                  <FieldError msg={errors.hearingDate?.message} />
                </div>

                {/* Time */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    وقت الجلسة <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    dir="ltr"
                    disabled={isLoading}
                    {...register("hearingTime")}
                    className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 ${errors.hearingTime ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"} disabled:bg-neutral-50`}
                  />
                  <TimeQuickPills
                    selected={watchHearingTime}
                    onSelect={v => setValue("hearingTime", v, { shouldValidate: true })}
                  />
                  <FieldError msg={errors.hearingTime?.message} />
                </div>
              </div>

              {/* Conflict check */}
              {showConflictCheck && (
                <ConflictCheck
                  sessions={MOCK_SESSIONS}
                  hearingDate={watchHearingDate}
                  hearingTime={watchHearingTime}
                  courtId={watchCourtId}
                  simulateConflict={simulateConflict}
                />
              )}
            </section>

            {/* ── SECTION C: المحكمة والقاعة ─────────────────────────────────── */}
            <section className={`space-y-3 transition-opacity ${!watchCaseId && !preSelectedCase ? "opacity-40 pointer-events-none" : ""}`}>
              <SectionHeading icon={Icon.Building2} label="المحكمة والقاعة" />

              <div className="grid grid-cols-2 gap-4">
                {/* Court */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    المحكمة <span className="text-red-500">*</span>
                  </label>
                  <select
                    disabled={isLoading}
                    {...register("courtId")}
                    className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 bg-white ${errors.courtId ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"} disabled:bg-neutral-50`}
                  >
                    <option value="">اختر المحكمة...</option>
                    {MOCK_COURTS.map(c => (
                      <option key={c._id} value={c._id}>{c.nameAr}</option>
                    ))}
                  </select>
                  {selectedCourtObj && (
                    <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${selectedCourtObj.courtType === "ابتدائي" ? "bg-blue-100 text-blue-700" : selectedCourtObj.courtType === "استئناف" ? "bg-indigo-100 text-indigo-700" : "bg-sky-100 text-sky-700"}`}>{selectedCourtObj.courtType}</span>
                      <span>{selectedCourtObj.governorate.nameAr}</span>
                    </p>
                  )}
                  <FieldError msg={errors.courtId?.message} />
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">الدائرة <span className="text-neutral-400 font-normal">(اختياري)</span></label>
                  <select
                    disabled={isLoading}
                    {...register("departmentId")}
                    className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 bg-white disabled:bg-neutral-50"
                  >
                    <option value="">اختر الدائرة...</option>
                    {MOCK_DEPARTMENTS.map(d => (
                      <option key={d._id} value={d._id}>{d.nameAr}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Court Room — half width */}
              <div className="max-w-xs">
                <label className="block text-xs font-medium text-neutral-700 mb-1">رقم القاعة <span className="text-neutral-400 font-normal">(اختياري)</span></label>
                <input
                  type="text"
                  disabled={isLoading}
                  placeholder="مثال: ٥ أو أ٢ أو القاعة الكبرى"
                  {...register("courtRoom")}
                  className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 placeholder:text-neutral-400 disabled:bg-neutral-50"
                />
              </div>
            </section>

            {/* ── SECTION D: ملاحظات وتذكير ────────────────────────────────── */}
            <section className="space-y-3">
              <SectionHeading icon={Icon.StickyNote} label="ملاحظات وتذكير" />

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">ملاحظات الجلسة <span className="text-neutral-400 font-normal">(اختياري)</span></label>
                <textarea
                  rows={3}
                  disabled={isLoading}
                  placeholder="ما يجب تحضيره لهذه الجلسة — مستندات، مذكرات، شهود..."
                  {...register("notes")}
                  className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 placeholder:text-neutral-400 resize-none disabled:bg-neutral-50"
                />
              </div>

              <ReminderToggle
                enabled={reminderEnabled}
                onToggle={setReminderEnabled}
                reminderTime={reminderTime}
                onTimeChange={setReminderTime}
              />
            </section>

          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/60 rounded-b-xl shrink-0">
          <p className="text-xs text-neutral-400">الحقول المعلّمة بـ <span className="text-red-500">*</span> إلزامية</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors disabled:opacity-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              form="create-session-form"
              disabled={isLoading}
              className="h-9 px-5 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-2 disabled:opacity-70"
            >
              {isLoading && <Icon.Loader2 className="w-4 h-4 animate-spin" />}
              جدولة الجلسة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

const NAV_GROUPS = [
  { label: "الرئيسية",       items: [{ Icon: Icon.LayoutDashboard, label: "لوحة التحكم", active: false }] },
  { label: "إدارة القضايا", items: [
    { Icon: Icon.Users,       label: "العملاء",   active: false },
    { Icon: Icon.ScrollText,  label: "التوكيلات", active: false },
    { Icon: Icon.Briefcase,   label: "القضايا",   active: false },
    { Icon: Icon.CalendarDays,label: "الجلسات",   active: true  },
  ]},
  { label: "التشغيل", items: [
    { Icon: Icon.CheckSquare, label: "المهام",    active: false },
    { Icon: Icon.Wallet,      label: "المالية",   active: false },
  ]},
  { label: "الإعدادات", items: [{ Icon: Icon.Settings2, label: "إعدادات المكتب", active: false }] },
];

function Sidebar() {
  return (
    <aside className="fixed top-0 right-0 h-full w-[260px] bg-[#0F2544] flex flex-col z-30">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-lg">م</div>
          <div>
            <p className="text-white font-semibold text-sm">{MOCK_CURRENT_USER.tenant.firmNameAr}</p>
            <p className="text-white/50 text-xs">{MOCK_CURRENT_USER.tenant.firmName}</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {NAV_GROUPS.map(g => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">{g.label}</p>
            {g.items.map(it => (
              <button key={it.label} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${it.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/[0.08]"}`}>
                <it.Icon className="w-4 h-4 shrink-0" />
                {it.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-sm font-semibold">{MOCK_CURRENT_USER.firstName[0]}</div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm truncate">{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</p>
          <p className="text-white/50 text-xs">مدير المكتب</p>
        </div>
        <button className="text-white/40 hover:text-white/80 transition-colors"><Icon.LogOut className="w-4 h-4" /></button>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

function TopBar() {
  return (
    <header className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] z-20 flex items-center px-8 gap-4">
      <nav className="flex items-center gap-1 text-sm text-neutral-500 flex-1">
        <span>الرئيسية</span><span className="mx-1 text-neutral-300">‹</span>
        <span className="text-[#0F2544] font-medium">الجلسات</span>
      </nav>
      <div className="flex items-center gap-3">
        <button className="w-9 h-9 rounded-md hover:bg-neutral-100 flex items-center justify-center text-neutral-500 relative">
          <Icon.Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
        </button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-sm font-semibold">{MOCK_CURRENT_USER.firstName[0]}</div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. DEV CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

interface DevControlsPanelProps { controls: DevControls; onChange: (c: Partial<DevControls>) => void; }
function DevControlsPanel({ controls, onChange }: DevControlsPanelProps) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="fixed bottom-4 right-4 z-[200] bg-[#071829] text-white rounded-xl shadow-2xl overflow-hidden" style={{ maxWidth: 240 }}>
      <button onClick={() => setExpanded(e => !e)} className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-[#C9A84C] tracking-widest uppercase">
        Dev Controls
        <Icon.ChevronDown className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-2 border-t border-white/10 pt-3">
          {(["hasPreSelectedCase", "simulateConflict", "simulateError"] as const).map(key => (
            <label key={key} className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs text-white/70">{key}</span>
              <div onClick={() => onChange({ [key]: !controls[key] })} className={`relative w-9 h-5 rounded-full transition-colors ${controls[key] ? "bg-[#C9A84C]" : "bg-white/20"}`}>
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${controls[key] ? "right-0.5" : "right-4"}`} />
              </div>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. ROOT PAGE (wraps dialog in full shell for preview)
// ─────────────────────────────────────────────────────────────────────────────

function SessionsPageShell() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [devControls, setDevControls] = useState<DevControls>({
    hasPreSelectedCase: false,
    simulateConflict: false,
    simulateError: false,
  });

  // Pre-selected case: c1 = "MLF-2025-047"
  const preSelectedCaseId = devControls.hasPreSelectedCase ? "c1" : undefined;

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />

      <main className="mr-[260px] mt-14 px-8 py-6">
        {/* Page header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الجلسات</h1>
            <p className="text-sm text-neutral-500 mt-1">جميع جلسات المحاكم المجدولة والسابقة</p>
          </div>
          <button
            onClick={() => setDialogOpen(true)}
            className="h-9 px-4 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-1.5"
          >
            <Icon.CalendarPlus className="w-4 h-4" />
            جلسة جديدة
          </button>
        </div>

        {/* Placeholder content */}
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#0F2544]/8 flex items-center justify-center">
            <Icon.CalendarDays className="w-8 h-8 text-[#0F2544]/40" />
          </div>
          <p className="text-sm font-medium text-neutral-500">هذا تجريبي لمكوّن الحوار — انقر على الزر أعلاه لفتحه</p>
          <p className="text-xs text-neutral-400 max-w-sm">
            استخدم لوحة Dev Controls (أسفل اليمين) للتبديل بين الحالات: قضية محددة مسبقاً، تعارض مواعيد، خطأ في الحفظ.
          </p>
          <button
            onClick={() => setDialogOpen(true)}
            className="mt-2 h-9 px-5 rounded-md text-sm font-medium border-2 border-dashed border-[#0F2544]/30 text-[#0F2544]/60 hover:border-[#0F2544] hover:text-[#0F2544] transition-colors flex items-center gap-2"
          >
            <Icon.CalendarPlus className="w-4 h-4" />
            فتح حوار جدولة جلسة
          </button>
        </div>
      </main>

      {/* Dialog */}
      <CreateSessionDialogInner
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        caseId={preSelectedCaseId}
        simulateError={devControls.simulateError}
        simulateConflict={devControls.simulateConflict}
      />

      <DevControlsPanel controls={devControls} onChange={p => setDevControls(prev => ({ ...prev, ...p }))} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

// Named export for use in other screens
export { CreateSessionDialogInner as CreateSessionDialog };

// Default export = full page shell (for standalone preview / Next.js page)
export default function Page() {
  return (
    <ToastProvider>
      <SessionsPageShell />
    </ToastProvider>
  );
}
