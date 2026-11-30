import type { Booking } from '../components/BookingDialog';

export type CustomerInvoicePdfInput = {
  booking: Booking;
  timeZone: string;
  contactPhone?: string;
  customerName?: string;
  customerPhone?: string | null;
  slipStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  slipAmount?: string | null;
  slipReference?: string | null;
};

function asciiText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function moneyText(amount: string | number, currency: string): string {
  const num = Number(amount || 0);
  return `${currency} ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDateEn(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function formatTimeEn(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

function digitsOnly(phone: string): string {
  const cleaned = phone.replace(/[^\d]/g, '');
  if (cleaned.startsWith('0')) return '94' + cleaned.slice(1);
  return cleaned || '94701261966';
}

export function buildBookingInvoicePdfBlob(input: CustomerInvoicePdfInput): Blob {
  const { booking, timeZone, contactPhone = '070 126 1966', customerName, customerPhone, slipStatus, slipAmount, slipReference } = input;
  const zone = booking.slot?.timeZone ?? timeZone;
  const ref = booking.id.slice(0, 8).toUpperCase();
  const total = Number(booking.totalAmount);
  const paid = Number(booking.amountPaid);
  const due = Number(booking.balanceDue);
  const isPaidFull = due <= 0 && booking.paymentStatus === 'FULLY_PAID';
  const isAdvance = !isPaidFull && (paid > 0 || slipStatus === 'PENDING');

  const docHeading = isPaidFull
    ? 'BOOKING INVOICE - PAID IN FULL'
    : isAdvance
      ? 'ADVANCE BOOKING INVOICE - BALANCE DUE'
      : 'BOOKING PAYMENT INVOICE';

  const statusText = isPaidFull
    ? 'PAID IN FULL (CONFIRMED)'
    : paid > 0
      ? 'ADVANCE PAID - BALANCE DUE ON ARRIVAL / BEFORE SESSION'
      : slipStatus === 'PENDING'
        ? 'TRANSFER SLIP SUBMITTED - PENDING STAFF APPROVAL'
        : 'PAYMENT PENDING';

  const sessionDate = booking.slot ? formatDateEn(booking.slot.startsAt, zone) : '-';
  const sessionTime = booking.slot ? `${formatTimeEn(booking.slot.startsAt, zone)} - ${formatTimeEn(booking.slot.endsAt, zone)}` : '-';
  const issuedAt = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
  }).format(new Date());

  const commands: string[] = [];
  const textLine = (font: 'F1' | 'F2', size: number, x: number, y: number, text: string, rgb = '0.09 0.13 0.10') => {
    commands.push(`${rgb} rg BT /${font} ${size} Tf ${x} ${y} Td (${asciiText(text)}) Tj ET`);
  };
  const rect = (x: number, y: number, w: number, h: number, fillRgb: string) => {
    commands.push(`${fillRgb} rg ${x} ${y} ${w} ${h} re f`);
  };

  // Top dark banner
  rect(40, 722, 515, 80, '0.08 0.10 0.08');
  textLine('F2', 20, 58, 770, 'STRIKZ CLUB - HOMAGAMA', '0.76 0.98 0.26');
  textLine('F1', 10, 58, 750, '24-Hour Indoor Soft Ball Cricket Arena | Pitipana, Homagama (Near NSBM)', '0.90 0.93 0.88');
  textLine('F1', 10, 58, 735, `WhatsApp / Club Hotline: ${contactPhone}`, '0.80 0.85 0.78');

  // Document heading & status banner
  textLine('F2', 15, 44, 690, docHeading);
  textLine('F1', 10, 44, 672, `Invoice / Booking Ref: #${ref}     Issued: ${issuedAt}`);

  rect(40, 628, 515, 28, isPaidFull ? '0.88 0.97 0.89' : isAdvance ? '1.00 0.96 0.80' : '0.99 0.90 0.89');
  textLine('F2', 10, 52, 638, `STATUS: ${statusText}`, isPaidFull ? '0.10 0.42 0.20' : isAdvance ? '0.52 0.30 0.05' : '0.60 0.11 0.11');

  // Customer & Session Details box
  rect(40, 515, 515, 98, '0.96 0.97 0.94');
  textLine('F2', 11, 54, 594, 'PLAYER & SESSION DETAILS');
  textLine('F1', 10, 54, 574, `Customer Name: ${customerName || booking.customerName || 'Player'}`);
  textLine('F1', 10, 54, 558, `Contact Phone: ${customerPhone || 'Provided at club / booking'}`);
  textLine('F1', 10, 54, 542, `Ground: ${booking.slot?.laneName || 'Indoor Turf'} (Indoor Soft Ball Cricket)`);
  textLine('F1', 10, 54, 526, `Session Date & Time: ${sessionDate}  |  ${sessionTime} (${zone})`);

  // Payment Summary box
  rect(40, 360, 515, 136, '0.95 0.96 0.93');
  textLine('F2', 11, 54, 476, 'PAYMENT BREAKDOWN');
  textLine('F1', 11, 54, 452, 'Total Session Amount:');
  textLine('F2', 11, 390, 452, moneyText(total, booking.currency));

  textLine('F1', 11, 54, 430, 'Verified Amount Paid:');
  textLine('F2', 11, 390, 430, moneyText(paid, booking.currency));

  if (slipStatus === 'PENDING' && slipAmount) {
    textLine('F1', 10, 54, 410, `Bank Slip Pending Review${slipReference ? ` (${slipReference})` : ''}:`);
    textLine('F2', 10, 390, 410, moneyText(slipAmount, booking.currency), '0.55 0.35 0.05');
  }

  rect(48, 370, 499, 28, isPaidFull ? '0.88 0.97 0.89' : '1.00 0.95 0.82');
  if (isPaidFull) {
    textLine('F2', 12, 58, 380, 'PAYMENT STATUS:', '0.10 0.42 0.20');
    textLine('F2', 13, 390, 380, 'PAID IN FULL (SETTLED)', '0.10 0.42 0.20');
  } else {
    textLine('F2', 12, 58, 380, 'REMAINING BALANCE DUE:');
    textLine('F2', 13, 390, 380, moneyText(due, booking.currency), '0.68 0.14 0.14');
  }

  // Footer
  textLine('F1', 9.5, 44, 326, 'Important: Present this invoice at Pitipana Indoor Ground or forward the downloaded PDF to our WhatsApp hotline.');
  textLine('F1', 9.5, 44, 310, `WhatsApp Hotline: ${contactPhone}  |  Web: https://strikzclub.techwing.cloud`);

  const content = commands.join('\n') + '\n';
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadBookingInvoicePdf(input: CustomerInvoicePdfInput): string {
  const ref = input.booking.id.slice(0, 8).toUpperCase();
  const filename = `Strikz-Invoice-${ref}.pdf`;
  const blob = buildBookingInvoicePdfBlob(input);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

export function sendBookingPdfToWhatsApp(input: CustomerInvoicePdfInput): void {
  const filename = downloadBookingInvoicePdf(input);
  const { booking, timeZone, contactPhone = '070 126 1966', customerName, customerPhone, slipStatus, slipAmount } = input;
  const zone = booking.slot?.timeZone ?? timeZone;
  const ref = booking.id.slice(0, 8).toUpperCase();
  const due = Number(booking.balanceDue);
  const paid = Number(booking.amountPaid);
  const total = Number(booking.totalAmount);
  const sessionText = booking.slot
    ? `${formatDateEn(booking.slot.startsAt, zone)} ${formatTimeEn(booking.slot.startsAt, zone)}-${formatTimeEn(booking.slot.endsAt, zone)}`
    : `#${ref}`;

  const lines = [
    `*Strikz Club Homagama - Booking Invoice #${ref}*`,
    `Player: ${customerName || booking.customerName || 'Player'}${customerPhone ? ` (${customerPhone})` : ''}`,
    `Ground: ${booking.slot?.laneName || 'Indoor Turf'}`,
    `Session: ${sessionText}`,
    `Total: ${moneyText(total, booking.currency)}`,
    `Paid: ${moneyText(paid, booking.currency)}`,
    ...(slipStatus === 'PENDING' && slipAmount ? [`Submitted Slip: ${moneyText(slipAmount, booking.currency)} (Pending verification)`] : []),
    ...(due <= 0 ? ['Status: PAID IN FULL (Confirmed)'] : [`Balance Due: ${moneyText(due, booking.currency)}`]),
    `Attached PDF: ${filename}`,
  ];
  const waUrl = `https://wa.me/${digitsOnly(contactPhone)}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
}
