import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

export function PdfPreview({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let destroy: (() => Promise<void>) | undefined;
    setLoading(true); setError("");
    element.replaceChildren();
    async function render() {
      if (!element) return;
      const pdfjs = await import("pdfjs-dist");
      const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      if (disposed) return;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      const task = pdfjs.getDocument({ data: bytes });
      destroy = () => task.destroy();
      const pdf = await task.promise;
      for (let number = 1; number <= pdf.numPages; number++) {
        if (disposed) return;
        const page = await pdf.getPage(number);
        const base = page.getViewport({ scale: 1 });
        const width = Math.min(element.clientWidth - 24, 850);
        const viewport = page.getViewport({ scale: width / base.width });
        const canvas = document.createElement("canvas");
        canvas.className = "mx-auto mb-3 block max-w-full bg-card";
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.ceil(viewport.width * ratio);
        canvas.height = Math.ceil(viewport.height * ratio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = "auto";
        canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `Resume page ${number}`);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not render PDF pages.");
        await page.render({ canvas, canvasContext: context, viewport, transform: [ratio, 0, 0, ratio, 0, 0] }).promise;
        if (!disposed) element.appendChild(canvas);
      }
      if (!disposed) setLoading(false);
    }
    render().catch(() => { if (!disposed) { setLoading(false); setError("Could not display PDF pages. You can still download your resume."); } });
    return () => { disposed = true; void destroy?.(); };
  }, [url]);
  return <div className="relative min-h-full py-3">
    {loading && <div className="flex items-center justify-center gap-2 p-8 text-muted-foreground"><Loader2 className="animate-spin" /> Loading pages…</div>}
    {error && <p role="alert" className="p-6 text-destructive">{error}</p>}
    <div ref={container} />
  </div>;
}