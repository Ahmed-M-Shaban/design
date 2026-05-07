"use client";

import React, { useReducer, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  Scale, FileText, UserX, UserCheck, StickyNote,
  CheckCircle2, ChevronRight, ChevronLeft, Loader2,
  AlertCircle, X, Lock, Building2, Check,
} from "lucide-react";

// ─── TYPES ─────────────────────────────────────────────────────────────────────

export type CaseStatus       = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
export type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";

export interface IUserRef   { _id: string; firstName: string; lastName: string; }
export interface IClientRef { _id: string; fullNameAr: string; fullNameEn?: string; clientType: "individual" | "company"; companyName?: string; phone: string; }
export interface ICourtRef  { _id: string; nameAr: string; courtType: string; }
export interface IDepartmentRef { _id: string; nameAr: string; specialization: string; }
export interface IPoaRef    { _id: string; poaNumber: string; poaYear: number; poaType: "general" | "special"; }

// ─── ZOD SCHEMAS ───────────────────────────────────────────────────────────────

const step1Schema = z.object({
  litigationDegree: z.enum(["جزئي", "ابتدائي", "استئناف", "نقض"], { required_error: "درجة التقاضي مطلوبة" }),
  courtId:          z.string().min(1, "المحكمة مطلوبة"),
  departmentId:     z.string().optional(),
  caseSubject:      z.string().min(5, "موضوع القضية مطلوب (٥ أحرف على الأقل)"),
  caseType:         z.string().min(1, "نوع القضية مطلوب"),
  courtCaseNumber:  z.string().optional(),
  caseYear:         z.number().int().min(2000).max(new Date().getFullYear() + 1).optional(),
  filingDate:       z.string().optional(),
  description:      z.string().optional(),
});

const step2Schema = z.object({
  clientId:        z.string().min(1, "الموكل مطلوب"),
  poaId:           z.string().optional(),
  opponentName:    z.string().optional(),
  opponentLawyer:  z.string().optional(),
  opponentAddress: z.string().optional(),
});

const step3Schema = z.object({
  responsibleLawyerId: z.string().min(1, "المحامي المسؤول مطلوب"),
  assignedLawyerIds:   z.array(z.string()),
  notes:               z.string().optional(),
});

type Step1Form = z.infer<typeof step1Schema>;
type Step2Form = z.infer<typeof step2Schema>;
type Step3Form = z.infer<typeof step3Schema>;

// ─── CONSTANTS ─────────────────────────────────────────────────────────────────

const CASE_TYPES = ["مدني", "تجاري", "جنائي", "أحوال شخصية", "عمالي", "عقاري", "إداري", "دستوري", "دولي"];

const DEGREE_OPTIONS: { value: LitigationDegree; desc: string; color: string; border: string; badge: string }[] = [
  { value: "جزئي",   desc: "قضايا صغيرة القيمة",           color: "bg-sky-50",    border: "border-sky-400",    badge: "bg-sky-100 text-sky-800"       },
  { value: "ابتدائي", desc: "أول درجة للتقاضي",            color: "bg-blue-50",   border: "border-blue-400",   badge: "bg-blue-100 text-blue-800"     },
  { value: "استئناف", desc: "الطعن في أحكام ابتدائية",     color: "bg-indigo-50", border: "border-indigo-400", badge: "bg-indigo-100 text-indigo-800" },
  { value: "نقض",    desc: "الطعن في أحكام نهائية",        color: "bg-violet-50", border: "border-violet-400", badge: "bg-violet-100 text-violet-800" },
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
  { _id: "d1", nameAr: "الدائرة المدنية الأولى",    specialization: "مدني"         },
  { _id: "d2", nameAr: "الدائرة التجارية الثالثة",  specialization: "تجاري"        },
  { _id: "d3", nameAr: "دائرة الأحوال الشخصية",    specialization: "أحوال شخصية"  },
  { _id: "d4", nameAr: "الدائرة الجنائية الثانية",  specialization: "جنائي"        },
  { _id: "d5", nameAr: "دائرة العمال",              specialization: "عمالي"        },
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

// ─── MOCK RTK QUERY HOOKS ──────────────────────────────────────────────────────

type MutationTuple<TArg, TResult> = [
  (arg: TArg) => { unwrap: () => Promise<TResult> },
  { isLoading: boolean }
];

interface CreateCaseDto {
  litigationDegree: LitigationDegree; courtId: string; departmentId?: string;
  caseSubject: string; caseType: string; courtCaseNumber?: string;
  caseYear?: number; filingDate?: string; description?: string;
  clientId: string; poaId?: string; opponentName?: string;
  opponentLawyer?: string; opponentAddress?: string;
  responsibleLawyerId: string; assignedLawyerIds: string[]; notes?: string;
}

interface ICreatedCase { _id: string; internalFileNumber: string; }

function useCreateCaseMutation(simulateError: boolean): MutationTuple<CreateCaseDto, ICreatedCase> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [
    (_arg) => ({
      unwrap: () => {
        setIsLoading(true);
        return new Promise<ICreatedCase>((resolve, reject) => {
          setTimeout(() => {
            setIsLoading(false);
            if (simulateError) reject({ data: { message: "حدث خطأ في الخادم — يرجى المحاولة مجدداً." } });
            else resolve({ _id: "c_new", internalFileNumber: "MLF-2025-062" });
          }, 1200);
        });
      },
    }),
    { isLoading },
  ];
}

// ─── TOAST (minimal) ───────────────────────────────────────────────────────────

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
        <div key={t.id} className={`px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg ${t.type === "success" ? "bg-[#1A7F5A]" : "bg-[#B91C1C]"}`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function lawyerInitials(u: IUserRef) { return (u.firstName[0] ?? "") + (u.lastName[0] ?? ""); }
function clientInitials(c: IClientRef) {
  if (c.clientType === "company") return "ش";
  const p = c.fullNameAr.split(" ");
  return (p[0]?.[0] ?? "") + (p[1]?.[0] ?? "");
}

// ─── FORM FIELD WRAPPER ────────────────────────────────────────────────────────

interface FieldProps { label: string; error?: string; required?: boolean; children: React.ReactNode; hint?: string; }
function Field({ label, error, required, children, hint }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-neutral-700">
        {label}{required && <span className="text-red-500 mr-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-neutral-400">{hint}</p>}
      {error && (
        <p className="text-xs text-red-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />{error}
        </p>
      )}
    </div>
  );
}

// ─── INPUT / SELECT / TEXTAREA CLASSNAMES ─────────────────────────────────────

const inputCls = (err?: string) =>
  `w-full h-10 px-3 rounded-md border text-sm font-[Cairo] outline-none transition-all bg-white ${err ? "border-red-400 focus:ring-2 focus:ring-red-200" : "border-[#E4E2DC] focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10"}`;

const selectCls = (err?: string) =>
  `w-full h-10 px-3 rounded-md border text-sm font-[Cairo] outline-none bg-white appearance-none cursor-pointer transition-all ${err ? "border-red-400" : "border-[#E4E2DC] focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10"}`;

// ─── STEP INDICATOR ────────────────────────────────────────────────────────────

interface StepMeta { title: string; subtitle: string; }

const STEPS: StepMeta[] = [
  { title: "بيانات القضية",          subtitle: "المحكمة والموضوع والنوع"     },
  { title: "أطراف القضية",           subtitle: "الموكل والخصم والتوكيل"      },
  { title: "فريق العمل والملاحظات",   subtitle: "المحامون المسؤولون"          },
];

function StepIndicator({ current }: { current: number }) {
  const pct = Math.round(((current - 1) / (STEPS.length - 1)) * 100);
  return (
    <div>
      <p className="text-sm font-semibold text-neutral-700 mb-5">خطوات إنشاء القضية</p>
      <div className="space-y-4">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <div key={n} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors ${done ? "bg-[#1A7F5A] text-white" : active ? "bg-[#0F2544] text-white" : "bg-neutral-100 text-neutral-400"}`}>
                  {done ? <CheckCircle2 className="w-4 h-4" /> : n}
                </div>
                {i < STEPS.length - 1 && <div className={`w-0.5 h-8 mt-1 rounded-full transition-colors ${n < current ? "bg-[#1A7F5A]" : "bg-neutral-200"}`} />}
              </div>
              <div className="pt-1">
                <p className={`text-sm font-semibold leading-tight ${active ? "text-[#0F2544]" : done ? "text-[#1A7F5A]" : "text-neutral-400"}`}>{s.title}</p>
                <p className="text-xs text-neutral-400 mt-0.5">{s.subtitle}</p>
              </div>
            </div>
          );
        })}
      </div>
      {/* Progress bar */}
      <div className="mt-5 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
        <div className="h-full rounded-full bg-[#C9A84C] transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── CASE SUMMARY PREVIEW ──────────────────────────────────────────────────────

interface WizardState {
  step1?: Partial<Step1Form>;
  step2?: Partial<Step2Form>;
  step3?: Partial<Step3Form>;
}

function CaseSummaryPreview({ state }: { state: WizardState }) {
  const s1 = state.step1 ?? {};
  const s2 = state.step2 ?? {};
  const s3 = state.step3 ?? {};
  const degreeConf = s1.litigationDegree
    ? DEGREE_OPTIONS.find((d) => d.value === s1.litigationDegree)
    : undefined;
  const client = s2.clientId ? MOCK_CLIENTS_REF.find((c) => c._id === s2.clientId) : undefined;
  const lawyer = s3.responsibleLawyerId ? MOCK_LAWYERS.find((l) => l._id === s3.responsibleLawyerId) : undefined;

  return (
    <div className="mt-6 pt-6 border-t border-[#E4E2DC]">
      <p className="text-[10px] uppercase tracking-widest text-neutral-400 mb-3">ملخص القضية</p>
      <div className="bg-neutral-50 rounded-lg p-3 space-y-2 text-xs">
        <div className="flex items-center gap-2">
          <code className="font-mono text-[11px] bg-neutral-200 text-neutral-500 px-2 py-0.5 rounded">MLF-2025-XXX</code>
          <span className="text-neutral-400 text-[10px]">قيد الإنشاء</span>
        </div>
        {degreeConf && <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${degreeConf.badge}`}>{degreeConf.value}</span>}
        {s1.caseSubject && <p className="text-neutral-700 leading-snug">{s1.caseSubject.slice(0, 45)}{s1.caseSubject.length > 45 ? "..." : ""}</p>}
        {client && (
          <div className="flex items-center gap-1.5">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${client.clientType === "company" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>{clientInitials(client)}</div>
            <span className="text-neutral-600 truncate">{client.fullNameAr}</span>
          </div>
        )}
        {lawyer && (
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[9px] font-bold text-[#0F2544]">{lawyerInitials(lawyer)}</div>
            <span className="text-neutral-600">{lawyer.firstName} {lawyer.lastName}</span>
          </div>
        )}
      </div>
      <p className="text-[10px] text-neutral-400 italic mt-2">سيتم توليد رقم الملف تلقائياً</p>
    </div>
  );
}

// ─── LITIGATION DEGREE SELECTOR ────────────────────────────────────────────────

function LitigationDegreeSelector({ value, onChange, error }: { value: LitigationDegree | ""; onChange: (v: LitigationDegree) => void; error?: string; }) {
  return (
    <div>
      <div className="grid grid-cols-4 gap-3">
        {DEGREE_OPTIONS.map((d) => {
          const selected = value === d.value;
          return (
            <button
              key={d.value}
              type="button"
              onClick={() => onChange(d.value)}
              className={`rounded-lg border-2 p-3 text-right transition-all ${selected ? `${d.color} ${d.border}` : "bg-white border-[#E4E2DC] hover:border-neutral-300"}`}
            >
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

// ─── CLIENT COMBOBOX ───────────────────────────────────────────────────────────

function ClientCombobox({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string; }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = MOCK_CLIENTS_REF.find((c) => c._id === value);
  const filtered = MOCK_CLIENTS_REF.filter((c) =>
    c.fullNameAr.includes(search) || (c.companyName ?? "").includes(search)
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full h-10 px-3 rounded-md border text-sm font-[Cairo] outline-none text-right flex items-center justify-between bg-white transition-all ${error ? "border-red-400" : "border-[#E4E2DC] focus:border-[#0F2544]/40"}`}
      >
        {selected ? (
          <div className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${selected.clientType === "company" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
              {clientInitials(selected)}
            </div>
            <span className="text-neutral-800">{selected.fullNameAr}</span>
          </div>
        ) : (
          <span className="text-neutral-400">اختر الموكل...</span>
        )}
        <ChevronLeft className={`w-4 h-4 text-neutral-400 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-11 right-0 left-0 bg-white border border-[#E4E2DC] rounded-lg shadow-xl z-30 overflow-hidden">
          <div className="p-2 border-b border-[#E4E2DC]">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن الموكل..."
              className="w-full h-8 px-2 text-sm font-[Cairo] outline-none border border-[#E4E2DC] rounded-md"
            />
          </div>
          <div className="max-h-48 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="text-xs text-neutral-400 text-center py-4">لا توجد نتائج</p>
            ) : filtered.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => { onChange(c._id); setOpen(false); setSearch(""); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-neutral-50 transition-colors text-right"
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${c.clientType === "company" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
                  {c.clientType === "company" ? <Building2 className="w-3.5 h-3.5" /> : clientInitials(c)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-800 truncate">{c.fullNameAr}</p>
                  <p className="text-xs text-neutral-400">{c.clientType === "company" ? "شركة" : "فرد"} • {c.phone}</p>
                </div>
                {value === c._id && <Check className="w-4 h-4 text-[#1A7F5A]" />}
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="text-xs text-red-600 flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─── MULTI LAWYER SELECT ───────────────────────────────────────────────────────

function MultiLawyerSelect({ value, onChange }: { value: string[]; onChange: (v: string[]) => void; }) {
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };
  const selected = MOCK_LAWYERS.filter((l) => value.includes(l._id));

  return (
    <div>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full h-10 px-3 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none text-right flex items-center justify-between bg-white hover:border-neutral-300 transition-colors"
        >
          <span className={value.length > 0 ? "text-neutral-800" : "text-neutral-400"}>
            {value.length > 0 ? `${value.length} محامٍ مختار` : "اختر المحامين..."}
          </span>
          <ChevronLeft className={`w-4 h-4 text-neutral-400 transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
        {open && (
          <div className="absolute top-11 right-0 left-0 bg-white border border-[#E4E2DC] rounded-lg shadow-xl z-30 py-1">
            {MOCK_LAWYERS.map((l) => {
              const checked = value.includes(l._id);
              return (
                <button key={l._id} type="button" onClick={() => toggle(l._id)} className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-neutral-50 transition-colors text-right">
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${checked ? "bg-[#0F2544] border-[#0F2544]" : "border-neutral-300"}`}>
                    {checked && <Check className="w-3 h-3 text-white" />}
                  </div>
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

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="w-7 h-7 rounded-md bg-[#0F2544]/8 flex items-center justify-center">
        <Icon className="w-4 h-4 text-[#0F2544]" />
      </div>
      <h3 className="text-[13px] font-semibold text-[#0F2544]">{title}</h3>
    </div>
  );
}

// ─── STEP 1 FORM ───────────────────────────────────────────────────────────────

interface Step1Props { onNext: (data: Step1Form) => void; defaultValues?: Partial<Step1Form>; }
function Step1ClassificationForm({ onNext, defaultValues }: Step1Props) {
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: { caseYear: new Date().getFullYear(), ...defaultValues },
  });

  const degree = watch("litigationDegree");
  const subject = watch("caseSubject") ?? "";

  const filteredCourts = degree
    ? MOCK_COURTS.filter((c) => {
        if (degree === "جزئي")   return c.courtType === "جزئي";
        if (degree === "استئناف") return c.courtType === "استئناف";
        if (degree === "نقض")    return c.courtType === "نقض";
        return true;
      })
    : MOCK_COURTS;

  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-6">
      {/* Judicial Authority */}
      <div>
        <SectionHeader icon={Scale} title="الجهة القضائية" />
        <Field label="درجة التقاضي" required error={errors.litigationDegree?.message}>
          <LitigationDegreeSelector
            value={degree ?? ""}
            onChange={(v) => { setValue("litigationDegree", v, { shouldValidate: true }); setValue("courtId", ""); setValue("departmentId", ""); }}
            error={errors.litigationDegree?.message}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <Field label="المحكمة" required error={errors.courtId?.message}>
            <select {...register("courtId")} className={selectCls(errors.courtId?.message)}>
              <option value="">اختر المحكمة...</option>
              {filteredCourts.map((c) => <option key={c._id} value={c._id}>{c.nameAr}</option>)}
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

      {/* Case Details */}
      <div>
        <SectionHeader icon={FileText} title="موضوع وتفاصيل القضية" />
        <div className="space-y-4">
          <Field label="موضوع القضية" required error={errors.caseSubject?.message}>
            <div className="relative">
              <input {...register("caseSubject")} maxLength={200} placeholder="صِف موضوع القضية باختصار — سيظهر في جميع القوائم" className={inputCls(errors.caseSubject?.message)} />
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
            <Field label="تاريخ الرفع / القيد" error={undefined}>
              <input {...register("filingDate")} type="date" className={`${inputCls()} font-mono`} dir="ltr" />
            </Field>
          </div>
          <Field label="وصف القضية" error={undefined}>
            <textarea
              {...register("description")}
              rows={3}
              placeholder="أدخل وصفاً تفصيلياً للقضية، الوقائع، والطلبات..."
              className="w-full px-3 py-2.5 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none resize-none focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10 bg-white"
            />
          </Field>
        </div>
      </div>

      <FormFooter step={1} onBack={() => {}} isSubmitting={false} />
    </form>
  );
}

// ─── STEP 2 FORM ───────────────────────────────────────────────────────────────

interface Step2Props { onNext: (data: Step2Form) => void; onBack: () => void; defaultValues?: Partial<Step2Form>; preSelectedClientId?: string; }
function Step2PartiesForm({ onNext, onBack, defaultValues, preSelectedClientId }: Step2Props) {
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Step2Form>({
    resolver: zodResolver(step2Schema),
    defaultValues: { clientId: preSelectedClientId ?? "", ...defaultValues },
  });

  const clientId = watch("clientId");
  const selectedClient = MOCK_CLIENTS_REF.find((c) => c._id === clientId);

  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-6">
      {/* Client + POA */}
      <div>
        <SectionHeader icon={Users} title="الموكل والتوكيل" />
        <div className="space-y-4">
          {preSelectedClientId && selectedClient ? (
            <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold ${selectedClient.clientType === "company" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
                {clientInitials(selectedClient)}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#0F2544]">{selectedClient.fullNameAr}</p>
                <p className="text-xs text-neutral-500">{selectedClient.clientType === "company" ? "شركة" : "فرد"} • {selectedClient.phone}</p>
              </div>
              <Lock className="w-4 h-4 text-blue-400" />
            </div>
          ) : (
            <Field label="الموكل" required error={errors.clientId?.message}>
              <ClientCombobox value={clientId} onChange={(v) => { setValue("clientId", v, { shouldValidate: true }); setValue("poaId", ""); }} error={errors.clientId?.message} />
            </Field>
          )}

          <Field label="التوكيل المستخدم" hint="يمكنك ربط قضية بتوكيل الموكل الموجود" error={undefined}>
            <select {...register("poaId")} disabled={!clientId} className={`${selectCls()} disabled:opacity-50 disabled:cursor-not-allowed`}>
              <option value="">بدون توكيل</option>
              {MOCK_POAS_REF.map((p) => (
                <option key={p._id} value={p._id}>{p.poaNumber} / {p.poaYear} — {p.poaType === "general" ? "عام" : "خاص"}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {/* Opponent */}
      <div>
        <SectionHeader icon={UserX} title="بيانات الخصم" />
        <div className="bg-neutral-50 rounded-lg p-3 text-xs text-neutral-500 mb-4">
          بيانات الخصم اختيارية — يمكن إضافتها لاحقاً من صفحة تفاصيل القضية
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="اسم الخصم" error={undefined}>
              <input {...register("opponentName")} placeholder="الشخص أو الجهة المدّعى عليها" className={inputCls()} />
            </Field>
            <Field label="محامي الخصم" error={undefined}>
              <input {...register("opponentLawyer")} placeholder="اسم المحامي المقابل إن وُجد" className={inputCls()} />
            </Field>
          </div>
          <Field label="عنوان الخصم" error={undefined}>
            <input {...register("opponentAddress")} placeholder="العنوان الكامل للخصم" className={inputCls()} />
          </Field>
        </div>
      </div>

      <FormFooter step={2} onBack={onBack} isSubmitting={false} />
    </form>
  );
}

// ─── STEP 3 FORM ───────────────────────────────────────────────────────────────

interface Step3Props { onSubmit: (data: Step3Form) => Promise<void>; onBack: () => void; defaultValues?: Partial<Step3Form>; isSubmitting: boolean; }
function Step3StaffForm({ onSubmit, onBack, defaultValues, isSubmitting }: Step3Props) {
  const { handleSubmit, watch, setValue, formState: { errors } } = useForm<Step3Form>({
    resolver: zodResolver(step3Schema),
    defaultValues: { assignedLawyerIds: [], ...defaultValues },
  });

  const responsibleId = watch("responsibleLawyerId") ?? "";
  const assignedIds   = watch("assignedLawyerIds") ?? [];
  const notes         = watch("notes") ?? "";

  const handleResponsibleChange = (id: string) => {
    setValue("responsibleLawyerId", id, { shouldValidate: true });
    if (!assignedIds.includes(id)) {
      setValue("assignedLawyerIds", [...assignedIds, id]);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Staff */}
      <div>
        <SectionHeader icon={UserCheck} title="فريق المحامين" />
        <div className="space-y-4">
          <Field label="المحامي المسؤول" required error={errors.responsibleLawyerId?.message} hint="المحامي الرئيسي المسؤول عن القضية">
            <select
              value={responsibleId}
              onChange={(e) => handleResponsibleChange(e.target.value)}
              className={selectCls(errors.responsibleLawyerId?.message)}
            >
              <option value="">اختر المحامي المسؤول...</option>
              {MOCK_LAWYERS.map((l) => (
                <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>
              ))}
            </select>
          </Field>

          <Field label="المحامون المعيّنون" hint="يمكن تعيين أكثر من محامٍ على نفس القضية" error={undefined}>
            <MultiLawyerSelect value={assignedIds} onChange={(v) => setValue("assignedLawyerIds", v)} />
          </Field>
        </div>
      </div>

      {/* Notes */}
      <div>
        <SectionHeader icon={StickyNote} title="ملاحظات داخلية" />
        <Field label="ملاحظات" error={undefined}>
          <div className="relative">
            <textarea
              value={notes}
              onChange={(e) => setValue("notes", e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="ملاحظات داخلية — لا تظهر للموكل"
              className="w-full px-3 py-2.5 rounded-md border border-[#E4E2DC] text-sm font-[Cairo] outline-none resize-none focus:border-[#0F2544]/40 focus:ring-2 focus:ring-[#0F2544]/10 bg-white pb-7"
            />
            <span className="absolute left-3 bottom-2 text-xs text-neutral-400 font-mono">{notes.length}/1000</span>
          </div>
        </Field>
      </div>

      <FormFooter step={3} onBack={onBack} isSubmitting={isSubmitting} />
    </form>
  );
}

// ─── FORM FOOTER ───────────────────────────────────────────────────────────────

function FormFooter({ step, onBack, isSubmitting }: { step: number; onBack: () => void; isSubmitting: boolean; }) {
  const isLast = step === 3;
  return (
    <div className="flex items-center justify-between pt-5 border-t border-[#E4E2DC] mt-2">
      <div>
        {step > 1 && (
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">
            <ChevronRight className="w-4 h-4" />
            رجوع
          </button>
        )}
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-2 h-9 px-5 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] disabled:opacity-60 transition-colors"
      >
        {isSubmitting ? (
          <><Loader2 className="w-4 h-4 animate-spin" />جاري الإنشاء...</>
        ) : isLast ? (
          <>إنشاء القضية</>
        ) : (
          <>التالي <ChevronLeft className="w-4 h-4" /></>
        )}
      </button>
    </div>
  );
}

// ─── SUCCESS PANEL ─────────────────────────────────────────────────────────────

function CreateSuccessPanel({ fileNumber, onView }: { fileNumber: string; onView: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-[#1A7F5A]/10 flex items-center justify-center mb-5">
        <CheckCircle2 className="w-8 h-8 text-[#1A7F5A]" />
      </div>
      <h2 className="text-xl font-bold text-[#0F2544] mb-2">تم إنشاء القضية بنجاح</h2>
      <p className="text-sm text-neutral-500 mb-4">تم حفظ القضية الجديدة في النظام</p>
      <code className="font-mono text-base bg-neutral-100 text-[#0F2544] px-4 py-2 rounded-lg font-semibold mb-6">{fileNumber}</code>
      <div className="flex items-center gap-3">
        <button onClick={onView} className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] transition-colors">
          عرض القضية
        </button>
        <button onClick={() => window.location.reload()} className="inline-flex items-center gap-2 h-10 px-5 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">
          إنشاء قضية أخرى
        </button>
      </div>
    </div>
  );
}

// ─── SIDEBAR ───────────────────────────────────────────────────────────────────

function Sidebar() {
  const navGroups = [
    { label: "الرئيسية", items: [{ Icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
    {
      label: "إدارة القضايا", items: [
        { Icon: Users,        label: "العملاء",   active: false },
        { Icon: ScrollText,   label: "التوكيلات", active: false },
        { Icon: Briefcase,    label: "القضايا",   active: true  },
        { Icon: CalendarDays, label: "الجلسات",   active: false },
      ],
    },
    {
      label: "التشغيل", items: [
        { Icon: CheckSquare, label: "المهام",   active: false },
        { Icon: Wallet,      label: "المالية",  active: false },
      ],
    },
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
          <div className="flex-1 min-w-0">
            <p className="text-white text-[13px] font-medium">محمد السيد</p>
            <p className="text-white/45 text-[11px]">مدير المكتب</p>
          </div>
          <button className="text-white/40 hover:text-white/70 transition-colors"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>
    </aside>
  );
}

// ─── WIZARD STATE ──────────────────────────────────────────────────────────────

interface WizardSteps {
  step1Data?: Step1Form;
  step2Data?: Step2Form;
  step3Data?: Step3Form;
}

type WizardAction =
  | { type: "STEP1_DONE"; payload: Step1Form }
  | { type: "STEP2_DONE"; payload: Step2Form }
  | { type: "BACK" }
  | { type: "RESET" };

interface WizardFullState extends WizardSteps { currentStep: number; }

function wizardReducer(state: WizardFullState, action: WizardAction): WizardFullState {
  switch (action.type) {
    case "STEP1_DONE": return { ...state, step1Data: action.payload, currentStep: 2 };
    case "STEP2_DONE": return { ...state, step2Data: action.payload, currentStep: 3 };
    case "BACK":       return { ...state, currentStep: Math.max(1, state.currentStep - 1) };
    case "RESET":      return { currentStep: 1 };
    default:           return state;
  }
}

// ─── MAIN PAGE ──────────────────────────────────────────────────────────────────

export default function CaseCreatePage() {
  const [wizard, wDispatch] = useReducer(wizardReducer, { currentStep: 1 });
  const [createdFileNumber, setCreatedFileNumber] = useState<string | null>(null);
  const [dev, setDev] = useState({ hasPreSelectedClient: false, simulateError: false });

  const toast = useToast();
  const [createCase, { isLoading: isSubmitting }] = useCreateCaseMutation(dev.simulateError);

  const preClientId = dev.hasPreSelectedClient ? "cl2" : undefined;

  const handleStep3Submit = async (data: Step3Form) => {
    if (!wizard.step1Data || !wizard.step2Data) return;
    const payload: CreateCaseDto = {
      ...wizard.step1Data, ...wizard.step2Data, ...data,
      caseYear: wizard.step1Data.caseYear,
    };
    try {
      const result = await createCase(payload).unwrap();
      setCreatedFileNumber(result.internalFileNumber);
      toast.success(`تم إنشاء القضية بنجاح — ${result.internalFileNumber}`);
    } catch (err) {
      const msg = (err as { data?: { message?: string } }).data?.message ?? "حدث خطأ غير متوقع. يرجى المحاولة مجدداً.";
      toast.error(`فشل إنشاء القضية — ${msg}`);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]" dir="rtl" lang="ar">
      <Sidebar />

      <div className="flex flex-col flex-1 mr-[260px] h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 shrink-0">
          <nav className="flex items-center gap-1.5 text-[13px] text-neutral-500">
            <span>الرئيسية</span>
            <span className="text-neutral-300">‹</span>
            <span>القضايا</span>
            <span className="text-neutral-300">‹</span>
            <span className="text-[#0F2544] font-medium">إضافة قضية جديدة</span>
          </nav>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors"><Search className="w-4 h-4" /></button>
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B91C1C] rounded-full text-white text-[9px] flex items-center justify-center font-bold">٣</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[11px] font-bold cursor-pointer">مس</div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-8 py-6">
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="text-[22px] font-bold text-[#0F2544]">إضافة قضية جديدة</h1>
            <p className="text-sm text-neutral-500 mt-1">أدخل تفاصيل القضية على ثلاث خطوات</p>
          </div>

          {createdFileNumber ? (
            <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm">
              <CreateSuccessPanel fileNumber={createdFileNumber} onView={() => toast.success(`جاري الانتقال إلى القضية ${createdFileNumber}`)} />
            </div>
          ) : (
            <div className="flex gap-6 items-start">
              {/* LEFT — Step Indicator */}
              <div className="w-72 shrink-0 sticky top-6">
                <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm p-6">
                  <StepIndicator current={wizard.currentStep} />
                  <CaseSummaryPreview state={{ step1: wizard.step1Data, step2: wizard.step2Data, step3: wizard.step3Data }} />
                </div>
              </div>

              {/* RIGHT — Form Card */}
              <div className="flex-1 bg-white border border-[#E4E2DC] rounded-xl shadow-sm p-8 min-w-0">
                {wizard.currentStep === 1 && (
                  <Step1ClassificationForm
                    defaultValues={wizard.step1Data}
                    onNext={(data) => wDispatch({ type: "STEP1_DONE", payload: data })}
                  />
                )}
                {wizard.currentStep === 2 && (
                  <Step2PartiesForm
                    defaultValues={wizard.step2Data}
                    preSelectedClientId={preClientId}
                    onNext={(data) => wDispatch({ type: "STEP2_DONE", payload: data })}
                    onBack={() => wDispatch({ type: "BACK" })}
                  />
                )}
                {wizard.currentStep === 3 && (
                  <Step3StaffForm
                    defaultValues={wizard.step3Data}
                    onSubmit={handleStep3Submit}
                    onBack={() => wDispatch({ type: "BACK" })}
                    isSubmitting={isSubmitting}
                  />
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <ToastContainer toasts={toast.toasts} />

      {/* Dev Controls */}
      <div className="fixed bottom-5 left-5 bg-[#071829] text-white rounded-xl p-3.5 z-[999] min-w-[220px] shadow-2xl" dir="ltr">
        <p className="text-[#C9A84C] text-[10px] uppercase tracking-widest font-semibold mb-3">⚙ Dev Controls</p>
        {(["hasPreSelectedClient", "simulateError"] as const).map((key) => (
          <div key={key} className="flex items-center justify-between mb-2 gap-3">
            <span className="text-white/70 text-[11px]">{{ hasPreSelectedClient: "Pre-selected Client", simulateError: "Simulate Error" }[key]}</span>
            <button
              onClick={() => setDev((d) => ({ ...d, [key]: !d[key] }))}
              className={`w-9 h-5 rounded-full transition-colors relative ${dev[key] ? "bg-[#C9A84C]" : "bg-[#374151]"}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${dev[key] ? "left-0.5 translate-x-4" : "left-0.5"}`} />
            </button>
          </div>
        ))}
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-white/40 text-[10px] mb-1.5">Jump to step</p>
          <div className="flex gap-1">
            {[1, 2, 3].map((s) => (
              <button key={s} onClick={() => { if (s === 2 && !wizard.step1Data) return; if (s === 3 && !wizard.step2Data) return; wDispatch(s === 1 ? { type: "RESET" } : s === 2 ? { type: "STEP1_DONE", payload: wizard.step1Data ?? { litigationDegree: "ابتدائي", courtId: "ct1", caseSubject: "نزاع تجاري تجريبي", caseType: "تجاري" } } : { type: "STEP2_DONE", payload: wizard.step2Data ?? { clientId: "cl1" } }); }} className={`w-7 h-7 rounded text-xs font-medium transition-colors ${wizard.currentStep === s ? "bg-[#C9A84C] text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}>{s}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
