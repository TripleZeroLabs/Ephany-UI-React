import { useEffect, useMemo, useState } from "react";

import { DataTable, type ColumnDef } from "../components/DataTable.tsx";
import { FiltersPanel } from "../components/FiltersPanel.tsx";
import { fetchVendors, type Vendor } from "../api/vendors.ts";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import {useCanEdit, useWorkspaceNavigate} from "../hooks/useWorkspaceNavigate";

export function VendorsPage() {
  usePageTitle("Vendors");
  const navigate = useWorkspaceNavigate();
  const canEdit = useCanEdit();

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState("");

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalCount / pageSize)), [totalCount, pageSize]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    fetchVendors({ page, pageSize, search: searchTerm.trim() || undefined })
      .then((data) => {
        if (!mounted) return;
        setVendors(data.results);
        setTotalCount(data.count);
      })
      .catch((err) => { if (mounted) setError(String(err)); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [page, pageSize, searchTerm]);

  const columns: ColumnDef<Vendor>[] = [
    { key: "name", header: "Name" },
    {
      key: "website",
      header: "Website",
      render: (v) => v.website
        ? <a href={v.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400" onClick={(e) => e.stopPropagation()}>{v.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a>
        : <span className="text-slate-400">—</span>,
    },
    { key: "contact_email", header: "Contact Email", render: (v) => v.contact_email || <span className="text-slate-400">—</span> },
    {
      key: "id",
      header: "",
      render: (v) => canEdit && (
        <button
          onClick={(e) => { e.stopPropagation(); navigate(`/vendors/${v.id}/edit`); }}
          className="text-xs px-2 py-1 rounded-sm border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          Edit
        </button>
      ),
    },
  ];

  const PaginationBar = () => {
    const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, totalCount);
    return (
      <div className="flex flex-col gap-2 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-700 dark:text-slate-200">Page {page} of {totalPages}</span>
          <span className="text-slate-400">•</span>
          <span>Showing {from}–{to} of {totalCount}</span>
        </div>
        <div className="flex items-center gap-2">
          <label className="hidden sm:block text-slate-500 dark:text-slate-400">Rows:</label>
          <select className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" value={pageSize} onChange={(e) => { setPage(1); setPageSize(Number(e.target.value)); }}>
            {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
          <button className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
          <button className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800" disabled={page >= totalPages || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
        </div>
      </div>
    );
  };

  if (loading && vendors.length === 0) return <div className="p-6 text-sm text-slate-600 dark:text-slate-300">Loading vendors…</div>;
  if (error) return <div className="m-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Error: {error}</div>;

  return (
    <div>
      <div className="flex items-center justify-between px-4 pt-4">
        <FiltersPanel searchValue={searchTerm} onSearchChange={(v) => { setPage(1); setSearchTerm(v); }} searchPlaceholder="Search vendors…" />
        {canEdit && (
        <button onClick={() => navigate("/vendors/new")} className="ml-4 shrink-0 px-3 py-2 text-sm font-medium rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-colors">+ New Vendor</button>
        )}
      </div>
      <PaginationBar />
      <DataTable rows={vendors} columns={columns} getRowKey={(v) => v.id} onRowClick={(v) => navigate(`/vendors/${v.id}/edit`)} />
      <div className="border-t border-slate-200 dark:border-slate-800"><PaginationBar /></div>
    </div>
  );
}
