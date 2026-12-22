import { formatPrice } from "arky-sdk";
import { arky, buyer } from "./setup.js";

const { items } = await arky.commerce.catalog.find({
  index: "storefront-eu",
  types: ["booking_service"],
  limit: 20,
});
console.log(items.map((item) => (item.item.type === "booking_service" ? item.item.booking_service_id : item.id)));

const calendar = arky.commerce.bookingCalendar({ buyer });
calendar.state.subscribe((state) => console.log(state.loading, state.days.length, state.slots.length));

const { items: branches } = await arky.space.location.find({
  index: "locations",
  limit: 20,
});
const [service] = items;
const [branch] = branches;
if (service?.item.type === "booking_service" && branch) {
  await calendar.select({
    booking_service_id: service.item.booking_service_id,
    location_id: branch.id,
    selection: { guests: 2 },
  });
  const day = calendar.state.get().days.find((cell) => cell.available);
  if (!day) await calendar.nextMonth();
  calendar.selectFirstAvailableDate();
  const [slot] = calendar.state.get().slots;
  if (slot) {
    calendar.selectSlot({ slot });
    console.log(slot.date_text, slot.time_text, slot.is_multi_day, slot.spots, formatPrice(slot.price, "en"));
    console.log(slot.supplements.map((supplement) => [supplement.service_key, supplement.amount]));
    await calendar.addToCart({ slot });
  }
}

const checkout = arky.commerce.checkoutFlow({ buyer });
console.log(checkout.cart === arky.commerce.cart({ buyer }), checkout.cart.booking_lines.get().length);
