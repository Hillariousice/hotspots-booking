/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { ConflictError, hsbApi } from "@/lib/api-client";
import {
  formatPrice,
  formatReadableDate,
  formatSlotTime,
  formatSlotWithTimeZone,
  getLeadingEmptyDays,
  getMonthLabel,
  getUserTimeZone,
  parseSlotDateTime,
} from "@/lib/date-utils";
import type {
  BookAppointmentResponse,
  CalendarDay,
  ProviderDetail,
  ServiceDetail,
  TimeSlot,
} from "@/types/api";
import { ServiceImage } from "./ServiceImage";

const IDEMPOTENCY_STORAGE_PREFIX = "hsb_booking_key:";

function getOrCreateIdempotencyKey(attemptKey: string): string {
  if (typeof window === "undefined") return crypto.randomUUID();
  const existing = window.sessionStorage.getItem(
    `${IDEMPOTENCY_STORAGE_PREFIX}${attemptKey}`
  );
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  window.sessionStorage.setItem(
    `${IDEMPOTENCY_STORAGE_PREFIX}${attemptKey}`,
    fresh
  );
  return fresh;
}

function clearIdempotencyKey(attemptKey: string) {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(
      `${IDEMPOTENCY_STORAGE_PREFIX}${attemptKey}`
    );
  }
}

export function BookingFlow({ serviceId }: { serviceId: string }) {
  const [userTimeZone, setUserTimeZone] = useState<{
    id: string;
    shortLabel: string;
  }>({ id: "UTC", shortLabel: "UTC" });
  // Service & Provider state
  const [service, setService] = useState<ServiceDetail | null>(null);
  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Calendar state (minimum year 2026 per OpenAPI spec)
  const now = useMemo(() => new Date(), []);
  const initialYear = Math.max(2026, now.getFullYear());
  const initialMonth = now.getFullYear() < 2026 ? 1 : now.getMonth() + 1;

  const [minYear, setMinYear] = useState(2026);
  const [minMonth, setMinMonth] = useState(1);
  const [calYear, setCalYear] = useState(initialYear);
  const [calMonth, setCalMonth] = useState(initialMonth);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Selected Date & Slots state
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);

  // Booking Form & Resilience state
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<{
    message: string;
    isAmbiguousFailure?: boolean;
    isConflict?: boolean;
  } | null>(null);
  const [hasAmbiguousPriorFailure, setHasAmbiguousPriorFailure] =
    useState(false);
  const [confirmation, setConfirmation] =
    useState<BookAppointmentResponse | null>(null);

     useEffect(() => {
    setUserTimeZone(getUserTimeZone());
    const current = new Date();
    const y = Math.max(2026, current.getFullYear());
    const m = current.getFullYear() < 2026 ? 1 : current.getMonth() + 1;
    setMinYear(y);
    setMinMonth(m);
    setCalYear(y);
    setCalMonth(m);
  }, []);
  // 1. Load service & provider details
  const loadServiceAndProvider = useCallback(async () => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const svc = await hsbApi.getServiceById(serviceId);
      setService(svc);
      const prov = await hsbApi.getProviderById(svc.provider.id);
      setProvider(prov);
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Unable to load service details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    loadServiceAndProvider();
  }, [loadServiceAndProvider]);

  // 2. Load availability calendar whenever provider/month/year changes
  const loadCalendar = useCallback(async () => {
    if (!service) return;
    setCalendarLoading(true);
    setCalendarError(null);
    try {
      const res = await hsbApi.getAvailabilityCalendar(service.provider.id, {
        month: calMonth,
        year: calYear,
        items: [{ serviceId: service.id, quantity: 1 }],
      });
      setCalendarDays(res.calendar);
    } catch (err) {
      setCalendarError(
        err instanceof Error
          ? err.message
          : "Could not load availability calendar."
      );
    } finally {
      setCalendarLoading(false);
    }
  }, [service, calMonth, calYear]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  // 3. Load available slots when a date is chosen
  const loadSlots = useCallback(
    async (dateStr: string) => {
      if (!service) return;
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const res = await hsbApi.getAvailableSlots(service.provider.id, {
          date: dateStr,
          items: [{ serviceId: service.id, quantity: 1 }],
        });
        setSlots(res.slots);
      } catch (err) {
        setSlotsError(
          err instanceof Error
            ? err.message
            : "Could not load available time slots."
        );
      } finally {
        setSlotsLoading(false);
      }
    },
    [service]
  );

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSelectedSlot(null);
    setBookingError(null);
    setHasAmbiguousPriorFailure(false);
    loadSlots(dateStr);
  };

  const handleMonthChange = (delta: -1 | 1) => {
    let nextMonth = calMonth + delta;
    let nextYear = calYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    // Enforce API minimum year 2026 & don't navigate before initial month
    if (
      nextYear < minYear ||
      (nextYear === minYear && nextMonth < minMonth)
    ) {
      return;
    }
    setCalYear(nextYear);
    setCalMonth(nextMonth);
    setSelectedDate(null);
    setSelectedSlot(null);
    setSlots([]);
  };

  const canGoPrevMonth =
    calYear > minYear || (calYear === minYear && calMonth > minMonth);
  // 4. Submit booking with idempotency key & conflict recovery
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service || !selectedDate || !selectedSlot) return;

    const trimmedEmail = email.trim();
    const emailPattern =
      /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;

    if (!emailPattern.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    setEmailError(null);
    setBookingError(null);
    setSubmitting(true);

    const startsAtIso = parseSlotDateTime(
      selectedSlot.start,
      selectedDate
    ).toISOString();

    const attemptKey = `${service.provider.id}:${service.id}:${startsAtIso}:${trimmedEmail.toLowerCase()}`;
    const idempotencyKey = getOrCreateIdempotencyKey(attemptKey);

    try {
      const response = await hsbApi.bookAppointment(service.provider.id, {
        serviceId: service.id,
        idempotencyKey,
        startsAt: startsAtIso,
        email: trimmedEmail,
      });

      clearIdempotencyKey(attemptKey);
      setHasAmbiguousPriorFailure(false);
      setConfirmation(response);
    } catch (err) {
      if (err instanceof ConflictError) {
        // Refresh available slots and calendar so customer immediately sees updated availability
        loadSlots(selectedDate);
        loadCalendar();

        if (hasAmbiguousPriorFailure) {
          setBookingError({
            isConflict: true,
            isAmbiguousFailure: true,
            message:
              "This slot or booking key is already marked as used. Because your earlier attempt timed out, your appointment may already be confirmed—or someone else took the slot. Please check the refreshed time slots below and choose another time if needed.",
          });
        } else {
          setBookingError({
            isConflict: true,
            message:
              "That time slot was just booked and is no longer available. We refreshed the open slots below—please choose another time.",
          });
        }
        setSelectedSlot(null);
      } else {
        // Timeout, network drop, or temporary 5xx: keep the SAME idempotencyKey!
        setHasAmbiguousPriorFailure(true);
        setBookingError({
          isAmbiguousFailure: true,
          message:
            err instanceof Error
              ? `${err.message} You can safely retry—we use a protective idempotency key so you won't be double-booked.`
              : "Something went wrong. Please retry safely.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (detailLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-6 w-36 animate-pulse rounded bg-[#FDF0F4]" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-[#FDF0F4] lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl bg-[#FFF9F7] lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (detailError || !service) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <AlertTriangle className="mx-auto h-10 w-10 text-red-600" />
        <h1 className="mt-4 text-xl font-bold text-[#1F1A1C]">
          Unable to load this service
        </h1>
        <p className="mt-2 text-sm text-[#6B5E62]">
          {detailError || "This service could not be found."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={loadServiceAndProvider}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#6A042D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#520322]"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#E6D5D0] px-5 py-2.5 text-sm font-semibold text-[#1F1A1C] hover:bg-[#FDF0F4]"
          >
            Back to Services
          </Link>
        </div>
      </div>
    );
  }

  // Confirmation View
  if (confirmation) {
    return (
      <div className="bg-hsb-hero py-12 sm:py-16">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="rounded-2xl border border-[#F3E6E2] bg-white p-6 shadow-sm sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF0F4] text-[#6A042D]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-center text-2xl font-extrabold text-[#1F1A1C]">
              Appointment Confirmed!
            </h1>
            <p className="mt-2 text-center text-sm text-[#574B4F]">
              We&apos;ve saved your spot with{" "}
              <strong className="text-[#1F1A1C]">
                {service.provider.name}
              </strong>
              . Confirmation details have been associated with{" "}
              <strong className="text-[#1F1A1C]">{email}</strong>.
            </p>

            <dl className="mt-6 space-y-3 rounded-xl border border-[#F3E6E2] bg-[#FFF9F7] p-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B5E62]">Booking ID</dt>
                <dd className="font-mono text-xs font-semibold text-[#1F1A1C]">
                  {confirmation.id}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B5E62]">Service</dt>
                <dd className="font-semibold text-[#1F1A1C]">{service.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B5E62]">Provider</dt>
                <dd className="font-semibold text-[#1F1A1C]">
                  {service.provider.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B5E62]">Date &amp; Time</dt>
                <dd className="text-right font-semibold text-[#6A042D]">
                  {formatSlotWithTimeZone(
                    confirmation.startsAt,
                    userTimeZone.id
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B5E62]">Price</dt>
                <dd className="font-bold text-[#1F1A1C]">
                  {formatPrice(service.price)}
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#6A042D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#520322]"
              >
                Browse More Services
              </Link>
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setSelectedSlot(null);
                  if (selectedDate) loadSlots(selectedDate);
                }}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[#E6D5D0] bg-white px-5 py-2.5 text-sm font-semibold text-[#1F1A1C] hover:bg-[#FDF0F4]"
              >
                Book Another Time
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const leadingEmptyDays = getLeadingEmptyDays(calYear, calMonth);
  const availableCount = calendarDays.filter(
    (d) => d.status === "available"
  ).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6A042D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all services
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Service + Espresso Provider Card (screenshots 5 & 6) */}
        <div className="space-y-6 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[#F3E6E2] bg-white shadow-xs">
            <div className="h-60 w-full bg-[#FDF0F4]">
              <ServiceImage
                src={service.imageUrls?.[0]}
                alt={service.name}
                className="h-full w-full"
              />
            </div>
            <div className="p-6">
              <span className="inline-block rounded-full bg-[#FDF0F4] px-3 py-1 text-xs font-semibold text-[#6A042D]">
                {service.category.name}
              </span>
              <div className="mt-3 flex items-start justify-between gap-3">
                <h1 className="text-2xl font-extrabold text-[#1F1A1C]">
                  {service.name}
                </h1>
                <span className="shrink-0 text-xl font-extrabold text-[#6A042D]">
                  {formatPrice(service.price)}
                </span>
              </div>
            </div>
          </div>

          {/* Espresso Dark Provider Card matching screenshot 6 */}
          <div className="rounded-2xl bg-[#3B180B] p-6 text-white shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E5B89E]">
              Your Beauty Professional
            </p>
            <h2 className="mt-1 text-xl font-bold">{service.provider.name}</h2>

            {provider?.serviceCategories &&
              provider.serviceCategories.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {provider.serviceCategories.map((cat) => (
                    <span
                      key={cat.id}
                      className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#FDECE4]"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>
              )}

            <ul className="mt-5 space-y-2.5 text-xs text-[#F5DDD1]">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#E5B89E]" />
                Vetted professional for quality and consistency
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-[#E5B89E]" />
                Instant booking confirmation via email
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column: Calendar, Time Slots & Email Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Date Picker */}
          <section
            aria-labelledby="select-date-heading"
            className="rounded-2xl border border-[#F3E6E2] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="select-date-heading"
                  className="flex items-center gap-2 text-lg font-bold text-[#1F1A1C]"
                >
                  <CalendarIcon className="h-5 w-5 text-[#6A042D]" />
                  1. Select a Date
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6B5E62]">
                  <Globe className="h-3.5 w-3.5 text-[#6A042D]" />
                  Times shown in {userTimeZone.shortLabel}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMonthChange(-1)}
                  disabled={!canGoPrevMonth || calendarLoading}
                  aria-label="Previous month"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6D5D0] text-[#1F1A1C] hover:bg-[#FDF0F4] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[130px] text-center text-sm font-bold text-[#1F1A1C]">
                  {getMonthLabel(calYear, calMonth)}
                </span>
                <button
                  type="button"
                  onClick={() => handleMonthChange(1)}
                  disabled={calendarLoading}
                  aria-label="Next month"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6D5D0] text-[#1F1A1C] hover:bg-[#FDF0F4] disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {calendarError ? (
              <div
                role="alert"
                className="mt-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <span>{calendarError}</span>
                <button
                  type="button"
                  onClick={loadCalendar}
                  className="ml-3 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-800 shadow-2xs"
                >
                  Retry
                </button>
              </div>
            ) : calendarLoading ? (
              <div className="mt-5 grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-11 animate-pulse rounded-lg bg-[#FDF0F4]"
                  />
                ))}
              </div>
            ) : (
              <>
                <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[#6B5E62]">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (day) => (
                      <div key={day} className="py-1">
                        {day}
                      </div>
                    )
                  )}
                </div>

                <div
                  role="grid"
                  aria-label={`Availability for ${getMonthLabel(
                    calYear,
                    calMonth
                  )}`}
                  className="mt-1 grid grid-cols-7 gap-1.5"
                >
                  {Array.from({ length: leadingEmptyDays }).map((_, i) => (
                    <div key={`empty-${i}`} aria-hidden="true" />
                  ))}

                  {calendarDays.map((day) => {
                    const dayNum = Number(day.date.split("-")[2]);
                    const isAvailable = day.status === "available";
                    const isSelected = selectedDate === day.date;

                    return (
                      <button
                        key={day.date}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => handleSelectDate(day.date)}
                        aria-pressed={isSelected}
                        aria-label={`${formatReadableDate(day.date)}: ${day.status.replace("_", " ")}`}
                        className={`flex h-11 flex-col items-center justify-center rounded-lg text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] ${
                          isSelected
                            ? "bg-[#6A042D] text-white shadow-sm"
                            : isAvailable
                              ? "border border-[#E6D5D0] bg-white text-[#1F1A1C] hover:border-[#6A042D] hover:bg-[#FDF0F4]"
                              : day.status === "fully_booked"
                                ? "cursor-not-allowed bg-amber-50 text-amber-700/60 line-through"
                                : "cursor-not-allowed bg-neutral-100 text-neutral-400"
                        }`}
                      >
                        <span>{dayNum}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Legend + No Availability Empty State */}
                <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#F3E6E2] pt-3 text-xs text-[#6B5E62]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded border border-[#E6D5D0] bg-white" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-amber-100" />
                    Fully Booked
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-neutral-200" />
                    Closed
                  </span>
                </div>

                {calendarDays.length > 0 && availableCount === 0 && (
                  <p className="mt-3 rounded-lg bg-[#FFF9F7] p-3 text-xs font-medium text-[#574B4F]">
                    No available dates in {getMonthLabel(calYear, calMonth)}.
                    Try checking the next month.
                  </p>
                )}
              </>
            )}
          </section>

          {/* Step 2: Time Slots */}
          {selectedDate && (
            <section
              aria-labelledby="select-time-heading"
              aria-live="polite"
              className="rounded-2xl border border-[#F3E6E2] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="select-time-heading"
                  className="flex items-center gap-2 text-lg font-bold text-[#1F1A1C]"
                >
                  <Clock className="h-5 w-5 text-[#6A042D]" />
                  2. Select a Time
                </h2>
                <span className="text-xs font-medium text-[#6B5E62]">
                  {formatReadableDate(selectedDate)} ({userTimeZone.shortLabel})
                </span>
              </div>

              {slotsError ? (
                <div
                  role="alert"
                  className="mt-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                >
                  <span>{slotsError}</span>
                  <button
                    type="button"
                    onClick={() => loadSlots(selectedDate)}
                    className="ml-3 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-800"
                  >
                    Retry
                  </button>
                </div>
              ) : slotsLoading ? (
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-11 animate-pulse rounded-lg bg-[#FDF0F4]"
                    />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="mt-4 rounded-xl bg-[#FFF9F7] p-5 text-center">
                  <p className="text-sm font-semibold text-[#1F1A1C]">
                    No open slots left for this date
                  </p>
                  <p className="mt-1 text-xs text-[#6B5E62]">
                    Please choose another highlighted date on the calendar
                    above.
                  </p>
                </div>
              ) : (
                <div
                  role="radiogroup"
                  aria-label="Available appointment times"
                  className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                >
                  {slots.map((slot) => {
                    const isPicked = selectedSlot?.start === slot.start;
                    const startLabel = formatSlotTime(
                      slot.start,
                      selectedDate,
                      userTimeZone.id
                    );
                    const endLabel = formatSlotTime(
                      slot.end,
                      selectedDate,
                      userTimeZone.id
                    );

                    return (
                      <button
                        key={slot.start}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        onClick={() => {
                          setSelectedSlot(slot);
                          setBookingError(null);
                          setHasAmbiguousPriorFailure(false);
                        }}
                        className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] sm:text-sm ${
                          isPicked
                            ? "border-[#6A042D] bg-[#6A042D] text-white"
                            : "border-[#E6D5D0] bg-white text-[#1F1A1C] hover:border-[#6A042D] hover:bg-[#FDF0F4]"
                        }`}
                      >
                        {startLabel} – {endLabel}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Step 3: Email & Confirm Booking */}
          {selectedDate && selectedSlot && (
            <section
              aria-labelledby="confirm-booking-heading"
              className="rounded-2xl border border-[#F3E6E2] bg-[#FFF9F7] p-5 sm:p-6"
            >
              <h2
                id="confirm-booking-heading"
                className="flex items-center gap-2 text-lg font-bold text-[#1F1A1C]"
              >
                <Mail className="h-5 w-5 text-[#6A042D]" />
                3. Enter Your Email &amp; Confirm
              </h2>
              <p className="mt-1 text-sm text-[#574B4F]">
                Booking{" "}
                <strong className="text-[#1F1A1C]">{service.name}</strong> on{" "}
                <strong className="text-[#6A042D]">
                  {formatSlotWithTimeZone(
                    parseSlotDateTime(
                      selectedSlot.start,
                      selectedDate
                    ).toISOString(),
                    userTimeZone.id
                  )}
                </strong>
              </p>

              <form onSubmit={handleBookingSubmit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="booking-email"
                    className="mb-1.5 block text-sm font-semibold text-[#1F1A1C]"
                  >
                    Email address
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError(null);
                    }}
                    className="h-11 w-full rounded-lg border border-[#E6D5D0] bg-white px-3.5 text-sm text-[#1F1A1C] focus:border-[#6A042D] focus:outline-none focus:ring-2 focus:ring-[#6A042D]/20"
                  />
                  {emailError && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {emailError}
                    </p>
                  )}
                </div>

                {bookingError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
                  >
                    <p className="font-semibold">
                      {bookingError.isConflict
                        ? "Slot Unavailable"
                        : "Temporary Connection Issue"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed">
                      {bookingError.message}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#6A042D] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#520322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Confirming your booking...
                    </>
                  ) : hasAmbiguousPriorFailure ? (
                    "Retry Booking Safely"
                  ) : (
                    "Confirm Appointment"
                  )}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}