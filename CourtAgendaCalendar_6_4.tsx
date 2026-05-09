"use client";

import React, { useReducer, useState, useEffect, useCallback, useRef, useMemo } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// 1. TYPES
// ─────────────────────────────────────────────────────────────────────────────

type SessionStatus    = "scheduled" | "attended" | "adjourned" | "postponed" | "cancelled";
type CaseStatus       = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";
type CalendarViewMode = "month" | "week" | "day";

interface IUserRef        { _id: string; firstName: string; lastName: string; }
interface IGovernorateRef { _id: string; nameAr: string; nameEn: string; }
interface ICaseRef {
  _id: string; internalFileNumber: string; courtCaseNumber?: string;
  caseSubject: string; caseType?: string; litigationDegree: LitigationDegree;
  status: CaseStatus;
  client: { _id: string; fullNameAr: string; clientType: "individual" | "company"; };
  responsibleLawyer: IUserRef;
}
interface ICourtRef   { _id: string; nameAr: string; courtType: string; governorate: IGovernorateRef; }
interface IDepartmentRef { _id: string; nameAr: string; specialization: string; }
interface ISession {
  _id: string; tenant: string; case: ICaseRef; hearingDate: string;
  court: ICourtRef; department?: IDepartmentRef; courtRoom?: string;
  status: SessionStatus; outcome?: string; nextHearingDate?: string | null;
  adjournmentReason?: string; attendedBy?: IUserRef | null; reminderSentAt?: string | null;
  notes?: string; createdBy: IUserRef; createdAt: string; updatedAt: string;
}
interface CalendarUiState {
  viewMode: CalendarViewMode;
  currentDate: string;
  selectedDate: string | null;
  filteredLawyerId: string;
  filteredCourtId: string;
  selectedSessionId: string | null;
  isCreateDialogOpen: boolean;
  preselectedDate: string | null;
}
type CalendarAction =
  | { type: "SET_VIEW_MODE";   payload: CalendarViewMode }
  | { type: "NAVIGATE_PREV" }
  | { type: "NAVIGATE_NEXT" }
  | { type: "NAVIGATE_TODAY" }
  | { type: "SELECT_DATE";     payload: string }
  | { type: "SET_FILTER_LAWYER"; payload: string }
  | { type: "SET_FILTER_COURT";  payload: string }
  | { type: "OPEN_SESSION";    payload: string }
  | { type: "OPEN_CREATE";     payload: { date: string } }
  | { type: "CLOSE_DIALOG" };

interface DevControls {
  viewMode: CalendarViewMode;
  simulateLoading: boolean;
  simulateEmpty: boolean;
  lawyerFilter: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. MOCK DATA
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد", lastName: "السيد" },
  { _id: "u2", firstName: "رامي", lastName: "حسن"   },
  { _id: "u3", firstName: "نورا", lastName: "أحمد"  },
];
const MOCK_COURTS: ICourtRef[] = [
  { _id: "ct1", nameAr: "محكمة القاهرة الابتدائية",         courtType: "ابتدائي", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct2", nameAr: "محكمة استئناف القاهرة",            courtType: "استئناف", governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct3", nameAr: "محكمة القاهرة التجارية",           courtType: "تجاري",   governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
  { _id: "ct4", nameAr: "محكمة الجيزة الابتدائية",          courtType: "ابتدائي", governorate: { _id: "g2", nameAr: "الجيزة",  nameEn: "Giza"  } },
  { _id: "ct5", nameAr: "محكمة القاهرة الجزئية — المعادي", courtType: "جزئي",    governorate: { _id: "g1", nameAr: "القاهرة", nameEn: "Cairo" } },
];
const MOCK_DEPARTMENTS: IDepartmentRef[] = [
  { _id: "d1", nameAr: "الدائرة المدنية الأولى",   specialization: "مدني"         },
  { _id: "d2", nameAr: "الدائرة التجارية الثالثة", specialization: "تجاري"        },
  { _id: "d3", nameAr: "دائرة الأحوال الشخصية",   specialization: "أحوال شخصية" },
  { _id: "d4", nameAr: "الدائرة الجنائية الثانية", specialization: "جنائي"        },
];
const MOCK_CASES: ICaseRef[] = [
  { _id: "c1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseSubject: "نزاع تجاري على عقد توريد",            caseType: "تجاري",          litigationDegree: "ابتدائي", status: "active",   client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة",  clientType: "company"    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c2", internalFileNumber: "MLF-2025-031", courtCaseNumber: "٧٨٩/٢٠٢٥",  caseSubject: "دعوى إخلاء مسكن لعدم سداد الإيجار",  caseType: "مدني",           litigationDegree: "ابتدائي", status: "adjourned", client: { _id: "cl1", fullNameAr: "أحمد منصور كمال",    clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[1]! },
  { _id: "c3", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseSubject: "استئناف حكم ابتدائي — دعوى استرداد أموال", caseType: "تجاري",    litigationDegree: "استئناف", status: "active",   client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة",  clientType: "company"    }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c4", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥",  caseSubject: "مطالبة بدين — شيك مرتجع",             caseType: "جنائي",          litigationDegree: "جزئي",    status: "active",   client: { _id: "cl4", fullNameAr: "خالد إبراهيم ناصر",  clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[0]! },
  { _id: "c5", internalFileNumber: "MLF-2024-055", caseSubject: "قضية طلاق وحضانة أطفال",                                                  caseType: "أحوال شخصية", litigationDegree: "ابتدائي", status: "settled",  client: { _id: "cl3", fullNameAr: "سارة علي محمود",     clientType: "individual" }, responsibleLawyer: MOCK_LAWYERS[2]! },
];

const NOW = Date.now();
const D = (days: number, hour = 10, minute = 0): string =>
  new Date(new Date(NOW + days * 86400000).setHours(hour, minute, 0, 0)).toISOString();

const MOCK_SESSIONS: ISession[] = [
  { _id: "s1", tenant: "t1", case: MOCK_CASES[0]!, hearingDate: D(0, 9, 30),  court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥",  status: "scheduled", attendedBy: null, reminderSentAt: new Date(NOW - 3600000).toISOString(), notes: "جلسة المرافعة الختامية — يجب الحضور قبل الموعد بـ ٣٠ دقيقة", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-10", updatedAt: "2025-03-10" },
  { _id: "s2", tenant: "t1", case: MOCK_CASES[1]!, hearingDate: D(0, 11, 0),  court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "أ١", status: "scheduled", attendedBy: null, reminderSentAt: null, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-03-12", updatedAt: "2025-03-12" },
  { _id: "s3", tenant: "t1", case: MOCK_CASES[2]!, hearingDate: D(2, 10, 0),  court: MOCK_COURTS[1]!, department: MOCK_DEPARTMENTS[0]!, courtRoom: "٣",  status: "scheduled", attendedBy: null, reminderSentAt: null, notes: "تقديم مذكرة الاستئناف", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-01", updatedAt: "2025-03-01" },
  { _id: "s4", tenant: "t1", case: MOCK_CASES[3]!, hearingDate: D(4, 9, 0),   court: MOCK_COURTS[4]!, department: MOCK_DEPARTMENTS[3]!, courtRoom: "٢",  status: "scheduled", attendedBy: null, reminderSentAt: null, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-05", updatedAt: "2025-03-05" },
  { _id: "s5", tenant: "t1", case: MOCK_CASES[0]!, hearingDate: D(8, 10, 30), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥",  status: "postponed", attendedBy: null, reminderSentAt: null, notes: "تأجيل بطلب من الخصم", createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-03-15", updatedAt: "2025-03-20" },
  { _id: "s6", tenant: "t1", case: MOCK_CASES[0]!, hearingDate: D(-30, 10, 0), court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, courtRoom: "٥", status: "attended", outcome: "تم سماع شهادة شهود الإثبات وتأجيل النطق بالحكم لجلسة قادمة", nextHearingDate: D(0, 9, 30), attendedBy: MOCK_LAWYERS[0]!, reminderSentAt: D(-31, 8, 0), createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-01", updatedAt: "2025-02-08" },
  { _id: "s7", tenant: "t1", case: MOCK_CASES[1]!, hearingDate: D(-45, 11, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, status: "attended", outcome: "تقديم صحيفة الدعوى وإيداع حافظة المستندات.", nextHearingDate: D(0, 11, 0), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[1]!, createdAt: "2025-01-20", updatedAt: "2025-02-01" },
  { _id: "s8", tenant: "t1", case: MOCK_CASES[0]!, hearingDate: D(-60, 9, 0),  court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, status: "adjourned", adjournmentReason: "تأجيل لإعلان الخصم بصحيفة الدعوى", nextHearingDate: D(-30, 10, 0), attendedBy: MOCK_LAWYERS[1]!, createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-01-10" },
  { _id: "s9", tenant: "t1", case: MOCK_CASES[4]!, hearingDate: D(-15, 10, 0), court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[2]!, status: "cancelled", notes: "ألغيت الجلسة بعد التسوية الودية بين الطرفين", attendedBy: null, createdBy: MOCK_LAWYERS[2]!, createdAt: "2025-03-01", updatedAt: "2025-03-14" },
];

const MOCK_CURRENT_USER = {
  _id: "u1", firstName: "محمد", lastName: "السيد", role: "firm_admin" as const,
  tenant: { _id: "t1", firmNameAr: "مكتب الحق للمحاماة", firmName: "Al-Haq Law" },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. HELPERS & DATE UTILITIES
// ─────────────────────────────────────────────────────────────────────────────

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function todayKey(): string { return toDateKey(new Date()); }
function parseKey(key: string): Date { return new Date(key + "T00:00:00"); }

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatMonthYear(d: Date): string {
  return d.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
}
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: true });
}
function formatHour(hour: number): string {
  const d = new Date(); d.setHours(hour, 0, 0, 0);
  return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: true });
}
function formatDayShort(d: Date): string {
  return d.toLocaleDateString("ar-EG", { weekday: "short" });
}
function formatDayNum(d: Date): string {
  return d.toLocaleDateString("ar-EG", { day: "numeric" });
}

// Generate all days in a month grid (fills partial weeks)
function getMonthGrid(year: number, month: number): Array<{ date: Date; isCurrentMonth: boolean }> {
  const firstDay = new Date(year, month, 1);
  const lastDay  = new Date(year, month + 1, 0);
  // Sunday = 0; Egyptian calendar starts Sunday
  const startOffset = firstDay.getDay(); // 0=Sun
  const endOffset   = 6 - lastDay.getDay();

  const days: Array<{ date: Date; isCurrentMonth: boolean }> = [];
  for (let i = startOffset; i > 0; i--) {
    days.push({ date: new Date(year, month, 1 - i), isCurrentMonth: false });
  }
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push({ date: new Date(year, month, d), isCurrentMonth: true });
  }
  for (let i = 1; i <= endOffset; i++) {
    days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
  }
  return days;
}

// Generate 7 days for a week (Sun→Sat) given any day in that week
function getWeekDays(anchor: Date): Date[] {
  const day = anchor.getDay(); // 0=Sun
  const sun = new Date(anchor); sun.setDate(anchor.getDate() - day);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(sun); d.setDate(sun.getDate() + i); return d; });
}

// Time slots 6:00–18:00 in 30-min increments
const SLOT_HEIGHT = 32; // px per 30-min slot
const START_HOUR  = 6;
const END_HOUR    = 18;
const SLOTS       = Array.from({ length: (END_HOUR - START_HOUR) * 2 }, (_, i) => {
  const h = START_HOUR + Math.floor(i / 2);
  const m = i % 2 === 0 ? 0 : 30;
  return { h, m, label: i % 2 === 0 ? formatHour(h) : "" };
});

function getSessionTopHeight(iso: string): { top: number; height: number } {
  const d = new Date(iso);
  const minutesFromStart = (d.getHours() - START_HOUR) * 60 + d.getMinutes();
  const top = (minutesFromStart / 30) * SLOT_HEIGHT;
  return { top, height: Math.max(SLOT_HEIGHT * 1.5, 44) };
}

function getSessionsForDate(sessions: ISession[], dateKey: string): ISession[] {
  return sessions
    .filter(s => new Date(s.hearingDate).toISOString().split("T")[0] === dateKey)
    .sort((a, b) => new Date(a.hearingDate).getTime() - new Date(b.hearingDate).getTime());
}

function navigateDate(current: string, mode: CalendarViewMode, dir: -1 | 1): string {
  const d = parseKey(current);
  if (mode === "month") {
    d.setMonth(d.getMonth() + dir);
    d.setDate(1);
  } else if (mode === "week") {
    d.setDate(d.getDate() + dir * 7);
  } else {
    d.setDate(d.getDate() + dir);
  }
  return toDateKey(d);
}

function getStatusEventCls(status: SessionStatus): string {
  return {
    scheduled: "bg-blue-500 text-white",
    attended:  "bg-green-600 text-white",
    adjourned: "bg-amber-500 text-white",
    postponed: "bg-orange-500 text-white",
    cancelled: "bg-red-400 text-white opacity-70",
  }[status];
}
function getStatusBadgeCls(status: SessionStatus): string {
  return {
    scheduled: "bg-blue-100 text-blue-800",
    attended:  "bg-green-100 text-green-800",
    adjourned: "bg-amber-100 text-amber-800",
    postponed: "bg-orange-100 text-orange-800",
    cancelled: "bg-red-100 text-red-800",
  }[status];
}
function getStatusDotCls(status: SessionStatus): string {
  return { scheduled: "bg-blue-500", attended: "bg-green-500", adjourned: "bg-amber-500", postponed: "bg-orange-500", cancelled: "bg-red-500" }[status];
}
function getStatusLabel(status: SessionStatus): string {
  return { scheduled: "مجدول", attended: "حضر", adjourned: "مؤجلة", postponed: "مرجأة", cancelled: "ملغاة" }[status];
}

const DAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

// ─────────────────────────────────────────────────────────────────────────────
// 4. REDUCER
// ─────────────────────────────────────────────────────────────────────────────

function calendarReducer(state: CalendarUiState, action: CalendarAction): CalendarUiState {
  switch (action.type) {
    case "SET_VIEW_MODE": return { ...state, viewMode: action.payload };
    case "NAVIGATE_PREV": return { ...state, currentDate: navigateDate(state.currentDate, state.viewMode, -1) };
    case "NAVIGATE_NEXT": return { ...state, currentDate: navigateDate(state.currentDate, state.viewMode,  1) };
    case "NAVIGATE_TODAY": return { ...state, currentDate: todayKey(), selectedDate: todayKey() };
    case "SELECT_DATE": return { ...state, selectedDate: action.payload, currentDate: action.payload };
    case "SET_FILTER_LAWYER": return { ...state, filteredLawyerId: action.payload };
    case "SET_FILTER_COURT":  return { ...state, filteredCourtId:  action.payload };
    case "OPEN_SESSION": return { ...state, selectedSessionId: action.payload, isCreateDialogOpen: false };
    case "OPEN_CREATE":  return { ...state, isCreateDialogOpen: true, preselectedDate: action.payload.date, selectedSessionId: null };
    case "CLOSE_DIALOG": return { ...state, isCreateDialogOpen: false, selectedSessionId: null, preselectedDate: null };
    default: return state;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. ICONS
// ─────────────────────────────────────────────────────────────────────────────

const Icon = {
  ChevronRight:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 18 15 12 9 6"/></svg>,
  ChevronLeft:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="15 18 9 12 15 6"/></svg>,
  CalendarDays:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>,
  CalendarX:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="10" y1="14" x2="14" y2="18"/><line x1="14" y1="14" x2="10" y2="18"/></svg>,
  CalendarPlus:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="12" y1="14" x2="12" y2="18"/><line x1="10" y1="16" x2="14" y2="16"/></svg>,
  List:            (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  Plus:            (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Eye:             (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  ClipboardCheck:  (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>,
  Bell:            (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  X:               (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  ChevronDown:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="6 9 12 15 18 9"/></svg>,
  Check:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
  AlertTriangle:   (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  CheckCircle2:    (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>,
  Briefcase:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>,
  LayoutDashboard: (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  Users:           (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  ScrollText:      (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 0 1-4 0"/><path d="M10 7H8a2 2 0 0 0-2 2v10"/><path d="M8 7V5a2 2 0 1 0-4 0v3"/><line x1="14" y1="12" x2="20" y2="12"/><line x1="14" y1="16" x2="20" y2="16"/><line x1="14" y1="8" x2="20" y2="8"/></svg>,
  CheckSquare:     (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  Wallet:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>,
  Settings2:       (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>,
  LogOut:          (p: React.SVGProps<SVGSVGElement>) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. TOAST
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
          <div key={t.id} className={`rounded-lg px-4 py-3 shadow-xl border bg-white text-sm flex items-start gap-3 min-w-[280px] pointer-events-auto ${t.type === "success" ? "border-green-200" : "border-red-200"}`}>
            <span className={`font-bold mt-0.5 ${t.type === "success" ? "text-green-600" : "text-red-600"}`}>{t.type === "success" ? "✓" : "✕"}</span>
            <div><p className="font-semibold text-neutral-800">{t.title}</p>{t.description && <p className="text-xs text-neutral-500 mt-0.5">{t.description}</p>}</div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. SESSION CHIP (month / week)
// ─────────────────────────────────────────────────────────────────────────────

interface SessionChipProps { session: ISession; size?: "sm" | "md"; onClick: () => void; }
function SessionChip({ session, size = "sm", onClick }: SessionChipProps) {
  const [tip, setTip] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={e => { e.stopPropagation(); onClick(); }}
        onMouseEnter={() => setTip(true)}
        onMouseLeave={() => setTip(false)}
        className={`w-full flex items-center gap-1 rounded-md px-1.5 mb-0.5 truncate ${getStatusEventCls(session.status)} ${size === "sm" ? "h-5 text-[10px]" : "h-6 text-xs"}`}
      >
        <span className="font-mono truncate">{formatTime(session.hearingDate)}</span>
        <span className="truncate opacity-90">{session.case.internalFileNumber}</span>
      </button>
      {tip && (
        <div className="absolute bottom-full mb-1 right-0 z-50 bg-[#071829] text-white text-xs rounded-lg px-3 py-2 shadow-xl w-56 pointer-events-none">
          <p className="font-semibold mb-1">{session.case.caseSubject}</p>
          <p className="text-white/70">{session.court.nameAr}</p>
          <p className="text-white/60 font-mono">{formatTime(session.hearingDate)}</p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. CURRENT TIME INDICATOR
// ─────────────────────────────────────────────────────────────────────────────

function CurrentTimeIndicator() {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const mins = (now.getHours() - START_HOUR) * 60 + now.getMinutes();
      setTop((mins / 30) * SLOT_HEIGHT);
    };
    calc();
    const id = setInterval(calc, 60000);
    return () => clearInterval(id);
  }, []);
  if (top < 0 || top > (END_HOUR - START_HOUR) * 2 * SLOT_HEIGHT) return null;
  return (
    <div className="absolute left-0 right-0 z-20 flex items-center pointer-events-none" style={{ top }}>
      <div className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0 -mr-1.5" />
      <div className="flex-1 h-px bg-red-500" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. MONTH VIEW
// ─────────────────────────────────────────────────────────────────────────────

interface MonthViewProps {
  sessions: ISession[];
  currentDate: string;
  onDayClick: (dateKey: string) => void;
  onSessionClick: (id: string) => void;
  onCreateClick: (dateKey: string) => void;
  isLoading: boolean;
}
function MonthView({ sessions, currentDate, onDayClick, onSessionClick, onCreateClick, isLoading }: MonthViewProps) {
  const d = parseKey(currentDate);
  const grid = useMemo(() => getMonthGrid(d.getFullYear(), d.getMonth()), [currentDate]);
  const today = todayKey();
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  return (
    <div className="flex flex-col h-full">
      {/* Day headers */}
      <div className="grid grid-cols-7 bg-neutral-50 border-b border-[#E4E2DC]">
        {DAY_NAMES.map((name, i) => (
          <div key={name} className={`py-2.5 text-center text-xs font-medium uppercase tracking-wider ${i === 5 ? "text-red-400" : "text-neutral-500"}`}>
            {name}
          </div>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-7 flex-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="border-r border-b border-[#E4E2DC]/60 p-2">
              <div className="h-4 w-6 bg-neutral-100 rounded animate-pulse mb-1" />
              <div className="h-4 bg-neutral-100 rounded animate-pulse mb-1" />
              <div className="h-4 bg-neutral-100 rounded animate-pulse w-4/5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 flex-1" style={{ gridTemplateRows: `repeat(${Math.ceil(grid.length / 7)}, 1fr)` }}>
          {grid.map(({ date, isCurrentMonth }) => {
            const key = toDateKey(date);
            const daySessions = getSessionsForDate(sessions, key);
            const isToday = key === today;
            const isFri = date.getDay() === 5;
            const overflow = daySessions.length > 3;
            const visible = daySessions.slice(0, 3);
            const isHovered = hoveredCell === key;

            return (
              <div
                key={key}
                className={`border-l border-b border-[#E4E2DC]/60 p-1.5 min-h-[110px] relative cursor-pointer group transition-colors
                  ${isToday ? "bg-[#0F2544]/[0.03] border-[#0F2544]/20" : ""}
                  ${isFri && isCurrentMonth ? "bg-red-50/30" : ""}
                  ${!isCurrentMonth ? "bg-neutral-50/40" : ""}
                  hover:bg-blue-50/20`}
                onClick={() => { onDayClick(key); }}
                onMouseEnter={() => setHoveredCell(key)}
                onMouseLeave={() => setHoveredCell(null)}
              >
                {/* Day number */}
                <div className="flex items-center justify-between mb-1">
                  {isToday ? (
                    <span className="w-7 h-7 rounded-full bg-[#0F2544] text-white text-xs font-bold flex items-center justify-center">{formatDayNum(date)}</span>
                  ) : (
                    <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${!isCurrentMonth ? "text-neutral-300" : isFri ? "text-red-400" : "text-neutral-600"}`}>{formatDayNum(date)}</span>
                  )}
                  {/* Add button on hover */}
                  {isHovered && isCurrentMonth && (
                    <button
                      onClick={e => { e.stopPropagation(); onCreateClick(key); }}
                      className="w-5 h-5 rounded-full border border-dashed border-neutral-300 text-neutral-300 flex items-center justify-center hover:border-[#0F2544] hover:text-[#0F2544] transition-colors"
                    >
                      <Icon.Plus className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Sessions */}
                {visible.map(s => (
                  <SessionChip key={s._id} session={s} size="sm" onClick={() => onSessionClick(s._id)} />
                ))}
                {overflow && (
                  <button
                    onClick={e => { e.stopPropagation(); onDayClick(key); }}
                    className="text-[10px] text-[#C9A84C] font-medium hover:underline"
                  >
                    +{daySessions.length - 3} جلسات أخرى
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. WEEK VIEW
// ─────────────────────────────────────────────────────────────────────────────

interface WeekViewProps {
  sessions: ISession[];
  currentDate: string;
  onSessionClick: (id: string) => void;
  onSlotClick: (dateKey: string, hour: number, minute: number) => void;
}
function WeekView({ sessions, currentDate, onSessionClick, onSlotClick }: WeekViewProps) {
  const anchor = parseKey(currentDate);
  const weekDays = useMemo(() => getWeekDays(anchor), [currentDate]);
  const today = todayKey();
  const totalHeight = SLOTS.length * SLOT_HEIGHT;

  return (
    <div className="flex h-full overflow-auto">
      {/* Time axis */}
      <div className="w-14 shrink-0 border-l border-[#E4E2DC] bg-neutral-50/60">
        <div className="h-10 border-b border-[#E4E2DC]" /> {/* header spacer */}
        <div className="relative" style={{ height: totalHeight }}>
          {SLOTS.map((slot, i) => (
            <div key={i} className="absolute left-0 right-0 flex items-start justify-end pr-2" style={{ top: i * SLOT_HEIGHT, height: SLOT_HEIGHT }}>
              {slot.label && <span className="text-[10px] font-mono text-neutral-400 leading-none -mt-1.5">{slot.label}</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Day columns */}
      <div className="flex flex-1 min-w-0">
        {weekDays.map((day, colIdx) => {
          const key = toDateKey(day);
          const isToday = key === today;
          const isFri = day.getDay() === 5;
          const daySessions = getSessionsForDate(sessions, key);

          return (
            <div key={key} className={`flex flex-col flex-1 border-l border-[#E4E2DC] min-w-0 ${isToday ? "bg-[#0F2544]/[0.02]" : isFri ? "bg-red-50/20" : ""}`}>
              {/* Column header */}
              <div className={`h-10 flex flex-col items-center justify-center border-b border-[#E4E2DC] sticky top-0 z-10 ${isToday ? "bg-[#0F2544]/[0.05]" : "bg-white"}`}>
                <span className={`text-[10px] uppercase tracking-wide ${isFri ? "text-red-400" : "text-neutral-400"}`}>{formatDayShort(day)}</span>
                <span className={`text-sm font-bold leading-none ${isToday ? "w-6 h-6 rounded-full bg-[#0F2544] text-white flex items-center justify-center" : isFri ? "text-red-500" : "text-neutral-700"}`}>
                  {formatDayNum(day)}
                </span>
              </div>

              {/* Time grid */}
              <div
                className="relative flex-1"
                style={{ height: totalHeight }}
                onClick={e => {
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const y = e.clientY - rect.top;
                  const slotIdx = Math.floor(y / SLOT_HEIGHT);
                  const h = START_HOUR + Math.floor(slotIdx / 2);
                  const m = slotIdx % 2 === 0 ? 0 : 30;
                  onSlotClick(key, h, m);
                }}
              >
                {/* Slot lines */}
                {SLOTS.map((slot, i) => (
                  <div key={i} className={`absolute left-0 right-0 ${slot.m === 0 ? "border-t border-[#E4E2DC]/60" : "border-t border-[#E4E2DC]/20 border-dashed"}`} style={{ top: i * SLOT_HEIGHT }} />
                ))}

                {/* Session blocks */}
                {daySessions.map(s => {
                  const { top, height } = getSessionTopHeight(s.hearingDate);
                  return (
                    <button
                      key={s._id}
                      onClick={e => { e.stopPropagation(); onSessionClick(s._id); }}
                      className={`absolute left-0.5 right-0.5 rounded-md px-1.5 py-1 text-right overflow-hidden ${getStatusEventCls(s.status)} hover:brightness-110 transition-all z-10`}
                      style={{ top, height }}
                    >
                      <p className="font-mono text-[10px] font-bold leading-none">{formatTime(s.hearingDate)}</p>
                      <p className="font-mono text-[10px] opacity-90 truncate">{s.case.internalFileNumber}</p>
                      {height > 50 && <p className="text-[10px] opacity-80 truncate">{s.case.caseSubject}</p>}
                    </button>
                  );
                })}

                {/* Current time indicator (today only) */}
                {isToday && <CurrentTimeIndicator />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. DAY VIEW
// ─────────────────────────────────────────────────────────────────────────────

interface DayViewProps {
  sessions: ISession[];
  dateKey: string;
  onSessionClick: (id: string) => void;
  onCreateClick: (dateKey: string) => void;
}
function DayView({ sessions, dateKey, onSessionClick, onCreateClick }: DayViewProps) {
  const daySessions = getSessionsForDate(sessions, dateKey);
  const isToday = dateKey === todayKey();
  const dateIso = parseKey(dateKey).toISOString();

  return (
    <div className="flex-1 overflow-auto px-6 py-4">
      {/* Day header */}
      <div className="flex items-center gap-3 mb-5">
        <div>
          <p className="text-xl font-bold text-[#0F2544]">{formatDate(dateIso)}</p>
          <p className="text-sm text-neutral-500 mt-0.5">{daySessions.length} جلسات</p>
        </div>
        {isToday && <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2.5 py-1 rounded-full">اليوم</span>}
      </div>

      {/* Empty state */}
      {daySessions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Icon.CalendarX className="w-12 h-12 text-neutral-200 mb-4" />
          <p className="text-sm text-neutral-400 mb-4">لا توجد جلسات في هذا اليوم</p>
          <button onClick={() => onCreateClick(dateKey)} className="h-8 px-4 rounded-md text-xs font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-1.5">
            <Icon.Plus className="w-3.5 h-3.5" />
            إضافة جلسة
          </button>
        </div>
      )}

      {/* Session cards */}
      <div className="space-y-3">
        {daySessions.map(s => (
          <div key={s._id} className="bg-white rounded-xl border border-[#E4E2DC] p-4 flex items-start gap-4 hover:shadow-sm transition-shadow">
            {/* Time column */}
            <div className="w-20 text-right shrink-0">
              <p className="font-mono text-lg font-bold text-[#0F2544] leading-tight">{formatTime(s.hearingDate)}</p>
              <span className={`inline-block w-2.5 h-2.5 rounded-full mt-1 ${getStatusDotCls(s.status)}`} />
            </div>
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <code className="font-mono text-xs bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544] font-semibold">{s.case.internalFileNumber}</code>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${getStatusBadgeCls(s.status)}`}>{getStatusLabel(s.status)}</span>
              </div>
              <p className="text-sm font-semibold text-neutral-800 mb-1">{s.case.caseSubject}</p>
              <p className="text-xs text-neutral-500">{s.court.nameAr}{s.department ? ` — ${s.department.nameAr}` : ""}{s.courtRoom ? ` — قاعة ${s.courtRoom}` : ""}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="w-5 h-5 rounded-full bg-neutral-100 flex items-center justify-center text-[10px] font-bold text-neutral-500">{s.case.client.fullNameAr[0]}</div>
                <span className="text-xs text-neutral-500">{s.case.client.fullNameAr}</span>
              </div>
              {s.outcome && (
                <div className="bg-green-50 rounded-lg px-2.5 py-1.5 mt-2 flex items-center gap-1.5">
                  <Icon.CheckCircle2 className="w-3 h-3 text-green-600 shrink-0" />
                  <p className="text-xs text-green-800 truncate">{s.outcome}</p>
                </div>
              )}
              {s.adjournmentReason && (
                <div className="bg-amber-50 rounded-lg px-2.5 py-1.5 mt-2 flex items-center gap-1.5">
                  <Icon.AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                  <p className="text-xs text-amber-800 truncate">{s.adjournmentReason}</p>
                </div>
              )}
            </div>
            {/* Actions */}
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => onSessionClick(s._id)} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-[#0F2544] transition-colors">
                <Icon.Eye className="w-4 h-4" />
              </button>
              {s.status === "scheduled" && (
                <button onClick={() => onSessionClick(s._id)} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100 hover:text-green-600 transition-colors">
                  <Icon.ClipboardCheck className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. MINI CALENDAR
// ─────────────────────────────────────────────────────────────────────────────

interface MiniCalendarProps { sessions: ISession[]; currentDate: string; selectedDate: string | null; onSelect: (key: string) => void; }
function MiniCalendar({ sessions, currentDate, selectedDate, onSelect }: MiniCalendarProps) {
  const [miniDate, setMiniDate] = useState(() => parseKey(currentDate));
  const today = todayKey();
  const grid = useMemo(() => getMonthGrid(miniDate.getFullYear(), miniDate.getMonth()), [miniDate]);

  return (
    <div>
      {/* Mini nav */}
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => setMiniDate(d => { const n = new Date(d); n.setMonth(d.getMonth() - 1); return n; })} className="w-6 h-6 rounded flex items-center justify-center text-neutral-400 hover:bg-neutral-100"><Icon.ChevronRight className="w-3.5 h-3.5" /></button>
        <span className="text-xs font-semibold text-neutral-700">{formatMonthYear(miniDate)}</span>
        <button onClick={() => setMiniDate(d => { const n = new Date(d); n.setMonth(d.getMonth() + 1); return n; })} className="w-6 h-6 rounded flex items-center justify-center text-neutral-400 hover:bg-neutral-100"><Icon.ChevronLeft className="w-3.5 h-3.5" /></button>
      </div>
      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {["ح","إ","ث","أ","خ","ج","س"].map((d, i) => (
          <div key={d} className={`text-center text-[10px] font-medium ${i === 5 ? "text-red-400" : "text-neutral-400"}`}>{d}</div>
        ))}
      </div>
      {/* Grid */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {grid.map(({ date, isCurrentMonth }) => {
          const key = toDateKey(date);
          const hasSessions = getSessionsForDate(sessions, key).length > 0;
          const firstSession = getSessionsForDate(sessions, key)[0];
          const isToday = key === today;
          const isSelected = key === selectedDate;
          return (
            <div key={key} className="flex flex-col items-center">
              <button
                onClick={() => onSelect(key)}
                className={`w-7 h-7 rounded-full text-xs flex items-center justify-center transition-all
                  ${isToday ? "bg-[#0F2544] text-white font-bold" : ""}
                  ${isSelected && !isToday ? "ring-2 ring-[#C9A84C] text-[#0F2544] font-semibold" : ""}
                  ${!isToday && !isSelected ? (isCurrentMonth ? "text-neutral-600 hover:bg-neutral-100" : "text-neutral-300 hover:bg-neutral-50") : ""}
                `}
              >
                {formatDayNum(date)}
              </button>
              {hasSessions && firstSession && (
                <span className={`w-1 h-1 rounded-full ${getStatusDotCls(firstSession.status)}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. CALENDAR SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

interface CalendarSidebarProps { sessions: ISession[]; currentDate: string; selectedDate: string | null; onDateSelect: (key: string) => void; onSessionClick: (id: string) => void; }
function CalendarSidebar({ sessions, currentDate, selectedDate, onDateSelect, onSessionClick }: CalendarSidebarProps) {
  const upcoming = useMemo(() =>
    sessions
      .filter(s => new Date(s.hearingDate).getTime() >= Date.now())
      .sort((a, b) => new Date(a.hearingDate).getTime() - new Date(b.hearingDate).getTime())
      .slice(0, 5),
    [sessions]);

  const LEGEND: { status: SessionStatus; label: string }[] = [
    { status: "scheduled", label: "مجدول"   },
    { status: "attended",  label: "حضر"     },
    { status: "adjourned", label: "مؤجلة"   },
    { status: "postponed", label: "مرجأة"   },
    { status: "cancelled", label: "ملغاة"   },
  ];

  return (
    <aside className="w-72 border-r border-[#E4E2DC] bg-white overflow-y-auto p-4 shrink-0">
      <MiniCalendar sessions={sessions} currentDate={currentDate} selectedDate={selectedDate} onSelect={onDateSelect} />

      {/* Upcoming Sessions */}
      <div className="mt-5 border-t border-[#E4E2DC] pt-4">
        <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-widest mb-2">الجلسات القادمة</p>
        {upcoming.length === 0 ? (
          <p className="text-xs text-neutral-400">لا توجد جلسات قادمة</p>
        ) : (
          <div>
            {upcoming.map(s => (
              <button key={s._id} onClick={() => { onDateSelect(new Date(s.hearingDate).toISOString().split("T")[0]!); onSessionClick(s._id); }} className="w-full flex items-center gap-2 py-2 border-b border-[#E4E2DC]/60 last:border-0 hover:bg-neutral-50 rounded-md px-1.5 transition-colors text-right">
                <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotCls(s.status)}`} />
                <span className="font-mono text-xs text-neutral-500 shrink-0">{formatDateShort(s.hearingDate)}</span>
                <span className="font-mono text-xs text-[#0F2544] font-semibold truncate">{s.case.internalFileNumber}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-5 border-t border-[#E4E2DC] pt-4">
        <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-widest mb-2">حالة الجلسات</p>
        <div className="space-y-1.5">
          {LEGEND.map(({ status, label }) => (
            <div key={status} className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-sm ${getStatusEventCls(status).split(" ").find(c => c.startsWith("bg-")) ?? ""}`} />
              <span className="text-xs text-neutral-600">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. SESSION DETAIL MODAL (lightweight inline view — avoids circular imports)
// ─────────────────────────────────────────────────────────────────────────────

function SessionDetailModal({ session, onClose }: { session: ISession; onClose: () => void }) {
  const statusCls = getStatusBadgeCls(session.status);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir="rtl">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 z-10">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E4E2DC]">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${statusCls}`}>{getStatusLabel(session.status)}</span>
              <p className="text-sm font-bold text-[#0F2544]">{formatDate(session.hearingDate)}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:bg-neutral-100">
            <Icon.X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <code className="font-mono text-sm bg-neutral-100 px-2 py-0.5 rounded text-[#0F2544] font-semibold">{session.case.internalFileNumber}</code>
            <span className="text-sm text-neutral-700">{session.case.caseSubject}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div><span className="text-xs text-neutral-500">الوقت</span><p className="font-mono font-bold text-[#0F2544]">{formatTime(session.hearingDate)}</p></div>
            <div><span className="text-xs text-neutral-500">المحكمة</span><p className="text-neutral-700">{session.court.nameAr}</p></div>
            <div><span className="text-xs text-neutral-500">الدائرة</span><p className="text-neutral-700">{session.department?.nameAr ?? "—"}</p></div>
            <div><span className="text-xs text-neutral-500">القاعة</span><p className="text-neutral-700">{session.courtRoom ?? "—"}</p></div>
            <div><span className="text-xs text-neutral-500">العميل</span><p className="text-neutral-700">{session.case.client.fullNameAr}</p></div>
            <div><span className="text-xs text-neutral-500">المحامي</span><p className="text-neutral-700">{session.case.responsibleLawyer.firstName} {session.case.responsibleLawyer.lastName}</p></div>
          </div>
          {session.outcome && (
            <div className="bg-green-50 border border-green-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-green-700 mb-1">نتيجة الجلسة</p>
              <p className="text-sm text-green-800">{session.outcome}</p>
            </div>
          )}
          {session.adjournmentReason && (
            <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
              <p className="text-xs font-semibold text-amber-700 mb-1">سبب التأجيل</p>
              <p className="text-sm text-amber-800">{session.adjournmentReason}</p>
            </div>
          )}
          {session.notes && (
            <div className="bg-neutral-50 rounded-lg p-3">
              <p className="text-xs text-neutral-500">ملاحظات: <span className="text-neutral-700">{session.notes}</span></p>
            </div>
          )}
        </div>
        <div className="px-5 pb-4 flex justify-end gap-2">
          <button onClick={onClose} className="h-9 px-4 rounded-md text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition-colors">إغلاق</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. CALENDAR TOOLBAR
// ─────────────────────────────────────────────────────────────────────────────

interface CalendarToolbarProps {
  state: CalendarUiState;
  dispatch: React.Dispatch<CalendarAction>;
}
function CalendarToolbar({ state, dispatch }: CalendarToolbarProps) {
  const d = parseKey(state.currentDate);
  const weekDays = state.viewMode === "week" ? getWeekDays(d) : null;

  let periodLabel = "";
  if (state.viewMode === "month") periodLabel = formatMonthYear(d);
  else if (state.viewMode === "week" && weekDays) {
    const s = weekDays[0]!; const e = weekDays[6]!;
    periodLabel = s.getMonth() === e.getMonth()
      ? `${formatDayNum(s)} — ${formatDayNum(e)} ${s.toLocaleDateString("ar-EG", { month: "long", year: "numeric" })}`
      : `${formatDateShort(s.toISOString())} — ${formatDateShort(e.toISOString())}`;
  } else {
    periodLabel = formatDate(parseKey(state.currentDate).toISOString());
  }

  return (
    <div className="flex items-center justify-between gap-4 bg-white border-b border-[#E4E2DC] px-8 py-2.5">
      {/* Navigation */}
      <div className="flex items-center gap-2">
        <button onClick={() => dispatch({ type: "NAVIGATE_PREV" })} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors">
          <Icon.ChevronRight className="w-4 h-4" />
        </button>
        <span className="text-base font-bold text-[#0F2544] min-w-[220px] text-center">{periodLabel}</span>
        <button onClick={() => dispatch({ type: "NAVIGATE_NEXT" })} className="w-8 h-8 rounded-md flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors">
          <Icon.ChevronLeft className="w-4 h-4" />
        </button>
        <button onClick={() => dispatch({ type: "NAVIGATE_TODAY" })} className="h-7 px-3 rounded-md text-xs font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors">اليوم</button>
      </div>

      {/* Filters + View Mode */}
      <div className="flex items-center gap-3">
        <select value={state.filteredLawyerId} onChange={e => dispatch({ type: "SET_FILTER_LAWYER", payload: e.target.value })} className="h-8 rounded-md border border-[#E4E2DC] px-2 text-xs bg-white text-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20">
          <option value="">المحامي — الكل</option>
          {MOCK_LAWYERS.map(l => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
        </select>
        <select value={state.filteredCourtId} onChange={e => dispatch({ type: "SET_FILTER_COURT", payload: e.target.value })} className="h-8 rounded-md border border-[#E4E2DC] px-2 text-xs bg-white text-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 max-w-[160px]">
          <option value="">المحكمة — الكل</option>
          {MOCK_COURTS.map(c => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
        </select>

        {/* Segmented control */}
        <div className="flex items-center bg-neutral-100 rounded-lg p-1 gap-0.5">
          {(["month", "week", "day"] as CalendarViewMode[]).map(m => (
            <button
              key={m}
              onClick={() => dispatch({ type: "SET_VIEW_MODE", payload: m })}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${state.viewMode === m ? "bg-white shadow-sm text-[#0F2544]" : "text-neutral-500 hover:text-neutral-700"}`}
            >
              {{ month: "شهري", week: "أسبوعي", day: "يومي" }[m]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 16. SIDEBAR (nav)
// ─────────────────────────────────────────────────────────────────────────────

const NAV_GROUPS = [
  { label: "الرئيسية",       items: [{ Ic: Icon.LayoutDashboard, label: "لوحة التحكم", active: false }] },
  { label: "إدارة القضايا", items: [
    { Ic: Icon.Users,         label: "العملاء",   active: false },
    { Ic: Icon.ScrollText,    label: "التوكيلات", active: false },
    { Ic: Icon.Briefcase,     label: "القضايا",   active: false },
    { Ic: Icon.CalendarDays,  label: "الجلسات",   active: true  },
  ]},
  { label: "التشغيل", items: [
    { Ic: Icon.CheckSquare,   label: "المهام",    active: false },
    { Ic: Icon.Wallet,        label: "المالية",   active: false },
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
                <it.Ic className="w-4 h-4 shrink-0" />{it.label}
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
        <span className="hover:text-[#0F2544] cursor-pointer">الجلسات</span><span className="mx-1 text-neutral-300">‹</span>
        <span className="text-[#0F2544] font-medium">أجندة المحكمة</span>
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
// 17. DEV CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

function DevControlsPanel({ controls, onChange }: { controls: DevControls; onChange: (c: Partial<DevControls>) => void }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="fixed bottom-4 right-4 z-[200] bg-[#071829] text-white rounded-xl shadow-2xl overflow-hidden" style={{ maxWidth: 240 }}>
      <button onClick={() => setExpanded(e => !e)} className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-[#C9A84C] tracking-widest uppercase">
        Dev Controls <Icon.ChevronDown className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-white/10 pt-3">
          <div>
            <p className="text-xs text-white/50 mb-1">عرض البداية</p>
            <div className="flex gap-1">
              {(["month","week","day"] as CalendarViewMode[]).map(m => (
                <button key={m} onClick={() => onChange({ viewMode: m })} className={`flex-1 rounded py-1 text-xs transition-colors ${controls.viewMode === m ? "bg-[#C9A84C] text-[#071829] font-bold" : "bg-white/10 text-white/60"}`}>
                  {{ month: "شهري", week: "أسبوعي", day: "يومي" }[m]}
                </button>
              ))}
            </div>
          </div>
          {(["simulateLoading","simulateEmpty"] as const).map(key => (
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
// 18. MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────

function CalendarPage() {
  const [devControls, setDevControls] = useState<DevControls>({ viewMode: "month", simulateLoading: false, simulateEmpty: false, lawyerFilter: "" });
  const [state, dispatch] = useReducer(calendarReducer, {
    viewMode: devControls.viewMode,
    currentDate: todayKey(),
    selectedDate: todayKey(),
    filteredLawyerId: "",
    filteredCourtId: "",
    selectedSessionId: null,
    isCreateDialogOpen: false,
    preselectedDate: null,
  });

  // Sync devControls viewMode to state
  useEffect(() => { dispatch({ type: "SET_VIEW_MODE", payload: devControls.viewMode }); }, [devControls.viewMode]);

  const { addToast } = React.useContext(ToastCtx);

  // Filter sessions
  const filteredSessions = useMemo(() => {
    if (devControls.simulateEmpty) return [];
    return MOCK_SESSIONS.filter(s => {
      if (state.filteredLawyerId && s.case.responsibleLawyer._id !== state.filteredLawyerId && s.attendedBy?._id !== state.filteredLawyerId) return false;
      if (state.filteredCourtId && s.court._id !== state.filteredCourtId) return false;
      return true;
    });
  }, [state.filteredLawyerId, state.filteredCourtId, devControls.simulateEmpty]);

  const selectedSession = state.selectedSessionId ? MOCK_SESSIONS.find(s => s._id === state.selectedSessionId) : null;

  const handleSessionClick = (id: string) => dispatch({ type: "OPEN_SESSION", payload: id });
  const handleCreateClick = (dateKey: string) => {
    addToast({ type: "success", title: "فتح حوار جدولة جلسة", description: `تاريخ محدد مسبقاً: ${formatDateShort(parseKey(dateKey).toISOString())}` });
  };
  const handleSlotClick = (dateKey: string, hour: number, minute: number) => {
    addToast({ type: "success", title: "فتح حوار جدولة جلسة", description: `${formatDateShort(parseKey(dateKey).toISOString())} — ${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")}` });
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl">
      <Sidebar />
      <TopBar />

      {/* Main content — full height layout */}
      <div style={{ marginRight: "260px", marginTop: "56px", height: "calc(100vh - 56px)" }} className="flex flex-col">
        {/* Page header */}
        <div className="flex items-start justify-between px-8 py-4 border-b border-[#E4E2DC] bg-white shrink-0">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">أجندة المحكمة</h1>
            <p className="text-sm text-neutral-500 mt-0.5">عرض جلسات المحاكم في تقويم شهري وأسبوعي ويومي</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="h-9 px-4 rounded-md text-sm font-medium border border-[#0F2544] text-[#0F2544] hover:bg-[#0F2544]/5 transition-colors flex items-center gap-1.5">
              <Icon.List className="w-4 h-4" />
              قائمة الجلسات
            </button>
            <button onClick={() => handleCreateClick(todayKey())} className="h-9 px-4 rounded-md text-sm font-medium bg-[#0F2544] text-white hover:bg-[#071829] transition-colors flex items-center gap-1.5">
              <Icon.CalendarPlus className="w-4 h-4" />
              جدولة جلسة
            </button>
          </div>
        </div>

        {/* Calendar toolbar */}
        <CalendarToolbar state={state} dispatch={dispatch} />

        {/* Calendar body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Main calendar area (right in RTL) */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {state.viewMode === "month" && (
              <MonthView
                sessions={filteredSessions}
                currentDate={state.currentDate}
                onDayClick={key => { dispatch({ type: "SELECT_DATE", payload: key }); dispatch({ type: "SET_VIEW_MODE", payload: "day" }); }}
                onSessionClick={handleSessionClick}
                onCreateClick={handleCreateClick}
                isLoading={devControls.simulateLoading}
              />
            )}
            {state.viewMode === "week" && (
              <WeekView
                sessions={filteredSessions}
                currentDate={state.currentDate}
                onSessionClick={handleSessionClick}
                onSlotClick={handleSlotClick}
              />
            )}
            {state.viewMode === "day" && (
              <DayView
                sessions={filteredSessions}
                dateKey={state.selectedDate ?? state.currentDate}
                onSessionClick={handleSessionClick}
                onCreateClick={handleCreateClick}
              />
            )}
          </div>

          {/* Sidebar panel (left in RTL) */}
          <CalendarSidebar
            sessions={MOCK_SESSIONS}
            currentDate={state.currentDate}
            selectedDate={state.selectedDate}
            onDateSelect={key => { dispatch({ type: "SELECT_DATE", payload: key }); }}
            onSessionClick={handleSessionClick}
          />
        </div>
      </div>

      {/* Session detail modal */}
      {selectedSession && (
        <SessionDetailModal session={selectedSession} onClose={() => dispatch({ type: "CLOSE_DIALOG" })} />
      )}

      <DevControlsPanel controls={devControls} onChange={p => setDevControls(prev => ({ ...prev, ...p }))} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export default function Page() {
  return (
    <ToastProvider>
      <CalendarPage />
    </ToastProvider>
  );
}
