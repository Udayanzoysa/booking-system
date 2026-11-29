// Seeds 1,000 historical sample bookings (1h & 2h slots, full paid slips, deposit slips, pending slips, rejected slips, cancelled & expired)
// plus 120 sample customers into the configured tenant (default: strikzclub-homagama) for pagination & search testing.
const { PrismaClient } = require('@prisma/client');
const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const SAMPLE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAMAAAABkCAYAAADw3X2HAAAABmJLR0QA/wD/AP+gvaeTAAAACXBIWXMAAA7EAAAOxAGVKw4bAAABOElEQVR4nO3BMQEAAADCoPVPbQdvoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4G4kAAQEjy7sNAAAAAElFTkSuQmCC',
  'base64',
);
const SAMPLE_PNG_SHA256 = createHash('sha256').update(SAMPLE_PNG).digest('hex');

const FIRST_NAMES = [
  'Kasun', 'Nuwan', 'Dilan', 'Tharindu', 'Chamara', 'Kavindu', 'Shehan', 'Ravindu', 'Isuru', 'Sahan',
  'Pasindu', 'Lahiru', 'Janith', 'Mahesh', 'Pramod', 'Chathura', 'Ashan', 'Harsha', 'Dilshan', 'Malith',
];
const LAST_NAMES = [
  'Perera', 'Silva', 'Fernando', 'Jayawardena', 'Wickramasinghe', 'Bandara', 'Senanayake', 'Rajapaksa', 'Gunawardena', 'Dissanayake',
  'Mendis', 'Ratnayake', 'Kumara', 'Herath', 'Liyanage', 'Pathirana',
];

async function writeAttachment(attachmentsRoot, bookingId, slipId) {
  const rel = path.posix.join('bookings', bookingId, `${slipId}.png`);
  const full = path.join(attachmentsRoot, ...rel.split('/'));
  await fs.promises.mkdir(path.dirname(full), { recursive: true });
  await fs.promises.writeFile(full, SAMPLE_PNG);
  return rel;
}

async function main() {
  const prisma = new PrismaClient();
  const slug = process.env.BOOTSTRAP_TENANT_SLUG || 'strikzclub-homagama';
  const attachmentsDir = process.env.ATTACHMENTS_DIR || path.join(process.cwd(), '.local-strikz', 'uploads');
  const targetBookings = 1000;
  const targetCustomers = 120;

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, name: true, currency: true },
    });
    if (!tenant) throw new Error(`Tenant "${slug}" not found. Start the API once so bootstrap runs.`);

    const [branch, policy, staffUsers, seq] = await Promise.all([
      prisma.branch.findFirst({ where: { tenantId: tenant.id, isActive: true }, select: { id: true, name: true, timeZone: true } }),
      prisma.cancellationPolicy.findFirst({ where: { tenantId: tenant.id, isActive: true }, select: { id: true } }),
      prisma.user.findMany({
        where: { tenantId: tenant.id, customer: { is: null }, isActive: true },
        select: { id: true, displayName: true, email: true },
        take: 10,
      }),
      prisma.invoiceSequence.findUnique({ where: { tenantId: tenant.id }, select: { nextNumber: true } }),
    ]);
    if (!branch) throw new Error('No active branch found.');
    if (!policy) throw new Error('No active cancellation policy found.');
    const activeLanes = await prisma.lane.findMany({
      where: { tenantId: tenant.id, branchId: branch.id, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    if (!activeLanes.length) throw new Error('No active ground/lane found.');
    if (!staffUsers.length) throw new Error('No staff users found.');

    const existingSampleBookings = await prisma.booking.count({
      where: { tenantId: tenant.id, conversationId: { startsWith: 'sample-1000:' } },
    });
    if (existingSampleBookings >= targetBookings && !process.argv.includes('--force')) {
      console.log(`Sample dataset already present (${existingSampleBookings} sample bookings). Pass --force to add another batch or clean first.`);
      return;
    }

    // 1. Seed 120 sample customers (reuse existing sample emails if already present)
    const existingCustomers = await prisma.customer.findMany({
      where: { tenantId: tenant.id, email: { endsWith: '@sample.strikz.test' } },
      select: { id: true, name: true, email: true, phone: true },
    });
    const customersToCreate = [];
    for (let i = existingCustomers.length; i < targetCustomers; i += 1) {
      const first = FIRST_NAMES[i % FIRST_NAMES.length];
      const last = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length];
      const num = String(i + 1).padStart(3, '0');
      customersToCreate.push({
        id: randomUUID(),
        tenantId: tenant.id,
        name: `${first} ${last} #${num}`,
        email: `${first.toLowerCase()}.${last.toLowerCase()}.${num}@sample.strikz.test`,
        phone: `+9477${String(1000000 + i * 7919).slice(-7)}`,
        walletBalance: i % 5 === 0 ? '1500.0000' : '0.0000',
      });
    }
    if (customersToCreate.length) {
      await prisma.customer.createMany({ data: customersToCreate });
    }
    const sampleCustomers = [...existingCustomers, ...customersToCreate];

    // 2. Find earliest existing SlotSchedule on each lane so we generate 1,000 non-overlapping historical slots before all real data
    const earliestByLane = new Map();
    for (const lane of activeLanes) {
      const earliest = await prisma.slotSchedule.findFirst({
        where: { tenantId: tenant.id, laneId: lane.id },
        orderBy: { startsAt: 'asc' },
        select: { startsAt: true },
      });
      const anchor = earliest ? new Date(earliest.startsAt.getTime() - 24 * 3600_000) : new Date(Date.now() - 48 * 3600_000);
      anchor.setUTCHours(23, 0, 0, 0);
      earliestByLane.set(lane.id, anchor.getTime());
    }

    const slotsData = [];
    const bookingsData = [];
    const slipsData = [];
    const txData = [];
    const invoicesData = [];
    const attachmentsQueue = [];

    let nextInvoiceNo = seq?.nextNumber ?? 1;
    const sources = ['WEB', 'WHATSAPP', 'PHONE', 'WALK_IN'];
    const now = Date.now();

    for (let idx = 0; idx < targetBookings; idx += 1) {
      const lane = activeLanes[idx % activeLanes.length];
      const isTwoHour = idx % 2 === 1;
      const durationMs = (isTwoHour ? 2 : 1) * 3600_000;
      const laneCursorEnd = earliestByLane.get(lane.id);
      const endsAt = new Date(laneCursorEnd);
      const startsAt = new Date(laneCursorEnd - durationMs);
      earliestByLane.set(lane.id, startsAt.getTime());

      const slotId = randomUUID();
      const bookingId = randomUUID();
      const customer = sampleCustomers[idx % sampleCustomers.length];
      const staff = staffUsers[idx % staffUsers.length];
      const reviewer = staffUsers[(idx + 1) % staffUsers.length];
      const totalNum = isTwoHour ? 6000 : 3000;
      const totalAmount = totalNum.toFixed(4);
      const halfAmount = (totalNum / 2).toFixed(4);
      const zeroAmount = '0.0000';
      const createdAt = new Date(Math.min(startsAt.getTime() - 3600_000, now - (idx + 1) * 60_000));

      slotsData.push({
        id: slotId,
        tenantId: tenant.id,
        laneId: lane.id,
        kind: 'BOOKABLE',
        isBookingRange: isTwoHour,
        startsAt,
        endsAt,
      });

      // Scenario distribution:
      // 0..3: Full Paid + Approved Bank Transfer Slip (40%)
      // 4..5: Deposit Paid (50%) + Approved Bank Transfer Slip (20%)
      // 6:    Pending Bank Transfer Slip (10%, half of which also have a replaced Rejected slip!)
      // 7:    Rejected Bank Transfer Slip + Cancelled/Held (10%)
      // 8:    Cancelled Booking (10%)
      // 9:    Expired Hold (10%)
      const bucket = idx % 10;
      let status = 'HELD';
      let paymentStatus = 'UNPAID';
      let depositRequired = zeroAmount;
      let amountPaid = zeroAmount;
      let holdExpiresAt = null;
      let cancelledAt = null;
      let cancelledById = null;
      let cancellationFee = null;
      let cancellationReason = null;

      if (bucket <= 3) {
        status = 'CONFIRMED';
        paymentStatus = 'FULLY_PAID';
        amountPaid = totalAmount;
        const slipId = randomUUID();
        slipsData.push({
          id: slipId,
          tenantId: tenant.id,
          bookingId,
          submittedById: staff.id,
          reviewedById: reviewer.id,
          idempotencyKey: `sample-slip-full-${bookingId}`,
          amount: totalAmount,
          currency: tenant.currency,
          reference: `FT-${String(100000 + idx)}`,
          fileName: `transfer-slip-${idx + 1}.png`,
          mimeType: 'image/png',
          fileSize: SAMPLE_PNG.length,
          fileSha256: SAMPLE_PNG_SHA256,
          storagePath: '',
          status: 'APPROVED',
          reviewNote: 'Verified full bank transfer receipt.',
          createdAt,
          reviewedAt: new Date(createdAt.getTime() + 600_000),
        });
        attachmentsQueue.push({ slipIndex: slipsData.length - 1, bookingId, slipId });

        txData.push({
          id: randomUUID(),
          tenantId: tenant.id,
          bookingId,
          recordedById: reviewer.id,
          type: 'COLLECTION',
          status: 'SUCCEEDED',
          method: idx % 8 === 0 ? 'ONLINE_GATEWAY' : 'BANK_TRANSFER',
          amount: totalAmount,
          currency: tenant.currency,
          idempotencyKey: `sample-tx-full-${bookingId}`,
          processedAt: new Date(createdAt.getTime() + 600_000),
          createdAt,
        });

        invoicesData.push({
          id: randomUUID(),
          tenantId: tenant.id,
          bookingId,
          branchId: branch.id,
          customerId: customer.id,
          issuedById: reviewer.id,
          number: nextInvoiceNo++,
          customerName: customer.name,
          customerEmail: customer.email,
          issuerName: reviewer.displayName,
          branchName: branch.name,
          branchTimeZone: branch.timeZone,
          laneName: lane.name,
          serviceStartsAt: startsAt,
          serviceEndsAt: endsAt,
          currency: tenant.currency,
          totalAmount,
          issuedAt: createdAt,
        });
      } else if (bucket === 4 || bucket === 5) {
        status = 'CONFIRMED';
        paymentStatus = 'DEPOSIT_PAID';
        depositRequired = halfAmount;
        amountPaid = halfAmount;
        const slipId = randomUUID();
        slipsData.push({
          id: slipId,
          tenantId: tenant.id,
          bookingId,
          submittedById: staff.id,
          reviewedById: reviewer.id,
          idempotencyKey: `sample-slip-dep-${bookingId}`,
          amount: halfAmount,
          currency: tenant.currency,
          reference: `ADV-${String(200000 + idx)}`,
          fileName: `advance-slip-${idx + 1}.png`,
          mimeType: 'image/png',
          fileSize: SAMPLE_PNG.length,
          fileSha256: SAMPLE_PNG_SHA256,
          storagePath: '',
          status: 'APPROVED',
          reviewNote: '50% advance payment verified.',
          createdAt,
          reviewedAt: new Date(createdAt.getTime() + 600_000),
        });
        attachmentsQueue.push({ slipIndex: slipsData.length - 1, bookingId, slipId });

        txData.push({
          id: randomUUID(),
          tenantId: tenant.id,
          bookingId,
          recordedById: reviewer.id,
          type: 'COLLECTION',
          status: 'SUCCEEDED',
          method: 'BANK_TRANSFER',
          amount: halfAmount,
          currency: tenant.currency,
          idempotencyKey: `sample-tx-dep-${bookingId}`,
          processedAt: new Date(createdAt.getTime() + 600_000),
          createdAt,
        });

        invoicesData.push({
          id: randomUUID(),
          tenantId: tenant.id,
          bookingId,
          branchId: branch.id,
          customerId: customer.id,
          issuedById: reviewer.id,
          number: nextInvoiceNo++,
          customerName: customer.name,
          customerEmail: customer.email,
          issuerName: reviewer.displayName,
          branchName: branch.name,
          branchTimeZone: branch.timeZone,
          laneName: lane.name,
          serviceStartsAt: startsAt,
          serviceEndsAt: endsAt,
          currency: tenant.currency,
          totalAmount,
          issuedAt: createdAt,
        });
      } else if (bucket === 6) {
        status = 'HELD';
        paymentStatus = 'UNPAID';
        depositRequired = halfAmount;
        holdExpiresAt = new Date(startsAt.getTime() - 900_000);
        if (idx % 20 === 6) {
          const oldSlipId = randomUUID();
          slipsData.push({
            id: oldSlipId,
            tenantId: tenant.id,
            bookingId,
            submittedById: staff.id,
            reviewedById: reviewer.id,
            idempotencyKey: `sample-slip-old-${bookingId}`,
            amount: halfAmount,
            currency: tenant.currency,
            reference: `OLD-${idx}`,
            fileName: `blurry-slip-${idx + 1}.png`,
            mimeType: 'image/png',
            fileSize: SAMPLE_PNG.length,
            fileSha256: SAMPLE_PNG_SHA256,
            storagePath: '',
            status: 'REJECTED',
            reviewNote: 'Replaced with a newer transfer slip.',
            createdAt,
            reviewedAt: new Date(createdAt.getTime() + 300_000),
          });
          attachmentsQueue.push({ slipIndex: slipsData.length - 1, bookingId, slipId: oldSlipId });
        }
        const pendingSlipId = randomUUID();
        slipsData.push({
          id: pendingSlipId,
          tenantId: tenant.id,
          bookingId,
          submittedById: staff.id,
          reviewedById: null,
          idempotencyKey: `sample-slip-pen-${bookingId}`,
          amount: idx % 20 === 6 ? totalAmount : halfAmount,
          currency: tenant.currency,
          reference: `PEN-${String(300000 + idx)}`,
          fileName: `pending-slip-${idx + 1}.png`,
          mimeType: 'image/png',
          fileSize: SAMPLE_PNG.length,
          fileSha256: SAMPLE_PNG_SHA256,
          storagePath: '',
          status: 'PENDING',
          reviewNote: null,
          createdAt: new Date(createdAt.getTime() + 600_000),
          reviewedAt: null,
        });
        attachmentsQueue.push({ slipIndex: slipsData.length - 1, bookingId, slipId: pendingSlipId });
      } else if (bucket === 7) {
        status = 'CANCELLED';
        paymentStatus = 'UNPAID';
        cancelledAt = new Date(createdAt.getTime() + 900_000);
        cancelledById = reviewer.id;
        cancellationFee = zeroAmount;
        cancellationReason = 'Transfer slip rejected (reference mismatch)';
        const rejSlipId = randomUUID();
        slipsData.push({
          id: rejSlipId,
          tenantId: tenant.id,
          bookingId,
          submittedById: staff.id,
          reviewedById: reviewer.id,
          idempotencyKey: `sample-slip-rej-${bookingId}`,
          amount: totalAmount,
          currency: tenant.currency,
          reference: `BAD-${idx}`,
          fileName: `rejected-slip-${idx + 1}.png`,
          mimeType: 'image/png',
          fileSize: SAMPLE_PNG.length,
          fileSha256: SAMPLE_PNG_SHA256,
          storagePath: '',
          status: 'REJECTED',
          reviewNote: 'Amount not credited to club statement.',
          createdAt,
          reviewedAt: new Date(createdAt.getTime() + 900_000),
        });
        attachmentsQueue.push({ slipIndex: slipsData.length - 1, bookingId, slipId: rejSlipId });
      } else if (bucket === 8) {
        status = 'CANCELLED';
        paymentStatus = 'UNPAID';
        cancelledAt = new Date(createdAt.getTime() + 1200_000);
        cancelledById = staff.id;
        cancellationFee = zeroAmount;
        cancellationReason = idx % 3 === 0 ? 'Customer rescheduled to another date' : 'Released by customer before payment';
      } else {
        status = 'EXPIRED';
        paymentStatus = 'UNPAID';
        holdExpiresAt = new Date(createdAt.getTime() + 900_000);
      }

      bookingsData.push({
        id: bookingId,
        tenantId: tenant.id,
        customerId: customer.id,
        slotId,
        cancellationPolicyId: policy.id,
        leadSource: sources[idx % sources.length],
        leadOwnerId: staff.id,
        creatorId: staff.id,
        headcount: 8 + (idx % 7),
        status,
        paymentStatus,
        currency: tenant.currency,
        totalAmount,
        depositRequired,
        amountPaid,
        holdExpiresAt,
        cancelledAt,
        cancelledById,
        cancellationFee,
        cancellationReason,
        conversationId: `sample-1000:${idx + 1}`,
        createdAt,
      });
    }

    // Write slip attachment PNG files in batches
    for (let i = 0; i < attachmentsQueue.length; i += 50) {
      await Promise.all(
        attachmentsQueue.slice(i, i + 50).map(async (item) => {
          slipsData[item.slipIndex].storagePath = await writeAttachment(attachmentsDir, item.bookingId, item.slipId);
        }),
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.slotSchedule.createMany({ data: slotsData });
      await tx.booking.createMany({ data: bookingsData });
      if (slipsData.length) await tx.bankTransferSlip.createMany({ data: slipsData });
      if (txData.length) await tx.paymentTransaction.createMany({ data: txData });
      if (invoicesData.length) await tx.invoice.createMany({ data: invoicesData });
      await tx.invoiceSequence.upsert({
        where: { tenantId: tenant.id },
        create: { tenantId: tenant.id, nextNumber: nextInvoiceNo },
        update: { nextNumber: nextInvoiceNo },
      });
    });

    console.log(
      `Seeded ${targetBookings} sample bookings (${slotsData.filter((s) => !s.isBookingRange).length}x 1h, ${slotsData.filter((s) => s.isBookingRange).length}x 2h), `
      + `${customersToCreate.length} new customers (${sampleCustomers.length} total sample customers), `
      + `${slipsData.length} transfer slips, ${txData.length} transactions, and ${invoicesData.length} invoices for tenant "${slug}".`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
