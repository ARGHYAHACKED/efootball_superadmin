"use client";

import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { date, humanize, inr } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Transaction } from "@/lib/types";
import { DataTable, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { Modal } from "@/components/ui/feedback";
import { Button, StatusBadge } from "@/components/ui/primitives";

/** Paginated, filterable list of payment transactions (admin `transactions.view` or super admin). */
export function TransactionsTable() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Transaction | null>(null);
  const q = useDebounced(search);
  const data = useApi<Paginated<Transaction>>(`/payments/admin/transactions${qs({ status, search: q, page, limit: 25 })}`);
  const columns: Column<Transaction>[] = [
    { key: "u", header: "Player", cell: (t) => <span><span className="block font-medium text-text">{t.user?.username}</span><span className="block text-xs text-text-3">{t.user?.email}</span></span> },
    { key: "t", header: "Tournament", cell: (t) => t.tournament?.name ?? "—" },
    { key: "a", header: "Amount", sortValue: (t) => t.amount, cell: (t) => <span className="font-semibold tabular text-text">{inr(t.amount)}</span> },
    { key: "c", header: "Commission", hideOnMobile: true, cell: (t) => <span className="tabular">{inr(t.commissionAmount ?? 0)}</span> },
    { key: "s", header: "Status", cell: (t) => <span className="flex items-center gap-1.5"><StatusBadge status={t.status} />{t.flagged && <AlertTriangle className="size-4 text-danger" aria-label="Flagged" />}</span> },
    { key: "o", header: "Order", hideOnMobile: true, cell: (t) => <span className="font-mono text-xs">{t.razorpayOrderId}</span> },
    { key: "d", header: "Date", sortValue: (t) => +new Date(t.createdAt), cell: (t) => date(t.paidAt ?? t.createdAt, true) },
    { key: "x", header: "", cell: (t) => <Button size="sm" variant="ghost" onClick={() => setOpen(t)}>Details</Button> },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "", label: "All" }, { value: "paid", label: "Paid" }, { value: "created", label: "Created" }, { value: "failed", label: "Failed" }, { value: "refunded", label: "Refunded" }, { value: "partially_refunded", label: "Partially refunded" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search order or payment ID" className="sm:max-w-sm" />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(t) => t._id} onPage={setPage} empty={{ title: "No transactions", description: "Payments appear once Razorpay is configured and players pay entry fees." }} />
      <Modal open={!!open} onClose={() => setOpen(null)} title="Transaction" size="sm">
        {open && (
          <dl className="space-y-2 text-sm">
            {[
              ["Player", `${open.user?.username} (${open.user?.email})`], ["Tournament", open.tournament?.name ?? "—"], ["Amount", inr(open.amount)],
              ["Commission", inr(open.commissionAmount ?? 0)], ["Refunded", inr(open.refundedAmount ?? 0)], ["Status", humanize(open.status)], ["Method", open.method ?? "—"],
              ["Order ID", open.razorpayOrderId ?? "—"], ["Payment ID", open.razorpayPaymentId ?? "—"], ["Created", date(open.createdAt, true)], ["Paid", date(open.paidAt, true)],
              ...(open.failureReason ? [["Failure", open.failureReason]] : []), ...(open.flagged ? [["Flag", "Amount mismatch reported by webhook. Investigate before refunding."]] : []),
            ].map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-line pb-2 last:border-0"><dt className="text-text-3">{k}</dt><dd className="break-all text-right text-text-2">{v}</dd></div>)}
          </dl>
        )}
      </Modal>
    </div>
  );
}

