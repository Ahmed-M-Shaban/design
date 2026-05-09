"use client";

import React, { useReducer, useState, useEffect, useCallback } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type SessionStatus = "scheduled" | "attended" | "adjourned" | "postponed" | "cancelled";
type CaseStatus = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";
type SessionDialogMode = "view" | "edit" | "record_outcome" | "cancel" | "create" | null;

interface IUserRef { _id: string; firstName: string; lastName: string; }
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

interface SessionsFilters {
  search: string;
  status: string;
  courtId: string;
  lawyerId: string;
  caseId: string;
  dateFrom: string;
  dateTo: string;
  upcoming: boolean;
}

interface SessionsUiState {
  dialogMode: SessionDialogMode;
  selectedSessionId: string | null;
  filters: SessionsFilters;
  pagination: { page: number; limit: number };
  showAdvancedFilters: boolean;
  bannerDismissed: boolean;
}

type SessionsUiAction =
  | { type: "SET_FILTER"; payload: Partial<SessionsFilters> }
  | { type: "CLEAR_FILTERS" }
  | { type: "SET_PAGE"; payload: number }
  | { type: "OPEN_DIALOG"; payload: { mode: SessionDialogMode; sessionId?: string } }
  | { type: "OPEN_CREATE" }
  | { type: "CLOSE_DIALOG" }
  | { type: "TOGGLE_ADVANCED_FILTERS" }
  | { type: "DISMISS_BANNER" };

interface DevControls {
  simulateLoading: boolean;
  simulateError: boolean;
  simulateEmpty: boolean;
  showTodayBanner: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن" },
  { _id: "u3", firstName: "نورا", lastName: "أحمد" },
];

const MOCK_COURTS: ICourtRef[] = [
  { _id: "ct1", nameAr: "محكمة القاهرة الابتدائية", courtType: "ابتدائي", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct2", nameAr: "محكمة استئناف القاهرة", courtType: "استئناف", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct3", nameAr: "محكمة القاهرة التجارية", courtType: "تجاري", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct4", nameAr: "محكمة الجيزة الابتدائية", courtType: "ابتدائي", governorate: { _id: "g2", nameAr: "الجيزة", nameEn: "Giza" } },
  { _id: "ct5", nameAr: "محكمة القاهرة الجزئية — المعادي", courtType: "جزئي", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
];

const MOCK_DEPARTMENTS: IDepartmentRef[] = [
  { _id: "d1", nameAr: "الدائرة المدنية الأولى", specialization: "مدني" },
  { _id: "d2", nameAr: "الدائرة التجارية الثالثة", specialization: "تجاري" },
  { _id: "d3", nameAr: "دائرة الأحوال الشخصية", specialization: "أحوال شخصية" },
  { _id: "d4", nameAr: "الدائرة الجنائية الثانية", specialization: "جنائي" },
];

const MOCK_CASES_REF: ICaseRef[] = [
  { _id: "c1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", litigationDegree: "ابتدائي", status: "active", client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة", clientType: "company" }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c2", internalFileNumber: "MLF-2025-031", courtCaseNumber: "٧٨٩/٢٠٢٥", caseSubject: "دعوى إخلاء مسكن لعدم سداد الإيجار", caseType: "مدني", litigationDegree: "ابتدائي", status: "adjourned", client: { _id: "cl1", fullNameAr: "أحمد منصور كمال", clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[1]! },
  { _id: "c3", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseSubject: "استئناف حكم ابتدائي — دعوى استرداد أموال", caseType: "تجاري", litigationDegree: "استئناف", status: "active", client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة", clientType: "company" }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c4", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥", caseSubject: "مطالبة بدين — شيك مرتجع", caseType: "جنائي", litigationDegree: "جزئي", status: "active", client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر", clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c5", internalFileNumber: "MLF-2024-055", caseSubject: "قضية طلاق وحضانة أطفال", caseType: "أحوال شخصية", litigationDegree: "ابتدائي", status: "settled", client: { _id: "cl3", fullNameAr: "سارة علي محمود", clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[2]! },
];

const now = Date.now();
const D = (days: number, hour = 10, minute = 0): string =>
  new Date(new Date(now + days * 86400000).setHours(hour, minute, 0, 0)).toISOString();

const MOCK_SESSIONS: ISession[] = [
  { _id: "s1", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(0, 9, 30), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥", status: "scheduled", attendedBy: null, reminderSentAt: new Date(now - 3600000).toISOString(), notes: "جلسة المرافعة الختامية — يجب الحضور قبل الموعد بـ ٣٠ دقيقة", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10" },
  { _id: "s2", tenant: "t1", case: MOCK_CASES_REF[1]!, hearingDate: D(0, 11, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "أ١", status: "scheduled", attendedBy: null, reminderSentAt: null, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-03-12", updatedAt: "2025-03-12" },
  { _id: "s3", tenant: "t1", case: MOCK_CASES_REF[2]!, hearingDate: D(2, 10, 0), court: MOCK_COURTS[1]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "٣", status: "scheduled", attendedBy: null, reminderSentAt: null, notes: "تقديم مذكرة الاستئناف", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-01", updatedAt: "2025-03-01" },
  { _id: "s4", tenant: "t1", case: MOCK_CASES_REF[3]!, hearingDate: D(4, 9, 0), court: MOCK_COURTS[4]!, department: MOCK_DEPARTMENTS[3]!, courtRoom: "٢", status: "scheduled", attendedBy: null, reminderSentAt: null, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-05", updatedAt: "2025-03-05" },
  { _id: "s5", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(8, 10, 30), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥", status: "postponed", attendedBy: null, reminderSentAt: null, notes: "تأجيل بطلب من الخصم", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-15", updatedAt: "2025-03-20" },
  { _id: "s6", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(-30, 10, 0), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥", status: "attended", outcome: "تم سماع شهادة شهود الإثبات وتأجيل النطق بالحكم لجلسة قادمة", nextHearingDate: D(0, 9, 30), attendedBy: MOCK_LAWYERS[0]!, reminderSentAt: D(-31, 8, 0), createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-01", updatedAt: "2025-02-08" },
  { _id: "s7", tenant: "t1", case: MOCK_CASES_REF[1]!, hearingDate: D(-45, 11, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, status: "attended", outcome: "تقديم صحيفة الدعوى وإيداع حافظة المستندات. تحدد جلسة لإعلان الخصم.", nextHearingDate: D(0, 11, 0), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-01-20", updatedAt: "2025-02-01" },
  { _id: "s8", tenant: "t1", case: MOCK_CASES_REF[0]!, hearingDate: D(-60, 9, 0), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, status: "adjourned", adjournmentReason: "تأجيل لإعلان الخصم بصحيفة الدعوى — لم يُعلَن حتى اليوم", nextHearingDate: D(-30, 10, 0), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-01-10" },
  { _id: "s9", tenant: "t1", case: MOCK_CASES_REF[4]!, hearingDate: D(-15, 10, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[2]!, status: "cancelled", notes: "ألغيت الجلسة بعد التسوية الودية بين الطرفين", attendedBy: null, createdBy: MOCK_LAWYERS[2]!, createdAt: "2025-03-01", updatedAt: "2025-03-14" },
];

const MOCK_CURRENT_USER = {
  _id: "u1",
  firstName: "محمد",
  lastName: "السيد",
  role: "firm_admin" as const,
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatDayOfWeek(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { weekday: "long" });
}
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: true });
}
function isToday(iso: string): boolean {
  const d = new Date(iso);
  const t = new Date();
  return d.getDate() === t.getDate() && d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear();
}
function isTomorrow(iso: string): boolean {
  const d = new Date(iso);
  const t = new Date();
  t.setDate(t.getDate() + 1);
  return d.getDate() === t.getDate() && d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear();
}
function isPast(iso: string): boolean {
  return new Date(iso).getTime() < Date.now();
}

function getStatusConfig(status: SessionStatus): { label: string; cls: string; dot: string } {
  const map: Record<SessionStatus, { label: string; cls: string; dot: string }> = {
    scheduled: { label: "مجدول",  cls: "bg-blue-100 text-blue-800",    dot: "bg-blue-500" },
    attended:  { label: "حضر",    cls: "bg-green-100 text-green-800",  dot: "bg-green-500" },
    adjourned: { label: "مؤجلة",  cls: "bg-amber-100 text-amber-800",  dot: "bg-amber-500" },
    postponed: { label: "مرجأة",  cls: "bg-orange-100 text-orange-800", dot: "bg-orange-500" },
    cancelled: { label: "ملغاة",  cls: "bg-red-100 text-red-800",      dot: "bg-red-500" },
  };
  return map[status];
}

function getInitials(user: IUserRef): string {
  return `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. MOCK RTK QUERY HOOKS
// ─────────────────────────────────────────────────────────────────────────────

interface PaginatedResponse<T> { data: T[]; total: number; page: number; limit: number; }

function useGetSessionsQuery(
  params: { page: number; limit: number; search: string; status: string; courtId: string; lawyerId: string; upcoming: boolean },
  opts: { simulateLoading: boolean; simulateError: boolean; simulateEmpty: boolean }
): { data: PaginatedResponse<ISession> | undefined; isLoading: boolean; isError: boolean; refetch: () => void } {
  const [state, setState] = React.useState<{ data: PaginatedResponse<ISession> | undefined; isLoading: boolean; isError: boolean }>({ data: undefined, isLoading: true, isError: false });
  const stableParams = JSON.stringify(params);

  useEffect(() => {
    setState({ data: undefined, isLoading: true, isError: false });
    const timer = setTimeout(() => {
      if (opts.simulateError) { setState({ data: undefined, isLoading: false, isError: true }); return; }
      if (opts.simulateEmpty) { setState({ data: { data: [], total: 0, page: 1, limit: 25 }, isLoading: false, isError: false }); return; }
      if (opts.simulateLoading) return;
      let filtered = [...MOCK_SESSIONS];
      if (params.search) { const q = params.search.toLowerCase(); filtered = filtered.filter(s => s.case.caseSubject.includes(params.search) || s.case.internalFileNumber.toLowerCase().includes(q) || s.court.nameAr.includes(params.search)); }
      if (params.status) filtered = filtered.filter(s => s.status === params.status);
      if (params.courtId) filtered = filtered.filter(s => s.court._id === params.courtId);
      if (params.lawyerId) filtered = filtered.filter(s => s.case.responsibleLawyer._id === params.lawyerId);
      if (params.upcoming) filtered = filtered.filter(s => new Date(s.hearingDate).getTime() >= Date.now());
      filtered.sort((a, b) => new Date(b.hearingDate).getTime() - new Date(a.hearingDate).getTime());
      const start = (params.page - 1) * params.limit;
      const paginated = filtered.slice(start, start + params.limit);
      setState({ data: { data: paginated, total: filtered.length, page: params.page, limit: params.limit }, isLoading: false, isError: false });
    }, 1200);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stableParams, opts.simulateLoading, opts.simulateError, opts.simulateEmpty]);

  return { ...state, refetch: () => setState(p => ({ ...p, isLoading: true })) };
}

function useRecordOutcomeMutation(): [
  (payload: { sessionId: string; status: SessionStatus; attendedBy?: string; outcome?: string; adjournmentReason?: string; nextHearingDate?: string }) => Promise<void>,
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback(async (_payload: unknown) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    setIsLoading(false);
  }, []);
  return [mutate, { isLoading }];
}

function useCancelSessionMutation(): [
  (payload: { sessionId: string; reason?: string }) => Promise<void>,
  { isLoading: boolean }
] {
  const [isLoading, setIsLoading] = useState(false);
  const mutate = useCallback(async (_payload: unknown) => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    setIsLoading(false);
  }, []);
  return [mutate, { isLoading }];
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. REDUCER
// ─────────────────────────────────────────────────────────────────────────────

const initialFilters: SessionsFilters = { search: "", status: "", courtId: "", lawyerId: "", caseId: "", dateFrom: "", dateTo: "", upcoming: false };

const initialState: SessionsUiState = {
  dialogMode: null,
  selectedSessionId: null,
  filters: initialFilters,
  pagination: { page: 1, limit: 5 },
  showAdvancedFilters: false,
  bannerDismissed: false,
};

function sessionsReducer(state: SessionsUiState, action: SessionsUiAction): SessionsUiState {
  switch (action.type) {
    case "SET_FILTER": return { ...state, filters: { ...state.filters, ...action.payload }, pagination: { ...state.pagination, page: 1 } };
    case "CLEAR_FILTERS": return { ...state, filters: initialFilters, pagination: { ...state.pagination, page: 1 } };
    case "SET_PAGE": return { ...state, pagination: { ...state.pagination, page: action.payload } };
    case "OPEN_DIALOG": return { ...state, dialogMode: action.payload.mode, selectedSessionId: action.payload.sessionId ?? null };
    case "OPEN_CREATE": return { ...state, dialogMode: "create", selectedSessionId: null };
    case "CLOSE_DIALOG": return { ...state, dialogMode: null, selectedSessionId: null };
    case "TOGGLE_ADVANCED_FILTERS": return { ...state, showAdvancedFilters: !state.showAdvancedFilters };
    case "DISMISS_BANNER": return { ...state, bannerDismissed: true };
    default: return state;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. SVG ICONS (inline — no external deps assumed in artifact)
// ─────────────────────────────────────────────────────────────────────────────

const Icon = {
  LayoutDashboard: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  Users: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  ScrollText: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 0 1-4 0"/><path d="M10 7H8a2 2 0 0 0-2 2v10"/><path d="M8 7V5a2 2 0 1 0-4 0v3"/><line x1="14" y1="12" x2="20" y2="12"/><line x1="14" y1="16" x2="20" y2="16"/><line x1="14" y1="8" x2="20" y2="8"/></svg>,
  Briefcase: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="12"/></svg>,
  CalendarDays: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>,
  CheckSquare: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  Wallet: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>,
  Settings2: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>,
  LogOut: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  Bell: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  Search: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Plus: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Eye: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  Pencil: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  ClipboardCheck: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>,
  XCircle: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
  X: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  AlertTriangle: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  CalendarRange: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h2v4H8z"/><path d="M14 14h2v2h-2z"/></svg>,
  CalendarX: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="10" y1="14" x2="14" y2="18"/><line x1="14" y1="14" x2="10" y2="18"/></svg>,
  ChevronDown: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 9 12 15 18 9"/></svg>,
  ChevronLeft: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="15 18 9 12 15 6"/></svg>,
  ChevronRight: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 18 15 12 9 6"/></svg>,
  MoreHorizontal: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>,
  Check: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
  Filter: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  Loader2: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  RefreshCcw: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M3 2v6h6"/><path d="M21 12A9 9 0 0 0 6 5.3L3 8"/><path d="M21 22v-6h-6"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/></svg>,
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. TOAST (minimal inline)
// ─────────────────────────────────────────────────────────────────────────────

interface ToastMsg { id: string; type: "success" | "error"; title: string; description?: string; }

const ToastContext = React.createContext<{ toast: (t: Omit<ToastMsg, "id">) => void }>({ toast: () => undefined });

function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toast = useCallback((t: Omit<ToastMsg, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { ...t, id }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.type === "success" ? 4000 : 6000);
  }, []);
  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 left-4 z-[200] flex flex-col gap-2" dir="rtl">
        {toasts.map(t => (
          <div key={t.id} className={`rounded-lg px-4 py-3 shadow-lg border text-sm flex items-start gap-3 min-w-[260px] ${t.type === "success" ? "bg-white border-green-200" : "bg-white border-red-200"}`}>
            <span className={`text-base mt-0.5 ${t.type === "success" ? "text-green-600" : "text-red-600"}`}>{t.type === "success" ? "✓" : "✕"}</span>
            <div>
              <p className="font-semibold text-neutral-800">{t.title}</p>
              {t.description && <p className="text-xs text-neutral-500 mt-0.5">{t.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function useToast() { return React.useContext(ToastContext); }

// ─────────────────────────────────────────────────────────────────────────────
// 8. SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

// ── Status Badge ──────────────────────────────────────────────────────────────
interface SessionStatusBadgeProps { status: SessionStatus; reminderSent?: boolean; }
function SessionStatusBadge({ status, reminderSent }: SessionStatusBadgeProps) {
  const cfg = getStatusConfig(status);
  return (
    <div className="flex flex-col items-start gap-1">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cfg.cls}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </span>
      {reminderSent && status === "scheduled" && (
        <span className="inline-flex items-center gap-1 text-[10px] text-amber-600">
          <Icon.Bell className="w-2.5 h-2.5" />
          أُرسل التذكير
        </span>
      )}
    </div>
  );
}

// ── Date Time Cell ────────────────────────────────────────────────────────────
interface DateTimeCellProps { hearingDate: string; }
function DateTimeCell({ hearingDate }: DateTimeCellProps) {
  const today = isToday(hearingDate);
  const tomorrow = isTomorrow(hearingDate);
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-neutral-400">{formatDayOfWeek(hearingDate)}</span>
        {today && <span className="rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold px-1.5 py-0.5">اليوم</span>}
        {tomorrow && !today && <span className="rounded-full bg-blue-100 text-blue-700 text-[10px] font-semibold px-1.5 py-0.5">غداً</span>}
      </div>
      <span className="font-mono text-sm font-medium text-neutral-700">{formatDateShort(hearingDate)}</span>
      <span className={`font-mono text-sm font-bold ${today ? "text-[#0F2544]" : "text-neutral-600"}`}>{formatTime(hearingDate)}</span>
    </div>
  );
}

// ── Case Ref Cell ─────────────────────────────────────────────────────────────
interface CaseRefCellProps { session: ISession; }
function CaseRefCell({ session }: CaseRefCellProps) {
  return (
    <div className="flex flex-col gap-0.5 max-w-[200px]">
      <code className="font-mono text-sm bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544] font-semibold w-fit">
        {session.case.internalFileNumber}
      </code>
      <span className="text-xs text-neutral-500 truncate">{session.case.caseSubject}</span>
      <span className="text-xs text-neutral-400 truncate">{session.case.client.fullNameAr}</span>
    </div>
  );
}

// ── Outcome Cell ──────────────────────────────────────────────────────────────
interface OutcomeCellProps { session: ISession; }
function OutcomeCell({ session }: OutcomeCellProps) {
  const { status, outcome, adjournmentReason, notes } = session;
  if (status === "attended" && outcome) {
    return (
      <div className="flex items-start gap-1 max-w-[180px]">
        <Icon.Check className="w-3 h-3 text-green-600 mt-0.5 shrink-0" />
        <span className="text-xs text-neutral-600 line-clamp-2">{outcome}</span>
      </div>
    );
  }
  if ((status === "adjourned" || status === "postponed") && adjournmentReason) {
    return (
      <div className="flex items-start gap-1 max-w-[180px]">
        <Icon.AlertTriangle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
        <span className="text-xs text-neutral-600 line-clamp-2">{adjournmentReason}</span>
      </div>
    );
  }
  if (status === "cancelled" && notes) {
    return (
      <div className="flex items-start gap-1 max-w-[180px]">
        <Icon.XCircle className="w-3 h-3 text-red-400 mt-0.5 shrink-0" />
        <span className="text-xs text-neutral-500 line-clamp-2">{notes}</span>
      </div>
    );
  }
  return <span className="text-neutral-300">—</span>;
}

// ── Today Sessions Banner ─────────────────────────────────────────────────────
interface TodaySessionsBannerProps { sessions: ISession[]; onDismiss: () => void; }
function TodaySessionsBanner({ sessions, onDismiss }: TodaySessionsBannerProps) {
  const today = sessions.filter(s => isToday(s.hearingDate));
  if (today.length === 0) return null;
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4 relative">
      <button onClick={onDismiss} className="absolute top-3 left-3 text-blue-400 hover:text-blue-600 transition-colors">
        <Icon.X className="w-4 h-4" />
      </button>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Icon.CalendarDays className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-semibold text-blue-800">لديك {today.length} جلسات اليوم</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {today.map(s => (
              <span key={s._id} className="inline-flex items-center gap-1.5 bg-white border border-blue-200 rounded-full px-3 py-1">
                <span className="font-mono text-xs text-blue-700 font-medium">{formatTime(s.hearingDate)}</span>
                <span className="text-neutral-300">—</span>
                <span className="font-mono text-xs text-neutral-500">{s.case.internalFileNumber}</span>
              </span>
            ))}
          </div>
        </div>
        <a href="#" className="text-xs text-blue-600 hover:text-blue-800 underline underline-offset-2 whitespace-nowrap mr-8">عرض الأجندة</a>
      </div>
    </div>
  );
}

// ── Summary Pills ─────────────────────────────────────────────────────────────
interface SummaryPillsProps { sessions: ISession[]; activeFilter: string; onFilter: (status: string) => void; }
function SummaryPills({ sessions, activeFilter, onFilter }: SummaryPillsProps) {
  const total = sessions.length;
  const scheduled = sessions.filter(s => s.status === "scheduled").length;
  const todayCount = sessions.filter(s => isToday(s.hearingDate)).length;
  const adjAndPost = sessions.filter(s => s.status === "adjourned" || s.status === "postponed").length;
  const cancelled = sessions.filter(s => s.status === "cancelled").length;

  const pills = [
    { label: `${total} جلسات إجمالاً`, value: "", cls: "bg-neutral-100 text-neutral-700 border-neutral-200", active: "bg-neutral-700 text-white border-neutral-700" },
    { label: `${scheduled} مجدولة`, value: "scheduled", cls: "bg-blue-50 text-blue-700 border-blue-200", active: "bg-blue-600 text-white border-blue-600" },
    { label: `${todayCount} اليوم`, value: "_today", cls: "bg-indigo-50 text-indigo-700 border-indigo-200", active: "bg-indigo-600 text-white border-indigo-600" },
    { label: `${adjAndPost} مؤجلة / مرجأة`, value: "_adj", cls: "bg-amber-50 text-amber-700 border-amber-200", active: "bg-amber-600 text-white border-amber-600" },
    { label: `${cancelled} ملغاة`, value: "cancelled", cls: "bg-red-50 text-red-700 border-red-200", active: "bg-red-600 text-white border-red-600" },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {pills.map(p => {
        const isActive = activeFilter === p.value;
        return (
          <button key={p.value} onClick={() => onFilter(p.value)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-all ${isActive ? p.active : p.cls}`}>
            {isActive && <Icon.Check className="w-3 h-3" />}
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Filters Row ───────────────────────────────────────────────────────────────
interface SessionFiltersRowProps {
  filters: SessionsFilters;
  showAdvanced: boolean;
  activeFilterCount: number;
  onChange: (f: Partial<SessionsFilters>) => void;
  onClear: () => void;
  onToggleAdvanced: () => void;
}
function SessionFiltersRow({ filters, showAdvanced, activeFilterCount, onChange, onClear, onToggleAdvanced }: SessionFiltersRowProps) {
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-lg p-4 mb-4 shadow-sm">
      {/* Row 1 */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <div className="relative flex-1 min-w-[220px]">
          <Icon.Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={filters.search}
            onChange={e => onChange({ search: e.target.value })}
            placeholder="ابحث بموضوع القضية أو رقم الملف أو اسم المحكمة..."
            className="w-full h-10 rounded-md border border-[#E4E2DC] pr-9 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-800 placeholder:text-neutral-400"
          />
        </div>
        <select
          value={filters.status}
          onChange={e => onChange({ status: e.target.value })}
          className="h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white min-w-[130px]"
        >
          <option value="">الحالة — الكل</option>
          <option value="scheduled">مجدول</option>
          <option value="attended">حضر</option>
          <option value="adjourned">مؤجلة</option>
          <option value="postponed">مرجأة</option>
          <option value="cancelled">ملغاة</option>
        </select>
        {/* Upcoming toggle */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <div
            onClick={() => onChange({ upcoming: !filters.upcoming })}
            className={`relative w-10 h-5 rounded-full transition-colors ${filters.upcoming ? "bg-[#0F2544]" : "bg-neutral-200"}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${filters.upcoming ? "right-0.5" : "right-5"}`} />
          </div>
          <span className="text-sm text-neutral-600">القادمة فقط</span>
        </label>
        <button
          onClick={onToggleAdvanced}
          className="inline-flex items-center gap-1.5 h-10 px-3 rounded-md text-sm border border-[#E4E2DC] text-neutral-600 hover:bg-neutral-50 transition-colors"
        >
          <Icon.Filter className="w-3.5 h-3.5" />
          فلاتر إضافية
          <Icon.ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
        </button>
        {activeFilterCount > 0 && (
          <button onClick={onClear} className="text-sm text-neutral-500 hover:text-red-600 transition-colors flex items-center gap-1">
            <Icon.X className="w-3.5 h-3.5" />
            مسح الفلاتر ({activeFilterCount})
          </button>
        )}
      </div>
      {/* Row 2 — Advanced */}
      {showAdvanced && (
        <div className="grid grid-cols-4 gap-3 pt-3 border-t border-[#E4E2DC]">
          <select value={filters.courtId} onChange={e => onChange({ courtId: e.target.value })} className="h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white">
            <option value="">المحكمة — الكل</option>
            {MOCK_COURTS.map(c => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
          </select>
          <select value={filters.lawyerId} onChange={e => onChange({ lawyerId: e.target.value })} className="h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 bg-white">
            <option value="">المحامي — الكل</option>
            {MOCK_LAWYERS.map(l => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <label className="text-xs text-neutral-500 whitespace-nowrap">من</label>
            <input type="date" value={filters.dateFrom} onChange={e => onChange({ dateFrom: e.target.value })} className="h-10 flex-1 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-neutral-500 whitespace-nowrap">إلى</label>
            <input type="date" value={filters.dateTo} onChange={e => onChange({ dateTo: e.target.value })} className="h-10 flex-1 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700" />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Row Actions Dropdown ──────────────────────────────────────────────────────
interface RowActionsProps {
  session: ISession;
  onView: () => void;
  onEdit: () => void;
  onRecordOutcome: () => void;
  onCancel: () => void;
  onSendReminder: () => void;
}
function RowActions({ session, onView, onEdit, onRecordOutcome, onCancel, onSendReminder }: RowActionsProps) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const canRecordOutcome = session.status === "scheduled" || session.status === "attended";
  const canCancel = session.status === "scheduled" || session.status === "postponed";
  const canSendReminder = session.status === "scheduled" && !session.reminderSentAt;

  useEffect(() => {
    function handle(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    if (open) document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-neutral-100 transition-colors text-neutral-500">
        <Icon.MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute left-0 top-9 z-50 bg-white border border-[#E4E2DC] rounded-lg shadow-lg py-1 min-w-[180px]">
          <MenuItem icon={Icon.Eye} label="عرض التفاصيل" onClick={() => { setOpen(false); onView(); }} />
          <MenuItem icon={Icon.Pencil} label="تعديل" onClick={() => { setOpen(false); onEdit(); }} />
          {canRecordOutcome && <MenuItem icon={Icon.ClipboardCheck} label="تسجيل النتيجة" onClick={() => { setOpen(false); onRecordOutcome(); }} />}
          {canSendReminder && <MenuItem icon={Icon.Bell} label="إرسال تذكير" onClick={() => { setOpen(false); onSendReminder(); }} />}
          {canCancel && (
            <>
              <div className="my-1 border-t border-[#E4E2DC]" />
              <MenuItem icon={Icon.XCircle} label="إلغاء الجلسة" onClick={() => { setOpen(false); onCancel(); }} danger />
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface MenuItemProps { icon: React.FC<React.SVGProps<SVGSVGElement>>; label: string; onClick: () => void; danger?: boolean; }
function MenuItem({ icon: Ic, label, onClick, danger }: MenuItemProps) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-neutral-50 transition-colors ${danger ? "text-red-600" : "text-neutral-700"}`}>
      <Ic className="w-4 h-4" />
      {label}
    </button>
  );
}

// ── Record Outcome Dialog ─────────────────────────────────────────────────────
interface RecordOutcomeDialogProps { session: ISession | null; isOpen: boolean; onClose: () => void; }
function RecordOutcomeDialog({ session, isOpen, onClose }: RecordOutcomeDialogProps) {
  const { toast } = useToast();
  const [recordOutcome, { isLoading }] = useRecordOutcomeMutation();
  const [outcomeStatus, setOutcomeStatus] = useState<"attended" | "adjourned" | "postponed">("attended");
  const [attendedBy, setAttendedBy] = useState(MOCK_LAWYERS[0]?._id ?? "");
  const [outcomeText, setOutcomeText] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [nextDate, setNextDate] = useState("");

  if (!isOpen || !session) return null;

  const handleSubmit = async () => {
    try {
      await recordOutcome({ sessionId: session._id, status: outcomeStatus, attendedBy, outcome: outcomeText, adjournmentReason: adjReason, nextHearingDate: nextDate });
      toast({ type: "success", title: "تم تسجيل النتيجة", description: "تم حفظ نتيجة الجلسة بنجاح." });
      onClose();
    } catch {
      toast({ type: "error", title: "فشل الحفظ", description: "حدث خطأ أثناء حفظ النتيجة." });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 z-10" dir="rtl">
        <div className="flex items-center gap-3 p-5 border-b border-[#E4E2DC]">
          <div className="w-9 h-9 rounded-md bg-green-100 flex items-center justify-center">
            <Icon.ClipboardCheck className="w-5 h-5 text-green-700" />
          </div>
          <div>
            <h2 className="text-[17px] font-bold text-[#0F2544]">تسجيل نتيجة الجلسة</h2>
            <p className="text-xs text-neutral-500 mt-0.5">{session.case.internalFileNumber} — {formatDateShort(session.hearingDate)}</p>
          </div>
          <button onClick={onClose} className="mr-auto text-neutral-400 hover:text-neutral-600"><Icon.X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          {/* Status radio pills */}
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-2 block">الحالة <span className="text-red-500">*</span></label>
            <div className="flex gap-2">
              {(["attended", "adjourned", "postponed"] as const).map(s => {
                const cfg = getStatusConfig(s);
                const active = outcomeStatus === s;
                return (
                  <button key={s} onClick={() => setOutcomeStatus(s)} className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-all ${active ? cfg.cls + " border-current shadow-sm" : "border-[#E4E2DC] text-neutral-500 hover:bg-neutral-50"}`}>
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>
          {/* Attended By */}
          {outcomeStatus === "attended" && (
            <div>
              <label className="text-xs font-medium text-neutral-700 mb-1 block">حضر بواسطة <span className="text-red-500">*</span></label>
              <select value={attendedBy} onChange={e => setAttendedBy(e.target.value)} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700">
                {MOCK_LAWYERS.map(l => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
              </select>
            </div>
          )}
          {/* Outcome */}
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">ما تم في الجلسة</label>
            <textarea rows={3} value={outcomeText} onChange={e => setOutcomeText(e.target.value)} placeholder="اكتب ما تم في الجلسة من إجراءات وقرارات..." className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 placeholder:text-neutral-400 resize-none" />
          </div>
          {/* Adjournment reason + next date */}
          {(outcomeStatus === "adjourned" || outcomeStatus === "postponed") && (
            <>
              <div>
                <label className="text-xs font-medium text-neutral-700 mb-1 block">سبب التأجيل <span className="text-red-500">*</span></label>
                <textarea rows={2} value={adjReason} onChange={e => setAdjReason(e.target.value)} placeholder="سبب تأجيل الجلسة..." className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700 resize-none" />
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-700 mb-1 block">موعد الجلسة القادمة</label>
                <input type="datetime-local" value={nextDate} onChange={e => setNextDate(e.target.value)} className="w-full h-10 rounded-md border border-[#E4E2DC] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 text-neutral-700" />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
          <button onClick={handleSubmit} disabled={isLoading} className="h-9 px-5 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-2 disabled:opacity-70">
            {isLoading && <Icon.Loader2 className="w-4 h-4 animate-spin" />}
            حفظ النتيجة
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Cancel Session Dialog ─────────────────────────────────────────────────────
interface CancelSessionDialogProps { session: ISession | null; isOpen: boolean; onClose: () => void; }
function CancelSessionDialog({ session, isOpen, onClose }: CancelSessionDialogProps) {
  const { toast } = useToast();
  const [cancelSession, { isLoading }] = useCancelSessionMutation();
  const [reason, setReason] = useState("");

  if (!isOpen || !session) return null;

  const handleConfirm = async () => {
    try {
      await cancelSession({ sessionId: session._id, reason });
      toast({ type: "success", title: "تم إلغاء الجلسة", description: "تم تحديث حالة الجلسة بنجاح." });
      onClose();
    } catch {
      toast({ type: "error", title: "فشل الإلغاء", description: "حدث خطأ أثناء إلغاء الجلسة." });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 z-10 border border-red-200" dir="rtl">
        <div className="flex items-center gap-3 p-5 bg-red-50 rounded-t-xl border-b border-red-200">
          <div className="w-9 h-9 rounded-md bg-red-100 flex items-center justify-center">
            <Icon.XCircle className="w-5 h-5 text-red-600" />
          </div>
          <div className="flex-1">
            <h2 className="text-[17px] font-bold text-red-800">إلغاء الجلسة</h2>
          </div>
          <button onClick={onClose} className="text-red-400 hover:text-red-600"><Icon.X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-sm text-neutral-700">
            هل تريد إلغاء جلسة <span className="font-mono font-semibold">{formatDateShort(session.hearingDate)}</span> في <span className="font-semibold">{session.court.nameAr}</span>؟
          </p>
          <div>
            <label className="text-xs font-medium text-neutral-700 mb-1 block">سبب الإلغاء</label>
            <textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="سبب إلغاء الجلسة..." className="w-full rounded-md border border-[#E4E2DC] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200 text-neutral-700 resize-none" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إلغاء</button>
          <button onClick={handleConfirm} disabled={isLoading} className="h-9 px-5 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-70">
            {isLoading && <Icon.Loader2 className="w-4 h-4 animate-spin" />}
            تأكيد الإلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

const NAV_GROUPS = [
  { label: "الرئيسية", items: [{ icon: Icon.LayoutDashboard, label: "لوحة التحكم", active: false }] },
  {
    label: "إدارة القضايا",
    items: [
      { icon: Icon.Users, label: "العملاء", active: false },
      { icon: Icon.ScrollText, label: "التوكيلات", active: false },
      { icon: Icon.Briefcase, label: "القضايا", active: false },
      { icon: Icon.CalendarDays, label: "الجلسات", active: true },
    ],
  },
  {
    label: "التشغيل",
    items: [
      { icon: Icon.CheckSquare, label: "المهام", active: false },
      { icon: Icon.Wallet, label: "المالية", active: false },
    ],
  },
  { label: "الإعدادات", items: [{ icon: Icon.Settings2, label: "إعدادات المكتب", active: false }] },
];

function Sidebar() {
  return (
    <aside className="fixed top-0 right-0 h-full w-[260px] bg-[#0F2544] flex flex-col z-30">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] font-bold text-lg">م</div>
          <div>
            <p className="text-white font-semibold text-sm">{MOCK_CURRENT_USER.tenant.firmNameAr}</p>
            <p className="text-white/50 text-xs">{MOCK_CURRENT_USER.tenant.firmName}</p>
          </div>
        </div>
      </div>
      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">{group.label}</p>
            {group.items.map(item => (
              <button key={item.label} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${item.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/8"}`}>
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      {/* User */}
      <div className="p-3 border-t border-white/10 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/20 flex items-center justify-center text-[#C9A84C] text-sm font-semibold">
          {MOCK_CURRENT_USER.firstName[0]}
        </div>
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
// 10. TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

function TopBar() {
  return (
    <header className="fixed top-0 right-[260px] left-0 h-14 bg-white border-b border-[#E4E2DC] z-20 flex items-center px-8 gap-4">
      <nav className="flex items-center gap-1 text-sm text-neutral-500 flex-1">
        <span>الرئيسية</span>
        <span className="mx-1 text-neutral-300">‹</span>
        <span className="text-[#0F2544] font-medium">الجلسات</span>
      </nav>
      <div className="flex items-center gap-3">
        <button className="w-9 h-9 rounded-md hover:bg-neutral-100 flex items-center justify-center text-neutral-500 transition-colors relative">
          <Icon.Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
        </button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-sm font-semibold">
          {MOCK_CURRENT_USER.firstName[0]}
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. DEV CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

interface DevControlsPanelProps { controls: DevControls; onChange: (c: Partial<DevControls>) => void; }
function DevControlsPanel({ controls, onChange }: DevControlsPanelProps) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="fixed bottom-4 right-4 z-[100] bg-[#071829] text-white rounded-xl shadow-2xl overflow-hidden" style={{ maxWidth: 260 }}>
      <button onClick={() => setExpanded(e => !e)} className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-[#C9A84C] tracking-widest uppercase">
        Dev Controls
        <Icon.ChevronDown className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-2 border-t border-white/10 pt-3">
          {(["simulateLoading", "simulateError", "simulateEmpty", "showTodayBanner"] as const).map(key => (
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
// 12. MAIN PAGE COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

function SessionListPage() {
  const { toast } = useToast();
  const [uiState, dispatch] = useReducer(sessionsReducer, initialState);
  const [devControls, setDevControls] = useState<DevControls>({
    simulateLoading: false,
    simulateError: false,
    simulateEmpty: false,
    showTodayBanner: true,
  });
  const [pillFilter, setPillFilter] = useState("");

  const { data, isLoading, isError, refetch } = useGetSessionsQuery(
    {
      page: uiState.pagination.page,
      limit: uiState.pagination.limit,
      search: uiState.filters.search,
      status: uiState.filters.status,
      courtId: uiState.filters.courtId,
      lawyerId: uiState.filters.lawyerId,
      upcoming: uiState.filters.upcoming,
    },
    devControls
  );

  const selectedSession = uiState.selectedSessionId ? MOCK_SESSIONS.find(s => s._id === uiState.selectedSessionId) ?? null : null;

  const activeFilterCount = [
    uiState.filters.search,
    uiState.filters.status,
    uiState.filters.courtId,
    uiState.filters.lawyerId,
    uiState.filters.dateFrom,
    uiState.filters.dateTo,
    uiState.filters.upcoming ? "1" : "",
  ].filter(Boolean).length;

  const handlePillFilter = (value: string) => {
    setPillFilter(value);
    if (value === "") dispatch({ type: "CLEAR_FILTERS" });
    else if (value === "_today") dispatch({ type: "SET_FILTER", payload: { upcoming: false } });
    else if (value === "_adj") dispatch({ type: "SET_FILTER", payload: { status: "adjourned" } });
    else dispatch({ type: "SET_FILTER", payload: { status: value } });
  };

  const totalPages = data ? Math.ceil(data.total / uiState.pagination.limit) : 1;

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />

      {/* Dialogs */}
      <RecordOutcomeDialog
        session={selectedSession}
        isOpen={uiState.dialogMode === "record_outcome"}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
      />
      <CancelSessionDialog
        session={selectedSession}
        isOpen={uiState.dialogMode === "cancel"}
        onClose={() => dispatch({ type: "CLOSE_DIALOG" })}
      />

      {/* Main Content */}
      <main className="mr-[260px] mt-14 px-8 py-6">
        {/* Page Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">الجلسات</h1>
            <p className="text-sm text-neutral-500 mt-1">جميع جلسات المحاكم المجدولة والسابقة</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="h-9 px-4 rounded-md text-sm font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors flex items-center gap-1.5">
              <Icon.CalendarRange className="w-4 h-4" />
              أجندة المحكمة
            </button>
            <button
              onClick={() => dispatch({ type: "OPEN_CREATE" })}
              className="h-9 px-4 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-1.5"
            >
              <Icon.Plus className="w-4 h-4" />
              جلسة جديدة
            </button>
          </div>
        </div>

        {/* Today Banner */}
        {devControls.showTodayBanner && !uiState.bannerDismissed && (
          <TodaySessionsBanner
            sessions={MOCK_SESSIONS}
            onDismiss={() => dispatch({ type: "DISMISS_BANNER" })}
          />
        )}

        {/* Summary Pills */}
        <SummaryPills sessions={MOCK_SESSIONS} activeFilter={pillFilter} onFilter={handlePillFilter} />

        {/* Filters */}
        <SessionFiltersRow
          filters={uiState.filters}
          showAdvanced={uiState.showAdvancedFilters}
          activeFilterCount={activeFilterCount}
          onChange={payload => dispatch({ type: "SET_FILTER", payload })}
          onClear={() => { dispatch({ type: "CLEAR_FILTERS" }); setPillFilter(""); }}
          onToggleAdvanced={() => dispatch({ type: "TOGGLE_ADVANCED_FILTERS" })}
        />

        {/* Table Card */}
        <div className="rounded-lg border border-[#E4E2DC] shadow-sm bg-white overflow-hidden">
          {/* Table Header */}
          <div className="px-5 py-3.5 border-b border-[#E4E2DC] flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F2544]">
              {data ? `${data.total} جلسة` : "جلسات"}
            </span>
            {data && (
              <span className="text-xs text-neutral-400">
                صفحة {uiState.pagination.page} من {totalPages}
              </span>
            )}
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="p-4 space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-14 bg-neutral-100 rounded-md animate-pulse" />
              ))}
            </div>
          )}

          {/* Error State */}
          {!isLoading && isError && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <Icon.AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">تعذّر تحميل البيانات</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">حدث خطأ أثناء جلب البيانات. يرجى المحاولة مجدداً.</p>
              <button onClick={refetch} className="h-9 px-4 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-2">
                <Icon.RefreshCcw className="w-4 h-4" />
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !isError && data && data.data.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
                <Icon.CalendarX className="w-8 h-8 text-neutral-400" />
              </div>
              <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد جلسات بعد</h3>
              <p className="text-sm text-neutral-500 mb-6 max-w-xs">ابدأ بإضافة جلسة لإدارة مواعيد المحاكم.</p>
              <button onClick={() => dispatch({ type: "OPEN_CREATE" })} className="h-9 px-4 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-2">
                <Icon.Plus className="w-4 h-4" />
                جلسة جديدة
              </button>
            </div>
          )}

          {/* Table */}
          {!isLoading && !isError && data && data.data.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-neutral-50 border-b border-[#E4E2DC]">
                    {["التاريخ والوقت", "القضية", "المحكمة والدائرة", "المحامي الحاضر", "الحالة", "النتيجة / السبب", "الجلسة القادمة", ""].map(col => (
                      <th key={col} className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-neutral-500 whitespace-nowrap">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(session => {
                    const todayRow = isToday(session.hearingDate);
                    const pastScheduled = isPast(session.hearingDate) && session.status === "scheduled";
                    const cancelled = session.status === "cancelled";
                    const rowBg = todayRow
                      ? "bg-blue-50/30"
                      : pastScheduled
                      ? "bg-red-50/20"
                      : "";
                    const rowOpacity = cancelled ? "opacity-60" : "";

                    return (
                      <tr
                        key={session._id}
                        className={`h-14 border-b border-[#E4E2DC]/60 hover:bg-neutral-50/60 transition-colors cursor-pointer ${rowBg} ${rowOpacity}`}
                        onClick={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "view", sessionId: session._id } })}
                      >
                        {/* Date/Time */}
                        <td className="px-4 py-2 min-w-[140px]">
                          <DateTimeCell hearingDate={session.hearingDate} />
                        </td>
                        {/* Case */}
                        <td className="px-4 py-2" onClick={e => e.stopPropagation()}>
                          <CaseRefCell session={session} />
                        </td>
                        {/* Court */}
                        <td className="px-4 py-2 min-w-[160px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-neutral-800 line-clamp-1">{session.court.nameAr}</span>
                            <div className="flex items-center gap-1.5">
                              {session.department && <span className="text-xs text-neutral-500">{session.department.nameAr}</span>}
                              {session.courtRoom && <span className="text-xs text-neutral-400">· قاعة {session.courtRoom}</span>}
                            </div>
                          </div>
                        </td>
                        {/* Lawyer */}
                        <td className="px-4 py-2 min-w-[140px]">
                          {session.attendedBy ? (
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-xs font-semibold shrink-0">
                                {getInitials(session.attendedBy)}
                              </div>
                              <span className="text-sm text-neutral-700">{session.attendedBy.firstName} {session.attendedBy.lastName}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 text-xs font-semibold shrink-0">
                                {getInitials(session.case.responsibleLawyer)}
                              </div>
                              <span className="text-sm text-neutral-400 italic">{session.case.responsibleLawyer.firstName} {session.case.responsibleLawyer.lastName} · مخطط</span>
                            </div>
                          )}
                        </td>
                        {/* Status */}
                        <td className="px-4 py-2">
                          <SessionStatusBadge status={session.status} reminderSent={!!session.reminderSentAt} />
                        </td>
                        {/* Outcome */}
                        <td className="px-4 py-2 min-w-[180px]">
                          <OutcomeCell session={session} />
                        </td>
                        {/* Next Hearing */}
                        <td className="px-4 py-2 min-w-[130px]">
                          {session.nextHearingDate ? (
                            <div className="flex items-center gap-1.5">
                              <Icon.CalendarDays className="w-3 h-3 text-blue-500 shrink-0" />
                              <span className="font-mono text-xs text-neutral-600">{formatDateShort(session.nextHearingDate)}</span>
                            </div>
                          ) : (
                            <span className="text-neutral-300">—</span>
                          )}
                        </td>
                        {/* Actions */}
                        <td className="px-4 py-2 text-left" onClick={e => e.stopPropagation()}>
                          <RowActions
                            session={session}
                            onView={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "view", sessionId: session._id } })}
                            onEdit={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "edit", sessionId: session._id } })}
                            onRecordOutcome={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "record_outcome", sessionId: session._id } })}
                            onCancel={() => dispatch({ type: "OPEN_DIALOG", payload: { mode: "cancel", sessionId: session._id } })}
                            onSendReminder={() => toast({ type: "success", title: "تم إرسال التذكير", description: `تم إرسال تذكير لجلسة ${session.case.internalFileNumber}` })}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!isLoading && !isError && data && data.total > uiState.pagination.limit && (
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#E4E2DC]">
              <span className="text-xs text-neutral-500">
                عرض {(uiState.pagination.page - 1) * uiState.pagination.limit + 1}–{Math.min(uiState.pagination.page * uiState.pagination.limit, data.total)} من {data.total}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => dispatch({ type: "SET_PAGE", payload: uiState.pagination.page - 1 })}
                  disabled={uiState.pagination.page === 1}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Icon.ChevronRight className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => dispatch({ type: "SET_PAGE", payload: page })}
                    className={`w-8 h-8 rounded-md text-sm font-medium transition-colors ${page === uiState.pagination.page ? "bg-[#0F2544] text-white" : "text-neutral-600 hover:bg-neutral-100"}`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => dispatch({ type: "SET_PAGE", payload: uiState.pagination.page + 1 })}
                  disabled={uiState.pagination.page === totalPages}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Icon.ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Dev Controls */}
      <DevControlsPanel controls={devControls} onChange={c => setDevControls(p => ({ ...p, ...c }))} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. ROOT EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export default function Page() {
  return (
    <ToastProvider>
      <SessionListPage />
    </ToastProvider>
  );
}
