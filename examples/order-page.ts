import { formatMinor, latestPayment, paymentAmounts, paymentOutcome } from "arky-sdk";
import { store, party } from "./setup.js";

const orderId = new URLSearchParams(location.search).get("order_id");

if (orderId) {
  const opened = await store.commerce.order.fromLink({ id: orderId, url: location.href });

  const payments = await store.commerce.order.findPayments({ order_id: opened.order.id }, { order_token: opened.order_token });
  const latest = latestPayment(payments);
  const outcome = latest ? paymentOutcome(latest) : null;
  const amounts = paymentAmounts(payments);
  console.log(opened.order.number, outcome, latest ? formatMinor(amounts.net_paid, latest.money.currency, "en") : null);

  const checkout = store.commerce.checkoutFlow({ party });
  const reopened = await checkout.openOrder({ order_id: opened.order.id, url: location.href });
  if (reopened.state.outcome === "awaiting") {
    const next = await checkout.resumePayment();
    console.log(next.placed?.payment_action.type);
  }
}
