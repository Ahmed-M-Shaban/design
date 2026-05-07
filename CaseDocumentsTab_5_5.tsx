"use client";

import React, { useRef, useState } from "react";
import {
  LayoutDashboard, Users, ScrollText, Briefcase, CalendarDays,
  CheckSquare, Wallet, Settings2, Bell, Search, LogOut,
  FileUp, FileText, Image, Table, File, Eye, Download,
  Trash2, X, CheckCircle2, LayoutGrid, List, FolderOpen,
  Loader2, AlertCircle,
} from "lucide-react";

// ─── TYPES ─────────────────────────────────────────────────────────────────────

export type CaseStatus       = "active" | "adjourned" | "closed" | "won" | "lost" | "settled" | "archived";
export type LitigationDegree = "جزئي" | "ابتدائي" | "استئناف" | "نقض";
export type FileType         = "pdf" | "image" | "word" | "excel" | "other";
export type DocumentsView    = "grid" | "list";

export interface IUserRef { _id: string; firstName: string; lastName: string; }
export interface IClientRef { _id: string; fullNameAr: string; clientType: "individual" | "company"; phone: string; }
export interface ICourtRef { _id: string; nameAr: string; courtType: string; }

export interface ICaseDocument { name: string; url: string; uploadedBy: IUserRef; uploadedAt: string; }

export interface ICaseDocumentDisplay extends ICaseDocument {
  id: string;
  fileType: FileType;
  fileSizeKb?: number;
}

export interface ICase {
  _id: string; tenant: string;
  internalFileNumber: string; courtCaseNumber?: string; caseYear?: number;
  litigationDegree: LitigationDegree; court: ICourtRef;
  caseSubject: string; caseType?: string; status: CaseStatus;
  client: IClientRef;
  responsibleLawyer: IUserRef; assignedLawyers: IUserRef[];
  filingDate?: string; closedAt?: string | null;
  totalFees: number; totalPaid: number; totalExpenses: number;
  documents: ICaseDocument[];
  createdBy: IUserRef; createdAt: string; updatedAt: string;
}

interface UploadingFile {
  id: string;
  name: string;
  sizeKb: number;
  fileType: FileType;
  progress: number;
  done: boolean;
  cancelled: boolean;
}

// ─── MOCK DATA ──────────────────────────────────────────────────────────────────

const MOCK_LAWYERS: IUserRef[] = [
  { _id: "u1", firstName: "محمد",  lastName: "السيد" },
  { _id: "u2", firstName: "رامي",  lastName: "حسن"   },
  { _id: "u3", firstName: "نورا",  lastName: "أحمد"  },
];

const INITIAL_DOCS: ICaseDocumentDisplay[] = [
  { id: "doc1", name: "عقد التوريد الأصلي.pdf",            url: "#", uploadedBy: MOCK_LAWYERS[0]!, uploadedAt: "2025-01-08", fileType: "pdf",   fileSizeKb: 842  },
  { id: "doc2", name: "إشعار الإخلال بالعقد.pdf",          url: "#", uploadedBy: MOCK_LAWYERS[1]!, uploadedAt: "2025-01-10", fileType: "pdf",   fileSizeKb: 215  },
  { id: "doc3", name: "صور بضاعة المستودع.jpg",            url: "#", uploadedBy: MOCK_LAWYERS[0]!, uploadedAt: "2025-01-15", fileType: "image", fileSizeKb: 2340 },
  { id: "doc4", name: "مذكرة الدفاع الأولى.docx",         url: "#", uploadedBy: MOCK_LAWYERS[0]!, uploadedAt: "2025-02-01", fileType: "word",  fileSizeKb: 128  },
  { id: "doc5", name: "حافظة مستندات الجلسة الثالثة.pdf", url: "#", uploadedBy: MOCK_LAWYERS[1]!, uploadedAt: "2025-02-08", fileType: "pdf",   fileSizeKb: 1560 },
];

const ACTIVE_CASE: ICase = {
  _id: "c1", tenant: "t1",
  internalFileNumber: "MLF-2025-047", courtCaseNumber: "١٢٣٤/٢٠٢٥", caseYear: 2025,
  litigationDegree: "ابتدائي", court: { _id: "ct3", nameAr: "محكمة القاهرة التجارية", courtType: "تجاري" },
  caseSubject: "نزاع تجاري على عقد توريد", caseType: "تجاري", status: "active",
  client: { _id: "cl2", fullNameAr: "شركة النيل للتجارة والتصدير", clientType: "company", phone: "+20222345678" },
  responsibleLawyer: MOCK_LAWYERS[0]!, assignedLawyers: [MOCK_LAWYERS[0]!, MOCK_LAWYERS[1]!],
  filingDate: "2025-01-08", closedAt: null,
  totalFees: 15000, totalPaid: 8000, totalExpenses: 1200,
  documents: [],
  createdBy: MOCK_LAWYERS[0]!, createdAt: "2025-01-08", updatedAt: "2025-03-15",
};

// ─── HELPERS ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatSize(kb: number | undefined) {
  if (!kb) return "—";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

function fileTypeFromName(name: string): FileType {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["pdf"].includes(ext)) return "pdf";
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return "image";
  if (["doc", "docx"].includes(ext)) return "word";
  if (["xls", "xlsx", "csv"].includes(ext)) return "excel";
  return "other";
}

function fileSizeFromFile(file: File) { return Math.round(file.size / 1024); }

// ─── MOCK HOOKS ────────────────────────────────────────────────────────────────

type MutationTuple<TArg, TResult> = [(arg: TArg) => { unwrap: () => Promise<TResult> }, { isLoading: boolean }];

function useDeleteDocumentMutation(simulateError: boolean): MutationTuple<string, void> {
  const [isLoading, setIsLoading] = React.useState(false);
  return [
    (_id) => ({
      unwrap: () => {
        setIsLoading(true);
        return new Promise<void>((resolve, reject) => setTimeout(() => {
          setIsLoading(false);
          if (simulateError) reject({ data: { message: "فشل حذف المستند." } });
          else resolve();
        }, 900));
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

// ─── FILE TYPE ICON ────────────────────────────────────────────────────────────

interface FileTypeIconProps { fileType: FileType; size?: "sm" | "md" | "lg"; }

function FileTypeIcon({ fileType, size = "md" }: FileTypeIconProps) {
  const configs: Record<FileType, { Icon: React.ElementType; bg: string; color: string; label: string }> = {
    pdf:   { Icon: FileText, bg: "bg-red-100",    color: "text-red-600",    label: "PDF"   },
    image: { Icon: Image,    bg: "bg-blue-100",   color: "text-blue-600",   label: "صورة"  },
    word:  { Icon: FileText, bg: "bg-indigo-100", color: "text-indigo-600", label: "Word"  },
    excel: { Icon: Table,    bg: "bg-green-100",  color: "text-green-600",  label: "Excel" },
    other: { Icon: File,     bg: "bg-neutral-100",color: "text-neutral-500",label: "ملف"   },
  };
  const { Icon, bg, color, label } = configs[fileType];
  const boxSz = size === "lg" ? "w-12 h-12" : size === "sm" ? "w-6 h-6" : "w-9 h-9";
  const icnSz = size === "lg" ? "w-6 h-6" : size === "sm" ? "w-3.5 h-3.5" : "w-5 h-5";
  return (
    <div className={`${boxSz} rounded-lg ${bg} flex items-center justify-center shrink-0`} title={label}>
      <Icon className={`${icnSz} ${color}`} />
    </div>
  );
}

// ─── DOCUMENT CARD (Grid) ─────────────────────────────────────────────────────

interface DocCardProps { doc: ICaseDocumentDisplay; onView: () => void; onDelete: () => void; }

function DocumentCard({ doc, onView, onDelete }: DocCardProps) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className="relative bg-white rounded-xl border border-[#E4E2DC] p-4 flex flex-col items-center transition-all duration-200 hover:shadow-lg hover:border-neutral-300 cursor-pointer group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <FileTypeIcon fileType={doc.fileType} size="lg" />
      <p className="text-sm font-medium text-neutral-800 text-center mt-3 line-clamp-2 leading-snug">{doc.name}</p>
      <p className="text-xs text-neutral-400 text-center mt-1">{doc.fileType.toUpperCase()} · {formatSize(doc.fileSizeKb)}</p>
      <p className="text-xs text-neutral-400 text-center mt-0.5">{doc.uploadedBy.firstName} · {formatDate(doc.uploadedAt)}</p>
      {/* Action row */}
      <div className={`flex items-center justify-center gap-2 mt-3 transition-opacity duration-150 ${hovered ? "opacity-100" : "opacity-0"}`}>
        <button onClick={(e) => { e.stopPropagation(); onView(); }} className="w-7 h-7 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 hover:bg-blue-100 transition-colors" title="معاينة"><Eye className="w-3.5 h-3.5" /></button>
        <button onClick={(e) => { e.stopPropagation(); }} className="w-7 h-7 rounded-md bg-neutral-50 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors" title="تنزيل"><Download className="w-3.5 h-3.5" /></button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-7 h-7 rounded-md bg-red-50 flex items-center justify-center text-red-500 hover:bg-red-100 transition-colors" title="حذف"><Trash2 className="w-3.5 h-3.5" /></button>
      </div>
    </div>
  );
}

// ─── DOCUMENT ROW (List) ──────────────────────────────────────────────────────

interface DocRowProps { doc: ICaseDocumentDisplay; onView: () => void; onDelete: () => void; }

function DocumentRow({ doc, onView, onDelete }: DocRowProps) {
  const typeLabels: Record<FileType, string> = { pdf: "PDF", image: "صورة", word: "Word", excel: "Excel", other: "ملف" };
  const typeCls: Record<FileType, string> = {
    pdf:   "bg-red-100 text-red-700",
    image: "bg-blue-100 text-blue-700",
    word:  "bg-indigo-100 text-indigo-700",
    excel: "bg-green-100 text-green-700",
    other: "bg-neutral-100 text-neutral-600",
  };
  return (
    <tr className="h-14 border-b border-[#E4E2DC]/50 hover:bg-neutral-50/60 transition-colors group">
      <td className="px-4 align-middle">
        <div className="flex items-center gap-3">
          <FileTypeIcon fileType={doc.fileType} size="sm" />
          <span className="text-sm font-medium text-neutral-800 truncate max-w-xs">{doc.name}</span>
        </div>
      </td>
      <td className="px-4 align-middle">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${typeCls[doc.fileType]}`}>{typeLabels[doc.fileType]}</span>
      </td>
      <td className="px-4 align-middle">
        <span className="text-xs text-neutral-500 font-mono">{formatSize(doc.fileSizeKb)}</span>
      </td>
      <td className="px-4 align-middle">
        <span className="text-sm text-neutral-600">{doc.uploadedBy.firstName} {doc.uploadedBy.lastName}</span>
      </td>
      <td className="px-4 align-middle">
        <code className="font-mono text-xs text-neutral-500">{formatDate(doc.uploadedAt)}</code>
      </td>
      <td className="px-3 align-middle w-24">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onView} className="w-7 h-7 rounded-md bg-blue-50 flex items-center justify-center text-blue-600 hover:bg-blue-100 transition-colors"><Eye className="w-3.5 h-3.5" /></button>
          <button className="w-7 h-7 rounded-md bg-neutral-50 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors"><Download className="w-3.5 h-3.5" /></button>
          <button onClick={onDelete} className="w-7 h-7 rounded-md bg-red-50 flex items-center justify-center text-red-500 hover:bg-red-100 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </td>
    </tr>
  );
}

// ─── UPLOAD PROGRESS ──────────────────────────────────────────────────────────

function UploadProgress({ files, onCancel }: { files: UploadingFile[]; onCancel: (id: string) => void }) {
  if (files.length === 0) return null;
  return (
    <div className="mt-4 space-y-2">
      {files.map((f) => (
        <div key={f.id} className={`flex items-center gap-3 bg-white border rounded-xl px-4 py-3 transition-colors ${f.done ? "border-green-200 bg-green-50/30" : "border-[#E4E2DC]"}`}>
          <FileTypeIcon fileType={f.fileType} size="sm" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-neutral-800 truncate">{f.name}</span>
              <span className="text-xs text-neutral-400 font-mono shrink-0 mr-2">{formatSize(f.sizeKb)}</span>
            </div>
            {!f.done ? (
              <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#0F2544] rounded-full transition-all duration-300" style={{ width: `${f.progress}%` }} />
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1A7F5A]" />
                <span className="text-xs text-[#1A7F5A] font-medium">اكتمل الرفع</span>
              </div>
            )}
          </div>
          {!f.done ? (
            <button onClick={() => onCancel(f.id)} className="text-neutral-400 hover:text-red-500 transition-colors shrink-0"><X className="w-4 h-4" /></button>
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#1A7F5A] shrink-0" />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── UPLOAD ZONE ──────────────────────────────────────────────────────────────

interface UploadZoneProps { onFilesSelected: (files: File[]) => void; }

function DocumentUploadZone({ onFilesSelected }: UploadZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) onFilesSelected(files);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length) onFilesSelected(files);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 ${dragOver ? "border-[#0F2544] bg-[#0F2544]/5" : "border-[#E4E2DC] hover:border-[#C9A84C] hover:bg-amber-50/30"}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      {dragOver && (
        <div className="absolute inset-0 rounded-xl bg-[#0F2544]/5 flex items-center justify-center z-10">
          <p className="text-[#0F2544] font-semibold text-lg">أفلت الملفات هنا</p>
        </div>
      )}
      <FileUp className={`w-8 h-8 mx-auto mb-2 transition-colors ${dragOver ? "text-[#0F2544]" : "text-neutral-300"}`} />
      <p className="text-sm text-neutral-500 mb-1">اسحب وأفلت مستنداتك هنا</p>
      <p className="text-sm text-neutral-500">
        أو{" "}
        <button type="button" onClick={() => inputRef.current?.click()} className="text-[#C9A84C] hover:underline font-medium">تصفح الملفات</button>
      </p>
      <p className="text-xs text-neutral-400 mt-2">PDF · Word · Excel · صور — الحد الأقصى ١٠ ميجابايت لكل ملف</p>
      <input ref={inputRef} type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp" className="hidden" onChange={handleChange} />
    </div>
  );
}

// ─── PREVIEW DIALOG ────────────────────────────────────────────────────────────

function DocumentPreviewDialog({ doc, onClose }: { doc: ICaseDocumentDisplay | null; onClose: () => void }) {
  if (!doc) return null;
  const canPreview = doc.fileType === "pdf" || doc.fileType === "image";
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC]">
          <div className="flex items-center gap-3">
            <FileTypeIcon fileType={doc.fileType} size="sm" />
            <h2 className="text-sm font-semibold text-neutral-800 truncate max-w-md">{doc.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E2DC] text-xs font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">
              <Download className="w-3.5 h-3.5" />تنزيل
            </button>
            <button onClick={onClose} className="w-8 h-8 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors"><X className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="bg-neutral-50" style={{ minHeight: "60vh" }}>
          {canPreview ? (
            doc.fileType === "image" ? (
              <div className="flex items-center justify-center p-8 h-[60vh]">
                <div className="bg-neutral-200 rounded-xl w-full h-full flex items-center justify-center">
                  <div className="text-center">
                    <Image className="w-16 h-16 text-neutral-400 mx-auto mb-3" />
                    <p className="text-sm text-neutral-500">معاينة الصورة — {doc.name}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-[60vh]">
                <div className="bg-white rounded-xl border border-[#E4E2DC] w-[90%] h-[90%] flex items-center justify-center">
                  <div className="text-center">
                    <FileText className="w-16 h-16 text-red-300 mx-auto mb-3" />
                    <p className="text-sm text-neutral-500 mb-1">معاينة PDF</p>
                    <code className="font-mono text-xs text-neutral-400">{doc.name}</code>
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center">
                <FileTypeIcon fileType={doc.fileType} size="lg" />
                <p className="text-sm text-neutral-600 mt-4 mb-2">لا يمكن معاينة هذا النوع من الملفات</p>
                <button className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] transition-colors mt-2">
                  <Download className="w-4 h-4" />تنزيل الملف
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">إغلاق</button>
          <button className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0F2544] text-sm font-medium text-white hover:bg-[#071829] transition-colors"><Download className="w-3.5 h-3.5" />تنزيل</button>
        </div>
      </div>
    </div>
  );
}

// ─── DELETE DIALOG ────────────────────────────────────────────────────────────

function DeleteDocumentDialog({ doc, isLoading, onClose, onConfirm }: { doc: ICaseDocumentDisplay | null; isLoading: boolean; onClose: () => void; onConfirm: () => void }) {
  if (!doc) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-red-200 bg-red-50 rounded-t-xl">
          <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center"><Trash2 className="w-5 h-5 text-red-600" /></div>
          <h2 className="text-base font-bold text-[#0F2544]">حذف المستند</h2>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-neutral-600 leading-relaxed">
            هل تريد حذف "<span className="font-semibold text-neutral-800">{doc.name}</span>" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.
          </p>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E4E2DC]">
          <button onClick={onClose} className="h-9 px-4 rounded-lg border border-[#E4E2DC] text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors">إلغاء</button>
          <button onClick={onConfirm} disabled={isLoading} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors">
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الحذف...</> : <><Trash2 className="w-4 h-4" />حذف</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DOCUMENTS TAB COMPONENT ──────────────────────────────────────────────────

interface DocumentsTabProps { caseId: string; simulateEmpty?: boolean; }

export function DocumentsTab({ caseId, simulateEmpty = false }: DocumentsTabProps) {
  const [docs, setDocs] = useState<ICaseDocumentDisplay[]>(simulateEmpty ? [] : INITIAL_DOCS);
  const [view, setView] = useState<DocumentsView>("grid");
  const [previewDoc, setPreviewDoc] = useState<ICaseDocumentDisplay | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<ICaseDocumentDisplay | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const toast = useToast();
  const [deleteDocument, { isLoading: isDeleting }] = useDeleteDocumentMutation(false);

  React.useEffect(() => {
    setDocs(simulateEmpty ? [] : INITIAL_DOCS);
  }, [simulateEmpty]);

  const handleFilesSelected = (files: File[]) => {
    const newUploads: UploadingFile[] = files.map((f) => ({
      id: `up_${Date.now()}_${Math.random()}`,
      name: f.name,
      sizeKb: fileSizeFromFile(f),
      fileType: fileTypeFromName(f.name),
      progress: 0,
      done: false,
      cancelled: false,
    }));
    setUploadingFiles((prev) => [...prev, ...newUploads]);

    newUploads.forEach((u) => {
      let p = 0;
      const interval = setInterval(() => {
        p = Math.min(p + Math.random() * 20 + 8, 100);
        setUploadingFiles((prev) => prev.map((f) => f.id === u.id ? { ...f, progress: Math.round(p) } : f));
        if (p >= 100) {
          clearInterval(interval);
          setUploadingFiles((prev) => prev.map((f) => f.id === u.id ? { ...f, progress: 100, done: true } : f));
          const newDoc: ICaseDocumentDisplay = {
            id: `doc_${Date.now()}`,
            name: u.name,
            url: "#",
            uploadedBy: MOCK_LAWYERS[0]!,
            uploadedAt: new Date().toISOString().split("T")[0]!,
            fileType: u.fileType,
            fileSizeKb: u.sizeKb,
          };
          setDocs((prev) => [newDoc, ...prev]);
          toast.success(`تم رفع "${u.name}" بنجاح`);
          setTimeout(() => setUploadingFiles((prev) => prev.filter((f) => f.id !== u.id)), 3000);
        }
      }, 120);
    });
  };

  const handleCancelUpload = (id: string) => {
    setUploadingFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDoc) return;
    try {
      await deleteDocument(deleteDoc.id).unwrap();
      setDocs((prev) => prev.filter((d) => d.id !== deleteDoc.id));
      toast.success(`تم حذف "${deleteDoc.name}" بنجاح`);
      setDeleteDoc(null);
    } catch {
      toast.error("فشل حذف المستند. يرجى المحاولة مجدداً.");
    }
  };

  return (
    <div>
      {/* Header Row */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium text-neutral-700">{docs.length} مستندات</p>
        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center border border-[#E4E2DC] rounded-lg overflow-hidden">
            <button onClick={() => setView("grid")} className={`w-8 h-8 flex items-center justify-center transition-colors ${view === "grid" ? "bg-[#0F2544] text-white" : "bg-white text-neutral-500 hover:bg-neutral-50"}`} title="عرض الشبكة"><LayoutGrid className="w-3.5 h-3.5" /></button>
            <button onClick={() => setView("list")} className={`w-8 h-8 flex items-center justify-center transition-colors ${view === "list" ? "bg-[#0F2544] text-white" : "bg-white text-neutral-500 hover:bg-neutral-50"}`} title="عرض القائمة"><List className="w-3.5 h-3.5" /></button>
          </div>
          <button onClick={() => document.getElementById("file-upload-trigger")?.click()} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0F2544] text-xs font-medium text-white hover:bg-[#071829] transition-colors">
            <FileUp className="w-3.5 h-3.5" />رفع مستند
          </button>
          <input id="file-upload-trigger" type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => { const files = Array.from(e.target.files ?? []); if (files.length) handleFilesSelected(files); if (e.target) e.target.value = ""; }} />
        </div>
      </div>

      {/* Upload Zone */}
      <DocumentUploadZone onFilesSelected={handleFilesSelected} />

      {/* Upload Progress */}
      <UploadProgress files={uploadingFiles} onCancel={handleCancelUpload} />

      {/* Documents */}
      {docs.length === 0 && uploadingFiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center mt-4">
          <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mb-4"><FolderOpen className="w-8 h-8 text-neutral-400" /></div>
          <h3 className="text-[15px] font-semibold text-neutral-700 mb-2">لا توجد مستندات لهذه القضية</h3>
          <p className="text-sm text-neutral-500 max-w-xs">ارفع مستندات القضية باستخدام منطقة الرفع أعلاه.</p>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-3 gap-4 mt-4">
          {docs.map((doc) => (
            <DocumentCard key={doc.id} doc={doc} onView={() => setPreviewDoc(doc)} onDelete={() => setDeleteDoc(doc)} />
          ))}
        </div>
      ) : (
        <div className="mt-4 bg-white border border-[#E4E2DC] rounded-xl overflow-hidden shadow-sm">
          <table className="w-full border-collapse">
            <thead className="bg-neutral-50 border-b border-[#E4E2DC]">
              <tr>
                {["اسم المستند", "النوع", "الحجم", "رُفع بواسطة", "تاريخ الرفع", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <DocumentRow key={doc.id} doc={doc} onView={() => setPreviewDoc(doc)} onDelete={() => setDeleteDoc(doc)} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dialogs */}
      <DocumentPreviewDialog doc={previewDoc} onClose={() => setPreviewDoc(null)} />
      <DeleteDocumentDialog doc={deleteDoc} isLoading={isDeleting} onClose={() => setDeleteDoc(null)} onConfirm={handleDeleteConfirm} />

      <ToastContainer toasts={toast.toasts} />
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

// ─── PAGE SHELL (for standalone preview) ──────────────────────────────────────

export default function CaseDocumentsPage() {
  const [dev, setDev] = useState({ simulateEmpty: false });

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]" dir="rtl" lang="ar">
      <Sidebar />
      <div className="flex flex-col flex-1 mr-[260px] h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-[#E4E2DC] flex items-center justify-between px-8 shrink-0">
          <nav className="flex items-center gap-1.5 text-[13px] text-neutral-500">
            <span>الرئيسية</span><span className="text-neutral-300">‹</span>
            <span className="cursor-pointer hover:text-[#0F2544] transition-colors">القضايا</span><span className="text-neutral-300">‹</span>
            <span className="cursor-pointer hover:text-[#0F2544] transition-colors">{ACTIVE_CASE.internalFileNumber}</span><span className="text-neutral-300">‹</span>
            <span className="text-[#0F2544] font-medium">المستندات</span>
          </nav>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 transition-colors"><Search className="w-4 h-4" /></button>
            <button className="w-9 h-9 rounded-lg border border-[#E4E2DC] flex items-center justify-center text-neutral-500 hover:bg-neutral-50 relative transition-colors">
              <Bell className="w-4 h-4" /><span className="absolute -top-1 -right-1 w-4 h-4 bg-[#B91C1C] rounded-full text-white text-[9px] flex items-center justify-center font-bold">٣</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-[#0F2544]/10 flex items-center justify-center text-[#0F2544] text-[11px] font-bold cursor-pointer">مس</div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-8 py-6">
          {/* Mini case header */}
          <div className="bg-white border border-[#E4E2DC] rounded-xl px-6 py-4 mb-5 shadow-sm flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <code className="font-mono text-lg font-bold text-[#0F2544]">{ACTIVE_CASE.internalFileNumber}</code>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-800">نشطة</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800">ابتدائي</span>
              </div>
              <p className="text-sm text-neutral-600">{ACTIVE_CASE.caseSubject}</p>
            </div>
            <div className="flex border border-[#E4E2DC] rounded-lg overflow-hidden text-xs">
              {["نظرة عامة", "الجلسات", "المهام", "المستندات", "المالية", "سجل النشاط"].map((tab, i) => (
                <button key={tab} className={`px-3 py-2 border-l border-[#E4E2DC] last:border-l-0 transition-colors ${i === 3 ? "bg-[#0F2544] text-white" : "text-neutral-500 hover:bg-neutral-50"}`}>{tab}</button>
              ))}
            </div>
          </div>

          {/* Tab content */}
          <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-sm p-6">
            <DocumentsTab caseId={ACTIVE_CASE._id} simulateEmpty={dev.simulateEmpty} />
          </div>
        </main>
      </div>

      {/* Dev Controls */}
      <div className="fixed bottom-5 left-5 bg-[#071829] text-white rounded-xl p-3.5 z-[999] min-w-[200px] shadow-2xl" dir="ltr">
        <p className="text-[#C9A84C] text-[10px] uppercase tracking-widest font-semibold mb-3">⚙ Dev Controls</p>
        <div className="flex items-center justify-between mb-2 gap-3">
          <span className="text-white/70 text-[11px]">Empty State</span>
          <button onClick={() => setDev((d) => ({ ...d, simulateEmpty: !d.simulateEmpty }))} className={`w-9 h-5 rounded-full transition-colors relative ${dev.simulateEmpty ? "bg-[#C9A84C]" : "bg-[#374151]"}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${dev.simulateEmpty ? "left-0.5 translate-x-4" : "left-0.5"}`} />
          </button>
        </div>
        <p className="text-white/30 text-[10px] mt-3">Drag files onto the upload zone<br/>or click "تصفح الملفات" to test upload flow.</p>
      </div>
    </div>
  );
}
