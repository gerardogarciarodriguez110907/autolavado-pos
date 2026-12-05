// Generador mínimo de PDF (texto y líneas) sin dependencias externas.
// Usa las fuentes estándar Helvetica con codificación WinAnsi para soportar acentos.

function encodeText(text) {
  const bytes = Buffer.from(String(text), 'latin1');
  let out = '';
  for (const b of bytes) {
    const ch = String.fromCharCode(b);
    if (ch === '(' || ch === ')' || ch === '\\') out += '\\' + ch;
    else if (b < 32 || b > 126) out += '\\' + b.toString(8).padStart(3, '0');
    else out += ch;
  }
  return out;
}

// Ancho aproximado de Helvetica para centrar/alinear (unidades de 1/1000 em).
function approxWidth(text, size, bold) {
  const avg = bold ? 0.58 : 0.53;
  return String(text).length * size * avg;
}

export class SimplePdf {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.ops = [];
  }

  color(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(3)).join(' ');
  }

  text(str, x, y, { size = 10, bold = false, color = '#1F2937', align = 'left' } = {}) {
    let px = x;
    if (align === 'center') px = x - approxWidth(str, size, bold) / 2;
    if (align === 'right') px = x - approxWidth(str, size, bold);
    this.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${this.color(color)} rg ${px.toFixed(2)} ${(this.height - y).toFixed(2)} Td (${encodeText(str)}) Tj ET`);
    return this;
  }

  line(x1, y1, x2, y2, color = '#E5E7EB', width = 0.8) {
    this.ops.push(`${this.color(color)} RG ${width} w ${x1} ${this.height - y1} m ${x2} ${this.height - y2} l S`);
    return this;
  }

  rect(x, y, w, h, fill) {
    this.ops.push(`${this.color(fill)} rg ${x} ${this.height - y - h} ${w} ${h} re f`);
    return this;
  }

  // title y lang hacen el PDF más accesible: el lector de pantalla anuncia el título y lee en español.
  toBuffer({ title = 'Documento', lang = 'es-MX' } = {}) {
    const content = this.ops.join('\n');
    const objects = [
      `<< /Type /Catalog /Pages 2 0 R /Lang (${encodeText(lang)}) /ViewerPreferences << /DisplayDocTitle true >> >>`,
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.width} ${this.height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
      `<< /Title (${encodeText(title)}) /Producer (Autolavado POS) >>`,
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objects.forEach((obj, i) => {
      offsets.push(Buffer.byteLength(pdf, 'latin1'));
      pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    });
    const xref = Buffer.byteLength(pdf, 'latin1');
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(pdf, 'latin1');
  }
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function formatLongDateTime(localDateTime) {
  const [d, t] = localDateTime.split(' ');
  const [y, m, day] = d.split('-').map(Number);
  return `${day} de ${MONTHS[m - 1]} de ${y} · ${t.slice(0, 5)}`;
}

export function formatMoney(value) {
  return '$' + Number(value).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function buildTicketPdf(sale) {
  const W = 260;
  const H = sale.cardCode ? 430 : 395;
  const pdf = new SimplePdf(W, H);
  const navy = '#113C5F';
  const muted = '#6B7A8C';
  const cx = W / 2;
  pdf.text('AUTOLAVADO', cx, 34, { size: 13, bold: true, color: navy, align: 'center' });
  pdf.text('Punto de venta', cx, 48, { size: 8, color: muted, align: 'center' });
  pdf.text('Venta registrada', cx, 78, { size: 14, bold: true, color: navy, align: 'center' });
  pdf.text(`Ticket digital · ${sale.folio}`, cx, 94, { size: 8.5, color: muted, align: 'center' });
  if (sale.status === 'cancelada') pdf.text('VENTA CANCELADA', cx, 108, { size: 9, bold: true, color: '#C2373A', align: 'center' });
  pdf.line(20, 116, W - 20, 116);
  let y = 136;
  const field = (label, value, bold = false) => {
    pdf.text(label.toUpperCase(), 20, y, { size: 7, color: muted });
    pdf.text(value, 20, y + 14, { size: bold ? 10.5 : 10, bold, color: '#1F2937' });
    y += 36;
  };
  field('Fecha y hora', formatLongDateTime(sale.createdAt));
  field('Atendió', sale.employeeName);
  field('Paquete', sale.packageName, true);
  pdf.text('Importe total', 20, y + 4, { size: 10, bold: true, color: '#1F2937' });
  pdf.text(formatMoney(sale.amount), W - 20, y + 6, { size: 17, bold: true, color: navy, align: 'right' });
  y += 26;
  if (sale.cardCode) {
    pdf.rect(20, y, W - 40, 36, '#EEF3F9');
    pdf.text(sale.cardCode, 28, y + 14, { size: 8.5, bold: true, color: navy });
    pdf.text(`${sale.visitNumber} de ${sale.visitsRequired} visitas`, W - 28, y + 14, { size: 8.5, bold: true, color: navy, align: 'right' });
    pdf.text(sale.isFree ? 'Lavado gratuito por promoción' : 'Visitas acumuladas al confirmar esta venta', 28, y + 27, { size: 7, color: muted });
    y += 50;
  } else {
    y += 10;
  }
  pdf.text('Ticket sin validez fiscal', cx, y, { size: 8, color: muted, align: 'center' });
  pdf.line(20, y + 14, W - 20, y + 14);
  pdf.text('Gracias por confiar en nuestro autolavado.', cx, y + 32, { size: 8, color: muted, align: 'center' });
  return pdf.toBuffer({ title: `Ticket ${sale.folio} · Autolavado`, lang: 'es-MX' });
}
