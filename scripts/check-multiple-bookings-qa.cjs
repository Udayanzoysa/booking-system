// End-to-end QA suite for multiple concurrent/contiguous/sequential bookings, advance vs. full payment settlement,
// invoice settlement balances, and hold/privacy isolation against the local sample Postgres DB.
require('reflect-metadata');
const assert = require('node:assert/strict');
const { createHash, randomUUID, randomBytes } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { NestFactory, HttpAdapterHost } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { AppModule } = require('../dist/app.module');
const { PrismaService } = require('../dist/prisma/prisma.service');
const { PrismaExceptionFilter } = require('../dist/prisma/prisma-exception.filter');
const { hashPassword } = require('../dist/auth/password');
const { PermissionCode, WEB_CUSTOMER_ROLE_NAME } = require('../dist/rbac/permissions');
const { requireSampleDatabase } = require('../dist/sample-database');

async function main() {
  requireSampleDatabase();
  const slug = 'qa-multi-' + randomUUID();
  const secret = randomUUID();
  const attachmentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'strikz-qa-multi-'));
  Object.assign(process.env, {
    PAYHERE_SANDBOX_ENABLED: '1',
    PAYHERE_TENANT_SLUG: slug,
    PAYHERE_MERCHANT_ID: 'QA_MERCHANT_001',
    PAYHERE_MERCHANT_SECRET: secret,
    PAYHERE_NOTIFY_URL: 'https://example.test/api/payments/payhere/notify',
    PAYMENT_RETURN_ORIGIN: 'http://127.0.0.1:32085',
    TECHWING_QUICK_DEMO: '0',
    PAYMENT_SETTINGS_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    ATTACHMENTS_DIR: attachmentDir,
  });

  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new PrismaExceptionFilter(app.get(HttpAdapterHost)));
  await app.listen(0, '127.0.0.1');
  const origin = await app.getUrl();
  const prisma = app.get(PrismaService);
  let tenantId;
  let passed = 0;

  async function req(urlPath, token, body, method = 'POST', expected = 201) {
    const isForm = body instanceof FormData;
    const res = await fetch(origin + '/api' + urlPath, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (expected !== null) {
      assert.equal(res.status, expected, `${method} ${urlPath} expected ${expected}, got ${res.status}: ${text}`);
    }
    passed++;
    return { status: res.status, data };
  }

  function signPayHere(orderId, amount, statusCode = '2', currency = 'LKR', paymentId = 'QA-PH-' + randomUUID()) {
    const md5Hex = (v) => createHash('md5').update(v).digest('hex').toUpperCase();
    const md5sig = md5Hex('QA_MERCHANT_001' + orderId + amount + currency + statusCode + md5Hex(secret));
    return { merchant_id: 'QA_MERCHANT_001', order_id: orderId, payment_id: paymentId, payhere_amount: amount, payhere_currency: currency, status_code: statusCode, md5sig };
  }

  try {
    const adminPassword = 'QaAdminPassword#123';
    const tenant = await prisma.tenant.create({ data: { slug, name: 'QA Multi Booking Arena', currency: 'LKR', unpaidHoldMinutes: 30 } });
    tenantId = tenant.id;
    const perms = await prisma.permission.createManyAndReturn({ data: Object.values(PermissionCode).map((code) => ({ tenantId, code })) });
    const adminRole = await prisma.role.create({ data: { tenantId, name: 'Admin' } });
    await prisma.rolePermission.createMany({ data: perms.map((p) => ({ tenantId, roleId: adminRole.id, permissionId: p.id })) });
    const webRole = await prisma.role.create({ data: { tenantId, name: WEB_CUSTOMER_ROLE_NAME } });
    await prisma.rolePermission.createMany({ data: perms.filter((p) => p.code === PermissionCode.CREATE_UNPAID_HOLD).map((p) => ({ tenantId, roleId: webRole.id, permissionId: p.id })) });
    const adminUser = await prisma.user.create({ data: { tenantId, email: 'qa-admin@strikz.test', displayName: 'QA Admin', passwordHash: await hashPassword(adminPassword) } });
    await prisma.userRole.create({ data: { tenantId, userId: adminUser.id, roleId: adminRole.id } });
    const branch = await prisma.branch.create({ data: { tenantId, name: 'Pitipana', code: 'PIT', timeZone: 'Asia/Colombo', isActive: true, webLeadOwnerId: adminUser.id } });
    const lane = await prisma.lane.create({ data: { tenantId, branchId: branch.id, name: 'Full Turf', type: 'TURF_NET', isActive: true } });
    await prisma.lanePricingRule.createMany({
      data: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map((dayOfWeek) => ({
        tenantId, laneId: lane.id, dayOfWeek, tier: 'OFF_PEAK', startMinute: 0, endMinute: 1440, pricePerHour: '3000',
      })),
    });
    const policy = await prisma.cancellationPolicy.create({ data: { tenantId, name: 'Standard' } });
    await prisma.cancellationPolicyTier.create({ data: { policy: { connect: { id: policy.id } }, minimumNoticeMinutes: 0, feeType: 'FREE' } });

    const adminToken = (await req('/auth/login', null, { tenantSlug: slug, email: 'qa-admin@strikz.test', password: adminPassword }, 'POST', 200)).data.accessToken;
    const custAToken = (await req('/auth/register', null, { tenantSlug: slug, email: 'player-a@strikz.test', displayName: 'Player A', password: 'PlayerA12', phone: '0771112233' }, 'POST', 201)).data.accessToken;
    const custBToken = (await req('/auth/register', null, { tenantSlug: slug, email: 'player-b@strikz.test', displayName: 'Player B', password: 'PlayerB12', phone: '0774445566' }, 'POST', 201)).data.accessToken;

    // Configure 50% advance payment & bank transfer + PayHere
    await req('/payments/settings', adminToken, {
      advancePaymentEnabled: true,
      advanceType: 'PERCENT',
      advanceValue: '50',
      bankTransferEnabled: true,
      bankName: 'Commercial Bank',
      accountName: 'Strikz Club',
      accountNumber: '1234567890',
      payhereEnabled: true,
      payhereSandbox: true,
      payhereMerchantId: 'QA_MERCHANT_001',
      payhereMerchantSecret: secret,
      payhereNotifyUrl: 'https://example.test/api/payments/payhere/notify',
      payhereReturnOrigin: 'http://127.0.0.1:32085',
    }, 'PUT', 200);

    // Find next upcoming Monday and Saturday in the future
    const now = new Date();
    const daysToMon = ((1 - now.getUTCDay() + 7) % 7) || 7;
    const mon = new Date(now.getTime() + daysToMon * 86_400_000).toISOString().slice(0, 10);
    const sat = new Date(Date.parse(mon + 'T00:00:00Z') + 5 * 86_400_000).toISOString().slice(0, 10);

    await req(`/lanes/${lane.id}/slots/generate`, adminToken, { startDate: mon, days: 7, replaceUnbookedWeekendNight: true }, 'POST', 201);

    const availRes = await req(`/public/tenants/${slug}/branches/${branch.id}/availability?startsAt=${mon}T00:00:00%2B05:30&endsAt=${sat}T23:59:59%2B05:30`, null, undefined, 'GET', 200);
    const allSlots = availRes.data.slots;
    const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });
    const hrFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

    // 1. QA: Multi-hour weekday booking by Player A (3 consecutive 1-hour slots: 16:00-19:00 = LKR 9,000, 50% advance = 4,500)
    const mon3Slots = allSlots.filter((s) => dayFmt.format(new Date(s.startsAt)) === mon && ['16:00', '17:00', '18:00'].includes(hrFmt.format(new Date(s.startsAt)))).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    assert.equal(mon3Slots.length, 3, 'Expected 3 weekday slots on Monday 16:00-19:00');
    const multiBookingA = (await req('/bookings', custAToken, { slotIds: mon3Slots.map((s) => s.id) }, 'POST', 201)).data;
    assert.equal(Number(multiBookingA.totalAmount), 9000, '3h weekday range should total LKR 9,000');
    assert.equal(Number(multiBookingA.depositRequired), 4500, '50% advance should be LKR 4,500');

    // 2. QA: Overlapping double-booking race on one of those weekday hours must return 409/400 (cannot double-book)
    const conflictMon = await req('/bookings', custBToken, { slotId: mon3Slots[1].id }, 'POST', null);
    assert.ok([400, 409].includes(conflictMon.status), `Expected conflict status on already-booked sub-slot, got ${conflictMon.status}`);

    // 3. QA: Weekend multiple 2-hour night blocks booked by same user + concurrent race by two players
    const satSlots = allSlots.filter((s) => dayFmt.format(new Date(s.startsAt)) === sat).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const sat5to9 = satSlots.filter((s) => ['17:00', '19:00'].includes(hrFmt.format(new Date(s.startsAt))));
    const sat9to11 = satSlots.find((s) => hrFmt.format(new Date(s.startsAt)) === '21:00');
    const sat11to1 = satSlots.find((s) => hrFmt.format(new Date(s.startsAt)) === '23:00');
    assert.equal(sat5to9.length, 2, 'Expected 2 fixed 2h weekend night slots 17:00-19:00 & 19:00-21:00');
    assert.ok(sat9to11 && sat11to1, 'Expected 21:00-23:00 and 23:00-01:00 weekend blocks');

    // Race between Player A and Player B on sat5to9 (4 hours total)
    const [raceA, raceB] = await Promise.all([
      req('/bookings', custAToken, { slotIds: sat5to9.map((s) => s.id) }, 'POST', null),
      req('/bookings', custBToken, { slotIds: sat5to9.map((s) => s.id) }, 'POST', null),
    ]);
    const winner = raceA.status === 201 ? { token: custAToken, booking: raceA.data } : { token: custBToken, booking: raceB.data };
    const loserStatus = raceA.status === 201 ? raceB.status : raceA.status;
    assert.equal(raceA.status === 201 || raceB.status === 201, true, 'One concurrent weekend multi-slot booking must win');
    assert.ok([400, 409].includes(loserStatus), `Losing concurrent race must fail cleanly, got ${loserStatus}`);
    assert.equal(Number(winner.booking.totalAmount), 12000, '4h weekend night range should total LKR 12,000');

    // Player A also holds 21:00-23:00, Player B holds 23:00-01:00 independently
    const bookingSat9 = (await req('/bookings', custAToken, { slotId: sat9to11.id }, 'POST', 201)).data;
    const bookingSat11 = (await req('/bookings', custBToken, { slotId: sat11to1.id }, 'POST', 201)).data;
    assert.equal(Number(bookingSat9.totalAmount), 6000);
    assert.equal(Number(bookingSat11.totalAmount), 6000);

    // 4. QA: Customer listing & privacy isolation across multiple bookings
    const listA = (await req('/bookings?limit=20', custAToken, undefined, 'GET', 200)).data.bookings;
    const listB = (await req('/bookings?limit=20', custBToken, undefined, 'GET', 200)).data.bookings;
    assert.ok(listA.some((b) => b.id === multiBookingA.id) && listA.some((b) => b.id === bookingSat9.id), 'Player A sees all their own bookings');
    assert.ok(!listA.some((b) => b.id === bookingSat11.id), 'Player A must never see Player B bookings');
    assert.ok(listB.some((b) => b.id === bookingSat11.id) && !listB.some((b) => b.id === multiBookingA.id), 'Player B sees only own bookings');

    // 5. QA: Advance payment -> Partial invoice shows Due Amount; Full payment -> Settled invoice shows 0 due / SETTLED!
    const slipForm = new FormData();
    slipForm.append('amount', '6000');
    slipForm.append('reference', 'QA-ADV-001');
    slipForm.append('idempotencyKey', randomUUID());
    slipForm.append('attachment', new Blob([Buffer.from('%PDF-1.4\n%qa')], { type: 'application/pdf' }), 'adv.pdf');
    const slip = (await req(`/payments/${winner.booking.id}/bank-transfer-slips`, winner.token, slipForm, 'POST', 201)).data;
    await req(`/payments/bank-transfer-slips/${slip.id}/review`, adminToken, { decision: 'APPROVED' }, 'POST', 201);

    const invPartial = (await req(`/invoices/booking/${winner.booking.id}`, adminToken, undefined, 'POST', 201)).data;
    assert.equal(invPartial.settlementStatus, 'PARTIAL', 'Advance-paid booking invoice must be PARTIAL');
    assert.equal(Number(invPartial.amountDue), 6000, 'Partial invoice must report remaining 6000 balance due');

    // Full payment on bookingSat11 via PayHere notify
    const phFull = (await req(`/payments/${bookingSat11.id}/payhere`, custBToken, {
      amount: '6000.00',
      idempotencyKey: randomUUID(),
      billingAddress: 'Pitipana',
      billingCity: 'Homagama',
      billingPhone: '0774445566',
    }, 'POST', 201)).data;
    await req('/payments/payhere/notify', null, signPayHere(phFull.fields.order_id, phFull.fields.amount), 'POST', 200);
    const invFull = (await req(`/invoices/booking/${bookingSat11.id}`, adminToken, undefined, 'POST', 201)).data;
    assert.equal(invFull.settlementStatus, 'SETTLED', 'Full-paid booking invoice must be SETTLED');
    assert.equal(Number(invFull.amountDue), 0, 'Settled booking invoice must have 0 amountDue');

    // 6. QA: Cancel multi-hour booking and confirm all 3 hours become bookable again
    await req(`/bookings/${multiBookingA.id}/cancel`, custAToken, { reason: 'QA release test' }, 'POST', 201);
    const reavail = (await req(`/public/tenants/${slug}/branches/${branch.id}/availability?startsAt=${mon}T00:00:00%2B05:30&endsAt=${mon}T23:59:59%2B05:30`, null, undefined, 'GET', 200)).data.slots;
    const restored = reavail.filter((s) => s.status === 'AVAILABLE' && ['16:00', '17:00', '18:00'].includes(hrFmt.format(new Date(s.startsAt))));
    assert.equal(restored.length, 3, 'Cancelling a merged 3h range should cleanly restore all 3 contiguous 1h slots for booking');

    console.log(`Passed ${passed} Multiple-Booking QA checks: weekday 3h contiguous drag-ranges, weekend 2h night multi-blocks, concurrent double-booking 409 isolation, per-player hold privacy, advance partial invoice (6000 due), full settlement invoice (SETTLED / 0 due), and cancellation slot restoration.`);
  } finally {
    await app.close();
    if (tenantId) await prisma.tenant.delete({ where: { id: tenantId } }).catch(() => {});
    fs.rmSync(attachmentDir, { recursive: true, force: true });
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
