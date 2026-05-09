"use client";

import React, { useState, useReducer, useEffect, useRef, useCallback } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, LogOut, Search, Bell,
  ChevronLeft, ChevronDown, ChevronUp, MessageCircle, Pencil,
  AlertTriangle, RotateCcw, Loader2, X, CheckCircle2, UserPlus,
  AlertCircle,
} from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// ─── TYPES ────────────────────────────────────────────────────────────────────

type WhatsappTemplateType =
  | "session_reminder"
  | "payment_receipt"
  | "payment_reminder"
  | "case_update"
  | "poa_expiry_warning"
  | "welcome_client";

interface IWhatsappTemplate {
  _id: string;
  type: WhatsappTemplateType;
  nameAr: string;
  nameEn: string;
  bodyAr: string;
  variables: string[];
  isEnabled: boolean;
  lastModifiedAt: string;
  exampleValues: Record<string, string>;
}

interface TemplatesUiState {
  selectedTemplateId: string | null;
  isEditOpen: boolean;
  editingTemplateId: string | null;
  templates: IWhatsappTemplate[];
}

type TemplatesAction =
  | { type: "SELECT"; id: string }
  | { type: "OPEN_EDIT"; id: string }
  | { type: "CLOSE_EDIT" }
  | { type: "TOGGLE"; id: string }
  | { type: "UPDATE_BODY"; id: string; bodyAr: string }
  | { type: "SET_TEMPLATES"; templates: IWhatsappTemplate[] };

const editTemplateSchema = z.object({
  bodyAr:    z.string().min(10, "نص الرسالة مطلوب (١٠ أحرف على الأقل)"),
  isEnabled: z.boolean(),
});
type EditTemplateForm = z.infer<typeof editTemplateSchema>;

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const D = (days: number) => new Date(Date.now() + days * 86400000).toISOString();

function renderWhatsappTemplate(bodyAr: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (acc, [key, val]) => acc.replace(new RegExp(`{{${key}}}`, "g"), val),
    bodyAr
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────

const ORIGINAL_TEMPLATES: IWhatsappTemplate[] = [
  {
    _id: "wt1", type: "session_reminder", nameAr: "تذكير الجلسة", nameEn: "Session Reminder",
    bodyAr: "السلام عليكم {{client_name}}،\n\nهذا تذكير بأن لديكم جلسة في *{{court_name}}* يوم *{{session_date}}* الساعة *{{session_time}}*.\n\nالقضية رقم: {{case_number}}\nالمحامي المسؤول: {{lawyer_name}}\n\nللاستفسار تواصل معنا.\n\n— {{firm_name}}",
    variables: ["client_name","court_name","session_date","session_time","case_number","lawyer_name","firm_name"],
    isEnabled: true, lastModifiedAt: D(-30),
    exampleValues: { client_name:"أحمد منصور", court_name:"محكمة القاهرة التجارية", session_date:"الأحد ١٣ أبريل", session_time:"٩:٣٠ صباحاً", case_number:"MLF-2025-047", lawyer_name:"محمد السيد", firm_name:"مكتب الحق للمحاماة" },
  },
  {
    _id: "wt2", type: "payment_receipt", nameAr: "إيصال الدفعة", nameEn: "Payment Receipt",
    bodyAr: "السلام عليكم {{client_name}}،\n\nتم استلام دفعتكم بنجاح:\n\n💰 المبلغ: *{{amount}} ج.م.*\n📋 القضية: {{case_number}}\n📅 التاريخ: {{payment_date}}\n🧾 رقم الإيصال: {{invoice_number}}\n\nشكراً لثقتكم.\n— {{firm_name}}",
    variables: ["client_name","amount","case_number","payment_date","invoice_number","firm_name"],
    isEnabled: true, lastModifiedAt: D(-15),
    exampleValues: { client_name:"شركة النيل للتجارة", amount:"٨٬٠٠٠", case_number:"MLF-2025-047", payment_date:"١٣/٠٤/٢٠٢٥", invoice_number:"INV-2025-0041", firm_name:"مكتب الحق للمحاماة" },
  },
  {
    _id: "wt3", type: "payment_reminder", nameAr: "تذكير الدفعة المستحقة", nameEn: "Payment Reminder",
    bodyAr: "السلام عليكم {{client_name}}،\n\nنودّ تذكيركم بوجود رصيد مستحق:\n\n💳 المبلغ المستحق: *{{outstanding_amount}} ج.م.*\n📋 القضية: {{case_number}}\n\nيرجى التواصل معنا لترتيب السداد.\n— {{firm_name}}",
    variables: ["client_name","outstanding_amount","case_number","firm_name"],
    isEnabled: false, lastModifiedAt: D(-60),
    exampleValues: { client_name:"خالد إبراهيم ناصر", outstanding_amount:"٤٬٥٠٠", case_number:"MLF-2025-061", firm_name:"مكتب الحق للمحاماة" },
  },
  {
    _id: "wt4", type: "case_update", nameAr: "تحديث القضية", nameEn: "Case Update",
    bodyAr: "السلام عليكم {{client_name}}،\n\nتحديث على قضيتكم رقم *{{case_number}}*:\n\n📌 {{update_message}}\n\nللاستفسار تواصلوا معنا.\n— {{firm_name}}",
    variables: ["client_name","case_number","update_message","firm_name"],
    isEnabled: true, lastModifiedAt: D(-7),
    exampleValues: { client_name:"شركة النيل للتجارة", case_number:"MLF-2025-047", update_message:"تم تجديد موعد الجلسة القادمة ليوم الأحد ٢٠ أبريل ٢٠٢٥", firm_name:"مكتب الحق للمحاماة" },
  },
  {
    _id: "wt5", type: "poa_expiry_warning", nameAr: "تحذير انتهاء التوكيل", nameEn: "POA Expiry Warning",
    bodyAr: "السلام عليكم {{client_name}}،\n\n⚠️ تنبيه: توكيلكم رقم *{{poa_number}}* ينتهي بتاريخ *{{expiry_date}}*.\n\nيرجى التواصل معنا لتجديد التوكيل في أقرب وقت.\n— {{firm_name}}",
    variables: ["client_name","poa_number","expiry_date","firm_name"],
    isEnabled: true, lastModifiedAt: D(-45),
    exampleValues: { client_name:"أحمد منصور كمال", poa_number:"ت/١١٠٢", expiry_date:"٢٨/٠٤/٢٠٢٥", firm_name:"مكتب الحق للمحاماة" },
  },
  {
    _id: "wt6", type: "welcome_client", nameAr: "رسالة ترحيب", nameEn: "Welcome Client",
    bodyAr: "السلام عليكم {{client_name}}،\n\nأهلاً بكم في *{{firm_name}}*.\n\nتم تسجيل ملفكم لدينا وسيتولى الأستاذ *{{lawyer_name}}* متابعة قضيتكم.\n\nيمكنكم التواصل معنا في أي وقت.\n— {{firm_name}}",
    variables: ["client_name","firm_name","lawyer_name"],
    isEnabled: false, lastModifiedAt: D(-90),
    exampleValues: { client_name:"سارة علي محمود", firm_name:"مكتب الحق للمحاماة", lawyer_name:"نورا أحمد" },
  },
];

// Variable descriptions
const VAR_DESCRIPTIONS: Record<string, string> = {
  client_name:      "اسم الموكل",
  court_name:       "اسم المحكمة",
  session_date:     "تاريخ الجلسة",
  session_time:     "وقت الجلسة",
  case_number:      "رقم القضية",
  lawyer_name:      "اسم المحامي المسؤول",
  firm_name:        "اسم المكتب",
  amount:           "مبلغ الدفعة",
  payment_date:     "تاريخ الدفعة",
  invoice_number:   "رقم الإيصال",
  outstanding_amount:"المبلغ المستحق",
  update_message:   "رسالة التحديث",
  poa_number:       "رقم التوكيل",
  expiry_date:      "تاريخ الانتهاء",
};

// ─── TYPE CONFIGS ─────────────────────────────────────────────────────────────

function getTypeConfig(type: WhatsappTemplateType): { iconBg: string; iconColor: string; Icon: React.ElementType } {
  const map: Record<WhatsappTemplateType, { iconBg: string; iconColor: string; Icon: React.ElementType }> = {
    session_reminder:   { iconBg: "bg-blue-100",    iconColor: "text-blue-600",   Icon: CalendarDays  },
    payment_receipt:    { iconBg: "bg-green-100",   iconColor: "text-green-600",  Icon: CheckCircle2  },
    payment_reminder:   { iconBg: "bg-amber-100",   iconColor: "text-amber-600",  Icon: Wallet        },
    case_update:        { iconBg: "bg-[#0F2544]/10",iconColor: "text-[#0F2544]",  Icon: Briefcase     },
    poa_expiry_warning: { iconBg: "bg-orange-100",  iconColor: "text-orange-600", Icon: ScrollText    },
    welcome_client:     { iconBg: "bg-purple-100",  iconColor: "text-purple-600", Icon: UserPlus      },
  };
  return map[type];
}

// ─── REDUCER ──────────────────────────────────────────────────────────────────

function reducer(state: TemplatesUiState, action: TemplatesAction): TemplatesUiState {
  switch (action.type) {
    case "SET_TEMPLATES":    return { ...state, templates: action.templates };
    case "SELECT":           return { ...state, selectedTemplateId: action.id };
    case "OPEN_EDIT":        return { ...state, isEditOpen: true, editingTemplateId: action.id };
    case "CLOSE_EDIT":       return { ...state, isEditOpen: false, editingTemplateId: null };
    case "TOGGLE":           return { ...state, templates: state.templates.map(t => t._id === action.id ? { ...t, isEnabled: !t.isEnabled } : t) };
    case "UPDATE_BODY":      return { ...state, templates: state.templates.map(t => t._id === action.id ? { ...t, bodyAr: action.bodyAr } : t) };
    default:                 return state;
  }
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

interface ToastMsg { id: string; type: "success" | "error" | "info"; title: string; desc?: string; }

function useToast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const add = (t: Omit<ToastMsg, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(p => [...p, { ...t, id }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), t.type === "error" ? 6000 : 4000);
  };
  return {
    toasts,
    toast: {
      success: (title: string, desc?: string) => add({ type: "success", title, desc }),
      error:   (title: string, desc?: string) => add({ type: "error",   title, desc }),
      info:    (title: string, desc?: string) => add({ type: "info",    title, desc }),
    },
  };
}

function ToastContainer({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="fixed bottom-6 left-6 z-[9999] flex flex-col gap-2 w-72" dir="rtl">
      {toasts.map(t => (
        <div key={t.id} className={`rounded-xl px-4 py-3 shadow-lg text-white text-sm animate-slideUp ${t.type==="success"?"bg-[#1A7F5A]":t.type==="error"?"bg-[#B91C1C]":"bg-[#1D4ED8]"}`}>
          <div className="font-semibold">{t.title}</div>
          {t.desc && <div className="text-white/80 text-xs mt-0.5">{t.desc}</div>}
        </div>
      ))}
    </div>
  );
}

// ─── WHATSAPP PHONE MOCKUP ────────────────────────────────────────────────────

interface PhoneMockupProps { bodyAr: string; exampleValues: Record<string, string>; compact?: boolean; }

function WhatsappPhoneMockup({ bodyAr, exampleValues, compact = false }: PhoneMockupProps) {
  const rendered = renderWhatsappTemplate(bodyAr, exampleValues);

  // Parse bold (*text*) and line breaks
  function parseBody(text: string): React.ReactNode[] {
    const parts = text.split(/(\*[^*]+\*|\n)/g);
    return parts.map((p, i) => {
      if (p === "\n") return <br key={i} />;
      if (p.startsWith("*") && p.endsWith("*")) return <strong key={i}>{p.slice(1,-1)}</strong>;
      return <span key={i}>{p}</span>;
    });
  }

  return (
    <div className={`mx-auto ${compact ? "max-w-[240px]" : "max-w-[300px]"}`}>
      {/* Phone header */}
      <div className="bg-[#128C7E] rounded-t-xl px-4 py-2 flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
          <span className="text-white text-xs font-bold">م</span>
        </div>
        <div>
          <p className={`text-white font-medium ${compact ? "text-[10px]" : "text-xs"}`}>مكتب الحق للمحاماة</p>
          <p className="text-white/70 text-[9px]">Online</p>
        </div>
      </div>
      {/* Chat area */}
      <div
        className={`rounded-b-xl ${compact ? "p-3 min-h-[120px]" : "p-4 min-h-[180px]"}`}
        style={{ background: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23d4c9b0' fill-opacity='0.3'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\") #ECE5DD" }}
      >
        <div className={`bg-white rounded-xl rounded-tr-sm shadow-sm inline-block ${compact ? "p-2 max-w-[200px]" : "p-3 max-w-[250px]"}`}>
          <p className={`text-neutral-800 leading-relaxed ${compact ? "text-[10px]" : "text-xs"}`} dir="rtl">
            {parseBody(rendered)}
          </p>
          <div className="flex items-center justify-end gap-1 mt-1">
            <span className="text-[9px] text-neutral-400">١٠:٣٠ ص</span>
            <span className="text-[9px] text-blue-500">✓✓</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── TEMPLATE LIST ITEM ───────────────────────────────────────────────────────

interface ListItemProps {
  template: IWhatsappTemplate;
  isSelected: boolean;
  whatsappEnabled: boolean;
  onClick: () => void;
  onToggle: () => void;
  onEdit: () => void;
}

function TemplateListItem({ template, isSelected, whatsappEnabled, onClick, onToggle, onEdit }: ListItemProps) {
  const cfg = getTypeConfig(template.type);
  const preview = template.bodyAr.replace(/{{[^}]+}}/g, "…").replace(/\n/g," ").slice(0, 55);

  return (
    <div
      onClick={onClick}
      className={`group relative px-4 py-4 cursor-pointer flex items-start gap-3 transition-colors
        ${isSelected ? "bg-[#0F2544]/5 border-r-[3px] border-r-[#0F2544]" : "hover:bg-neutral-50/80 border-r-[3px] border-r-transparent"}`}
    >
      {/* Type icon */}
      <div className={`w-10 h-10 rounded-full ${cfg.iconBg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
        <cfg.Icon className={`w-5 h-5 ${cfg.iconColor}`} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-medium text-neutral-800 leading-snug">{template.nameAr}</span>
          <div className="flex items-center gap-1.5 flex-shrink-0" onClick={e => e.stopPropagation()}>
            {/* Toggle */}
            <button
              onClick={onToggle}
              disabled={!whatsappEnabled}
              className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${template.isEnabled ? "bg-[#1A7F5A]" : "bg-neutral-200"}`}
              title={!whatsappEnabled ? "يتطلب تفعيل واتساب" : ""}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${template.isEnabled ? "right-0.5" : "left-0.5"}`} style={{ left: template.isEnabled ? "calc(100% - 18px)" : "2px" }} />
            </button>
            {/* Edit */}
            <button
              onClick={e => { e.stopPropagation(); onEdit(); }}
              className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-md flex items-center justify-center hover:bg-neutral-200 text-neutral-500 transition-all"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className="text-xs text-neutral-400 mt-0.5 truncate leading-relaxed">{preview}</p>
        <div className="flex gap-1 mt-1.5 flex-wrap">
          {template.variables.slice(0,4).map(v => (
            <span key={v} className="text-[10px] bg-[#0F2544]/8 text-[#0F2544]/70 px-1.5 py-0.5 rounded font-mono border border-[#0F2544]/10">
              {v}
            </span>
          ))}
          {template.variables.length > 4 && (
            <span className="text-[10px] text-neutral-400">+{template.variables.length - 4}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── VARIABLES SECTION ────────────────────────────────────────────────────────

interface VarsSectionProps {
  template: IWhatsappTemplate;
  exampleValues: Record<string, string>;
  onExampleChange: (key: string, val: string) => void;
  onReset: () => void;
}

function VariablesSection({ template, exampleValues, onExampleChange, onReset }: VarsSectionProps) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-[#0F2544]">المتغيرات المستخدمة في القالب</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {template.variables.map(v => (
            <div key={v} className="bg-neutral-50 rounded-lg p-2.5 border border-[#E4E2DC]">
              <code className="text-[10px] font-mono text-[#0F2544] font-semibold bg-[#0F2544]/8 px-1.5 py-0.5 rounded">{`{{${v}}}`}</code>
              <p className="text-[10px] text-neutral-400 mt-1">{VAR_DESCRIPTIONS[v] ?? v}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[#E4E2DC] pt-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">قيم تجريبية للمعاينة</p>
          <button onClick={onReset} className="flex items-center gap-1 text-xs text-neutral-500 hover:text-[#0F2544] transition-colors">
            <RotateCcw className="w-3 h-3" />
            استعادة الافتراضية
          </button>
        </div>
        <div className="space-y-2">
          {template.variables.map(v => (
            <div key={v} className="flex items-center gap-2">
              <code className="text-[10px] font-mono text-neutral-500 w-28 flex-shrink-0 truncate">{v}</code>
              <input
                value={exampleValues[v] ?? ""}
                onChange={e => onExampleChange(v, e.target.value)}
                className="flex-1 h-8 px-2 text-xs rounded-md border border-[#E4E2DC] focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
                dir="rtl"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── SEND TEST SECTION ────────────────────────────────────────────────────────

function SendTestSection({ whatsappEnabled, toast }: { whatsappEnabled: boolean; toast: { success:(t:string,d?:string)=>void; error:(t:string,d?:string)=>void } }) {
  const [phone, setPhone] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSend = () => {
    if (!phone.match(/^\+20[0-9]{10}$/)) { toast.error("رقم هاتف غير صالح", "مثال: +201012345678"); return; }
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      toast.success(`تم إرسال الرسالة التجريبية`, `إلى ${phone}`);
      setPhone("");
    }, 1500);
  };

  return (
    <div>
      <p className="text-sm font-semibold text-[#0F2544] mb-3">إرسال رسالة تجريبية</p>
      <div className="flex gap-2">
        <input
          value={phone}
          onChange={e => setPhone(e.target.value)}
          dir="ltr"
          placeholder="+201xxxxxxxxx"
          disabled={!whatsappEnabled}
          className="flex-1 h-10 px-3 rounded-md border border-[#E4E2DC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <button
          onClick={handleSend}
          disabled={isSending || !whatsappEnabled || !phone}
          title={!whatsappEnabled ? "يتطلب تفعيل واتساب" : ""}
          className="flex items-center gap-2 h-10 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
        >
          {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
          <span className="text-xs">إرسال تجريبي</span>
        </button>
      </div>
      <p className="text-xs text-neutral-400 mt-2">سيتم إرسال الرسالة التجريبية بالقيم الافتراضية</p>
    </div>
  );
}

// ─── EDIT DIALOG ──────────────────────────────────────────────────────────────

interface EditDialogProps {
  template: IWhatsappTemplate;
  isOpen: boolean;
  simulateSaveError: boolean;
  onClose: () => void;
  onSave: (id: string, bodyAr: string, isEnabled: boolean) => void;
}

function EditTemplateDialog({ template, isOpen, simulateSaveError, onClose, onSave }: EditDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restoreConfirm, setRestoreConfirm] = useState(false);
  const [dirtyClose, setDirtyClose] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toasts, toast } = useToast();

  const { register, handleSubmit, watch, setValue, formState: { errors, isDirty }, reset } = useForm<EditTemplateForm>({
    resolver: zodResolver(editTemplateSchema),
    defaultValues: { bodyAr: template.bodyAr, isEnabled: template.isEnabled },
  });

  useEffect(() => {
    reset({ bodyAr: template.bodyAr, isEnabled: template.isEnabled });
    setRestoreConfirm(false);
    setPreviewOpen(false);
  }, [template._id, isOpen]);

  const bodyAr    = watch("bodyAr") ?? "";
  const isEnabled = watch("isEnabled") ?? false;

  const insertVariable = (v: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? bodyAr.length;
    const end   = el.selectionEnd   ?? bodyAr.length;
    const newVal = bodyAr.slice(0, start) + `{{${v}}}` + bodyAr.slice(end);
    setValue("bodyAr", newVal, { shouldDirty: true });
    setTimeout(() => { el.focus(); el.setSelectionRange(start + v.length + 4, start + v.length + 4); }, 10);
  };

  const handleClose = () => {
    if (isDirty) { setDirtyClose(true); return; }
    onClose();
  };

  const onSubmit = (data: EditTemplateForm) => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      if (simulateSaveError) { toast.error("فشل الحفظ", "حدث خطأ في الخادم."); return; }
      onSave(template._id, data.bodyAr, data.isEnabled);
      toast.success("تم حفظ التعديلات");
      onClose();
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E2DC] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-[#0F2544]" />
            <h3 className="text-[15px] font-bold text-[#0F2544]">تعديل قالب: <span className="text-[#C9A84C]">{template.nameAr}</span></h3>
          </div>
          <button onClick={handleClose} className="text-neutral-400 hover:text-neutral-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-5">

            {/* Section 1 — body */}
            <div>
              <p className="text-sm font-semibold text-[#0F2544] mb-3">نص الرسالة بالعربية</p>

              {/* Info note */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                <p className="text-xs text-blue-700 mb-2">استخدم <code className="font-mono bg-blue-100 px-1 rounded">{"{{variable_name}}"}</code> لإدراج متغيرات تلقائية. انقر على متغير لإدراجه:</p>
                <div className="flex gap-1.5 flex-wrap">
                  {template.variables.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="font-mono text-[10px] bg-white border border-blue-200 hover:border-[#0F2544] text-[#0F2544] px-2 py-1 rounded transition-colors"
                    >
                      {`{{${v}}}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <textarea
                  {...register("bodyAr")}
                  ref={(el) => {
                    textareaRef.current = el;
                    (register("bodyAr") as { ref: (el: HTMLTextAreaElement | null) => void }).ref(el);
                  }}
                  rows={8}
                  dir="rtl"
                  className="w-full px-3 py-2.5 rounded-md border border-[#E4E2DC] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 resize-none font-[Cairo]"
                />
                <div className="absolute bottom-2 left-2 text-[10px] text-neutral-300 font-mono">
                  {bodyAr.length} / ٥٠٠
                </div>
              </div>
              {errors.bodyAr && (
                <div className="flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 text-red-500" />
                  <p className="text-xs text-red-600">{errors.bodyAr.message}</p>
                </div>
              )}

              {/* Live preview toggle */}
              <button
                type="button"
                onClick={() => setPreviewOpen(!previewOpen)}
                className="flex items-center gap-1.5 mt-2 text-xs text-neutral-500 hover:text-[#0F2544] transition-colors"
              >
                {previewOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                معاينة مباشرة
              </button>
              {previewOpen && (
                <div className="mt-3 bg-neutral-50 rounded-xl p-4 overflow-hidden">
                  <WhatsappPhoneMockup bodyAr={bodyAr} exampleValues={template.exampleValues} compact />
                </div>
              )}
            </div>

            {/* Section 2 — status */}
            <div className="border-t border-[#E4E2DC] pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-neutral-800">حالة القالب</p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {isEnabled ? "القالب مفعّل — سيتم الإرسال تلقائياً" : "القالب موقوف — لن يُرسَل تلقائياً"}
                  </p>
                  {!isEnabled && isDirty && (
                    <p className="text-xs text-amber-600 mt-1">سيتوقف إرسال رسائل {template.nameAr} تلقائياً</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setValue("isEnabled", !isEnabled, { shouldDirty: true })}
                  className={`relative w-10 h-5 rounded-full transition-colors ${isEnabled ? "bg-[#1A7F5A]" : "bg-neutral-200"}`}
                >
                  <div className="w-4 h-4 bg-white rounded-full absolute top-0.5 shadow transition-all" style={{ left: isEnabled ? "calc(100% - 18px)" : "2px" }} />
                </button>
              </div>
            </div>

            {/* Section 3 — restore */}
            <div className="border-t border-[#E4E2DC] pt-4">
              <p className="text-sm text-neutral-500 mb-2">هل تريد استعادة النص الأصلي للقالب؟</p>
              {!restoreConfirm ? (
                <button type="button" onClick={() => setRestoreConfirm(true)} className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-[#0F2544] transition-colors">
                  <RotateCcw className="w-3.5 h-3.5" />
                  استعادة النص الأصلي
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">هل أنت متأكد؟ ستفقد تعديلاتك الحالية.</p>
                  <button type="button" onClick={() => { setValue("bodyAr", ORIGINAL_TEMPLATES.find(t=>t._id===template._id)?.bodyAr ?? template.bodyAr, { shouldDirty: false }); setRestoreConfirm(false); }} className="text-xs font-medium text-amber-700 hover:text-amber-900 transition-colors">تأكيد</button>
                  <button type="button" onClick={() => setRestoreConfirm(false)} className="text-xs text-neutral-500 hover:text-neutral-700 transition-colors">إلغاء</button>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E4E2DC] flex items-center justify-between bg-neutral-50/50 flex-shrink-0">
            <div className="flex items-center gap-2">
              {isDirty && <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="تعديلات غير محفوظة" />}
              {isDirty && <span className="text-xs text-amber-600">تعديلات غير محفوظة</span>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleClose} className="h-9 px-4 rounded-md text-neutral-600 text-sm hover:bg-neutral-100 transition-colors">إلغاء</button>
              <button type="submit" disabled={isSaving} className="flex items-center gap-2 h-9 px-4 rounded-md bg-[#0F2544] text-white text-sm font-medium hover:bg-[#071829] disabled:opacity-50 transition-colors">
                {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحفظ...</> : "حفظ التعديلات"}
              </button>
            </div>
          </div>
        </form>

        {/* Dirty close guard */}
        {dirtyClose && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-2xl z-10">
            <div className="bg-white rounded-xl shadow-2xl p-6 max-w-xs mx-4 text-center" dir="rtl">
              <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
              <p className="text-sm font-semibold text-neutral-800 mb-1">تعديلات غير محفوظة</p>
              <p className="text-xs text-neutral-500 mb-4">هل تريد إغلاق النافذة وفقدان التعديلات؟</p>
              <div className="flex gap-2 justify-center">
                <button onClick={() => { setDirtyClose(false); onClose(); }} className="h-8 px-3 rounded-md bg-red-600 text-white text-xs hover:bg-red-700 transition-colors">إغلاق بدون حفظ</button>
                <button onClick={() => setDirtyClose(false)} className="h-8 px-3 rounded-md bg-[#0F2544] text-white text-xs hover:bg-[#071829] transition-colors">متابعة التعديل</button>
              </div>
            </div>
          </div>
        )}

        <ToastContainer toasts={toasts} />
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────

function Sidebar() {
  return (
    <div className="fixed right-0 top-0 h-screen w-[260px] bg-[#0F2544] flex flex-col z-30">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#C9A84C]/20 flex items-center justify-center">
            <ScaleIcon className="w-5 h-5 text-[#C9A84C]" />
          </div>
          <div>
            <div className="text-white font-bold text-sm">مكتب الحق للمحاماة</div>
            <div className="text-white/50 text-xs">Al-Haq Law</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {[
          { label: "الرئيسية",      items: [{ Icon: LayoutDashboard, label: "لوحة التحكم", active: false }] },
          { label: "إدارة القضايا", items: [
            { Icon: Users,        label: "العملاء",    active: false },
            { Icon: ScrollText,   label: "التوكيلات",  active: false },
            { Icon: Briefcase,    label: "القضايا",    active: false },
            { Icon: CalendarDays, label: "الجلسات",    active: false },
          ]},
          { label: "التشغيل",       items: [
            { Icon: CheckSquare, label: "المهام",    active: false },
            { Icon: Wallet,      label: "المالية",   active: false },
          ]},
          { label: "الإعدادات",     items: [{ Icon: Settings2, label: "إعدادات المكتب", active: true }] },
        ].map(g => (
          <div key={g.label}>
            <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-3 mb-1">{g.label}</p>
            {g.items.map(item => (
              <button key={item.label} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-right ${item.active ? "bg-white/10 text-[#C9A84C]" : "text-white/60 hover:text-white hover:bg-white/5"}`}>
                <item.Icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="px-4 py-4 border-t border-white/10 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#C9A84C]/30 flex items-center justify-center flex-shrink-0">
          <span className="text-[#C9A84C] text-xs font-bold">م</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-white text-xs font-semibold truncate">محمد السيد</div>
          <div className="text-white/40 text-[10px]">مدير المكتب</div>
        </div>
        <button className="text-white/30 hover:text-white/70 transition-colors">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ScaleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 16 L8 16" /><path d="M12 3 L12 16" /><path d="M5 7 L19 7" />
      <circle cx="5" cy="10" r="3" /><circle cx="19" cy="10" r="3" />
      <path d="M12 3 L3 7" /><path d="M12 3 L21 7" />
    </svg>
  );
}

// also for Wallet icon workaround
function WalletIcon({ className }: { className?: string }) {
  return <Wallet className={className} />;
}

// ─── TOP BAR ──────────────────────────────────────────────────────────────────

function TopBar() {
  return (
    <div className="fixed top-0 left-0 right-[260px] h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-6 z-20">
      <div className="flex items-center gap-1 text-sm text-neutral-500">
        <span className="text-[#0F2544] font-medium">قوالب واتساب</span>
        <ChevronLeft className="w-4 h-4 rtl:scale-x-[-1]" />
        <span>إعدادات المكتب</span>
        <ChevronLeft className="w-4 h-4 rtl:scale-x-[-1]" />
        <span>الرئيسية</span>
      </div>
      <div className="flex items-center gap-3">
        <button className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-500 transition-colors">
          <Search className="w-4 h-4" />
        </button>
        <button className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-neutral-100 text-neutral-500 transition-colors">
          <Bell className="w-4 h-4" />
        </button>
        <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center cursor-pointer">
          <span className="text-[#0F2544] text-xs font-bold">م</span>
        </div>
      </div>
    </div>
  );
}

// ─── DEV CONTROLS ─────────────────────────────────────────────────────────────

interface DevState {
  simulateLoading: boolean;
  whatsappEnabled: boolean;
  simulateSaveError: boolean;
}

function DevControls({ state, onToggle }: { state: DevState; onToggle: (k: keyof DevState) => void }) {
  const [open, setOpen] = useState(false);
  const labels: Record<keyof DevState, string> = {
    simulateLoading:  "Loading State",
    whatsappEnabled:  "WhatsApp Enabled",
    simulateSaveError:"Simulate Save Error",
  };
  return (
    <div className="fixed bottom-6 right-6 z-50" dir="ltr">
      <button onClick={() => setOpen(!open)} className="bg-[#0F2544] text-white text-xs px-3 py-1.5 rounded-full shadow-lg hover:bg-[#071829] transition-colors">
        ⚙ Dev Controls
      </button>
      {open && (
        <div className="absolute bottom-9 right-0 bg-white border border-[#E4E2DC] rounded-xl shadow-xl p-4 w-56 space-y-2">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Simulation</p>
          {(Object.keys(state) as (keyof DevState)[]).map(k => (
            <label key={k} className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-neutral-600">{labels[k]}</span>
              <button onClick={() => onToggle(k)} className={`w-8 h-4 rounded-full transition-colors relative ${state[k] ? "bg-[#0F2544]" : "bg-neutral-200"}`}>
                <div className="w-3 h-3 bg-white rounded-full absolute top-0.5 transition-all shadow" style={{ left: state[k] ? "calc(100% - 14px)" : "2px" }} />
              </button>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function ListSkeleton() {
  return (
    <div className="divide-y divide-[#E4E2DC]">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="px-4 py-4 flex items-start gap-3 animate-pulse">
          <div className="w-10 h-10 rounded-full bg-neutral-100 flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 bg-neutral-100 rounded w-2/3" />
            <div className="h-3 bg-neutral-100 rounded w-full" />
            <div className="flex gap-1">
              <div className="h-4 w-16 bg-neutral-100 rounded" />
              <div className="h-4 w-12 bg-neutral-100 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PreviewSkeleton() {
  return (
    <div className="p-6 space-y-4 animate-pulse">
      <div className="h-6 bg-neutral-100 rounded w-1/2" />
      <div className="h-48 bg-neutral-100 rounded-xl" />
      <div className="h-4 bg-neutral-100 rounded w-1/3" />
      <div className="grid grid-cols-2 gap-2">
        {[1,2,3,4].map(i => <div key={i} className="h-16 bg-neutral-100 rounded-lg" />)}
      </div>
    </div>
  );
}

// ─── PAGE ─────────────────────────────────────────────────────────────────────

export default function WhatsappTemplatesPage() {
  const [devState, setDevState] = useState<DevState>({
    simulateLoading: false,
    whatsappEnabled: true,
    simulateSaveError: false,
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (devState.simulateLoading) { setIsLoading(true); return; }
    const t = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(t);
  }, [devState.simulateLoading]);

  const [uiState, dispatch] = useReducer(reducer, {
    selectedTemplateId: "wt1",
    isEditOpen: false,
    editingTemplateId: null,
    templates: ORIGINAL_TEMPLATES,
  });

  const { toasts, toast } = useToast();

  const toggleDev = (k: keyof DevState) => setDevState(p => ({ ...p, [k]: !p[k] }));

  const selectedTemplate   = uiState.templates.find(t => t._id === uiState.selectedTemplateId);
  const editingTemplate    = uiState.templates.find(t => t._id === uiState.editingTemplateId);
  const enabledCount       = uiState.templates.filter(t => t.isEnabled).length;

  // Per-template live example values
  const [exampleOverrides, setExampleOverrides] = useState<Record<string, Record<string, string>>>({});

  const getExampleValues = (template: IWhatsappTemplate) => ({
    ...template.exampleValues,
    ...(exampleOverrides[template._id] ?? {}),
  });

  const handleExampleChange = (templateId: string, key: string, val: string) => {
    setExampleOverrides(p => ({ ...p, [templateId]: { ...(p[templateId] ?? {}), [key]: val } }));
  };

  const handleResetExamples = (template: IWhatsappTemplate) => {
    setExampleOverrides(p => ({ ...p, [template._id]: {} }));
  };

  const handleToggle = (id: string) => {
    const tpl = uiState.templates.find(t => t._id === id);
    if (!tpl) return;
    dispatch({ type: "TOGGLE", id });
    const next = !tpl.isEnabled;
    toast.success(next ? `تم تفعيل "${tpl.nameAr}"` : `تم إيقاف "${tpl.nameAr}"`);
  };

  const handleSave = (id: string, bodyAr: string, isEnabled: boolean) => {
    dispatch({ type: "UPDATE_BODY", id, bodyAr });
    if (isEnabled !== uiState.templates.find(t => t._id === id)?.isEnabled) {
      dispatch({ type: "TOGGLE", id });
    }
    toast.success("تم حفظ تعديلات القالب بنجاح");
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4]" dir="rtl" style={{ fontFamily: "'Cairo', 'Noto Sans Arabic', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&display=swap');
        @keyframes slideUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .animate-slideUp { animation: slideUp 0.25s ease; }
        .bg-\\[\\#0F2544\\]\\/8 { background-color: rgba(15,37,68,0.08); }
      `}</style>

      <Sidebar />
      <TopBar />

      <div className="mr-[260px] mt-14 px-8 py-6">
        {/* Page header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-[#0F2544]">قوالب رسائل واتساب</h1>
            <p className="text-sm text-neutral-500 mt-1">إدارة الرسائل التلقائية المرسلة للموكلين عبر واتساب</p>
          </div>
        </div>

        {/* Prerequisite banner */}
        {!devState.whatsappEnabled && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">واتساب غير مفعّل في إعدادات المكتب</p>
              <p className="text-sm text-amber-700 mt-0.5">يجب تفعيل واتساب أولاً لتتمكن من إرسال هذه القوالب.</p>
              <button className="text-[#C9A84C] text-sm font-medium mt-1 hover:underline transition-all">
                الذهاب لإعدادات المكتب ←
              </button>
            </div>
          </div>
        )}

        {/* Two-column layout */}
        <div className="grid grid-cols-5 gap-6">

          {/* LEFT — Template list */}
          <div className="col-span-2 bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden self-start">
            {/* List header */}
            <div className="px-4 py-3 border-b border-[#E4E2DC] bg-neutral-50 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0F2544]">
                {uiState.templates.length} قوالب
              </span>
              <span className="text-xs font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                {enabledCount} مفعّلة
              </span>
            </div>

            {isLoading ? (
              <ListSkeleton />
            ) : (
              <div className="divide-y divide-[#E4E2DC]">
                {uiState.templates.map(t => (
                  <TemplateListItem
                    key={t._id}
                    template={t}
                    isSelected={uiState.selectedTemplateId === t._id}
                    whatsappEnabled={devState.whatsappEnabled}
                    onClick={() => dispatch({ type: "SELECT", id: t._id })}
                    onToggle={() => handleToggle(t._id)}
                    onEdit={() => dispatch({ type: "OPEN_EDIT", id: t._id })}
                  />
                ))}
              </div>
            )}
          </div>

          {/* RIGHT — Preview panel */}
          <div className="col-span-3 bg-white rounded-xl border border-[#E4E2DC] shadow-sm overflow-hidden self-start">
            {isLoading ? (
              <PreviewSkeleton />
            ) : !selectedTemplate ? (
              <div className="flex flex-col items-center justify-center py-24">
                <MessageCircle className="w-16 h-16 text-neutral-200 mb-3" />
                <p className="text-sm text-neutral-400">اختر قالباً لمعاينته</p>
              </div>
            ) : (
              <>
                {/* Panel header */}
                <div className="px-5 py-4 border-b border-[#E4E2DC] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const cfg = getTypeConfig(selectedTemplate.type);
                      return (
                        <div className={`w-8 h-8 rounded-lg ${cfg.iconBg} flex items-center justify-center`}>
                          <cfg.Icon className={`w-4 h-4 ${cfg.iconColor}`} />
                        </div>
                      );
                    })()}
                    <div>
                      <p className="text-base font-bold text-[#0F2544]">{selectedTemplate.nameAr}</p>
                      <p className="text-[10px] text-neutral-400 font-mono">{selectedTemplate.nameEn}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${selectedTemplate.isEnabled ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-500"}`}>
                      {selectedTemplate.isEnabled ? "مفعّل" : "موقوف"}
                    </span>
                    <button
                      onClick={() => dispatch({ type: "OPEN_EDIT", id: selectedTemplate._id })}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#0F2544] text-[#0F2544] text-xs font-medium hover:bg-[#0F2544]/5 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      تعديل القالب
                    </button>
                  </div>
                </div>

                {/* Phone mockup */}
                <div className="p-6 border-b border-[#E4E2DC] bg-neutral-50/30">
                  <WhatsappPhoneMockup
                    bodyAr={selectedTemplate.bodyAr}
                    exampleValues={getExampleValues(selectedTemplate)}
                  />
                </div>

                {/* Variables + example values */}
                <div className="p-5 border-b border-[#E4E2DC]">
                  <VariablesSection
                    template={selectedTemplate}
                    exampleValues={getExampleValues(selectedTemplate)}
                    onExampleChange={(k, v) => handleExampleChange(selectedTemplate._id, k, v)}
                    onReset={() => handleResetExamples(selectedTemplate)}
                  />
                </div>

                {/* Send test */}
                <div className="p-5">
                  <SendTestSection whatsappEnabled={devState.whatsappEnabled} toast={toast} />
                </div>

                {/* Last modified */}
                <div className="px-5 py-2 border-t border-[#E4E2DC] bg-neutral-50/50">
                  <p className="text-[10px] text-neutral-400">
                    آخر تعديل: {formatDate(selectedTemplate.lastModifiedAt)}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Edit dialog */}
      {uiState.isEditOpen && editingTemplate && (
        <EditTemplateDialog
          template={editingTemplate}
          isOpen={uiState.isEditOpen}
          simulateSaveError={devState.simulateSaveError}
          onClose={() => dispatch({ type: "CLOSE_EDIT" })}
          onSave={handleSave}
        />
      )}

      <ToastContainer toasts={toasts} />
      <DevControls state={devState} onToggle={toggleDev} />
    </div>
  );
}
