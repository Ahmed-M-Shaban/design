"use client";

import React, { useState, useEffect, useCallback, useReducer } from "react";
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
  _id: string; nameAr: string; courtType: string; governorate: IGovernorateRef;
}

interface IDepartmentRef {
  _id: string; nameAr: string; specialization: string;
}

interface ISession {
  _id: string; tenant: string;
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
  createdAt: string; updatedAt: string;
}

type DialogMode = "view" | "edit";

interface SessionDetailEditDialogProps {
  session: ISession;
  mode?: DialogMode;
  isOpen: boolean;
  onClose: () => void;
  simulateError?: boolean;
}

interface DevControls {
  sessionIndex: number;
  startInEdit: boolean;
  simulateError: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ZOD SCHEMA
// ─────────────────────────────────────────────────────────────────────────────

const editSessionSchema = z.object({
  hearingDate:       z.string().min(1, "تاريخ الجلسة مطلوب"),
  hearingTime:       z.string().min(1, "وقت الجلسة مطلوب"),
  courtId:           z.string().min(1, "المحكمة مطلوبة"),
  departmentId:      z.string().optional(),
  courtRoom:         z.string().optional(),
  status:            z.enum(["scheduled", "attended", "adjourned", "postponed", "cancelled"]),
  outcome:           z.string().optional(),
  adjournmentReason: z.string().optional(),
  nextHearingDate:   z.string().optional(),
  nextHearingTime:   z.string().optional(),
  attendedById:      z.string().optional(),
  notes:             z.string().optional(),
})
  .refine(
    d => d.status !== "attended" || (d.attendedById && d.attendedById.length > 0),
    { message: "يرجى تحديد من حضر الجلسة", path: ["attendedById"] }
  )
  .refine(
    d => !["adjourned", "postponed"].includes(d.status) || (d.adjournmentReason && d.adjournmentReason.length > 0),
    { message: "سبب التأجيل مطلوب", path: ["adjournmentReason"] }
  );

type EditSessionForm = z.infer<typeof editSessionSchema>;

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
  { _id: "c4", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥",  caseSubject: "مطالبة بدين — شيك مرتجع", caseType: "جنائي", litigationDegree: "جزئي",    status: "active",   client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر",  clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c5", internalFileNumber: "MLF-2024-055", caseSubject: "قضية طلاق وحضانة أطفال", caseType: "أحوال شخصية", litigationDegree: "ابتدائي", status: "settled",  client: { _id: "cl3", fullNameAr: "سارة علي محمود",     clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[2]! },
];

const now = Date.now();
const D = (days: number, hour = 10, minute = 0): string =>
  new Date(new Date(now + days * 86400000).setHours(hour, minute, 0, 0)).toISOString();

const MOCK_SESSIONS: ISession[] = [
  { _id: "s1", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(0, 9, 30),  court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥",  status: "scheduled", attendedBy: null, reminderSentAt: new Date(now - 3600000).toISOString(), notes: "جلسة المرافعة الختامية — يجب الحضور قبل الموعد بـ ٣٠ دقيقة", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10" },
  { _id: "s2", tenant: "t1", case: MOCK_CASES_REF[1]!, hearingDate: D(0, 11, 0),  court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "أ١", status: "scheduled", attendedBy: null, reminderSentAt: null, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-03-12", updatedAt: "2025-03-12" },
  { _id: "s3", tenant: "t1", case: MOCK_CASES_REF[2]!, hearingDate: D(2, 10, 0),  court: MOCK_COURTS[1]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "٣",  status: "scheduled", attendedBy: null, reminderSentAt: null, notes: "تقديم مذكرة الاستئناف", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-01", updatedAt: "2025-03-01" },
  { _id: "s4", tenant: "t1", case: MOCK_CASES_REF[3]!, hearingDate: D(4, 9, 0),   court: MOCK_COURTS[4]!, department: MOCK_DEPARTMENTS[3]!, courtRoom: "٢",  status: "scheduled", attendedBy: null, reminderSentAt: null, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-05", updatedAt: "2025-03-05" },
  { _id: "s5", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(8, 10, 30), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥",  status: "postponed", attendedBy: null, reminderSentAt: null, notes: "تأجيل بطلب من الخصم", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-15", updatedAt: "2025-03-20" },
  { _id: "s6", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(-30, 10, 0), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥", status: "attended", outcome: "تم سماع شهادة شهود الإثبات وتأجيل النطق بالحكم لجلسة قادمة", nextHearingDate: D(0, 9, 30), attendedBy: MOCK_LAWYERS[0]!, reminderSentAt: D(-31, 8, 0), createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-01", updatedAt: "2025-02-08" },
  { _id: "s7", tenant: "t1", case: MOCK_CASES_REF[1]!, hearingDate: D(-45, 11, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, status: "attended", outcome: "تقديم صحيفة الدعوى وإيداع حافظة المستندات. تحدد جلسة لإعلان الخصم.", nextHearingDate: D(0, 11, 0), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-01-20", updatedAt: "2025-02-01" },
  { _id: "s8", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(-60, 9, 0),  court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, status: "adjourned", adjournmentReason: "تأجيل لإعلان الخصم بصحيفة الدعوى — لم يُعلَن حتى اليوم", nextHearingDate: D(-30, 10, 0), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-01-10" },
  { _id: "s9", tenant: "t1", case: MOCK_CASES_REF[4]!, hearingDate: D(-15, 10, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[2]!, status: "cancelled", notes: "ألغيت الجلسة بعد التسوية الودية بين الطرفين", attendedBy: null, createdBy: MOCK_LAWYERS[2]!, createdAt: "2025-03-01", updatedAt: "2025-03-14" },
];

const MOCK_CURRENT_USER = {
  _id: "u1", firstName: "محمد", lastName: "السيد", role: "firm_admin" as const,
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

const QUICK_TIMES = [
  { label: "٨:٣٠ ص", value: "08:30" }, { label: "٩:٠٠ ص", value: "09:00" },
  { label: "٩:٣٠ ص", value: "09:30" }, { label: "١٠:٠٠ ص", value: "10:00" },
  { label: "١١:٠٠ ص", value: "11:00" }, { label: "١٢:٠٠ م", value: "12:00" },
];

// ─────────────────────────────────────────────────────────────────────────────
// 4. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: true });
}
function isoToDateInput(iso: string): string {
  return new Date(iso).toISOString().split("T")[0] ?? "";
}
function isoToTimeInput(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function getStatusConfig(status: SessionStatus): { label: string; cls: string; dot: string } {
  const map: Record<SessionStatus, { label: string; cls: string; dot: string }> = {
    scheduled: { label: "مجدول",  cls: "bg-blue-100 text-blue-800",    dot: "bg-blue-500"   },
    attended:  { label: "حضر",    cls: "bg-green-100 text-green-800",  dot: "bg-green-500"  },
    adjourned: { label: "مؤجلة",  cls: "bg-amber-100 text-amber-800",  dot: "bg-amber-500"  },
    postponed: { label: "مرجأة",  cls: "bg-orange-100 text-orange-800", dot: "bg-orange-500" },
    cancelled: { label: "ملغاة",  cls: "bg-red-100 text-red-800",      dot: "bg-red-500"    },
  };
  return map[status];
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. MOCK RTK HOOKS
// ─────────────────────────────────────────────────────────────────────────────

function useUpdateSessionMutation(simulateError: boolean): [
  (payload: EditSessionForm & { sessionId: string }) => Promise<void>,
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback(async (_payload: EditSessionForm & { sessionId: string }) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setIsLoading(false);
    if (simulateError) throw { data: { message: "حدث خطأ في الخادم. يرجى المحاولة مجدداً." } };
  }, [simulateError]);
  return [mutate, { isLoading }];
}

function useSendReminderMutation(): [
  (sessionId: string) => Promise<void>,
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback(async (_id: string) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setIsLoading(false);
  }, []);
  return [mutate, { isLoading }];
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. ICONS
// ─────────────────────────────────────────────────────────────────────────────

const Icon = {
  CalendarDays:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>,
  Building2:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M6 12H4a2 2 0 0 0-2 2v8"/><path d="M18 9h2a2 2 0 0 1 2 2v11"/><path d="M10 6h4M10 10h4M10 14h4M10 18h4"/></svg>,
  Briefcase:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>,
  ClipboardCheck:  (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>,
  Bell:            (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  Pencil:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  X:               (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Lock:            (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  AlertTriangle:   (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  AlertCircle:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  StickyNote:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3z"/><polyline points="15 3 15 9 21 9"/></svg>,
  UserCheck:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>,
  Check:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
  Loader2:         (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  ChevronDown:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 9 12 15 18 9"/></svg>,
  Clock:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  XCircle:         (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
  LayoutDashboard: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  Users:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  ScrollText:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 0 1-4 0"/><path d="M10 7H8a2 2 0 0 0-2 2v10"/><path d="M8 7V5a2 2 0 1 0-4 0v3"/><line x1="14" y1="12" x2="20" y2="12"/><line x1="14" y1="16" x2="20" y2="16"/><line x1="14" y1="8" x2="20" y2="8"/></svg>,
  CheckSquare:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  Wallet:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>,
  Settings2:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>,
  LogOut:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. TOAST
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
            <span className={`font-bold mt-0.5 ${t.type === "success" ? "text-green-600" : "text-red-600"}`}>{t.type === "success" ? "✓" : "✕"}</span>
            <div>
              <p className="font-semibold text-neutral-800">{t.title}</p>
              {t.description && <p className="text-xs text-neutral-500 mt-0.5">{t.description}</p>}
            </div>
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

// ── Session Identity Card (left panel, view mode) ─────────────────────────────
function SessionIdentityCard({ session }: { session: ISession }) {
  const cfg = getStatusConfig(session.status);
  const isCancelled = session.status === "cancelled";

  return (
    <div className={`bg-gradient-to-br from-[#0F2544] to-[#071829] rounded-xl p-5 text-white h-full flex flex-col ${isCancelled ? "opacity-70" : ""}`}>
      {/* Top: icon + status badge */}
      <div className="flex items-center justify-between mb-4">
        <Icon.CalendarDays className="w-5 h-5 text-[#C9A84C]" />
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.cls}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
          {cfg.label}
        </span>
      </div>

      {/* Date + Time */}
      <p className="font-mono text-xl font-bold text-white leading-snug">{formatDateShort(session.hearingDate)}</p>
      <p className="text-[#C9A84C] font-mono text-lg font-bold mt-0.5">{formatTime(session.hearingDate)}</p>

      <div className="border-t border-white/20 my-4" />

      {/* Court info */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Icon.Building2 className="w-3.5 h-3.5 text-white/70 shrink-0" />
          <span className="text-sm text-white/80 leading-snug">{session.court.nameAr}</span>
        </div>
        {session.department && (
          <p className="text-xs text-white/60 pr-5">{session.department.nameAr}</p>
        )}
        {session.courtRoom && (
          <p className="text-xs text-white/50 pr-5">قاعة {session.courtRoom}</p>
        )}
      </div>

      <div className="border-t border-white/20 my-4" />

      {/* Case info */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Icon.Briefcase className="w-3.5 h-3.5 text-white/70 shrink-0" />
          <code className="font-mono text-xs text-white/80">{session.case.internalFileNumber}</code>
        </div>
        <p className="text-xs text-white/60 pr-5 line-clamp-2">{session.case.caseSubject}</p>
        <p className="text-xs text-white/40 pr-5">{session.case.client.fullNameAr}</p>
      </div>

      <div className="flex-1" />

      {/* Attendance */}
      {session.attendedBy && (
        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-white/10">
          <Icon.UserCheck className="w-3.5 h-3.5 text-[#1A7F5A] shrink-0" />
          <span className="text-xs text-white/70">{session.attendedBy.firstName} {session.attendedBy.lastName}</span>
        </div>
      )}

      {/* Reminder status */}
      <div className="flex items-center gap-1.5 mt-2">
        <Icon.Bell className={`w-3.5 h-3.5 shrink-0 ${session.reminderSentAt ? "text-green-400" : "text-white/30"}`} />
        {session.reminderSentAt ? (
          <span className="text-xs text-green-400">أُرسل التذكير {formatDateShort(session.reminderSentAt)}</span>
        ) : (
          <span className="text-xs text-white/40">لم يُرسل التذكير بعد</span>
        )}
      </div>
    </div>
  );
}

// ── Outcome Panel (view mode, right panel) ────────────────────────────────────
function OutcomePanel({ session }: { session: ISession }) {
  const hasOutcome = ["attended", "adjourned", "postponed"].includes(session.status);
  if (!hasOutcome) return null;

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon.ClipboardCheck className="w-4 h-4 text-[#0F2544]" />
        <span className="text-sm font-semibold text-[#0F2544]">نتيجة الجلسة</span>
      </div>

      {session.status === "attended" && session.outcome && (
        <div className="border-r-4 border-green-500 pr-3 bg-green-50/50 rounded-md p-3 mb-3">
          <p className="text-sm text-neutral-700 leading-relaxed">{session.outcome}</p>
        </div>
      )}

      {(session.status === "adjourned" || session.status === "postponed") && session.adjournmentReason && (
        <div className="border-r-4 border-amber-500 pr-3 bg-amber-50/50 rounded-md p-3 mb-3 flex items-start gap-2">
          <Icon.AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-800">{session.adjournmentReason}</p>
        </div>
      )}

      {session.nextHearingDate && (
        <div className="flex items-center gap-1.5 mt-2">
          <Icon.CalendarDays className="w-3.5 h-3.5 text-blue-500" />
          <span className="text-xs text-blue-600 font-medium">
            الجلسة القادمة: {formatDate(session.nextHearingDate)}
          </span>
        </div>
      )}
    </div>
  );
}

// ── Info Grid (view mode, right panel) ────────────────────────────────────────
function InfoGrid({ session }: { session: ISession }) {
  const cfg = getStatusConfig(session.status);
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "التاريخ",  value: <span className="font-mono text-sm">{formatDate(session.hearingDate)}</span> },
    { label: "الوقت",    value: <span className="font-mono text-sm font-bold text-[#0F2544]">{formatTime(session.hearingDate)}</span> },
    { label: "المحكمة",  value: <span className="text-sm">{session.court.nameAr}</span> },
    { label: "الدائرة",  value: <span className="text-sm">{session.department?.nameAr ?? "—"}</span> },
    { label: "القاعة",   value: <span className="text-sm">{session.courtRoom ?? "—"}</span> },
    { label: "الحالة",   value: <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.cls}`}><span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}/>{cfg.label}</span> },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#E4E2DC] p-4 mb-4">
      <div className="space-y-0">
        {rows.map((row, i) => (
          <div key={row.label} className={`flex items-center justify-between py-2.5 ${i < rows.length - 1 ? "border-b border-[#E4E2DC]/60" : ""}`}>
            <span className="text-xs font-medium text-neutral-500">{row.label}</span>
            <div className="text-right">{row.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Status Selector (edit mode) ───────────────────────────────────────────────
interface StatusSelectorProps { value: SessionStatus; onChange: (v: SessionStatus) => void; }
function StatusSelector({ value, onChange }: StatusSelectorProps) {
  const statuses: SessionStatus[] = ["scheduled", "attended", "adjourned", "postponed", "cancelled"];
  return (
    <div className="flex flex-wrap gap-2">
      {statuses.map(s => {
        const cfg = getStatusConfig(s);
        const active = value === s;
        return (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold border transition-all ${active ? cfg.cls + " border-current shadow-sm" : "border-[#E4E2DC] text-neutral-500 hover:bg-neutral-50"}`}
          >
            <span className={`w-2 h-2 rounded-full ${active ? cfg.dot : "bg-neutral-300"}`} />
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Conditional Outcome Fields (edit mode) ────────────────────────────────────
interface ConditionalOutcomeFieldsProps {
  status: SessionStatus;
  register: ReturnType<typeof useForm<EditSessionForm>>["register"];
  setValue: ReturnType<typeof useForm<EditSessionForm>>["setValue"];
  watch: ReturnType<typeof useForm<EditSessionForm>>["watch"];
  errors: ReturnType<typeof useForm<EditSessionForm>>["formState"]["errors"];
  isLoading: boolean;
}
function ConditionalOutcomeFields({ status, register, setValue, watch, errors, isLoading }: ConditionalOutcomeFieldsProps) {
  const nextHearingTime = watch("nextHearingTime");

  if (status === "attended") {
    return (
      <div className="space-y-4 pt-3 border-t border-[#E4E2DC]">
        {/* Attended By */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">حضر بواسطة <span className="text-red-500">*</span></label>
          <select disabled={isLoading} {...register("attendedById")} className={`w-full h-10 rounded-md border px-3 text-sm bg-white focus:outline-none focus:ring-2 ${errors.attendedById ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"}`}>
            <option value="">اختر المحامي...</option>
            {MOCK_LAWYERS.map(l => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
          </select>
          <FieldError msg={errors.attendedById?.message} />
        </div>
        {/* Outcome */}
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">ما تم في الجلسة</label>
          <textarea rows={3} disabled={isLoading} {...register("outcome")} placeholder="اكتب ما تم في الجلسة من إجراءات وقرارات..." className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none disabled:bg-neutral-50" />
        </div>
        {/* Next Hearing */}
        <NextHearingFields register={register} setValue={setValue} nextHearingTime={nextHearingTime ?? ""} isLoading={isLoading} />
      </div>
    );
  }

  if (status === "adjourned" || status === "postponed") {
    const label = status === "adjourned" ? "سبب التأجيل" : "سبب الإرجاء";
    return (
      <div className="space-y-4 pt-3 border-t border-[#E4E2DC]">
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">{label} <span className="text-red-500">*</span></label>
          <textarea rows={2} disabled={isLoading} {...register("adjournmentReason")} placeholder={`اكتب ${label}...`} className={`w-full rounded-md border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 resize-none disabled:bg-neutral-50 ${errors.adjournmentReason ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"}`} />
          <FieldError msg={errors.adjournmentReason?.message} />
        </div>
        <NextHearingFields register={register} setValue={setValue} nextHearingTime={nextHearingTime ?? ""} isLoading={isLoading} />
      </div>
    );
  }

  if (status === "cancelled") {
    return (
      <div className="pt-3 border-t border-[#E4E2DC]">
        <label className="block text-xs font-medium text-neutral-700 mb-1">سبب الإلغاء</label>
        <textarea rows={2} disabled={isLoading} {...register("adjournmentReason")} placeholder="سبب إلغاء الجلسة..." className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none disabled:bg-neutral-50" />
      </div>
    );
  }

  return null;
}

// ── Next Hearing Fields ────────────────────────────────────────────────────────
interface NextHearingFieldsProps {
  register: ReturnType<typeof useForm<EditSessionForm>>["register"];
  setValue: ReturnType<typeof useForm<EditSessionForm>>["setValue"];
  nextHearingTime: string;
  isLoading: boolean;
}
function NextHearingFields({ register, setValue, nextHearingTime, isLoading }: NextHearingFieldsProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-700 mb-1">موعد الجلسة القادمة <span className="text-neutral-400 font-normal">(اختياري)</span></label>
      <div className="grid grid-cols-2 gap-3">
        <input type="date" dir="ltr" disabled={isLoading} {...register("nextHearingDate")} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:bg-neutral-50" />
        <input type="time" dir="ltr" disabled={isLoading} {...register("nextHearingTime")} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:bg-neutral-50" />
      </div>
      {/* Quick time pills */}
      <div className="flex flex-wrap gap-1.5 mt-1.5">
        {QUICK_TIMES.map(t => (
          <button key={t.value} type="button" onClick={() => setValue("nextHearingTime", t.value)}
            className={`text-xs rounded-full px-2.5 py-1 transition-all ${nextHearingTime === t.value ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-600 hover:bg-[#0F2544]/10"}`}>
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Locked Case Strip (edit mode) ──────────────────────────────────────────────
function LockedCaseStrip({ session }: { session: ISession }) {
  return (
    <div className="bg-neutral-50 border border-[#E4E2DC] rounded-lg px-3 py-2.5 flex items-center gap-2.5 mb-5">
      <Icon.Lock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
      <span className="text-xs text-neutral-500">القضية:</span>
      <code className="font-mono text-sm bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544] font-semibold">{session.case.internalFileNumber}</code>
      <span className="text-sm text-neutral-600 truncate flex-1">{session.case.caseSubject}</span>
      <span className="text-xs text-neutral-400 shrink-0">لا يمكن تغييرها</span>
    </div>
  );
}

// ── Section Heading ────────────────────────────────────────────────────────────
function SectionHeading({ icon: Ic, label }: { icon: React.FC<React.SVGProps<SVGSVGElement>>; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[#E4E2DC]">
      <Ic className="w-4 h-4 text-[#0F2544]" />
      <span className="text-sm font-semibold text-[#0F2544]">{label}</span>
    </div>
  );
}

// ── Field Error ────────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <div className="flex items-center gap-1 mt-1">
      <Icon.AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
      <span className="text-xs text-red-600">{msg}</span>
    </div>
  );
}

// ── Dirty Close Guard ──────────────────────────────────────────────────────────
interface DirtyCloseGuardProps { onLeave: () => void; onStay: () => void; }
function DirtyCloseGuard({ onLeave, onStay }: DirtyCloseGuardProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onStay} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6 z-10 border border-amber-200" dir="rtl">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-md bg-amber-100 flex items-center justify-center">
            <Icon.AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <h3 className="text-[16px] font-bold text-neutral-800">تعديلات غير محفوظة</h3>
        </div>
        <p className="text-sm text-neutral-600 mb-5">لديك تعديلات لم يتم حفظها. هل تريد المغادرة وفقدانها؟</p>
        <div className="flex gap-2 justify-end">
          <button onClick={onStay}  className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">البقاء</button>
          <button onClick={onLeave} className="h-9 px-4 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors">المغادرة دون حفظ</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. MAIN DIALOG
// ─────────────────────────────────────────────────────────────────────────────

function SessionDetailEditDialog({
  session: initialSession,
  mode: initialMode = "view",
  isOpen,
  onClose,
  simulateError = false,
}: SessionDetailEditDialogProps) {
  const { addToast } = useToast();
  const [isEditing, setIsEditing] = useState(initialMode === "edit");
  const [localSession, setLocalSession] = useState(initialSession);
  const [showDirtyGuard, setShowDirtyGuard] = useState(false);
  const [updateSession, { isLoading: isSaving }] = useUpdateSessionMutation(simulateError);
  const [sendReminder, { isLoading: isSendingReminder }] = useSendReminderMutation();

  // Reset when dialog opens or session changes
  useEffect(() => {
    if (isOpen) {
      setLocalSession(initialSession);
      setIsEditing(initialMode === "edit");
      setShowDirtyGuard(false);
    }
  }, [isOpen, initialSession, initialMode]);

  // Form for edit mode
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isDirty } } = useForm<EditSessionForm>({
    resolver: zodResolver(editSessionSchema),
    defaultValues: {
      hearingDate:       isoToDateInput(initialSession.hearingDate),
      hearingTime:       isoToTimeInput(initialSession.hearingDate),
      courtId:           initialSession.court._id,
      departmentId:      initialSession.department?._id ?? "",
      courtRoom:         initialSession.courtRoom ?? "",
      status:            initialSession.status,
      outcome:           initialSession.outcome ?? "",
      adjournmentReason: initialSession.adjournmentReason ?? "",
      nextHearingDate:   initialSession.nextHearingDate ? isoToDateInput(initialSession.nextHearingDate) : "",
      nextHearingTime:   initialSession.nextHearingDate ? isoToTimeInput(initialSession.nextHearingDate) : "",
      attendedById:      initialSession.attendedBy?._id ?? "",
      notes:             initialSession.notes ?? "",
    },
  });

  const watchStatus       = watch("status");
  const watchHearingTime  = watch("hearingTime");

  // When switching to edit mode, reset form with current session data
  const enterEditMode = () => {
    reset({
      hearingDate:       isoToDateInput(localSession.hearingDate),
      hearingTime:       isoToTimeInput(localSession.hearingDate),
      courtId:           localSession.court._id,
      departmentId:      localSession.department?._id ?? "",
      courtRoom:         localSession.courtRoom ?? "",
      status:            localSession.status,
      outcome:           localSession.outcome ?? "",
      adjournmentReason: localSession.adjournmentReason ?? "",
      nextHearingDate:   localSession.nextHearingDate ? isoToDateInput(localSession.nextHearingDate) : "",
      nextHearingTime:   localSession.nextHearingDate ? isoToTimeInput(localSession.nextHearingDate) : "",
      attendedById:      localSession.attendedBy?._id ?? "",
      notes:             localSession.notes ?? "",
    });
    setIsEditing(true);
  };

  const handleClose = () => {
    if (isEditing && isDirty) { setShowDirtyGuard(true); return; }
    onClose();
  };

  const handleSendReminder = async () => {
    try {
      await sendReminder(localSession._id);
      setLocalSession(p => ({ ...p, reminderSentAt: new Date().toISOString() }));
      addToast({ type: "success", title: "تم إرسال التذكير", description: `تم إرسال تذكير لجلسة ${localSession.case.internalFileNumber}` });
    } catch {
      addToast({ type: "error", title: "فشل الإرسال" });
    }
  };

  const onSubmit = async (data: EditSessionForm) => {
    try {
      await updateSession({ ...data, sessionId: localSession._id });
      // Merge updated fields into local session for optimistic view
      const attendedByObj = MOCK_LAWYERS.find(l => l._id === data.attendedById);
      const courtObj = MOCK_COURTS.find(c => c._id === data.courtId);
      const deptObj  = MOCK_DEPARTMENTS.find(d => d._id === data.departmentId);
      setLocalSession(p => ({
        ...p,
        hearingDate: new Date(`${data.hearingDate}T${data.hearingTime}`).toISOString(),
        court: courtObj ?? p.court,
        department: deptObj ?? p.department,
        courtRoom: data.courtRoom ?? p.courtRoom,
        status: data.status,
        outcome: data.outcome,
        adjournmentReason: data.adjournmentReason,
        nextHearingDate: data.nextHearingDate ? new Date(`${data.nextHearingDate}T${data.nextHearingTime ?? "10:00"}`).toISOString() : null,
        attendedBy: attendedByObj ?? p.attendedBy,
        notes: data.notes,
      }));
      addToast({ type: "success", title: "تم حفظ التعديلات", description: `جلسة ${localSession.case.internalFileNumber} تم تحديثها.` });
      setIsEditing(false);
    } catch (error) {
      const msg = (error as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع.";
      addToast({ type: "error", title: "فشل الحفظ", description: msg });
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center" dir="rtl">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" onClick={handleClose} />
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 z-10 flex flex-col max-h-[92vh]">

          {/* ── HEADER ───────────────────────────────────────────────────── */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-[#E4E2DC] shrink-0">
            {isEditing ? (
              <>
                <div className="w-9 h-9 rounded-lg bg-[#0F2544]/10 flex items-center justify-center">
                  <Icon.Pencil className="w-4 h-4 text-[#0F2544]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-[18px] font-bold text-[#0F2544]">تعديل الجلسة</h2>
                  <p className="text-xs text-neutral-400 mt-0.5">القضية لا يمكن تغييرها</p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {(() => {
                      const cfg = getStatusConfig(localSession.status);
                      return (
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                      );
                    })()}
                    <h2 className="text-[17px] font-bold text-[#0F2544]">
                      جلسة {formatDate(localSession.hearingDate)}
                    </h2>
                  </div>
                </div>
                <div className="mr-auto">
                  <button onClick={enterEditMode} className="h-8 px-3 rounded-md text-xs font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors flex items-center gap-1.5">
                    <Icon.Pencil className="w-3.5 h-3.5" />
                    تعديل
                  </button>
                </div>
              </>
            )}
            <button onClick={handleClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors">
              <Icon.X className="w-5 h-5" />
            </button>
          </div>

          {/* ── BODY ─────────────────────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto">

            {/* VIEW MODE */}
            {!isEditing && (
              <div className="grid grid-cols-5 gap-5 p-5 h-full">
                {/* Left: Identity Card */}
                <div className="col-span-2">
                  <SessionIdentityCard session={localSession} />
                </div>
                {/* Right: Content panels */}
                <div className="col-span-3">
                  <OutcomePanel session={localSession} />
                  <InfoGrid session={localSession} />
                  {localSession.notes && (
                    <div className="bg-amber-50/40 rounded-xl border border-amber-100 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon.StickyNote className="w-3.5 h-3.5 text-amber-600" />
                        <span className="text-xs font-semibold text-amber-700">ملاحظات</span>
                      </div>
                      <p className="text-sm text-neutral-600 italic leading-relaxed">{localSession.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* EDIT MODE */}
            {isEditing && (
              <div className="px-6 py-5">
                <LockedCaseStrip session={localSession} />
                <form id="edit-session-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">

                  {/* Section 1: موعد الجلسة */}
                  <section>
                    <SectionHeading icon={Icon.Clock} label="موعد الجلسة" />
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">تاريخ الجلسة <span className="text-red-500">*</span></label>
                        <input type="date" dir="ltr" disabled={isSaving} {...register("hearingDate")} className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 disabled:bg-neutral-50 ${errors.hearingDate ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"}`} />
                        <FieldError msg={errors.hearingDate?.message} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">وقت الجلسة <span className="text-red-500">*</span></label>
                        <input type="time" dir="ltr" disabled={isSaving} {...register("hearingTime")} className={`w-full h-10 rounded-md border px-3 text-sm focus:outline-none focus:ring-2 disabled:bg-neutral-50 ${errors.hearingTime ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"}`} />
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {QUICK_TIMES.map(t => (
                            <button key={t.value} type="button" onClick={() => setValue("hearingTime", t.value, { shouldDirty: true })}
                              className={`text-xs rounded-full px-2.5 py-1 transition-all ${watchHearingTime === t.value ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-600 hover:bg-[#0F2544]/10"}`}>
                              {t.label}
                            </button>
                          ))}
                        </div>
                        <FieldError msg={errors.hearingTime?.message} />
                      </div>
                    </div>
                  </section>

                  {/* Section 2: المحكمة والقاعة */}
                  <section>
                    <SectionHeading icon={Icon.Building2} label="المحكمة والقاعة" />
                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">المحكمة <span className="text-red-500">*</span></label>
                        <select disabled={isSaving} {...register("courtId")} className={`w-full h-10 rounded-md border px-3 text-sm bg-white focus:outline-none focus:ring-2 ${errors.courtId ? "border-red-400 focus:ring-red-200" : "border-[#E4E2DC] focus:ring-[#0F2544]/20"} disabled:bg-neutral-50`}>
                          <option value="">اختر المحكمة...</option>
                          {MOCK_COURTS.map(c => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
                        </select>
                        <FieldError msg={errors.courtId?.message} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">الدائرة <span className="text-neutral-400 font-normal">(اختياري)</span></label>
                        <select disabled={isSaving} {...register("departmentId")} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:bg-neutral-50">
                          <option value="">اختر الدائرة...</option>
                          {MOCK_DEPARTMENTS.map(d => <option key={d._id} value={d._id}>{d.nameAr}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="max-w-xs">
                      <label className="block text-xs font-medium text-neutral-700 mb-1">رقم القاعة <span className="text-neutral-400 font-normal">(اختياري)</span></label>
                      <input type="text" disabled={isSaving} placeholder="مثال: ٥ أو أ٢" {...register("courtRoom")} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:bg-neutral-50" />
                    </div>
                  </section>

                  {/* Section 3: الحالة ونتيجتها */}
                  <section>
                    <SectionHeading icon={Icon.ClipboardCheck} label="حالة الجلسة ونتيجتها" />
                    <StatusSelector value={watchStatus} onChange={v => setValue("status", v, { shouldDirty: true })} />
                    <div className="mt-3">
                      <ConditionalOutcomeFields status={watchStatus} register={register} setValue={setValue} watch={watch} errors={errors} isLoading={isSaving} />
                    </div>
                  </section>

                  {/* Section 4: ملاحظات */}
                  <section>
                    <SectionHeading icon={Icon.StickyNote} label="ملاحظات" />
                    <textarea rows={3} disabled={isSaving} placeholder="ملاحظات الجلسة..." {...register("notes")} className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none disabled:bg-neutral-50" />
                  </section>

                </form>
              </div>
            )}
          </div>

          {/* ── FOOTER ───────────────────────────────────────────────────── */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-[#E4E2DC] bg-neutral-50/60 rounded-b-xl shrink-0">
            {/* Left side indicators */}
            <div className="flex items-center gap-2">
              {isEditing && isDirty && (
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-xs text-amber-600 font-medium">تعديلات غير محفوظة</span>
                </div>
              )}
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-2">
              {!isEditing ? (
                <>
                  <button onClick={handleClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إغلاق</button>
                  {localSession.status === "scheduled" && !localSession.reminderSentAt && (
                    <button onClick={handleSendReminder} disabled={isSendingReminder} className="h-9 px-3 rounded-md text-sm font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors flex items-center gap-1.5 disabled:opacity-60">
                      {isSendingReminder ? <Icon.Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon.Bell className="w-3.5 h-3.5" />}
                      إرسال تذكير
                    </button>
                  )}
                  <button onClick={enterEditMode} className="h-9 px-3 rounded-md text-sm font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors flex items-center gap-1.5">
                    <Icon.Pencil className="w-3.5 h-3.5" />
                    تعديل الجلسة
                  </button>
                  {localSession.status === "scheduled" && (
                    <button onClick={() => addToast({ type: "success", title: "جاهز لتسجيل النتيجة", description: "يمكن تسجيل نتيجة الجلسة من وضع التعديل." })} className="h-9 px-4 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-1.5">
                      <Icon.ClipboardCheck className="w-3.5 h-3.5" />
                      تسجيل النتيجة
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button type="button" onClick={handleClose} disabled={isSaving} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors disabled:opacity-50">إلغاء</button>
                  <button type="submit" form="edit-session-form" disabled={isSaving} className="h-9 px-5 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-2 disabled:opacity-70">
                    {isSaving && <Icon.Loader2 className="w-4 h-4 animate-spin" />}
                    حفظ التعديلات
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dirty Close Guard */}
      {showDirtyGuard && (
        <DirtyCloseGuard
          onLeave={() => { setShowDirtyGuard(false); onClose(); }}
          onStay={() => setShowDirtyGuard(false)}
        />
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

const NAV_GROUPS = [
  { label: "الرئيسية",       items: [{ Ic: Icon.LayoutDashboard, label: "لوحة التحكم", active: false }] },
  { label: "إدارة القضايا", items: [
    { Ic: Icon.Users,        label: "العملاء",   active: false },
    { Ic: Icon.ScrollText,   label: "التوكيلات", active: false },
    { Ic: Icon.Briefcase,    label: "القضايا",   active: false },
    { Ic: Icon.CalendarDays, label: "الجلسات",   active: true  },
  ]},
  { label: "التشغيل", items: [
    { Ic: Icon.CheckSquare,  label: "المهام",   active: false },
    { Ic: Icon.Wallet,       label: "المالية",  active: false },
  ]},
  { label: "الإعدادات", items: [{ Ic: Icon.Settings2, label: "إعدادات المكتب", active: false }] },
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
                <it.Ic className="w-4 h-4 shrink-0" />
                {it.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-sm font-semibold">{MOCK_CURRENT_USER.firstName[0]}</div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm">{MOCK_CURRENT_USER.firstName} {MOCK_CURRENT_USER.lastName}</p>
          <p className="text-white/50 text-xs">مدير المكتب</p>
        </div>
        <button className="text-white/40 hover:text-white/80"><Icon.LogOut className="w-4 h-4" /></button>
      </div>
    </aside>
  );
}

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
// 11. DEV CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

function DevControlsPanel({ controls, onChange }: { controls: DevControls; onChange: (c: Partial<DevControls>) => void }) {
  const [expanded, setExpanded] = useState(true);
  const sessionLabels = MOCK_SESSIONS.map((s, i) => `[${i}] ${s.status} — ${s.case.internalFileNumber}`);
  return (
    <div className="fixed bottom-4 right-4 z-[200] bg-[#071829] text-white rounded-xl shadow-2xl overflow-hidden" style={{ maxWidth: 290 }}>
      <button onClick={() => setExpanded(e => !e)} className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-[#C9A84C] tracking-widest uppercase">
        Dev Controls
        <Icon.ChevronDown className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-white/10 pt-3">
          <div>
            <p className="text-xs text-white/50 mb-1.5">Session (sessionIndex)</p>
            <select
              value={controls.sessionIndex}
              onChange={e => onChange({ sessionIndex: Number(e.target.value) })}
              className="w-full rounded-md bg-white/10 border border-white/20 px-2 py-1.5 text-xs text-white focus:outline-none"
            >
              {sessionLabels.map((l, i) => <option key={i} value={i}>{l}</option>)}
            </select>
          </div>
          {(["startInEdit", "simulateError"] as const).map(key => (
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
// 12. PAGE SHELL
// ─────────────────────────────────────────────────────────────────────────────

// SESSION CARDS on the background page — small session list for context
function SessionRow({ session, onClick }: { session: ISession; onClick: () => void }) {
  const cfg = getStatusConfig(session.status);
  return (
    <tr className="h-14 border-b border-[#E4E2DC]/60 hover:bg-neutral-50/60 transition-colors cursor-pointer" onClick={onClick}>
      <td className="px-4 py-2">
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-sm font-medium text-neutral-700">{formatDateShort(session.hearingDate)}</span>
          <span className="font-mono text-xs text-[#0F2544] font-bold">{formatTime(session.hearingDate)}</span>
        </div>
      </td>
      <td className="px-4 py-2">
        <code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544]">{session.case.internalFileNumber}</code>
      </td>
      <td className="px-4 py-2 text-sm text-neutral-700 max-w-[200px] truncate">{session.court.nameAr}</td>
      <td className="px-4 py-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.cls}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />{cfg.label}
        </span>
      </td>
    </tr>
  );
}

function SessionsPageShell() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeSessionIdx, setActiveSessionIdx] = useState(0);
  const [devControls, setDevControls] = useState<DevControls>({ sessionIndex: 0, startInEdit: false, simulateError: false });

  const activeSession = MOCK_SESSIONS[devControls.sessionIndex] ?? MOCK_SESSIONS[0]!;

  const openSession = (idx: number) => {
    setActiveSessionIdx(idx);
    setDevControls(p => ({ ...p, sessionIndex: idx }));
    setDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />

      <main className="mr-[260px] mt-14 px-8 py-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الجلسات</h1>
            <p className="text-sm text-neutral-500 mt-1">انقر على أي جلسة لعرض حوار التفاصيل / التعديل</p>
          </div>
        </div>

        {/* Sessions table */}
        <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E2DC] bg-neutral-50">
            <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider">انقر على صف لفتح حوار الشاشة 6.3</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                {["التاريخ والوقت", "رقم الملف", "المحكمة", "الحالة"].map(h => (
                  <th key={h} className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-neutral-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOCK_SESSIONS.map((s, i) => (
                <SessionRow key={s._id} session={s} onClick={() => openSession(i)} />
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* Dialog */}
      <SessionDetailEditDialog
        key={`${devControls.sessionIndex}-${devControls.startInEdit}`}
        session={activeSession}
        mode={devControls.startInEdit ? "edit" : "view"}
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        simulateError={devControls.simulateError}
      />

      <DevControlsPanel
        controls={devControls}
        onChange={p => {
          setDevControls(prev => ({ ...prev, ...p }));
          // Auto-open dialog when sessionIndex changes from dev panel
          if ("sessionIndex" in p) setDialogOpen(true);
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

export { SessionDetailEditDialog };

export default function Page() {
  return (
    <ToastProvider>
      <SessionsPageShell />
    </ToastProvider>
  );
}
