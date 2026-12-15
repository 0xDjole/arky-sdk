# arky-sdk

Official TypeScript SDK for [Arky](https://arky.io). It gives a client app everything it needs (products, carts, checkout with Stripe or Monri, sign-in, collections and records, bookings, orders, content), plus the Admin client for staff tools and scripts.

## Install

```bash
npm install --save-exact arky-sdk@<version>
```

Pin the exact version, so the Server, Admin and client apps move together.

## Start here

| You are building | Call | Import from |
|---|---|---|
| A website or web app | `initialize({ tenantId, salesChannelId }, options)`: the client plus reactive atoms, a cart store per buyer and market, a headless checkout and a booking calendar | `arky-sdk/client` |
| Server code, or your own state layer | `createClient(options)`: the stateless plain client, passing `tenant_id` and `sales_channel_id` / `market_id` per call | `arky-sdk/client` |
| Staff tools, scripts, back offices | `createAdmin({ apiUrl, apiToken? })` | `arky-sdk/admin` |
| A React app | `createArkyReact<AdminClient>()` or `createArkyReact<ArkyClient>()`: TanStack Query options and keys for every call of that client ([React](#react)) | `arky-sdk/react` |

`arky-sdk/client` exports everything a client app needs: both clients, the helpers (prices, fields, images, paging, payments), the error classes and every type. `arky-sdk/utils` holds the helpers on their own, and `arky-sdk/types` the types with the error classes and constants.

## How every call works

- **One params object, then request options.** A call takes one object of Arky's own fields, then optional request options: `signal`, `headers`, `onSuccess`, `onError`, and on the client `locale`, `market` and `order_token` for that one request. Each client has its own type for them: the Admin client takes `AdminRequestOptions`, without `locale`, `market` and `order_token`, and the client `RequestOptions`. Calls that act on a tenant name its `tenant_id` explicitly on stateless `createClient` and `createAdmin`, while `initialize({ tenantId, salesChannelId }, options)` fills `tenant_id` and `sales_channel_id` automatically.
- **One verb per kind of action.** `find…` reads a list. `get…` reads one record or view: `get({ id })`, `get({ slug })` where a record has slugs, `getByKey({ key })`, and for a content record `getByKey({ collection_id, key })`. Records change through `create`, `update` and `delete`. A cart or a checkout changes through `add…`, `remove…`, `set…` (replace a value) and `select…` (pick one of the offered choices). Business actions keep their own names: `quote`, `shipTo`, `checkout`, `place`, `cancel`, `pause`, `requestCode`, `verify`.
- **One casing rule.** Arky's data is snake_case: params, answers, atoms and the helpers' results. The SDK's own setup options and callbacks are camelCase: `apiUrl`, `createId`, `onComplete`.
- **Every list answers a page.** `{ items, cursor }`, with `cursor: null` on the last page. Pass the cursor back to read the next page, or let `readAllPages(read)` collect them and `paginate(read)` walk them. A missing record is an `ArkyApiError` with status 404 and its record's own code, such as `PRODUCT.NOT_FOUND` (see [Errors](#errors)).
- **The app picks every id.** A create takes the record's `id`, a canonical UUID v4 the app makes once per user action and sends again on every retry. The same request under the same id answers the stored record; a different request under it is refused (409). The SDK never makes an id up: client store calls that leave the `id` out take it from your `createId` factory.
- **Changes carry the version they read.** Updates and actions send `expected_updated_at` (the `updated_at` you read); a stale one is refused with 409. The cart store sends it for you. Stock actions and conversation assignment have their own checks. A stock action names the stock level (its id, or `expected_level_id` on a movement or a unit receipt) and its `action_id` (a unit receipt names its new unit's `id`), and an adjustment names the count it corrects in `expected_count` (the level's `on_hand`, or its `unavailable` with `from_set_aside`). When assigning a conversation, include the assignee you read in `expected_assigned_identity_id`. A value that moved is refused with 409 `GENERAL.CONFLICT`.
- **A cart keeps its market.** A cart call names the cart's own market: another one is refused with `409 CART.OTHER_MARKET`, so a cart kept from another market is read, or moved with an `update` whose `market_id` is the context's, before anything is added.
- **Plan access.** A tenant without plan access refuses client changes with `402 TENANT.SUBSCRIPTION_REQUIRED`, an email change and the code request for it included; buyers can still sign in, sign out, read and edit their profile, and read what they hold.
- **Context is explicit.** Client calls pass `tenant_id` (and `network_tenant_id`) in URL paths and `sales_channel_id`, `market_id` and `language` as parameters — never routing headers. `initialize({ tenantId, salesChannelId }, options)` fills `tenant_id`, `sales_channel_id`, and the current locale and market you set with `setContext({ locale, market })`. A catalog read names the price `tier` it reads, and a call names the company or one of its locations it acts for, never both. Every commercial call (access offerings, products, bookings and carts) names its market, even when the named channel sells in one: without it Arky refuses with 409 `SALES_CHANNEL.MARKET_REQUIRED`, and a market the channel doesn't sell in with `SALES_CHANNEL.MARKET_NOT_LISTED`. A request through an archived sales channel of the tenant is refused with 409 `SALES_CHANNEL.NOT_ACTIVE`, which leaves the shopper's session as it is. Content reads need no market. A locale outside the tenant's languages is refused with `TENANT.LANGUAGE_NOT_SUPPORTED`.
- **Errors carry a code.** Everything the SDK throws at runtime is an `ArkyError` with a `code` that you map to your own text. A `TypeError` means your code passed a wrong value. See [Errors](#errors).

## 1. Set up the store

```typescript
import { createOrderToken, initialize } from "arky-sdk/client";

const arky = initialize({ tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" }, {
  locale: "en",
  market: "eu",
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});

const setup = await arky.tenant.load();
const access = await arky.commerce.catalog.getAccess();
console.log(setup.key, setup.languages, arky.currency.get(), access.tiers.map((tier) => [tier.tier, tier.level.type]));
```

- **The three factories are required.** The app picks every session and record id and every order token; `createOrderToken` makes a token in the shape Arky accepts. Without them `initialize` throws a `TypeError`.
- **`apiUrl`** defaults to `https://api.arky.io`. The tenant and sales-channel IDs are required canonical UUID v4 values. They are public identifiers and authenticate no person.
- **Sessions** are kept in `localStorage`, separately for each API URL, tenant and sales channel. During server rendering, pass a request-local `sessionStorage` adapter. A store made with `parentSession` keeps no session of its own and carries the sign-in its Network tenant's client holds instead ([Signing in at the Network tenant](#signing-in-at-the-network-tenant)).
- **`arky.tenant.load()`** reads the tenant's setup and the current market and fills the `setup`, `market` and `currency` atoms; the market's `payment_option_ids` lists its payment options, and each quote's `payment_option_ids` lists the ones that can pay that cart. The client reads each market once for each credential: `arky.client.tenant.market.getCurrent()` answers the current one from the same read. `arky.getSetup()` only answers the setup: `key`, `timezone`, `languages`, `payment_options`, `sign_in`, the ways a person may sign in here, each `{ type: "email" | "phone", signup, pin }` ([Sign-in](#6-sign-in)), and `seller`, which is `{ type: "seller", name, address }` with the tenant's legal name and postal address, or `{ type: "none" }`. The setup is read once for each credential the client sends: none, an anonymous session or a sign-in. A read made with one credential is never answered to a call made with another, and an answer that arrives after the credential changed is not kept. A `409 PAYMENT_METHOD.TERMS_CHANGED` refusal (the tenant changed an option's saved-card wording) drops it, so the next `getSetup()` or `tenant.load()` reads the new wording.
- **Price tiers.** `commerce.catalog.getAccess()` lists the buyer's tiers in the current market and sales channel. The same tier can appear in several catalog rules with different targets. Read the effective `level` on the returned item and price. `browse` allows discovery, `see_prices` includes prices and `buy` includes the checkout mode. Enable purchase only for the specific price whose `level.type` is `"buy"`.
- **Access offerings and plans.** An offering groups purchase options. Each plan grants one access definition and sets its own terms. `exclusive` permits one open agreement per subject and target. `multiple` permits separate agreements. Use `commerce.accessOffering.find()` to list visible plans and prices, then [select a plan](#buying-an-access-plan).
- **`setContext({ locale, market })`** changes the language or the market. A market change clears every cart view; each market keeps its own carts and its own cart store, and switching back reads them again.

The store has the same calls as the plain client, under the same names. On top of them it has atoms (`session`, `setup`, `market`, `currency`, `locale`, …) and three helpers, each for one buyer and price tier in the current market: `commerce.cart(scope)`, `commerce.checkoutFlow(scope)` and `commerce.bookingCalendar(scope)`. The plain client's own cart calls stay reachable at `arky.client.commerce.cart`.

## 2. Products

A tenant's catalog lists its products and booking services in one price tier, and `commerce.catalog.findItems` pages them:

```typescript
import { findField, formatMinor, getFieldTextValue, getImageUrl } from "arky-sdk/client";
import type { CatalogItem, ClientProduct, Media } from "arky-sdk/client";

const page = await arky.commerce.catalog.findItems({
  tier: "default",
  include_price: true,
  selection: { types: ["product"], records: [], fields: [] },
  limit: 24,
});
const productIds = page.items.flatMap((item) => (item.item.type === "product" ? [item.item.product_id] : []));
const { items: products } = await arky.commerce.product.findByIds({ ids: productIds });
const productById = new Map<string, ClientProduct>(products.map((product) => [product.id, product]));
const imageIds = products.flatMap((product) => {
  const image = findField(product, "image");
  return image?.type.type === "media" ? [image.type.media_id] : [];
});
const images = await arky.media.find({ ids: imageIds });
const imageById = new Map<string, Media>(images.map((image) => [image.id, image]));

const rows = page.items.map((item: CatalogItem) => {
  const detail = item.item.type === "product" ? productById.get(item.item.product_id) : undefined;
  const image = detail ? findField(detail, "image") : undefined;
  const summary = item.price_summary;
  return {
    name: detail ? getFieldTextValue(findField(detail, "name"), "en") : item.id,
    image: image?.type.type === "media" ? getImageUrl(imageById.get(image.type.media_id), "medium") : null,
    from: summary ? formatMinor(summary.min_amount, item.currency, "en") : "",
    href: detail ? `/products/${detail.slugs.en}` : `/products/${item.id}`,
  };
});
console.log(rows, page.cursor);
```

- **One search for every priced item.** An answer names its `tier` and `market_id`, what it lists (`item`: `{ type: "product", product_id }` or `{ type: "booking_service", booking_service_id }`) and its `sort_position`. `selection` narrows and orders the answers:
  - `types` (`product`, `booking_service`), `text`, `records` and field filters `fields` on the listed product or service. `records` lists `{ record_id, query }`: the items that picked that record, whose answers to the record's `schema` match every `query` (`select`, `number`, `boolean` or `geo_location` on a schema field's `key`);
  - `price: { min_amount?, max_amount? }` and `price_basis` (`product_unit` for products, `booking_offering` for booking services). Every price of one item has the same basis, so an item matches when its basis is the one asked for and its lowest to highest price overlaps the range. Search is per item, not per variant: a page that needs one variant reads that variant's price;
  - `sort`: `position` (the default) or `starting_price` (needs `price_basis`), and `direction`, `asc` unless you ask for `desc`. `text` matches words and word starts of an item's text, or the listed record's exact key, and keeps the order you ask for.
- **Prices in search.** With `include_price: true` and an access level that shows prices, an answer has its `currency` and `price_summary`, `{ basis, min_amount, max_amount, price_count }` over the item's prices on sale in that tier.
- **Pages.** A page holds 20 answers unless you ask for more, and a page can come back short with a `cursor`: follow it.
- **Media.** `media.find({ ids })` takes any number of ids, reads them 100 at a time and answers a plain array, and an answer that isn't a list or names a file it didn't ask for is refused (`ArkyError` `answer_mismatch`); `content.load` and `loadRecords` read their media through it. Client reads answer Public files, with their URL at `content.original.url`. Images also come as `thumbnail`, `small`, `medium` and `large`, and `getImageUrl(media, size)` picks one. Private files have null metadata URLs and `getImageUrl` returns null for them.
- **Texts are fields.** `findField(record, key)` finds a field and `getFieldTextValue(field, locale)` reads its text in the language you name, never another; an empty string means there is none.

A product page reads the product by its slug in the current language, then a variant with its price:

```typescript
const product = await arky.commerce.product.get({ slug: "classic" });
const variant = await arky.commerce.productVariant.get({
  product_id: product.id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});
const byKey = await arky.commerce.product.getByKey({ key: "classic-x1" });
console.log(variant.price ? [variant.price.price_id, variant.price.unit_price.amount] : null, byKey.id);
```

- **Reads.** `get` takes `{ id }` or `{ slug }`; a key is read with `getByKey({ key })`. Booking services read the same way; collections, markets and access offerings read by `{ id }` or with `getByKey({ key })`.
- **Prices.** Each price belongs to a product variant, booking offering or access plan in one tier and market. With `include_price: true`, `productVariant.get` and `productVariant.find` return `price` as `{ level, tier, price_id, tax_mode, unit_price, compare_at, priced_at }` or `null`. Pass the selected `price_id` to the cart.
- **More reads.** `productVariant.findByIds({ ids })` reads several variants, and `product.findByIds({ ids })` reads up to 100 products in one request, answering `{ items, cursor: null }` in the order asked. Staff read up to 100 variants with `commerce.productVariant.find({ tenant_id, ids })`, which takes no other filter, sort or page.

## 3. Cart

`arky.commerce.cart({ buyer, tier })` answers the cart store of that buyer and price tier in the current market: the same store on every call, shared with the checkout flow and the booking calendar of the same scope. A shopper who switches market gets that market's cart store. A store kept from before the switch refuses its next call with `CartError` `context_changed`. Client cart reads answer the buyer's copy of the cart, `ClientCart`, and the line helpers take it. Its quote is the buyer's copy too, `ClientCartQuote`.

```typescript
const cart = arky.commerce.cart({ buyer: { type: "identity" } });
cart.item_count.subscribe((count) => console.log("items", count));
cart.status.subscribe((status) => console.log(status.error?.code));

await cart.ensure();
await cart.addProduct({ variant_id, quantity: 1, price: { price_id } });
const [line] = cart.product_items.get();
if (line) {
  await cart.setProductQuantity({ line_item_id: line.id, quantity: 2 });
  await cart.removeItem({ line_item_id: line.id });
}
```

- **Atoms:**
  - `cart`, `product_items`, `booking_items`, `subscription_items`, `item_count` (product units, one per booking line, and each subscription line's quantity);
  - `quote_result` and `promotion_codes`, where `promotion_codes` holds every code the quote lists, each with its `state`: `applied`, `stopped` (a promotion ahead of it stopped the ones after it) or `not_applied` (it takes nothing off this cart);
  - `status`: `loading`, `syncing`, `fetching_quote`, `processing_checkout`, `error` and `quote_error`, where an error is `{ code, message }`.
- **Reads:** `ensure()` loads the cart this browser selected for the buyer and market, or creates one under an id from `createId`, kept across a lost answer. `load()` only loads; `create({ id?, place_of_sale? })` only creates. A tenant whose branches issue fiscal receipts names the cart's place of sale, `{ type: "tenant_location", tenant_location_id }` or `{ type: "none" }`, when it creates the cart or later with `setPlaceOfSale({ place_of_sale })`. With no session, `load()` answers `null` and sends nothing, so someone who only browses leaves no record; the first write opens an anonymous session ([Sign-in](#6-sign-in)). A selected cart that now names another buyer or market ends the selection: another buyer is refused once with `CartError` `other_cart`, another market reads as no cart.
- **Changes:** each answers the changed cart and sends the cart id and version for you. Line ids come from `createId` when you leave them out.
  - lines: `addProduct`, `addBooking`, `addSubscription`, `setProductQuantity({ line_item_id, quantity })`, `removeItem({ line_item_id })`, `clear()`;
  - checkout details: `shipTo({ destination, contact_email? })`, `setDeliveryGroups({ delivery_groups })`, `selectShippingMethod({ shipping_method_id })`, `setBillingAddress({ billing_address })`, `setBuyer({ buyer })` (a company buyer's `purchase_order_number`; the buyer stays the one this cart store is for, else `CartError` `not_ready`), `setPlaceOfSale({ place_of_sale })`, `setPromotionCodes({ promotion_codes })`, which replaces the whole list, so pass the codes you keep plus the new one;
  - subscription deliveries: `setFutureDeliveries({ subscriptions })` and `quoteFutureDeliveries({ subscriptions })`.
- **Quote and checkout:** `quote({ contact_email? })`, `checkout(...)`, `retainCheckout(...)`, `pendingCheckout()` and `recoverCheckout()`. `checkout` and `recoverCheckout` answer the placed order; the cart store keeps no copy of it. Most pages use the [checkout flow](#4-checkout) instead.
- **After a failed write:** a write whose answer is lost, or that is refused because the cart changed (409), drops the view: `cart` and `quote_result` turn `null`, and the next `ensure()` reads the current cart. `reset()` drops the view by hand; `clear()` empties the cart in Arky. A change made while another change to the same cart is still being sent is refused with `CartError` `busy` before anything is sent, and the view keeps the first change's answer.
- **Prices.** Each line specifies `price: { price_id }`. For a variant use its `price.price_id`. For an access plan use the selected row's `prices[i].id`. Subscription discounts can use an `access_offering` or `access` promotion condition.

A cart line names its variant. To show names, quote the cart and read its products:

```typescript
import { findField, getFieldTextValue } from "arky-sdk/client";

const cart = arky.commerce.cart({ buyer: { type: "identity" } });
await cart.ensure();
const quote = await cart.quote();
console.log(quote.lines.map((line) => (line.type === "product" ? getFieldTextValue(findField(line.product, "name"), "en") : line.type)), quote.totals.total);
```

The quote is in the store's locale, and each product line's `snapshot` keeps the variant's `variant_sku` and `variant_fields` as they were quoted. A product line's `compare_at` is its price's comparison amount, or `null` when the price has none. A product line also names its `product` (`{ id, key, fields }`) and its variant's `shipping_profile_id` (`null` when the variant doesn't ship), so a page names the line and `shipTo` groups shipped lines by profile without reading any variant. The cart's own product lines answer their `product_id`, which a cart update never sends back. A delivery's `money` is `{ price, discounts, tax }`, where only a delivery's `tax` may be `follow_goods`. `quote.ready` is false while `quote.blockers` lists what is missing: a delivery, a shipping choice, a billing address, a taken booking slot, and so on. Each delivery's `offers` name their shipping method by `shipping_method_key` and `shipping_method_fields`, so a page can show "Courier €45". A rate that needs a weight Arky doesn't know is left out of `offers` and listed in the delivery's `unavailable` with its `code` (`SHIPPING.WEIGHT_UNKNOWN`).

Arky works out every amount a page shows, so a page never adds up money itself:
- **Line totals.** Each product, booking and subscription line has `totals: { subtotal, discount, tax, total }`, a booking line's for all its `capacity_units` and a subscription line's the sum of its `items` (`get_product`, `rent_product`) and its `fee`, each with its own `totals`. `total` is `subtotal - discount + tax` in a tax-exclusive market and `subtotal - discount` in an inclusive one.
- **Delivery totals.** Each delivery has `totals` in the same shape, or `null` until shipping is selected. Use `quote.totals.total` for the amount due now. When a switch applies credit from a previous order, the amount due can be lower than the new order's full value.
- **One shipping method for the whole cart.** `shipping_choices: [{ shipping_method_id, amount }]` lists each method that serves every delivery, with the sum of its offers, which is what `selectShippingMethod({ shipping_method_id })` sets before delivery promotions and tax.
- **Delivery estimates.** A delivery's and an offer's `delivery_estimate` is `{ min, max }` in business days, or `null`.

## 4. Checkout

`arky.commerce.checkoutFlow({ buyer, tier })` is a headless checkout for your own cart page: steps, state and errors, and no UI.

```typescript
import { mountCheckoutAction } from "arky-sdk/client";

const checkout = arky.commerce.checkoutFlow({ buyer: { type: "identity" } });
checkout.state.subscribe((state) => console.log(state.step, state.error?.code));

let state = await checkout.open();
checkout.setContact({ contact_email: { email: "ana@example.com", language: "en" } });
state = await checkout.shipTo({ destination: { type: "delivery", address } });
for (const delivery of state.quote?.deliveries ?? []) {
  const [offer] = delivery.offers;
  if (offer) {
    state = await checkout.selectShipping({
      delivery_group_id: delivery.delivery_group_id,
      shipping_rate_id: offer.shipping_rate_id,
    });
  }
}
if (state.step === "payment") state = await checkout.place({ return_url: (orderId) => `${location.origin}/order?order_id=${orderId}` });

const placed = state.placed;
if (placed && placed.payment_action.type !== "none") {
  await mountCheckoutAction({ action: placed.payment_action, payment_id: placed.payment_id, element: "#payment" });
}
```

- **Steps.** `state.step` is one of:
  - `cart` covers an empty cart or a blocker that requires a change to the cart. Read `quote.blockers` for the affected line and reason. Examples include a taken slot, `tax_unavailable`, `insufficient_stock` with `available_quantity`, `record_condition_refused`, `payment_unavailable`, `subscription_minimum_conflict` and `purchase_limit`. A pending change can return `subscription_change_scheduled`. For `subscription_change_refused`, show the line's refusal `code`. A second agreement in an exclusive offering can fail the quote with `409 CART.OFFERING_SUBSCRIBED`.
  - `details`: the contact (an email or a phone number), an address, the billing address, a purchase order number or the place of sale is missing (`place_of_sale_required`: set it with `setPlaceOfSale`), the chosen branch doesn't sell now (`place_of_sale_not_active`), a company buyer at a place whose fiscal system is TaxCore has no verified tax ID for that country that TaxCore takes (`fiscal_buyer_tax_id_required`), a subscription line still needs a delivery (`subscription_delivery_required`), or a delivery no longer fits its lines (`delivery_unavailable`: set it again with `shipTo`);
  - `shipping`: a delivery needs its shipping choice;
  - `payment`: ready to place;
  - `paying`: the order waits for its payment, or a kept checkout waits for `recover()`;
  - `placed`: paid, to pay later (cash on delivery), unconfirmed (the provider's answer needs checking) or free.
  - Every blocker kind has its step; a kind this SDK doesn't know yet holds the `cart` step.
- **State:** the `cart`, the `quote` with its `blockers`, `contact_email`, `contact_phone`, `contact_name` (`{ first_name, last_name }` or `null`), `destination` (read from the cart's delivery), `billing_address`, the chosen `payment_option_id` (the quote's suggestion until you pick one), the `pending` request, the `placed` order with its `payment_method_id` and `payment_method_setup` (set when placing saves a card), its `payment` and `outcome`, `busy` and `error`.
- **Steps you call.** Each step that reads or writes Arky answers the new state. `setContact` and `selectPaymentOption` only change the state.
  - `open()` and `refresh()` (quote again);
  - `setContact({ contact_email, contact_phone?, contact_name? })`, `shipTo({ destination })`, `setPlaceOfSale({ place_of_sale })`, `setBillingAddress({ billing_address })`;
  - `selectShipping({ delivery_group_id, shipping_rate_id })` and `selectPaymentOption({ payment_option_id })`;
  - `setPromotionCodes({ promotion_codes })`;
  - `place({ return_url?, save_payment_method?, payment_method_terms? })`;
  - `reset()` leaves `placed` or `paying` and keeps the contact, for a buyer who keeps shopping on the same page. `open()` drops a finished order by itself and keeps one still waiting for its payment.
- **Contact.** The order's contact is an email with the language its emails are written in (`contact_email: { email, language }`, or `null`), a phone number in E.164 form (`contact_phone`, such as `+38761234567`), or both, plus an optional `contact_name` with both `first_name` and `last_name` that the SDK never fills in; `setContact` with neither an email nor a phone throws `not_ready`. `open()` names no contact: the page sets it with `setContact` from its own field, the billing address or the session, in the page language, and the flow stays on `details` until then. Each `setContact` states the whole contact, so a name it leaves out is cleared. After `setContact`, every quote sends the email and the phone, so a promotion with a per-buyer limit counts a guest by them. A company buyer's purchase order number is set with `checkout.cart.setBuyer({ buyer })`.
- **Placing.** `place` pays with one of the quote's payment options, or places a free order at a zero total. The quote's `payment_option_ids` lists only the options that can pay this cart, so pick from it as it is. A paid subscription is paid by card at checkout: a cart with a subscription line that charges money or saves a card lists only card options, and Arky refuses cash on delivery and manual options for it with `CART.CARD_REQUIRED`. When the cart needs a payment and no option can take it, the quote shows `payment_unavailable` with the reason's `code` (`CART.CARD_REQUIRED`, `CART.DEDICATED_SETUP_NEEDS_STRIPE`, `PAYMENT_METHOD.TERMS_UNAVAILABLE` or `CART.PAYMENT_OPTION_UNAVAILABLE`), and checkout answers that code. When a subscription line's `saves_card` in the quote is true, the order saves the buyer's card: `place({ payment_method_terms })` passes the card wording the buyer accepted, the flow sends `save_payment_method: { type: "save", terms }`, and `place` without that wording, or with `save_payment_method: false`, is refused with `not_ready` before anything is sent. Without such a line the flow sends `{ type: "dont_save" }` unless the page passes `save_payment_method: true` with the wording. At a zero total a saved card sends the selected payment option instead of a free order, and Arky saves the card a recurring subscription needs through Stripe's setup; the quote then lists only Stripe options with saved-card wording in its language. Pass `state.placed.payment_method_setup` to `mountPaymentMethodSetup({ setup, element })`, confirm it, then call `commerce.paymentMethod.completeSetup({ id: state.placed.payment_method_id })`. Arky refuses that place with `CART.NOTHING_DUE` when no line saves a card. A Monri tenant can't take such a cart, because Arky saves a Monri card only from a paid checkout: its quote shows `payment_unavailable` with `CART.DEDICATED_SETUP_NEEDS_STRIPE`.
- **On account.** A company buyer with on-account terms checks out through the cart store instead: `checkout.cart.checkout({ contact_email: { email, language }, payment: { type: "on_account", payment_option_id } })`. A cart with a subscription line that charges money or saves a card is never put on account (`CART.ON_ACCOUNT_PAID_SUBSCRIPTION`). A tenant that sells a subscription paid by invoice sells a product and, once it is paid, gives the subscription through a zero-price order, or assigns it with the Admin `commerce.subscription.assign` when it needs no order.
- **After placing:** `recover()` finishes a kept checkout, `resumePayment()` reopens the order's checkout payment page while its payment window is open, `refreshPayment()` reads the payment again, and `openOrder({ order_id, url })` reopens an order after a payment redirect. `openOrder` answers `{ state, url }`, where `url` is the link without its order token.
- **Errors:** every step throws a `CheckoutFlowError` and records `{ code, message }` in `state.error`. The codes are:
  - `busy` (a step is already running), `not_ready` and `pending` (recover the kept checkout first);
  - `presentation_changed`: the state then shows the new quote, which the buyer reviews before placing again;
  - `refused`, `interrupted` (try again or `recover()`), `unavailable` (no browser storage or lock) and `failed`.

### Paying with Stripe or Monri

`mountCheckoutAction({ action, payment_id, element, onComplete?, onValidationError? })` mounts the payment form into `element` (a selector or an element). It answers what it mounted, or `null` when the order has nothing to pay:

- **Stripe** mounts Stripe's embedded Checkout. `onComplete` runs when Stripe reports the payment done; call `checkout.refreshPayment()` then, or read the order page after the `return_url` redirect.
- **Monri** mounts Monri's card form. It needs the `payment_id` and the buyer's billing details, so call the mount's `confirm` from your pay button. `onValidationError` gets a `MonriCheckoutError` with code `invalid_card` while the card details are wrong, and `null` when they are fine.

```typescript
import { mountCheckoutAction, MonriCheckoutError } from "arky-sdk/client";

const placed = arky.commerce.checkoutFlow({ buyer: { type: "identity" } }).state.get().placed;
if (placed && placed.payment_action.type === "monri_components") {
  const mount = await mountCheckoutAction({ action: placed.payment_action, payment_id: placed.payment_id, element: "#payment" });
  if (mount?.type === "monri_components") {
    try {
      await mount.confirm({
        full_name: "Ana Horvat",
        address: "Main Street 1",
        city: "Zagreb",
        zip: "10000",
        phone: "+385 1 234 567",
        country: "HR",
        email: "ana@example.com",
      });
    } catch (error) {
      if (!(error instanceof MonriCheckoutError)) throw error;
      console.log(error.code);
    }
  }
}
```

A `MonriCheckoutError` says what went wrong:
- `invalid_details` lets the buyer correct the form;
- `unknown_result` means the payment needs checking, so never start a second checkout;
- `already_submitted`, `invalid_action` and `unavailable` (Monri needs an HTTPS page).

Saved cards use `commerce.paymentMethod.requestSetup`, `startSetup`, `mountPaymentMethodSetup({ setup, element })` and its `confirm({ return_url })`, then `completeSetup`, which answers the card as Arky holds it without asking Stripe; Stripe's own setup post is what makes it ready. A Monri option refuses this setup (`PAYMENT_METHOD.DEDICATED_SETUP_NEEDS_STRIPE`), because Arky saves a Monri card only from a paid checkout.

A subscription replaces its card by saving a new one and selecting it: `commerce.subscription.selectPaymentMethod({ id, expected_updated_at, payment_method_id })` charges any renewal that's owed, and `resume` then restarts a blocked subscription. A Stripe card is saved with the setup above. A Monri subscription's buyer places a paid checkout under the Monri option with `place({ save_payment_method: true, payment_method_terms })` and, once its payment succeeds, selects `state.placed.payment_method_id`. Arky has no payment page for an owed renewal order.

Each checkout action and card setup carries `runs_on`, which says where the payment runs: `{ type: "provider" }`, or `{ type: "simulator", api_url }` on a [test tenant](#test-tenants). These two mounts handle both, so the same site code works on a test tenant and a live one. On a test tenant the mount draws a test payment form in the page's own words: pass `simulator_texts: { title, description, complete, decline, expire, cancel }` to `mountCheckoutAction` and `mountPaymentMethodSetup`. A simulated payment mounted without them is refused with `ArkyError` `not_ready`; a live payment ignores them.

## 5. Order page

An order email links to the order with a `#order_token=...` fragment, so a guest can open it in any browser:

```typescript
import { latestPayment, paymentAmounts, paymentOutcome } from "arky-sdk/client";

const opened = await arky.commerce.order.fromLink({ id: orderId, url: location.href });
history.replaceState(history.state, "", opened.url);

const payments = await arky.commerce.order.findPayments({ order_id: opened.order.id }, { order_token: opened.order_token });
const latest = latestPayment(payments);
console.log(opened.order.number, latest ? paymentOutcome(latest) : null, paymentAmounts(payments).net_paid);
```

- **`order.fromLink({ id, url })`** checks the token, reads the order with it, keeps the token for that order and answers `{ order, url, order_token }`, where `url` is the link without the token. A link without a token uses the token kept at checkout, or the user's session. A malformed token is an `ArkyError` with code `invalid_link`.
- **Tokens are sent only when you pass them.** Order reads send a token only as the request option `{ order_token }`. The order, its payments and fulfillments, `resumePayment`, `downloadAsset`, cancellations, reschedules and returns accept it. `order.retainedToken({ order_id })` answers the kept one. Keep payment provider return URLs free of the token.
- **`paymentOutcome(payment)`** says what a payment means to the shopper: `paid`, `awaiting`, `unconfirmed` (the provider's answer is unclear and the team settles it, so tell the shopper you will email them) or `failed`. `latestPayment(payments)` picks the newest.
- **`paymentAmounts(payments)`** adds up an order's payments (`ClientPayment[]`) as Arky does: `paid`, `refunded`, `refund_pending`, `disputed` and `net_paid`. `disputed` nets each reinstatement against its withdrawal, and counts a withdrawal Stripe reports in another currency as the dispute's own amount. It leaves out what is still owed, because that also subtracts the order's credits, which a client doesn't read.
- **Buyer's copies.** Client order, payment and return reads answer the buyer's copies (`ClientOrder`, `ClientPayment`, `ClientReturn`), which leave out what only the tenant team sees, such as who recorded a payment; `paymentOutcome`, `paymentAmounts` and the line helpers take them.
- **Invoices.** A client order carries light copies `{ id, type, created_at }`. An `unissued_invoice` names its `reason`: `awaiting_outside_number`, `awaiting_receipts`, `counter_held` or `blocked`. Issued `invoice` and `reversed_invoice` copies carry their number and issue time; `credit_note` and `reversal` also name the invoice they correct. `outside_invoice` and `outside_credit_note` carry the merchant’s number and document (`{ type: "link", url }` with an HTTPS URL or `{ type: "paper" }`), and an outside credit note names its credited `invoice_id`. `commerce.order.getInvoice({ order_id, invoice_id })` reads a full document with the same Order access. Arky documents hold frozen seller, buyer, lines and totals; `fiscal_receipts` names their pending or numbered receipts. Payments belong to the Order.
- **Receipts.** A client order carries its fiscal `receipts`, oldest first, as light copies `{ id, type, document, created_at }`. `type` is `sale`, `advance`, `next_advance`, `advance_settle`, `advance_return`, `advance_correction`, `final`, `refund`, `correction` or `copy`, and `document` names the fiscal system with the receipt's `state`: `tax_core` (`done` with its `invoice_number` and `verification_url`), `fbih_printer` (`done` with its `receipt_number`) or `croatia_cis` with its `number` (`done` with its `jir`). A `tax_core` receipt issued on another device is `done_on_other_device` with its `invoice_number`. An `fbih_printer` receipt written by hand is `written_by_hand` with its `hand_number`, then `printing_after_hand` and `done_after_hand` with the printed `receipt_number`, or `print_failed_after_hand` while the print waits for staff; one issued on another device is `done_on_other_device` with its `receipt_number`, a string.

To order again, `reorder({ id, order_id, buyer, market_id })` builds a new cart from the products the order bought directly, in the market it names, at today's prices there, with the same access as creating a cart there. The `buyer` is the order's own (`CART.REORDER_BUYER`). A product that isn't sold in that market, or that can't be bought now, is left out and listed in `left_out`; when nothing is left, Arky refuses with `CART.REORDER_NOTHING_LEFT`. The new cart becomes this browser's cart for that buyer and market, so the cart store's `load()` reads it:

```typescript
const reordered = await arky.client.commerce.cart.reorder({
  tenant_id: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19",
  sales_channel_id: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28",
  market_id: "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94",
  id: crypto.randomUUID(),
  order_id: orderId,
  buyer: { type: "identity" },
});
const cart = await arky.commerce.cart({ buyer: { type: "identity" } }).load();
console.log(cart?.id === reordered.cart.cart.id, reordered.left_out.map((line) => line.variant_id));
```

## 6. Sign-in

```typescript
arky.session.subscribe((session) => console.log(session?.type));

await arky.identity.requestCode({ channel: { type: "email", email: "ana@example.com", language: "en" } });
const step = await arky.identity.verify({ code: "123456" });
if (step.type === "pin_needed") await arky.identity.enterPin({ pin: "4821" });
const me = await arky.identity.getMe();
if (me) {
  await arky.identity.updateMe({
    expected_updated_at: me.updated_at,
    records: [{ record_id: crypto.randomUUID(), fields: [] }],
  });
}
const { items: orders } = await arky.commerce.order.find({ limit: 20 });
console.log(orders.length);
const signedOut = await arky.identity.logout();
console.log(signedOut.type);
```

- **Who may sign in.** A person signs in at the tenant with a code sent to an email or a phone number when one of the tenant's access definitions lets that channel in. `getSetup().sign_in` lists them, each `{ type: "email" | "phone", signup, pin }`: `signup` is `{ type: "open" }` when anyone may sign up that way and `{ type: "invited" }` when only someone the tenant invited may, and `pin` is `{ type: "required" }` when a PIN follows the code. `requestCode({ channel })` takes `{ type: "email", email, language }` or `{ type: "phone", number, language }` (E.164, such as `+38761234567`), sends the code in that language and answers `{ session_id, code_expires_at }`. The sign-in session's id comes from `createSessionId`: the same channel asked again keeps it, so a lost answer is retried under the same id, and another channel takes a new one; pass `session_id` to name one yourself. When a phone code doesn't arrive, `requestCode({ channel, sms_only: true })` asks again by SMS alone, skipping Viber and WhatsApp; it goes under a new sign-in id, because the same id would only repeat the code already waiting. An email channel with `sms_only` is refused with `400`.
- **Code, then PIN.** `verify({ code })` answers `{ type: "signed_in", token }`, or `{ type: "pin_needed", session_id, pin, expires_at }` when a PIN follows: `pin.type` is `"enter"` for a person who has a PIN and `"choose"` for one who has none yet, and `enterPin({ pin })` sends it either way and signs in. The client's `session` is then `{ type: "signed_in", id, identity_id, identity, signed_in_with }`, where `signed_in_with` names the channel the code went to, and the cart store follows the signed-in identity.
- **Sign-in refusals** carry their own codes: `SIGN_IN.CODE_RECENT` (a new code too soon after the last), `SIGN_IN.CODES_BUSY` (Arky is sending many codes right now; ask again in a minute), `SIGN_IN.CODE_INVALID` (a wrong or expired code, or none waiting; `verify` takes the next code under the same sign-in, and `requestCode` after it sends a new code under a new one), `SIGN_IN.ATTEMPTS_EXHAUSTED` (too many wrong codes; ask for a new one), `SIGN_IN.NOT_ALLOWED` (no access definition lets this phone or email sign in here), `SIGN_IN.SUSPENDED`, `SIGN_IN.PIN_INVALID`, `SIGN_IN.PIN_LOCKED` (too many wrong PINs; the PIN is locked for a while), `SIGN_IN.PIN_NOT_SET` (the person has no PIN yet and chooses one), `SIGN_IN.PIN_ALREADY_SET` (the person has a PIN and enters it), `SIGN_IN.UNAVAILABLE` (the tenant has no active code rule, or its message can't be built), `SESSION.PIN_REQUIRED` and `SESSION.SCOPE_REQUIRED`.
- **Anonymous sessions.** Without a sign-in, `getMe()` answers `null` and sends nothing, because only a signed-in person reads their profile; with no session, `commerce.cart.getCurrent` and a cart store's `load()` answer `null` too. A checkout, a record creation or a chat opens an anonymous session first, when an access definition of the tenant lets that action happen without a sign-in; otherwise Arky refuses with `ANONYMOUS_SESSION.NOT_ALLOWED`. `identity.ensureSession({ type: "checkout" | "create_record" | "start_conversation" })` opens one for that action when there is no session yet and does nothing when one exists; the store helpers call it.
- **Signing out.** `logout()` forgets the session in this browser and answers `{ type: "revoked", session_id }` when Arky confirmed it, `{ type: "unconfirmed", session_id }` when the request failed, so an earlier copy of the session may still work until it expires, or `{ type: "local_only" }` when there was no session.
- **Session lifetime.** A signed-in session's access token lasts an hour; the SDK refreshes it on the first 401 and keeps every cart and checkout view. Every tab of a browser uses the one stored session: the SDK reads it for each request, refreshes it in one tab at a time under a Web Lock, uses a session another tab already refreshed instead of refreshing again, and reports a session another tab changed to `onAuthStateChanged`. A browser without Web Locks refuses the refresh with `ArkyError` `storage`. A browser that refuses storage keeps the session in that tab only, and the client's `sessionStorageUnavailable` is then `true`, so the site can tell the shopper that other tabs won't share the sign-in. Only Arky's own refusal of that refresh (401 `GENERAL.UNAUTHENTICATED` or 403 `GENERAL.UNAUTHORIZED` in Arky's error body) clears the session and reports it to `onAuthStateChanged` and the `session` atom. Any other failed refresh, such as a 401 or 403 from a proxy, a 429 or a 5xx, fails that request with the refresh's error and keeps the session for the next try. A refresh whose answer was lost after Arky made the new session has already replaced the old one, so the next refresh is refused and the shopper signs in again. A refresh that answers after the session changed, for example after the shopper signed out, stores nothing and fails with `ArkyError` `session_changed`, as does the request that waited for it. An anonymous session whose token Arky itself refuses is forgotten and that request fails; the next action that needs one opens a new one. Changing the shopper, signing out or switching markets clears checkout contact, delivery, payment selection and the displayed order. A late response from the previous context cannot restore them; a kept checkout request stays in the browser for explicit recovery by the person who kept it, and another person signed in on the same browser neither sees it nor is blocked by it.
- **Channels.** A signed-in person adds an email or a number with `requestChannelCode({ channel })`, which sends a code to it, and `verifyChannel({ channel, code })`, and removes one with `removeChannel({ channel })`. `channel` is `{ type: "email", email }` or `{ type: "phone", number }`, with `language` when asking for the code. A person holds at most the configured number of channels (`IDENTITY_CHANNEL.LIMIT`), and the last verified one stays (`409 USER_LOGIN.LAST_LOGIN`). Removing a channel ends every session signed in with it: removing the one this browser signed in with forgets the session here, and `removeChannel` then answers `null`. `unsubscribe({ channel })` and `resubscribe({ channel })` record one channel's choice about the tenant's messages. The others answer the person's identity (`OwnIdentity`), and the stored session takes it at once. Without a sign-in, adding and removing a channel throw `ArkyError` `no_session` and send nothing.
- **Profile.** `getMe()` reads the signed-in person at `/v1/identities/me` and `updateMe({ expected_updated_at, records?, addresses? })` saves their addresses and the records they picked, each `{ record_id, fields }` with the answers to that record's `schema`. Both answer the identity itself (`OwnIdentity`): `id`, `tenant_id`, `key`, `status`, `channels`, `pin`, `addresses`, `records`, `created_at` and `updated_at`, where `records` holds only the picks an `own_records` permission lets the person read. An update lists those visible picks and keeps the ones the person can't see; naming a hidden record is refused with `403`. It needs a session opened at the person's own tenant (`403 SESSION.SCOPE_REQUIRED` otherwise). `getFile({ media_id, variant })` answers `{ url, expires_at }` for a Private file in their picks, and `exportMe()` answers their own data from `/v1/identities/me/export` in the staff export's shape (`IdentityExport`, see Patient export), each part holding what their own permissions read. Without a sign-in, `updateMe`, `getFile` and `exportMe` throw `ArkyError` `no_session` and send nothing. Only a code proves a channel.
- **Push.** `identity.push.register({ app_key, target, language })` sends the signed-in session's notices, such as a booking confirmed, moved, cancelled or coming up, a new message or a shared record, to one device: `app_key` names the app's push login and `target` is `{ type: "expo", token }`, `{ type: "fcm", token }` or `{ type: "web_push", endpoint, p256dh, auth }`. `identity.push.stop()` stops them. Both answer the session.

### Signing in at the Network tenant

A Network tenant whose access definitions include `standard_tenant_access_grants` / `parent_access_grants` signs people in once at the Network tenant, and a Standard tenant client made with `parentSession` carries that sign-in:

```typescript
import { createClient, createOrderToken } from "arky-sdk/client";

const factories = { createSessionId: () => crypto.randomUUID(), createId: () => crypto.randomUUID(), createOrderToken };
const networkTenantId = "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60";
const network = createClient(factories);
await network.identity.requestCode({ tenant_id: networkTenantId, channel: { type: "phone", number: "+38761234567", language: "bs" } });
const step = await network.identity.verify({ tenant_id: networkTenantId, code: "123456" });
if (step.type === "pin_needed") await network.identity.enterPin({ tenant_id: networkTenantId, pin: "4821" });
const clinic = createClient({
  ...factories,
  parentSession: network,
});
const { items: tenants } = await network.network.tenants.search({ network_tenant_id: networkTenantId });
console.log(clinic.session?.type, tenants.length);
```

- **The code and the PIN.** The person signs in at the Network tenant's client as at any client ([Sign-in](#6-sign-in)), at `/v1/client/tenants/{network_tenant_id}/auth/...`: `identity.requestCode({ tenant_id, channel, sms_only? })`, `identity.verify({ tenant_id, code })` and `identity.enterPin({ tenant_id, pin })`. The code goes out with the Network tenant's active `identity_code_email` or `identity_code_phone` rule.
- **One sign-in at every Standard tenant.** A client made with `parentSession` sends the parent client's sign-in with every call, so the person is the same identity of the Network tenant at each of its Standard tenants and their test tenants. `parentSession` takes any client holding a session at the Network tenant: its client, or an Admin client signed in there, such as a staff app's. Its `session` is `{ type: "parent", id, identity_id, identity }`, a refused access token is refreshed through the parent client, and the parent's sign-out signs it out. It never signs in, refreshes, signs out, opens an anonymous session, changes the PIN or deletes the account itself: those calls throw `ArkyError` `parent_session`. A Standard tenant whose Network tenant shares no people refuses that session with `403 GENERAL.FORBIDDEN` on calls that act as a person; its public reads still answer.
- **The person's own record.** On the Network tenant's client, `identity.getMe()` answers the person and `identity.updateMe({ expected_updated_at, records?, addresses? })` changes it, `identity.changePin({ pin, new_pin })` changes the PIN, and `identity.deleteMe()` deletes the identity and answers it as `deleting`. `identity.bookings.find({ from?, to?, sort_direction?, limit?, cursor? })` pages the person's bookings at every tenant that booked them, or those of the person `setActAs` names, each `{ tenant_id, order_id, order_booking_line_item_id, total_interval, interval, status }`: `from` (inclusive) and `to` (exclusive) bound the visit's start, `sort_direction` is `asc` (the default) or `desc`, a page holds 20 unless `limit` names up to 100, and the `cursor` belongs to that range and direction. A `to` that isn't after `from` is refused with `400` on `range`.
- **Working as a resource.** A team member who is one of the booking resources, such as a doctor at several clinics, keeps it from the Admin client: `me.bookingResource.get()`, `create({ id, timezone, slugs?, fields?, records?, hours?, time_off? })` and `update({ expected_updated_at, … })`, where `time_off` lists `{ id, from, to }`. `me.bookingResource.findBookings({ from, to })` answers the bookings on it at every tenant, oldest first: a `booking` row with its `tenant_id`, Order, `contact` and `line`, or a `busy` row with only its `interval` for bookings the person may not read.
- **Public reads.** With or without a sign-in, the Network tenant's client reads its public directory: `network.tenants.search({ network_tenant_id, query?, city?, record_ids?, limit?, cursor? })` finds its Standard tenants, `record_ids` naming the records they picked, and `network.tenants.findByIds({ network_tenant_id, ids })` reads 1 to 100 of them in the order named, in one page with no `cursor`, leaving out any that isn't an active Standard tenant of it. The records its Standard tenants pick are the Network tenant's own, read with `content.record` at the Network tenant. `network.bookingResources.search({ network_tenant_id, query?, record_id?, limit?, cursor? })` finds its booking resources, each with its `places`, and `network.bookingServices.search` takes the same fields for its Standard tenants' booking services. A site served under the Network tenant's domain finds its tenant with `resolveClientTenant({ domain })` before it makes its client.
- **The carrier.** Every client has a `carrier`, which `parentSession` reads: `carrier.signedIn` is `{ id, identity_id }` of the session it holds, or `null`, and `carrier.onSignedInChanged(listener)` reports a new sign-in or a sign-out. A client made with `parentSession`, or with an API token, carries nothing.

### Delegates and acting for someone

One person acts for another, such as a parent for a child, when the other identity names them as a delegate with access definitions:

```typescript
const { items: held } = await arky.delegates.find({ limit: 20 });
const [child] = held;
if (child) {
  arky.setActAs(child.delegate.identity_id);
  const { items: childOrders } = await arky.commerce.order.find({ limit: 20 });
  console.log(childOrders.length);
  arky.setActAs(null);
}
```

- **Delegates.** `delegates.find({ limit?, cursor? })` pages the identities the signed-in person acts for, each `{ identity, delegate }`, where `delegate.identity_id` is the identity acted for. `createIdentity({ id, records? })` makes a new identity the person acts for at once, when one of their access definitions holds `create_identity`. `get({ identity_id })` lists one identity's delegates, and `invite({ identity_id, id, invite, access_ids })` invites another person by `{ type: "identity", identity_id }`, `{ type: "email", email, language }` or `{ type: "phone", number, language }`. The invited person lists their invites with `findInvites()` and answers one with `acceptInvite({ id, expected_updated_at })`. `resendInvite({ id, expected_updated_at })` sends an email or phone invite again, and `setStatus` (`{ type: "active" }` or `{ type: "disabled" }`) and `delete` change a delegate under its version. Their codes are `IdentityDelegateRefusalCode`, such as `IDENTITY_DELEGATE.ALREADY_DELEGATE` and `IDENTITY_DELEGATE.ACCESS_SCOPE`, and an access definition permission a delegate may not hold answers `PERMISSION.NOT_DELEGABLE`.
- **Acting for someone.** `setActAs(identity_id)` sends `X-Arky-Act-As` with every signed-in request until `setActAs(null)`, a new sign-in or `logout()`, and `actAs` reads it. Arky then answers each call as the identity acted for, as far as the delegate's access definitions allow. Acting needs a sign-in (`ArkyError` `no_session` otherwise). Arky refuses with `ACT_AS.NOT_DELEGATE` when the person is no active delegate of that identity, `ACT_AS.OWN_IDENTITY` for their own id, and `ACT_AS.NOT_HERE` on calls that only act for oneself, such as the sign-in calls, `getMe`, `updateMe` and `getFile`, creating an identity, accepting an invite and the two lists of one's own delegates and invites. The Admin client has the same `setActAs`; an API token never acts for anyone. A Network tenant's people keep their delegates at the Network tenant, so a portal reads and changes them through the Network tenant's storefront client.

## 7. Visitor records

```typescript
const contact = await arky.content.collection.getByKey({ key: "contact" });
const schemaId = (key: string) => {
  const field = contact.schema.find((item) => item.key === key);
  if (!field) throw new Error(`The contact form has no ${key} question`);
  return field.id;
};

const id = crypto.randomUUID();
const created = await arky.content.record.create({
  id,
  collection_id: contact.id,
  key: id,
  fields: [
    { id: schemaId("email"), key: "email", type: { type: "email", value: "ana@example.com" } },
    { id: schemaId("message"), key: "message", type: { type: "text", value: "Hello" } },
  ],
  language: "en",
});
console.log(created.id, contact.challenge?.type);
```

- **Creating records.** `content.record.create` opens an anonymous session with `create_record` when needed, takes an id from `createId` when omitted (guarded against duplicate retries via `DurableRequestError`), and saves a record into any collection where the tenant grants `create_records` with `CreateRecordMode`.
- **Keys.** Every record has a `key`, which the create names and Arky never makes up. It is unique in its collection, and a key another record of the collection holds is refused with `409 RECORD.KEY_TAKEN`: a collection that keeps a value unique puts it in the key. A form with nothing better names the record's own id, as above. A key is 1 to 255 lowercase letters, digits, `_` and `-`.
- **Attachments.** Private files for a record upload via `arky.media.create({ id, file })` and are referenced in `media` fields.
- **Challenges.** A collection's `challenge` (`{ type: "turnstile", site_key }` or undefined) is decided by the tenant's access definitions (`create_records` with `mode: { type: "challenge", provider_id }`). For Turnstile, show Cloudflare Turnstile with that `site_key` and pass its token as `challenge_token` to `content.record.create`. Without a token Arky refuses with `400 RECORD.CHALLENGE_REQUIRED`, a token Cloudflare doesn't accept with `403 RECORD.CHALLENGE_REFUSED`, and `503` when Cloudflare cannot be reached.

## 8. Bookings

`arky.commerce.bookingCalendar({ buyer, tier })` builds a month calendar and the free slots of a booking service, and adds a chosen slot to that buyer's cart:

```typescript
const { items: services } = await arky.commerce.catalog.findItems({
  tier: "default",
  selection: { types: ["booking_service"], records: [], fields: [] },
  limit: 20,
});
const calendar = arky.commerce.bookingCalendar({ buyer: { type: "identity" } });

const [service] = services;
if (service?.item.type === "booking_service") {
  const state = await calendar.select({ booking_service_id: service.item.booking_service_id, tenant_location_id });
  const day = state.days.find((cell) => cell.available);
  if (day) calendar.selectDate({ date: day.iso });
  const [slot] = calendar.state.get().slots;
  if (slot) await calendar.addToCart({ slot });
}
```

- **State:**
  - the service: `booking_service`, `tenant_location_id` (the branch the visit is at), `booking_choices` (its offerings with their prices in this tier and market), `booking_resources` (`{ id, key, fields, timezone }`, from the availability rows), `selected_booking_resource_id`, `availability`, `timezone` (`null`: each slot in its resource's timezone) and `loading`;
  - the calendar: `month` and `days` (`date`, `iso`, `available`, `is_selected`, `is_in_range`, `is_today`, `blank`), plus the `calendar.month_label` atom with the shown month in the store's language;
  - the choice: `selected_date`, `slots` (`booking_offering_id`, `tenant_location_id`, `booking_resource_id`, `price_ref`, `price`, `from`, `to`, `timezone`, `time_text`, `date_text`, `is_multi_day`) and `selected_slot`.
- **Calls.** Steps that read Arky answer the new state; picks only change the state.
  - reads: `select({ booking_service_id, tenant_location_id })`, `prevMonth()`, `nextMonth()`, `selectResource({ booking_resource_id })` and `loadMoreChoices()`;
  - picks: `selectDate({ date })`, `selectFirstAvailableDate()`, `selectSlot({ slot })` and `setTimezone({ timezone })`;
  - `addToCart({ slot, id?, capacity_units?, add_ons? })` answers the cart. Pass `add_ons` for an offering that has add-ons, each once; without them the line names none. The line names the slot's branch; its resource is `{ type: "resource", booking_resource_id }` after `selectResource`, else `{ type: "any" }`, so Arky picks one.
- **Sign-out and language.** Signing out or another buyer signing in empties the calendar, prices included; call `select` again. A language change writes the slot texts again in the new language.
- **Prices and resources.** `select` reads the service and the offerings already in the cart. Each month read then reads the offerings its rows name, with their prices in the tier (`bookingOffering.findByIds` with `include_price: true`), and a slot shows once its offering's price is loaded. The resources come with the availability: each row names its resource's `resource_key` and `resource_fields`, so `booking_resources` lists `{ id, key, fields, timezone }` and the calendar reads no resource.
- **Months and time zones.** A month read covers the shown month and a day on each side, up to 20 offerings a request, following `cursor` until every offering is in: Arky ends a page before the offering that would pass its slot budget and answers the cursor of the rest. A slot shows in its resource's timezone (`slot.timezone`) under that zone's date, as a venue's own site shows it; `setTimezone({ timezone })` shows every slot in one zone instead, such as the visitor's for an online service.
- **Stays.** A slot that crosses midnight, such as a night's stay, is `is_multi_day`: its `time_text` is the date range, and its days are `is_in_range` once it is chosen. A booking lasts at most 24 hours, so a stay of several nights is one booking a night; with a booking of the same service already in the cart, the calendar opens on the month that booking ends in.

The cart and the checkout are the same as for products: the `checkoutFlow` of the same scope sees the booking lines.
- **Without the calendar,** read the service with `bookingService.get({ id })`, its offerings with their prices with `bookingOffering.find({ booking_service_id, include_price: true })`, and the free slots at one branch with `bookingService.getAvailability({ booking_service_id, tenant_location_id, from, to })` (at most 60 days per read; follow `cursor`). Each row names its `booking_offering_id`, `tenant_location_id` and `booking_resource_id`. Add a slot with `cart.addBooking({ booking_offering_id, tenant_location_id, resource, requested_interval, add_ons, capacity_units, price })`, where `resource` is `{ type: "any" }` or `{ type: "resource", booking_resource_id }`, `price` is `{ price_id }`. Arky includes required services automatically. Use `add_ons` to choose optional work or specify a provider. Each selection names `{ booking_service_id, from, resource, add_ons }` and may pin a `booking_offering_id`. The start offset `from` is measured in milliseconds from the immediate parent, in whole minutes. Pass the same choices and party size in `selection: { add_ons, capacity_units }` on availability reads. Use `include_price: true` on storefront availability for the feasible service subtotal in `slot.service_subtotal`. A missing subtotal means the time is indicative. Check the full quote before confirming. Each separately priced child contributes to the total. `bookingOffering.get({ id, include_price: true })` reads one offering with its price, and `bookingResource.get({ id, offering_id })` one resource it can use. Each read names the price `tier` it reads.
- **What the quote plans.** Each quote booking line has `availability`: `available` with `spots` and the `plan`, `history` with the `plan`, or `unavailable` with its `code`. The plan names the resource Arky picked, the line's `interval`, its `total_interval` with every add-on, and each add-on's own interval and resource.
- **Taken slots.** The quote checks the slot again: a taken slot is a `booking_unavailable` blocker.
- **Later changes.** `commerce.order.cancelBookingItem` and `rescheduleBookingItem` change a booking after the order; both name the line as `order_booking_item_id`. The service's `self_changes` says until when the person may: `{ type: "not_allowed" }` or `{ type: "until_before_start", period }`.
- **The patient's answer.** An upcoming booking's `status.attendance` is `{ type: "upcoming", response }`, where `response` is `unanswered`, `coming` or `change_requested` with its `at`; a reschedule sets it back to `unanswered`. `commerce.order.answerBookingItem({ order_id, order_booking_item_id, starts_at, answer })` records the signed-in user's `answer` (`"coming"` or `"change_requested"`) for the start they saw. A reminder carries a signed answer link: `commerce.order.answerBookingByLink({ token, answer })` needs no session and answers `{ order_id, order_booking_item_id, starts_at, response }`. A stale start is refused with `409 GENERAL.CONFLICT` and an answer after the start with `ORDER.BOOKING_CHANGE_CLOSED`.
- **Resources.** `commerce.bookingResource.get({ id, offering_id })` accepts an id or a slug in the client’s locale. Slugs are unique per tenant and language; the supplied offering must be visible and be able to use that resource. The storefront answer has no `type`: the records it picked say what it is. Its `hours` name the branch of each window (`{ tenant_location_id, from, to }`, times of day in milliseconds); a resource shared by a Network tenant shows only the windows at this store's own branches. `commerce.bookingResource.find({ offering_id, query?, record_id?, limit?, cursor? })` pages the resources an offering can use, such as a clinic's doctors, `record_id` keeping the ones that picked that record, and `findByIds({ ids, offering_id })` reads named ones in one request.
- **Order booking lines.** A booking line names its `tenant_location_id`, `identity_id`, `interval` and `total_interval` (with every add-on), its `add_ons` (each with its own offering, service, resource, `interval`, `price` `{ type: "free" }` or `{ type: "listed", price, amount }`, and `status` `held` or `taken_off`) and `changes`, the staff changes to the line (`line`, `add_on`, `add_on_added` or `offering_changed`, with its `at`).

## 9. Content and media

```typescript
const site = await arky.content.load({ collection: { key: "website" } });
const title = site.object("info")?.text("title");
const post = await arky.content.load({ record: { collection_id, key: "launch" } }, { locale: "it" });
const posts = await arky.content.loadRecords({ collection_id, limit: 20 });
const older = posts.cursor ? await arky.content.loadRecords({ collection_id, limit: 20, cursor: posts.cursor }) : null;
console.log(title, site.media("hero")?.id, post.text("title"), posts.items.length, older?.items.length);
```

- **`content.load`** reads one collection (`{ id }` or `{ key }`) or one content record (`{ id }` or `{ collection_id, key }`), with the media its fields name. `loadRecords` reads one page of a collection's records (`limit`, 20 unless named, at most 100) with the media they name and answers `{ items, cursor }`; pass `cursor` back for the next page. It never walks the whole collection.
- **Accessors.** The answer has `record`, `fields`, `media_by_id` and accessors in the call's locale: `field(key)`, `text(key)`, `media(key)`, `object(key)` and `list(key)`. Text is read in the exact language asked for, never another, and an accessor for a field of another type throws.
- **Missing records.** A record that is missing, not active, or outside what the access definitions the tenant grants open answers Arky's `404 RECORD.NOT_FOUND` (an `ArkyApiError`), read by id or key alike, and a collection the access definition doesn't open answers `404 COLLECTION.NOT_FOUND`, never an empty page.
- **Plain reads:** `content.collection.get({ id })`, `content.collection.getByKey({ key })`, `content.record.get({ id })`, `getByKey({ collection_id, key })` and `content.record.find`, which takes `collection_id` with `query`, `filters`, `sort_field` and `sort_direction`, or a list of 1 to 100 `ids`.
- **Storefront shapes.** Both `ClientCollection` and `ClientRecord` include `id`, `tenant_id`, `key`, `fields`, `schema`, `created_at` and `updated_at`. Collections can include a `challenge`. Records include `collection_id` and `status`. These responses omit the staff `access` field.
- **Who reads what.** The access definitions the tenant grants decide every site read. A grant with no conditions reaches everyone, a session without a sign-in included, and a grant with conditions (`phone`, `email`, `pin`) reaches only a person who verified all of them. A collection is open to the site when one of those access definitions' `collections` permissions names it, and its records are the ones that permission's filters pass: `{ type: "own", key }` keeps the records whose `Identity` field names the signed-in person, or the person they act for ([Delegates](#delegates-and-acting-for-someone)). `content.record.fileLink({ id, media_id, variant })` answers `{ url, expires_at }` for a Private file the record names, valid for five minutes, `variant` naming the size (`original`, `thumbnail`, `small`, `medium` or `large`); a Public file has its own URL and answers `404`. An allowed site read writes no audit row; a refused file link of a person writes a refused `record_file_read`.

## Errors

Everything the SDK throws at runtime is an `ArkyError` with a `code`; map the code to your own text. Each class works with `instanceof` whichever entry point made it.

| Class | When | Codes |
|---|---|---|
| `ArkyApiError` | Arky answered with its own refusal | Arky's own, such as `GENERAL.CONFLICT`, `GENERAL.NOT_FOUND` and `RECORD.CHALLENGE_REQUIRED`, exactly as the Server sent it; it also has `statusCode` and `validationErrors` |
| `CartPresentationChangedError` | a checkout's quote changed (an `ArkyApiError` with code `COMMERCE.PRESENTATION_CHANGED`) | carries the new `quote` |
| `ArkyNetworkError` | no readable answer: no answer at all, a success that isn't JSON, or a refusal without Arky's error body, such as a proxy's 502 page (with its `statusCode`) | `network`, `aborted`, `unreadable_answer` |
| `DurableRequestError` | a retry-safe request couldn't run | `storage` (no `localStorage` or Web Locks; nothing was sent), `busy`, `pending`, `answer_mismatch`, `settled_elsewhere` |
| `CartError` | the cart store or the cart selection | `no_cart`, `not_ready`, `busy`, `other_cart`, `context_changed`, `answer_mismatch`, `storage`, `no_session` |
| `CheckoutFlowError` | a checkout step | see [Checkout](#4-checkout) |
| `MonriCheckoutError` | Monri card entry | `invalid_card`, `invalid_details`, `unknown_result`, `already_submitted`, `invalid_action`, `unavailable` |
| `SubscriptionJoinError` | a free subscription join | `sign_in_required`, `email_mismatch`, `cannot_join_from_site`, `not_free`, `sign_up_expired` |
| `ScheduledResultTimeoutError` | `pollScheduledResult` stopped waiting | `timeout` |
| `FulfillmentSelectionError` | an Admin fulfillment unit helper got a wrong selection | `invalid_selection` |
| `ArkyError` itself | anything else | `invalid_link` (order link), `answer_mismatch` (an answer names another record), `no_session`, `token_conflict` and `storage` (order tokens), `too_many_pages` (paging), `unavailable` (Stripe.js didn't load, or a test tenant's payment form has no container), `invalid_details` and `declined` (saving a card), `not_sent` (page view), `not_confirmed` (provider simulator), `not_ready` (a test tenant's payment form without `simulator_texts`), `session_changed` (the session changed while the request was pending), and on the Admin client `refresh_failed` |

- **A missing record answers its own code:** `TENANT_LOCATION.NOT_FOUND`, `USER.NOT_FOUND`, `PRODUCT.NOT_FOUND`, `COLLECTION.NOT_FOUND`, `RECORD.NOT_FOUND`, `MEDIA.NOT_FOUND`, `FULFILLMENT.NOT_FOUND`, `FULFILLMENT_JOB.NOT_FOUND` and so on, all 404. `GENERAL.NOT_FOUND` stays where a record has no code of its own, such as a market.
- **A failed write is the server's failure:** `TENANT.FAILED_CREATE`, `TENANT_LOCATION.FAILED_CREATE` and the like answer 500, never 400, so `isDefiniteRefusal` lets the same request go again.
- **Codes worth their own text:** `BOOKING_OFFERING.TOO_LONG` (a booking and its add-ons would span more than one day: a cart line blocker, or a 409 refusal), `USER_LOGIN.LAST_LOGIN` (409: a person may not remove their own last verified channel; staff may remove it) `TENANT.SELLER_REQUIRED` (409: Arky invoicing, a fiscal provider or a fiscal device needs the tenant's seller first), `RECORD.KEY_TAKEN` (409: another record of the collection holds that key), `REFERENCE.DELETING` (409: a write names something that is being deleted, such as a new pick of a record) and `BOOKING_RESOURCE.TOO_MANY_IN_RECORD` (409: a read of the booking resources under a record and the records below it passes 5,000).

The status atoms of the cart store record errors the same way, as `{ code, message }`; a wrong value your code passed shows as `invalid_input`.

```typescript
import { ArkyApiError, ArkyError, CartPresentationChangedError, isDefiniteRefusal } from "arky-sdk/client";

export function errorKey(error: unknown): string {
  if (error instanceof CartPresentationChangedError) return "checkout.quote_changed";
  if (error instanceof ArkyApiError) return error.code;
  if (error instanceof ArkyError) return `${error.name}.${error.code}`;
  return "failed";
}

export function canRetry(error: unknown): boolean {
  return !isDefiniteRefusal(error);
}
```

`isDefiniteRefusal(error)` is true for any 4xx answer except 408 and 429: the request itself must change before it is sent again. A network failure, a 5xx or an aborted read can be sent again unchanged. `refusalClearsKeptRequest(error)` says whether a refusal ends a kept retry-safe request: a definite refusal other than 401 and 403, which a fresh sign-in may still let through, so a site's own kept requests can drop the same ones the SDK drops.

## Retry-safe requests

The calls that take their ids from the factories keep them in `localStorage` under a cross-tab Web Lock, so a lost answer is retried under the same id.
- **Kept requests.** A checkout and a free subscription join keep their whole request, and drop it on a success or a definite refusal other than `401` and `403`. An authentication or authorization refusal can come after Arky stored the record, so it keeps the request for a retry.
- **Light creates.** Client record creates, support conversations and messages, sign-in code requests and a tracked action that names no id (`actions.track`) keep only their id and a fingerprint of the request. A tracked action keeps one slot per action key, so a second track of a key while the first is still being sent is refused with `DurableRequestError` `busy`.
- **Cart writes** in a browser need `localStorage` and Web Locks too, because they check that no checkout of that cart is unfinished.
- **One context.** A React Native app has `window` but neither a `document` nor Web Locks, so the SDK treats it as one context, as it treats a server: a session refresh waits for the one already running, cart writes and media uploads go straight out, `pendingCheckout` and `recoverCheckout` answer `null`, and a call that would keep its request is refused with `DurableRequestError` `storage` before anything is sent: a kept checkout, a free subscription join, and a checkout, client record create, support conversation, message or tracked action that names no id. The app passes its own ids instead.

A checkout without `order_id` and `order_token` takes them from the factories and keeps the request before it is sent. Sending the same checkout again recovers the kept one; a different one is refused (`DurableRequestError` `pending`) until it is recovered. The store's cart keeps its checkout in its own buyer, price tier and market scope, so a company's branches check out side by side. The plain client's `commerce.cart.checkout` keeps it in one shared slot unless you pass `scope: { buyer }`; `pendingCheckout({ scope })` and `recoverCheckout({ scope })` read and finish it. Every slot belongs to the user session that kept it: a visitor who signs in still finds the checkout they kept as a guest, and another user on the same browser starts clean. With no session, `pendingCheckout` and `recoverCheckout` answer `null`.

## The plain client

`createClient` takes the same factories and session options as `initialize` and is completely stateless (no `tenantId` or `salesChannelId` in setup; every call passes its `tenant_id` and `sales_channel_id` / `market_id` explicitly):

```typescript
import { createClient, createOrderToken, readAllPages } from "arky-sdk/client";

const client = createClient({
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});

const tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const sales_channel_id = "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28";
const market_id = "9c1d5e83-4a27-4f60-b8e2-6d3a0f7c1b94";

const items = await readAllPages((cursor) =>
  client.commerce.catalog.findItems({
    tenant_id,
    sales_channel_id,
    market_id,
    tier: "default",
    selection: { types: ["product"], records: [], fields: [] },
    limit: 100,
    cursor,
  }),
);
const created = await client.commerce.cart.create({ tenant_id, sales_channel_id, market_id, id: crypto.randomUUID(), buyer: { type: "identity" } });
const cart = await client.commerce.cart.addProduct({
  tenant_id,
  market_id,
  id: created.cart.id,
  expected_updated_at: created.cart.updated_at,
  product: { id: crypto.randomUUID(), variant_id, quantity: 1, price: { price_id } },
});
const quote = await client.commerce.cart.quote({ tenant_id, market_id, id: cart.id, language: "en", contact_email: "ana@example.com" });
console.log(items.length, quote.ready, quote.blockers);
```

Its cart calls name the cart and its version:
- **Selection:** `cart.create({ id, buyer, market_id })`, `getCurrent({ buyer })` (the cart this browser selected in that market, or `null`), `forget({ buyer })` and `reorder({ id, order_id, buyer, market_id })` (see [Order page](#5-order-page)).
- **Reads and changes:** `get`, `update`, `addProduct`, `addBooking`, `addSubscription`, `removeItem`, `clear` and `selectShippingMethod`. An `update` may change the cart's `market_id`: Arky checks each line again, and the request names that market too.
- **Quote and checkout:** `quote({ id, contact_email?, contact_phone? })`, `checkout`, `retainCheckout`, `pendingCheckout` and `recoverCheckout`. A quote takes the guest's email and E.164 phone as strings; a checkout's `contact_email` is `{ email, language }` or `null`, and it may name `contact_name: { first_name, last_name }` or `null`. A name has both nonblank parts; the SDK never fills either part in. A subscription line's `rent_product` items name the lent machine's `product`, a `ProductReference` (`{ id, key, fields }` with the product's current fields).
- **After checkout:** `getOrder({ id })` (the order the cart became, or `null`) and `findOffers` (a company's offered carts).
- **Cart links:** `previewLink({ token, sales_channel_id, market_id?, language })` reads the cart a link names, and `acceptLink({ token, sales_channel_id, market_id?, continuation, order_id, order_token, expected_updated_at, presentation_digest, language, payment })` places it. Both send the sales channel and market you pass, as `bookingService.getByKey` does, and never a remembered cart's or the store's, so a page opened fresh from the link (no cart, no `initialize`) works; without `sales_channel_id` the call throws before it is sent.

A checkout refused because the quote changed throws a `CartPresentationChangedError` with the new quote. Send the guest's `contact_email` and `contact_phone` with the quote once you know them: a promotion's `buyer_limit` counts a guest as the identity that holds that phone or email, or else by the phone, or else by the email.

## More of the client

- **`commerce.order`:** `find`, `get`, `fromLink`, `retainedToken`, `findPayments` (a plain array), `findFulfillments({ order_id, limit?, cursor? })` (one page of the Order's shipments, oldest first, `{ items, cursor }`; a page whose shipments pass Arky's bound is refused with `409 FULFILLMENT.HISTORY_LIMIT`, so ask a smaller page), `getPayment`, `getInvoice`, `findOrdersPayments({ order_ids })` (the payments of 1 to 100 of the buyer's own Orders in one request, `{ order_id, payments }` in the order named, with no Order token; one Order she can't read refuses the whole read), `findProducts({ order_id, ids })` (1 to 100 ids of products the Order's product and rental lines name, each answered `{ type: "found", id, key, fields }` or `{ type: "gone", id }` whatever its sale status, a plain array; the staff `commerce.order.findProducts({ tenant_id, order_id, ids })` answers the same; the ids come from the Order's lines: a product line's `product_id`, `null` only for a cancelled line whose variant is gone, and a rental-use line's `product_id`, while a subscription line has separate `access_offering` and `access` summaries on both buyer and staff reads; an Order webhook carries the stored Order, `WebhookOrder`, whose lines name neither), `resumePayment` (reopens the order's checkout payment page while its payment window is open; a renewal order has none), `downloadAsset`, `cancelBookingItem`, `rescheduleBookingItem` and `disputeIdentity({ order_id })`, which a signed-in person sends for an Order placed under their identity that isn't theirs: Arky moves the Order to a new identity of its own and marks it `disputed_unconfirmed`, and an Order whose identity was confirmed is refused with `ORDER.IDENTITY_CONFIRMED`. A user cancels booking lines only; the tenant's team cancels product lines. Order lists filter booking lines by `booking_statuses`. A list read since a time (`updated_at_from`) may answer a short or empty page that still has a `cursor`; keep paging until the cursor is `null`, as `readAllPages` does.
- **`commerce.promotion.get({ id })`:** the text shoppers see for a promotion, `{ id, key, fields }`.
- **`commerce.library`:** `find`, `getProduct`, `findAssets` and `download`, for the digital files the buyer owns. Pass `company_id` or `company_location_id` for a company's. `download({ product_id, media_id, reference })` takes the `download_reference` `findAssets` answered; it lasts 15 minutes, and an expired one is refused with `409 MEDIA.DOWNLOAD_EXPIRED`, so read `findAssets` again for a new one. A file whose access ended answers `409 MEDIA.ACCESS_ENDED`.

### Buying an access plan

`commerce.accessOffering.find`, `get` and `getByKey` read visible offerings in the current market and sales channel. Each entry in `plans` has a `plan_id`, an `id` identifying the access it grants, `type`, `rules`, `product_choices`, `switches` and `prices`. Several plans can grant the same access. A price lists its `id`, `level`, `tier`, `market_id`, `currency`, `amount`, `billing`, `stay` and `fee_tax`. Choose one buyable price on the selected plan.

For example, a signed-in shopper can add a simple membership with no product choices or negotiated minimum. Here `selectedPlanId` comes from the shopper's selection.

```typescript
const offering = await arky.commerce.accessOffering.getByKey({ key: "memberships" });
const selectedPlanId = "57df23e8-502c-41f5-8914-385ad3788211";
const plan = offering.plans.find((row) => row.plan_id === selectedPlanId);
const price = plan?.prices.find((row) => row.tier === "retail" && row.level.type === "buy");
if (plan && price) {
  const cart = arky.commerce.cart({ buyer: { type: "identity" }, tier: price.tier });
  await cart.ensure();
  await cart.addSubscription({
    offering_id: offering.id,
    plan_id: plan.plan_id,
    access_id: plan.id,
    price: { price_id: price.id },
    target: { type: "self_subject" },
    quantity: 1,
    choices: [],
    start: { type: "on_acceptance" },
  });
  const quote = await cart.quote();
  console.log(quote.ready, quote.blockers, quote.totals.total);
}
```

- **Choices.** For each `product_choices` entry with several eligible variants, send `{ entitlement_id, variant_id }` in `choices` using one of its `variant_ids`. A sole variant is selected automatically. For a negotiated `purchase_minimum`, send the agreed `minimum_amount` in the stated unit and range. Omit it for a fixed minimum or a plan without one.
- **Target and start.** Use `{ type: "tenant", target_tenant_id }` for a Network plan bought for a Standard tenant. Schedule a start with `{ type: "scheduled", starts_at }` or [switch an existing subscription](#changing-a-subscription). A team cart can also specify `{ type: "amend", grant_id, expected_updated_at, reason }`. The client copy omits the reason.
- **Free signup.** `commerce.subscription.joinFree({ offering_id, access_id, plan_id?, language, tier?, email?, minimum_amount? })` requires a signed-in user and a verified email. The selection must identify a single buyable, zero-price one-time plan in the current market. Include `plan_id` and `tier` to disambiguate. The helper creates a cart, verifies the quote is free and places the order. It returns `{ type: "joined", order_id }` or `{ type: "already_subscribed", grant_id }`. Handle `SubscriptionJoinError` for refusals.
- **`newsletter`:**
  - `requestCode({ contact: { email, language } })` answers `{ type: "verified" }` when the signed-in person, however they signed in, holds that address as a verified email channel, and sends a code answering `{ type: "code_sent" }` otherwise without signing out.
  - `join({ email, code?, offering_id, access_id, plan_id?, language, tier?, minimum_amount? })` verifies the code and runs `commerce.subscription.joinFree`.
- **`broadcast.unsubscribe({ token })`:** a tenant's own unsubscribe page, which its broadcast wording links to with `{{unsubscribe_token}}`, posts the token from its `?token=` when the reader confirms and answers `{ result: "unsubscribed" }`. It needs no session. The email's one-click unsubscribe header keeps naming Arky's address.

### Reading subscriptions

`commerce.subscription` covers agreements held by the signed-in person or by a company or branch they can act for.

- **Find and inspect.** `find({ status?, company_id?, company_location_id?, limit?, cursor? })` lists subscriptions. `get({ id })` reads one with its `end`. Read the `subject`, `target`, `offering_id`, `access_id`, `renewal`, `status` and `terms` together.
- **Coverage.** The subscription's `id` is its stable grant ID. `effective_at` starts coverage and `valid_until` is the exclusive end, expressed as `{ type: "at", at }` or `{ type: "never" }`. A confirmed renewal advances coverage on the same grant. `occurrence` identifies the latest paid cycle, or is `null` for an assignment, a one-time sale or a start awaiting payment. `remaining_renewals` tracks an agreed number of successful renewals.
- **Terms.** `terms.current` holds `{ terms_id, offering_id, terms }`. A `pending_switch` also includes `next`. The accepted terms hold `access_id`, `billing`, `stay`, `fee_tax`, `schedule`, `features` and `entitlements`. Read the plan ID from `origin.assigned.plan_id` or `origin.priced.plan_id` according to `origin.type`. Priced terms also retain the accepted price, quantity, deliveries, billing address, purchase order and renewal policy.
- **Issued items.** An unchanged item keeps its ID across renewals. A replacement has a new ID and effective date. For booking sessions, product allowances and purchase limits, match `usage` to `items` by `grant_item_id`. Each balance records its `window`, `reserved`, `used` and the funding `order_subscription_line_item_id` when applicable. A continued balance names its `origin_grant_item_id` on the item's usage source.
- **Allowed switches.** Reads include `switches` for the accepted plan, even after it is archived. The buyer sees buyer directions and staff see operator directions. An empty list permits no switch. Read the subscription again after a change to get current directions, items and usage.
- **History.** `findHistory({ id, limit?, cursor? })` lists earlier terms. Each entry records the grant, offering and terms IDs, the terms, the time and how they ended. `replaced` names `next_terms_id`. `withdrawn` and `expired` include a reason.
- **Orders.** `findOrders({ id, limit?, cursor? })` lists `ClientOrder` records. For a company or branch, the caller needs an `orders` permission covering those orders. An `own` filter reaches only the caller's orders.
- **Renewal.** `renewal.type` is `never` with `access_end`, or `every` with `next_occurrence_index`, `payment_method` and `renewal_end`. Check `status.type` for `awaiting_activation`, `active`, `blocked`, `paused` or `cancelled`. A blocked or paused subscription includes the cause.
- **Actions.** Supply `id` and `expected_updated_at` for `cancel`, `pause`, `resume`, `skipNext` and `selectPaymentMethod`. A subscriber can cancel with `horizon: { type: "immediate" }` or `{ type: "period_end" }`. A commitment can prevent early cancellation, pausing or skipping a renewal. See [Changing a subscription](#changing-a-subscription) for moves and amendments.

- **Other commerce reads:** `commerce.minimumProgress.get`, `commerce.paymentMethod` (saved cards), `commerce.rental` (`find({ grant_ids?, company_id?, company_location_id?, limit, cursor })`, naming at least one of 1 to 32 of the buyer's subscriptions, a company or a branch, where a company or branch needs a `company_subscriptions` permission that reaches it, `get({ id })`, each rental with the rented machine's `product`: a `ProductReference` with its current fields, or `null` once the product no longer exists, and its `status` as Arky stores it, see the rental statuses below) and `commerce.return` (`create`, `get({ id })`, which also answers each line's product as a `ProductReference`, `find`, `getOrderOptions`, `findRentalOptions`).
- **`companies`,** the signed-in user's companies: `getAccess({ id })`, `identityAccess.find` (the user's own), `location.find` and `location.get({ id })`. Members whose access definitions allow it also manage the company: `update` (`company_profile`); `location.create`, `update` and `delete` (`company_addresses`); and `identityAccess.find({ company_id })`, `create` and `update` (each naming `access_ids` and `locations: CompanyGrantLocations`), `delete`, `resendInvite` and `findAccess({ id })` (the tenant's assignable `Company*` `Access` records, `company_access_grants`). `identityAccess.create({ id, company_id, invite, access_ids, locations })` invites by `{ type: "email", email, language }`, `{ type: "phone", number, language }`, `{ type: "key_by_email", key, email, language }` or `{ type: "key_by_phone", key, number, language }` (`CompanyIdentityAccessInvite`), and the invite becomes active when the person proves that email or number at the tenant; there is nothing to accept. Creates take the app's `id`, and a location create sends `fields: []`. Members never see company or location `fields`, and their updates keep the stored ones. A location delete answers `{ deleted }`. `getAccess` answers `{ company, locations, rules }` of the user's active access grant (`company` as `ClientAccessCompany`, `locations` as `CompanyGrantLocations`, and `rules` as flat `AccessRule[]`); `company_admin` covers every other company permission and `write` covers `read`. A buyer's copy of a rejected tax registration carries `rejected_at` and no reason.
- **`tenant`:** `country.find`, `country.get({ code })`, `location.find`, `location.get({ id })`, `market.find`, `market.get({ id })`, `market.getByKey({ key })`, `market.getCurrent()` (the client's current market, read once per key and credential) and `load()` (on the store only).
- **`support.conversation`:** `start({ language, inbox_key, subject? })` starts a chat at the named inbox, one with a chat channel (`409 INBOX.NOT_FOR_CHAT` otherwise) and text in that language (`409 INBOX.LANGUAGE_MISSING`). `start`, `get({ id })`, `findMessages({ conversation_id, after_sequence? })`, `getMessage({ conversation_id, message_id })`, `getMessageMediaLink({ conversation_id, message_id, media_id })`, `sendMessage({ conversation_id, input, media_ids?, prompt_message_id? })`, `streamMessage({ conversation_id, text, onEvent? })` (SSE streaming), `markRead({ conversation_id, sequence })`, `submitFeedback`, `confirmProposal`, and `declineProposal`. A conversation shows its `inbox_id`, `subject`, `type`, `state`, `user_read`, `unread`, and `newest_message_at`. `find` lists chats and channel threads, newest message first. A reply's open `proposal` is confirmed or declined with `confirmProposal` or `declineProposal`. `start` and `sendMessage` take their ids from `createId`.
- **Tracking:**
  - `actions.track({ id?, key, data? })`: the id comes from `createId` when left out and is kept for the retry;
  - `experiments.use({ key })`: call it only where that version is shown; `experiments.useMany({ keys })` asks for 1 to 16 experiments in one request and answers `items`, each `{ key, result }`;
  - `pageViews.send({ path, referrer })`: one `navigator.sendBeacon`, with no session or user id.

### Subscription order lines

Staff order reads include frozen `accepted_terms`. Buyer reads omit them. Order webhooks carry the accepted terms without the display summaries.

Each subscription line identifies the agreement (`grant_id`), its `terms_id`, `offering_id` and `access_id`. The `access_offering` and `access` summaries each contain `id`, `key` and `fields`. `applied_grant_id` and `applied_at` are null until application. A renewal identifies its source with `renewal_of_grant_id`. Read the applied subscription as follows.

```typescript
import { findField, getFieldTextValue, orderSubscriptionItems } from "arky-sdk/client";

const { items: orders } = await arky.commerce.order.find({ limit: 20 });
for (const order of orders) {
  for (const line of orderSubscriptionItems(order)) {
    if (!line.applied_grant_id) continue;
    const subscription = await arky.commerce.subscription.get({ id: line.applied_grant_id });
    console.log(order.number, line.access.key, subscription.renewal.type, getFieldTextValue(findField(line.access, "name"), "en"));
  }
}
```

### Changing a subscription

Use the subscription's `switches` to find destinations the caller may select. Match `to_plan_id` against currently available plans and a price the buyer can buy. Each direction specifies `actor`, `timing`, `billing`, `commitment` and `usage`. When several directions lead to the same plan, let the customer choose one and pass the complete object as `policy` to delivery options, review and submission. The review returns the resolved policy. Review again if a direction changes. A switch retains the grant ID and accepts new terms.

- **In a cart.** Set `start` to `{ type: "switch", grant_id, policy }` on a line for the destination offering, plan, access and price. A refusal appears on that line as `subscription_change_refused` with the refusal code. Checkout also rejects the change.
- **Review and submit.** `reviewSwitch({ id, expected_updated_at, access_id, price, policy?, choices?, deliveries?, minimum_amount? })` returns `{ current_terms, next_terms, immediate_charge, policy }` without saving. For a deferred switch use `switch({ id, expected_updated_at, target_access_id, price_id, policy?, choices?, deliveries?, minimum_amount? })`. Buy an immediate move in a cart. A direct attempt can return `SUBSCRIPTION.UPGRADE_IS_BOUGHT`. If the destination requires a negotiated minimum, pass the same `minimum_amount` to delivery options, review and submission.

The buyer changes the subscription's own terms without a move: `reviewTerms({ id, expected_updated_at, quantity, choices?, deliveries?, billing_address, purchase_order, reason })` answers the change and saves nothing, and `changeTerms` with the same fields saves it. `billing_address` is always sent, `null` for none; a paid recurring subscription whose renewals are taxed at the billing address refuses `null` with `SUBSCRIPTION.BILLING_ADDRESS_REQUIRED`. `withdrawTerms({ id, expected_updated_at, reason })` withdraws a change that hasn't taken effect yet, a waiting move included, and its terms show in the history as `withdrawn` with that `reason`. All three answer `{ subscription, current_terms_id, next_terms_id, withdrawn_terms_id, immediate, prorated_charge }`.

Check the direction’s timing and billing before offering a change.

- **Keep the period.** A higher price for continuous access at the same cadence, market and tax treatment can charge the remaining difference, or waive it under an explicit policy.
- **Restart the period.** A buyer can restart on confirmation where the direction allows it. For `apply_to_new_order` or `refund`, both plans must grant only continuous access (`catalog` or `tenant_features`), have no commitment and match cadence, market and tax treatment. Use quantity one and a cart containing only the switch. Eligibility also depends on the original order and payment. For example, a prior credit, a promotion or an unresolved payment issue blocks this path. Always check the quote before collecting money.
- **Read the settlement.** A quoted subscription line can include `switch_adjustment`. Show its `charge`, `waived` and `forfeited` amounts. For `restart_apply`, display `settlement.amount_to_apply` separately from the full new price and collect only `quote.totals.total`. For `restart_refund`, collect the full new price. `refund_remainder` is the refund amount. A `reserved` transfer can be `released` without credit. An `applied` transfer names the original order's reduction line. Confirm any provider refund against the original payment.
- **Wait for the agreed date.** For a deferred switch the subscription’s `terms` become `pending_switch`, with the `next` terms beside the `current` ones. Check the returned effective date and commitment.

A move names a delivery for each shipping profile the new plan ships or lends under that the current terms don't deliver: an address or a pickup, its shipping method and its fee (`base_fee`).

- A cart line names them with `setFutureDeliveries` and the offers `quoteFutureDeliveries` answers. Until each is named, its quote shows `subscription_delivery_required`.
- `getSwitchDeliveryOptions` lists the methods and fees a new delivery can take, for the move (`to_access_id` and its `price`), the current `terms_id`, the page's `language` and the `delivery_id` you ask about.

```typescript
const { items: recurring } = await arky.commerce.subscription.find({ status: "active", limit: 20 });
const subscription = recurring.find((candidate) => candidate.terms.type === "current");
if (subscription?.terms.type === "current") {
  const { terms } = subscription.terms.current;
  const deliveryId = terms.origin.type === "priced" ? terms.origin.priced.deliveries[0]?.id : undefined;
  if (deliveryId) {
    const options = await arky.commerce.subscription.getSwitchDeliveryOptions({
      id: subscription.id,
      delivery_id: deliveryId,
      expected_updated_at: subscription.updated_at,
      terms_id: subscription.terms.current.terms_id,
      language: "en",
      to_access_id: "7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
      price: { price_id: "4f1c2b8e-7a35-4d96-b0e2-9c6d3a1f5e87" },
    });
    console.log(options.offers.length);
  }
}
```

A move whose new terms charge renewals where the current ones charged nothing follows a first purchase's card rule: the cart line's checkout saves a card and selects it on the subscription, its quote line says `saves_card`, and the quote lists only card options.

A move also changes the lent machines: one of the same model stays, the others go back, and the new ones ship with the move's Order. The quote line's `rental_change` says what happens to them, so the page never works it out itself:

- `items`: for each `rent_product` entitlement of the new plan, the rental that continues on it (`rental_id`, or `null` when a new rental opens), the units it keeps (`kept_quantity`) and the units the order ships (`shipped_quantity`). A cart delivery names only the shipped units;
- `ending`: each rental of the subscription that ends, with the units that come back (`returned_quantity`).

Every other subscription line answers `rental_change: null`. Exclusive offerings allow one live subscription per subject and target. Use an explicit switch to change that agreement. Multiple offerings allow a separate new agreement.

A rental's `status` (`RentalStatus` for the tenant team, `UserRentalStatus` for the buyer) says where its machine stands, so a page shows it as read and never works it out:

- `waiting`: the order that opened it waits, a first purchase until its payment activates the subscription and a move until it applies. Nothing of it is picked or shipped yet. A first purchase's order holds its machines in stock while it waits, so another buyer's checkout can't take the last one (`INVENTORY_LEVEL.NOT_AVAILABLE`); a failed or expired payment frees them;
- `active`: its terms started, and its machine ships, stays out or is replaced;
- `ending`: its machine goes back (`requested_at`, `return_due`). The tenant team's status says how it ended: `ending_manual` (`requested_at`, `reason`, `return_due`) or `ending_arky` (`requested_at` and a `cause`, `access_changed`, `purchase_cancelled` or `subscription_ended`); the buyer reads one `ending`;
- `closed`: none of its machines is out and no return is open (`closed_at`). The tenant team's status keeps the ending it closed: `closed_manual` (`requested_at`, `reason`, `return_due`, `closed_at`) or `closed_arky` (`requested_at`, `cause`, `closed_at`); the buyer reads one `closed`;
- `withdrawn`: its terms never started, because the order ended unpaid, the move ended unapplied or the subscription was cancelled first (`withdrawn_at`). It never had a machine out and opens no return, and a client read lists it nowhere.

Ending, closing or replacing a `waiting` or `withdrawn` rental is refused with `RENTAL.WRONG_STATUS`; a waiting rental is managed through its order. The tenant team lists rentals by any of these statuses with the Admin `commerce.rental.find({ tenant_id, status })`, where `status: "ending"` finds both kinds of ending and `status: "closed"` both kinds of close, lists the rentals of subscriptions with `grant_ids`, of a company's or a branch's subscriptions with `company_id` or `company_location_id`, and reads up to 100 rentals by `ids` (alone, in the order named, `cursor: null`). `commerce.rental.get` answers the `rental`, its `terms` (`product_id`, `variant_id`, `quantity`, `inventory_item_id`, `product_key`, `variant_sku`) and the machine's `product` (or `null`). A rental identifies the subscription by `grant_id`, the accepted terms by `terms_id` and the issued equipment item by `grant_item_id` when present. The tenant's `open_rentals_by_status` count has `waiting`, `active` and `ending` segments. The `rental.created` and `rental.updated` webhooks carry the same `status`: a rental is created `waiting` or `active`, and a waiting one posts `rental.updated` when it starts and when it is withdrawn, so a consumer that switches on the status meets every value above.

```typescript
const { items: subscriptions } = await arky.commerce.subscription.find({ status: "active", limit: 20 });
const activeSubscription = subscriptions[0];
const offeringId = "4f1c2b8e-7a35-4d96-b0e2-9c6d3a1f5e87";
const accessId = "7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
if (activeSubscription) {
  const cart = arky.commerce.cart({ buyer: { type: "identity" } });
  await cart.ensure();
  await cart.addSubscription({
    offering_id: offeringId,
    plan_id: "57df23e8-502c-41f5-8914-385ad3788211",
    access_id: accessId,
    target: { type: "self_subject" },
    quantity: 1,
    choices: [],
    start: { type: "switch", grant_id: activeSubscription.id },
    price: { price_id },
  });
  const quote = await cart.quote();
  for (const line of quote.lines) {
    if (line.type !== "subscription" || !line.rental_change) continue;
    for (const item of line.rental_change.items) {
      console.log(item.rental_id ? "stays" : "new", item.kept_quantity, item.shipped_quantity);
    }
    for (const ending of line.rental_change.ending) console.log("goes back", ending.rental_id, ending.returned_quantity);
  }
}
```

## Admin client

Media uploads, digital files included, have a 50 MiB request limit in production, including multipart overhead.
An oversized request is refused with 413 `GENERAL.PAYLOAD_TOO_LARGE`. Visitor record creation has its separate
rate limits (`ContentLimits.visitor_records_per_hour`, `MediaLimits.anonymous_uploads_per_hour`).

```typescript
import { createAdmin } from "arky-sdk/admin";

const apiToken = process.env.ARKY_API_TOKEN;
if (!apiToken) throw new Error("Set ARKY_API_TOKEN to an API token");
const admin = createAdmin({ apiUrl: "https://api.arky.io", apiToken });
const { items: markets } = await admin.tenant.market.find({ tenant_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" });
console.log(markets.length);
```

`apiToken` takes an API token ([API tokens](#api-tokens)); an empty value, or one with a space in it, throws a `TypeError` before a request goes out. The client never refreshes a token: a revoked or expired one answers `401 GENERAL.UNAUTHENTICATED`. Its `session` is `null`, and `logout()` answers `{ type: "api_token" }` and revokes nothing.

Without `apiToken`, a person signs in with a code, then a PIN when their access definition asks for one, at the scope they work in, and the client keeps and refreshes the session:

```typescript
const tenant_id = "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60";
const sent = await admin.auth.requestCode({ tenant_id, session_id: crypto.randomUUID(), channel: { type: "email", email: "staff@example.com", language: "en" } });
const step = await admin.auth.verify({ tenant_id, session_id: sent.session_id, code: "123456" });
if (step.type === "pin_needed") await admin.auth.enterPin({ tenant_id, session_id: sent.session_id, pin: "4821" });
console.log(admin.session?.signed_in_with);
```

The app picks the code request's `session_id` once per send-code press and sends the same id on a retry.

- **One identity per tenant.** A person is an identity of one tenant, `tenant_id`, and signs in at `/v1/tenants/{tenant_id}/auth` with an email or a number it holds. A Network tenant's staff sign in at the Network tenant, and that session reaches its Standard tenants' staff routes and their test tenants' as far as their access definitions allow. `me.getMe()` answers its `Identity`: `tenant_id` names its tenant, `channels` lists its emails and numbers, each verified or unverified, `pin` says whether it has a PIN, `records` (the records it picked, each with its answers) and `addresses` hold its profile data, and its `key` starts as its own id, changed only by an invite it accepts. What it may do comes from its identity access.
- **The session.** `auth.getSession()` reads the signed-in session: its `tenant_id`, its `state` (`signed_in` with `signed_in_with`, `pin` and its expiries) and its `status`. A call that needs the PIN on a session where it isn't verified answers `SESSION.PIN_REQUIRED` until `auth.enterSessionPin({ pin })`, and `auth.changePin({ pin, new_pin })` changes the PIN. `auth.channel.requestCode({ channel })`, `verify({ channel, code })` and `remove({ channel })` change the person's own channels. `me.updateProfile({ records?, addresses?, expected_updated_at })` updates its profile, `me.session.find()` lists its sessions and `me.session.revoke({ id })` ends one and answers that session, and `me.delete()` deletes the identity.
- **Sign-in refusals** carry the same codes as on the client ([Sign-in](#6-sign-in)).
- **Teams.** A tenant's team are identity access. `tenant.identityAccess.invite({ tenant_id, id, invite, access_ids })` invites by `{ type: "identity", identity_id }`, `{ type: "email", email, language }` or `{ type: "phone", number, language }`, and the invited person answers with `acceptInvite({ tenant_id, id, expected_updated_at })`. `find({ tenant_id, query?, access_id?, status?, identity_id? })` lists the team (`status` `active`, `disabled` or `invited`), and `resendInvite`, `updateAccess`, `changeStatus` (`{ type: "active" }` or `{ type: "disabled" }`) and `delete` manage one with its version. `findOwn()` and `getOwn({ tenant_id })` read the caller's own, with its `access`. A Network tenant's team is its own `tenant.identityAccess`, like any tenant's. Its staff also use `tenant.access` / `tenant.parentAccess` for cross-tenant grants, a Standard tenant reads the access definitions its Network tenant shares with it via `tenant.parentAccess.find({ tenant_id, limit?, cursor? })`, and `tenant.agentIdentityAccess` gives an AI agent its access definitions.
- **Session refresh.** The client refreshes when Arky refuses the access token and sends that request again; it never compares this device's clock with the session's expiry. The kept session holds `id`, `identity_id`, `access_token`, `refresh_token` and `signed_in_with`; any other stored value is no session, so the person signs in again. `createAdmin({ apiUrl, sessionStorage })` keeps it in the storage you pass (`getItem`, `setItem` and `removeItem`) instead of `localStorage`. A logout Arky refuses for its access token rotates once and revokes again. Only Arky's own refusal of a refresh (401 `GENERAL.UNAUTHENTICATED` or 403 `GENERAL.UNAUTHORIZED` in Arky's error body) clears the kept session and reports `null` to `onAuthStateChanged`. Any other failed refresh, such as a 401 or 403 from a proxy in front of Arky, a 429 or a 5xx, fails that request and keeps the session for the next try. A refresh rotates the refresh token, so after a lost refresh answer the next refresh is refused and the person signs in again. A browser without Web Locks refuses the refresh with `ArkyError` `storage`, and a refresh answer that isn't JSON fails with `ArkyNetworkError` `unreadable_answer`. A React Native app keeps the session in memory ([One context](#retry-safe-requests)).
- **Carrying the sign-in.** The Admin client's `carrier` lets a client made with `parentSession: admin` call as the signed-in person, such as a staff app reading a Standard tenant's client surface with the session it holds at the Network tenant ([Signing in at the Network tenant](#signing-in-at-the-network-tenant)): a refused access token is refreshed through the Admin client, and its `logout()` signs that client out. A client made with an API token carries nothing.
- **Restored tokens.** A process restoring an access token can pass a `forcedHeaders` callback with its Bearer `Authorization` header and `onUnauthorized: () => false`.
- **Forwarding the access token.** `admin.getAccessToken()` answers the token the client sends: the API token it was made with, or the signed-in session's current access token, or `null` signed out. An app's own server can pass it on to read Arky as the same person. Read it for each request, because a refresh replaces it.
- **Media uploads.** `media.create({ tenant_id, id, file, type })` needs `type: "public" | "private"`, fixed at creation: a create without it is refused with a `TypeError` before anything is sent, and Arky refuses an upload without it with `400`. A public file may take `alt`; a private one never sends it. A private file is any file of the tenant: bytes that are none of the media formats are stored as `binary` content with the file part's type, every later staff read, list or change of it answers `404`, and it goes when nothing holds it, a record, a message or a digital variant. URL imports use `source_url` instead of `file`. In a browser, it keeps the exact file and type in IndexedDB per operation ID until Arky confirms them (`readPendingMediaCreate(id)`, `discardPendingMediaCreate(id)`). A public file's kind is its `content.type`: `image`, `video`, `audio` or `pdf`, which Arky recognises by the file's bytes; Arky refuses any other format for a public file with `409 MEDIA.FORMAT_UNSUPPORTED`.
- **Identity import.** An import (`identities.previewImport`, `identities.import`) answers one outcome per row: `create` in a preview or `created`, `existing` when the row's `identity_id` already names the same imported identity, which changes nothing, or `failed` with the row's error answer (`ApiErrorResponse`: its `error` code, `status_code` and `validation_errors`). A row names its `identity_id` and may name a `phone`, an `email`, the `language` of its messages and `records`. The counts are `rows_to_create` in a preview and `identities_created` in the import, with `rows_existing` and `rows_failed`.
- **Identities.** `identities.create({ tenant_id, id, records?, channels? })` adds a person with their emails and numbers, each `{ type: "email", email, language }` or `{ type: "phone", number, language }`, unverified. A channel someone in the scope already holds answers that identity instead, which gains any given channels nobody holds; channels held by two different identities, or by one the caller can't read, answer `409 IDENTITY_CHANNEL.TAKEN`. The same create again answers the same identity, and the same `id` with other content `409`. `identities.addChannel({ tenant_id, identity_id, expected_updated_at, channel })` adds an unverified email or number to a person, and `removeChannel({ tenant_id, identity_id, expected_updated_at, channel })` removes one. `identities.find({ tenant_id, … })` searches the tenant's people, each row `{ user, contacts, has_cart, has_user_action, has_order, latest_order_contact }`, where `user` is the identity with the caller's `access` and each of `contacts` is one of its channels as `{ status: "unverified" | "verified", address }`. It takes `type: "anonymous" | "verified"`, `query`, `has_cart`, `has_user_action`, `record_ids` (the people who picked those records), `filters` (1 to 32 `IdentityFieldFilter`s, each a `FieldQuery` on an answer of the person's picks, keyed `record.<record_id>.<key>`, such as `{ type: "date", key: "record.<record_id>.birth_date", operation: "equals", value: "1990-05-01" }`, or `{ type: "absent", key }` for the people with no answer there), `delegate_identity_id` (the people who have that identity as an active delegate) and a sort; `filters` and `record_ids` travel as JSON query values. `ids`, 1 to 100 of them, reads those people in the order named and takes no other field but `type`. `contact_email` or `contact_number` (one of the two) reads the people holding that exact email or E.164 number from Arky's own records, a page with its `cursor`, for code that decides from the answer, such as an import skipping a known patient; it takes no other filter or sort and leaves out people the caller doesn't reach, so a page can come back short. `identities.export({ tenant_id, id })` answers the person's data in one read: `user`, `company_access_grants`, `booking_lines`, `records`, `conversations`, `cut` and `exported_at`.
- **Unknown card charges.** A Stripe card charge whose answer was lost is settled with `payment.resolveCharge`: `{ type: "payment_intent", stripe_payment_intent_id }` when Stripe shows it, which Arky records as `confirmed_made` (with the PaymentIntent and the member that confirmed it) without asking Stripe, counts as paid and refunds nothing until Stripe's post proves the charge and makes it `paid`; or `{ type: "not_made" }`, which the payment then shows as `confirmed_not_made`. A PaymentIntent another payment of the option holds is refused with `PAYMENT.INTENT_HELD`, and a post that disagrees opens an `account_outcome_disagrees` hold. A Monri card charge, and a cancelled Monri page whose money came, take `{ type: "made", transaction_id }` and show `confirmed_made { transaction_id, by }`; a transaction number the payment already records is refused with `PAYMENT.TRANSACTION_RECORDED`. The `orders`, `payments` and `identities` permissions carry `action: "read" | "write"`, where write includes read, and an API token uses its identity's current access definitions.

| Namespace | What it covers |
|---|---|
| `me`, `auth` | the signed-in identity (`getMe`, `delete`, `export`, `updateProfile`, `setAlertPhone`, `session`, `token`, `bookings` and `bookingResource`); sign-in (`requestCode`, `verify`, `enterPin`, `refresh`, `getSession`, `enterSessionPin`, `changePin`, `channel`, `push`) |
| `platform` | `findCurrencies` and `findWebhookEvents` (plain arrays), `identity` |
| `tenant` | the tenant (`setStandardTenantRecords`, `getVerificationActivity`, `suspend`, `resume`, `archive` and `requestDeletion`), `standardTenants` (a Network tenant's Standard tenants: `find`, `search`, `get` and `getUsage`), `testTenants`, `wipe`, `plan`, `usage`, `identityAccess`, `accessOffering`, `access`, `parentAccess`, `accessGrant`, `defaultAccessGrant`, `agentIdentityAccess`, `delegates`, `country`, `location`, `market`, `salesChannel`, `provider`, `phoneNumber`, `auditLog`, `paymentOption`, `simulator`, `zone`, `taxCategory`, `shippingProfile`, `shippingMethod`, `seller`, `invoicing`, `invoiceNumbers`, `fiscalDevice`, `domains` (with `setSubdomains`) |
| `networkTenant` | Network tenants, for platform admins: `create({ id, type, key, timezone, languages, location_id, location_address, market, sales_channel, owner, resend })`, which also connects its first Resend login, makes its sending address and its sign-in code rule, and `find({ limit?, cursor? })` |
| `notification` | `messageRule`, `emailAddress`, `outgoingMessage` (emails, phone messages and webhook posts), `providerEvent`, `resendEvent` |
| `broadcast` | one email or phone message (Viber, WhatsApp or SMS) to the subscribers of access offerings and access definitions or to the tenant's identities, and `fields({ tenant_id })`, the fields an email and a phone wording may print and loop over (`{ email, phone }`, each `{ allowed_fields, list_fields }`) |
| `support` | `inbox`, `agent`, `conversation` (omnichannel chat, email, phone, SMS, WhatsApp, Viber, Instagram; with `streamMessage` and `feedback`), `call`, and the provider posts filed under the tenant: `twilioPost` (calls and SMS), `elevenLabsPost`, `viberPost`, `whatsAppPost`, `instagramPost` |
| `transcription`, `writtenText` | the listen call, `transcription.create({ tenant_id, language, keyterms, identity_ids, provider_id })`, which answers `{ url, expires_at }`, a one-time address the browser streams the microphone to and reads the text back from within 15 minutes, and the write call, `writtenText.create({ tenant_id, instruction, text, schema, identity_ids, provider_id })`, which sends a JSON Schema and answers `{ value }`, the JSON that fits it (type it with `create<Value>`); both need `transcription` and store nothing; `provider_id` names an ElevenLabs login for listening and an Anthropic or OpenAI login for writing, the tenant's own or a parent login it may use. Naming a person the caller may not read answers `409 TRANSCRIPTION.PERSON_NOT_READABLE` on both. |
| `media`, `content` | files (with `speak` and `findVoices`), collections (with `findRecords`) and their records (with `print`, `fileLink` and client `share`) |
| `companies`, `identities` | companies with locations and `identityAccess`; people with channels, sessions, `suppression`, `erase`, `import`, `export`, and `recovery` |
| `actions`, `experiments`, `counts` | the action timeline (`find`), its keys (`findKeys`: `built_in` and `custom`) and daily series (`getAnalytics({ tenant_id, from, to, keys })`: page views and each key's actions), A/B tests (`getResults`), the tenant's counts (`getStatuses`, `getReport`) |
| `commerce` | products, variants (with their digital files, `findFiles` and `getFile`), bookings, prices, subscriptions, promotions, payment methods, payments, carts, orders (with `resumePayment`, reductions, invoices, `fiscalReceipt`), inventory, fulfillment, returns and rentals |

- **Domains.** `tenant.domains.add({ tenant_id, domain })` adds a domain the tenant's site is served on, `pending` with a `txt_token` to put in a TXT record at `_arky-verify.{domain}`. `verify({ tenant_id, domain })` checks the record and makes the domain `active` (refused with `TENANT.DOMAIN_UNVERIFIED` while DNS doesn't hold the token), `activate` makes it active without the check, for a platform Admin or the Network tenant's staff holding `standard_tenants` `write` for one of its Standard tenants, and `remove` takes it off; each answers the tenant, whose `type.domains` list them. A test tenant holds none (`409 TENANT.TEST_TENANT_DOMAIN`). A platform Admin opens a Network tenant's domain to its Standard tenants with `setSubdomains({ tenant_id, domain, expected_updated_at, subdomains })`, where `subdomains` is `{ type: "off" }` or `{ type: "enabled", reserved_keys }`; a Standard tenant is then served at `{key}.{domain}`. A site on its own domain, or on such a subdomain, finds its tenant with `resolveClientTenant({ domain })` from `arky-sdk/client`, which answers `{ tenant_id, network_tenant_id, key, records, locations, sales_channels, markets }`, `records` being the Network tenant's records it picked.

### Access definitions and grants

`tenant.access.create({ tenant_id, id, key, fields, rules })` defines reusable access. Send the complete nonempty `AccessRule[]` and `expected_updated_at` when updating. Rules are values within the definition. An `Access` stores `id`, `tenant_id`, `key`, `fields`, `rules`, `created_at` and `updated_at`. Reads return `AccessDetail` with derived `product_choices` for checkout and delivery selection. Omit `product_choices` from writes.

- **Team and defaults.** `tenant.identityAccess`, `tenant.agentIdentityAccess` and `tenant.defaultAccessGrant` use `access_ids`. Attach only rules valid for that use. `tenant.identityAccess.getOwn` and `findOwn` return `access` with `owner` and `access_definitions`. Each entry includes `access_id`, `tenant_id`, `source` and `rules`. Use `tenantAccessIsAdmin`, `tenantAccessHolds`, `tenantAccessReads`, `tenantAccessPermits`, `tenantAccessCovers` and `tenantAccessLocations` from `arky-sdk/utils`.
- **Direct catalog grants.** `tenant.accessGrant.createIdentityDirect({ tenant_id, id, identity_id, access_id, valid_until })` grants one catalog-only access to a person. `createCompanyDirect` uses `company_id` and `locations` in place of `identity_id`. Send `valid_until` as `{ type: "never" }` or `{ type: "at", at }`. Reads include `by_identity_id`, `effective_at` and `timezone`. Use `updateIdentityDirect` or `updateCompanyDirect` with the latest `expected_updated_at`, `access_id` and `valid_until`, plus `locations` for a company.
- **Catalog scope.** Each `catalog` rule specifies `level`, `price_tiers`, `targets` and `channels`. For unrestricted scope use `{ type: "all" }`. Restricted targets use `{ type: "filters", filters }` with a nonempty list. An offering filter is `{ type: "access_offerings", access_offering_ids }`. Deleting an offering removes that target and drops a rule whose last target disappeared.

### Benefits and usage

| Access rule | What to send |
| --- | --- |
| `get_product` | `variant_ids`, `quantity`, `allocation_weight` and `delivery`. The purchaser selects one eligible variant per product choice. |
| `rent_product` | `variant_id`, `quantity`, `allocation_weight` and `tax_category_id`. |
| `booking_sessions` | `booking_service_ids`, `sessions` and `reset`. A prepaid booking uses `{ type: "subscription_session", grant_id, grant_item_id }`. |
| `product_allowance` or `purchase_limit` | `variant_ids`, `amount`, `unit` and `reset`. An allowance covers eligible units. A limit caps purchases. |
| `purchase_minimum` | `amount`, `unit`, `counts` and `scope`. The minimum is tracked monthly. |
| `tenant_features` | `features` with the Standard tenant's plan limits. Only a Network tenant can offer these. |

`delivery` is `{ type: "none" }`, `{ type: "once_per_period", offset, window }` or `{ type: "repeating_in_period", cadence, count, offset, window }`. The offset and window are whole days. The repeating cadence must divide the billing period. With `count: { type: "per_period" }`, the quantity is split across deliveries, earliest first. With `{ type: "per_delivery" }`, each delivery gets the quantity. Windows must fit within each period.

Use `ItemReset` to choose when balances reset. The values are `{ type: "lifetime" }`, `{ type: "calendar_month" }`, `{ type: "interval", cadence }`, `{ type: "paid_period" }` and `{ type: "inside_paid_period", cadence }`. The two paid-period options require a recurring purchase. The order keeps the original usage window for each draw. A booking session retains its funding line when applicable. Each product line's `grant_draws` records the issued item, window, amount and affected unit span.

`GrantUnit` is `{ type: "piece" }`, `{ type: "millilitre" }` or `{ type: "gram" }`. Each piece counts as one. For measured goods set the variant's measure to `{ type: "counts", amount, unit }`. Accepted terms record the qualifying variants and their `amount_per_unit`.

For `purchase_minimum`, choose `counts` of `{ type: "variants", variant_ids }` or `{ type: "records", record_ids }`, and `scope` of `{ type: "per_location" }` or `{ type: "company_wide" }`. Use `{ type: "fixed", amount }` or `{ type: "negotiated", min, max }`. Only the latter needs `minimum_amount` at acceptance. `commerce.minimumProgress.get` reads current and historical monthly progress. Check `state.type` and each month's `progress.type` before displaying delivered, returned and remaining quantities.

### Offerings, plans and prices

`tenant.accessOffering.create` takes `tenant_id`, `id`, `key`, `fields`, `status`, `ownership` and `conditions`. `get` and `getByKey` include `access_definitions` and `plans`. Link a definition to an offering by creating an `AccessPlan`. A definition can appear in multiple plans or offerings.

- `findPlans({ tenant_id, offering_id, status, limit?, cursor? })` pages plans by `"active"` or `"archived"`. `getPlan({ tenant_id, offering_id, id })` reads one.
- `createPlan` takes `tenant_id`, `offering_id`, `id`, `access_id`, `position`, `fields`, `status`, `switches` and `type`. Use `{ type: "one_time", stay }` or `{ type: "recurring", cadence, commitment, renewal }`. A cadence has `interval` and `interval_count`. `renewal` contains `reminder`, `retry_offsets`, `recovery_window`, `access_grace`, `on_exhaustion` and `unpaid_order`. Retry timing and continued access during payment recovery are separate decisions.
- A stay can be `{ type: "any_time" }` or `{ type: "at_least", length, then }`. A recurring commitment also accepts `{ type: "renewals", count, then }`. This counts successful renewals after the initial purchase. `then` is `{ type: "free_cancel" }` or `{ type: "auto_end" }`.
- `updatePlan` edits `position`, `fields`, `status` and `switches` under `expected_updated_at`. To change the access or commercial terms, create a replacement with `archive_plan: { id, expected_updated_at }` to archive the source in the same request. Archiving preserves existing agreements. An active or archived plan prevents deletion of its offering.
- `commerce.price.create({ tenant_id, id, tier, market_id, target, amount, compare_at, changes, schedule, status, position })` sets the price of one choice. The target is `{ type: "product_variant", product_id, variant_id }`, `{ type: "booking_offering", booking_service_id, offering_id }` or `{ type: "access_plan", offering_id, plan_id, fee_tax }`. For a plan, billing and stay come from the selected plan. A direct fee uses `{ type: "direct", tax_category_id, document_item }`. Use `{ type: "none" }` where a separate fee is unnecessary.
- Use minor units for `amount`, including `0` for free. `compare_at` is `{ type: "none" }` or `{ type: "compare_at", amount }`. Send `changes: []` or dated changes with `effective_at`, `price` and `comparison`. `update` takes `tenant_id`, `id`, `expected_updated_at`, `amount`, `compare_at`, `changes`, `schedule`, `status` and `position`. A repeated target in one tier and market returns `PRICE.ALREADY_EXISTS`.
- `find({ tenant_id, tier?, market_id?, parent? })` accepts a `product`, `booking_service` or `access_offering` parent. `batch({ tenant_id, operations })` runs `create`, `update` and `delete` operations. `copy({ tenant_id, source_market_id, source_tier, target_market_id, target_tier, cursor? })` copies one page and returns `{ copied, skipped, cursor }`.

### Assignments, cancellations and migrations

`commerce.subscription.assign({ tenant_id, id, offering_id, plan_id, access_id, subject, target, access_end, timezone, minimum_amount? })` grants access without an order. Use an active plan for that offering and access. Assignments cannot fund paid-period resets, shipped items or rentals. Keep the same request ID and agreed minimum on retry. An assigned subscription records its plan, assignment time and issuing identity.

`commerce.subscription` also supports `reviewSwitch`, `switch`, `reviewTerms`, `changeTerms` and `withdrawTerms` for staff. Include `tenant_id` and the current `expected_updated_at`. Staff withdrawal also takes `cashier_name`. See [Changing a subscription](#changing-a-subscription). Use `revoke({ tenant_id, id, expected_updated_at, reason })` for immediate revocation.

To review an individual cancellation, call `commerce.subscription.reviewCancellation({ tenant_id, id, expected_updated_at, horizon, settlement })`. The result includes `effective_at`, `settlement` and `refund`. Use `"no_refund"` for a normal cancellation. Only an authorized administrator can request `"refund_unused"` or `"refund_full"` on immediate cancellation. Eligibility requires an active, fully paid recurring period for the individual buyer, with no outstanding commitment, pending change, deliveries or item entitlements. The server checks the original payment and any prior adjustments.

After approval, send the same parameters to `cancel` with `expected_refund` set to the reviewed `refund`. Review again on `SUBSCRIPTION.REFUND_CHANGED`. `SUBSCRIPTION.CANCELLATION_REVIEW_REQUIRED` means the payment needs individual review. Buyer cancellation takes `id`, `expected_updated_at` and `horizon`.

For a bulk change, pass the source plan's `tenant_id`, `offering_id`, `id`, `expected_updated_at` and `segments` to `tenant.accessOffering.previewMigration`. Each segment selects a market, tier, source price and accepted unit price, then specifies `switch`, `reprice`, `update_benefits` or `cancel`. Follow the cursor through every page and inspect progress and skip reasons. Start separately with `startMigration` using the same approved segments and version. Read `getPlan(...).migration` for progress. Use the latest source version for `pauseMigration`, `resumeMigration` or `stopMigration`. Stopping preserves changes already accepted. A completed scan can still have scheduled changes or proposals.

### Other Admin operations

- **Tenant-provider webhooks.** The merchant makes a webhook at Arky's address and pastes its signing secret. A Stripe login saves it with `tenant.provider.saveStripeWebhookSecret`, for the first paste and every roll; a Resend login carries it as `webhook_secret` in `tenant.provider.connectResend` and `replaceResendKey`. `tenant.provider.checkStripeSetup` and `checkResendSetup` answer the address and events to set and name each problem they find. Make the Stripe webhook a Snapshot destination (Stripe suggests Thin), on any API version. Give a Resend connection a Full access API key: a Sending access key can only send, and Arky also reads the account's webhooks, domains, suppressions and received mail.
- **Card logins.** A card option charges through a tenant provider, so connect the login first: `tenant.provider.connectStripe({ tenant_id, id, restricted_key, publishable_key })` or `connectMonri({ tenant_id, id, environment, merchant_key, authenticity_token })`, and on a test tenant `connectArkyStripe` or `connectArkyMonri({ tenant_id, id })`. Then make the option with `tenant.paymentOption.createStripe`, `createMonri`, `createArkyStripe` or `createArkyMonri({ tenant_id, provider_id, id, key, fields, status, saved_card_terms })`. A login of another supplier is refused with `TENANT_PROVIDER.TYPE_MISMATCH`. The option's `type` carries the login's `provider_id`, `provider_status` and `provider_updated_at` with the login's own fields. `replaceStripeKeys`, `refreshStripe` and `replaceMonriMerchantKey` act on the login and answer the `TenantProvider`. Only the tenant owner connects a card login or changes its keys, merchant key or webhook secret.
- **Card payment posts.** `notification.providerEvent.find({ tenant_id, payment_option_id, status, limit?, cursor? })` lists one Stripe or Monri option's received posts, `get({ tenant_id, id })` reads one and `resolve({ tenant_id, id, expected_updated_at, resolution })` settles one.
- **Tenant webhook posts.** A tenant's webhooks are `webhook` message rules, `{ type: "webhook", tenant_id, events, url, headers, secret }`, and each post Arky sends to a rule's `url` is `{ id, type, timestamp, tenant_id, tenant, identity, data }`. `identity` is `null` when the event names no identity, `{ id, tenant_id }` when it names one by id only (`identity.erased`, or an identity that is gone), and otherwise `{ id, tenant_id, emails, phones }` with the identity's confirmed contacts. No post's `data` carries `notify_user`: `order.cancelled`, `refund.succeeded`, `fulfillment.ready`, `fulfillment.dispatched` and `fulfillment.delivered` leave it out.
- **Invoices.** An Order has at most one live invoice plus its credit notes; placing it does not create a draft. `commerce.order.invoice.find({ tenant_id, order_id?, limit?, cursor? })` lists documents and `get({ tenant_id, invoice_id })` reads one. `findUnissued({ tenant_id, reason, limit?, cursor? })` lists obligations for one required reason and supplies a read-only `explanation`: ready, paused, awaiting an outside number, or blocked with a code and message. `issue({ tenant_id, order_id, buyer, memo })` issues against the Order, with `buyer` chosen from the Order or supplied explicitly and `memo` set to none or text. `attachOutside({ tenant_id, order_id, number, document })` also addresses the Order. `detachOutside({ tenant_id, invoice_id, expected_updated_at })` returns the renewed waiting obligation or `null`; a credited outside document cannot be detached or replaced. `createOutsideCreditNote({ tenant_id, invoice_id, id, order_reduction_id, number, document })` retains that invoice relationship. `reissue({ tenant_id, invoice_id, expected_updated_at, reversal_id, new_invoice_id, reason, buyer, memo, void_reduction_ids })` returns `{ reversed, reversal, invoice }`. Issued documents keep their frozen facts. `tenant.seller` owns legal and payment-reference details. `tenant.invoicing.set({ tenant_id, expected_updated_at, invoicing })` selects `{ type: "none" }`, `{ type: "outside" }` or `{ type: "arky" }`; an eligible Arky seller uses one annual Tenant invoice counter, managed through `tenant.invoiceNumbers.find` and `confirm`. `commerce.payment.record({ tenant_id, order_id, fiscal_device_id, payments })` returns `{ payments, fiscal_receipts }`. `commerce.order.fiscalReceipt.issue({ tenant_id, order_id, fiscal_device_id })` creates the receipts currently due on that device.
- **Fiscal receipts and devices.** Every `FiscalReceipt` carries its frozen `print` decision, `at_desk` or `not_printed`, and the desk agent's claim answers `buyer_present` as `print === "at_desk"`. An `advance` names its `chain`: `{ type: "goods" }` or `{ type: "target", target }`. `commerce.order.fiscalReceipt.settle({ tenant_id, fiscal_receipt_id, outcome })` takes `{ type: "issued_on_other_device", number, issued_at }` for a requested TaxCore receipt or a requested receipt of a `manual` FBiH device, `{ type: "written_by_hand", hand_number, written_at }` for a requested receipt of an FBiH printer, which the printer then prints, and `{ type: "not_issued" }` for an `unknown` receipt or a `print_failed_after_hand` one, which the printer then prints again. The other hand path answers `409 FISCAL_RECEIPT.HAND_PATH_MISMATCH`. A restore holds every active fiscal device: its `status` is `held_after_restore` and its readiness `{ type: "not_ready", reason: "held_after_restore" }`, it sends nothing, and a desk agent's claim answers `409 FISCAL_RECEIPT.DEVICE_HELD`. Only the tenant owner releases it with `tenant.fiscalDevice.release({ tenant_id, id, expected_updated_at })`, which answers the device; an archived device answers `409 FISCAL_DEVICE.ARCHIVED`. A TaxCore claim's `request` is `{ type: "tax_core", body }`, the body the box takes: `body.invoiceRequest` holds the invoice, with `dateAndTimeOfIssue` on an advance paid by bank transfer and `referentDocumentNumber` and `referentDocumentDT` together when the receipt names an earlier one, and beside it an advance settle carries `advanceFinal: true` and a final `advanceFinal: true`, `advancePaid`, `advanceTax`, `advanceLastInvoiceNumber` and `advanceLastInvoiceDateTime`. The agent reports the box's `sdcDateTime` text as the answer's `sdc_date_time`, and a `done` TaxCore receipt keeps it next to `signed_at`. A Croatian receipt freezes, when it is made, its `seller` (`name`, `address`, `oib`), its `cashier` (the staff member's name, or `Online` for an automatic save) and its `payment_method` (`cash`, `card`, `transaction_account` or `other`). Arky stops sending an offline Croatian receipt again at its `clearance_due_at`; past it, `commerce.order.fiscalReceipt.deliver({ tenant_id, fiscal_receipt_id })` sends it once more by hand and answers the receipt. The same call on an OFS cloud receipt still `requested` once its automatic tries have ended, `limits.fiscal.cloud_tries_seconds` after the receipt was made (24 hours by default), queues one more send and answers the receipt as it is, still `requested`. Any other receipt, or one before then, is refused with `409 FISCAL_RECEIPT.NOT_DELIVERABLE`, and a held device with `409 FISCAL_RECEIPT.DEVICE_HELD`. A desk PC works through `createFiscalDeviceAgent({ apiUrl, tenantId, token, redirect? })` from `arky-sdk/admin`, with the device key the owner made; `redirect` goes to every request's `fetch` (`"follow"`, as every client does, when it is absent), so a desk app that must not follow a redirect names `"error"`, which ends such a request as `ArkyNetworkError` `network`, or `"manual"`, which ends it as `unreadable_answer` with the answer's `statusCode`. Every staff receipt answer (`find`'s items, `get`, `copy`, `correct`, `settle`, `deliver` and `issue`) is a `FiscalReceiptDetail`: the receipt with `deliverable`, true exactly when `deliver` would take it now, worked out on each answer; offer the action only then. The desk agent's claim and report and `commerce.payment.record`'s `fiscal_receipts` answer the plain `FiscalReceipt`. `commerce.order.fiscalReceipt.find` lists the receipts of up to 100 distinct Orders with `order_ids`, Order by Order in the order named and each Order's oldest first, or the tenant's receipts, the `open` ones alone with `open: true`, within `created_at_from` and `created_at_to` (epoch milliseconds, both inclusive); `order_ids` with `open` or with the range answers `400`.
- **Order reductions.** Use `commerce.order.reduction` to find, read, create or void reductions. The Admin order's `money_left` is `{ type: "shown", reduction_left, refund_allocation_maximums }` for callers who can read orders or payments. A bookings-only reader gets `{ type: "not_shown" }`. Each `reduction_left` entry names a target with its remaining `subtotal` and `total`. For products, specify the affected unit span. Each refund maximum is `{ order_reduction_id, reduction_line_item_id, target, maximum }`. Apply refunds against the exact reduction line, taking account of completed and pending refunds.
- **Payment lists.** `commerce.payment.find` takes `order_ids` (up to 100 Orders), `created_at_from` and `created_at_to` (inclusive), a recorded payment's `method` (`cash`, `card`, `bank_transfer` or `other`), `cashier_identity_id` (the member that recorded it) and `tenant_location_id` (the Order's place of sale), each combining with the others.
- **Voiding a payment.** Every staff payment answer (`commerce.payment.get`, `find` and `record`, and the admin `commerce.order.findPayments`) carries `void`, the answer `commerce.payment.void` would give now: `{ type: "available" }`, `not_recorded` (card money is refunded instead, `400`), `voided` (`PAYMENT.VOIDED`), `refunded` (a refund is requested or sent, `PAYMENT.REFUNDED`) or `receipted` (a fiscal receipt names it, `PAYMENT.RECEIPTED`). Offer Void only on `available`. Client payment copies have no `void`.
- **Refunds.** `commerce.payment.allocateRefund({ tenant_id, payment_id, refund_id, expected_updated_at, application })` explains a refund Stripe started, as `{ type: "commercial_reduction", allocations }` with entries `{ reduction_line_item_id, amount }` or `{ type: "excess_collection", reason }`; the refund's `allocated` source then carries that `application`, and a second allocation answers `409 PAYMENT.REFUND_ALLOCATED`. Each refund on a staff payment names its `type`: `stripe` (one Arky sent, with its `request`), `stripe_dashboard` (one Stripe reported that Arky didn't send, with its `source`, `unallocated` or `allocated`, the only kind `allocateRefund` takes), `monri` or `recorded`; the buyer's copy is unchanged. `recordRefundReceipt` records a recorded refund as `{ type: "sent", reference, method }`, where `method` is `{ type: "cash" }`, `{ type: "card" }`, `{ type: "bank_transfer" }` or `{ type: "other" }`, and later as `{ type: "returned", reference }`; the refund's `sent` status keeps the method. The buyer's copy from the client `commerce.order.findPayments` and `getPayment` names the same `method` on `sent` and on `returned.sent`, and leaves out each part's `reference` and who recorded it.
- **Monri.** `tenant.provider.replaceMonriMerchantKey` gives a Monri login a new merchant key, and `commerce.payment.recordMadeRefund` records a refund already made in Monri's back office.
- **Support.** `support.conversation.assign({ expected_assigned_identity_id, assigned_identity_id })` and `selectReplyEmail({ expected_message_rule_id, message_rule_id })` name the value they read. `reply`, `resolve` and `sendSms` (`{ tenant_id, conversation_id, id, newest_message_sequence, text, resolve? }`) name the newest message the person read as `newest_message_sequence` (`null` when the thread has none); a newer one answers `409 GENERAL.CONFLICT`. `markRead` and `markUnread({ tenant_id, conversation_id, sequence })` move the tenant's read position. `addParticipant` and `removeParticipant` manage participants, and `handBackToAgent({ tenant_id, conversation_id, agent_id })` hands a waiting conversation, or one with another agent, to a listed agent; each answers the conversation. `support.inbox` and `support.agent` manage inboxes and AI agents; an agent's `status`, `{ type: "active" }` or `{ type: "paused" }`, goes with every `create` and `update`, so pausing or resuming an agent is an `update` that changes only its `status`. `support.conversation.sendUserSms({ tenant_id, identity_id, inbox_id, id, text, resolve? })` texts a user straight into their Phone thread on that inbox. `support.call.find` and `support.call.get` / `getRecordingLink` handle calls under the `calls` permission.
- **SMS and phone lines.** A tenant's SMS senders and phone lines sit on a Twilio login it may use, its own (`tenant.provider.connectTwilio({ tenant_id, id, account_sid, auth_token })`) or its parent's, named by its `provider_id`: `connectSmsNumber({ tenant_id, id, provider_id, number })` and `connectSmsName({ tenant_id, id, provider_id, name })` add a sender on it. A test tenant connects only Arky's Twilio twin, keylessly (`connectArkyTwilio({ tenant_id, id })`), and its senders and lines sit on it; `connectTwilio` on a test tenant answers `409 TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_TWILIO`, and `connectArkyTwilio` on a live tenant `409 TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT`.
- **WhatsApp, Viber, push and Turnstile logins.** A live tenant connects its own WhatsApp number with `tenant.provider.connectWhatsApp({ tenant_id, id, phone_number_id, access_token, webhook_secret })`, whose answer names the `callback_url` and `verify_token` to set on Meta's webhook, and its own Viber sender with `connectViber({ tenant_id, id, sender, api_key, webhook_secret })`. A test tenant connects Arky's twins keylessly, `connectArkyWhatsApp({ tenant_id, id })` and `connectArkyViber({ tenant_id, id })`; its own is refused with `409 TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_WHATSAPP` or `TEST_TENANT_NEEDS_ARKY_VIBER`. A tenant holds one active login per phone channel (`409 TENANT_PROVIDER.PHONE_CHANNEL_TAKEN`: disable the other first). `connectPush({ tenant_id, id, app_key, credentials })` connects an app's push login, `credentials` being `{ type: "expo", access_token }`, `{ type: "fcm", project_id, service_account }` or `{ type: "web_push", public_key, private_key, subject }`, which `replacePushKeys` rolls. `connectTurnstile({ tenant_id, id, site_key, secret_key })`, whose secret `replaceTurnstileKey` rolls, adds the Cloudflare Turnstile login a collection challenge names ([Visitor records](#7-visitor-records)). `connectArkyPush({ tenant_id, id, app_key })` and `connectArkyTurnstile({ tenant_id, id })` are Arky's twins for a test tenant, refused on a live one with `409 TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT`.
- **OpenAI & Anthropic logins.** A live tenant connects its own OpenAI or Anthropic key (`tenant.provider.connectOpenAi({ tenant_id, id, api_key })` / `connectAnthropic`), rolls keys with `replaceOpenAiKey` / `replaceAnthropicKey({ tenant_id, id, expected_updated_at, api_key })`, and a test tenant connects `connectArkyOpenAi({ tenant_id, id })` / `connectArkyAnthropic({ tenant_id, id })`. Only the tenant owner makes these changes. A Network tenant connects its own the same way, and its Standard tenants may use it as a parent login. A chat assistant and the write call run on it.
- **The assistant's ElevenLabs login.** A live tenant may connect its own ElevenLabs account (`tenant.provider.connectElevenLabs({ tenant_id, id, api_key, region })`, `region` one of `global`, `us`, `eu`, `in` and `sg`), and a test tenant Arky's ElevenLabs twin keylessly (`connectArkyElevenLabs({ tenant_id, id })`), which has no region. Arky then sets up the agent and its tools there: the provider's `setup` goes from `waiting` to `ready` (with `agent_id`, `tools` and `at`) or `failed`, and `setUpElevenLabsAgain({ tenant_id, id, expected_updated_at })` repeats it from `ready` or `failed`. A test tenant's phone assistant may also run on a real ElevenLabs login, the tenant's own `connectElevenLabs` account or the ElevenLabs login of the Network tenant above it, which `findParentLogins` lists for it; its chat assistant runs only on the twin (`409 TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_ELEVENLABS`), and a live tenant can't connect the twin (`409 TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT`). `replaceTwilioAuthToken` changes a Twilio login's token; only the tenant owner makes these changes. `tenant.phoneNumber.create({ tenant_id, id, provider_id, number })` adds a phone line in E.164 form; its `setup` goes from `waiting` to `ready` or `failed`, and `setUpAgain` retries it. Any active member of the tenant reads its lines with `tenant.phoneNumber.find` and `get`. `tenant.phoneNumber.delete({ tenant_id, id, expected_updated_at })` answers `{ deleted: true }`. While an inbox channel names the line or a live call runs on it, it is refused with `409 REFERENCE.STILL_REFERENCED`, whose validation errors are `holder_type` (`inbox` or `conversation_message`) and `holder_id`; while the tenant's SMS sender names it, with `409 PHONE_NUMBER.USED_AS_SMS_SENDER`. An access definition's `calls` permission doesn't hold it: deleting the line takes it out of every such permission.
- **Broadcast wording.** An email broadcast holds its own wording: `type: { type: "email", email: { sender_provider_id, from_name, reply_to_provider_id, default_language, content }, audience }` for create and update, and a phone broadcast `{ type: "phone", content, audience }`, each language's `{ channels }` as in a message rule. The audience is `{ type: "subscribers", include, exclude, conditions }`, whose `include` and `exclude` name access offerings (`{ type: "access_offering", offering_id }`) and access definitions (`{ type: "access", access_id }`), or `{ type: "identities", conditions }`. Reads keep the same wording beside the audience and status. Scheduling freezes reviewed content in the status.
- **Sent history.** `notification.outgoingMessage.find` lists the tenant's emails, phone messages and webhook posts, one flat `type` per kind of send (`event_email`, `event_phone`, `order_booking_item_reminder_phone`, `broadcast_phone`, `webhook` and so on), each naming the message rule or broadcast it came from. `to` takes an email address or an E.164 number, and `order_id` goes only with `type: "order_created_resend_email"`: it finds that Order's confirmation resends. A phone message's `status` is `phone_waiting`, `phone_sending`, `phone_accepted` (with its `delivery`), `phone_not_sent` (with its `reason`) or `phone_unknown`, each naming the login it goes through: `viber`, `whats_app` or `sms`, each with its `provider_id` and its `attribution`, `{ type: "own" }` or `{ type: "parent", standard_tenant_id }` for a send on the parent's login. A `push` message goes to one signed-in session's device, with the status `push_waiting`, `push_sending`, `push_sent` or `push_not_sent` (with its `reason`). A webhook post's is `webhook_waiting`, `webhook_sending`, `webhook_retrying`, `webhook_acknowledged` or `webhook_unacknowledged` (with its `reason`). A send on the parent's login that the tenant's plan keeps off it, or whose month limit is used up, is not sent, with the reason `parent_login_not_in_plan` or `month_limit_exceeded`, as a phone message's `{ type }` and an email's `reason` text. A phone message past the day's limit of the tenant's plan (`phone_messages_day`, a `DayFeatureType`, `{ type: "unlimited" }` or `{ type: "max", count }`) is not sent, with `message_budget_reached`.
- **Message rules.** Each automatic message is one `notification.messageRule` record that holds its own wording: `create({ tenant_id, id, name, type, status })` with a flat `type` such as `{ type: "order_created_email", email }`, `{ type: "order_booking_item_confirmed_phone", content }` or `{ type: "order_booking_item_reminder_phone", before, services, content }` (the rule's tenant is the route's, answered as the rule's own `tenant_id`), and `status: "active" | "paused"`; a read answers `status` as `{ type: "active", since }` or `{ type: "paused" }`. An email kind holds `email: { sender_provider_id, from_name, reply_to_provider_id, default_language, content }`, where `content` maps each language to `{ subject, preheader, html, text }`; its `html` and `text` are the whole email, and they may print `{{subject}}` and `{{preheader}}`. A phone kind holds `content`, mapping each language to `{ channels }`, the channels Arky tries in that order, 1 to 3 of them and each type once: `{ type: "viber", name, values }` and `{ type: "whats_app", name, values }` send an approved template and `{ type: "sms", text }` a text. A push kind, such as `order_booking_item_confirmed_push` or `conversation_message_alert_push`, holds `content` mapping each language to `{ title, body }`. Alerts to the tenant team also hold `recipients`, `{ type: "access", access_id, language }` or `{ type: "email", email, language }`, and a phone alert an access definition or `{ type: "assigned_identity" }`. Collection record alerts are rules that name `collection_id`: `record_created_email`, `record_updated_email`, `record_created_alert_email`. `MessageRuleRefusalCode` lists the codes a save refuses with. Lengths of time are milliseconds (`before`, `after` on the after-visit messages, `at` on the daily overview) or whole days (`after` on the offer reminder, `after_visit` on recalls); `services` is `{ type: "all" }` or `{ type: "ids", booking_service_ids }`. A message with no rule, or a paused one, sends nothing. Reminders, recalls, after-visit messages, record rules, conversation message emails and webhooks may have several rules; every other kind has one per tenant (`409 MESSAGE_RULE.TYPE_TAKEN`). `find({ tenant_id, type?, limit?, cursor? })`, `get`, `update` (it sends the whole `name`, `type` and `status`, and a different type name is refused with `MESSAGE_RULE.TYPE_CHANGED`) and `delete({ tenant_id, id, expected_updated_at })` complete it. A Network tenant's sign-in code, invite and login-change messages are its own `notification.messageRule` records, like any tenant's.
- **Wording, preview and test.** `notification.messageRule.findStarters({ tenant_id })` answers each kind's starter wording as a plain array, with the `allowed_fields` its wording may print and the `list_fields` it may loop over; a wording that prints another field is refused, and a starter is never saved by itself. `preview({ tenant_id, id, language, wording })` renders the saved rule with its type's sample data, as `{ type: "email", language, subject, html, text }` or `{ type: "phone", language, channels }`, each channel `{ type: "viber" | "whats_app" | "sms", text }`; `wording` is `main`, or `code` or `link` for a cart confirmation rule. `test({ tenant_id, message_rule_id, id, language, wording })` sends an email rule's wording, with its sender, to the signed-in member's own sign-in email as a `message_rule_test_email`; a webhook rule's test posts a test event, and a phone rule has none (`409 MESSAGE_RULE.WRONG_TYPE`). `sendBookingReminder({ tenant_id, order_id, order_booking_item_id, message_rule_id })` sends one booking's reminder now and answers `{ type: "sent", outgoing_message_ids }` or `{ type: "skipped", reason }`. `broadcast.find` answers `BroadcastSummary` rows, whose status has no copied `content`, and reads up to 100 broadcasts by `ids` alone; `get` reads the whole record.
- **Suppressions.** `identities.suppression` lists one row per destination and kind: `email_unsubscribe`, `email_block`, `email_hard_bounce`, `email_complaint`, `phone_unsubscribe`, `phone_block` and `phone_opt_out`. Staff record them with `blockEmail`, `recordUnsubscribe` and `blockPhone`, and release them with `unblockEmail`, `recordResubscribe` and `releasePhone`, each with a `reason`. An `email_unsubscribe` row's status is `{ type: "active", cause }`, the cause `client` (with `session_id`), `unsubscribe_link` (with `broadcast_id`) or `manual` (with `reason`), or `{ type: "released", release }`, the release `client` (with `session_id`) or `manual` (with `reason`).
- **Collection cleanup.** `content.collection.getCleanup({ tenant_id, id })` shows a deleting collection's cleanup: `running`, or the record or collection where it stopped with what blocks it.
- **Party and resource units.** The default offering policy `resource_demand: { type: "party" }` reserves one resource unit per paying person. Set `{ type: "fixed", units: 1 }` for one guide covering the whole party. Each selected offering supplies its own policy. The billed quantity stays the party size. A confirmed visit keeps its accepted demand through changes.
- **Bookings.** A booking service has its `length` and `slot_interval` in milliseconds, a `booking_window` (`opens`: `{ type: "any_time" }` or `{ type: "before_start", period }`, and `closes_before_start`), `self_changes`, until when the person may move or cancel it themselves (`{ type: "not_allowed" }` or `{ type: "until_before_start", period }`), every period in milliseconds. A booking resource has no type; its `hours` hold windows `{ tenant_location_id, from, to }`, so one resource works at several branches, its `daily_limits` cap bookings of a service a day (`{ booking_service_id, bookings }`), and its `time_off` lists `{ id, from, to }` spans it takes no bookings in. A booking offering joins a service to the resources it may use (`resources`: `{ type: "record", record_id, parent_key }`, any resource that picked that record or a record under it, where `parent_key` names the `Record` field of the records' collection that holds a record's parents, such as `parents`, or `{ type: "ids", booking_resource_ids }`), its `times` (`{ from, to }` times of day), its branches (`locations`: `all`, `ids` or `elsewhere` with one `tenant_location_id`), its `hours` (`all`, or `only` with its own hours) and its `add_ons` (`{ required, booking_service_id, resources, from }`, a service that must fit entirely within its immediate parent, whose `resources` are `all`, `record` with `record_id` and `parent_key` as above, or `ids`). `bookingService.getAvailability` reads one branch (`tenant_location_id`). `commerce.order.findBookingItems` rows carry the Order's `order_fields`, `source`, `sales_channel_id`, `booking_line_count` and `live_invoice` (or `null`), and the list takes `tenant_location_id` (the line's own branch) and `not_invoiced: true` (attended lines whose Order has no live invoice). `commerce.order.findBookingReminders({ tenant_id, order_id, order_booking_item_id })` answers, for each active reminder rule covering the line's service, `{ message_rule_id, result, sent_at }`, where `result` is `null` until a reminder was made for the line's current start. Staff change a sold line with `commerce.order.updateBookingItem({ tenant_id, order_id, order_booking_item_id, expected_updated_at, update, notify_user, allow_overbook? })`, where `update` is `start`, `length`, `branch`, `offering`, `resource`, `add_on` (an add-on's start and resource) or `add_add_on`, and take one add-on off with `takeOffBookingAddOn({ tenant_id, order_id, order_booking_item_id, booking_id, reduction_id, expected_updated_at, fiscal_device_id? })`, which records the reduction under the supplied `reduction_id`. `allow_overbook: true` books past a full resource; `rescheduleBookingItem` and a staff cart's booking lines take it too. A visit's steps go through `stepBookingItem({ tenant_id, order_id, order_booking_item_id, expected_updated_at, step })`, where `attended` and `no_show` also name the desk's `fiscal_device_id` or `null`. Every booking line call names the line as `order_booking_item_id`. `counts.getReport` reads one branch's bookings with `booking_lines_by_location_status_day`, `bookings_by_location_sales_channel_day` and `booked_minutes_by_location_resource_day`, which take `tenant_location_id`, and one booking resource's lines by outcome with `booking_lines_by_resource_status_day`, which takes `booking_resource_id`; every total, breakdown and series answers its `booking_resource_id` (or `null`). The report also reads `booking_lines_by_resource_day`, `invoices_issued_by_location_day`, `payments_by_method_day`, `payments_by_cashier_day`, `receivables_by_market_due_day` and `sales_by_access_offering_day` by segment, `booking_lines_by_start_hour_day` by the hour a capacity-holding line starts on its branch's clock (`segment` `"0"` to `"23"`, day counts only; a weekday-by-hour view reads one series per hour, at most `limits.counts.report_series` series a report), and `invoiced_value_by_location_day`, `invoiced_value_by_service_day`, `paid_value_by_resource_day`, `paid_value_by_method_day` and `paid_value_by_cashier_day` within one `market_id`.
- **Reads by ids and record pages.** These lists read up to 100 records by `ids`, alone, answering them in the order named with `cursor: null` and leaving out unknown ids and other tenants' ones: `companies.find`, `companies.location.find`, `commerce.subscription.find`, `commerce.promotion.find`, `commerce.promotionCode.find` and `commerce.bookingOffering.find` (which also takes a `limit` with `ids`). `companies.identityAccess.find({ tenant_id, company_id, email })` answers the open invite for that email, and `{ tenant_id, company_id, identity_id }` the user's active or disabled membership, zero or one, from Arky's own records; neither takes `access_id`, `limit` or `cursor`. `companies.find({ tenant_id, tax_registration_country, tax_registration_identifier, limit?, cursor? })`, both together and no other filter (`limit` 1 to 200), pages every company holding exactly that registration, whatever its status; the identifier matches byte for byte as it was typed. Staff subscription rows carry `first_order_id`, `commerce.subscription.find` takes `identity_id`, `company_id`, `company_location_id`, `offering_id`, `access_id`, `target_tenant_id`, `renewal_type` (`never` or `every`) and `status`, and the staff `commerce.order.find` lists the Orders of up to 100 subscriptions with `grant_ids`. Booking definitions have pages read from Arky's own records, each `{ tenant_id, limit?, cursor? }` (`limit` 1 to 100, default 100): `bookingOffering.findAll` (the tenant's offerings, for code that loads them to act on them), `bookingOffering.findByService({ booking_service_id })`, `bookingOffering.findByResource({ booking_resource_id })`, `bookingService.findAll`, `bookingService.findByFieldTarget({ field_target_id })` (the services whose fields name that media, record or product), `bookingResource.findAll` and `bookingResource.findByRecord({ record_id, parent_key })` (the resources that picked that record or a record under it through its `parent_key` field; past 5,000, `409 BOOKING_RESOURCE.TOO_MANY_IN_RECORD`). A page leaves out what the caller may not read, so it can come back short. `content.collection.getByKey({ tenant_id, key })` and `content.record.getByKey({ tenant_id, collection_id, key })` read one record by its key, and `content.collection.findRecords({ tenant_id, id, identity_id?, status?, limit?, cursor? })` pages a collection's records from Arky's own records (`limit` 1 to 100, default 20; see [Collections and records](#collections-and-records)). `content.record.find` takes `status`.
- **Promotion schedules.** `promotion.create` and `update` take a `schedule` that may name only an end, `{ type: "scheduled", starts_at: null, ends_at }`, which starts at the save's own time; a promotion read answers the saved start. A condition is `{ type: "signed_in" }` (a signed-in buyer) or names a list for what it holds: `{ type: "identity", identity_ids }`, `access_offering` with `offering_ids`, `access` with `access_ids`, `company` with `company_ids`, `company_location` with `company_location_ids`, `market` with `market_ids` and `sales_channel` with `sales_channel_ids`.
- **Promotion limits.** Promotions and their codes use `limit: { type: "unlimited" }` or `limit: { type: "limited", max_uses: number }`. Whether a promotion or code has a cap is fixed when it is created; a later edit may change a limited cap's number. A promotion's `buyer_limit` caps its uses per buyer in the same shape, and an edit may change it either way: a signed-in buyer counts as their identity, a guest as the identity that holds the checkout's contact phone or email, or else by that contact phone, or else by that contact email. Reads return `uses`, with uncapped uses appearing after the count queue applies them. Taking or returning a use leaves the promotion and code's `updated_at` unchanged. `PromotionWebhookPayload` and `PromotionCodeWebhookPayload` carry settings, including `limit` and the promotion's `buyer_limit`, without `uses`.

A promotion taken through a code, capped at 1,000 uses in all and one per buyer email:

```typescript
const tenant_id = "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63";
const promotion = await admin.commerce.promotion.create({
  tenant_id,
  id: crypto.randomUUID(),
  key: "welcome-ten",
  fields: [],
  activation: { type: "codes" },
  conditions: [],
  effects: [{ type: "order_percentage", id: crypto.randomUUID(), basis_points: 1000 }],
  stacking: { type: "continue" },
  priority: 0,
  limit: { type: "limited", max_uses: 1000 },
  buyer_limit: { type: "limited", max_uses: 1 },
  schedule: { type: "always" },
  status: { type: "active" },
});
await admin.commerce.promotionCode.create({
  tenant_id,
  id: crypto.randomUUID(),
  promotion_id: promotion.id,
  code: "WELCOME10",
  limit: { type: "unlimited" },
  status: { type: "active" },
});
```

Inventory movement reads report a warehouse unit write-off as `reason: { type: "written_off", reason }`, and a fulfillment's dispatch as `reason: { type: "dispatched" }`, whose fulfillment is the movement's `action_id`. `commerce.inventoryUnit.writeOff` owns that action; manual stock adjustments keep their existing reason types. A written-off unit's `status` names where it was lost, with its ids flat: `{ type: "written_off_at_warehouse", tenant_location_id }`, `{ type: "written_off_on_rental", rental_id, fulfillment_id }` or `{ type: "written_off_at_return", return_id, tenant_location_id }`, each with `reason` and `written_off_at`. `commerce.inventoryUnit.find` filters all three with `status: "written_off"`. `commerce.inventoryItem.find` and `commerce.inventoryUnit.find` read up to 100 records by `ids` (alone, in the order named, `cursor: null`), and `commerce.inventoryLevel.find` and `findStock` take up to 32 stock items as `inventory_item_ids`.

A fulfillment job line has no `quantity` of its own. A product line's count is the units of its `source.order_unit_spans`, and a rental line's source is `{ type: "rental_issue", rental_id, terms_id, quantity }`. The `fulfillment_job.*` webhooks carry the same lines, and the fulfillment unit helpers count the same way. `commerce.fulfillmentJob.findItems` still answers each item's `quantity`. `commerce.fulfillment.find` and `commerce.fulfillmentJob.find` take several Orders as `order_ids`; a job answers its Order's `order_number` (`null` for a rental replacement), and `commerce.return.find` rows carry `order_number` too (`null` for a rental return).

What a delete answers is what Arky answers:
- the record marked `deleting`, for records that clean up after themselves: markets, tenant locations, products, booking services, booking offerings and resources, collections, media and companies. Promotions and promotion codes answer it too, and one that is already gone answers `404`. Variants answer it, or nothing when the variant is already gone;
- `{ deleted: true }`, for inventory items, inventory levels, access offerings and access definitions, and `404` for one that is missing or another tenant's. Inventory items have only `active` and `archived` statuses; their delete removes the item and its empty levels together;
- nothing, for experiments;
- `true` or `false`, for message rules, providers and addresses;
- `{ deleted }`, for every other delete.

## Collections and records

Collections and records have no type: what a collection holds is its `schema`, and who reads a record is the access definitions' choice. `content.collection` makes, finds (`find` with the usual filters), reads (`get`, `getByKey`), updates and deletes collections, and `content.record` makes, finds, reads (`get`, `getByKey`), updates, deletes and prints their records. A field that names a person is an `identity` field, `{ type: "identity", required, on_delete }`, and its value is `{ type: "identity", identity_id }`, the person's id or `null`; a `select_one` field, `{ type: "select_one", required, options }`, holds one option's `key` and a `select_many` field (with `min_selected` and `max_selected`) a list of them, each option `{ key, label }`; in a collection's schema a `booking_service` or `booking_resource` field holds the id of one of the tenant's services or resources. `content.record.import({ tenant_id, collection_id, rows })` makes 1 to 1,000 records at once, each row `{ id, key, fields, schema, status? }`, and answers each row's `outcome` (`created`, `existing` or `failed`) with `rows_total`, `records_created`, `rows_existing` and `rows_failed`.

```typescript
const tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const identity_id = "07b6e8c1-4f39-4a25-89d3-2e6c1b7f0a54";
const charts = await admin.content.collection.create({
  tenant_id,
  id: crypto.randomUUID(),
  key: "charts",
  schema: [{ id: crypto.randomUUID(), key: "patient", label: { en: "Patient" }, type: { type: "identity", required: true, on_delete: { type: "delete_record" } } }],
  fields: [],
});

const chart_id = crypto.randomUUID();
const record = await admin.content.record.create({
  tenant_id,
  collection_id: charts.id,
  id: chart_id,
  key: chart_id,
  fields: [{ id: crypto.randomUUID(), key: "patient", type: { type: "identity", identity_id } }],
  schema: [],
  status: { type: "draft" },
});

const history = await admin.content.collection.findRecords({ tenant_id, id: charts.id, identity_id, limit: 20 });
const found = await admin.content.record.find({
  tenant_id,
  collection_id: charts.id,
  filters: [{ type: "identity", key: "patient", identity_ids: [identity_id] }],
  limit: 50,
});
const printed = await admin.content.record.print({ tenant_id, id: record.id });
console.log(record.access, history.items.length, history.cursor, found.items.length, printed.id);
```

- **Records.** A record has its `key`, its `fields`, its `schema` (see picked records below), a `status` (`active`, `draft`, `scheduled` with `publish_at`, `archived`, `deleting`, `final` with `finalized_at`, or `withdrawn` with `finalized_at` and `withdrawn_at`) and `access`, `read` or `write` for the caller. A `final` or `withdrawn` record's `key` and `fields` no longer change (`409 RECORD.FINAL`, also for a save that doesn't move it), and its user sees a `final` one as an `active` one; `update` with `status: { type: "withdrawn" }` takes it back from its user and `{ type: "final" }` puts it back with its first `finalized_at`. A finished record only moves between the two: back to draft, active, scheduled or archived is refused with `409 RECORD.WRONG_STATUS`, and so is withdrawing a record that isn't `final`; deleting a `final` or `withdrawn` record is refused with `409 RECORD.FINAL`. `create` takes `final` but not `withdrawn` (`400 GENERAL.VALIDATION_FAILED` at `status`; `RecordCreateStatus` leaves it out), and the Server fills in when. `get`, `update` and `delete` name `tenant_id` and `id`; writes also name `expected_updated_at`. `getByKey({ tenant_id, collection_id, key })` reads one by its key.
- **Keys.** Every record has a `key`, a string that the create and each import row name and Arky never makes up: 1 to 255 lowercase letters, digits, `_` and `-`, so an id is a key and an email is not. It is unique in its collection (`409 RECORD.KEY_TAKEN`): a collection that keeps a value unique puts it in the key, and a key built from fields is the app's to keep in step with them. With nothing better, a record's key is its own id. `update` takes a new `key`, or keeps the key when it is left out.
- **Picked records.** Products, booking services, booking resources, people, conversations, layout elements and Standard tenants pick records, such as a shop's sections or a clinic's specialties, in their `records`. A record's `schema` is the form a pick fills in: each pick is `{ record_id, fields }`, and its `fields` answer that schema by `key` and type, with option keys that exist. A record with an empty `schema` is a plain label, picked with `fields: []`. A holder picks a record at most once, an `active` one of its own tenant or of the Network tenant above it; a save that leaves out `records` keeps the picks, and a new pick of a record being deleted is refused with `409 REFERENCE.DELETING`. A `schema` holds no field that points at a person, record, product, booking service or booking resource, and a schema field whose `key` an access definition condition or an agent verification names can't be removed or retyped. A record's parents are ordinary `record` fields of its collection's schema, such as `parents`, so a parent can't be deleted while a child names it. Lists filter on the answers: `record_query` on products, booking services and booking resources, and `records` in the catalog search, each `{ record_id, query }`. A visitor reads a picked record as any record, through the tenant's default grants open to everyone whose access definitions read its collection.
- **One collection's records.** `content.collection.findRecords({ tenant_id, id, identity_id?, status?, limit?, cursor? })` reads a collection's records from Arky's own records, newest first, so a screen shows a save at once: all of them, one `status` (`final` and `withdrawn` among them, as in `content.record.find`), or the records whose `identity` fields name `identity_id` in every status. A status with a user is refused with `400 GENERAL.VALIDATION_FAILED`, and the params type takes one or the other. It takes no text and no filters, and a page can come back short for records the caller's filters leave out. Text search, field filters (`{ type: "identity", key, identity_ids }` among them) and sorting are `content.record.find`, which needs `collection_id` unless it reads up to 100 `ids`.
- **When a person goes.** Erasing or deleting an identity runs each `identity` field's `on_delete` on every record naming them: `{ type: "delete_record" }` deletes the record, `{ type: "clear" }` empties the field. A required `identity` field takes `delete_record`: a schema with a required `clear` is refused with `400 GENERAL.VALIDATION_FAILED`. A merge moves the records to the person kept.
- **Printing.** `content.record.print({ tenant_id, id })` answers the record, like `get`, and writes one `{ type: "record_printed", collection_id, record_id, identity_ids }` audit row; a refused print writes a `refused` row.
- **Permissions.** `{ type: "collections", action, filters }` opens collections and their records: `[]` every collection, also later ones; `{ type: "in_collections", collection_ids }` or `{ type: "in_collection_keys", keys }` those collections; and beside it filters on the records' fields by key, `text`, `number`, `boolean`, `own` (an `identity` field naming the caller itself) and `identity` with a person filter (`ids`, `with_access`, `booked_on_resources`, `booked_on_services`, `booked_at_locations`, `in_companies`, `in_records` and the rest of `PermissionIdentityFilter`), read on the person an `identity` field names. Every filter must hold. A collection is made and deleted with an area-wide write, and its own record and schema change with an area-wide write or one whose list only names it. The owner and `admin` reach every record and every Private file; an API token reads what its identity's access definitions reach, with nothing held back.
- **Files.** A record's files are Private media it names. `content.record.fileLink({ tenant_id, id, media_id, variant })` answers `{ url, expires_at }` for one of them, valid for five minutes, with the record's read reach, and writes a `record_file_read` row naming the file. A person's profile may hold Private files too: `identities.getFile({ tenant_id, identity_id, media_id, variant })` reads one for staff who read the person, and the person reads their own with the client `identity.getFile({ media_id, variant })`. A media record's `type` is `public` or `private`; media search lists Public files only, and a Private file is never read by id.
- **Audit log.** `tenant.auditLog.find({ tenant_id, limit?, cursor? })` reads the tenant's audit log, newest first; add `identity_id` for one person's actions, or `subject_type` with `subject_id` for one record's history (such as `{ subject_type: "record", subject_id }`). Each row has its `actor`, a `type` such as `{ type: "record_printed", collection_id, record_id, identity_ids }`, a `result` of `allowed` or `refused`, `ip`, the client address of the staff member's or user's request that wrote it (`null` for the agent's rows and rows written outside a request), and `at`. Only `admin` reads it. The listen and write calls write `transcription_started` and `text_written` with the `identity_ids` the caller named, inboxes `inbox_created`, `inbox_updated` and `inbox_deleted` with `inbox_id`, and agents `agent_created`, `agent_updated` and `agent_deleted` with `agent_id`. Record rows (`record_created`, `record_updated`, `record_finalized`, `record_withdrawn`, `record_shared`, `record_deleted`, `record_printed` and `record_file_read` with its `media_id`) carry `identity_ids`, every person the record names. A person's channels write `identity_channel_added` and `identity_channel_removed`, suspension/erasure write `identity_suspended`, `identity_unsuspended` and `identity_erased`, API tokens write `api_token_created`, `api_token_revoked` and `api_token_deleted`, and a delegate given or taken writes `identity_delegate_granted` or `identity_delegate_revoked` with the `delegate_identity_id` and `grant_id`. Rows about a conversation and its messages carry `identity_id`. Staff reads of a thread's messages write `conversation_message_list_read` and attachment links `conversation_message_file_read`; the patient export writes `identity_exported`.
- **Patient export.** `identities.export({ tenant_id, id })` answers one person's data in one JSON answer: `identity`, the identity with its channels, `company_identity_access`, `booking_lines`, `records` (each with five-minute `files` links), `conversations` (each with its `messages`, its `attachments`, each `{ conversation_message_id, media_id, link }`, and its call `recordings`), `cut` and `exported_at`. It needs an `identities` permission covering the person; each part follows its own permission, and `cut` names each part the caller's permissions or the configured size cut (`{ part, reason: "grant" | "size" }`), so a partial export never passes for a whole one. Each export writes one `identity_exported` row. Every signed-in identity exports its own data in the same shape from `/v1/identities/me/export`: `me.export()` on the Admin client and `identity.exportMe()` on the storefront client, each part holding what its own permissions read.

## Network tenants and tenant plans

A tenant's `type` says what it is: `{ type: "isolated_network", identity_id, status, domains }` or `{ type: "shared_network", identity_id, status, domains }` for a Network tenant, `{ type: "standard", network_tenant_id, identity_id, status, domains, records, seller, invoicing, fulfillment }` for a Standard tenant of a Network tenant, `records` being the Network tenant's records it picked, or `{ type: "standard_test", network_tenant_id, standard_tenant_id, status, seller, invoicing, fulfillment }` for a test tenant of a Standard tenant. A Network tenant's people sign in at it, and they reach its Standard tenants while access definitions hold `standard_tenant_access_grants` / `parent_access_grants` ([Signing in at the Network tenant](#signing-in-at-the-network-tenant)). Its access plans grant `tenant_features` to Standard tenants. Its provider logins serve those tenants as parent logins.

- **Opening a Network tenant.** A platform Admin opens one with `networkTenant.create({ id, type, key, timezone, languages, location_id, location_address, market, sales_channel, owner, resend })` and lists them with `networkTenant.find({ limit?, cursor? })`. `owner` is `{ type: "email", email, language }` or `{ type: "phone", number, language }`. `resend` is `{ id, api_key, webhook_secret, sender_provider_id, from_address, from_name, sign_in_rule_id }`: it connects the tenant's first Resend login, makes `from_address` its sending address and makes its active `identity_code_email` rule, so the invited owner can sign in; the three ids are new and distinct. A taken key answers `409 TENANT.KEY_TAKEN`, and a closed tenant's id `409 TENANT.ID_RETIRED`.
- **Opening a Standard tenant.** A signed-in person opens one with `tenant.create({ id, key, timezone, languages, location_id, location_address, market, sales_channel, type })`, where `type` is `{ type: "standard", network_tenant_id, owner, initial_plan? }` and `owner` is `{ type: "caller" }`, `{ type: "email", email, language }` or `{ type: "phone", number, language }`. The optional `initial_plan` names an active network plan with `{ offering_id, plan_id }`. Staff can assign one. Self-service signup also includes `sale: { sales_channel_id, price_id }` for a free one-time price the caller can buy. Without an initial selection, the store starts with no plan. A Standard tenant without an active plan answers `402 TENANT.SUBSCRIPTION_REQUIRED` on the work a plan gates. A tenant has no main location: its creation names the id and address of its first location, keyed `default`.
- **The Standard tenants.** The Network tenant's staff holding `standard_tenants`, and platform Admins, read them: `tenant.standardTenants.find({ tenant_id, month?, limit?, cursor? })`, `get({ tenant_id, standard_tenant_id, month? })` and `search({ tenant_id, query?, city?, status?, limit?, cursor?, sort_direction? })`, which finds them by key, the exact city of any of their active locations and status (`active`, `suspended`, `wiping`, `wiping_suspended` or `deleting`; `limit` 50 and `sort_direction` `asc` unless named). In place of `sort_direction` it takes `sort_field`, one of the usage metrics, with the `month` it is for (`"YYYY-MM"`), and lists the tenants that used most first. Each answers the tenant with `owner_email`, `city`, `counts` (`{ members, users }`), `plan_grant`, its active plan or `null`, and `usage`, one month's use of the Network tenant's logins (`month`, `ai_spend_nanodollars`, `transcriptions`, `call_seconds`, `sms`, `viber_messages`, `whatsapp_messages`, `emails`), the named month or each tenant's current one. Staff holding `usage_billing` read up to 100 of them by login with `getUsage({ tenant_id, month, ids })`, each number `{ own, parent }`, where `parent` counts the use on the Network tenant's logins. `tenant.suspend` and `resume` work on a Standard tenant only, for those staff with a verified PIN; a Network tenant answers `409 TENANT.NETWORK_TENANT`.
- **Plans.** A Network tenant publishes a plan by linking an offering to access with the store's `tenant_features` limits. The accepted terms freeze those limits. A store buys one with an ordinary client cart at the Network tenant, its subscription line naming `target: { type: "tenant", target_tenant_id }`, and pays and renews it as ordinary Orders; switching the subscription changes the plan and cancelling it ends it. A store holds at most one plan at a time: a plan line is refused while the store's plan is a bought one, which its buyer switches or ends instead (`CART.TENANT_PLAN_SUBSCRIBED`), and while another plan purchase for the store waits to start (`CART.TENANT_PLAN_WAITING`). `commerce.subscription.find({ tenant_id, target_tenant_id })` lists a store's plan subscriptions at the Network tenant. `tenant.plan.get({ tenant_id })` answers the store's active plan, `{ grant_id, access_id, end, features }`, or `null` for a Network tenant and a Standard tenant without one; a test tenant reads its live tenant's.
- **Limits.** A plan's `features` hold every limit as `{ type: "unlimited" }` or `{ type: "max", count }`: the current-number `FeatureType`s, the `MonthFeatureType`s `ai_spend_nanodollars_month`, `transcriptions_month`, `call_seconds_month`, `sms_month`, `viber_messages_month`, `whatsapp_messages_month` and `emails_month`, and `phone_messages_day`. A month limit is checked against the month's count so far on the parent's logins; a tenant's own logins have no month limit. A use on a parent login once the month's count reaches the limit is refused with `409 TENANT.MONTH_LIMIT_EXCEEDED`, and a limit of `{ type: "max", count: 0 }` keeps the tenant off the parent's login for that use with `409 TENANT.PARENT_LOGIN_NOT_IN_PLAN`. `tenant.usage.get({ tenant_id })` lists each feature with its count so far and its `allowance`: `{ type: "limited", limit }`, `{ type: "unlimited" }`, which is every item of a Network tenant, or `{ type: "none" }`, every item while a Standard tenant holds no active plan.
- **Parent logins.** A Network tenant's logins are its own tenant providers, which its owner connects like any tenant's (`tenant.provider`). Its Standard tenants use them as parent logins, which `tenant.provider.findParentLogins({ tenant_id })` lists: its Twilio, WhatsApp, Viber, ElevenLabs, Anthropic, push and Turnstile logins, and a Resend login whose `standard_addresses` is `{ type: "domain", domain }`. The owner offers a Resend login's domain to the Standard tenants with `tenant.provider.setResendStandardAddresses({ tenant_id, id, expected_updated_at, standard_addresses })`; a Standard tenant lists the domains it may use with `notification.emailAddress.findParentDomains({ tenant_id })` and makes an address there with `create({ tenant_id, id, email, provider_id })`, naming the parent's login. A test tenant uses only the ElevenLabs and Anthropic logins of the Network tenant above it. Every login posts to its own tenant's provider routes, and a post about a Standard tenant's send through its parent's login is filed under the Standard tenant, with the parent's `provider_id`.

```typescript
const network_tenant_id = "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60";
const initial_plan = {
  offering_id: "175aa576-0512-4793-948f-815ca42530fe",
  plan_id: "93ac1e72-8b40-42d5-a617-c49f02b8653e",
  sale: {
    sales_channel_id: "4414b2f3-6a64-4752-87f7-a7d00437714c",
    price_id: "1bba32fd-d3bb-452f-8cf8-bfe737c716c3",
  },
};
const tenant = await admin.tenant.create({
  id: crypto.randomUUID(),
  type: { type: "standard", network_tenant_id, owner: { type: "caller" }, initial_plan },
  key: "my-shop",
  timezone: "Europe/Sarajevo",
  languages: ["en"],
  location_id: crypto.randomUUID(),
  location_address: { country: "BA" },
  market: { id: crypto.randomUUID(), key: "eu", currency: "eur", tax_mode: "inclusive" },
  sales_channel: { id: crypto.randomUUID(), key: "web" },
});
```

## API tokens

A script, CI job or agent works through an API token, passed as `createAdmin({ apiUrl, apiToken })`. It acts as the identity that made it, with that identity's current access definitions, and history records it as the actor `{ type: "api_token", identity_id, api_token_id }`. A token client has no session and reports no `onAuthStateChanged` callbacks.

A signed-in identity makes its own:

```typescript
const network_tenant_id = "3b7e9d21-6c45-4f08-a1d3-9e2c5b7f4a16";
const standard_tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const made = await admin.me.token.create({
  id: crypto.randomUUID(),
  tenant_id: network_tenant_id,
  name: "CI",
  standard_tenants: { type: "ids", tenant_ids: [standard_tenant_id] },
  expiry: { type: "never" },
});
if (made.type === "secret_created") console.log(made.token.token_hint, made.value.length);
```

- **Shown once.** `secret_created` carries the token and its `value`; Arky keeps only its hash, so the value can't be read again. The same create again under the same `id` answers `existing` with the token and no value, and the same `id` with anything else changed answers `409 GENERAL.CONFLICT`. `expiry` is required: `{ type: "never" }`, or `{ type: "at", expires_at }` with a time later than now.
- **Where it works.** Each token belongs to its creator's tenant (`tenant_id`) and sets `standard_tenants`: `{ type: "none" }` (the tenant and its test tenants), or on a Network tenant `{ type: "all" }` (every Standard tenant of it and their test tenants) or `{ type: "ids", tenant_ids }` (only those Standard tenants and their test tenants, not the Network tenant). Any other scope answers `409 API_TOKEN.SCOPE`, and its identity's current access still applies to every request.
- **Listing, revoking, deleting.** `me.token.find({ limit?, cursor? })` lists the identity's tokens newest first, each with its `token_hint` and never the value. `revoke({ id, expected_updated_at })` takes effect at once and answers the revoked token; revoking it again answers `409 API_TOKEN.REVOKED`. `delete({ id, expected_updated_at })` removes a revoked token and answers `{ deleted: true }`; an active one answers `409 API_TOKEN.ACTIVE`. No call edits a token: rotate by making a new one, deploying it, then revoking the old one. An identity holds at most the configured number of tokens, revoked ones included until they are deleted (`409 API_TOKEN.LIMIT`).

## Test tenants

A test tenant belongs to a Standard tenant through `type: { type: "standard_test", standard_tenant_id }`, naming the Standard tenant. It inherits the live tenant's owner and plan access, and holds its own access definitions and subscriptions. Its payments and emails use test providers, and the live plan's `test_tenants` limit bounds how many children it holds; children being deleted still count until removal finishes.

Use the live tenant owner's session or an API token that reaches that live tenant. `tenant.testTenants.find({ tenant_id: live_tenant_id })` lists its children. `tenant.testTenants.findByLiveTenants({ live_tenant_ids, limit?, cursor? })` reads the children of up to 100 distinct live tenants in one page, in the order the live tenants are named; group them by `type.standard_tenant_id`, and follow `cursor` with the same list in the same order (another list or order answers `400` on `cursor`). Each named tenant must be one whose children the caller may read, or the whole read is refused with that tenant's answer. `tenant.find({ query?, type?, status?, limit?, cursor?, sort_field?, sort_direction? })` filters by `type` (`isolated_network`, `shared_network`, `standard` or `standard_test`) and `status` (`active`, `suspended`, `wiping`, `wiping_suspended` or `deleting`); a cursor belongs to the filters it was made with, and a page filtered from the caller's own identity access can come back short and still carry a cursor. A test tenant cannot choose its own plan. `tenant.wipe({ id, expected_updated_at, confirmation })` clears a tenant's business data while keeping its settings, team, connections and plan; the tenant refuses ordinary use while its status is `wiping`.

The tenant's type decides which providers it may connect:

| Tenant | Card payments | Email |
|---|---|---|
| `isolated_network`, `shared_network`, `standard` | `stripe` with live keys, `monri` in `live` | `resend` |
| `standard_test` | `arky_stripe`, `arky_monri`, `stripe` with test keys, `monri` in `test` | `arky_resend` |

Phone messages, push and collection challenges split the same way: a test tenant sends WhatsApp and Viber messages only through `arky_whats_app` and `arky_viber`, and only a test tenant connects `arky_push` and `arky_turnstile`. A test tenant's access definitions may name only its own Turnstile login, never its Network tenant's.

Making a tenant sets up no providers, for either type. A test tenant's setup script connects them with keyless calls, and nothing picks a provider for you:

```typescript
const live_tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const tenant = await admin.tenant.create({
  id: crypto.randomUUID(),
  type: { type: "standard_test", standard_tenant_id: live_tenant_id },
  key: "my-shop-test",
  timezone: "Europe/Sarajevo",
  languages: ["en"],
  location_id: crypto.randomUUID(),
  location_address: { country: "BA" },
  market: { id: crypto.randomUUID(), key: "eu", currency: "eur", tax_mode: "inclusive" },
  sales_channel: { id: crypto.randomUUID(), key: "web" },
});

const login = await admin.tenant.provider.connectArkyStripe({
  tenant_id: tenant.id,
  id: crypto.randomUUID(),
});

await admin.tenant.paymentOption.createArkyStripe({
  tenant_id: tenant.id,
  provider_id: login.id,
  id: crypto.randomUUID(),
  key: "card",
  fields: [],
  status: "active",
  saved_card_terms: { en: "Save this card for the renewals you agree to." },
});

await admin.tenant.provider.connectArkyResend({
  tenant_id: tenant.id,
  id: crypto.randomUUID(),
  domains: ["shop.example.com"],
});
```

`tenant.provider.connectArkyMonri` and `tenant.paymentOption.createArkyMonri` take the same fields as their ArkyStripe calls. A client still reads `stripe` or `monri` as the option's `type`; `arky_stripe` and `arky_monri` show only on Admin's `PaymentOption`. To finish with a test tenant, call `tenant.requestDeletion`, as for any tenant. The owner's API token can close or wipe live and test tenants within its reach. Each call still needs the exact name in `confirmation` and the current `expected_updated_at`.

**Paying in a browser.** On a simulated value `mountCheckoutAction` and `mountPaymentMethodSetup` load no provider script and work on a plain `http` page. They mount a small panel in the page's own words, `simulator_texts: { title, description, complete, decline, expire, cancel }`, which the mount requires (`ArkyError` `not_ready` without them), with a button per outcome, each marked `data-arky-simulator-outcome`:

- **Stripe checkout:** `complete`, `decline` and `expire`. A click plays that outcome and then runs `onComplete`, and the mount has `type: "simulator"`. A decline leaves the page open for another try.
- **Monri:** `complete` and `decline`. A click picks the outcome, and the mount's `confirm(details)` sends it, `complete` until another is picked.
- **Card setup:** `complete`, `decline` and `cancel`. A click picks the outcome, and `confirm` sends it and throws `ArkyError` `declined` for a decline.

A site that wants its own controls checks `isSimulatedPayment` and calls `simulatePayment`. It posts to the address the answer names, with no credentials, and throws a `TypeError` before sending anything for a value that runs on the real provider:

```typescript
import { isSimulatedPayment, simulatePayment } from "arky-sdk/client";

const { placed } = arky.commerce.checkoutFlow({ buyer: { type: "identity" } }).state.get();
if (placed && placed.payment_action.type === "stripe_embedded_checkout" && isSimulatedPayment(placed.payment_action)) {
  await simulatePayment({ simulation: { type: "stripe_checkout", action: placed.payment_action, outcome: "decline" } });
}
```

Anything but a confirmed answer throws `ArkyError` `not_confirmed`, and repeating an outcome is safe.

A checkout answer whose payment action is `stripe_card_confirmation`, a saved card the buyer confirms with the bank, with simulator `runs_on` uses `simulatePayment({ simulation: { type: "stripe_payment_intent", action, outcome: "complete" } })`, which also sends its card (`stripe_payment_method_id`). Its offered outcomes are `complete` and `decline`.

**Driving a test tenant through the API.** These need `Admin`, and each refuses a live tenant with `SIMULATOR.LIVE_TENANT`:

```typescript
const tenant_id = "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63";
const payment_id = "f17c0b95-2e4d-4a83-9b6c-31d5e8a70f24";

await admin.tenant.simulator.payments.pay({ tenant_id, payment_id });

const emails = await admin.tenant.simulator.emails.find({ tenant_id, to: "buyer@example.com", limit: 10 });
console.log(emails.items[0]?.subject, emails.items[0]?.text);

const sms = await admin.tenant.simulator.sms.find({ tenant_id, to: "+38761000001", limit: 10 });
console.log(sms.items[0]?.body);

await admin.tenant.simulator.plannedOutcomes.create({
  tenant_id,
  id: crypto.randomUUID(),
  provider: "resend",
  operation: "send_email",
  matching: { type: "to", address: "buyer@example.com" },
  outcome: { type: "rate_limited", retry_after_seconds: 2 },
});
```

- **Payments.** `pay`, `decline` and `expire` take `{ tenant_id, payment_id }` and answer once Arky has received the simulated event. A Monri payment has no `expire` (`SIMULATOR.OUTCOME_NOT_OFFERED`), repeating an outcome answers the same, and another outcome on a finished payment is refused (`SIMULATOR.PAYMENT_FINISHED`).
- **Emails.** `emails.find` reads everything the tenant's simulated Resend account was given, newest first and sign-in codes included. A tenant with no `arky_resend` connection reads an empty page.
- **SMS.** `sms.find({ tenant_id, to?, limit?, cursor? })` reads the SMS the tenant's simulated Twilio account was given, as `{ id, from, to, body, status, error_code, created_at }`, newest first and sign-in codes included; `to` is one number in E.164 form. A tenant with no `arky_twilio` connection reads an empty page.
- **Calls.** `calls.start({ tenant_id, to, from })` rings one of the tenant's simulated phone lines, `from` a caller's number or `null` for a withheld one, and `calls.get({ tenant_id, call_sid })` reads it again; both answer `{ id, from, to, status, audio, created_at }`. `audio` is `{ type: "stream", url, parameters }` while the call waits at the assistant, and `{ type: "none" }` otherwise. A page can stand in for the phone: open a WebSocket to `url`, speak Twilio's media-stream messages on it with `parameters` as the start message's `customParameters`, send the microphone and play what comes back. That is how a test tenant whose phone assistant runs on a real ElevenLabs login is talked to; the twin's address carries no sound. `calls.setStatus` reports the call's status as Twilio would, and `calls.findConversations`, `calls.simulateTurn` and `calls.finishConversation` play the assistant's side on the twin. A conversation names the `voice_id` and `max_duration_seconds` its registration named (or `null`); `simulateTurn` sends `{ message, abort_after_chunks? }` to advance one turn.
- **Planned outcomes.** `plannedOutcomes.create` makes the next matching call of one operation fail or wait, once. `matching` is `{ type: "any" }`, `{ type: "to", address }` for `send_email`, or `{ type: "payment", payment_id }`. `outcome` is `refused`, `rate_limited`, `unavailable`, `lost_response`, `delayed`, `declined`, `missing_link`, `expired_link`, or, for `send_email` only, `daily_quota_exceeded` or `monthly_quota_exceeded`, which answer Resend's `429` with that name and send nothing. The Anthropic twin (`provider: "anthropic"`) plans `create_message`, and the ElevenLabs twin also `create_single_use_token`, the listen call's token. `plannedOutcomes.find` lists the plans not used yet, and `plannedOutcomes.remove` answers `{ deleted }`.

Nothing moves the clock, so month ends and expiry dates can't be reached ahead of their date.

**Going live.** Run the setup script against the parent live tenant with live provider keys. Test data stays in its test tenant. The site's environment supplies the live tenant ID and sales-channel ID; its client code stays the same.

## React

`arky-sdk/react` turns the Admin or client instance into [TanStack Query](https://tanstack.com/query) options: a page reads with `useQuery` and writes with `useMutation`. It needs `react` 19 and `@tanstack/react-query` 5, both optional peer dependencies; no other entry of the SDK loads React.

```typescript
import { QueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { createArkyReact } from "arky-sdk/react";
import type { AdminClient } from "arky-sdk/admin";

export const { ArkyProvider, useArky } = createArkyReact<AdminClient>();
export const queryClient = new QueryClient();

export function useUserPage(tenant_id: string, id: string) {
  const arky = useArky();
  const user = useQuery(arky.identities.get.query({ tenant_id, id }));
  const suppressions = useQuery(arky.identities.suppression.find.query({ tenant_id }, { staleTime: 30_000 }));
  const save = useMutation(arky.identities.update.mutation({ invalidates: [arky.commerce.order.key()] }));
  return { user, suppressions, save };
}
```

Render `<ArkyProvider client={admin} queryClient={queryClient}>` once around the app, in client code (a `"use client"` module in Next.js); it also provides the `QueryClient` to TanStack. `useArky()` answers a tree that mirrors the client, built once by a plain walk over its methods:

- **Reads** are the `get…` and `find…` methods, plus the ones `ARKY_METHOD_TYPES` names because their verb doesn't say it: the quotes, previews and subscription switch reviews Arky takes as a POST, the Stripe and Resend setup checks, `pendingPayment`, `identities.export`, `me.export`, `identity.exportMe` and `identities.previewImport`, file links, downloads, `content.load` and `loadRecords`, `order.fromLink` and `retainedToken`, `pendingCheckout`, and `network.tenants.search`, `network.bookingResources.search`, `network.bookingServices.search` and `tenant.standardTenants.search`. Each has `query(params, options?)`, the query options with their `queryKey` and `queryFn` and any `useQuery` option you add, and `key(params, request?)`.
- **Writes** are every other method, the tax registration reviews and `media.speak` included. Each has `mutation(options?)`: the mutation options, with any `useMutation` option you add, an `invalidates` list of more keys and the call's `request` options.
- **Keys** are `["arky", ...group path, method, params]`, such as `["arky", "identities", "find", { tenant_id }]`. A client read adds the `order_token` it is given and the language and market it runs under, the call's own or else the client's, after the params, because they change the answer: `["arky", "commerce", "order", "get", { id }, { order_token, locale: "en", market: "eu" }]`. So after `setContext` a read under the new language or market is a new query, and a cached answer in the old language is never shown under the new one. Every group's `key()` is its prefix, `arky.key()` is `["arky"]`, and a read's `key(params, request?)` carries its data type, so `queryClient.setQueryData(arky.identities.get.key(params), update)` is typed.
- **Invalidation.** A write that succeeds invalidates its own group's prefix and each key in `invalidates`, then runs your `onSuccess`. `identities.update` invalidates every identities read, nested groups included, `identities.suppression.blockEmail` only the suppressions, and a write on the client itself, such as `logout`, every Arky query.
- **Request options.** A call's request options go in `request`: `query(params, { request: { order_token } })` for a read, and `mutation({ request: { order_token } })` for a write, which sends the same `request` with every call of that mutation. A read adds TanStack's abort signal to them, so its `request` takes no `signal`. Only `order_token`, `locale` and `market` join the key; `headers`, `onSuccess` and `onError` don't. A method without params, such as `me.getMe()` (`ARKY_METHODS_WITHOUT_PARAMS` lists them), takes the request options as its only argument, abort signal included. The Admin hooks' `request` is the Admin client's `AdminRequestOptions`, so it has no `locale`, `market` or `order_token`.
- Getters such as `session`, `actAs` and `isAuthenticated` stay on the client. While the client acts for someone, every read's key also names that identity as `act_as`, so an answer read for one identity is never shown for another. `useArky()` outside an `ArkyProvider` throws a `TypeError`.

## Utilities

`arky-sdk/client` exports the helpers a client app uses. Each one that shows text takes the locale explicitly.

- **Fields:** `findField(record, key)`, `getFieldTextValue(field, locale)`, `getFieldValue(record, key)`, `getFieldContentValue(record, key, locale)`, `getFieldValues(record, key)`, `formatFieldValue(field, locale)`, `selectLocalizedText(value, locale)`, `getImageUrl(media, size)`, and `collectFieldReferences(fields)`, which answers `{ media_ids, record_ids, product_ids }`.
- **Money:** `formatPrice(price, locale)`, `formatMoney(money, locale)`, `formatMinor(amount, currency, locale)`, `getPriceAmount`, `getCurrencySymbol`, `getCurrencyName`, `getCurrencyMinorUnits`, `convertToMajor`, `convertToMinor` and `CURRENCY_MINOR_UNITS`. Money is integer minor units with a `Currency`.
- **Time:** moments are epoch milliseconds (`epochMilliseconds`, `epochMillisecondsNow`, `epochMillisecondsFromDate`, `epochMillisecondsToDate`); days are `"YYYY-MM-DD"`.
- **Paging:** `readAllPages(read)` and `paginate(read)` refuse a cursor that doesn't advance and stop after `max_pages` (1,000 unless you say otherwise).
- **Payments:** `paymentOutcome`, `latestPayment` and `paymentAmounts`; `mountCheckoutAction` and `mountPaymentMethodSetup`.
- **Addresses:** `missingShippingFields(address)` names the fields a shipping address still misses, in the order Arky checks them, with `COUNTRIES_WITHOUT_POSTAL_CODES` and `COUNTRIES_WITH_SHIPPING_STATES` (from `arky-sdk/utils`). Arky saves an address or contact phone only in E.164 form and an email only as a valid address, and refuses anything else with `400 GENERAL.VALIDATION_FAILED` on that field (for example `billing_address.phone`). `toE164(country, input)` (from `arky-sdk/client` or `arky-sdk/utils`) turns a number typed for an address in `country` into E.164, or answers why it can't: `empty`, `invalid_characters`, `unknown_country` (write it with `+` and the country code), `national_prefix_missing` (with the prefix, such as `0`) or `invalid_number`.
- **Lines:** `cartProductItems(cart)`, `cartBookingItems`, `cartSubscriptionItems`, `orderProductItems(order)`, `orderBookingItems`, `orderSubscriptionItems`, `orderRentalItems` and `orderLineItemsOfType(order, type)` pick the lines of one type.
- **Ids:** `requireId`, `isCanonicalId`, `createOrderToken` and `isOrderToken`.
- **Provider simulator.** `isSimulatedPayment(value)` says a checkout action or a card setup runs on Arky's provider simulator. `simulatePayment({ simulation }, { signal? })` plays a checkout, card-setup or tenant-payment outcome ([Test tenants](#test-tenants)).

`arky-sdk/utils` has the same helpers, without the payment mounts, the simulator, the line pickers and `CURRENCY_MINOR_UNITS`, plus a few for apps and back offices:
- key checks: `isValidKey`, `validateKey` and `toKey`; currencies: `isCurrency` and `SUPPORTED_TENANT_CURRENCIES`;
- requests an app makes retry-safe itself: `getOrCreateDurableRequest`, `readDurableRequest`, `durableRequestPayload`, `clearDurableRequest` and `withDurableRequestLock`;
- `pollScheduledResult(first, read, isPending, signal?)`, which reads again until work Arky runs later is done and throws `ScheduledResultTimeoutError` after 20 seconds;
- the Admin fulfillment unit helpers and tenant permission checks;
- `copyPriceRef(price)`, which copies the `{ price_id }` a cart line names out of a price answer.

## Releasing

SDK packages are released by tagging the protected `master` commit with `v<package.json version>`. The `Publish SDK` workflow runs the tests and publishes with npm provenance. Version bumps are patch-only.
