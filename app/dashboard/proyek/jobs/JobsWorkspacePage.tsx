import { redirect } from "next/navigation";

/** Legacy entry point. The combined Job & RO workspace now lives in the RO list. */
export default function JobsWorkspacePage() {
  return redirect("/dashboard/ro");
}
