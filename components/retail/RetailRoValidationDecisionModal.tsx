"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/modal/Modal";

export type RoValidationDecision = "SETUJUI" | "REVISI" | "TOLAK";
export type RoValidationTarget = { id?: string; name: string; reference: string; status: string; source?: "PROYEK" | "RETAIL"; scopeSummary?: string };

const stageTitles: Record<string, string> = {
  MENUNGGU_VALIDASI_LAYANAN: "Verifikasi RO Teknis",
  MENUNGGU_VALIDASI_UMUM: "Validasi Bagian Umum",
  MENUNGGU_VALIDASI_PIMPINAN: "Validasi Pimpinan",
};

function readableStatus(status: string) {
  return status.replaceAll("_", " ");
}

export function RetailRoValidationDecisionModal({ open, onClose, target, saving, error, onSubmit }: {
  open: boolean;
  onClose: () => void;
  target: RoValidationTarget | null;
  saving: boolean;
  error: string;
  onSubmit: (decision: RoValidationDecision, note: string) => void;
}) {
  const [decision, setDecision] = useState<RoValidationDecision>("SETUJUI");
  const [note, setNote] = useState("");
  const noteRequired = decision !== "SETUJUI";

  useEffect(() => {
    if (!open) return;
    setDecision("SETUJUI");
    setNote("");
  }, [open, target?.id, target?.status]);

  const stageTitle = target ? stageTitles[target.status] ?? "Validasi Rencana RO" : "Validasi Rencana RO";
  const title = `${stageTitle} paket Job & RO`;
  const submitLabel = decision === "SETUJUI"
    ? "Setujui paket & lanjutkan"
    : decision === "REVISI" ? "Minta Revisi" : "Tolak Pengajuan";

  return <Modal
    open={open}
    onClose={() => { if (!saving) onClose(); }}
    title={title}
    size="sm"
    bodyClassName="space-y-3"
    footer={<>
      <Button variant="outline" disabled={saving} onClick={onClose}>Batal</Button>
      <Button disabled={saving || (noteRequired && !note.trim())} variant={decision === "SETUJUI" ? "default" : "destructive"} onClick={() => onSubmit(decision, note.trim())}>
        {saving ? "Menyimpan…" : submitLabel}
      </Button>
    </>}
  >
    {target ? <>
      <div className="rounded-lg bg-muted/40 p-3 text-sm">
        <p className="font-medium">{target.name}</p>
        <p className="text-muted-foreground">{target.reference} · {readableStatus(target.status)}</p>
        {target.scopeSummary ? <p className="mt-2 border-t pt-2 text-xs leading-relaxed text-foreground">{target.scopeSummary}</p> : null}
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Keputusan validasi</legend>
        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${decision === "SETUJUI" ? "border-primary bg-primary/5" : ""}`}>
          <input type="radio" name="job-ro-validation-decision" checked={decision === "SETUJUI"} onChange={() => setDecision("SETUJUI")} className="mt-1 accent-primary" />
          <span><span className="block text-sm font-medium">Setujui paket</span><span className="block text-xs text-muted-foreground">Keputusan ini mencakup semua Job split, DPM, dan RO/MAK pada order ini.</span></span>
        </label>
        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${decision === "REVISI" ? "border-amber-400 bg-amber-50" : ""}`}>
          <input type="radio" name="job-ro-validation-decision" checked={decision === "REVISI"} onChange={() => setDecision("REVISI")} className="mt-1 accent-amber-600" />
          <span><span className="block text-sm font-medium">Minta revisi</span><span className="block text-xs text-muted-foreground">Kembalikan paket kepada DPM pemilik Job terkait; riwayat validasi tetap tersimpan.</span></span>
        </label>
        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${decision === "TOLAK" ? "border-destructive bg-destructive/5" : ""}`}>
          <input type="radio" name="job-ro-validation-decision" checked={decision === "TOLAK"} onChange={() => setDecision("TOLAK")} className="mt-1 accent-destructive" />
          <span><span className="block text-sm font-medium">Tolak</span><span className="block text-xs text-muted-foreground">Akhiri pengajuan dengan alasan yang tercatat.</span></span>
        </label>
      </fieldset>
      <label className="grid gap-1.5 text-sm font-medium">
        Catatan {noteRequired ? <span className="text-destructive">(wajib)</span> : <span className="text-muted-foreground">(opsional)</span>}
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={1000} placeholder={decision === "SETUJUI" ? "Catatan tambahan (opsional)" : decision === "REVISI" ? "Tuliskan bagian yang perlu diperbaiki" : "Tuliskan alasan penolakan"} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring/40" />
      </label>
      {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
    </> : null}
  </Modal>;
}
