"use client";

import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { browserApi } from "@/lib/api/browser-client";
import { ContentType } from "@/lib/api/generated/api-generated";
import { setBrowserToken } from "@/lib/api/hooks";
import { use_mutation } from "@/lib/api/use_mutation";

export function SubmitLhsDraftButton({ source, jobId, report, onSubmitted }: {
  source: string;
  jobId: string;
  report: { tanggal_laporan: string; nomor_laporan?: string; catatan_pengaju?: string; retail_job_alokasi_id?: string | null };
  onSubmitted?: () => void | Promise<void>;
}) {
  const submit = use_mutation({
    tag: "pengujian",
    method: "submitLhsDraft",
    invalidateKeys: [["pengujian"], ["api", "masterProyek"], ["api", "retail"]],
    mutationFn: async () => {
      setBrowserToken();
      const payload = {
        tanggal_laporan: report.tanggal_laporan.slice(0, 10),
        nomor_laporan: report.nomor_laporan,
        catatan_pengaju: report.catatan_pengaju || undefined,
        retail_job_alokasi_id: report.retail_job_alokasi_id || undefined,
        simpan_draft: false,
      };
      const upload = source.toUpperCase() === "RETAIL"
        ? browserApi.layananRetailNonRo.retailJobEvidenceControllerUpload
        : browserApi.masterProyek.jobEvidenceControllerUpload;
      return upload(jobId, payload, { type: ContentType.Json });
    },
    onSuccess: async () => { await onSubmitted?.(); },
  });

  return <Button size="sm" className="h-8 gap-1.5 px-2.5 text-xs" disabled={submit.isPending} onClick={() => submit.mutate()}>
    <Send className="size-3.5" />{submit.isPending ? "Mengajukan…" : "Ajukan verifikasi"}
  </Button>;
}
