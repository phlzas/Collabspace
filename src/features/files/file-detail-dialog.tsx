"use client";

import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { filesService } from "@/lib/api/services/files";
import { formatDate, formatSize, normalizeDetail, type FileDetail } from "./types";

export interface FileDetailDialogProps {
  readonly fileId: string | null;
  readonly onClose: () => void;
  readonly onDownload: (file: FileDetail) => void;
}

export function FileDetailDialog({ fileId, onClose, onDownload }: FileDetailDialogProps) {
  const [detail, setDetail] = useState<FileDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!fileId) {
      setDetail(null);
      return;
    }
    let active = true;
    setLoading(true);
    setDetail(null);
    void filesService
      .detail(fileId)
      .then((value) => {
        if (!active) return;
        if (value && typeof value === "object") {
          setDetail(normalizeDetail(value as Record<string, unknown>));
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        toast.error(error instanceof Error ? error.message : "File details could not be loaded");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fileId]);

  return (
    <Dialog open={fileId !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>File details</DialogTitle>
          <DialogDescription>Information about the selected file.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <p className="muted">Loading details…</p>
        ) : detail ? (
          <div className="file-detail-body grid gap-4">
            <div className="file-detail-heading flex items-center gap-3">
              <span className="file-card-icon"><FileText size={20} /></span>
              <div>
                <b>{detail.name}</b>
                <small>{detail.mimeType || "Unknown type"}</small>
              </div>
            </div>
            <dl className="file-detail-list grid gap-2">
              <div><dt>Size</dt><dd>{formatSize(detail.size)}</dd></div>
              <div><dt>Uploaded by</dt><dd>{detail.uploader}</dd></div>
              <div><dt>Project</dt><dd>{detail.projectName || "Workspace"}</dd></div>
              <div><dt>Uploaded</dt><dd>{formatDate(detail.createdAt)}</dd></div>
              {detail.description && <div><dt>Description</dt><dd>{detail.description}</dd></div>}
            </dl>
            <button className="button-primary" onClick={() => onDownload(detail)}>
              <Download size={15} /> Download file
            </button>
          </div>
        ) : (
          <p className="muted">No details available.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
