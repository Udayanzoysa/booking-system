"use client";

import { CalendarDays, ChevronRight, Hash, ListFilter, Plus, Search, User, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { bookingLabel, bookingState, formatBookingDate, formatBookingMoney, formatBookingTime, type Booking, type BookingOption } from "./BookingDialog";
import type { CalendarLane } from "./Calendar";
import { PaginationBar } from "./PaginationBar";

export type BookingFilterStatus = "all" | "confirmed" | "held" | "past";
export type BookingPaymentFilter = "all" | Booking["paymentStatus"];

export type BookingFilters = {
  bookingId: string;
  customerQuery: string;
  status: BookingFilterStatus;
  paymentStatus: BookingPaymentFilter;
  leadOwnerId: string;
};

export const emptyBookingFilters: BookingFilters = {
  bookingId: "",
  customerQuery: "",
  status: "all",
  paymentStatus: "all",
  leadOwnerId: "",
};

export type BookingListProps = {
  bookings: Booking[];
  lanes: CalendarLane[];
  timezone: string;
  staff: boolean;
  onSelect: (booking: Booking) => void;
  onCreate?: () => void;
  nextPage?: () => void;
  loading?: boolean;
  customers?: BookingOption[];
  leadOwners?: BookingOption[];
  filters?: BookingFilters;
  onSearch?: (next: BookingFilters) => void;
  pagination?: {
    page: number;
    totalPages: number;
    total: number;
    limit: number;
    onPageChange: (page: number) => void;
    onLimitChange: (limit: number) => void;
  };
};

const paymentLabels: Record<Booking["paymentStatus"], string> = {
  FULLY_PAID: "Fully paid",
  DEPOSIT_PAID: "Deposit paid",
  UNPAID: "Unpaid",
};

function matchesBookingId(id: string, rawQuery: string) {
  const cleaned = rawQuery.trim().replace(/^#/, "").replace(/-/g, "").toLowerCase();
  if (!cleaned) return true;
  const normalizedId = id.replace(/-/g, "").toLowerCase();
  return normalizedId.startsWith(cleaned) || normalizedId.includes(cleaned);
}

function matchesCustomer(booking: Booking, customers: BookingOption[], rawQuery: string) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const compactQ = q.replace(/[\s()-]/g, "");
  const phoneTargets = new Set([q, compactQ]);
  if (/^0\d{6,14}$/.test(compactQ)) phoneTargets.add("+94" + compactQ.slice(1));
  if (/^\+94\d{6,12}$/.test(compactQ)) phoneTargets.add("0" + compactQ.slice(3));
  const title = bookingLabel(booking, customers).toLowerCase();
  const email = (booking.customerEmail ?? "").toLowerCase();
  const phone = (booking.customerPhone ?? "").toLowerCase();
  if (title.includes(q) || email.includes(q)) return true;
  return [...phoneTargets].some((variant) => variant && phone.includes(variant));
}

export function BookingList({
  bookings, lanes, timezone, staff, onSelect, onCreate, nextPage, loading, customers = [], leadOwners = [],
  filters, onSearch, pagination,
}: BookingListProps) {
  const [localApplied, setLocalApplied] = useState<BookingFilters>(filters ?? emptyBookingFilters);
  const applied = filters ?? localApplied;
  const [draft, setDraft] = useState<BookingFilters>(applied);

  useEffect(() => {
    if (filters) setDraft(filters);
  }, [filters]);

  const laneNames = new Map(lanes.map(({ id, name }) => [id, name]));
  const leadOwnerNames = new Map(leadOwners.map(({ id, name }) => [id, name]));
  for (const booking of bookings) {
    if (booking.leadOwnerName) leadOwnerNames.set(booking.leadOwnerId, booking.leadOwnerName);
  }
  const leadOwnerOptions = [...leadOwnerNames.entries()].sort(([, a], [, b]) => a.localeCompare(b));

  const filtered = Boolean(
    applied.bookingId.trim()
    || applied.customerQuery.trim()
    || applied.status !== "all"
    || applied.paymentStatus !== "all"
    || applied.leadOwnerId,
  );
  const draftDirty = Boolean(
    draft.bookingId.trim()
    || draft.customerQuery.trim()
    || draft.status !== "all"
    || draft.paymentStatus !== "all"
    || draft.leadOwnerId,
  );

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized: BookingFilters = {
      bookingId: draft.bookingId.trim(),
      customerQuery: draft.customerQuery.trim(),
      status: draft.status,
      paymentStatus: draft.paymentStatus,
      leadOwnerId: draft.leadOwnerId,
    };
    if (onSearch) onSearch(normalized);
    else setLocalApplied(normalized);
  }

  function clearAll() {
    setDraft(emptyBookingFilters);
    if (onSearch) onSearch(emptyBookingFilters);
    else setLocalApplied(emptyBookingFilters);
  }

  const visible = bookings.filter((booking) => {
    if (applied.status === "confirmed" && booking.status !== "CONFIRMED") return false;
    if (applied.status === "held" && booking.status !== "HELD") return false;
    if (applied.status === "past" && !["COMPLETED", "CANCELLED", "EXPIRED"].includes(booking.status)) return false;
    if (applied.paymentStatus !== "all" && booking.paymentStatus !== applied.paymentStatus) return false;
    if (applied.leadOwnerId && staff && booking.leadOwnerId !== applied.leadOwnerId) return false;
    if (applied.bookingId && !matchesBookingId(booking.id, applied.bookingId)) return false;
    if (applied.customerQuery && !matchesCustomer(booking, customers, applied.customerQuery)) return false;
    return true;
  }).sort((a, b) => (b.slot?.startsAt ?? "").localeCompare(a.slot?.startsAt ?? ""));

  return <section className="bk-list-page">
    <header className="bk-list-heading">
      <div>
        <h1>{staff ? "Bookings" : "My reservations"}</h1>
        <p>{staff ? "Search by booking ID, customer name, email or mobile, and combine status filters." : "Review, reschedule or cancel your bookings."}</p>
      </div>
      {onCreate && <button type="button" className="bk-primary" onClick={onCreate}><Plus size={17} /> {staff ? "New booking" : "Find a slot"}</button>}
    </header>
    <div className="bk-list-card">
      <form className="bk-list-toolbar" onSubmit={submitSearch}>
        <label className="bk-list-search bk-id-search">
          <Hash size={15} />
          <input
            type="search"
            value={draft.bookingId}
            onChange={(event) => setDraft((cur) => ({ ...cur, bookingId: event.target.value }))}
            placeholder="Booking ID (e.g. #D587C503)"
            aria-label="Search by booking ID"
          />
        </label>
        <label className="bk-list-search">
          <User size={16} />
          <input
            type="search"
            value={draft.customerQuery}
            onChange={(event) => setDraft((cur) => ({ ...cur, customerQuery: event.target.value }))}
            placeholder={staff ? "Customer name, email or mobile" : "Search reservations"}
            aria-label="Search by customer name, email, or mobile"
          />
        </label>
        <label className="bk-list-filter">
          <ListFilter size={16} />
          <select value={draft.status} onChange={(event) => setDraft((cur) => ({ ...cur, status: event.target.value as BookingFilterStatus }))} aria-label="Filter by booking status">
            <option value="all">All statuses</option>
            <option value="confirmed">Reserved or paid</option>
            <option value="held">Tentative holds</option>
            <option value="past">Closed bookings</option>
          </select>
        </label>
        <label className="bk-list-filter">
          <ListFilter size={16} />
          <select value={draft.paymentStatus} onChange={(event) => setDraft((cur) => ({ ...cur, paymentStatus: event.target.value as BookingPaymentFilter }))} aria-label="Filter by booking payment status">
            <option value="all">All payment states</option>
            <option value="FULLY_PAID">Fully paid</option>
            <option value="DEPOSIT_PAID">Deposit paid</option>
            <option value="UNPAID">Unpaid</option>
          </select>
        </label>
        {staff && leadOwnerOptions.length > 0 && (
          <label className="bk-list-filter">
            <ListFilter size={16} />
            <select value={draft.leadOwnerId} onChange={(event) => setDraft((cur) => ({ ...cur, leadOwnerId: event.target.value }))} aria-label="Filter by lead owner">
              <option value="">All lead owners</option>
              {leadOwnerOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        <div className="bk-toolbar-actions">
          <button type="submit" className="bk-primary bk-search-btn" disabled={loading}>
            <Search size={15} /> Search
          </button>
          {(filtered || draftDirty) && (
            <button type="button" className="bk-secondary bk-clear-btn" onClick={clearAll} disabled={loading} aria-label="Clear booking filters">
              <X size={14} /> Clear
            </button>
          )}
        </div>
      </form>
      {visible.length > 0 ? <div className="bk-table-scroll">
        <table className="bk-table">
          <thead><tr><th scope="col">{staff ? "Booking" : "Reservation"}</th><th scope="col">Lane and time</th><th scope="col">Status</th><th scope="col">Paid / total</th><th scope="col"><span className="bk-sr-only">Actions</span></th></tr></thead>
          <tbody>{visible.map((booking) => {
            const state = bookingState(booking);
            const title = bookingLabel(booking, customers);
            const lane = booking.slot ? laneNames.get(booking.slot.laneId) : undefined;
            const contactSummary = [booking.customerPhone, booking.customerEmail].filter(Boolean).join(" · ");
            return <tr key={booking.id}>
              <td>
                <strong>{staff ? title : (lane ?? title)}</strong>
                <span>#{booking.id.slice(0, 8).toUpperCase()} · {booking.headcount} {booking.headcount === 1 ? "player" : "players"}</span>
                {staff && contactSummary && <span>{contactSummary}</span>}
                {staff && <span>Lead owner · {leadOwnerNames.get(booking.leadOwnerId) ?? "Assigned staff"}</span>}
              </td>
              <td>
                {booking.slot ? <>
                  <strong>{staff ? (lane ?? "Scheduled lane") : formatBookingDate(booking.slot.startsAt, timezone)}</strong>
                  <span>{staff ? formatBookingDate(booking.slot.startsAt, timezone) + " · " : ""}{formatBookingTime(booking.slot.startsAt, timezone)}–{formatBookingTime(booking.slot.endsAt, timezone)}</span>
                </> : <span>—</span>}
              </td>
              <td>
                <span className={"bk-state bk-state-" + state.tone}>{state.label}</span>
                {state.label !== "Paid" && <span>{paymentLabels[booking.paymentStatus]}</span>}
              </td>
              <td><strong>{formatBookingMoney(booking.amountPaid, booking.currency)}</strong><span>of {formatBookingMoney(booking.totalAmount, booking.currency)}</span></td>
              <td><button className="bk-row-action" type="button" aria-label={"View booking " + booking.id.slice(0, 8)} onClick={() => onSelect(booking)}>View <ChevronRight size={16} /></button></td>
            </tr>;
          })}</tbody>
        </table>
      </div> : <div className="bk-empty" role="status">
        <CalendarDays size={24} />
        <strong>{loading ? "Searching bookings…" : filtered ? "No bookings match your search criteria" : "No bookings to show"}</strong>
        {!loading && filtered && <button type="button" className="bk-text-action" onClick={clearAll}>Clear filters</button>}
      </div>}
      {pagination ? (
        <PaginationBar
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          disabled={loading}
          itemLabel="bookings"
          onPageChange={pagination.onPageChange}
          onLimitChange={pagination.onLimitChange}
        />
      ) : nextPage && (
        <div className="bk-list-footer">
          <button type="button" className="bk-secondary" onClick={nextPage} disabled={loading}>
            {loading ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  </section>;
}

export default BookingList;
