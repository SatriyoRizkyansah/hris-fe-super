import { LoaderCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DocumentUploadField } from "@/components/common/DocumentUploadField";
import { humanizeStatus } from "@/lib/hris/format";
import type { ProjectDetail } from "./types";

export type ProjectWorkflowAction = "layanan" | "umum" | "pimpinan" | "notulen" | "bast" | null;

export function ProjectDetailActionDialogs({ project, workflow, setWorkflow, approved, setApproved, requestRevision, setRequestRevision, note, setNote, file, setFile, actionError, workflowPending, submitWorkflow }: {
  project: ProjectDetail;
  workflow: ProjectWorkflowAction;
  setWorkflow: (value: ProjectWorkflowAction) => void;
  approved: boolean;
  setApproved: (value: boolean) => void;
  requestRevision: boolean;
  setRequestRevision: (value: boolean) => void;
  note: string;
  setNote: (value: string) => void;
  file: File | null;
  setFile: (value: File | null) => void;
  actionError: string;
  workflowPending: boolean;
  submitWorkflow: () => void;
}) {
  return (
    <>
      <Dialog open={workflow !== null} onOpenChange={(value) => !value && setWorkflow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{workflow === "notulen" ? "Unggah Notulen" : workflow === "bast" ? "Unggah BAST dan Selesaikan Proyek" : `Validasi ${workflow === "layanan" ? "Koordinator Layanan" : workflow === "umum" ? "Bagian Umum" : "Pimpinan"}`}</DialogTitle>
            <DialogDescription>{workflow === "notulen" ? "Unggah PDF, DOC, atau DOCX notulen." : workflow === "bast" ? "Unggah Berita Acara Serah Terima dalam format PDF. Setelah berhasil, status proyek berubah menjadi Selesai." : "Setujui, minta revisi, atau tolak pengajuan. Catatan wajib untuk revisi dan penolakan."}</DialogDescription>
          </DialogHeader>
          {workflow === "notulen" || workflow === "bast" ? (
            <DocumentUploadField label={workflow === "bast" ? "BAST (Berita Acara Serah Terima) · PDF" : "Dokumen Notulen"} accept={workflow === "bast" ? ".pdf" : ".pdf,.doc,.docx"} value={file} onChange={setFile} currentFile={typeof (workflow === "bast" ? project.file_bast : project.file_notulen) === "string" ? String(workflow === "bast" ? project.file_bast : project.file_notulen) : null} />
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg bg-muted/40 p-3 text-sm">
                <p className="font-medium">{project.nama_proyek || "—"}</p>
                <p className="text-muted-foreground">{String(project.no_kontrak ?? "")} · {humanizeStatus(project.status_proyek)}</p>
              </div>
              <fieldset className="grid gap-2">
                <legend className="mb-1 text-sm font-medium">Keputusan validasi</legend>
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${approved ? "border-primary bg-primary/5" : ""}`}>
                  <input type="radio" name="project-detail-validation-decision" checked={approved && !requestRevision} onChange={() => { setApproved(true); setRequestRevision(false); }} className="mt-1 accent-primary" />
                  <span><span className="block text-sm font-medium">Setujui</span><span className="block text-xs text-muted-foreground">Lanjutkan pengajuan ke proses berikutnya.</span></span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${requestRevision ? "border-amber-400 bg-amber-50" : ""}`}>
                  <input type="radio" name="project-detail-validation-decision" checked={requestRevision} onChange={() => { setApproved(false); setRequestRevision(true); }} className="mt-1 accent-amber-600" />
                  <span><span className="block text-sm font-medium">Minta revisi</span><span className="block text-xs text-muted-foreground">Kembalikan kepada pemilik untuk diperbaiki; riwayat versi disimpan.</span></span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${!approved && !requestRevision ? "border-destructive bg-destructive/5" : ""}`}>
                  <input type="radio" name="project-detail-validation-decision" checked={!approved && !requestRevision} onChange={() => { setApproved(false); setRequestRevision(false); }} className="mt-1 accent-destructive" />
                  <span><span className="block text-sm font-medium">Tolak</span><span className="block text-xs text-muted-foreground">Akhiri pengajuan dengan alasan yang tercatat.</span></span>
                </label>
              </fieldset>
              <label className="grid gap-1.5 text-sm font-medium">
                Catatan{(!approved || requestRevision) ? <span className="text-destructive">(wajib)</span> : null}
                <textarea rows={3} placeholder={approved ? "Catatan tambahan (opsional)" : requestRevision ? "Tuliskan bagian yang perlu diperbaiki" : "Tuliskan alasan penolakan"} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
            </div>
          )}
          {actionError && <Alert variant="destructive"><AlertDescription>{actionError}</AlertDescription></Alert>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setWorkflow(null)}>Batal</Button>
            <Button disabled={workflowPending || ((workflow === "notulen" || workflow === "bast") && !file) || ((workflow === "layanan" || workflow === "umum" || workflow === "pimpinan") && (!approved || requestRevision) && !note.trim())} onClick={submitWorkflow}>
              {workflowPending && <LoaderCircle className="animate-spin" size={16} />}
              {workflow === "bast" ? "Selesaikan Proyek" : workflow === "notulen" ? "Unggah Notulen" : approved ? "Setujui" : requestRevision ? "Minta Revisi" : "Tolak Pengajuan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </>
  );
}
