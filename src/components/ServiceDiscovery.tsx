/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { hsbApi } from "@/lib/api-client";
import { formatPrice } from "@/lib/date-utils";
import type {
  ListServicesRequest,
  PaginationMeta,
  ServiceCategory,
  ServiceItem,
} from "@/types/api";
import { ServiceImage } from "./ServiceImage";

const PER_PAGE = 9;

export function ServiceDiscovery() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);

  // Filters & pagination state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [appliedPrice, setAppliedPrice] = useState<{
    min?: number;
    max?: number;
  }>({});
  const [priceValidationError, setPriceValidationError] = useState<
    string | null
  >(null);
  const [page, setPage] = useState(1);

  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const res = await hsbApi.listCategories({
        pagination: { page: 1, perPage: 20 },
      });
      setCategories(res.data);
    } catch (err) {
      setCategoriesError(
        err instanceof Error ? err.message : "Failed to load categories."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const fetchServices = useCallback(async () => {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const filters: NonNullable<ListServicesRequest["filters"]> = {};
      if (selectedCategoryId) {
        filters.categoryIds = [selectedCategoryId];
      }
      if (
        appliedPrice.min !== undefined ||
        appliedPrice.max !== undefined
      ) {
        filters.price = appliedPrice;
      }

      const res = await hsbApi.listServices({
        filters: Object.keys(filters).length > 0 ? filters : undefined,
        pagination: { page, perPage: PER_PAGE },
      });

      setServices(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setServicesError(
        err instanceof Error ? err.message : "Failed to load services."
      );
    } finally {
      setServicesLoading(false);
    }
  }, [selectedCategoryId, appliedPrice, page]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleCategorySelect = (categoryId: string | null) => {
    setSelectedCategoryId((prev) => (prev === categoryId ? null : categoryId));
    setPage(1);
  };

  const handleApplyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    setPriceValidationError(null);

    const trimmedMin = minPriceInput.trim();
    const trimmedMax = maxPriceInput.trim();

    const min = trimmedMin === "" ? undefined : Number(trimmedMin);
    const max = trimmedMax === "" ? undefined : Number(trimmedMax);

    if (
      (min !== undefined && (Number.isNaN(min) || min < 0)) ||
      (max !== undefined && (Number.isNaN(max) || max < 0))
    ) {
      setPriceValidationError("Please enter valid non-negative prices.");
      return;
    }

    if (min !== undefined && max !== undefined && min > max) {
      setPriceValidationError("Minimum price cannot exceed maximum price.");
      return;
    }

    setAppliedPrice({ min, max });
    setPage(1);
  };

  const handleResetFilters = () => {
    setSelectedCategoryId(null);
    setMinPriceInput("");
    setMaxPriceInput("");
    setAppliedPrice({});
    setPriceValidationError(null);
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(selectedCategoryId) ||
    appliedPrice.min !== undefined ||
    appliedPrice.max !== undefined;

  return (
    <div>
      {/* Hero section matching screenshot 1 */}
      <section className="bg-hsb-hero border-b border-[#F3E6E2]">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pb-16 sm:pt-16">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#1F1A1C] sm:text-5xl">
              Your <span className="text-[#6A042D]">Glow-Up</span>
              <br />
              Starts Here.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#574B4F] sm:text-base">
              Discover beauty professionals who match your style, explore their
              services, and book your next appointment in one place.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="#services"
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-[#6A042D] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#520322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] focus-visible:ring-offset-2 sm:w-auto"
              >
                Book Your Glow
              </a>
            </div>
          </div>

          {/* Trust bar from screenshots 1 & 2 */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-[#F1DFDA] pt-6 text-xs font-medium text-[#4B4044] sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#6A042D]" />
              Verified Professionals
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6A042D]" />
              Easy Booking
            </span>
            <span className="inline-flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#6A042D]" />
              24/7 Customer Support
            </span>
          </div>
        </div>
      </section>

      {/* Categories Section matching screenshot 8 ("Explore Beauty Services") */}
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-[#1F1A1C] sm:text-2xl">
              Explore Beauty Services
            </h2>
            <p className="mt-1 text-sm text-[#6B5E62]">
              Choose from a wide range of beauty services offered by skilled
              professionals.
            </p>
          </div>
          {selectedCategoryId && (
            <button
              type="button"
              onClick={() => handleCategorySelect(null)}
              className="self-start text-sm font-semibold text-[#6A042D] underline underline-offset-4 hover:text-[#520322] sm:self-auto"
            >
              Show all categories
            </button>
          )}
        </div>

        {categoriesError ? (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <span>{categoriesError}</span>
            <button
              type="button"
              onClick={fetchCategories}
              className="ml-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold text-red-800 shadow-sm hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : categoriesLoading ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl bg-[#FDF0F4]"
              />
            ))}
          </div>
        ) : (
          <div
            role="group"
            aria-label="Filter by beauty service category"
            className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          >
            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  aria-pressed={isSelected}
                  className={`group relative h-28 overflow-hidden rounded-xl text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] focus-visible:ring-offset-2 ${
                    isSelected
                      ? "ring-2 ring-[#6A042D] ring-offset-2"
                      : "hover:opacity-95"
                  }`}
                >
                  <ServiceImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-full w-full transition duration-300 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 ${
                      isSelected
                        ? "bg-gradient-to-t from-[#6A042D]/90 via-[#6A042D]/35 to-transparent"
                        : "bg-gradient-to-t from-black/75 via-black/20 to-transparent"
                    }`}
                  />
                  <span className="absolute bottom-2.5 left-3 right-3 text-xs font-bold text-white sm:text-sm">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Services + Price Filter Section */}
      <section
        id="services"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="rounded-2xl border border-[#F3E6E2] bg-[#FFF9F7] p-4 sm:p-6">
          <form
            onSubmit={handleApplyPrice}
            className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#1F1A1C]">
              <SlidersHorizontal className="h-4 w-4 text-[#6A042D]" />
              <span>Filter Services by Price</span>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="min-price"
                  className="mb-1 block text-xs font-medium text-[#574B4F]"
                >
                  Min Price
                </label>
                <input
                  id="min-price"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="0"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  className="h-10 w-32 rounded-lg border border-[#E6D5D0] bg-white px-3 text-sm text-[#1F1A1C] focus:border-[#6A042D] focus:outline-none focus:ring-2 focus:ring-[#6A042D]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="max-price"
                  className="mb-1 block text-xs font-medium text-[#574B4F]"
                >
                  Max Price
                </label>
                <input
                  id="max-price"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="Any"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  className="h-10 w-32 rounded-lg border border-[#E6D5D0] bg-white px-3 text-sm text-[#1F1A1C] focus:border-[#6A042D] focus:outline-none focus:ring-2 focus:ring-[#6A042D]/20"
                />
              </div>

              <button
                type="submit"
                className="h-10 rounded-lg bg-[#6A042D] px-4 text-sm font-semibold text-white transition hover:bg-[#520322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] focus-visible:ring-offset-2"
              >
                Apply
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-10 rounded-lg border border-[#E6D5D0] bg-white px-4 text-sm font-semibold text-[#4B4044] transition hover:bg-[#FDF0F4]"
                >
                  Clear All
                </button>
              )}
            </div>
          </form>

          {priceValidationError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-700">
              {priceValidationError}
            </p>
          )}
        </div>

        {/* Results header */}
        <div className="mt-8 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1F1A1C] sm:text-xl">
            Available Services
          </h2>
          {pagination && !servicesLoading && (
            <p className="text-xs font-medium text-[#6B5E62] sm:text-sm">
              Showing {services.length} of {pagination.total} services
            </p>
          )}
        </div>

        {/* Service Cards Grid / Loading / Empty / Error */}
        <div className="mt-5" aria-live="polite">
          {servicesError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center"
            >
              <AlertCircle className="h-8 w-8 text-red-600" />
              <h3 className="mt-3 text-base font-bold text-red-900">
                Could not load services
              </h3>
              <p className="mt-1 max-w-md text-sm text-red-700">
                {servicesError}
              </p>
              <button
                type="button"
                onClick={fetchServices}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#6A042D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#520322]"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </button>
            </div>
          ) : servicesLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-[#F3E6E2] bg-white"
                >
                  <div className="h-48 animate-pulse bg-[#FDF0F4]" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-[#F5E6EA]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#F5E6EA]" />
                    <div className="h-10 w-full animate-pulse rounded-lg bg-[#F5E6EA]" />
                  </div>
                </div>
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#F3E6E2] bg-[#FFF9F7] p-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF0F4] text-[#6A042D]">
                <Scissors className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#1F1A1C]">
                No matching services found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-[#6B5E62]">
                Try widening your price range or clearing your selected category
                filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#6A042D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#520322]"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <article
                  key={service.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#F3E6E2] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-[#FDF0F4]">
                    <ServiceImage
                      src={service.imageUrls?.[0]}
                      alt={service.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-[#1F1A1C]">
                          {service.name}
                        </h3>
                        <span className="shrink-0 rounded-full bg-[#FDF0F4] px-2.5 py-1 text-xs font-bold text-[#6A042D]">
                          {formatPrice(service.price)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-[#6B5E62]">
                        by{" "}
                        <span className="font-medium text-[#3B180B]">
                          {service.provider.name}
                        </span>
                      </p>
                    </div>

                    <Link
                      href={`/services/${service.id}`}
                      className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#6A042D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#520322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A042D] focus-visible:ring-offset-2"
                    >
                      Select Date &amp; Book
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        {pagination && pagination.totalPages > 1 && !servicesLoading && (
          <nav
            aria-label="Services pagination"
            className="mt-8 flex items-center justify-center gap-3"
          >
            <button
              type="button"
              disabled={pagination.isFirst}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E6D5D0] bg-white px-4 py-2 text-sm font-semibold text-[#1F1A1C] transition hover:bg-[#FDF0F4] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <span className="text-sm font-medium text-[#574B4F]">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.isLast}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E6D5D0] bg-white px-4 py-2 text-sm font-semibold text-[#1F1A1C] transition hover:bg-[#FDF0F4] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
      </section>

      {/* Brand section matching screenshot 4 ("One Place For Every Beauty Booking") */}
      <section
        id="how-it-works"
        className="bg-hsb-soft-gradient border-t border-[#F3E6E2] py-12 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-2xl font-bold text-[#1F1A1C]">
              One Place For Every Beauty Booking
            </h2>
            <p className="mt-2 text-sm text-[#6B5E62]">
              Everything you need to discover trusted pros, choose an open
              slot, and confirm your appointment seamlessly.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Browse Services",
                desc: "Filter by beauty category and budget without endless scrolling.",
              },
              {
                title: "2. Pick Real-Time Slots",
                desc: "View provider calendar availability and times shown in your local time zone.",
              },
              {
                title: "3. Instant Confirmation",
                desc: "Enter your email and receive immediate booking confirmation.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-[#F3E6E2] bg-white p-6 text-center shadow-2xs"
              >
                <h3 className="text-base font-bold text-[#6A042D]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm text-[#574B4F]">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}