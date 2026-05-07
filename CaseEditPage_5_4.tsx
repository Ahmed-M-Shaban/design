"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  Scale, FileText, UserX, UserCheck, StickyNote, Lock,
  AlertCircle, Loader2, Check, X, ChevronLeft, Building2,
} from "lucide-react";

// ─── TYPES ─────────────────────────────────────────────────────────────────────

export type CaseStatus       = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
export type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";

export interface IUserRef   { _id: string; firstName: string; lastName: string; }
export interface IClientRef { _id: string; fullNameAr: string; clientType: "individual" | "company"; companyName?: string; phone: string; }
export interface ICourtRef  { _id: string; nameAr: string; courtType: string; }
export interface IDepartmentRef { _id: string; nameAr: string; specialization: string; }
export interface IPoaRef    { _id: string; poaNumber: string; poaYear: number; poaType: "general" | "special"; }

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
  documents: { name: string; url: string; uploadedBy: IUserRef; uploadedAt: string; }[];
  createdBy: IUserRef; createdAt: string; updatedAt: string;
}

// ─── ZOD SCHEMA ────────────────────────────────────────────────────────────────

const editCaseSchema = z.object({
  litigationDegree:    z.enum(["جزئي", "ابتدائي", "استئناف", "نقض"]),
  courtId:             z.string().min(1, "المحكمة مطلوبة"),
  departmentId:        z.string().optional(),
  caseSubject:         z.string().min(5, "موضوع القضية مطلوب (٥ أحرف على الأقل)"),
  caseType:            z.string().min(1, "نوع القضية مطلوب"),
  courtCaseNumber:     z.string().optional(),
  caseYear:            z.number().int().min(2000).max(new Date().getFullYear() + 1).optional(),
  filingDate:          z.string().optional(),
  description:         z.string().optional(),
  poaId:               z.string().optional(),
  opponentName:        z.string().optional(),
  opponentLawyer:      z.string().optional(),
  opponentAddress:     z.string().optional(),
  responsibleLawyerId: z.string().min(1, "المحامي المسؤول مطلوب"),
  assignedLawyerIds:   z.array(z.string()),
  notes:               z.string().optional(),
  status:              z.enum(["active", "adjourned", "closed", "won", "lost", "settled", "archived"]).optional(),
});

type EditCaseForm = z.infer<typeof editCaseSchema>;

// ─── CONSTANTS ─────────────────────────────────────────────────────────────────

const CASE_TYPES = ["مدني", "تجاري", "جنائي", "أحوال شخصية", "عمالي", "عقاري", "إداري", "دستوري", "دولي"];

const DEGREE_OPTIONS: { value: LitigationDegree; desc: string; color: string; border: string; badge: string }[] = [
  { value: "جزئي",   desc: "قضايا صغيرة القيمة",        color: "bg-sky-50",    border: "border-sky-400",    badge: "bg-sky-100 text-sky-800"       },
  { value: "ابتدائي", desc: "أول درجة للتقاضي",          color: "bg-blue-50",   border: "border-blue-400",   badge: "bg-blue-100 text-blue-800"     },
  { value: "استئناف", desc: "الطعن في أحكام ابتدائية",   color: "bg-indigo-50", border: "border-indigo-400", badge: "bg-indigo-100 text-indigo-800" },
  { value: "نقض",    desc: "الطعن في أحكام نهائية",      color: "bg-violet-50", border: "border-violet-400", badge: "bg-violet-100 text-violet-800" },
];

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
  { _id: "ct7", nameAr: "محكمة النقض",                     courtType: "نقض"     },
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
  { _id: "c1", tenant: "t1", internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseYear: 2025, litigationDegree: "ابتدائي", court: MOCK_COURTS[2]!, department: MOCK_DEPARTMENTS[1]!, caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", status: "active", client: MOCK_CLIENTS_REF[1]!, poa: MOCK_POAS_REF[0]!, opponentName: "شركة الأمل للمقاولات", opponentLawyer: "أ/ محمود عبد الله", opponentAddress: "٤ شارع التحرير، وسط البلد، القاهرة", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!], filingDate: "2025-01-08", closedAt: null, totalFees: 15000, totalPaid: 8000, totalExpenses: 1200, description: "نزاع حول عقد توريد بضاعة لم يتم تسليمها في الموعد المحدد مع مطالبة بالتعويض عن الأضرار", notes: "الموكل يطالب بالتعويض الكامل + التسليم الفوري أو الفسخ مع التعويض", documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-03-15" },
  { _id: "c2", tenant: "t1", internalFileNumber: "MLF-2025-031", courtCaseNumber: "٧٨٩/٢٠٢٥", caseYear: 2025, litigationDegree: "ابتدائي", court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[0]!, caseSubject: "دعوى إخلاء مسكن لعدم سداد الإيجار", caseType: "مدني", status: "adjourned", client: MOCK_CLIENTS_REF[0]!, poa: MOCK_POAS_REF[2]!, opponentName: "سعيد محمد عوض", opponentLawyer: "", responsibleLawyer: MOCK_LAWYERS[1]!, assignedLawyers: [MOCK_LAWYERS[1]!], filingDate: "2025-01-20", closedAt: null, totalFees: 6000, totalPaid: 6000, totalExpenses: 400, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-20", updatedAt: "2025-02-28" },
  { _id: "c3", tenant: "t1", internalFileNumber: "MLF-2024-089", courtCaseNumber: "٤٥٦٧/٢٠٢٤", caseYear: 2024, litigationDegree: "استئناف", court: MOCK_COURTS[1]!, department: MOCK_DEPARTMENTS[0]!, caseSubject: "استئناف حكم ابتدائي — دعوى استرداد أموال", caseType: "تجاري", status: "won", client: MOCK_CLIENTS_REF[1]!, poa: MOCK_POAS_REF[0]!, opponentName: "شركة البناء الحديث", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!], filingDate: "2024-06-15", closedAt: "2024-12-20", totalFees: 22000, totalPaid: 22000, totalExpenses: 2800, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-06-15", updatedAt: "2024-12-20" },
  { _id: "c4", tenant: "t1", internalFileNumber: "MLF-2024-055", caseYear: 2024, litigationDegree: "ابتدائي", court: MOCK_COURTS[0]!, department: MOCK_DEPARTMENTS[2]!, caseSubject: "قضية طلاق وحضانة أطفال", caseType: "أحوال شخصية", status: "settled", client: MOCK_CLIENTS_REF[2]!, poa: null, opponentName: "محمود فريد سالم", responsibleLawyer: MOCK_LAWYERS[2]!, assignedLawyers: [MOCK_LAWYERS[2]!], filingDate: "2024-03-10", closedAt: "2024-11-05", totalFees: 8500, totalPaid: 8500, totalExpenses: 600, documents: [], createdBy: MOCK_LAWYERS[2]!, createdAt: "2024-03-10", updatedAt: "2024-11-05" },
  { _id: "c5", tenant: "t1", internalFileNumber: "MLF-2024-031", caseYear: 2024, litigationDegree: "ابتدائي", court: MOCK_COURTS[4]!, caseSubject: "نزاع عمالي — فصل تعسفي", caseType: "عمالي", status: "won", client: MOCK_CLIENTS_REF[1]!, opponentName: "شركة الخليج للتصنيع", responsibleLawyer: MOCK_LAWYERS[1]!, assignedLawyers: [MOCK_LAWYERS[1]!], filingDate: "2024-02-10", closedAt: "2024-09-30", totalFees: 8000, totalPaid: 8000, totalExpenses: 500, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2024-02-10", updatedAt: "2024-09-30" },
  { _id: "c6", tenant: "t1", internalFileNumber: "MLF-2025-061", courtCaseNumber: "٩٩١/٢٠٢٥", caseYear: 2025, litigationDegree: "جزئي", court: MOCK_COURTS[5]!, caseSubject: "مطالبة بدين — شيك مرتجع", caseType: "جنائي", status: "active", client: MOCK_CLIENTS_REF[3]!, poa: MOCK_POAS_REF[2]!, opponentName: "كريم أنور حسين", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!], filingDate: "2025-02-20", closedAt: null, totalFees: 4500, totalPaid: 0, totalExpenses: 0, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-02-20", updatedAt: "2025-03-01" },
  { _id: "c7", tenant: "t1", internalFileNumber: "MLF-2023-008", caseYear: 2023, litigationDegree: "نقض", court: MOCK_COURTS[6]!, caseSubject: "طعن بالنقض على حكم استئنافي", caseType: "عقاري", status: "lost", client: MOCK_CLIENTS_REF[4]!, opponentName: "مصطفى سمير الدين", responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!], filingDate: "2023-05-01", closedAt: "2024-01-15", totalFees: 35000, totalPaid: 35000, totalExpenses: 5200, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2023-05-01", updatedAt: "2024-01-15" },
  { _id: "c8", tenant: "t1", internalFileNumber: "MLF-2022-044", caseYear: 2022, litigationDegree: "ابتدائي", court: MOCK_COURTS[3]!, caseSubject: "نزاع ميراث — قسمة تركة", caseType: "أحوال شخصية", status: "archived", client: MOCK_CLIENTS_REF[0]!, responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [], filingDate: "2022-08-15", closedAt: "2023-06-20", totalFees: 12000, totalPaid: 12000, totalExpenses: 1100, documents: [], createdBy: MOCK_LAWYERS[0]!, createdAt: "2022-08-15", updatedAt: "2023-06-20" },
];

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function getStatusConfig(status: CaseStatus) {
  const m: Record<CaseStatus, { label: string; cls: string }> = {
    active:   { label: "نشطة",   cls: "bg-green-100 text-green-800"    },
    adjourned:{ label: "مؤجلة",  cls: "bg-blue-100 text-blue-800"      },
    closed:   { label: "مغلقة",  cls: "bg-neutral-100 text-neutral-600" },
    won:      { label: "كسب",    cls: "bg-green-100 text-green-800"    },
    lost:     { label: "خسارة",  cls: "bg-red-100 text-red-800"        },
    settled:  { label: "تسوية",  cls: "bg-purple-100 text-purple-800"  },
    archived: { label: "مؤرشفة", cls: "bg-neutral-100 text-neutral-400" },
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

function lawyerInitials(u: IUserRef) { return (u.firstName[0] ?? "") + (u.lastName[0] ?? ""); }
function clientInitials(c: IClientRef) { if (c.clientType === "company") return "ش"; const p = c.fullNameAr.split(" "); return (p[0]?.[0] ?? "") + (p[1]?.[0] ?? ""); }

function caseToFormValues(c: ICase): EditCaseForm {
  return {
    litigationDegree:    c.litigationDegree,
    courtId:             c.court._id,
    departmentId:        c.department?._id ?? "",
    caseSubject:         c.caseSubject,
    caseType:            c.caseType ?? "",
    courtCaseNumber:     c.courtCaseNumber ?? "",
    caseYear:            c.caseYear,
    filingDate:          c.filingDate ?? "",
    description:         c.description ?? "",
    poaId:               c.poa?._id ?? "",
    opponentName:        c.opponentName ?? "",
    opponentLawyer:      c.opponentLawyer ?? "",
    opponentAddress:     c.opponentAddress ?? "",
    responsibleLawyerId: c.responsibleLawyer._id,
    assignedLawyerIds:   c.assignedLawyers.map((l) => l._id),
    notes:               c.notes ?? "",
    status:              c.status,
  };
}

// ─── MOCK RTK HOOKS ────────────────────────────────────────────────────────────

type MutationTuple<TArg, TResult> = [(arg: TArg) => { unwrap: () => Promise<TResult> }, { isLoading: boolean }];

function useUpdateCaseMutation(simulateError: boolean): MutationTuple<{ id: string; body: EditCaseForm }, ICase> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [
    (_arg) => ({
      unwrap: () => {
        setIsLoading(true);
        return new Promise<ICase>((resolve, reject) => {
          setTimeout(() => {
            setIsLoading(false);
            if (simulateError) reject({ data: { message: "حدث خطأ في الخادم. يرجى المحاولة مجدداً." } });
            else resolve({} as ICase);
          }, 1200);
        });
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
    <div className="fixed bottom-24 left-6 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg ${t.type === "success" ? "bg-[#1A7F5A]" : "bg-[#B91C1C]"}`}>{t.msg}</div>
      ))}
    </div>
  );
}

// ─── FORM FIELD ────────────────────────────────────────────────────────────────

function Field({ label, error, required, children, hint }: { label: string; error?: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-neutral-700">{label}{required && <span className="text-red-500 mr-0.5">*</span>}</label>
      {children}
      {hint && !error && <p className="text-xs text-neutral-400">{hint}</p>}
      {error && <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3 shrink-0" />{error}</p>}
    </div>
  );
}

const inputCls = (err?: string) => `w-full h-10 px-3 rounded-md border text-sm font-[Cairo] outline-none bg-white transition-all ${err ? "border-red-400 focus:ring-2 focus:ring-red-200" : "border-[#E4E2DC] focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10"}`;
const selectCls = (err?: string) => `w-full h-10 px-3 rounded-md border text-sm font-[Cairo] outline-none bg-white appearance-none cursor-pointer transition-all ${err ? "border-red-400" : "border-[#E4E2DC] focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10"}`;

// ─── LITIGATION DEGREE SELECTOR ────────────────────────────────────────────────

function LitigationDegreeSelector({ value, onChange, error }: { value: LitigationDegree | ""; onChange: (v: LitigationDegree) => void; error?: string }) {
  return (
    <div>
      <div className="grid grid-cols-4 gap-3">
        {DEGREE_OPTIONS.map((d) => {
          const selected = value === d.value;
          return (
            <button key={d.value} type="button" onClick={() => onChange(d.value)} className={`rounded-lg border-2 p-3 text-right transition-all ${selected ? `${d.color} ${d.border}` : "bg-white border-[#E4E2DC] hover:border-neutral-300"}`}>
              <p className="text-sm font-semibold text-neutral-800">{d.value}</p>
              <p className="text-[10px] text-neutral-500 mt-0.5 leading-snug">{d.desc}</p>
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-red-600 flex items-center gap-1 mt-1.5"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─── MULTI LAWYER SELECT ───────────────────────────────────────────────────────

function MultiLawyerSelect({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  const selected = MOCK_LAWYERS.filter((l) => value.includes(l._id));
  return (
    <div>
      <div className="relative">
        <button type="button" onClick={() => setOpen((v) => !v)} className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none text-right flex items-center justify-between bg-white hover:border-neutral-300 transition-colors">
          <span className={value.length > 0 ? "text-neutral-800" : "text-neutral-400"}>{value.length > 0 ? `${value.length} محامٍ مختار` : "اختر المحامين..."}</span>
          <ChevronLeft className={`w-4 h-4 text-neutral-400 transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
        {open && (
          <div className="absolute top-11 right-0 left-0 bg-white border border-[#E4E2DC] rounded-lg shadow-xl z-30 py-1">
            {MOCK_LAWYERS.map((l) => {
              const checked = value.includes(l._id);
              return (
                <button key={l._id} type="button" onClick={() => toggle(l._id)} className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-neutral-50 text-right transition-colors">
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${checked ? "bg-[#0F2544] border-[#0F2544]" : "border-neutral-300"}`}>{checked && <Check className="w-3 h-3 text-white" />}</div>
                  <div className="w-7 h-7 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[10px] font-bold text-[#0F2544] shrink-0">{lawyerInitials(l)}</div>
                  <span className="text-sm text-neutral-800">{l.firstName} {l.lastName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selected.map((l) => (
            <div key={l._id} className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#0F2544]/5 border border-[#0F2544]/20 rounded-lg text-xs text-[#0F2544]">
              <div className="w-4 h-4 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[8px] font-bold">{lawyerInitials(l)}</div>
              {l.firstName} {l.lastName}
              <button type="button" onClick={() => toggle(l._id)} className="text-neutral-400 hover:text-red-500 transition-colors"><X className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SECTION HEADER ────────────────────────────────────────────────────────────

function SectionHeader({ icon: Icon, title, id }: { icon: React.ElementType; title: string; id: string }) {
  return (
    <div id={id} className="flex items-center gap-2 mb-5">
      <div className="w-7 h-7 rounded-md bg-[#0F2544]/8 flex items-center justify-center"><Icon className="w-4 h-4 text-[#0F2544]" /></div>
      <h3 className="text-[14px] font-semibold text-[#0F2544]">{title}</h3>
    </div>
  );
}

// ─── LOCKED FIELDS BANNER ─────────────────────────────────────────────────────

function LockedFieldsBanner({ c }: { c: ICase }) {
  const [tooltip, setTooltip] = useState<string | null>(null);
  return (
    <div className="bg-neutral-50 px-6 py-4 border-b border-[#E4E2DC] rounded-t-xl">
      <div className="flex items-center gap-2 mb-3">
        <Lock className="w-3.5 h-3.5 text-neutral-400" />
        <span className="text-xs font-medium text-neutral-500">الحقول التالية لا يمكن تعديلها:</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          { label: "رقم الملف", value: c.internalFileNumber, mono: true },
          { label: "الموكل",    value: c.client.fullNameAr,  mono: false },
        ].map(({ label, value, mono }) => (
          <div key={label} className="relative">
            <button type="button" onMouseEnter={() => setTooltip(label)} onMouseLeave={() => setTooltip(null)} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 border border-neutral-200 text-neutral-600 text-xs cursor-help">
              <Lock className="w-3 h-3 text-neutral-400" />
              <span className="text-neutral-400">{label}:</span>
              <span className={`font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
              {c.client.clientType === "company" && label === "الموكل" && <Building2 className="w-3 h-3 text-purple-500" />}
            </button>
            {tooltip === label && (
              <div className="absolute bottom-full mb-1.5 right-0 bg-neutral-800 text-white text-[11px] rounded-lg px-3 py-2 whitespace-nowrap z-20 shadow-lg">
                لا يمكن تعديل هذا الحقل. لتغييره يجب إنشاء قضية جديدة.
                <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-neutral-800" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── CASE IDENTITY PANEL ──────────────────────────────────────────────────────

interface CaseIdentityPanelProps {
  c: ICase; isDirty: boolean; filledFields: number; totalFields: number;
  activeSection: string; onNavClick: (id: string) => void;
}

const NAV_SECTIONS = [
  { id: "court",    Icon: Scale,      label: "الجهة القضائية"  },
  { id: "subject",  Icon: FileText,   label: "موضوع القضية"    },
  { id: "poa",      Icon: ScrollText, label: "التوكيل"         },
  { id: "opponent", Icon: UserX,      label: "الخصم"           },
  { id: "staff",    Icon: UserCheck,  label: "فريق العمل"      },
  { id: "notes",    Icon: StickyNote, label: "الملاحظات"       },
];

function CaseIdentityPanel({ c, isDirty, filledFields, totalFields, activeSection, onNavClick }: CaseIdentityPanelProps) {
  const sc = getStatusConfig(c.status);
  const dc = getDegreeConfig(c.litigationDegree);
  const pct = Math.round((filledFields / totalFields) * 100);
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-sm">
      <code className="font-mono text-lg font-bold text-[#0F2544] block mb-2">{c.internalFileNumber}</code>
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${sc.cls}`}>{sc.label}</span>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${dc.cls}`}>{dc.label}</span>
      </div>
      <div className="flex items-center gap-1.5 text-sm text-neutral-600 mb-1">
        <Lock className="w-3 h-3 text-neutral-400 shrink-0" />
        <span className="text-sm truncate">{c.client.fullNameAr}</span>
      </div>
      <button className="text-xs text-[#C9A84C] hover:underline mb-4">ملف الموكل ←</button>
      {/* Progress */}
      <div className="mb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] text-neutral-400">اكتمال البيانات</span>
          <span className="text-[11px] font-semibold text-[#0F2544]">{pct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-neutral-100 overflow-hidden">
          <div className="h-full rounded-full bg-[#C9A84C] transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      {/* Dirty indicator */}
      {isDirty && (
        <div className="flex items-center gap-1.5 mt-3 px-2.5 py-2 bg-amber-50 border border-amber-200 rounded-lg">
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse" />
          <span className="text-xs text-amber-700 font-medium">تعديلات غير محفوظة</span>
        </div>
      )}
      {/* Section Nav */}
      <div className="mt-5 space-y-0.5 border-t border-[#E4E2DC] pt-4">
        <p className="text-[10px] uppercase tracking-widest text-neutral-400 mb-2">أقسام النموذج</p>
        {NAV_SECTIONS.map(({ id, Icon, label }) => (
          <button key={id} type="button" onClick={() => onNavClick(id)} className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors text-right ${activeSection === id ? "bg-[#0F2544]/5 text-[#0F2544] font-medium" : "text-neutral-600 hover:bg-neutral-50"}`}>
            <Icon className="w-3.5 h-3.5 shrink-0" />{label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── DIRTY LEAVE GUARD ────────────────────────────────────────────────────────

function DirtyLeaveGuard({ isDirty, open, onLeave, onStay }: { isDirty: boolean; open: boolean; onLeave: () => void; onStay: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onStay}>
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#E4E2DC]">
          <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center"><AlertCircle className="w-5 h-5 text-amber-600" /></div>
          <h2 className="text-base font-bold text-[#0F2544]">تعديلات غير محفوظة</h2>
        </div>
        <div className="px-6 py-5"><p className="text-sm text-neutral-600 leading-relaxed">لديك تعديلات لم يتم حفظها. هل تريد المغادرة دون حفظ؟</p></div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onStay} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">البقاء والحفظ</button>
          <button onClick={onLeave} className="h-9 px-4 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition-colors">المغادرة بدون حفظ</button>
        </div>
      </div>
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function FormSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-32 bg-neutral-100 rounded-xl animate-pulse" style={{ animationDelay: `${i * 0.08}s` }} />
      ))}
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar() {
  const groups = [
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
        {groups.map((g) => (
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

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function CaseEditPage() {
  const [dev, setDev] = useState({ caseIndex: 0, simulateError: false, simulateDirtyLeave: false, simulateLoading: false });
  const [activeSection, setActiveSection] = useState("court");
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const toast = useToast();

  const activeCase = MOCK_CASES[dev.caseIndex] ?? MOCK_CASES[0]!;
  const [updateCase, { isLoading: isSubmitting }] = useUpdateCaseMutation(dev.simulateError);

  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm<EditCaseForm>({
    resolver: zodResolver(editCaseSchema),
    defaultValues: caseToFormValues(activeCase),
  });

  // Reset form when active case changes
  useEffect(() => {
    reset(caseToFormValues(activeCase));
    setSaved(false);
  }, [dev.caseIndex, reset, activeCase]);

  const degree          = watch("litigationDegree");
  const poaId           = watch("poaId") ?? "";
  const assignedIds     = watch("assignedLawyerIds") ?? [];
  const notes           = watch("notes") ?? "";
  const subject         = watch("caseSubject") ?? "";
  const responsibleId   = watch("responsibleLawyerId") ?? "";

  // Count filled fields for progress
  const filledFields = [
    watch("litigationDegree"), watch("courtId"), watch("caseSubject"), watch("caseType"),
    watch("responsibleLawyerId"), watch("description"), watch("opponentName"), watch("notes"),
  ].filter(Boolean).length;

  // Section nav smooth scroll
  const scrollToSection = (id: string) => {
    const el = document.getElementById(`section-${id}`);
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); setActiveSection(id); }
  };

  // Intersection observer for active section
  const sectionRefs = useRef<Record<string, IntersectionObserver>>({});
  useEffect(() => {
    const ids = ["court", "subject", "poa", "opponent", "staff", "notes"];
    ids.forEach((id) => {
      const el = document.getElementById(`section-${id}`);
      if (!el) return;
      const obs = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) setActiveSection(id); }, { threshold: 0.3 });
      obs.observe(el);
      sectionRefs.current[id] = obs;
    });
    return () => Object.values(sectionRefs.current).forEach((o) => o.disconnect());
  }, [dev.simulateLoading]);

  const handleCancel = () => {
    if (isDirty || dev.simulateDirtyLeave) { setLeaveDialogOpen(true); } else { toast.success("تم إلغاء التعديل"); }
  };

  const onSubmit = async (data: EditCaseForm) => {
    try {
      await updateCase({ id: activeCase._id, body: data }).unwrap();
      toast.success(`تم حفظ التعديلات بنجاح — ${activeCase.internalFileNumber}`);
      reset(data); // mark form as clean
      setSaved(true);
    } catch (err) {
      const msg = (err as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      toast.error(`فشل حفظ التعديلات — ${msg}`);
    }
  };

  const currentPoa = MOCK_POAS_REF.find((p) => p._id === poaId);

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]" dir="rtl" lang="ar">
      <Sidebar />
      <div className="flex flex-col flex-1 mr-[260px] h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 shrink-0 z-40">
          <nav className="flex items-center gap-1.5 text-[13px] text-neutral-500">
            <span>الرئيسية</span><span className="text-neutral-300">‹</span>
            <span className="cursor-pointer hover:text-[#0F2544] transition-colors">القضايا</span><span className="text-neutral-300">‹</span>
            <span className="cursor-pointer hover:text-[#0F2544] transition-colors">{activeCase.internalFileNumber}</span><span className="text-neutral-300">‹</span>
            <span className="text-[#0F2544] font-medium">تعديل</span>
          </nav>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors"><Search className="w-4 h-4" /></button>
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 relative transition-colors"><Bell className="w-4 h-4" /><span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B91C1C] rounded-full text-white text-[9px] flex items-center justify-center font-bold">٣</span></button>
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[11px] font-bold cursor-pointer">مس</div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-8 py-6 pb-24">
          <div className="mb-5">
            <h1 className="text-[22px] font-bold text-[#0F2544]">تعديل القضية</h1>
            <p className="text-sm text-neutral-500 mt-1">تعديل بيانات القضية <code className="font-mono text-[#0F2544] bg-neutral-100 px-1.5 py-0.5 rounded">{activeCase.internalFileNumber}</code></p>
          </div>

          {dev.simulateLoading ? (
            <div className="flex gap-6">
              <div className="w-72 shrink-0"><div className="h-80 bg-neutral-100 rounded-xl animate-pulse" /></div>
              <div className="flex-1"><FormSkeleton /></div>
            </div>
          ) : (
            <div className="flex gap-6 items-start">
              {/* LEFT — Identity Panel */}
              <div className="w-72 shrink-0 sticky top-6">
                <CaseIdentityPanel
                  c={activeCase} isDirty={isDirty || dev.simulateDirtyLeave}
                  filledFields={filledFields} totalFields={8}
                  activeSection={activeSection} onNavClick={scrollToSection}
                />
              </div>

              {/* RIGHT — Form */}
              <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-w-0">
                <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm overflow-hidden divide-y divide-[#E4E2DC]">
                  {/* Locked Banner */}
                  <LockedFieldsBanner c={activeCase} />

                  {/* SECTION 1 — Court */}
                  <div id="section-court" className="p-6 space-y-4 scroll-mt-6">
                    <SectionHeader icon={Scale} title="الجهة القضائية" id="s1" />
                    <Field label="درجة التقاضي" required error={errors.litigationDegree?.message}>
                      <LitigationDegreeSelector value={degree ?? ""} onChange={(v) => { setValue("litigationDegree", v, { shouldValidate: true, shouldDirty: true }); setValue("courtId", "", { shouldDirty: true }); setValue("departmentId", "", { shouldDirty: true }); }} error={errors.litigationDegree?.message} />
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="المحكمة" required error={errors.courtId?.message}>
                        <select {...register("courtId")} className={selectCls(errors.courtId?.message)}>
                          <option value="">اختر المحكمة...</option>
                          {MOCK_COURTS.map((c) => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
                        </select>
                      </Field>
                      <Field label="الدائرة" error={undefined}>
                        <select {...register("departmentId")} className={selectCls()}>
                          <option value="">اختر الدائرة (اختياري)</option>
                          {MOCK_DEPARTMENTS.map((d) => <option key={d._id} value={d._id}>{d.nameAr}</option>)}
                        </select>
                      </Field>
                    </div>
                  </div>

                  {/* SECTION 2 — Subject */}
                  <div id="section-subject" className="p-6 space-y-4 scroll-mt-6">
                    <SectionHeader icon={FileText} title="موضوع القضية" id="s2" />
                    <Field label="موضوع القضية" required error={errors.caseSubject?.message}>
                      <div className="relative">
                        <input {...register("caseSubject")} maxLength={200} className={inputCls(errors.caseSubject?.message)} />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 font-mono">{subject.length}/200</span>
                      </div>
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="نوع القضية" required error={errors.caseType?.message}>
                        <select {...register("caseType")} className={selectCls(errors.caseType?.message)}>
                          <option value="">اختر النوع...</option>
                          {CASE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </Field>
                      <Field label="رقم القضية بالمحكمة" error={undefined}>
                        <input {...register("courtCaseNumber")} placeholder="١٢٣٤/٢٠٢٥" className={`${inputCls()} font-mono`} dir="ltr" />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="سنة القضية" error={errors.caseYear?.message}>
                        <input {...register("caseYear", { valueAsNumber: true })} type="number" min={2000} max={new Date().getFullYear() + 1} className={inputCls(errors.caseYear?.message)} dir="ltr" />
                      </Field>
                      <Field label="تاريخ الرفع" error={undefined}>
                        <input {...register("filingDate")} type="date" className={`${inputCls()} font-mono`} dir="ltr" />
                      </Field>
                    </div>
                    <Field label="وصف القضية" error={undefined}>
                      <textarea {...register("description")} rows={3} placeholder="وصف تفصيلي للقضية..." className="w-full px-3 py-2.5 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none resize-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10" />
                    </Field>
                  </div>

                  {/* SECTION 3 — POA */}
                  <div id="section-poa" className="p-6 scroll-mt-6">
                    <SectionHeader icon={ScrollText} title="التوكيل" id="s3" />
                    {currentPoa && (
                      <div className="flex items-center gap-2 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <span className="font-mono text-sm font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">{currentPoa.poaNumber}/{currentPoa.poaYear}</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${currentPoa.poaType === "general" ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"}`}>{currentPoa.poaType === "general" ? "عام" : "خاص"}</span>
                        <button type="button" onClick={() => setValue("poaId", "", { shouldDirty: true })} className="mr-auto text-xs text-red-500 hover:underline flex items-center gap-1"><X className="w-3 h-3" />إزالة التوكيل</button>
                      </div>
                    )}
                    <Field label="التوكيل المستخدم" hint="ربط التوكيل يسمح للنظام بالتحقق من صلاحيات الموكل تلقائياً" error={undefined}>
                      <select value={poaId} onChange={(e) => setValue("poaId", e.target.value, { shouldDirty: true })} className={selectCls()}>
                        <option value="">بدون توكيل</option>
                        {MOCK_POAS_REF.map((p) => <option key={p._id} value={p._id}>{p.poaNumber} / {p.poaYear} — {p.poaType === "general" ? "عام" : "خاص"}</option>)}
                      </select>
                    </Field>
                  </div>

                  {/* SECTION 4 — Opponent */}
                  <div id="section-opponent" className="p-6 space-y-4 scroll-mt-6">
                    <SectionHeader icon={UserX} title="الخصم" id="s4" />
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="اسم الخصم" error={undefined}>
                        <input {...register("opponentName")} placeholder="اسم الشخص أو الجهة المدّعى عليها" className={inputCls()} />
                      </Field>
                      <Field label="محامي الخصم" error={undefined}>
                        <input {...register("opponentLawyer")} placeholder="اسم المحامي المقابل" className={inputCls()} />
                      </Field>
                    </div>
                    <Field label="عنوان الخصم" error={undefined}>
                      <input {...register("opponentAddress")} placeholder="العنوان الكامل للخصم" className={inputCls()} />
                    </Field>
                  </div>

                  {/* SECTION 5 — Staff */}
                  <div id="section-staff" className="p-6 space-y-4 scroll-mt-6">
                    <SectionHeader icon={UserCheck} title="فريق العمل" id="s5" />
                    <Field label="المحامي المسؤول" required error={errors.responsibleLawyerId?.message} hint="المحامي الرئيسي المسؤول عن القضية">
                      <select
                        value={responsibleId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setValue("responsibleLawyerId", id, { shouldValidate: true, shouldDirty: true });
                          if (!assignedIds.includes(id)) setValue("assignedLawyerIds", [...assignedIds, id], { shouldDirty: true });
                        }}
                        className={selectCls(errors.responsibleLawyerId?.message)}
                      >
                        <option value="">اختر المحامي المسؤول...</option>
                        {MOCK_LAWYERS.map((l) => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}
                      </select>
                    </Field>
                    <Field label="المحامون المعيّنون" hint="يمكن تعيين أكثر من محامٍ على نفس القضية" error={undefined}>
                      <MultiLawyerSelect value={assignedIds} onChange={(v) => setValue("assignedLawyerIds", v, { shouldDirty: true })} />
                    </Field>
                  </div>

                  {/* SECTION 6 — Notes */}
                  <div id="section-notes" className="p-6 scroll-mt-6">
                    <SectionHeader icon={StickyNote} title="الملاحظات" id="s6" />
                    <Field label="ملاحظات داخلية" error={undefined}>
                      <div className="relative">
                        <textarea
                          value={notes}
                          onChange={(e) => setValue("notes", e.target.value, { shouldDirty: true })}
                          rows={4}
                          maxLength={1000}
                          placeholder="ملاحظات داخلية — لا تظهر للموكل"
                          className="w-full px-3 py-2.5 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none resize-none bg-white focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10 pb-7"
                        />
                        <span className="absolute left-3 bottom-2 text-xs text-neutral-400 font-mono">{notes.length}/1000</span>
                      </div>
                    </Field>
                  </div>
                </div>
              </form>
            </div>
          )}
        </main>

        {/* Sticky Footer */}
        <div className="fixed bottom-0 mr-[260px] left-0 right-[260px] bg-white border-t border-[#E4E2DC] px-8 py-3 flex items-center justify-between z-40 shadow-lg">
          <div className="flex items-center gap-2">
            {(isDirty || dev.simulateDirtyLeave) && !saved ? (
              <><span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /><span className="text-xs text-amber-700 font-medium">تعديلات غير محفوظة</span></>
            ) : saved ? (
              <><span className="w-2 h-2 rounded-full bg-[#1A7F5A]" /><span className="text-xs text-[#1A7F5A] font-medium">تم الحفظ</span></>
            ) : (
              <span className="text-xs text-neutral-400">لا توجد تعديلات</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleCancel} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
            <button type="button" onClick={handleSubmit(onSubmit)} disabled={isSubmitting || (!isDirty && !dev.simulateDirtyLeave)} className="inline-flex items-center gap-2 h-9 px-5 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] disabled:opacity-50 transition-colors">
              {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "حفظ التعديلات"}
            </button>
          </div>
        </div>
      </div>

      {/* Dirty Leave Guard */}
      <DirtyLeaveGuard
        isDirty={isDirty || dev.simulateDirtyLeave}
        open={leaveDialogOpen}
        onLeave={() => { setLeaveDialogOpen(false); reset(); toast.success("تم إلغاء التعديلات"); }}
        onStay={() => setLeaveDialogOpen(false)}
      />

      <ToastContainer toasts={toast.toasts} />

      {/* Dev Controls */}
      <div className="fixed bottom-20 left-5 bg-[#071829] text-white rounded-xl p-3.5 z-[999] min-w-[220px] shadow-2xl" dir="ltr">
        <p className="text-[#C9A84C] text-[10px] uppercase tracking-widest font-semibold mb-3">⚙ Dev Controls</p>
        {(["simulateLoading", "simulateError", "simulateDirtyLeave"] as const).map((key) => (
          <div key={key} className="flex items-center justify-between mb-2 gap-3">
            <span className="text-white/70 text-[11px]">{{ simulateLoading: "Loading", simulateError: "Error", simulateDirtyLeave: "Dirty Leave" }[key]}</span>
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
          <p className="text-white/30 text-[10px] mt-2">{MOCK_CASES[dev.caseIndex]?.status} · {MOCK_CASES[dev.caseIndex]?.internalFileNumber}</p>
        </div>
      </div>
    </div>
  );
}
