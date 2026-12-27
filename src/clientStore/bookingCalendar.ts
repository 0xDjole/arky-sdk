import { computed, map, type ReadableAtom } from "nanostores";
import type { ClientCart } from "../types/cart";
import type { CatalogContext } from "../types/price";
import type {
  AvailabilityResponse,
  BookingPick,
  BookingResourceAvailability,
  BookingSlotSelection,
  ClientBookingOffering,
  GetClientAvailabilityParams,
} from "../types/product";
import { ArkyError } from "../types/apiError";
import type { ArkyClient } from "../index";
import { copyBookingPicks } from "../utils/cartInputs";
import { requireId } from "../utils/ids";
import { epochMilliseconds, epochMillisecondsToDate } from "../utils/time";
import { buyerParty, type CartStore } from "./cart";
import type {
  ArkyAddSlotToCartParams,
  ArkyBookingCalendarResource,
  ArkyBookingCalendarState,
  ArkyBookingSlot,
  ArkyCalendarDay,
  ArkySelectBookingResourceParams,
  ArkySelectBookingServiceParams,
  ArkySelectDateParams,
  ArkySelectSlotParams,
  ArkySetTimezoneParams,
} from "./types";
import {
  calendarDateIn,
  fileSlots,
  formatServiceSlotRange,
  formatServiceSlotTime,
  slotSpansDays,
  type AvailableSlot,
} from "./utils";

export interface BookingCalendarContext {
  client: ArkyClient;
  spaceId: string;
  salesChannelId: string;
  marketId(): string | undefined;
  ensureMarketId(): Promise<string | undefined>;
  locale: ReadableAtom<string>;
  requireLocale(): string;
}

const offeringsPerRead = 20;
const dayMilliseconds = 24 * 60 * 60 * 1_000;

function firstOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function visitSelection(selection: BookingSlotSelection = {}): Required<BookingSlotSelection> {
  const { guests = 1, booking_offering_id = null, picks = [] } = selection;
  if (!Number.isInteger(guests) || guests < 1) throw new TypeError("A booking is for a whole number of at least 1 guest");
  if (picks.length > 0 && booking_offering_id === null) {
    throw new TypeError("Picks name the rules of one offering; name its booking_offering_id too");
  }
  return { guests, booking_offering_id, picks: copyBookingPicks(picks) };
}

function emptyState(): ArkyBookingCalendarState {
  return {
    booking_service: null,
    location_id: null,
    selection: visitSelection(),
    booking_choices: [],
    booking_choices_cursor: null,
    booking_resources: [],
    selected_booking_resource_id: null,
    availability: null,
    month: firstOfMonth(new Date()),
    days: [],
    selected_date: null,
    slots: [],
    selected_slot: null,
    timezone: null,
    loading: false,
    loading_choices: false,
  };
}

function mergeResources(current: ArkyBookingCalendarResource[], added: ArkyBookingCalendarResource[]): ArkyBookingCalendarResource[] {
  return [...new Map([...current, ...added].map((resource) => [resource.id, resource])).values()];
}

function resourcesOf(availability: AvailabilityResponse): ArkyBookingCalendarResource[] {
  return availability.booking_resources.map((row) => ({
    id: row.booking_resource_id,
    key: row.resource_key,
    timezone: row.timezone,
  }));
}

function mergeChoices(current: ClientBookingOffering[], added: ClientBookingOffering[]): ClientBookingOffering[] {
  return [...new Map([...current, ...added].map((choice) => [choice.id, choice])).values()];
}

function choiceFor(current: ArkyBookingCalendarState, bookingOfferingId: string): ClientBookingOffering | null {
  return current.booking_choices.find((choice) => choice.id === bookingOfferingId) ?? null;
}

function availabilityKey(resource: BookingResourceAvailability): string {
  return `${resource.booking_offering_id}:${resource.booking_resource_id}`;
}

function mergeAvailability(
  current: BookingResourceAvailability[],
  added: BookingResourceAvailability[],
): BookingResourceAvailability[] {
  return [...new Map([...current, ...added].map((resource) => [availabilityKey(resource), resource])).values()];
}

function offersResource(current: ArkyBookingCalendarState, bookingResourceId: string): boolean {
  return current.availability?.booking_resources.some((resource) => resource.booking_resource_id === bookingResourceId) ?? false;
}

function slotAvailability(
  current: ArkyBookingCalendarState,
  slot: ArkyBookingSlot,
): BookingResourceAvailability | null {
  return (
    current.availability?.booking_resources.find(
      (resource) =>
        resource.booking_resource_id === slot.booking_resource_id &&
        resource.booking_offering_id === slot.booking_offering_id &&
        resource.location_id === slot.location_id,
    ) ?? null
  );
}

function visitPicks(current: ArkyBookingCalendarState, slot: ArkyBookingSlot): BookingPick[] {
  const chosen = new Map(current.selection.picks.map((pick) => [pick.rule_id, pick]));
  return slot.picks.flatMap((pick): BookingPick[] => {
    const own = chosen.get(pick.rule_id);
    if (own) return [own];
    if (pick.type === "offering") return [{ ...pick, resources: [] }];
    return pick.booking_resource_id === current.selected_booking_resource_id ? [pick] : [];
  });
}

export function createBookingCalendar(context: BookingCalendarContext, cart: CartStore) {
  const { client, spaceId, salesChannelId, locale } = context;
  const scope = cart.scope;
  const catalogContext = (): CatalogContext => {
    const marketId = context.marketId();
    return {
      space_id: spaceId,
      sales_channel_id: salesChannelId,
      ...(marketId !== undefined ? { market_id: marketId } : {}),
      ...(scope.price_list_id !== undefined ? { price_list_id: scope.price_list_id } : {}),
      ...buyerParty(scope.buyer),
    };
  };
  const state = map<ArkyBookingCalendarState>(emptyState());
  const month_label = computed([state, locale], (current, language) =>
    language ? current.month.toLocaleString(language, { month: "long", year: "numeric" }) : "",
  );

  let selectionRevision = 0;
  let availabilityRevision = 0;
  let filed: {
    availability: AvailabilityResponse | null;
    booking_resource_id: string | null;
    timezone: string | null;
    slots: Map<string, AvailableSlot[]>;
  } = { availability: null, booking_resource_id: null, timezone: null, slots: new Map() };

  function patch(values: Partial<ArkyBookingCalendarState>): void {
    state.set({ ...state.get(), ...values });
  }

  function filedSlots(current: ArkyBookingCalendarState): Map<string, AvailableSlot[]> {
    if (
      filed.availability !== current.availability ||
      filed.booking_resource_id !== current.selected_booking_resource_id ||
      filed.timezone !== current.timezone
    ) {
      filed = {
        availability: current.availability,
        booking_resource_id: current.selected_booking_resource_id,
        timezone: current.timezone,
        slots: fileSlots(current.availability, current.selected_booking_resource_id, current.timezone),
      };
    }
    return filed.slots;
  }

  function openingMonth(choices: readonly ClientBookingOffering[]): Date {
    const offeringIds = new Set(choices.map((choice) => choice.id));
    const ends = cart.booking_lines
      .get()
      .filter((line) => offeringIds.has(line.type.booking_offering_id))
      .map((line) => line.type.requested_interval.to);
    return firstOfMonth(ends.length ? epochMillisecondsToDate(epochMilliseconds(Math.max(...ends))) : new Date());
  }

  function days(current: ArkyBookingCalendarState): ArkyCalendarDay[] {
    const slots = filedSlots(current);
    const range = current.selected_slot?.is_multi_day
      ? {
          from: calendarDateIn(current.selected_slot.from, current.selected_slot.timezone),
          to: calendarDateIn(epochMilliseconds(current.selected_slot.to - 1), current.selected_slot.timezone),
        }
      : null;
    const year = current.month.getFullYear();
    const monthIndex = current.month.getMonth();
    const first = new Date(year, monthIndex, 1);
    const last = new Date(year, monthIndex + 1, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const blank: ArkyCalendarDay = {
      date: new Date(0),
      iso: "",
      available: false,
      is_selected: false,
      is_in_range: false,
      is_today: false,
      blank: true,
    };
    const cells: ArkyCalendarDay[] = [];
    const pad = (first.getDay() + 6) % 7;
    for (let index = 0; index < pad; index++) cells.push({ ...blank });
    for (let day = 1; day <= last.getDate(); day++) {
      const date = new Date(year, monthIndex, day);
      const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({
        date,
        iso,
        available: (slots.get(iso) ?? []).some((slot) => Boolean(choiceFor(current, slot.bookingOfferingId)?.price)),
        is_selected: iso === current.selected_date,
        is_in_range: range !== null && iso >= range.from && iso <= range.to,
        is_today: date.getTime() === today.getTime(),
        blank: false,
      });
    }
    const suffix = (7 - (cells.length % 7)) % 7;
    for (let index = 0; index < suffix; index++) cells.push({ ...blank });
    return cells;
  }

  function slotsFor(current: ArkyBookingCalendarState, date: string): ArkyBookingSlot[] {
    const service = current.booking_service;
    if (!service) return [];
    const language = context.requireLocale();
    return (filedSlots(current).get(date) ?? []).flatMap((available, index) => {
      const { slot, timezone } = available;
      const price = choiceFor(current, available.bookingOfferingId)?.price;
      if (!price) return [];
      const multiDay = slotSpansDays(slot.from, slot.to, timezone);
      return [
        {
          id: `${available.bookingOfferingId}-${available.bookingResourceId}-${slot.from}-${index}`,
          booking_service_id: service.id,
          location_id: available.locationId,
          booking_resource_id: available.bookingResourceId,
          booking_offering_id: available.bookingOfferingId,
          price,
          from: slot.from,
          to: slot.to,
          interval: slot.interval,
          spots: slot.spots,
          supplements: slot.supplements,
          picks: slot.picks,
          timezone,
          is_multi_day: multiDay,
          time_text: multiDay
            ? formatServiceSlotRange(slot.from, slot.to, timezone, language)
            : formatServiceSlotTime(slot.from, slot.to, timezone, language),
          date_text: epochMillisecondsToDate(slot.from).toLocaleDateString(language, {
            weekday: "short",
            month: "short",
            day: "numeric",
            timeZone: timezone,
          }),
        },
      ];
    });
  }

  function refresh(): void {
    const current = state.get();
    const slots = current.selected_date ? slotsFor(current, current.selected_date) : [];
    const selected = current.selected_slot ? slots.find((slot) => slot.id === current.selected_slot?.id) ?? null : null;
    const next = { ...current, slots, selected_slot: selected };
    state.set({ ...next, days: days(next) });
  }

  async function readAvailability(params: GetClientAvailabilityParams): Promise<AvailabilityResponse> {
    const response = await client.commerce.catalog.getBookingServiceAvailability(params);
    if (response.from !== params.from || response.to !== params.to) {
      throw new ArkyError("answer_mismatch", "Availability came back for another time range");
    }
    if (params.cursor && response.cursor === params.cursor) throw new ArkyError("answer_mismatch", "Availability paging didn't advance");
    return response;
  }

  async function loadMonth(): Promise<void> {
    const current = state.get();
    const service = current.booking_service;
    const locationId = current.location_id;
    if (!service || !locationId) return;
    const requestRevision = ++availabilityRevision;
    const selection = selectionRevision;
    const stale = () => selection !== selectionRevision || requestRevision !== availabilityRevision;
    patch({ loading: true, availability: null });
    try {
      const from = epochMilliseconds(Date.UTC(current.month.getFullYear(), current.month.getMonth(), 1) - dayMilliseconds);
      const to = epochMilliseconds(Date.UTC(current.month.getFullYear(), current.month.getMonth() + 1, 1) + dayMilliseconds);
      let availability: AvailabilityResponse | null = null;
      let cursor: string | null = null;
      do {
        const page: AvailabilityResponse = await readAvailability({
          ...catalogContext(),
          selection: current.selection,
          booking_service_id: service.id,
          location_id: locationId,
          from,
          to,
          limit: offeringsPerRead,
          ...(cursor === null ? {} : { cursor }),
          ...(current.selected_booking_resource_id ? { booking_resource_id: current.selected_booking_resource_id } : {}),
        });
        if (stale()) return;
        patch({ booking_resources: mergeResources(state.get().booking_resources, resourcesOf(page)) });
        availability =
          availability === null
            ? page
            : { ...page, booking_resources: mergeAvailability(availability.booking_resources, page.booking_resources) };
        cursor = page.cursor;
      } while (cursor !== null);
      const loadedIds = new Set(state.get().booking_choices.map((choice) => choice.id));
      const missingIds = [...new Set(availability.booking_resources.map((resource) => resource.booking_offering_id))].filter(
        (id) => !loadedIds.has(id),
      );
      if (missingIds.length > 0) {
        const loadedChoices = await readChoicesForIds(service.id, missingIds);
        if (stale()) return;
        patch({ booking_choices: mergeChoices(state.get().booking_choices, loadedChoices) });
      }
      patch({ availability });
      refresh();
    } finally {
      if (!stale()) patch({ loading: false });
    }
  }

  async function readChoicesForIds(bookingServiceId: string, offeringIds: readonly string[]): Promise<ClientBookingOffering[]> {
    const uniqueIds = [...new Set(offeringIds)];
    if (!uniqueIds.length) return [];
    const loaded: ClientBookingOffering[] = [];
    for (let index = 0; index < uniqueIds.length; index += offeringsPerRead) {
      const chunk = uniqueIds.slice(index, index + offeringsPerRead);
      const page = await client.commerce.catalog.findBookingOfferingsByIds({
        ...catalogContext(),
        ids: chunk,
        include_price: true,
      });
      loaded.push(...page.items.filter((offering) => offering.booking_service_id === bookingServiceId));
    }
    return loaded;
  }

  function clearSelection(): Partial<ArkyBookingCalendarState> {
    return { selected_date: null, slots: [], selected_slot: null };
  }

  function assertBookable(current: ArkyBookingCalendarState, slot: ArkyBookingSlot): void {
    if (!slotAvailability(current, slot)) {
      throw new TypeError(`Booking resource ${slot.booking_resource_id} has no matching offering at this branch`);
    }
    if (choiceFor(current, slot.booking_offering_id)?.price?.price_id !== slot.price.price_id) {
      throw new TypeError(`Booking offering ${slot.booking_offering_id} has no matching price in this market`);
    }
  }

  function invalidate(): void {
    selectionRevision += 1;
    availabilityRevision += 1;
    state.set(emptyState());
  }

  function relabel(): void {
    if (state.get().booking_service) refresh();
  }

  const calendar = {
    scope,
    state,
    month_label,

    async select(params: ArkySelectBookingServiceParams): Promise<ArkyBookingCalendarState> {
      const locationId = requireId(params.location_id, "space location");
      const visit = visitSelection(params.selection);
      const selection = ++selectionRevision;
      availabilityRevision += 1;
      patch({
        booking_service: null,
        location_id: locationId,
        selection: visit,
        booking_choices: [],
        booking_choices_cursor: null,
        booking_resources: [],
        selected_booking_resource_id: null,
        availability: null,
        ...clearSelection(),
        loading: true,
        loading_choices: false,
      });
      try {
        await context.ensureMarketId();
        if (selection !== selectionRevision) return state.get();
        const service = await client.commerce.catalog.getBookingService({ ...catalogContext(), id: params.booking_service_id });
        if (service.id !== params.booking_service_id) throw new ArkyError("answer_mismatch", "The booking service read answered another service");
        const cartOfferingIds = [...new Set(cart.booking_lines.get().map((line) => line.type.booking_offering_id))];
        const cartChoices = await readChoicesForIds(service.id, cartOfferingIds);
        if (selection !== selectionRevision) return state.get();
        patch({
          booking_service: service,
          booking_choices: cartChoices,
          booking_choices_cursor: null,
          month: openingMonth(cartChoices),
          loading: false,
        });
        await loadMonth();
        return state.get();
      } catch (error) {
        if (selection === selectionRevision) patch({ loading: false });
        throw error;
      }
    },

    async loadMoreChoices(): Promise<ArkyBookingCalendarState> {
      return state.get();
    },

    async prevMonth(): Promise<ArkyBookingCalendarState> {
      const { month } = state.get();
      patch({ month: new Date(month.getFullYear(), month.getMonth() - 1, 1) });
      await loadMonth();
      return state.get();
    },

    async nextMonth(): Promise<ArkyBookingCalendarState> {
      const { month } = state.get();
      patch({ month: new Date(month.getFullYear(), month.getMonth() + 1, 1) });
      await loadMonth();
      return state.get();
    },

    async selectResource(params: ArkySelectBookingResourceParams): Promise<ArkyBookingCalendarState> {
      const current = state.get();
      if (params.booking_resource_id && !offersResource(current, params.booking_resource_id)) {
        throw new TypeError(`Booking resource ${params.booking_resource_id} has no offering for the selected booking service`);
      }
      patch({ selected_booking_resource_id: params.booking_resource_id, ...clearSelection() });
      await loadMonth();
      return state.get();
    },

    async setSelection(params: BookingSlotSelection): Promise<ArkyBookingCalendarState> {
      patch({ selection: visitSelection(params), ...clearSelection() });
      await loadMonth();
      return state.get();
    },

    setTimezone(params: ArkySetTimezoneParams): void {
      patch({ timezone: params.timezone, selected_slot: null });
      refresh();
    },

    selectDate(params: ArkySelectDateParams): void {
      patch({ selected_date: params.date, selected_slot: null });
      refresh();
    },

    selectFirstAvailableDate(): void {
      const first = state.get().days.find((day) => !day.blank && day.available);
      if (!first) return;
      patch({ selected_date: first.iso, selected_slot: null });
      refresh();
    },

    selectSlot(params: ArkySelectSlotParams): void {
      const current = state.get();
      const slot = params.slot;
      if (slot) {
        if (!current.booking_service || slot.booking_service_id !== current.booking_service.id) {
          throw new TypeError("The slot doesn't belong to the selected booking service");
        }
        if (current.selected_booking_resource_id && slot.booking_resource_id !== current.selected_booking_resource_id) {
          throw new TypeError("The slot doesn't belong to the selected booking resource");
        }
        assertBookable(current, slot);
      }
      const next = { ...current, selected_slot: slot };
      state.set({ ...next, days: days(next) });
    },

    async addToCart(params: ArkyAddSlotToCartParams): Promise<ClientCart> {
      const current = state.get();
      const { slot } = params;
      if (!current.booking_service || slot.booking_service_id !== current.booking_service.id) {
        throw new TypeError("The slot doesn't belong to the selected booking service");
      }
      assertBookable(current, slot);
      await cart.ensure();
      const result = await cart.addLine({
        ...(params.id !== undefined ? { id: params.id } : {}),
        price_id: slot.price.price_id,
        ...(params.record_ids !== undefined ? { record_ids: params.record_ids } : {}),
        type: {
          type: "booking",
          booking_offering_id: slot.booking_offering_id,
          location_id: slot.location_id,
          requested_interval: { from: slot.from, to: slot.to },
          guests: current.selection.guests,
          picks: visitPicks(current, slot),
          ...(params.session !== undefined ? { session: params.session } : {}),
        },
      });
      patch(clearSelection());
      refresh();
      return result;
    },
  };
  return { calendar, invalidate, relabel };
}

export type BookingCalendar = ReturnType<typeof createBookingCalendar>["calendar"];
