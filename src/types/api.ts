export interface PaginationMeta {
  total: number;
  perPage: number;
  page: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
  nextPage: string | null;
  previousPage: string | null;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
}

export interface ProviderSummary {
  id: string;
  name: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  provider: ProviderSummary;
  imageUrls: string[];
}

export interface ServiceDetail extends ServiceItem {
  category: ServiceCategory;
}

export interface ProviderSummaryItem {
  id: string;
  name: string;
  slug: string;
}

export interface ProviderDetail extends ProviderSummaryItem {
  serviceCategories: ServiceCategory[];
  availability: Record<string, unknown>[];
}

export interface ListServicesRequest {
  filters?: {
    serviceIds?: string[];
    providerIds?: string[];
    categoryIds?: string[];
    price?: {
      min?: number;
      max?: number;
    };
  };
  pagination?: {
    page?: number;
    perPage?: number;
  };
}

export interface ListServicesResponse {
  data: ServiceItem[];
  pagination: PaginationMeta;
}

export interface ListCategoriesRequest {
  filters?: {
    categoryIds?: string[];
  };
  pagination?: {
    page?: number;
    perPage?: number;
  };
}

export interface ListCategoriesResponse {
  data: ServiceCategory[];
  pagination: PaginationMeta;
}

export type CalendarDayStatus = "available" | "fully_booked" | "closed";

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  status: CalendarDayStatus;
}

export interface AvailabilityCalendarRequest {
  month: number;
  year: number;
  items: [{ serviceId: string; quantity: 1 }];
}

export interface AvailabilityCalendarResponse {
  calendar: CalendarDay[];
}

export interface AvailableSlotsRequest {
  date: string; // YYYY-MM-DD
  items: [{ serviceId: string; quantity: 1 }];
}

export interface TimeSlot {
  start: string;
  end: string;
}

export interface AvailableSlotsResponse {
  slots: TimeSlot[];
}

export interface BookAppointmentRequest {
  serviceId: string;
  idempotencyKey: string;
  startsAt: string; // ISO date-time
  email: string;
}

export interface BookAppointmentResponse {
  providerId: string;
  id: string;
  serviceId: string;
  startsAt: string;
}