import type { Category, Critical } from "./work";
import { wrapCaption } from "./caption";

type CellStyle = { tone?: "success" | "error" | "neutral"; prominent?: boolean; highlight?: boolean };
export type ReportSection = { title: string; headers: string[]; rows: string[][]; widths?: number[]; numeric?: number[];
  style?: (row: number, column: number) => CellStyle };
const colors = { success: "166534", error: "B91C1C", neutral: "475569" };
type Report = {
  details: string[][]; disposition: string; passing: string; final: string; raw?: string;
  effective?: number; threshold?: number;
  critical: Critical[]; categories: Category[];
};

export function auditSections(report: Report): ReportSection[] {
  return [
    { title: "Audit details", headers: ["Field", "Value"], rows: report.details, widths: [280, 760] },
    { title: "Assessment", headers: ["Field", "Value"], rows: [["Disposition", report.disposition], ["Passing rate", report.passing],
      ["Final score", report.final], ...(report.raw ? [["Raw score", report.raw]] : [])], widths: [280, 760],
      style: (r, c) => {
        if (r === 0 && c === 1 && report.disposition === "Auto-Fail") return { tone: "error" };
        if (r !== 2) return {};
        const { effective, threshold } = report;
        const tone = report.disposition === "Auto-Fail" ? "error" : effective === undefined || threshold === undefined
          ? "neutral" : effective >= threshold ? "success" : "error";
        return { tone, prominent: c === 1 };
      } },
    { title: "Critical / Auto-fail", headers: ["Trigger", "Selected"], rows: report.critical.map(c => [c.name, c.checked ? "Yes" : "No"]),
      style: r => report.critical[r].checked ? { tone: "error", highlight: true } : {} },
    { title: "Category results", headers: ["Category", "Weight", "Passed / applicable", "Subscore"], rows: report.categories.map(c => {
      const applicable = c.metrics.filter(m => !m.na), passed = applicable.filter(m => m.passed).length;
      return [c.name, c.weight + "%", passed + " / " + applicable.length,
        applicable.length ? (passed / applicable.length * Number(c.weight)).toFixed(2) + " pp" : "N/A"];
    }), numeric: [1, 2, 3], style: (r, col) => {
      if (col < 2) return {};
      const applicable = report.categories[r].metrics.filter(m => !m.na);
      return { tone: !applicable.length ? "neutral" : applicable.every(m => m.passed) ? "success" : "error" };
    } },
    { title: "Metric breakdown", headers: ["Category", "Metric", "Outcome", "Feedback"], rows: report.categories.flatMap(c =>
      c.metrics.map(m => [c.name, m.name, m.na ? "N/A" : m.passed ? "Passed" : "Failed", m.feedback])),
      widths: [220, 310, 150, 360], style: (r, col) => {
        if (col !== 2) return {};
        const outcome = report.categories.flatMap(c => c.metrics)[r];
        return { tone: outcome.na ? "neutral" : outcome.passed ? "success" : "error" };
      } }
  ];
}

export async function reportExport(format: string, title: string, sections: ReportSection[]): Promise<Blob> {
  if (format === "DOCX") {
    const { Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell, WidthType, TextRun } = await import("docx");
    const children = [new Paragraph({ text: title, heading: HeadingLevel.TITLE })];
    const blocks = sections.flatMap(section => {
      const widths = section.widths ?? section.headers.map(() => 1040 / section.headers.length);
      const rows = [section.headers, ...section.rows].map((row, index) => new TableRow({
        tableHeader: index === 0, children: row.map((text, i) => {
          const style = index ? section.style?.(index - 1, i) : undefined;
          return new TableCell({
          width: { size: Math.round(widths[i] / 1040 * 100), type: WidthType.PERCENTAGE },
          shading: style?.highlight ? { fill: "FEE2E2" } : undefined,
          children: [new Paragraph({ alignment: section.numeric?.includes(i) ? "right" : "left",
            children: [new TextRun({ text, bold: index === 0 || style?.prominent || !!style?.highlight,
              color: style?.tone ? colors[style.tone] : undefined, size: style?.prominent ? 32 : undefined })] })]
        }); })
      }));
      return [new Paragraph({ text: section.title, heading: HeadingLevel.HEADING_2 }),
        new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows })];
    });
    return Packer.toBlob(new Document({ sections: [{ children: [...children, ...blocks] }] }));
  }
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create(), canvas = document.createElement("canvas");
  canvas.width = 1200; canvas.height = 1696;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas is unavailable.");
  const margin = 80, bottom = 1616;
  let y = margin, pages = 0;
  function start() { ctx!.fillStyle = "#fff"; ctx!.fillRect(0, 0, 1200, 1696); y = margin; }
  async function flush() {
    if (++pages > 40) throw Error("The report exceeds the 40-page limit.");
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error("PDF rendering failed.")), "image/png"));
    const image = await pdf.embedPng(await blob.arrayBuffer());
    pdf.addPage([595, 842]).drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
    start();
  }
  async function heading(text: string, size: number) {
    if (y + size * 2 > bottom) await flush();
    ctx!.font = "bold " + size + "px Arial, sans-serif"; ctx!.fillStyle = "#183b49";
    ctx!.textAlign = "left"; ctx!.fillText(text, margin, y + size); y += size * 1.7;
  }
  try {
    start(); await heading(title, 48);
    for (const section of sections) {
      const widths = section.widths ?? section.headers.map(() => 1040 / section.headers.length);
      function wrap(row: string[]) {
        ctx!.font = "24px Arial, sans-serif";
        return row.map((value, i) => wrapCaption(value, widths[i] - 24, s => ctx!.measureText(s).width));
      }
      function draw(cells: string[][], offset: number, count: number, header: boolean, rowIndex = -1) {
        const height = count * 32 + 20;
        let x = margin;
        cells.forEach((lines, i) => {
          const style = !header ? section.style?.(rowIndex, i) : undefined;
          ctx!.fillStyle = header ? "#e1ecef" : style?.highlight ? "#fee2e2" : "#fff"; ctx!.fillRect(x, y, widths[i], height);
          ctx!.strokeStyle = "#aabcc2"; ctx!.strokeRect(x, y, widths[i], height);
          ctx!.fillStyle = style?.tone ? "#" + colors[style.tone] : "#14252b";
          ctx!.font = (header || style?.prominent || style?.highlight ? "bold " : "") + (style?.prominent ? "30" : "24") + "px Arial, sans-serif";
          const right = !header && section.numeric?.includes(i);
          ctx!.textAlign = right ? "right" : "left";
          lines.slice(offset, offset + count).forEach((line, n) => ctx!.fillText(line, right ? x + widths[i] - 12 : x + 12, y + 31 + n * 32));
          x += widths[i];
        });
        y += height;
      }
      const header = wrap(section.headers), headerLines = Math.max(...header.map(c => c.length));
      const headerHeight = headerLines * 32 + 20;
      if (y + 100 + headerHeight > bottom) await flush();
      await heading(section.title, 32); draw(header, 0, headerLines, true);
      for (const [rowIndex, row] of section.rows.entries()) {
        const cells = wrap(row), lines = Math.max(...cells.map(c => c.length));
        let offset = 0;
        while (offset < lines) {
          let room = Math.floor((bottom - y - 20) / 32);
          if (room < 1) {
            await flush(); draw(header, 0, headerLines, true);
            room = Math.floor((bottom - y - 20) / 32);
          }
          const count = Math.min(room, lines - offset);
          draw(cells, offset, count, false, rowIndex); offset += count;
        }
      }
      y += 24;
    }
    await flush();
    return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
  } finally { canvas.width = 0; canvas.height = 0; }
}

export function auditExport(format: string, report: Report) {
  return reportExport(format, "QA Scorecard", auditSections(report));
}
