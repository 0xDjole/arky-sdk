import {
  epochMilliseconds,
  epochMillisecondsFromDate,
  epochMillisecondsNow,
  epochMillisecondsToDate,
} from "arky-sdk";
import type { EpochMilliseconds } from "arky-sdk";
import type { EpochMilliseconds as PublicEpochMilliseconds, CalendarDate } from "arky-sdk/types";
import {
  epochMilliseconds as utilityEpochMilliseconds,
  epochMillisecondsToDate as utilityEpochMillisecondsToDate,
} from "arky-sdk/utils";
import type { EpochMilliseconds as UtilityEpochMilliseconds } from "arky-sdk/utils";
import type {
  Identity,
  WeeklyHours,
  Cart,
  IdentityRead,
  DaySlots,
  ExperimentResults,
  CollectionRecordFieldInput,
  CollectionRecordFieldType,
  FindOrdersParams,
  GetAvailabilityParams,
  Money,
  Order,
  Fulfillment,
  FulfillmentStatus,
  Price,
  ProductPriceChange,
  BookingVisitPriceChange,
  SpacePlan,
  TimeRange,
} from "arky-sdk";

const instant: EpochMilliseconds = epochMilliseconds(1_704_164_645_678);
const publicInstant: PublicEpochMilliseconds = instant;
const utilityInstant: UtilityEpochMilliseconds = publicInstant;
const rootInstant: EpochMilliseconds = utilityEpochMilliseconds(0);
const fromDate: EpochMilliseconds = epochMillisecondsFromDate(new Date(0));
const now: EpochMilliseconds = epochMillisecondsNow();
const date: Date = epochMillisecondsToDate(utilityInstant);
const utilityDate: Date = utilityEpochMillisecondsToDate(rootInstant);
const wireNumber: number = instant;
const durationMs = now - fromDate;
const shiftedInstant = instant + 1_000;

void [date, utilityDate, wireNumber];

type Assert<T extends true> = T;
type Checked<T> = NonNullable<T> extends EpochMilliseconds ? true : false;
type Unchecked<T> = number extends T ? true : false;
type DateFieldValue = Extract<CollectionRecordFieldType, { type: "date" }>;
type DateTimeFieldValue = Extract<CollectionRecordFieldType, { type: "date_time" }>;

export type ContractChecks = [
  Assert<number extends EpochMilliseconds ? false : true>,
  Assert<typeof durationMs extends EpochMilliseconds ? false : true>,
  Assert<typeof shiftedInstant extends EpochMilliseconds ? false : true>,
  Assert<number extends Parameters<typeof epochMillisecondsToDate>[0] ? false : true>,
  Assert<string extends Parameters<typeof epochMilliseconds>[0] ? false : true>,
  Assert<Date extends Parameters<typeof epochMilliseconds>[0] ? false : true>,
  Assert<number extends Parameters<typeof epochMillisecondsFromDate>[0] ? false : true>,
  Assert<Checked<Identity["created_at"]>>,
  Assert<Checked<IdentityRead["updated_at"]>>,
  Assert<Checked<Cart["updated_at"]>>,
  Assert<Checked<Order["created_at"]>>,
  Assert<Checked<Order["lines"][number]["created_at"]>>,
  Assert<Checked<Extract<FulfillmentStatus, { type: "delivered" }>["delivered_at"]>>,
  Assert<Checked<Fulfillment["created_at"]>>,
  Assert<Checked<TimeRange["from"]>>,
  Assert<Checked<TimeRange["to"]>>,
  Assert<Checked<GetAvailabilityParams["from"]>>,
  Assert<Checked<FindOrdersParams["created_at_from"]>>,
  Assert<Checked<ExperimentResults["freshness_at"]>>,
  Assert<Checked<Extract<SpacePlan["end"], { type: "at" }>["at"]>>,
  Assert<Checked<DateTimeFieldValue["value"]>>,
  Assert<Checked<Extract<Order["lines"][number]["type"], { type: "booking" }>["interval"]["from"]>>,
  Assert<Unchecked<Extract<Extract<BookingVisitPriceChange, { type: "amount" }>["compare_at"], { type: "compare_at" }>["amount"]>>,
  Assert<Checked<Price["created_at"]>>,
  Assert<Checked<ProductPriceChange["effective_at"]>>,
  Assert<Unchecked<Extract<BookingVisitPriceChange, { type: "amount" }>["amount"]>>,
  Assert<Unchecked<Extract<Extract<BookingVisitPriceChange, { type: "amount" }>["compare_at"], { type: "compare_at" }>["amount"]>>,
  Assert<number extends ProductPriceChange["effective_at"] ? false : true>,
  Assert<Unchecked<Money["amount"]>>,
  Assert<DateFieldValue["value"] extends CalendarDate ? true : false>,
  Assert<DateFieldValue["value"] extends EpochMilliseconds ? false : true>,
  Assert<DaySlots["date"] extends CalendarDate ? true : false>,
  Assert<WeeklyHours[number]["type"] extends "weekday" | "day" | "day_closed" ? true : false>,
  Assert<number extends Order["created_at"] ? false : true>,
  Assert<number extends GetAvailabilityParams["from"] ? false : true>,
];

const checkedRange: TimeRange = { from: instant, to: epochMilliseconds(instant + 1) };
const checkedDateField: CollectionRecordFieldInput = { id: "date", key: "date", type: { type: "date", value: "2024-01-02" } };
const checkedMomentField: CollectionRecordFieldInput = { id: "moment", key: "moment", type: { type: "date_time", value: instant } };
void [checkedRange, checkedDateField, checkedMomentField];
