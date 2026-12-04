import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PdfPreview } from "./pdf-preview";

type Version = { version: number; file_path: string; file_name: string; created_at: string };
export function ResumeViewer({ versions, onClose }: { versions: Version[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [document, setDocument] = useState<{ url: string; text: string | null; pdf: boolean } | null>(null);
  const [error, setError] = useState("");
  const current = versions[index];
  useEffect(() => {
    if (!current) return;
    let disposed = false;
    let objectUrl: string | null = null;
    setDocument(null); setError("");
    async function load() {
      if (!current) return;
      // Download through the signed-in browser client, not a server-local signed URL.
      const { data, error: downloadError } = await supabase.storage.from("resumes").download(current.file_path);
      if (downloadError || !data) throw new Error("Could not open this resume. Please try again.");
      const pdf = current.file_name.toLowerCase().endsWith(".pdf");
      const text = current.file_name.toLowerCase().endsWith(".txt") ? await data.text() : null;
      objectUrl = URL.createObjectURL(pdf ? new Blob([data], { type: "application/pdf" }) : data);
      if (disposed) { URL.revokeObjectURL(objectUrl); return; }
      setDocument({ url: objectUrl, text, pdf });
    }
    load().catch((e: unknown) => { if (!disposed) setError(e instanceof Error ? e.message : "Could not open resume."); });
    return () => { disposed = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [current]);
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="flex h-[88dvh] w-[calc(100%-2rem)] max-w-4xl flex-col gap-3">
      <DialogHeader><DialogTitle>Your resume — v{current?.version}</DialogTitle></DialogHeader>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" title="Previous resume" aria-label="Previous resume" disabled={index >= versions.length - 1} onClick={() => setIndex((i) => i + 1)}><ChevronLeft /></Button>
          <span className="text-sm">{index === 0 ? "Latest version" : `Version ${current?.version}`}</span>
          <Button size="icon" variant="outline" title="Next resume" aria-label="Next resume" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}><ChevronRight /></Button>
        </div>
        {document && current && <Button asChild variant="outline" size="sm"><a href={document.url} download={current.file_name}><Download /> Download</a></Button>}
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-md border bg-muted">
        {error ? <div className="p-6 text-destructive" role="alert">{error}<Button className="mt-3 block" variant="outline" onClick={onClose}>Close</Button></div> : !document ? <div className="flex h-full items-center justify-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" /> Opening resume…</div> : document.pdf ? <PdfPreview url={document.url} /> : document.text ? <pre className="whitespace-pre-wrap break-words p-5 text-sm">{document.text}</pre> : <p className="p-6">Word document — download to open the original file.</p>}
      </div>
    </DialogContent>
  </Dialog>;
}