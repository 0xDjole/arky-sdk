import { formatPrice } from "arky-sdk/client";
import { arky, buyer } from "./setup.js";

const { items } = await arky.commerce.catalog.findItems({
  tier: "default",
  selection: { types: ["booking_service"], records: [], fields: [] },
  limit: 20,
});
console.log(items.map((item) => (item.item.type === "booking_service" ? item.item.booking_service_id : item.id)));

const calendar = arky.commerce.bookingCalendar({ buyer });
calendar.state.subscribe((state) => console.log(state.loading, state.days.length, state.slots.length));

const { items: branches } = await arky.tenant.location.find();
const [service] = items;
const [branch] = branches;
if (service?.item.type === "booking_service" && branch) {
  await calendar.select({ booking_service_id: service.item.booking_service_id, tenant_location_id: branch.id });
  const day = calendar.state.get().days.find((cell) => cell.available);
  if (!day) await calendar.nextMonth();
  calendar.selectFirstAvailableDate();
  const [slot] = calendar.state.get().slots;
  if (slot) {
    calendar.selectSlot({ slot });
    console.log(slot.date_text, slot.time_text, slot.is_multi_day, formatPrice(slot.price, "en"));
    await calendar.addToCart({ slot });
  }
}

const checkout = arky.commerce.checkoutFlow({ buyer });
console.log(checkout.cart === arky.commerce.cart({ buyer }), checkout.cart.booking_items.get().length);
