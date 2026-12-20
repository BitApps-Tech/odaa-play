import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminButtonClass, adminInputClass } from "@/components/admin/AdminShell";

export const adminGhostButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/25 bg-white/5 px-3 text-sm text-[#e8f5e9]/80 transition hover:bg-white/10 hover:text-[#e8f5e9] disabled:opacity-50";

export const adminActionButtonClass =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 text-xs font-semibold text-[#e4c15a] transition hover:bg-[#d4af37]/20 disabled:opacity-50";

export const adminDangerButtonClass =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#f0b4b4]/30 bg-[#f0b4b4]/10 px-2.5 text-xs font-semibold text-[#f0b4b4] transition hover:bg-[#f0b4b4]/20 disabled:opacity-50";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#e4c15a]">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm text-[#e8f5e9]/60">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminToolbar({
  search,
  onSearch,
  placeholder = "Search",
  children,
}: {
  search?: string;
  onSearch?: (value: string) => void;
  placeholder?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      {onSearch ? (
        <label className="relative min-w-[16rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#e8f5e9]/40" />
          <input
            className={`${adminInputClass} pl-9`}
            placeholder={placeholder}
            value={search ?? ""}
            onChange={(e) => onSearch(e.target.value)}
          />
        </label>
      ) : null}
      {children}
    </div>
  );
}

export function AdminBadge({
  tone = "neutral",
  children,
}: {
  tone?: "success" | "warning" | "danger" | "neutral" | "gold";
  children: ReactNode;
}) {
  const tones = {
    success: "bg-[#1f6b3a]/40 text-[#b7f0c6]",
    warning: "bg-[#d4af37]/15 text-[#e4c15a]",
    danger: "bg-[#f0b4b4]/15 text-[#f0b4b4]",
    gold: "bg-[#d4af37]/15 text-[#e4c15a]",
    neutral: "bg-white/10 text-[#e8f5e9]/70",
  } as const;
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function AdminActionButton({
  children,
  onClick,
  tone = "gold",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "gold" | "danger" | "ghost";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const className =
    tone === "danger" ? adminDangerButtonClass : tone === "ghost" ? adminGhostButtonClass : adminActionButtonClass;
  return (
    <button type={type} className={className} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export type AdminColumn<T> = {
  key: string;
  header: string;
  className?: string;
  render: (row: T, index: number) => ReactNode;
};

export function AdminDataTable<T>({
  columns,
  rows,
  rowKey,
  empty = "No records found.",
  pageSize = 10,
  resetKey,
}: {
  columns: AdminColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  empty?: string;
  pageSize?: number;
  resetKey?: string;
}) {
  const [page, setPage] = useState(1);
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    setPage(1);
  }, [resetKey, pageSize, total]);

  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  const from = total === 0 ? 0 : start + 1;
  const to = Math.min(start + pageSize, total);

  const pages = useMemo(() => {
    const items: number[] = [];
    const windowStart = Math.max(1, currentPage - 2);
    const windowEnd = Math.min(pageCount, windowStart + 4);
    for (let i = windowStart; i <= windowEnd; i += 1) items.push(i);
    return items;
  }, [currentPage, pageCount]);

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-[#d4af37]/20 bg-[#0d2418] shadow-[0_20px_50px_rgba(0,0,0,0.25)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead>
            <tr className="border-b border-[#d4af37]/15 bg-[#0b1f14] text-xs tracking-widest text-[#e8f5e9]/45 uppercase">
              {columns.map((column) => (
                <th key={column.key} className={`px-4 py-3 font-medium ${column.className ?? ""}`}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-[#e8f5e9]/55">
                  {empty}
                </td>
              </tr>
            ) : (
              pageRows.map((row, index) => (
                <tr key={rowKey(row)} className="border-b border-[#d4af37]/10 transition last:border-b-0 hover:bg-white/[0.035]">
                  {columns.map((column) => (
                    <td key={column.key} className={`px-4 py-3 align-middle ${column.className ?? ""}`}>
                      {column.render(row, start + index)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4af37]/15 px-4 py-3 text-xs text-[#e8f5e9]/60">
        <p>
          Showing {from}–{to} of {total}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={adminGhostButtonClass}
            disabled={currentPage <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          {pages.map((item) => (
            <button
              key={item}
              type="button"
              className={`h-9 min-w-9 rounded-xl px-2 text-sm ${
                item === currentPage ? "bg-[#d4af37] font-semibold text-[#1a1404]" : "text-[#e8f5e9]/70 hover:bg-white/10"
              }`}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            className={adminGhostButtonClass}
            disabled={currentPage >= pageCount}
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminModal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className={`max-h-[88vh] overflow-y-auto border-[#d4af37]/25 bg-[#0d2418] text-[#e8f5e9] ${wide ? "max-w-3xl" : "max-w-xl"}`}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-[#e4c15a]">{title}</DialogTitle>
          <DialogDescription className={description ? "text-[#e8f5e9]/60" : "sr-only"}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">{children}</div>
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}

export function AdminConfirm({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  onCancel,
  onConfirm,
  danger,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  danger?: boolean;
}) {
  return (
    <AdminModal
      open={open}
      title={title}
      description={description}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={danger ? `${adminButtonClass} bg-[#c45c5c] text-white` : adminButtonClass}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-[#e8f5e9]/70">This action is recorded in the audit log.</p>
    </AdminModal>
  );
}

export function matchesQuery(query: string, ...values: Array<string | number | boolean | null | undefined>) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return values.some((value) => String(value ?? "").toLowerCase().includes(needle));
}
