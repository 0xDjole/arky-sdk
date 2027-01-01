import type { UnitSpan } from "../types/common";
import type {
  Fulfillment,
  FulfillmentExecution,
  FulfillmentLine,
  FulfillmentSplitLine,
  Tracking,
} from "../types/fulfillment";
import { FulfillmentSelectionError } from "../types/fulfillmentSelection";

export function fulfillmentExecution(fulfillment: Fulfillment): FulfillmentExecution | null {
  const status = fulfillment.status;
  if (status.type === "dispatched" || status.type === "delivered") {
    return { executed_at: status.dispatched_at, timing: status.timing };
  }
  if (status.type === "collected") {
    return { executed_at: status.collected_at, timing: status.timing };
  }
  return null;
}

export function fulfillmentTrackings(fulfillment: Fulfillment): Tracking[] {
  switch (fulfillment.type.type) {
    case "automatic_delivery":
    case "manual_delivery":
    case "replacement_delivery":
      return fulfillment.type.trackings;
    case "pickup":
    case "replacement_pickup":
      return [];
  }
}

export function isFulfillmentUnfinished(fulfillment: Fulfillment): boolean {
  const { type } = fulfillment.status;
  return type === "open" || type === "packed" || type === "ready";
}

export function isFulfillmentScheduled(fulfillment: Fulfillment, now: number): boolean {
  if (!isFulfillmentUnfinished(fulfillment)) return false;
  switch (fulfillment.type.type) {
    case "automatic_delivery":
    case "manual_delivery":
    case "pickup":
      return fulfillment.type.timing.type === "window" && fulfillment.type.timing.window.from > now;
    case "replacement_delivery":
    case "replacement_pickup":
      return false;
  }
}

export function isFulfillmentOnHold(fulfillment: Fulfillment): boolean {
  return isFulfillmentUnfinished(fulfillment) && fulfillment.holds.length > 0;
}

function checked(spans: UnitSpan[]): UnitSpan[] {
  if (spans.length > 1000) throw new FulfillmentSelectionError("Unit ranges exceed their supported bound.");
  let end = -1;
  for (const span of spans) {
    if (!Number.isInteger(span.first_unit) || span.first_unit <= end || span.first_unit < 0
      || !Number.isInteger(span.quantity) || span.quantity <= 0
      || span.first_unit + span.quantity > 4294967295) {
      throw new FulfillmentSelectionError("Unit ranges must be sorted, disjoint and coalesced.");
    }
    end = span.first_unit + span.quantity;
  }
  return spans;
}

function count(spans: UnitSpan[]): number {
  return spans.reduce((sum, span) => sum + span.quantity, 0);
}

function subtract(source: UnitSpan[], removed: UnitSpan[]): UnitSpan[] {
  const result: UnitSpan[] = [];
  for (const span of source) {
    let start = span.first_unit;
    const end = start + span.quantity;
    for (const cut of removed) {
      const cutEnd = cut.first_unit + cut.quantity;
      if (cutEnd <= start || cut.first_unit >= end) continue;
      if (cut.first_unit > start) result.push({ first_unit: start, quantity: cut.first_unit - start });
      start = Math.min(end, cutEnd);
      if (start >= end) break;
    }
    if (start < end) result.push({ first_unit: start, quantity: end - start });
  }
  return result;
}

export function fulfillmentLineUnits(line: FulfillmentLine): UnitSpan[] {
  const one: UnitSpan[] = [{ first_unit: 0, quantity: 1 }];
  switch (line.type.type) {
    case "rental_replacement":
      return one;
    case "rental_issue":
      return line.type.status.type === "included" ? one : [];
    case "order_product": {
      const assigned: UnitSpan[] = [{ first_unit: 0, quantity: count(checked(line.type.order_unit_spans)) }];
      const moved = checked(line.type.moved_units);
      const cancelled = checked(line.type.cancelled_units);
      const active = subtract(subtract(assigned, moved), cancelled);
      if (count(active) !== count(assigned) - count(moved) - count(cancelled)) {
        throw new FulfillmentSelectionError("Moved and cancelled units disagree with the units of the line.");
      }
      return active;
    }
    default:
      throw new FulfillmentSelectionError("The fulfillment line has an unsupported type.");
  }
}

export function fulfillmentLineQuantity(line: FulfillmentLine): number {
  return count(fulfillmentLineUnits(line));
}

export function selectFulfillmentSplitUnits(fulfillment: Fulfillment, lineId: string, quantity: number): FulfillmentSplitLine {
  if (!isFulfillmentUnfinished(fulfillment)) {
    throw new FulfillmentSelectionError("A fulfillment that has left or was cancelled has no units to split.");
  }
  const line = fulfillment.lines.find((value) => value.id === lineId);
  if (!line || !Number.isInteger(quantity) || quantity < 1) {
    throw new FulfillmentSelectionError("Select a line of the fulfillment and a whole quantity.");
  }
  if (line.type.type === "rental_replacement") {
    throw new FulfillmentSelectionError("A replacement sends one unit and can't be split.");
  }
  const available = fulfillmentLineUnits(line);
  if (count(available) < quantity) {
    throw new FulfillmentSelectionError("The selected quantity exceeds the remaining units of the line.");
  }
  const unit_spans: UnitSpan[] = [];
  let remaining = quantity;
  for (const span of available) {
    const take = Math.min(remaining, span.quantity);
    unit_spans.push({ first_unit: span.first_unit, quantity: take });
    remaining -= take;
    if (remaining === 0) break;
  }
  return { fulfillment_line_id: line.id, unit_spans };
}
