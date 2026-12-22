import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export interface CvExportData {
  docKind?: 'cv' | 'resume';
  includePhoto?: boolean;
  photoUrl?: string;
  name: string;
  role: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  github: string;
  linkedin: string;
  summary: string;
  creativePractice?: string;
  education: Array<{
    qualification: string;
    institution: string;
    period: string;
    field?: string;
  }>;
  skills: Array<{
    group: string;
    items: string[];
  }>;
  projects: Array<{
    title: string;
    year: string;
    summary: string;
    tech?: string;
  }>;
  experience: Array<{
    role: string;
    organization: string;
    period: string;
    location?: string;
    summary?: string;
  }>;
}

export interface CardExportData {
  name: string;
  role: string;
  tagline: string;
  email: string;
  phone: string;
  location: string;
  qrUrl: string;
  badge: string;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function exportElementToPng(element: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    cacheBust: true,
  });
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerDownload(blob, filename.endsWith('.png') ? filename : `${filename}.png`);
}

export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
  mode: 'a4' | 'card' = 'a4',
): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 2.5,
    cacheBust: true,
  });

  const rect = element.getBoundingClientRect();
  const aspect = rect.width / Math.max(1, rect.height);

  if (mode === 'card') {
    const pdfWidth = 210;
    const pdfHeight = Math.max(110, pdfWidth / Math.max(0.5, aspect));
    const doc = new jsPDF({
      orientation: pdfWidth >= pdfHeight ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [pdfWidth, pdfHeight],
    });
    doc.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
    doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
    return;
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 8;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;

  let drawW = maxW;
  let drawH = drawW / Math.max(0.2, aspect);
  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * aspect;
  }
  const offsetX = (pageWidth - drawW) / 2;
  doc.addImage(dataUrl, 'PNG', offsetX, margin, drawW, drawH);
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

async function fetchImageBytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export async function exportCvToDocx(data: CvExportData, filename: string): Promise<void> {
  const isResume = data.docKind === 'resume';
  const sectionHeading = (title: string) =>
    new Paragraph({
      text: title,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 100 },
      border: {
        bottom: {
          color: 'C27B76',
          space: 4,
          style: BorderStyle.SINGLE,
          size: 8,
        },
      },
    });

  const children: Paragraph[] = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: isResume ? 'RESUME' : 'CURRICULUM VITAE',
          bold: true,
          size: 18,
          color: 'C27B76',
        }),
      ],
    }),
  ];

  if (data.includePhoto && data.photoUrl) {
    const imgBytes = await fetchImageBytes(data.photoUrl);
    if (imgBytes) {
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new ImageRun({
              data: imgBytes,
              transformation: { width: 88, height: 108 },
              type: 'jpg',
            }),
          ],
        }),
      );
    }
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: data.name,
          bold: true,
          size: 36,
          color: '381E24',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: data.role,
          size: 22,
          color: '6E565C',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `${data.location}  |  ${data.email}  |  ${data.phone}`,
          size: 18,
          color: '4A3B3F',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `${data.website}${data.github ? `  |  ${data.github}` : ''}${data.linkedin ? `  |  ${data.linkedin}` : ''}`,
          size: 18,
          color: 'C27B76',
        }),
      ],
    }),
  );

  if (data.summary.trim()) {
    children.push(
      sectionHeading('EXECUTIVE SUMMARY'),
      new Paragraph({
        spacing: { after: 140 },
        children: [new TextRun({ text: data.summary, size: 20 })],
      }),
    );
  }

  if (data.education.length > 0) {
    children.push(sectionHeading('EDUCATION'));
    for (const edu of data.education) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: edu.qualification, bold: true, size: 21 }),
            new TextRun({ text: `  (${edu.period})`, size: 18, color: '6E565C' }),
          ],
        }),
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `${edu.institution}${edu.field ? ` — ${edu.field}` : ''}`,
              size: 19,
              color: '4A3B3F',
            }),
          ],
        }),
      );
    }
  }

  if (data.skills.length > 0) {
    children.push(sectionHeading('CORE COMPETENCIES'));
    for (const group of data.skills) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({ text: `${group.group.toUpperCase()}: `, bold: true, size: 19 }),
            new TextRun({ text: group.items.join(' · '), size: 19 }),
          ],
        }),
      );
    }
  }

  const projectsToInclude = isResume ? data.projects.slice(0, 4) : data.projects;

  if (projectsToInclude.length > 0) {
    children.push(sectionHeading(isResume ? 'KEY PRODUCTION PROJECTS' : 'SELECTED PROJECTS & SYSTEMS'));
    for (const proj of projectsToInclude) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: proj.title, bold: true, size: 21 }),
            new TextRun({ text: `  [${proj.year}]`, size: 18, color: 'C27B76' }),
          ],
        }),
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `${proj.summary}${proj.tech ? ` (${proj.tech})` : ''}`,
              size: 19,
              color: '4A3B3F',
            }),
          ],
        }),
      );
    }
  }

  if (data.experience.length > 0) {
    children.push(sectionHeading('EXPERIENCE & LEADERSHIP'));
    for (const exp of data.experience) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: `${exp.role} — ${exp.organization}`, bold: true, size: 21 }),
            new TextRun({ text: `  (${exp.period})`, size: 18, color: '6E565C' }),
          ],
        }),
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `${exp.summary || ''}${exp.location ? ` [${exp.location}]` : ''}`,
              size: 19,
              color: '4A3B3F',
            }),
          ],
        }),
      );
    }
  }

  if (!isResume && data.creativePractice) {
    children.push(
      sectionHeading('CREATIVE PRACTICE & EXHIBITIONS'),
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: data.creativePractice, size: 19, color: '4A3B3F' })],
      }),
    );
  }

  const doc = new Document({
    sections: [{ children }],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, filename.endsWith('.docx') ? filename : `${filename}.docx`);
}

export async function exportCardToDocx(
  card: CardExportData,
  qrDataUrl: string,
  filename: string,
): Promise<void> {
  const children: Paragraph[] = [
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: card.badge.toUpperCase(),
          bold: true,
          size: 18,
          color: 'C27B76',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: card.name,
          bold: true,
          size: 40,
          color: '381E24',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: card.role,
          size: 22,
          color: '6E565C',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: card.tagline,
          italics: true,
          size: 20,
          color: '381E24',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: `Email: ${card.email}`, size: 19 })],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: `Phone: ${card.phone}`, size: 19 })],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: `Location: ${card.location}`, size: 19 })],
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `Website / QR Target: ${card.qrUrl}`,
          bold: true,
          size: 19,
          color: 'C27B76',
        }),
      ],
    }),
  ];

  if (qrDataUrl) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 80 },
        children: [
          new ImageRun({
            data: dataUrlToUint8Array(qrDataUrl),
            transformation: { width: 150, height: 150 },
            type: 'png',
          }),
        ],
      }),
    );
  }

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, filename.endsWith('.docx') ? filename : `${filename}.docx`);
}
