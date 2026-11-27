"use client";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { RecordsTable } from "@/components/common/records-table";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { records } from "@/lib/api/services/workspace";
import { request } from "@/lib/api/client";

const PRIORITY_OPTIONS: readonly SearchableSelectOption[] = ["Low", "Medium", "High", "Critical"].map(
  (option) => ({ value: option, label: option }),
);

export function DataListPage({ title, description, endpoint, resource, create = false }: { title: string; description: string; endpoint: string; resource: string; create?: boolean }) {
  const [search, setSearch] = useState(""); const [showForm, setShowForm] = useState(false); const [name, setName] = useState(""); const [details, setDetails] = useState(""); const [projectId, setProjectId] = useState(""); const [dueDate, setDueDate] = useState(""); const [priority, setPriority] = useState("Medium"); const qc = useQueryClient();
  const q = useQuery({ queryKey: [resource, search], queryFn: () => request<unknown>(`${endpoint}${endpoint.includes("?") ? "&" : "?"}per_page=50${search ? `&search=${encodeURIComponent(search)}` : ""}`) });
  const rows = useMemo(() => records(q.data), [q.data]);
  async function add() { if (!name.trim()) return; const body: Record<string, unknown> = { name: name.trim() }; if (resource === "projects") Object.assign(body, { description: details, start_date: new Date().toISOString().slice(0, 10), deadline: dueDate || undefined, priority, status: "Planning", teams: [], members: [] }); if (resource === "tasks") Object.assign(body, { description: details, project_id: Number(projectId), priority, status: "Pending", due_date: dueDate || undefined }); if (resource === "teams") Object.assign(body, { description: details, members: [] }); try { await request(endpoint, { method: "POST", body }); toast.success(`${title.replace("Project ", "").replace("Project", "").slice(0, -1)} created`); setName(""); setDetails(""); setShowForm(false); await qc.invalidateQueries({ queryKey: [resource] }); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save"); } }
  return <><PageHeading eyebrow="WORKSPACE" title={title} description={description} action={create && <button className="button-primary" onClick={() => setShowForm(!showForm)}><Plus size={17}/> New {title.slice(0, -1)}</button>}/>
    {showForm && <form className="inline-create" onSubmit={(e) => { e.preventDefault(); void add(); }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={`${title.slice(0, -1)} name`} autoFocus/>{(resource === "projects" || resource === "tasks" || resource === "teams") && <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Description"/>}{resource === "tasks" && <input value={projectId} onChange={(e)=>setProjectId(e.target.value)} placeholder="Project ID" required/>}{(resource === "projects" || resource === "tasks") && <><input type="date" value={dueDate} onChange={(e)=>setDueDate(e.target.value)}/><SearchableSelect options={PRIORITY_OPTIONS} value={priority} onValueChange={setPriority} aria-label="Priority" compact /></>}<button className="button-primary">Create</button><button type="button" className="button-quiet" onClick={() => setShowForm(false)}>Cancel</button></form>}
    <section className="panel"><div className="panel-toolbar"><label className="filter-search"><Search size={16}/><input placeholder={`Search ${title.toLowerCase()}...`} value={search} onChange={(e) => setSearch(e.target.value)}/></label><button className="icon-button" onClick={() => void q.refetch()} aria-label="Refresh"><RefreshCw size={16}/></button></div>{q.isError ? <div className="error-panel"><h3>Couldn’t load {title.toLowerCase()}</h3><p>{q.error instanceof Error ? q.error.message : "Check your connection and try again."}</p><button className="button-secondary" onClick={() => void q.refetch()}>Try again</button></div> : <RecordsTable rows={rows} loading={q.isLoading} empty={`Your ${title.toLowerCase()} will appear here when available.`}/>}</section>
  </>;
}
