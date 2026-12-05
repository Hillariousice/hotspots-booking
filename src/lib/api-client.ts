import type {
  AvailabilityCalendarRequest,
  AvailabilityCalendarResponse,
  AvailableSlotsRequest,
  AvailableSlotsResponse,
  BookAppointmentRequest,
  BookAppointmentResponse,
  ListCategoriesRequest,
  ListCategoriesResponse,
  ListServicesRequest,
  ListServicesResponse,
  ProviderDetail,
  ServiceDetail,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://staging-api.hotspotsbeauty.com";

export class ApiError extends Error {
  status: number;
  isTimeout: boolean;
  isNetwork: boolean;

  constructor(
    message: string,
    options: { status?: number; isTimeout?: boolean; isNetwork?: boolean } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? 0;
    this.isTimeout = Boolean(options.isTimeout);
    this.isNetwork = Boolean(options.isNetwork);
  }
}

export class ConflictError extends ApiError {
  constructor(message = "Slot or idempotency key is already in use") {
    super(message, { status: 409 });
    this.name = "ConflictError";
  }
}

async function requestWithTimeout<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 15000
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  // Allow caller signal to also abort
  if (init.signal) {
    init.signal.addEventListener("abort", () => controller.abort());
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      signal: controller.signal,
    });

    if (res.status === 409) {
      let msg = "This slot is no longer available.";
      try {
        const body = await res.json();
        if (body?.message) msg = Array.isArray(body.message) ? body.message.join(", ") : body.message;
      } catch {
        // ignore JSON parse errors
      }
      throw new ConflictError(msg);
    }

    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (body?.message) {
          msg = Array.isArray(body.message) ? body.message.join(", ") : body.message;
        }
      } catch {
        // ignore
      }
      throw new ApiError(msg, { status: res.status });
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(
        "The request took too long to respond. Please check your connection and try again.",
        { isTimeout: true }
      );
    }
    throw new ApiError(
      "Unable to reach HotSpots Beauty right now. Please try again.",
      { isNetwork: true }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Retries safe read operations automatically on temporary 5xx/network/timeout errors.
 * Never auto-retries POST bookings blindly without user/idempotency awareness.
 */
async function readWithRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
  delayMs = 700
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const retryable =
      err instanceof ApiError &&
      (err.isTimeout || err.isNetwork || err.status >= 500 || err.status === 429);
    if (retries > 0 && retryable) {
      await new Promise((r) => setTimeout(r, delayMs));
      return readWithRetry(fn, retries - 1, delayMs * 1.5);
    }
    throw err;
  }
}

export const hsbApi = {
  listCategories(payload: ListCategoriesRequest = {}) {
    return readWithRetry(() =>
      requestWithTimeout<ListCategoriesResponse>(
        "/api/v1/fe/hiring/service-categories/list",
        { method: "POST", body: JSON.stringify(payload) }
      )
    );
  },

  listServices(payload: ListServicesRequest = {}) {
    return readWithRetry(() =>
      requestWithTimeout<ListServicesResponse>(
        "/api/v1/fe/hiring/services/list",
        { method: "POST", body: JSON.stringify(payload) }
      )
    );
  },

  getServiceById(id: string) {
    return readWithRetry(() =>
      requestWithTimeout<ServiceDetail>(`/api/v1/fe/hiring/services/${id}`, {
        method: "GET",
      })
    );
  },

  getProviderById(id: string) {
    return readWithRetry(() =>
      requestWithTimeout<ProviderDetail>(`/api/v1/fe/hiring/providers/${id}`, {
        method: "GET",
      })
    );
  },

  getAvailabilityCalendar(
    providerId: string,
    payload: AvailabilityCalendarRequest
  ) {
    return readWithRetry(() =>
      requestWithTimeout<AvailabilityCalendarResponse>(
        `/api/v1/fe/hiring/providers/${providerId}/availability-calendar`,
        { method: "POST", body: JSON.stringify(payload) }
      )
    );
  },

  getAvailableSlots(providerId: string, payload: AvailableSlotsRequest) {
    return readWithRetry(() =>
      requestWithTimeout<AvailableSlotsResponse>(
        `/api/v1/fe/hiring/providers/${providerId}/available-slots`,
        { method: "POST", body: JSON.stringify(payload) }
      )
    );
  },

  bookAppointment(providerId: string, payload: BookAppointmentRequest) {
    // Longer timeout for booking writes; caller handles retries using same idempotencyKey
    return requestWithTimeout<BookAppointmentResponse>(
      `/api/v1/fe/hiring/providers/${providerId}/bookings`,
      { method: "POST", body: JSON.stringify(payload) },
      20000
    );
  },
};