"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  FileArchive,
  FileAudio2,
  FileImage,
  FileText,
  FileVideo2,
  Info,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeading } from "@/components/common/page-heading";
import { Progress } from "@/components/ui/progress";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { filesService } from "@/lib/api/services/files";
import { projectsService } from "@/lib/api/services/projects";
import { records } from "@/lib/api/services/workspace";
import { FileDetailDialog } from "./file-detail-dialog";
import {
  extractDownloadUrl,
  fileIconKind,
  formatDate,
  formatSize,
  normalizeFile,
  type FileDetail,
  type FileRow,
} from "./types";

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function FileIcon({ mime }: { mime: string }) {
  const kind = fileIconKind(mime);
  const Icon =
    kind === "image" ? FileImage :
    kind === "video" ? FileVideo2 :
    kind === "audio" ? FileAudio2 :
    kind === "archive" ? FileArchive : FileText;
  return <span className="file-card-icon"><Icon size={19} /></span>;
}

export function FileBrowser({ projectId }: { projectId?: string }) {
  const [search, setSearch] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FileRow | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();

  const projectsQuery = useQuery({
    queryKey: ["file-projects"],
    queryFn: () => projectsService.list("per_page=100"),
    enabled: !projectId,
  });

  const projects = useMemo(() => {
    return records(projectsQuery.data)
      .map((row) => ({ id: String(row.id ?? ""), name: String(row.name ?? `Project ${String(row.id ?? "")}`) }))
      .filter((project) => project.id.length > 0);
  }, [projectsQuery.data]);

  const projectOptions = useMemo<readonly SearchableSelectOption[]>(
    () => [
      { value: "", label: "All Projects" },
      ...projects.map((project) => ({ value: String(project.id), label: project.name })),
    ],
    [projects],
  );

  const activeProject = projectId || filterProject;

  const query = useQuery({
    queryKey: ["file-browser", projectId, activeProject, search],
    queryFn: () => {
      const params = new URLSearchParams({ per_page: "100" });
      if (activeProject) params.set("project_id", activeProject);
      if (search.trim()) params.set("search", search.trim());
      return filesService.list(params.toString());
    },
  });

  const rows = useMemo<FileRow[]>(() => {
    return records(query.data).map(normalizeFile).filter((file) => file.id.length > 0);
  }, [query.data]);

  const recent = rows.slice(0, 3);

  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ["file-browser"] });
  }, [qc]);

  const upload = useCallback(
    async (file?: File) => {
      if (!file) return;
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error("Files must be 20 MB or smaller.");
        return;
      }
      const form = new FormData();
      form.set("file", file);
      const targetProject = projectId || filterProject;
      if (targetProject) form.set("project_id", targetProject);

      setUploadProgress(0);
      const timer = window.setInterval(() => {
        setUploadProgress((current) => (current === null ? null : Math.min(current + 8, 90)));
      }, 180);

      try {
        await filesService.upload(form);
        window.clearInterval(timer);
        setUploadProgress(100);
        toast.success("File uploaded");
        await refresh();
      } catch (error) {
        window.clearInterval(timer);
        toast.error(error instanceof Error ? error.message : "Upload failed");
      } finally {
        window.setTimeout(() => setUploadProgress(null), 600);
        if (input.current) input.current.value = "";
      }
    },
    [filterProject, projectId, refresh],
  );

  const remove = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await filesService.remove(pendingDelete.id);
      toast.success("File deleted");
      setPendingDelete(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete file");
    } finally {
      setDeleting(false);
    }
  }, [pendingDelete, refresh]);

  const download = useCallback(async (file: FileRow | FileDetail) => {
    try {
      const value = await filesService.downloadUrl(file.id);
      const url = extractDownloadUrl(value) || `/api/gateway/files/${encodeURIComponent(file.id)}/download`;
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.target = "_blank";
      anchor.rel = "noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download could not be started");
    }
  }, []);

  const title = projectId ? "Project Files" : "Files";

  return (
    <>
      {projectId ? <div className="project-section-actions"><h1>Files</h1><span className="muted">Browse and share project documents.</span></div> : <PageHeading eyebrow="WORKSPACE" title={title} description="Find and manage the documents your teams have shared." />}
      <section className="file-browser panel">
        <div className="file-toolbar">
          <label className="file-search">
            <Search size={17} />
            <input
              placeholder="Search a file"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search files"
            />
          </label>
          {!projectId && (
            <SearchableSelect
              aria-label="Filter by project"
              className="w-auto min-w-[150px]"
              compact
              options={projectOptions}
              value={filterProject}
              onValueChange={setFilterProject}
            />
          )}
          <button className="button-primary" onClick={() => input.current?.click()}>
            <Upload size={15} /> Upload File <span>+</span>
          </button>
          <input
            ref={input}
            type="file"
            hidden
            onChange={(event) => void upload(event.target.files?.[0])}
          />
        </div>

        {uploadProgress !== null && (
          <div className="upload-progress mb-5 grid gap-2" aria-live="polite">
            <span>Uploading… {uploadProgress}%</span>
            <Progress value={uploadProgress} />
          </div>
        )}

        <div className="file-section-title">
          <h2>Recent Files</h2>
          <span>{recent.length} recent</span>
        </div>
        {query.isLoading ? (
          <div className="file-grid">{[1, 2, 3].map((i) => <div className="file-skeleton" key={i} />)}</div>
        ) : recent.length ? (
          <div className="file-grid recent-grid">
            {recent.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                onDelete={() => setPendingDelete(file)}
                onDetail={() => setDetailId(file.id)}
                onDownload={() => void download(file)}
              />
            ))}
          </div>
        ) : (
          <div className="file-empty">
            {query.isError ? "Files could not be loaded. Try again in a moment." : "Recently shared files will appear here."}
          </div>
        )}

        <div className="file-section-title all-files-title">
          <h2>All Files</h2>
          <span>{rows.length} files</span>
        </div>
        {query.isLoading ? (
          <div className="file-grid">{[1, 2, 3, 4, 5, 6].map((i) => <div className="file-skeleton" key={i} />)}</div>
        ) : rows.length ? (
          <div className="file-grid">
            {rows.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                onDelete={() => setPendingDelete(file)}
                onDetail={() => setDetailId(file.id)}
                onDownload={() => void download(file)}
              />
            ))}
          </div>
        ) : (
          <div className="file-empty">No files match this view. Upload a document to share it with your team.</div>
        )}
        {query.isError && (
          <button className="button-secondary" onClick={() => void refresh()}>Try again</button>
        )}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        title="Delete file"
        {...(pendingDelete
          ? { description: `“${pendingDelete.name}” will be removed. This cannot be undone.` }
          : {})}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void remove()}
      />

      <FileDetailDialog
        fileId={detailId}
        onClose={() => setDetailId(null)}
        onDownload={(file) => void download(file)}
      />
    </>
  );
}

interface FileCardProps {
  readonly file: FileRow;
  readonly onDelete: () => void;
  readonly onDetail: () => void;
  readonly onDownload: () => void;
}

function FileCard({ file, onDelete, onDetail, onDownload }: FileCardProps) {
  return (
    <article className="file-card">
      <FileIcon mime={file.mimeType} />
      <div className="file-card-body">
        <b title={file.name}>{file.name}</b>
        <small>By {file.uploader}</small>
        <small>{formatSize(file.size)} · {formatDate(file.createdAt)}</small>
      </div>
      <div className="file-card-actions">
        <button aria-label={`View details of ${file.name}`} onClick={onDetail}>
          <Info size={16} />
        </button>
        <button aria-label={`Download ${file.name}`} onClick={onDownload}>
          <Download size={17} />
        </button>
        <button aria-label={`Delete ${file.name}`} onClick={onDelete}>
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}
