import { formatMinor, latestPayment, paymentAmounts, paymentOutcome } from "arky-sdk/client";
import { arky, buyer, shopPackage } from "./setup.js";

const orderId = new URLSearchParams(location.search).get("order_id");

if (orderId) {
  const opened = await arky.commerce.order.fromLink({ id: orderId, url: location.href });
  history.replaceState(history.state, "", opened.url);

  const payments = await arky.commerce.order.findPayments({ order_id: opened.order.id }, { order_token: opened.order_token });
  const latest = latestPayment(payments);
  const outcome = latest ? paymentOutcome(latest) : null;
  const amounts = paymentAmounts(payments);
  console.log(opened.order.number, outcome, latest ? formatMinor(amounts.net_paid, latest.money.currency, "en") : null);

  const checkout = arky.commerce.checkoutFlow({ buyer, package_id: shopPackage.id });
  const reopened = await checkout.openOrder({ order_id: opened.order.id, url: location.href });
  if (reopened.state.outcome === "awaiting") {
    const next = await checkout.resumePayment();
    console.log(next.placed?.payment_action.type);
  }
}
