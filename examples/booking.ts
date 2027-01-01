import { formatPrice } from "arky-sdk";
import { store, party } from "./setup.js";

const { items } = await store.commerce.catalog.find({
  index: "storefront-eu",
  types: ["booking_service"],
  limit: 20,
});
console.log(items.map((item) => (item.item.type === "booking_service" ? item.item.booking_service_id : item.id)));

const calendar = store.commerce.bookingCalendar({ party });
calendar.state.subscribe((state) => console.log(state.loading, state.days.length, state.slots.length));

const { items: branches } = await store.space.location.find({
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
    console.log(slot.addons.map((addon) => [addon.service_key, addon.amount]));
    await calendar.addToCart({ slot });
  }
}

const checkout = store.commerce.checkoutFlow({ party });
console.log(checkout.cart === store.commerce.cart({ party }), checkout.cart.booking_lines.get().length);
