import type { Category, Critical } from "./work";
import { wrapCaption } from "./caption";

type Report = {
  details: string[][]; disposition: string; passing: string; final: string; raw?: string;
  critical: Critical[]; categories: Category[];
};

export async function auditExport(format: string, report: Report): Promise<Blob> {
  const summary = [["Disposition", report.disposition], ["Passing rate", report.passing], ["Final score", report.final],
    ...(report.raw ? [["Raw score", report.raw]] : [])];
  const rows = report.categories.flatMap(c => c.metrics.map(m => [c.name, m.name, m.weight + "%", m.score]));
  const critical = report.critical.map(c => [c.name, c.checked ? "Yes" : "No"]);
  if (format === "DOCX") {
    const { Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell, WidthType, TextRun } = await import("docx");
    function table(data: string[][]) {
      return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: data.map(row =>
        new TableRow({ children: row.map(text => new TableCell({ children: [new Paragraph({ text })] })) })) });
    }
    const heading = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
    return Packer.toBlob(new Document({ sections: [{ children: [
      new Paragraph({ text: "QA Scorecard", heading: HeadingLevel.TITLE }),
      heading("Audit details"), table(report.details), heading("Assessment"),
      ...summary.map(([label, value]) => new Paragraph({ children: [new TextRun({ text: label + ": ", bold: true }), new TextRun(value)] })),
      heading("Critical / Auto-fail"), table(critical.length ? critical : [["No critical triggers", ""]]),
      heading("Weighted scorecard"), table([["Category", "Metric", "Weight", "Score"], ...rows])
    ] }] }));
  }
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create(), canvas = document.createElement("canvas");
  canvas.width = 1200; canvas.height = 1696;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas is unavailable.");
  const margin = 80, bottom = 1616;
  let y = margin, pages = 0;
  function start() { ctx!.fillStyle = "#ffffff"; ctx!.fillRect(0, 0, 1200, 1696); y = margin; }
  async function flush() {
    if (++pages > 40) throw Error("The report exceeds the 40-page limit.");
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error("PDF rendering failed.")), "image/png"));
    const image = await pdf.embedPng(await blob.arrayBuffer());
    pdf.addPage([595, 842]).drawImage(image, { x: 0, y: 0, width: 595, height: 842 });
    start();
  }
  async function title(text: string, size: number) {
    if (y + size * 2 > bottom) await flush();
    ctx!.font = "bold " + size + "px Arial, sans-serif"; ctx!.fillStyle = "#183b49";
    ctx!.fillText(text, margin, y + size); y += size * 1.7;
  }
  async function table(data: string[][], widths: number[], header = false) {
    for (const [index, row] of data.entries()) {
      ctx!.font = "24px Arial, sans-serif";
      const cells = row.map((value, i) => wrapCaption(value, widths[i] - 24, s => ctx!.measureText(s).width));
      const lines = Math.max(...cells.map(c => c.length));
      const height = lines * 32 + 20;
      if (height > bottom - margin) throw Error("A report row is too long.");
      if (y + height > bottom) await flush();
      let x = margin;
      cells.forEach((lines, i) => {
        ctx!.fillStyle = header && index === 0 ? "#e1ecef" : "#ffffff";
        ctx!.fillRect(x, y, widths[i], height);
        ctx!.strokeStyle = "#aabcc2"; ctx!.strokeRect(x, y, widths[i], height);
        ctx!.fillStyle = "#14252b"; ctx!.font = (header && index === 0 ? "bold " : "") + "24px Arial, sans-serif";
        lines.forEach((line, n) => ctx!.fillText(line, x + 12, y + 31 + n * 32));
        x += widths[i];
      });
      y += height;
    }
    y += 24;
  }
  try {
    start(); await title("QA Scorecard", 48);
    await title("Audit details", 32); await table(report.details, [280, 760]);
    await title("Assessment", 32); await table(summary, [280, 760]);
    await title("Critical / Auto-fail", 32); await table(critical.length ? critical : [["No critical triggers", ""]], [800, 240]);
    await title("Weighted scorecard", 32); await table([["Category", "Metric", "Weight", "Score"], ...rows], [250, 470, 160, 160], true);
    await flush();
    return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
  } finally { canvas.width = 0; canvas.height = 0; }
}
