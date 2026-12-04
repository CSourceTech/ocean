import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { ParsedResume } from "./resume-types";

export async function extractText(bytes: Uint8Array, fileName: string): Promise<string> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) {
    const { extractText: pdfText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(bytes);
    const { text } = await pdfText(pdf, { mergePages: true });
    return text;
  }
  if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const res = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return res.value;
  }
  return new TextDecoder().decode(bytes);
}

function wrap(text: string, max: number): string[] {
  const words = text.replace(/[^\x20-\x7E]/g, " ").split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max) { lines.push(line.trim()); line = w; } else line += " " + w;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

/** Builds a clean one-column PDF resume from structured data. */
export async function buildResumePdf(r: ParsedResume): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595, 842]);
  let y = 800;
  const line = (t: string, size = 10, f = font, color = rgb(0.15, 0.15, 0.2)) => {
    for (const l of wrap(t, size > 12 ? 60 : 95)) {
      if (y < 50) { page = doc.addPage([595, 842]); y = 800; }
      page.drawText(l, { x: 48, y, size, font: f, color });
      y -= size + 5;
    }
  };
  const heading = (t: string) => { y -= 8; line(t.toUpperCase(), 11, bold, rgb(0.3, 0.25, 0.8)); };
  line(r.name || "Candidate", 20, bold);
  line([r.email, r.phone, r.location].filter(Boolean).join("  |  "), 9);
  if (r.summary) { heading("Summary"); line(r.summary); }
  if (r.skills.length) { heading("Skills"); line(r.skills.join(", ")); }
  if (r.experience.length) { heading("Experience"); for (const e of r.experience) { line(e.title, 10, bold); if (e.details) line(e.details); } }
  if (r.education.length) { heading("Education"); for (const e of r.education) line(e); }
  if (r.certifications.length) { heading("Certifications"); for (const c of r.certifications) line("• " + c); }
  return doc.save();
}
