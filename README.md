# arky-sdk

Official TypeScript SDK for [Arky](https://arky.io). It gives a storefront everything it needs (products, carts, checkout with Stripe or Monri, sign-in, forms, bookings, orders, content), plus the Admin client for staff tools and scripts.

## Install

```bash
npm install --save-exact arky-sdk@<version>
```

Pin the exact version, so the Server, Admin and storefronts move together.

## Start here

| You are building | Call | Import from |
|---|---|---|
| A website or web app | `initialize({ tenantId, salesChannelId }, options)`: the client plus reactive atoms, a cart store per buyer, package and market, a headless checkout and a booking calendar | `arky-sdk/storefront` |
| Server code, or your own state layer | `createStorefront({ tenantId, salesChannelId }, options)`: the plain storefront client, the same calls without atoms | `arky-sdk/storefront` |
| Staff tools, scripts, back offices | `createAdmin({ apiUrl, apiToken? })` | `arky-sdk/admin` |
| A React app | `createArkyReact<AdminClient>()` or `createArkyReact<StorefrontClient>()`: TanStack Query options and keys for every call of that client ([React](#react)) | `arky-sdk/react` |

`arky-sdk/storefront` exports everything a storefront needs: both clients, the helpers (prices, blocks, images, paging, payments, forms), the error classes and every type. `arky-sdk/utils` holds the helpers on their own, and `arky-sdk/types` the types with the error classes and constants.

## How every call works

- **One params object, then request options.** A call takes one object of Arky's own fields, then optional request options: `signal`, `headers`, `onSuccess`, `onError`, and on the storefront `locale`, `market` and `order_token` for that one request. Each client has its own type for them: the Admin client takes `AdminRequestOptions`, without `locale`, `market` and `order_token`, and the storefront `StorefrontRequestOptions`. A call with nothing to send, such as `user.getMe()`, takes only the options. Admin calls that act on a tenant name its `tenant_id`.
- **One verb per kind of action.** `find…` reads a list. `get…` reads one record or view: `get({ id })`, `get({ slug })` where a record has slugs, `getByKey({ key })`, and for an entry `getByKey({ collection_id, key })` and `getBySlug({ collection_id, slug })`. Records change through `create`, `update` and `delete`. A cart or a checkout changes through `add…`, `remove…`, `set…` (replace a value) and `select…` (pick one of the offered choices). Business actions keep their own names: `quote`, `shipTo`, `checkout`, `place`, `submit`, `cancel`, `pause`, `requestCode`, `verify`.
- **One casing rule.** Arky's data is snake_case: params, answers, atoms and the helpers' results. The SDK's own setup options and callbacks are camelCase: `apiUrl`, `createId`, `onComplete`.
- **Every list answers a page.** `{ items, cursor }`, with `cursor: null` on the last page. Pass the cursor back to read the next page, or let `readAllPages(read)` collect them and `paginate(read)` walk them. A missing record is an `ArkyApiError` with status 404 and its record's own code, such as `PRODUCT.NOT_FOUND` (see [Errors](#errors)).
- **The app picks every id.** A create takes the record's `id`, a canonical UUID v4 the app makes once per user action and sends again on every retry. The same request under the same id answers the stored record; a different request under it is refused (409). The SDK never makes an id up: storefront calls that leave the `id` out take it from your `createId` factory.
- **Changes carry the version they read.** Updates and actions send `expected_updated_at` (the `updated_at` you read); a stale one is refused with 409. The cart store sends it for you. Stock actions and two conversation actions name what they read instead. A stock action names the stock level (its id, or `expected_level_id` on a movement or a unit receipt) and its `action_id` (a unit receipt names its new unit's `id`), and an adjustment names the count it corrects in `expected_count` (the level's `on_hand`, or its `unavailable` with `from_set_aside`). Assigning a conversation names the assignee you read (`expected_assigned_identity_id`), and changing its reply email the selection you read (`expected_reply`). A value that moved is refused with 409 `GENERAL.CONFLICT`. A package's access row has no version, so its delete names only the row's id.
- **A cart keeps its market.** A cart call names the cart's own market: another one is refused with `409 CART.OTHER_MARKET`, so a cart kept from another market is read, or moved with an `update` whose `market_id` is the context's, before anything is added.
- **Plan access.** A tenant without plan access refuses storefront changes with `402 TENANT.SUBSCRIPTION_REQUIRED`, an email change and the code request for it included; buyers can still sign in, sign out, read and edit their profile, and read what they hold.
- **Context is explicit.** Storefront requests carry `X-Arky-Tenant-Id` and `X-Arky-Sales-Channel-Id`, plus the locale and the market you set with `setContext({ locale, market })`. A call names the package it reads, and the company or one of its locations it acts for, never both. Every commercial call (packages, their items, products, bookings and carts) names its market, even when the named channel sells in one: without it Arky refuses with 409 `SALES_CHANNEL.MARKET_REQUIRED`, and a market the channel doesn't sell in with `SALES_CHANNEL.MARKET_NOT_LISTED`. A request through an archived sales channel of the tenant is refused with 409 `SALES_CHANNEL.NOT_ACTIVE`, which leaves the shopper's session as it is. Content reads need no market. A locale outside the tenant's languages is refused with `TENANT.LANGUAGE_NOT_SUPPORTED`.
- **Errors carry a code.** Everything the SDK throws at runtime is an `ArkyError` with a `code` that you map to your own text. A `TypeError` means your code passed a wrong value. See [Errors](#errors).

## 1. Set up the store

```typescript
import { createOrderToken, initialize } from "arky-sdk/storefront";

const arky = initialize({ tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" }, {
  locale: "en",
  market: "eu",
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});

const setup = await arky.tenant.load();
const packages = await arky.eshop.package.find();
const shopPackage = packages.find((candidate) => candidate.key === "public");
console.log(setup.key, setup.languages, arky.currency.get(), shopPackage?.id);
```

- **The three factories are required.** The app picks every session and record id and every order token; `createOrderToken` makes a token in the shape Arky accepts. Without them `initialize` throws a `TypeError`.
- **`apiUrl`** defaults to `https://api.arky.io`. The tenant and sales-channel IDs are required canonical UUID v4 values. They are public identifiers and authenticate no person.
- **Sessions** are kept in `localStorage`, separately for each API URL, tenant and sales channel. During server rendering, pass a request-local `sessionStorage` adapter. A store made with `networkIdentity` keeps no session of its own and carries that network sign-in instead ([Network sign-in](#network-sign-in)).
- **`arky.tenant.load()`** reads the tenant's setup and the current market and fills the `setup`, `market` and `currency` atoms; the market's `payment_option_ids` lists its payment options, and each quote's `payment_option_ids` lists the ones that can pay that cart. The client reads each market once for each credential: `arky.client.tenant.market.getCurrent()` answers the current one from the same read. `arky.getSetup()` only answers the setup: `key`, `network_id`, `timezone`, `languages`, `payment_options`, `sign_in`, the ways a person may sign in here, each `{ type: "email" | "phone", signup, pin }` ([Sign-in](#6-sign-in)), and `seller`, which is `{ type: "seller", name, address }` with the tenant's legal name and postal address, or `{ type: "none" }`. The setup is read once for each credential the client sends: none, an anonymous session or a sign-in. A read made with one credential is never answered to a call made with another, and an answer that arrives after the credential changed is not kept. A `409 PAYMENT_METHOD.TERMS_CHANGED` refusal (the tenant changed an option's saved-card wording) drops it, so the next `getSetup()` or `tenant.load()` reads the new wording.
- **Packages.** A package is a set of things you can buy, get or rent; a shop is a package with priced items. `eshop.package.find()` lists the packages open to this buyer in the current market and sales channel as a plain array, each with its `blocks` (its name and texts) and its access `level`. Pick yours by its `key`; every item, product, booking and cart call names its `package_id`. `package` is a reserved word in strict TypeScript, so a local holding one is `shopPackage` or `memberPackage`; properties such as `eshop.package` are fine.
- **`setContext({ locale, market })`** changes the language or the market. A market change clears every cart view; each market keeps its own carts and its own cart store, and switching back reads them again.

The store has the same calls as the plain client, under the same names. On top of them it has atoms (`session`, `setup`, `market`, `currency`, `locale`, …) and three helpers, each for one buyer and package in the current market: `eshop.cart(scope)`, `eshop.checkoutFlow(scope)` and `eshop.bookingCalendar(scope)`. The plain client's own cart calls stay reachable at `arky.client.eshop.cart`.

## 2. Products

A package sells products, booking services and packages through its priced items. `eshop.packageItem.find` pages them, one answer per priced item in the current market:

```typescript
import { findBlock, formatMinor, getBlockTextValue, getImageUrl } from "arky-sdk/storefront";
import type { Media, StorefrontPackageItem } from "arky-sdk/storefront";

const page = await arky.eshop.packageItem.find({ package_id, include_price: true, selection: { types: ["product"] }, limit: 24 });
const imageIds = page.items.flatMap((item) => {
  const image = findBlock(item.content, "image");
  return image?.type === "media" && image.value ? [image.value] : [];
});
const images = await arky.media.find({ ids: imageIds });
const imageById = new Map<string, Media>(images.map((image) => [image.id, image]));

const rows = page.items.map((item: StorefrontPackageItem) => {
  const image = findBlock(item.content, "image");
  const summary = item.price_summary;
  return {
    name: getBlockTextValue(findBlock(item.content, "name"), "en"),
    image: image?.type === "media" && image.value ? getImageUrl(imageById.get(image.value), "medium") : null,
    from: summary && item.currency ? formatMinor(summary.min_amount, item.currency, "en") : "",
    href: `/products/${item.content.slugs.en}`,
  };
});
console.log(rows, page.cursor);
```

- **One search for every priced item.** An answer names its `package_item_id`, `package_id` and `market_id`, what it lists (`item`), its `position` and the listed record's `content` (`key`, `slugs`, `blocks`, `categories`). `selection` narrows and orders the answers:
  - `types` (`product`, `booking_service`, `package`), `text`, `categories` (for products and booking services) and block filters `blocks` on the listed record;
  - `price: { min_amount?, max_amount? }` and `price_basis` (`product_unit`, `booking_option`, `package_never` or `package_every` with its `cadence`). Every price of one item has the same basis, so an item matches when its basis is the one asked for and its lowest to highest price overlaps the range. Search is per item, not per variant: a storefront that needs one variant filters its own read of the item's prices;
  - `sort`: `package_order` (the default) or `starting_price` (needs `price_basis`), and `direction`, `asc` unless you ask for `desc`. `text` matches words and word starts of an item's text, or the listed record's exact key, and keeps the order you ask for.
- **Prices in search.** With `include_price: true` and an access level that shows prices, an answer has its `currency` and `price_summary`, `{ basis, min_amount, max_amount, price_count }` over the item's prices on sale. A package's item holds exactly one price, and its answer names it as `price_id`.
- **Pages.** A page holds 20 answers unless you ask for more, and a page can come back short with a `cursor`: follow it.
- **Media.** `media.find({ ids })` takes any number of ids, reads them 100 at a time and answers a plain array, and an answer that isn't a list or names a file it didn't ask for is refused (`ArkyError` `answer_mismatch`); `content.load` and `loadEntries` read their media through it. Storefront reads answer Public files, with their URL at `content.original.url`. Images also come as `thumbnail`, `small`, `medium` and `large`, and `getImageUrl(media, size)` picks one. Private files have null metadata URLs and `getImageUrl` returns null for them.
- **Texts are blocks.** `findBlock(record, key)` finds a block and `getBlockTextValue(block, locale)` reads its text in the language you name, never another; an empty string means there is none.

A product page reads the product by its slug in the current language, then the prices of its item:

```typescript
const product = await arky.eshop.product.get({ slug: "classic", package_id });
const { items: choices } = await arky.eshop.packageItem.findPrices({ package_item_id: product.package_item_id, package_id, include_price: true });
const byKey = await arky.eshop.product.getByKey({ key: "classic-x1", package_id });
console.log(choices.map((choice) => [choice.price_id, choice.content.sku, choice.price?.unit_price.amount]), byKey.id);
```

- **Reads.** `get` takes `{ id }` or `{ slug }`; a key is read with `getByKey({ key })`. Both answer the product with the `package_item_id` of its item in that package and the current market. Booking services and categories read the same way; collections, forms, markets, packages and their offerings read by `{ id }` or with `getByKey({ key })`.
- **Prices.** `packageItem.findPrices({ package_item_id })` pages an item's prices, its exact choices. Each names its `price_id`, the `sellable` it prices (a `product_variant`, `booking_offering` or `package`), its `content` (`sku`, `blocks` and the price `basis`) and, with `include_price: true`, its `price`, which carries the full reference (`package_id`, `package_item_id`, `price_id`) a cart line names.
- **More reads.** `packageItem.getByParent({ item: { type: "product", product_id } })` reads the item of a record in the current market, `productVariant.get({ product_id, id })` reads one variant, with its price when you pass `include_price: true`, and `product.findByIds({ ids, package_id })` reads up to 100 products in one request, answering `{ items, cursor: null }` with the ones the package sells now, in the order asked. Staff read up to 100 variants with `eshop.productVariant.find({ tenant_id, ids })`, which takes no other filter, sort or page.

## 3. Cart

`arky.eshop.cart({ buyer, package_id })` answers the cart store of that buyer and package in the current market: the same store on every call, shared with the checkout flow and the booking calendar of the same scope. A shopper who switches market gets that market's cart store. A store kept from before the switch refuses its next call with `CartError` `context_changed`. Storefront cart reads answer the buyer's copy of the cart, `StorefrontCart`, and the line helpers take it. Its quote is the buyer's copy too, `StorefrontCartQuote`: a package line's `package` leaves out each item's allocation weight, and its `start` leaves out the reason the tenant team wrote for an amendment.

```typescript
const cart = arky.eshop.cart({ buyer: { type: "user" }, package_id });
cart.item_count.subscribe((count) => console.log("items", count));
cart.status.subscribe((status) => console.log(status.error?.code));

await cart.ensure();
await cart.addProduct({ variant_id, quantity: 1, price: { package_id, package_item_id, price_id } });
const [line] = cart.product_items.get();
if (line) {
  await cart.setProductQuantity({ line_item_id: line.id, quantity: 2 });
  await cart.removeItem({ line_item_id: line.id });
}
```

- **Atoms:**
  - `cart`, `product_items`, `booking_items`, `package_items`, `item_count` (product units, one per booking line, and each package line's quantity);
  - `quote_result` and `promotion_codes`, where `promotion_codes` holds every code the quote lists, each with its `state`: `applied`, `stopped` (a promotion ahead of it stopped the ones after it) or `not_applied` (it takes nothing off this cart);
  - `status`: `loading`, `syncing`, `fetching_quote`, `processing_checkout`, `error` and `quote_error`, where an error is `{ code, message }`.
- **Reads:** `ensure()` loads the cart this browser selected for the buyer, package and market, or creates one under an id from `createId`, kept across a lost answer. `load()` only loads; `create({ id?, place_of_sale? })` only creates. A tenant whose branches issue fiscal receipts names the cart's place of sale, `{ type: "tenant_location", tenant_location_id }` or `{ type: "none" }`, when it creates the cart or later with `setPlaceOfSale({ place_of_sale })`. With no session, `load()` answers `null` and sends nothing, so someone who only browses leaves no record; the first write opens an anonymous session ([Sign-in](#6-sign-in)). A selected cart that now names another buyer, package or market ends the selection: another buyer or package is refused once with `CartError` `other_cart`, another market reads as no cart.
- **Changes:** each answers the changed cart and sends the cart id and version for you. Line ids come from `createId` when you leave them out.
  - lines: `addProduct`, `addBooking`, `addPackage`, `setProductQuantity({ line_item_id, quantity })`, `removeItem({ line_item_id })`, `clear()`;
  - checkout details: `shipTo({ destination, contact_email? })`, `setDeliveryGroups({ delivery_groups })`, `selectShippingMethod({ shipping_method_id })`, `setBillingAddress({ billing_address })`, `setBuyer({ buyer })` (a company buyer's `purchase_order_number`; the buyer stays the one this cart store is for, else `CartError` `not_ready`), `setPlaceOfSale({ place_of_sale })`, `setPromotionCodes({ promotion_codes })`, which replaces the whole list, so pass the codes you keep plus the new one;
  - package deliveries: `setFutureDeliveries({ packages })` and `quoteFutureDeliveries({ packages })`.
- **Quote and checkout:** `quote({ contact_email? })`, `checkout(...)`, `retainCheckout(...)`, `pendingCheckout()` and `recoverCheckout()`. `checkout` and `recoverCheckout` answer the placed order; the cart store keeps no copy of it. Most pages use the [checkout flow](#4-checkout) instead.
- **After a failed write:** a write whose answer is lost, or that is refused because the cart changed (409), drops the view: `cart` and `quote_result` turn `null`, and the next `ensure()` reads the current cart. `reset()` drops the view by hand; `clear()` empties the cart in Arky. A change made while another change to the same cart is still being sent is refused with `CartError` `busy` before anything is sent, and the view keeps the first change's answer.
- **Prices.** Every line names the exact price it is bought at, `price: { package_id, package_item_id, price_id }`, one of its item's prices read with `packageItem.findPrices`, so product, booking and package lines name it the same way. A cart is priced from its own package only: a club's prices are the products the club package lists, bought in a cart of that package, and money off for its members in another shop is a promotion with a `package` condition.

A cart line names its variant. To show names, quote the cart and read its products:

```typescript
import { findBlock, getBlockTextValue } from "arky-sdk/storefront";

const cart = arky.eshop.cart({ buyer: { type: "user" }, package_id });
await cart.ensure();
const quote = await cart.quote();
console.log(quote.lines.map((line) => (line.type === "product" ? getBlockTextValue(findBlock(line.product, "name"), "en") : line.type)), quote.totals.total);
```

The quote is in the store's locale, and each product line's `snapshot` keeps the variant's `variant_sku` and `variant_blocks` as they were quoted. A product line's `compare_at` is its price's comparison amount, or `null` when the price has none. A product line also names its `product` (`{ id, key, blocks }`) and its variant's `shipping_profile_id` (`null` when the variant doesn't ship), so a page names the line and `shipTo` groups shipped lines by profile without reading any variant. The cart's own product lines answer their `product_id`, which a cart update never sends back. A delivery's `money` is `{ price, discounts, tax }`, where only a delivery's `tax` may be `follow_goods`. `quote.ready` is false while `quote.blockers` lists what is missing: a delivery, a shipping choice, a billing address, a taken booking slot, and so on. Each delivery's `offers` name their shipping method by `shipping_method_key` and `shipping_method_blocks`, so a page can show "Courier €45". A rate that needs a weight Arky doesn't know is left out of `offers` and listed in the delivery's `unavailable` with its `code` (`SHIPPING.WEIGHT_UNKNOWN`).

Arky works out every amount a page shows, so a page never adds up money itself:
- **Line totals.** Each product, booking and package line has `totals: { subtotal, discount, tax, total }`, a booking line's for all its `capacity_units` and a package line's the sum of its items, each of which (`get_product`, `rent_product`) has its own `totals`. `total` is `subtotal - discount + tax` in a tax-exclusive market and `subtotal - discount` in an inclusive one.
- **Delivery totals.** Each delivery has `totals` in the same shape, `null` until its shipping is chosen. The quote's `totals` are the sums of the line and delivery totals, so the parts always add up to `totals.total`.
- **One shipping method for the whole cart.** `shipping_choices: [{ shipping_method_id, amount }]` lists each method that serves every delivery, with the sum of its offers, which is what `selectShippingMethod({ shipping_method_id })` sets before delivery promotions and tax.
- **Delivery estimates.** A delivery's and an offer's `delivery_estimate` is `{ min, max }` in business days, or `null`.

## 4. Checkout

`arky.eshop.checkoutFlow({ buyer, package_id })` is a headless checkout for your own cart page: steps, state and errors, and no UI.

```typescript
import { mountCheckoutAction } from "arky-sdk/storefront";

const checkout = arky.eshop.checkoutFlow({ buyer: { type: "user" }, package_id });
checkout.state.subscribe((state) => console.log(state.step, state.error?.code));

let state = await checkout.open();
checkout.setContact({ contact_email: { email: "ana@example.com", language: "en" } });
state = await checkout.shipTo({ destination: { type: "delivery", address } });
for (const delivery of state.quote?.deliveries ?? []) {
  const [offer] = delivery.offers;
  if (offer) {
    state = await checkout.selectShipping({
      delivery_group_id: delivery.delivery_group_id,
      shipping_method_id: offer.shipping_method_id,
      rate_id: offer.rate_id,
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
  - `cart`: no lines, a line that can't be bought as it is (a taken booking slot, a price that can't hold its fixed per-unit fee: `tax_unavailable`, a package that would put the buyer under a second purchase minimum: `package_minimum_conflict`, or a `switch` or `amend` line whose change Arky refuses: `package_change_refused`, with that refusal's `code`), or a cart that needs a payment none of the market's payment options can take (`payment_unavailable`, with the reason's `code`), named in `quote.blockers`. A package change keeps its membership, so its new minimum never counts as a second one. While one of the buyer's memberships has a package change waiting, a line for a package of the offering that change moves into is blocked with `package_change_scheduled`, and placing it is refused with `PACKAGE_MEMBER.CHANGE_SCHEDULED`;
  - `details`: the contact email, an address, the billing address, a purchase order number or the place of sale is missing (`place_of_sale_required`: set it with `setPlaceOfSale`), the chosen branch doesn't sell now (`place_of_sale_not_active`), a company buyer at a place whose fiscal system is TaxCore has no verified tax ID for that country that TaxCore takes (`fiscal_buyer_tax_id_required`), a package line still needs a delivery (`package_delivery_required`, a renewing `switch` line's new shipping profile included), or a delivery no longer fits its lines (`delivery_unavailable`: set it again with `shipTo`);
  - `shipping`: a delivery needs its shipping choice;
  - `payment`: ready to place;
  - `paying`: the order waits for its payment, or a kept checkout waits for `recover()`;
  - `placed`: paid, to pay later (cash on delivery), unconfirmed (the provider's answer needs checking) or free.
  - Every blocker kind has its step; a kind this SDK doesn't know yet holds the `cart` step.
- **State:** the `cart`, the `quote` with its `blockers`, `contact_email`, `contact_name` (`{ first_name, last_name }` or `null`), `destination` (read from the cart's delivery), `billing_address`, the chosen `payment_option_id` (the quote's suggestion until you pick one), the `pending` request, the `placed` order with its `payment_method_id` and `payment_method_setup` (set when placing saves a card), its `payment` and `outcome`, `busy` and `error`.
- **Steps you call.** Each step that reads or writes Arky answers the new state. `setContact` and `selectPaymentOption` only change the state.
  - `open()` and `refresh()` (quote again);
  - `setContact({ contact_email: { email, language }, contact_name? })`, `shipTo({ destination })`, `setPlaceOfSale({ place_of_sale })`, `setBillingAddress({ billing_address })`;
  - `selectShipping({ delivery_group_id, shipping_method_id, rate_id })` and `selectPaymentOption({ payment_option_id })`;
  - `setPromotionCodes({ promotion_codes })`;
  - `place({ return_url?, save_payment_method?, payment_method_terms? })`;
  - `reset()` leaves `placed` or `paying` and keeps the contact, for a buyer who keeps shopping on the same page. `open()` drops a finished order by itself and keeps one still waiting for its payment.
- **Contact.** The order's contact is an email with the language its emails are written in, plus an optional `contact_name` with both `first_name` and `last_name` that the SDK never fills in. `open()` names no contact: the page sets it with `setContact` from its own field, the billing address or the session, in the page language, and the flow stays on `details` until then. Each `setContact` states the whole contact, so a name it leaves out is cleared. After `setContact`, every quote sends the email, so a guest can use a promotion code limited to one use per user. A company buyer's purchase order number is set with `checkout.cart.setBuyer({ buyer })`.
- **Placing.** `place` pays with one of the quote's payment options, or places a free order at a zero total. The quote's `payment_option_ids` lists only the options that can pay this cart, so pick from it as it is. A paid package is paid by card at checkout: a cart with a package line that charges money or saves a card lists only card options, and Arky refuses cash on delivery and manual options for it with `CART.CARD_REQUIRED`. When the cart needs a payment and no option can take it, the quote shows `payment_unavailable` with the reason's `code` (`CART.CARD_REQUIRED`, `CART.DEDICATED_SETUP_NEEDS_STRIPE`, `PAYMENT_METHOD.TERMS_UNAVAILABLE` or `CART.PAYMENT_OPTION_UNAVAILABLE`), and checkout answers that code. When a package line's `saves_card` in the quote is true, the order saves the buyer's card: `place({ payment_method_terms })` passes the card wording the buyer accepted, the flow sends `save_payment_method: { type: "save", terms }`, and `place` without that wording, or with `save_payment_method: false`, is refused with `not_ready` before anything is sent. Without such a line the flow sends `{ type: "dont_save" }` unless the page passes `save_payment_method: true` with the wording. At a zero total a saved card sends the selected payment option instead of a free order, and Arky saves the card a renewing package needs through Stripe's setup; the quote then lists only Stripe options with saved-card wording in its language. Pass `state.placed.payment_method_setup` to `mountPaymentMethodSetup({ setup, element })`, confirm it, then call `eshop.paymentMethod.completeSetup({ id: state.placed.payment_method_id })`. Arky refuses that place with `CART.NOTHING_DUE` when no line saves a card. A Monri tenant can't take such a cart, because Arky saves a Monri card only from a paid checkout: its quote shows `payment_unavailable` with `CART.DEDICATED_SETUP_NEEDS_STRIPE`.
- **On account.** A company buyer with on-account terms checks out through the cart store instead: `checkout.cart.checkout({ contact_email: { email, language }, payment: { type: "on_account", payment_option_id } })`. A cart with a package line that charges money or saves a card is never put on account (`CART.ON_ACCOUNT_PAID_PACKAGE`). A tenant that sells a membership paid by invoice sells a product and, once it is paid, gives the package through a zero-price order, or assigns it when the package needs no order.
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
import { mountCheckoutAction, MonriCheckoutError } from "arky-sdk/storefront";

const placed = arky.eshop.checkoutFlow({ buyer: { type: "user" }, package_id }).state.get().placed;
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

Saved cards use `eshop.paymentMethod.requestSetup`, `startSetup`, `mountPaymentMethodSetup({ setup, element })` and its `confirm({ return_url })`, then `completeSetup`, which answers the card as Arky holds it without asking Stripe; Stripe's own setup post is what makes it ready. A Monri option refuses this setup (`PAYMENT_METHOD.DEDICATED_SETUP_NEEDS_STRIPE`), because Arky saves a Monri card only from a paid checkout.

A membership replaces its card by saving a new one and selecting it: `eshop.packageMember.selectPaymentMethod({ id, expected_updated_at, payment_method_id })` charges any renewal that's owed, and `resume` then restarts a blocked membership. A Stripe card is saved with the setup above. A Monri membership's buyer places a paid checkout under the Monri option with `place({ save_payment_method: true, payment_method_terms })` and, once its payment succeeds, selects `state.placed.payment_method_id`. Arky has no payment page for an owed renewal order.

Each checkout action and card setup carries `runs_on`, which says where the payment runs: `{ type: "provider" }`, or `{ type: "simulator", api_url }` on a [test tenant](#test-tenants). These two mounts handle both, so the same site code works on a test tenant and a live one. A network's tenant-billing card setup also works with `mountPaymentMethodSetup`. On a test tenant the mount draws a test payment form in the page's own words: pass `simulator_texts: { title, description, complete, decline, expire, cancel }` to `mountCheckoutAction` and `mountPaymentMethodSetup`. A simulated payment mounted without them is refused with `ArkyError` `not_ready`; a live payment ignores them.

## 5. Order page

An order email links to the order with a `#order_token=...` fragment, so a guest can open it in any browser:

```typescript
import { latestPayment, paymentAmounts, paymentOutcome } from "arky-sdk/storefront";

const opened = await arky.eshop.order.fromLink({ id: orderId, url: location.href });
history.replaceState(history.state, "", opened.url);

const payments = await arky.eshop.order.findPayments({ order_id: opened.order.id }, { order_token: opened.order_token });
const latest = latestPayment(payments);
console.log(opened.order.number, latest ? paymentOutcome(latest) : null, paymentAmounts(payments).net_paid);
```

- **`order.fromLink({ id, url })`** checks the token, reads the order with it, keeps the token for that order and answers `{ order, url, order_token }`, where `url` is the link without the token. A link without a token uses the token kept at checkout, or the user's session. A malformed token is an `ArkyError` with code `invalid_link`.
- **Tokens are sent only when you pass them.** Order reads send a token only as the request option `{ order_token }`. The order, its payments and fulfillments, `resumePayment`, `downloadAsset`, cancellations, reschedules and returns accept it. `order.retainedToken({ order_id })` answers the kept one. Keep payment provider return URLs free of the token.
- **`paymentOutcome(payment)`** says what a payment means to the shopper: `paid`, `awaiting`, `unconfirmed` (the provider's answer is unclear and the team settles it, so tell the shopper you will email them) or `failed`. `latestPayment(payments)` picks the newest.
- **`paymentAmounts(payments)`** adds up an order's payments (`StorefrontPayment[]`) as Arky does: `paid`, `refunded`, `refund_pending`, `disputed` and `net_paid`. `disputed` nets each reinstatement against its withdrawal, and counts a withdrawal Stripe reports in another currency as the dispute's own amount. It leaves out what is still owed, because that also subtracts the order's credits, which a storefront doesn't read.
- **Buyer's copies.** Storefront order, payment and return reads answer the buyer's copies (`StorefrontOrder`, `StorefrontPayment`, `StorefrontReturn`), which leave out what only the tenant team sees, such as who recorded a payment; `paymentOutcome`, `paymentAmounts` and the line helpers take them.
- **Invoices.** A storefront order carries light copies `{ id, type, created_at }`. An `unissued_invoice` names its `reason`: `awaiting_outside_number`, `awaiting_receipts`, `counter_held` or `blocked`. Issued `invoice` and `reversed_invoice` copies carry their number and issue time; `credit_note` and `reversal` also name the invoice they correct. `outside_invoice` and `outside_credit_note` carry the merchant’s number and document (`{ type: "link", url }` with an HTTPS URL or `{ type: "paper" }`), and an outside credit note names its credited `invoice_id`. `eshop.order.getInvoice({ order_id, invoice_id })` reads a full document with the same Order access. Arky documents hold frozen seller, buyer, lines and totals; `fiscal_receipts` names their pending or numbered receipts. Payments belong to the Order.
- **Receipts.** A storefront order carries its fiscal `receipts`, oldest first, as light copies `{ id, type, document, created_at }`. `type` is `sale`, `advance`, `next_advance`, `advance_settle`, `advance_return`, `advance_correction`, `final`, `refund`, `correction` or `copy`, and `document` names the fiscal system with the receipt's `state`: `tax_core` (`done` with its `invoice_number` and `verification_url`), `fbih_printer` (`done` with its `receipt_number`) or `croatia_cis` with its `number` (`done` with its `jir`). A `tax_core` receipt issued on another device is `done_on_other_device` with its `invoice_number`. An `fbih_printer` receipt written by hand is `written_by_hand` with its `hand_number`, then `printing_after_hand` and `done_after_hand` with the printed `receipt_number`, or `print_failed_after_hand` while the print waits for staff; one issued on another device is `done_on_other_device` with its `receipt_number`, a string.

To order again, `reorder({ id, order_id, buyer, package_id })` builds a new cart from the products the order bought directly, in the package you name (normally the buyer's current one) and the current market, at that package's prices there, with the same access as creating a cart there. The `buyer` is the order's own (`CART.REORDER_BUYER`). A product that package doesn't sell in that market, or that can't be bought now, is left out and listed in `left_out`; when nothing is left, Arky refuses with `CART.REORDER_NOTHING_LEFT`. The new cart becomes this browser's cart for that buyer, package and market, so the cart store's `load()` reads it:

```typescript
const reordered = await arky.client.eshop.cart.reorder({
  id: crypto.randomUUID(),
  order_id: orderId,
  buyer: { type: "user" },
  package_id,
});
const cart = await arky.eshop.cart({ buyer: { type: "user" }, package_id }).load();
console.log(cart?.id === reordered.cart.cart.id, reordered.left_out.map((line) => line.variant_id));
```

## 6. Sign-in

```typescript
arky.session.subscribe((session) => console.log(session?.type));

await arky.user.requestCode({ channel: { type: "email", email: "ana@example.com", language: "en" } });
const step = await arky.user.verify({ code: "123456" });
if (step.type === "pin_needed") await arky.user.enterPin({ pin: "4821" });
const me = await arky.user.getMe();
if (me) {
  await arky.user.updateMe({
    expected_updated_at: me.user.updated_at,
    blocks: [{ id: crypto.randomUUID(), key: "first_name", type: "text", value: "Ana" }],
  });
}
const { items: orders } = await arky.eshop.order.find({ limit: 20 });
console.log(orders.length);
const signedOut = await arky.user.logout();
console.log(signedOut.type);
```

- **Who may sign in.** A person signs in at the tenant with a code sent to an email or a phone number when one of the tenant's roles lets that channel in. `getSetup().sign_in` lists them, each `{ type: "email" | "phone", signup, pin }`: `signup` is `{ type: "open" }` when anyone may sign up that way and `{ type: "invited" }` when only someone the tenant invited may, and `pin` is `{ type: "required" }` when a PIN follows the code. `requestCode({ channel })` takes `{ type: "email", email, language }` or `{ type: "phone", number, language }` (E.164, such as `+38761234567`), sends the code in that language and answers `{ session_id, code_expires_at }`. The sign-in session's id comes from `createSessionId`: the same channel asked again keeps it, so a lost answer is retried under the same id, and another channel takes a new one; pass `session_id` to name one yourself.
- **Code, then PIN.** `verify({ code })` answers `{ type: "signed_in", token }`, or `{ type: "pin_needed", session_id, pin, expires_at }` when a PIN follows: `pin.type` is `"enter"` for a person who has a PIN and `"choose"` for one who has none yet, and `enterPin({ pin })` sends it either way and signs in. The client's `session` is then `{ type: "signed_in", id, identity_id, identity, signed_in_with }`, where `signed_in_with` names the channel the code went to, and the cart store follows the signed-in identity.
- **Sign-in refusals** carry their own codes: `SIGN_IN.CODE_RECENT` (a new code too soon after the last), `SIGN_IN.CODE_INVALID` (a wrong or expired code, or none waiting; `verify` takes the next code under the same sign-in, and `requestCode` after it sends a new code under a new one), `SIGN_IN.ATTEMPTS_EXHAUSTED` (too many wrong codes; ask for a new one), `SIGN_IN.NOT_ALLOWED` (no role lets this phone or email sign in here), `SIGN_IN.SUSPENDED`, `SIGN_IN.PIN_INVALID`, `SIGN_IN.PIN_LOCKED` (too many wrong PINs; the PIN is locked for a while), `SIGN_IN.PIN_NOT_SET` (the person has no PIN yet and chooses one), `SIGN_IN.PIN_ALREADY_SET` (the person has a PIN and enters it) and `SIGN_IN.UNAVAILABLE` (the tenant has no active code rule, or its message can't be built).
- **Anonymous sessions.** With no session, `getMe()` answers `null` and sends nothing, as `eshop.cart.getCurrent` and a cart store's `load()` do. A checkout, a form submission or a chat opens an anonymous session first, when a role of the tenant lets that action happen without a sign-in; otherwise Arky refuses with `ANONYMOUS_SESSION.NOT_ALLOWED`. `user.ensureSession({ type: "checkout" | "submit_form" | "start_conversation" })` opens one for that action when there is no session yet and does nothing when one exists; the store helpers call it.
- **Signing out.** `logout()` forgets the session in this browser and answers `{ type: "revoked", session_id }` when Arky confirmed it, `{ type: "unconfirmed", session_id }` when the request failed, so an earlier copy of the session may still work until it expires, or `{ type: "local_only" }` when there was no session.
- **Session lifetime.** A signed-in session's access token lasts an hour; the SDK refreshes it on the first 401 and keeps every cart and checkout view. Every tab of a browser uses the one stored session: the SDK reads it for each request, refreshes it in one tab at a time under a Web Lock, uses a session another tab already refreshed instead of refreshing again, and reports a session another tab changed to `onAuthStateChanged`. A browser without Web Locks refuses the refresh with `ArkyError` `storage`. A browser that refuses storage keeps the session in that tab only, and the client's `sessionStorageUnavailable` is then `true`, so the site can tell the shopper that other tabs won't share the sign-in. Only Arky's own refusal of that refresh (401 `GENERAL.UNAUTHENTICATED` or 403 `GENERAL.UNAUTHORIZED` in Arky's error body) clears the session and reports it to `onAuthStateChanged` and the `session` atom. Any other failed refresh, such as a 401 or 403 from a proxy, a 429 or a 5xx, fails that request with the refresh's error and keeps the session for the next try. A refresh whose answer was lost after Arky made the new session has already replaced the old one, so the next refresh is refused and the shopper signs in again. A refresh that answers after the session changed, for example after the shopper signed out, stores nothing and fails with `ArkyError` `session_changed`, as does the request that waited for it. An anonymous session whose token Arky itself refuses is forgotten and that request fails; the next action that needs one opens a new one. Changing the shopper, signing out or switching markets clears checkout contact, delivery, payment selection and the displayed order. A late response from the previous context cannot restore them; a kept checkout request stays in the browser for explicit recovery by the person who kept it, and another person signed in on the same browser neither sees it nor is blocked by it.
- **Channels.** A signed-in person adds an email or a number with `requestChannelCode({ channel })`, which sends a code to it, and `verifyChannel({ channel, code })`, and removes one with `removeChannel({ channel })`. `channel` is `{ type: "email", email }` or `{ type: "phone", number }`, with `language` when asking for the code. A person holds at most the configured number of channels (`IDENTITY_CHANNEL.LIMIT`), and the last verified one stays (`409 USER_LOGIN.LAST_LOGIN`). Removing a channel ends every session signed in with it: removing the one this browser signed in with forgets the session here, and `removeChannel` then answers `null`. `unsubscribe({ channel })` and `resubscribe({ channel })` record one channel's choice about the tenant's messages. The others answer `StorefrontMe`, `{ user, session }`, and the stored session takes its identity at once. Without a sign-in, adding and removing a channel throw `ArkyError` `no_session` and send nothing.
- **Profile.** `updateMe({ expected_updated_at, blocks?, addresses? })` saves the person's `blocks`, their name and the rest of their profile, and their addresses; with no session it opens an anonymous one first, so a booking page saves the person's name without a sign-in. Only a code proves a channel.

### Network sign-in

A network whose roles let people sign in once for all its tenants signs them in through the network, and a storefront made with `networkIdentity` carries that sign-in:

```typescript
import { createNetworkIdentity, createOrderToken, createStorefront } from "arky-sdk/storefront";

const network = createNetworkIdentity({ apiUrl: "https://api.arky.io", networkId: "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60" });
const session_id = crypto.randomUUID();
await network.requestCode({ session_id, channel: { type: "phone", number: "+38761234567", language: "bs" } });
const step = await network.verify({ session_id, code: "123456" });
if (step.type === "pin_needed") await network.enterPin({ session_id, pin: "4821" });
const clinic = createStorefront({ tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" }, {
  networkIdentity: network,
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});
const { items: tenants } = await network.tenant.search();
console.log(clinic.session?.type, tenants.length);
```

- **The code and the PIN.** The network client signs in as the storefront does, at the network's `/v1/networks/{network_id}/auth` routes, with the `session_id` the app picks: `requestCode({ session_id, channel })`, `verify({ session_id, code })` and `enterPin({ session_id, pin })`. The code goes out through the network's own provider, worded by its active `network_user_code_email` or `network_user_code_phone` rule.
- **One sign-in at every tenant.** A storefront made with `networkIdentity` sends the network sign-in with every call, so the person is the same network identity at each tenant of the network. Its `session` is `{ type: "network", id, identity_id, identity }`. It never signs in, signs out, refreshes or opens an anonymous session itself: those calls throw `ArkyError` `network_session`, and the network client does them.
- **The person's own record.** `getMe()` answers the network `Identity`, and `updateProfile({ expected_updated_at, blocks })` changes its `blocks`. `channel.requestCode({ channel })`, `channel.verify({ channel, code })` and `channel.remove({ channel })` change its channels. `getSession()` reads the session, `enterSessionPin({ pin })` verifies the PIN on a session that asks for it (`SESSION.PIN_REQUIRED`), and `changePin({ pin, new_pin })` changes it. `bookings.find({ limit?, cursor? })` pages the person's bookings, and `deleteMe()` deletes the network identity and answers it as `deleting`.
- **Public reads.** With or without a sign-in, `tenant.search({ query?, city?, category_ids?, limit?, cursor? })` finds the network's tenants, `category.find({ type?, parent_id?, limit?, cursor? })` lists its categories, and `product.find({ category_id, limit?, cursor? })` pages the active products of its active tenants in one of its `network_product` categories, newest first (20 a page unless `limit` names up to 200), each `{ id, tenant_id, key, slugs, blocks, categories }`; a category of another type or network answers `400` on `category_id`.
- **Session.** The client keeps the sign-in in `localStorage`, or in the `sessionStorage` you pass, shares it between tabs, refreshes it once under a Web Lock when Arky refuses its token, and forgets it when Arky refuses the refresh. Its `session` is `{ id, identity_id }`, `onAuthStateChanged` reports changes, and `logout()` answers `{ type: "ended", session_id }`, `{ type: "unconfirmed", session_id }` or `{ type: "local_only" }`.

### Delegates and acting for someone

One person acts for another, such as a parent for a child, when the other identity names them as a delegate with roles:

```typescript
const { items: held } = await arky.delegates.find({ limit: 20 });
const [child] = held;
if (child) {
  arky.setActAs(child.delegate.identity_id);
  const { items: childOrders } = await arky.eshop.order.find({ limit: 20 });
  console.log(childOrders.length);
  arky.setActAs(null);
}
```

- **Delegates.** `delegates.find({ limit?, cursor? })` pages the identities the signed-in person acts for, each `{ identity, delegate }`, where `delegate.identity_id` is the identity acted for. `createIdentity({ id, blocks })` makes a new identity the person acts for at once, when one of their roles holds `create_identity`. `get({ identity_id })` lists one identity's delegates, and `invite({ identity_id, id, invite, role_ids })` invites another person by `{ type: "identity", identity_id }`, `{ type: "email", email, language }` or `{ type: "phone", number, language }`. The invited person lists their invites with `findInvites()` and answers one with `acceptInvite({ id, expected_updated_at })`. `resendInvite({ id, expected_updated_at })` sends an email or phone invite again, and `setStatus` (`{ type: "active" }` or `{ type: "disabled" }`) and `delete` change a delegate under its version. Their codes are `IdentityDelegateRefusalCode`, such as `IDENTITY_DELEGATE.ALREADY_DELEGATE` and `IDENTITY_DELEGATE.ROLE_SCOPE`, and a role permission a delegate may not hold answers `PERMISSION.NOT_DELEGABLE`.
- **Acting for someone.** `setActAs(identity_id)` sends `X-Arky-Act-As` with every signed-in request until `setActAs(null)`, a new sign-in or `logout()`, and `actAs` reads it. Arky then answers each call as the identity acted for, as far as the delegate's roles allow. Acting needs a sign-in (`ArkyError` `no_session` otherwise). Arky refuses with `ACT_AS.NOT_DELEGATE` when the person is no active delegate of that identity, `ACT_AS.OWN_IDENTITY` for their own id, and `ACT_AS.NOT_HERE` on calls that only act for oneself, such as the sign-in calls, creating an identity, accepting an invite and the two lists of one's own delegates and invites. The network client and the Admin client have the same `setActAs`; an API token never acts for anyone.

## 7. Forms

```typescript
import { FormAnswerError } from "arky-sdk/storefront";

const form = await arky.forms.getByKey({ key: "contact" });

try {
  await arky.forms.submit({ form, values: { email: "ana@example.com", message: "Hello" }, language: "en" });
} catch (error) {
  if (error instanceof FormAnswerError) console.log(error.questionKey, error.code);
  else throw error;
}
```

- **Submitting.** `forms.submit` takes the loaded `form` and a `{ key: value }` map, checks each value against its question and builds the answers. You can also pass `form_id`, `questions_updated_at` and `answers` that you built yourself.
- **Answer errors.** A value that doesn't fit throws a `FormAnswerError` with the question's key and a code: `required`, `invalid`, `too_short`, `too_long`, `pattern_mismatch`, `too_small`, `too_large`, `unknown_option`, `too_many_files` (more than the question's `max_files`), `file_size` (an empty file), `file_name` or `unknown_question`.
- **Lengths and patterns.** Text lengths count characters as Arky does, so an emoji counts once. A question's `pattern` is checked before sending only where JavaScript reads it as Arky does: a pattern with `\d`, `\w` or `\b` (Unicode classes in Arky), or one JavaScript can't read, is left to Arky, which answers the question's field error.
- **Empty answers** are left out. File answers carry `File` objects and are sent as multipart. Arky's configured limits refuse what is too big (production: 10 MiB a file, 20 files and 50 MiB a request): 413 `FORM_SUBMISSION.FILE_TOO_LARGE`, 409 `FORM_SUBMISSION.TOO_MANY_FILES` and 413 `GENERAL.PAYLOAD_TOO_LARGE`.
- **The form a shopper sees.** `forms.get` and `forms.getByKey` answer `StorefrontForm`: `id`, `key`, `questions`, `questions_updated_at` and `status`, without the tenant's email and stage settings.
- **Changed forms.** When the form's questions changed since you loaded it, Arky refuses with 409 `FORM_SUBMISSION.FORM_CHANGED`: load it again.

A long form can keep its answers in the browser until they are sent, so a lost answer survives a reload:

```typescript
import { formValuesFromAnswers } from "arky-sdk/storefront";

const application = await arky.forms.getByKey({ key: "partner-application" });
const saved = await arky.forms.pendingSubmission({ form_id: application.id });
const restored = saved ? formValuesFromAnswers(saved.answers) : {};
const kept = saved ?? (await arky.forms.retainSubmission({ form: application, values: { company: "Kafana d.o.o." }, language: "en" }));
const sent = await arky.forms.recoverSubmission({ form_id: kept.form_id });
console.log(restored, sent?.id);
```

`retainSubmission` keeps the whole submission, answers included, under an id from `createId`; it can't hold files. The same answers again answer the kept one; different ones are refused with `DurableRequestError` `pending` until it is sent. `pendingSubmission` reads it back and `recoverSubmission` sends it under the same id.

## 8. Bookings

`arky.eshop.bookingCalendar({ buyer, package_id })` builds a month calendar and the free slots of a booking service, and adds a chosen slot to that buyer's cart:

```typescript
const { items: services } = await arky.eshop.packageItem.find({ package_id, selection: { types: ["booking_service"] }, limit: 20 });
const calendar = arky.eshop.bookingCalendar({ buyer: { type: "user" }, package_id });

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
  - the service: `booking_service`, `tenant_location_id` (the branch the visit is at), `booking_choices` (the prices of its offerings in this package and market), `booking_resources` (`{ id, key, blocks, timezone }`, from the availability rows), `selected_booking_resource_id`, `availability`, `timezone` (`null`: each slot in its resource's timezone) and `loading`;
  - the calendar: `month` and `days` (`date`, `iso`, `available`, `is_selected`, `is_in_range`, `is_today`, `blank`), plus the `calendar.month_label` atom with the shown month in the store's language;
  - the choice: `selected_date`, `slots` (`booking_offering_id`, `tenant_location_id`, `booking_resource_id`, `price_ref`, `price`, `from`, `to`, `timezone`, `time_text`, `date_text`, `is_multi_day`) and `selected_slot`.
- **Calls.** Steps that read Arky answer the new state; picks only change the state.
  - reads: `select({ booking_service_id, tenant_location_id })`, `prevMonth()`, `nextMonth()`, `selectResource({ booking_resource_id })` and `loadMoreChoices()`;
  - picks: `selectDate({ date })`, `selectFirstAvailableDate()`, `selectSlot({ slot })` and `setTimezone({ timezone })`;
  - `addToCart({ slot, id?, capacity_units?, form_submission_id?, add_ons? })` answers the cart. Pass `add_ons` for an offering that has add-ons, each once; without them the line names none. The line names the slot's branch; its resource is `{ type: "resource", booking_resource_id }` after `selectResource`, else `{ type: "any" }`, so Arky picks one.
- **Sign-out and language.** Signing out or another buyer signing in empties the calendar, member prices included; call `select` again. A language change writes the slot texts again in the new language.
- **Prices and resources.** `select` reads the service and the first page of its item's prices; a slot shows once its offering's price is loaded, so call `loadMoreChoices()` while `booking_choices_cursor` is set. The resources come with the availability: each row names its resource's `resource_key` and `resource_blocks`, so `booking_resources` lists `{ id, key, blocks, timezone }` and the calendar reads no resource.
- **Months and time zones.** A month read covers the shown month and a day on each side, up to 20 offerings a request, following `cursor` until every offering is in: Arky ends a page before the offering that would pass its slot budget and answers the cursor of the rest. A slot shows in its resource's timezone (`slot.timezone`) under that zone's date, as a venue's own site shows it; `setTimezone({ timezone })` shows every slot in one zone instead, such as the visitor's for an online service.
- **Stays.** A slot that crosses midnight, such as a night's stay, is `is_multi_day`: its `time_text` is the date range, and its days are `is_in_range` once it is chosen. A booking lasts at most 24 hours, so a stay of several nights is one booking a night; with a booking of the same service already in the cart, the calendar opens on the month that booking ends in.

The cart and the checkout are the same as for products: the `checkoutFlow` of the same scope sees the booking lines.
- **Without the calendar,** read the service with `bookingService.get({ id, package_id })`, its offerings' prices with `packageItem.findPrices({ package_item_id, package_id })`, and the free slots at one branch with `bookingService.getAvailability({ package_id, booking_service_id, tenant_location_id, from, to })` (at most 60 days per read; follow `cursor`). Each row names its `booking_offering_id`, `tenant_location_id` and `booking_resource_id`. Add a slot with `cart.addBooking({ booking_offering_id, tenant_location_id, resource, requested_interval, add_ons, capacity_units, price })`, where `resource` is `{ type: "any" }` or `{ type: "resource", booking_resource_id }`, `add_ons` names each of the offering's add-ons once, every one being required, with the booker's resource pick for it (`{ add_on_id, resource, form_submission_id?, add_ons }`, empty when the offering has none); Arky picks the offering that fills each add-on and refuses picks that break the offering's rules with `CART.BOOKING_ADD_ON_INVALID` and `price` is `{ package_id, package_item_id, price_id }`. `bookingOffering.get({ id, package_id })` reads one offering with its price, and `bookingResource.get({ id, offering_id, package_id })` one resource it can use.
- **What the quote plans.** Each quote booking line has `availability`: `available` with `spots` and the `plan`, `history` with the `plan`, or `unavailable` with its `code`. The plan names the resource Arky picked, the line's `interval`, its `total_interval` with every add-on, and each add-on's own interval and resource.
- **Taken slots.** The quote checks the slot again: a taken slot is a `booking_unavailable` blocker.
- **Later changes.** `eshop.order.cancelBookingItem` and `rescheduleBookingItem` change a booking after the order; both name the line as `order_booking_item_id`.
- **The patient's answer.** An upcoming booking's `status.attendance` is `{ type: "upcoming", response }`, where `response` is `unanswered`, `coming` or `change_requested` with its `at`; a reschedule sets it back to `unanswered`. `eshop.order.answerBookingItem({ order_id, order_booking_item_id, starts_at, answer })` records the signed-in user's `answer` (`"coming"` or `"change_requested"`) for the start they saw. A reminder carries a signed answer link: `eshop.order.answerBookingByLink({ token, answer })` needs no session and answers `{ order_id, order_booking_item_id, starts_at, response }`. A stale start is refused with `409 GENERAL.CONFLICT` and an answer after the start with `ORDER.BOOKING_CHANGE_CLOSED`.
- **Resources.** `eshop.bookingResource.get({ id, offering_id, package_id })` accepts an id or a slug in the client’s locale. Slugs are unique per tenant and language; the supplied offering must be visible and be able to use that resource. The storefront answer has no `type`: its categories say what it is. Its `hours` name the branch of each window (`{ tenant_location_id, from, to }`, times of day in milliseconds); a network calendar shows only the windows at this store's own branches.
- **Order booking lines.** A booking line names its `tenant_location_id`, `identity_id`, `interval` and `total_interval` (with every add-on), its `add_ons` (each with its own offering, service, resource, `interval`, `price` `{ type: "free" }` or `{ type: "listed", price, amount }`, and `status` `held` or `taken_off`) and `changes`, the staff changes to the line (`line`, `add_on`, `add_on_added` or `offering_changed`, with `by` and `at`).

## 9. Content and media

```typescript
const site = await arky.content.load({ collection: { key: "website" } });
const title = site.object("info")?.text("title");
const post = await arky.content.load({ entry: { collection_id, slug: "launch" } }, { locale: "it" });
const posts = await arky.content.loadEntries({ collection_id, limit: 20 });
const older = posts.cursor ? await arky.content.loadEntries({ collection_id, limit: 20, cursor: posts.cursor }) : null;
console.log(title, site.media("hero")?.id, post.text("title"), posts.items.length, older?.items.length);
```

- **`content.load`** reads one collection (`{ id }` or `{ key }`) or one entry (`{ id }`, `{ collection_id, key }` or `{ collection_id, slug }`, a slug in the call's locale), with the media its blocks name. `loadEntries` reads one page of a collection's entries (`limit`, 20 unless named, at most 100) with the media they name and answers `{ items, cursor }`; pass `cursor` back for the next page. It never walks the whole collection.
- **Accessors.** The answer has `record`, `blocks`, `media_by_id` and accessors in the call's locale: `block(key)`, `text(key)`, `media(key)`, `object(key)` and `list(key)`. Text is read in the exact language asked for, never another, and an accessor for a block of another type throws.
- **Missing entries.** An entry that is missing, not active, or outside what the roles the tenant grants open answers Arky's `404 ENTRY.NOT_FOUND` (an `ArkyApiError`), read by id, key or slug alike, and a collection the role doesn't open answers `404 COLLECTION.NOT_FOUND`, never an empty page.
- **Plain reads:** `content.collection.get({ id })`, `content.collection.getByKey({ key })`, `content.entry.get({ id })`, `getByKey({ collection_id, key })`, `getBySlug({ collection_id, slug })` and `content.entry.find`, which takes `collection_id` with `query`, `filters`, `sort_field` and `sort_direction`, or a list of 1 to 100 `ids`.
- **Storefront shapes.** These routes answer `StorefrontCollection` (`id`, `key`, `schema`, `blocks`) and `StorefrontEntry` (`id`, `collection_id`, `key`, `blocks`), each with its times and no type, status or `access`. An entry's slugs are its `slug` block, one slug per language, so a loaded entry's URL reads `post.block("slug")`, whose `value` maps each language to its slug.
- **Who reads what.** The roles the tenant grants decide every site read. A grant with no conditions reaches everyone, a session without a sign-in included, and a grant with conditions (`phone`, `email`, `pin`) reaches only a person who verified all of them. A collection is open to the site when one of those roles' `collections` permissions names it, and its entries are the ones that permission's filters pass: `{ type: "own", key }` keeps the entries whose `Identity` field names the signed-in person, or the person they act for ([Delegates](#delegates-and-acting-for-someone)). `content.entry.fileLink({ id, media_id, variant? })` answers `{ url, expires_at }` for a Private file the entry names, valid for five minutes; a Public file has its own URL and answers `404`. An allowed site read writes no audit row; a refused file link of a person writes a refused `entry_file_read`.

## Errors

Everything the SDK throws at runtime is an `ArkyError` with a `code`; map the code to your own text. Each class works with `instanceof` whichever entry point made it.

| Class | When | Codes |
|---|---|---|
| `ArkyApiError` | Arky answered with its own refusal | Arky's own, such as `GENERAL.CONFLICT`, `GENERAL.NOT_FOUND` and `FORM_SUBMISSION.FORM_CHANGED`, exactly as the Server sent it; it also has `statusCode` and `validationErrors` |
| `CartPresentationChangedError` | a checkout's quote changed (an `ArkyApiError` with code `COMMERCE.PRESENTATION_CHANGED`) | carries the new `quote` |
| `ArkyNetworkError` | no readable answer: no answer at all, a success that isn't JSON, or a refusal without Arky's error body, such as a proxy's 502 page (with its `statusCode`) | `network`, `aborted`, `unreadable_answer` |
| `DurableRequestError` | a retry-safe request couldn't run | `storage` (no `localStorage` or Web Locks; nothing was sent), `busy`, `pending`, `answer_mismatch`, `settled_elsewhere` |
| `CartError` | the cart store or the cart selection | `no_cart`, `not_ready`, `busy`, `other_cart`, `context_changed`, `answer_mismatch`, `storage`, `no_session` |
| `CheckoutFlowError` | a checkout step | see [Checkout](#4-checkout) |
| `FormAnswerError` | a form value doesn't fit its question | see [Forms](#7-forms) |
| `MonriCheckoutError` | Monri card entry | `invalid_card`, `invalid_details`, `unknown_result`, `already_submitted`, `invalid_action`, `unavailable` |
| `PackageJoinError` | a free package sign-up | `sign_in_required`, `email_mismatch`, `not_free`, `sign_up_used`, `sign_up_expired` |
| `ScheduledResultTimeoutError` | `pollScheduledResult` stopped waiting | `timeout` |
| `FulfillmentSelectionError` | an Admin fulfillment unit helper got a wrong selection | `invalid_selection` |
| `ArkyError` itself | anything else | `invalid_link` (order link), `answer_mismatch` (an answer names another record), `no_session`, `token_conflict` and `storage` (order tokens), `too_many_pages` (paging), `unavailable` (Stripe.js didn't load, or a test tenant's payment form has no container), `invalid_details` and `declined` (saving a card), `not_sent` (page view), `not_confirmed` (provider simulator), `not_ready` (a test tenant's payment form without `simulator_texts`), `session_changed` (the session changed while the request was pending), and on the Admin client `refresh_failed` |

- **A missing record answers its own code:** `MEMBER.NOT_FOUND`, `TENANT_LOCATION.NOT_FOUND`, `USER.NOT_FOUND`, `PRODUCT.NOT_FOUND`, `CATEGORY.NOT_FOUND`, `COLLECTION.NOT_FOUND`, `ENTRY.NOT_FOUND`, `FORM.NOT_FOUND`, `FORM_SUBMISSION.NOT_FOUND`, `MEDIA.NOT_FOUND`, `FULFILLMENT.NOT_FOUND`, `FULFILLMENT_JOB.NOT_FOUND` and so on, all 404. `GENERAL.NOT_FOUND` stays where a record has no code of its own, such as a network or a market.
- **A failed write is the server's failure:** `MEMBER.FAILED_UPDATE`, `TENANT.FAILED_CREATE`, `TENANT_LOCATION.FAILED_CREATE` and the like answer 500, never 400, so `isDefiniteRefusal` lets the same request go again.
- **Codes worth their own text:** `BOOKING_OFFERING.TOO_LONG` (a booking and its add-ons would span more than one day: a cart line blocker, or a 409 refusal), `USER_LOGIN.LAST_LOGIN` (409: a person keeps at least one verified channel, so removing the last one is refused) and `TENANT.SELLER_REQUIRED` (409: Arky invoicing, a fiscal provider or a fiscal device needs the tenant's seller first).

The status atoms of the cart store record errors the same way, as `{ code, message }`; a wrong value your code passed shows as `invalid_input`.

```typescript
import { ArkyApiError, ArkyError, CartPresentationChangedError, isDefiniteRefusal } from "arky-sdk/storefront";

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
- **Kept requests.** A checkout, a free package sign-up and a kept form submission keep their whole request, and drop it on a success or a definite refusal other than `401` and `403`. An authentication or authorization refusal can come after Arky stored the record, so it keeps the request for a retry.
- **Light creates.** Form submissions, support conversations and messages, sign-in code requests and a tracked action that names no id (`actions.track`) keep only their id and a fingerprint of the request. A tracked action keeps one slot per action key, so a second track of a key while the first is still being sent is refused with `DurableRequestError` `busy`.
- **Cart writes** in a browser need `localStorage` and Web Locks too, because they check that no checkout of that cart is unfinished.

A checkout without `order_id` and `order_token` takes them from the factories and keeps the request before it is sent. Sending the same checkout again recovers the kept one; a different one is refused (`DurableRequestError` `pending`) until it is recovered. The store's cart keeps its checkout in its own buyer, package and market scope, so a company's branches check out side by side. The plain client's `eshop.cart.checkout` keeps it in one shared slot unless you pass `scope: { buyer, package_id }`; `pendingCheckout({ scope })` and `recoverCheckout({ scope })` read and finish it. Every slot belongs to the user session that kept it: a visitor who signs in still finds the checkout they kept as a guest, and another user on the same browser starts clean. With no session, `pendingCheckout` and `recoverCheckout` answer `null`.

## The plain client

`createStorefront` takes the same options as `initialize` and has the same calls, without atoms or helpers:

```typescript
import { createOrderToken, createStorefront, readAllPages } from "arky-sdk/storefront";

const client = createStorefront({ tenantId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" }, {
  locale: "en",
  market: "eu",
  createSessionId: () => crypto.randomUUID(),
  createId: () => crypto.randomUUID(),
  createOrderToken,
});

const items = await readAllPages((cursor) => client.eshop.packageItem.find({ package_id, selection: { types: ["product"] }, limit: 100, cursor }));
const created = await client.eshop.cart.create({ id: crypto.randomUUID(), buyer: { type: "user" }, package_id });
const cart = await client.eshop.cart.addProduct({
  id: created.cart.id,
  expected_updated_at: created.cart.updated_at,
  product: { id: crypto.randomUUID(), variant_id, quantity: 1, price: { package_id, package_item_id, price_id } },
});
const quote = await client.eshop.cart.quote({ id: cart.id, contact_email: "ana@example.com" });
console.log(items.length, quote.ready, quote.blockers);
```

Its cart calls name the cart and its version:
- **Selection:** `cart.create({ id, buyer, package_id })`, which names the current market's id on the request, reading it once by the market's key, `getCurrent({ buyer, package_id })` (the cart this browser selected in the current market, or `null`), `forget({ buyer, package_id })` and `reorder({ id, order_id, buyer, package_id })` (see [Order page](#5-order-page)).
- **Reads and changes:** `get`, `update`, `addProduct`, `addBooking`, `addPackage`, `removeItem`, `clear` and `selectShippingMethod`. An `update` may change the cart's `package_id` or `market_id`: Arky checks each line again, and the request names that market too.
- **Quote and checkout:** `quote({ id, contact_email? })`, `checkout`, `retainCheckout`, `pendingCheckout` and `recoverCheckout`. A quote takes the guest's email as a string; a checkout's `contact_email` is `{ email, language }` or `null`, and it may name `contact_name: { first_name, last_name }` or `null`. A name has both nonblank parts; the SDK never fills either part in. A package line's `rent_product` items name the lent machine's `product`, a `ProductReference` (`{ id, key, blocks }` with the product's current blocks), also when no package lists that product.
- **After checkout:** `getOrder({ id })` (the order the cart became, or `null`) and `findOffers` (a company's offered carts).

A checkout refused because the quote changed throws a `CartPresentationChangedError` with the new quote. Send the guest's `contact_email` with the quote once you know it: a promotion code limited to one use per user counts a guest by that email, and without it the quote is refused with 409 `CART.PROMOTION_EMAIL_REQUIRED`.

## More of the storefront

- **`eshop.order`:** `find`, `get`, `fromLink`, `retainedToken`, `findPayments` (a plain array), `findFulfillments({ order_id, limit?, cursor? })` (one page of the Order's shipments, oldest first, `{ items, cursor }`; a page whose shipments pass Arky's bound is refused with `409 FULFILLMENT.HISTORY_LIMIT`, so ask a smaller page), `getPayment`, `getInvoice`, `findOrdersPayments({ order_ids })` (the payments of 1 to 100 of the buyer's own Orders in one request, `{ order_id, payments }` in the order named, with no Order token; one Order she can't read refuses the whole read), `findProducts({ order_id, ids })` (1 to 100 ids of products the Order's product and rental lines name, each answered `{ type: "found", id, key, blocks }` or `{ type: "gone", id }` whatever its sale status, a plain array; the staff `eshop.order.findProducts({ tenant_id, order_id, ids })` answers the same; the ids come from the Order's lines: a product line's `product_id`, `null` only for a cancelled line whose variant is gone, and a rental-use line's `product_id`, while a package line carries its `package` as `{ id, key, blocks }`, on the staff and the buyer's Order alike; an Order webhook carries the stored Order, `WebhookOrder`, whose lines name neither), `resumePayment` (reopens the order's checkout payment page while its payment window is open; a renewal order has none), `downloadAsset`, `cancelBookingItem` and `rescheduleBookingItem`. A user cancels booking lines only; the tenant's team cancels product lines. Order lists filter booking lines by `booking_statuses`. A list read since a time (`updated_at_from`) may answer a short or empty page that still has a `cursor`; keep paging until the cursor is `null`, as `readAllPages` does.
- **`eshop.promotion.get({ id })`:** the text shoppers see for a promotion, `{ id, key, blocks }`.
- **`eshop.library`:** `find`, `getProduct`, `findAssets` and `download`, for the digital files the buyer owns. Pass `company_id` or `company_location_id` for a company's. `download({ product_id, asset_id, reference })` takes the `download_reference` `findAssets` answered; it lasts 15 minutes, and an expired one is refused with `409 DIGITAL_ASSET.DOWNLOAD_EXPIRED`, so read `findAssets` again for a new one.
- **Packages:** packages a tenant sells are listed with `packageItem.find` and read like products: `eshop.package` (`find`, `get`, `getByKey`, `getProductChoices`, `joinFree`) and `eshop.packageOffering` (`get`, `getByKey`), each with the `package_id` of the shop it is listed in. Each plan is sold by its own `package` item, which holds exactly one price: a package read answers that item's `package_item_id`, and `packageItem.findPrices` pages its one price. A package read answers its `renewal`, `stay` and `minimum`, its automatic `items` in order as `{ id, type }`, `rental_products`: for each `rent_product` item, its `package_item_id` and the lent machine's `product`, a `ProductReference` with the product's current blocks, also when no package lists that product, or `null` once the product no longer exists, and `package_offering_id`, the offering the package belongs to or `null`.
  - An offering is a family of plans a membership moves between. An offering read answers its `id`, `key`, `blocks` and `package_ids`, the plans of it that the shop sells in the current market, in the offering's order, and 404 when the shop sells none, so a page groups the plans it lists by their `package_offering_id`.
  - `joinFree({ key, package_id, language })` (or `{ id, package_id, language }`) joins a signed-in user to a free package, one that never renews and has no automatic items. `package_id` names the shop it is priced in. The Order contact is the user's verified email in the `language` you pass, normally the page language. It reads the package's price in that shop and market, creates its own cart, checks the quote is free and places the zero-price order, with every id from the factories. It answers `{ type: "joined", order_id }` or `{ type: "already_member", package_member_id }`.
  - A cart buys a package with `addPackage({ package_id, quantity, choices, start, price })`, where `package_id` is the package being joined, `price` is the `{ package_id, package_item_id, price_id }` it is bought at, and `start` is `{ type: "on_acceptance" }`, `{ type: "scheduled", starts_at }` or `{ type: "switch", package_member_id }`. Buying another package of an offering whose package the buyer already holds is refused with `CART.OFFERING_MEMBER`, whatever either package's renewal: a `switch` line naming that membership changes it instead (see [Changing a package](#changing-a-package)).
  - `getProductChoices` answers a `get_product` item's alternatives with their `sku`, `product_blocks` and `variant_blocks`.
- **`newsletter`:**
  - `requestCode({ contact: { email, language } })` answers `{ type: "verified" }` when the signed-in person, however they signed in, holds that address as a verified email channel. Otherwise it signs out a signed-in user and sends a code, answering `{ type: "code_sent" }`.
  - `join({ email, code, key, package_id, language })` verifies the code and runs `joinFree`.
- **`broadcast.unsubscribe({ token })`:** a tenant's own unsubscribe page, which its broadcast wording links to with `{{unsubscribe_token}}`, posts the token from its `?token=` when the reader confirms and answers `{ result: "unsubscribed" }`. It needs no session. The email's one-click unsubscribe header keeps naming Arky's address.
- **`eshop.packageMember`:**
  - reads: `find`, `get`, `getCurrent`, `findHistory`, `findOrders`, `getTerms`, `getCalendar`, `getProductChoices`, `getDeliveryOptions` and `getSwitchDeliveryOptions` (see [Changing a package](#changing-a-package));
  - `findOrders({ id, limit, cursor })` lists the membership's orders newest first by when their lines start, each order once, as `StorefrontOrder`s; pass the answer's `cursor` back as it is. A company or branch member's orders follow the Order rule: they need an `orders` permission that reaches them, where an `own` filter reaches only the caller's own, and without one the read is refused with `403`;
  - a membership's accepted terms keep the one variant each `get_product` item gives it (`variant_id`). `getProductChoices` answers the variants that item lists now, each `available` only when a change to it fits the accepted terms, and none once the item is gone; `changeTerms` names the new choice in `choices`;
  - `getCurrent({ id })` answers `{ package_member, member_terms, terms, head_terms_id }`: the membership, the terms it runs on now (`member_terms`, `{ id, origin, terms, schedule, accepted_at }`), those terms priced, and the newest accepted terms, which differ from the current ones while a change waits;
  - `getTerms({ package_member_id, terms_id })` answers `{ member_terms, terms, package }`: one accepted terms in full, and `package`, the current `{ id, key, blocks }` of the package those terms are for, whatever the package's status, dates or sale, so a past order can name the package it bought (see the example below);
  - `findHistory({ id, limit?, cursor? })` lists the membership's history, each row `{ id, package_member_id, type, terms, created_at }`, where `type` says what happened to those terms: `renewed` (with `completed_occurrence_index`), `replaced` (with `next_terms_id`) or `withdrawn`;
  - a terms record's `origin` is `{ type: "initial" }`, or says what the change was in its own `type`, with the `previous_terms_id`: `own_terms` (the membership's own terms), `package_change` (a move at the next renewal, or a `never` package change bought with a `switch` line), `upgrade` (a renewing upgrade bought now with a `switch` line), `amend` (the tenant team's amendment of a `never` agreement) or `minimum`. The admin `eshop.packageMember.findHistory` and `getTerms` answer the same types, add the change's `reason` and say who accepted the terms (`accepted_by`);
  - a company or location membership's terms carry `purchase_order_number`, the number its renewals put on their orders, and a person's carry `null`. `changeTerms` and `getDeliveryOptions` send it with the rest of the terms; a new number clears a block for a missing one (`purchase_order_number_required`), and `resume` then passes;
  - a renewal whose membership's first order has no place of sale, in a tenant with a fiscal location, blocks the membership with `place_of_sale_required` instead of placing the order, and `resume` is refused with `PACKAGE_MEMBER.PLACE_OF_SALE_REQUIRED`; sell the package again at a place;
  - the member's actions: `cancel`, `pause`, `resume`, `skipNext`, `selectPaymentMethod`, `reviewSwitch`, `switch`, `reviewTerms`, `changeTerms` and `withdrawTerms`;
  - `withdrawTerms({ id, expected_updated_at, terms_id, reason })` withdraws accepted terms that haven't taken effect yet. Withdrawing a tenant team's amendment also cancels the lines of its zero-price order and withdraws the rentals it opened, and so does ending the membership before the amendment's date, so no confirmed order is left with nothing to ship.
- **Other eshop reads:** `eshop.minimumProgress.get`, `eshop.paymentMethod` (saved cards), `eshop.rental` (`find({ package_member_ids?, company_id?, company_location_id?, limit, cursor })`, naming at least one of 1 to 32 of the buyer's memberships, a company or a branch, where a company or branch needs a `packages` permission that reaches it, `get({ id })`, each rental with the rented machine's `product`: a `ProductReference` with its current blocks, whatever the package lists or sells, or `null` once the product no longer exists, and its `status` as Arky stores it, see the rental statuses below) and `eshop.return` (`create`, `get({ id })`, which also answers each line's product as a `ProductReference`, `find`, `getOrderOptions`, `findRentalOptions`).
- **`companies`,** the signed-in user's companies: `getAccess({ id })`, `identityRoles.find` (the user's own), `location.find` and `location.get({ id })`. Members whose roles allow it also manage the company: `update` (`profile`); `location.create`, `update` and `delete` (`addresses`); and `identityRoles.find({ company_id })`, `create` and `update` (each naming `role_ids`), `delete`, `resendInvite` and `role.find({ company_id })` (`members`). `identityRoles.create({ id, company_id, invite, role_ids })` invites by `{ type: "email", email, language }`, `{ type: "phone", number, language }`, `{ type: "key_by_email", key, email, language }` or `{ type: "key_by_phone", key, number, language }` (`CompanyIdentityRolesInvite`), and the invite becomes active when the person proves that email or number at the tenant; there is nothing to accept. Creates take the app's `id`, and a location create sends `blocks: []`. Members never see company or location `blocks`, and their updates keep the stored ones. A location delete answers `{ deleted }`. `getAccess` answers the `permissions` of the roles the user's active identity roles hold, each once, and `company` as `{ type: "company", ...the company }` when one reaches the company itself (`profile`, or any permission without an `at_locations` filter), or `{ type: "locations", id, name, status }` when they name locations only; `admin` covers every other permission and a `packages` `write` covers `read`. A buyer's copy of a rejected tax registration carries `rejected_at` and no reason.
- **`tenant`:** `country.find`, `country.get({ code })`, `location.find`, `location.get({ id })`, `market.find`, `market.get({ id })`, `market.getByKey({ key })`, `market.getCurrent()` (the client's current market, read once per key and credential) and `load()` (on the store only).
- **`category`:** `get`, `getByKey` and `findChildren({ id })`.
- **`support.conversation`:** `start({ language, desk_key, subject? })` starts a chat at the named desk, one with a chat start (`409 DESK.NOT_FOR_CHAT` otherwise) and text in that language (`409 DESK.LANGUAGE_MISSING`); a start at no such desk is refused (`400`), a desk takes a chat from the site only when a role the tenant grants holds a `start_conversations` permission that names it, and a `desk_key` that isn't a key throws a `TypeError` before anything is sent. The calls are `start`, `get({ id })`, `findMessages({ conversation_id, after_sequence? })` (newest first, or with `after_sequence` the messages after it, oldest first, as the tenant's own `findMessages` does), `getMessage({ conversation_id, message_id })`, `sendMessage({ conversation_id, input, prompt_message_id? })`, `markRead({ conversation_id, sequence })` and `getAttachmentLink({ conversation_id, message_id, sha256 })`, under the user's own session. A tenant `reply` lists its files in `attachments`, and `getAttachmentLink` answers a five-minute link to one of them. A `user_chat` message says who wrote it in `author`, `{ type: "user", identity_id, user_session_id }`; staff read the same `author` beside `assistant`. A conversation shows its `desk_id`, the desk it belongs to, its `type`, `{ type: "chat", language, subject }` or `{ type: "phone" }` (a phone thread has no subject), its `next_message_sequence`, so a page reads messages only when it moves, and `user_read` (`{ type: "unread" }` or `{ type: "through", sequence }`); a listed one shows `newest_message_at` and `unread` in place of `next_message_sequence`. A signed-in user's `find({ limit?, cursor? })` lists her chats and her `phone` threads, one per desk, newest message first, and `findAll({ limit?, cursor? })` pages the same items from Arky's own records, newest created first, so a thread started a moment ago is there at once; a page can come back short, so page on until `cursor` is `null`. A phone thread is read-only, so `sendMessage` there answers `409 CONVERSATION.NO_CHAT`, and `markRead` works as in a chat. It shows each `sms` with its `text`, each `reminder` that was sent with its booking line and start, each `booking_response` with its `answer`, and each `call` with only its `direction` (`incoming`) and `outcome`; a call's transcript and recording stay with the tenant. At a `chat_assistant` step, `sendMessage` answers only the user's message; the assistant's `assistant_reply` comes later, so read it with `findMessages`. A reply's open `proposal` is answered with `confirmProposal` or `declineProposal({ conversation_id, message_id, proposal_id })`, which answer the message with the proposal's new `state`: `booked` (a new booking, with its `order_id` and `order_booking_line_item_id`), `link_sent` (a `book_by_phone_link`: the time is held and the person gets one link by phone, and the booking is made when they confirm on it), `applied` (a move, cancellation or confirmed visit), `refused` with its `reason` (such as `contact_proof_required`, `link_unavailable` or `too_many_links` for a phone link), or `closed`. A `book` command names the branch, `tenant_location_id`, with its offering and interval; the assistant's `book` tool proposes a `book_by_phone_link` with the `number` to text when it is given a `phone`. `start` and `sendMessage` take their ids from `createId`. A `flow_email_contact` prompt is answered with `input: { type: "email_contact", contact }`, and a `flow_choice` prompt with `input: { type: "button", index }`, the pressed button's place in the prompt's `buttons`, counted from 0.
- **Tracking:**
  - `actions.track({ id?, key, data? })`: the id comes from `createId` when left out and is kept for the retry;
  - `experiments.use({ key })`: call it only where that version is shown;
  - `pageViews.send({ path, referrer })`: one `navigator.sendBeacon`, with no session or user id.

An order's package line names its member and the terms it was bought under. Read those terms to show the package the order bought, even after the package stopped selling:

```typescript
import { findBlock, getBlockTextValue, orderPackageItems } from "arky-sdk/storefront";

const { items: orders } = await arky.eshop.order.find({ limit: 20 });
for (const order of orders) {
  for (const line of orderPackageItems(order)) {
    const bought = await arky.eshop.packageMember.getTerms({
      package_member_id: line.package_member_id,
      terms_id: line.package_member_terms_id,
    });
    console.log(order.number, bought.package.key, getBlockTextValue(findBlock(bought.package, "name"), "en"));
  }
}
```

### Changing a package

A `{ type: "switch", package_member_id }` line moves a membership the buyer holds to another package of the same offering, priced by that package's own `package` item. It keeps the membership's quantity and names the choices the new package needs. What it does depends on the membership's renewal:

- **`every`:** an upgrade to a higher-priced package of the same cadence that gives something at once (a service or a digital variant) takes effect when the order is accepted, and the order charges the price difference for the rest of the paid period. The upgrade's order ships nothing: what the new package ships or lends starts with the next renewal order. Every other move of a renewing membership waits for its next renewal through the member's `switch` action, which refuses an upgrade with `PACKAGE_MEMBER.UPGRADE_IS_BOUGHT`.
- **`never`:** a package change. The order charges the new package's price times the membership's quantity, and it moves the same membership when its package line is confirmed: at placement when the change charges nothing for its package (a free checkout, or one that pays only its deliveries on account, by cash on delivery or by a manual option), and when the payment is confirmed for a card checkout. The quote line's `rental_change` says what happens to the lent machines, so the page never works it out itself:
  - `items`: for each `rent_product` item of the new package, the rental that continues on it (`rental_id`, or `null` when a new rental opens), the units it keeps (`kept_quantity`) and the units the order ships (`shipped_quantity`). A cart delivery names only the shipped units;
  - `ending`: each rental of the membership that ends, with the units that come back (`returned_quantity`).
  
  Until the change applies, the membership keeps its package, terms, minimum and rentals, the rentals the order opened are `waiting`, and it is managed through the order: its other actions are refused with `PACKAGE_MEMBER.CHANGE_SCHEDULED`, and a second `switch` line with `PACKAGE_MEMBER.CHANGE_WAITING`. When the change applies, those rentals turn `active`. When the order line is cancelled before it is paid, the change ends unapplied, its rentals are `withdrawn` and the membership keeps its package. Only the buyer changes a package this way: a tenant team's `switch` of a `never` membership is refused with `CART.AMENDMENT_REQUIRED`, and the team amends it from the next month with an `amend` start.
- A switch never changes the renewal kind: between a `never` and an `every` package it is refused with `CART.SWITCH_NOT_UPGRADE`, so the buyer ends the membership, then buys the other package.

A renewing move also names a delivery for each shipping profile the new package ships or lends under and the membership's terms don't deliver: an address or a pickup, its shipping method and its fee (`base_fee`), priced for the windows of the first renewal the new terms ship in. The membership's other deliveries carry over as accepted, and a delivery for a profile the terms already deliver is refused.

- A `switch` line names them as a purchase does, with `setFutureDeliveries` and the offers `quoteFutureDeliveries` answers. Until each is named, its quote shows `package_delivery_required`. Any other refusal of the change shows on the line as `package_change_refused` with the refusal's `code`, such as `PACKAGE_MEMBER.CHANGE_WAITING`, and placing it is refused with that code.
- The `switch` action names them in `deliveries`: `[]` when none is needed, and always `[]` for a `never` membership. Without one it is refused with `PACKAGE_MEMBER.DELIVERY_REQUIRED`.
- `getSwitchDeliveryOptions` lists the methods and fees a new delivery can take, for the move, the current `terms_id`, the page's `language` and the `delivery_id` you ask about. It reads no delivery's method or fee, so before the buyer picks one, name that delivery with any canonical method id and `base_fee: 0`, then send `reviewSwitch` and `switch` with the chosen `shipping_method_id` and its `base_fee`. An offer has a `base_fee` when every window of that renewal costs the same, and its `window_amounts` either way.

```typescript
const printEdition = "6b2d9f41-8c37-4e05-a1d6-3f9b2c7e5a80";
const printProfile = "c3e8a1f5-2d74-4b96-8e0a-7f1c5d3b9a26";
const { items: renewing } = await arky.eshop.packageMember.find({ status: "active", limit: 20 });
const member = renewing.find((candidate) => candidate.renewal.type === "every");
const current = member ? await arky.eshop.packageMember.getCurrent({ id: member.id }) : null;
if (member && current?.member_terms) {
  const move = {
    id: member.id,
    expected_updated_at: member.updated_at,
    to_package_id: printEdition,
    choices: [],
    price: { package_id, package_item_id, price_id },
  };
  const asked = {
    id: crypto.randomUUID(),
    package_item_ids: [package_item_id],
    destination: { type: "delivery" as const, address },
    shipping_method_id: crypto.randomUUID(),
    shipping_profile_id: printProfile,
    base_fee: 0,
  };
  const options = await arky.eshop.packageMember.getSwitchDeliveryOptions({
    ...move,
    terms_id: current.member_terms.id,
    language: "en",
    delivery_id: asked.id,
    deliveries: [asked],
  });
  const [offer] = options.offers;
  if (offer && offer.base_fee !== null) {
    const delivery = { ...asked, shipping_method_id: offer.shipping_method_id, base_fee: offer.base_fee };
    const reviewed = await arky.eshop.packageMember.reviewSwitch({ ...move, deliveries: [delivery], reason: "Add the print edition" });
    console.log(reviewed.created?.schedule);
  }
}
```

The tenant team never makes a renewing membership's next renewal charge more than its accepted terms charge for that renewal: the package price times the quantity, plus each delivery's fee for each of its windows in that renewal, or once for a delivery that only lends when that renewal ships it new units. Each terms is priced over one of its own renewals. A team `switch` or `changeTerms`, a `switch` line the team places, and the team's withdrawal of a waiting change that would raise it are refused with `PACKAGE_MEMBER.HIGHER_PRICE` (a line shows it as `package_change_refused`), whatever raised it: a pricier package, another cadence, a larger quantity, a delivery fee or newly lent units. The buyer makes that change or withdrawal itself.

A move from terms whose renewals charge nothing to terms that charge follows a first purchase's card rule. A `switch` line's checkout saves a card and selects it on the membership: its quote line says `saves_card` and the quote lists only card options. The `switch` action and `changeTerms` have no checkout, so they are refused with `PACKAGE_MEMBER.CARD_REQUIRED` until the membership renews with a ready card, which the buyer saves and selects first.

A rental's `status` (`RentalStatus` for the tenant team, `UserRentalStatus` for the buyer) says where its machine stands, so a page shows it as read and never works it out:

- `waiting`: the order that opened it waits. That is a first purchase until its payment activates the membership, a package change until it applies, and a team amendment until its date. Nothing of it is picked or shipped yet. A first purchase's order holds its machines in stock while it waits, so another buyer's checkout can't take the last one (`INVENTORY_LEVEL.NOT_AVAILABLE`); a failed or expired payment frees them;
- `active`: its terms started, and its machine ships, stays out or is replaced;
- `ending`: its machine goes back (`requested_at`, `return_due_at`). The tenant team's status says who ended it: `ending_by_member` (`requested_at`, `actor`, `reason`, `return_due_at`) or `ending_by_system` (`requested_at` and a `cause`, `package_changed`, `purchase_cancelled` or `member_ended`, with no deadline); the buyer reads one `ending`;
- `closed`: none of its machines is out and no return is open (`closed_at`). The tenant team's status keeps the ending it closed: `closed_after_member_ending` (`requested_at`, `actor`, `reason`, `return_due_at`, `closed_at`) or `closed_after_system_ending` (`requested_at`, `cause`, `closed_at`); the buyer reads one `closed`;
- `withdrawn`: its terms never started, because the order ended unpaid, the change ended unapplied, the amendment was withdrawn or the membership was cancelled first (`withdrawn_at`). It never had a machine out and opens no return, and a storefront lists it nowhere.

Ending, closing or replacing a `waiting` or `withdrawn` rental is refused with `RENTAL.WRONG_STATUS`; a waiting rental is managed through its order or its amendment. The tenant team lists rentals by any of these statuses with the admin `eshop.rental.find({ tenant_id, status })`, where `status: "ending"` finds both kinds of ending and `status: "closed"` both kinds of close, lists the rentals of up to 32 memberships with `package_member_ids`, of a company's or a branch's memberships with `company_id` or `company_location_id`, and reads up to 100 rentals by `ids` (alone, in the order named, `cursor: null`). Each listed rental carries the machine's `product` (or `null`), its `quantity` and its `units`, as the buyer's rental does, and `eshop.rental.get` answers `product` and `units` beside `rental` and `terms`. A rental's `quantity` is how many machines it rents, the rented item's quantity times the membership's: the number `get` answers as `terms.quantity`, so a list needs no read of each rental for it. The tenant's `open_rentals_by_status` count has `waiting`, `active` and `ending` segments. A rental names the membership terms it was lent under as `package_member_terms_id`. The `rental.created` and `rental.updated` webhooks carry the same `status`: a rental is created `waiting` or `active`, and a waiting one posts `rental.updated` when it starts and when it is withdrawn, so a consumer that switches on the status meets every value above.

Every other package line answers `rental_change: null`. A tenant team that assigns a package directly is refused with `PACKAGE_MEMBER.OFFERING_MEMBER` while the subject holds another package of that offering. A `never` membership changes through its `switch` line, and a membership in another package of the offering is refused with `CART.OFFERING_MEMBER`.

```typescript
const { items: memberships } = await arky.eshop.packageMember.find({ status: "active", limit: 20 });
const membership = memberships.find((member) => member.renewal.type === "never");
const largerPackage = "4f1c2b8e-7a35-4d96-b0e2-9c6d3a1f5e87";
if (membership) {
  const cart = arky.eshop.cart({ buyer: { type: "user" }, package_id });
  await cart.ensure();
  await cart.addPackage({
    package_id: largerPackage,
    quantity: 1,
    choices: [],
    start: { type: "switch", package_member_id: membership.id },
    price: { package_id, package_item_id, price_id },
  });
  const quote = await cart.quote();
  for (const line of quote.lines) {
    if (line.type !== "package" || !line.rental_change) continue;
    for (const item of line.rental_change.items) {
      console.log(item.rental_id ? "stays" : "new", item.kept_quantity, item.shipped_quantity);
    }
    for (const ending of line.rental_change.ending) console.log("goes back", ending.rental_id, ending.returned_quantity);
  }
}
```

## Admin client

Digital asset uploads have a 50 MiB request limit in production, including multipart overhead.
An oversized request is refused with 413 `GENERAL.PAYLOAD_TOO_LARGE`. Form attachments have their separate
10 MiB per-file and 50 MiB per-submission limits.

```typescript
import { createAdmin } from "arky-sdk/admin";

const apiToken = process.env.ARKY_API_TOKEN;
if (!apiToken) throw new Error("Set ARKY_API_TOKEN to an API token");
const admin = createAdmin({ apiUrl: "https://api.arky.io", apiToken });
const { items: markets } = await admin.tenant.market.find({ tenant_id: "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63" });
console.log(markets.length);
```

`apiToken` takes an API token ([API tokens](#api-tokens)); an empty value, or one with a space in it, throws a `TypeError` before a request goes out. The client never refreshes a token: a revoked or expired one answers `401 GENERAL.UNAUTHENTICATED`. Its `session` is `null`, and `logout()` answers `{ type: "api_token" }` and revokes nothing.

Without `apiToken`, a person signs in with a code, then a PIN when their role asks for one, at the scope they work in, and the client keeps and refreshes the session:

```typescript
const scope = { type: "network", network_id: "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60" } as const;
const sent = await admin.auth.requestCode({ scope, session_id: crypto.randomUUID(), channel: { type: "email", email: "staff@example.com", language: "en" } });
const step = await admin.auth.verify({ scope, session_id: sent.session_id, code: "123456" });
if (step.type === "pin_needed") await admin.auth.enterPin({ scope, session_id: sent.session_id, pin: "4821" });
console.log(admin.session?.signed_in_with);
```

The app picks the code request's `session_id` once per send-code press and sends the same id on a retry.

- **One identity per scope.** A person is an identity of one scope, `{ type: "platform" }`, `{ type: "network", network_id }` or `{ type: "tenant", tenant_id }`, and signs in at that scope's routes (`/v1/platform/auth`, `/v1/networks/{network_id}/auth` or `/v1/tenants/{tenant_id}/auth`) with an email or a number it holds. `me.getMe()` answers its `Identity`: its `type` names the scope, `channels` lists its emails and numbers, each verified or unverified, `pin` says whether it has a PIN, and `blocks` hold its name and the rest of its profile. What it may do comes from its identity roles.
- **The session.** `auth.getSession()` reads the signed-in session: its `scope`, its `state` (`signed_in` with `signed_in_with`, `pin` and its expiries) and its `status`. A call that needs the PIN on a session where it isn't verified answers `SESSION.PIN_REQUIRED` until `auth.enterSessionPin({ pin })`, and `auth.changePin({ pin, new_pin })` changes the PIN. `auth.channel.requestCode({ channel })`, `verify({ channel, code })` and `remove({ channel })` change the person's own channels. `me.updateProfile({ blocks, expected_updated_at })` replaces its `blocks`, `me.session.find()` lists its sessions and `me.session.revoke({ id })` ends one and answers that session, and `me.delete()` deletes the identity.
- **Sign-in refusals** carry the same codes as on the storefront ([Sign-in](#6-sign-in)).
- **Teams.** A tenant's team are identity roles. `tenant.identityRoles.invite({ tenant_id, id, invite, role_ids })` invites by `{ type: "identity", identity_id }`, `{ type: "email", email, language }` or `{ type: "phone", number, language }`, and the invited person answers with `acceptInvite({ tenant_id, id, expected_updated_at })`. `find({ tenant_id, query?, role_id?, status?, identity_id? })` lists the team (`status` `active`, `disabled` or `invited`), and `resendInvite`, `updateRoles`, `changeStatus` (`{ type: "active" }` or `{ type: "disabled" }`) and `delete` manage one with its version. `findOwn()` and `getOwn({ tenant_id })` read the caller's own, with its `access`. A network's team is `network.admin`, the roles a network gives people are `network.identityRoles`, and the platform's admins are `platform.admin`. `tenant.assistantIdentityRoles` gives an assistant its roles.
- **Session refresh.** The client refreshes when Arky refuses the access token and sends that request again; it never compares this device's clock with the session's expiry. The kept session holds `id`, `access_token`, `refresh_token` and `signed_in_with`; any other stored value is no session, so the person signs in again. A logout Arky refuses for its access token rotates once and revokes again. Only Arky's own refusal of a refresh (401 `GENERAL.UNAUTHENTICATED` or 403 `GENERAL.UNAUTHORIZED` in Arky's error body) clears the kept session and reports `null` to `onAuthStateChanged`. Any other failed refresh, such as a 401 or 403 from a proxy in front of Arky, a 429 or a 5xx, fails that request and keeps the session for the next try. A refresh rotates the refresh token, so after a lost refresh answer the next refresh is refused and the person signs in again. A browser without Web Locks refuses the refresh with `ArkyError` `storage`, and a refresh answer that isn't JSON fails with `ArkyNetworkError` `unreadable_answer`.
- **Restored tokens.** A process restoring an access token can pass a `forcedHeaders` callback with its Bearer `Authorization` header and `onUnauthorized: () => false`.
- **Forwarding the access token.** `admin.getAccessToken()` answers the token the client sends: the API token it was made with, or the signed-in session's current access token, or `null` signed out. An app's own server can pass it on to read Arky as the same person. Read it for each request, because a refresh replaces it.
- **Media uploads.** `media.create({ tenant_id, id, file, visibility })` needs `visibility: "public" | "private"`, fixed at creation: a create without it is refused with a `TypeError` before anything is sent, and Arky refuses an upload without it with `400`. URL imports use `source_url` instead of `file`. In a browser, it keeps the exact file and visibility in IndexedDB until Arky confirms them, one kept upload per tenant, and refuses a different upload with `DurableRequestError` `pending` while one is kept. `readPendingMediaCreate(tenant_id)` from `arky-sdk/utils` reads the kept upload back for a retry under its id, and `discardPendingMediaCreate(tenant_id)` drops it, also one whose stored file can't be read; a discard while that upload is still being sent is refused with `busy`. A file's kind is its `content.type`: `image`, `video`, `audio` or `pdf`, which Arky recognises by the file's bytes; Arky refuses any other format with `409 MEDIA.FORMAT_UNSUPPORTED`.
- **Identity import.** An import (`identities.previewImport`, `identities.import`) answers one outcome per row: `create` in a preview or `created`, `existing` when the row's `identity_id` already names the same imported identity, which changes nothing, or `failed` with the row's error answer (`ApiErrorResponse`: its `error` code, `status_code` and `validation_errors`). The counts are `rows_to_create` in a preview and `users_created` in the import, with `rows_existing` and `rows_failed`.
- **Identities.** `identities.create({ tenant_id, id, blocks, categories?, channels? })` adds a person with their emails and numbers, each `{ type: "email", email, language }` or `{ type: "phone", number, language }`, unverified. A channel someone in the scope already holds answers that identity instead, which gains any given channels nobody holds; channels held by two different identities, or by one the caller can't read, answer `409 IDENTITY_CHANNEL.TAKEN`. The same create again answers the same identity, and the same `id` with other content `409`. `identities.addChannel({ tenant_id, identity_id, expected_updated_at, channel })` adds an unverified email or number to a person, and `removeChannel({ tenant_id, identity_id, expected_updated_at, channel })` removes one. `identities.find({ tenant_id, … })` searches the tenant's people, each row `{ user, contacts, has_cart, has_user_action, has_order, latest_order_contact }`, where `user` is the identity with the caller's `access` and each of `contacts` is one of its channels as `{ status: "unverified" | "verified", address }`. It takes `type: "anonymous" | "verified"`, `query`, `has_cart`, `has_user_action`, `category_ids` and a sort, `filters`, 1 to 32 `BlockQuery` predicates on the people's `blocks`, and `profile_filters`, 1 to 32 `date` predicates on their profile dates; either list also takes `{ type: "absent", key }` (`IdentityBlockAbsence`). `ids`, 1 to 100 of them, reads those people in the order named and takes no other field but `type`. `contact_email` or `contact_number` (one of the two) reads the people holding that exact email or E.164 number from Arky's own records, a page with its `cursor`, for code that decides from the answer, such as an import skipping a known patient; it takes no other filter or sort and leaves out people the caller doesn't reach, so a page can come back short. `identities.export({ tenant_id, id })` answers the person's data in one read: `user`, `company_memberships`, `booking_lines`, `entries`, `form_submissions`, `conversations`, `cut` and `exported_at`.
- **Unknown card charges.** A Stripe card charge whose answer was lost is settled with `payment.resolveCharge`: `{ type: "payment_intent", payment_intent_id }` when Stripe shows it, which Arky records as `confirmed_made` (with the PaymentIntent and the member that confirmed it) without asking Stripe, counts as paid and refunds nothing until Stripe's post proves the charge and makes it `paid`; or `{ type: "not_made" }`, which the payment then shows as `confirmed_not_made`. A PaymentIntent another payment of the option holds is refused with `PAYMENT.INTENT_HELD`, and a post that disagrees opens an `account_outcome_disagrees` hold. A Monri card charge, and a cancelled Monri page whose money came, take `{ type: "made", transaction_id }` and show `confirmed_made { transaction_id, by }`; a transaction number the payment already records is refused with `PAYMENT.TRANSACTION_RECORDED`. The `orders`, `payments` and `identities` permissions carry `action: "read" | "write"`, where write includes read, and an API token uses its identity's current roles.

| Namespace | What it covers |
|---|---|
| `me`, `auth`, `delegates` | the signed-in identity (`getMe`, `delete`, `updateProfile`, `session`, `token`); sign-in (`requestCode`, `verify`, `enterPin`, `refresh`, `getSession`, `enterSessionPin`, `changePin`, `channel`); a network's delegates ([Delegates](#delegates-and-acting-for-someone)) |
| `platform` | `findCurrencies` and `findWebhookEvents` (plain arrays), `admin`, `identity`, `stripeBillingEvent`, `tenantPlanCharge`, `resendEvent`, `networkProviderEvent` |
| `tenant` | the tenant (with `replaceRoles`, `suspend`, `resume` and `requestDeletion`), `testTenants`, `wipe`, `plan`, `subscription`, `usage`, `identityRoles`, `role`, `networkRole`, `networkCategory`, `assistantIdentityRoles`, `delegates`, `country`, `location`, `market`, `salesChannel`, `provider`, `phoneNumber`, `auditLog`, `paymentOption`, `simulator`, `zone`, `taxCategory`, `shippingProfile`, `shippingMethod`, `seller`, `invoicing`, `invoiceNumbers`, `fiscalDevice` |
| `network` | networks (with `getUsage`, `getVerificationActivity`, `replacePhoneOrder` and `replaceRoles`), their `provider` logins, their `plan` list, `adminRole`, `role`, `admin` (the network's team, with `getOwn`), `identityRoles`, `identity` (`startRecovery`, `block`, `unblock`), `messageRule`, `category`, `bookingResource`, `auditLog`, and their tenants (`tenant.find`, `search`, `get`, `findSubscriptions`) |
| `notification` | `messageRule`, `layout`, `emailAddress`, `outgoingMessage` (emails, phone messages and webhook posts), `providerEvent`, `resendEvent` |
| `broadcast` | one email or phone message (Viber, WhatsApp or SMS) to the members of packages or to the tenant's users, and `fields({ tenant_id })`, the fields an email and a phone wording may print and loop over (`{ email, phone }`, each `{ allowed_fields, list_fields }`) |
| `support` | `desk` (with `pauseAssistant` and `resumeAssistant`), `conversation` (chat and email in one record, with its participants), `call`, and the provider posts filed under the tenant: `twilioPost` (calls and SMS), `elevenLabsPost`, and `viberPost` and `whatsAppPost` for messages sent through the network's Viber and WhatsApp logins |
| `transcription`, `writtenText` | the listen call, `transcription.create({ tenant_id, language, keyterms, identity_ids, login })`, which answers `{ url, expires_at }`, a one-time address the browser streams the microphone to and reads the text back from within 15 minutes, and the write call, `writtenText.create({ tenant_id, instruction, text, schema, identity_ids, login })`, which sends a JSON Schema and answers `{ value }`, the JSON that fits it (type it with `create<Value>`); both need `transcription` and store nothing; `login` (`{ type: "tenant" | "network", provider_id }`) names an ElevenLabs login for listening and an Anthropic login for writing. Naming a person the caller may not read answers `409 TRANSCRIPTION.PERSON_NOT_READABLE` on both. The listen call's codes are `TranscriptionRefusalCode`, the write call's `WrittenTextRefusalCode`: `409` for a schema Claude can't follow (`WRITTEN_TEXT.SCHEMA_*`, among them `SCHEMA_OPTIONAL_LIMIT`, `SCHEMA_UNION_LIMIT` and `SCHEMA_TOO_COMPLEX`), Claude declining (`WRITTEN_TEXT.REFUSED`), an answer cut short (`WRITTEN_TEXT.STOPPED_EARLY`) or a key Anthropic doesn't accept (`WRITTEN_TEXT.LOGIN_REJECTED`), and `502 WRITTEN_TEXT.CLAUDE_FAILED` or `502 TRANSCRIPTION.ELEVENLABS_FAILED` for the provider failing |
| `media`, `category`, `content` | files (with `speak` and `findVoices`), categories, collections (with `findEntries`) and their entries (with `print` and `fileLink`) |
| `forms` | forms, submissions, stage changes, files, `notes` |
| `companies`, `identities` | companies with locations, roles, `identityRoles` and notes; people with channels, sessions, `suppression`, notes, `erase`, `import` and `export` |
| `actions`, `experiments`, `counts` | the user timeline, A/B tests (`getResults`), the tenant's counts (`getStatuses`, `getReport`) |
| `eshop` | products, variants, digital assets, bookings, packages with their items, `packageItemPrice` and `packageAccess`, offerings and members, promotions, payment methods, payments, carts, orders (with `resumePayment`, credits, invoices, `fiscalReceipt` and notes), inventory, fulfillment, returns and rentals |

- **Roles and access.** A tenant role holds permissions, each an object tagged by `type`, with `action` and `filters` where its area takes them: `{ type: "orders", action: "read" }`, `{ type: "collections", action, filters }`, `{ type: "identities_deny", filters }` and the rest (`RolePermission`). An empty `filters` is the whole area, also what is added later; every filter of a list must hold, and a filter with several ids passes on any one of them. A permission decides by itself: a role opens a record when one of its permissions does and no `identities_deny` of that role takes the record's person out, and a caller when any of its roles does. `tenant.role.create({ tenant_id, id, key, permissions })` and `update({ tenant_id, id, expected_updated_at, key, permissions })` send the whole list, and every role answer holds the permissions in the same shape. A role names its branches inside its permissions' filters (`{ type: "at_locations", tenant_location_ids }`); members have no locations of their own. Who gets which role is the tenant's `roles`, a list of grants `{ conditions, role_ids }` that `tenant.replaceRoles({ tenant_id, expected_updated_at, roles })` replaces: a grant with no conditions gives its roles to everyone, a session without a sign-in included, which is how a site reads, sends forms and starts chats, and one with conditions (`phone`, `email`, `pin`) only to a person who verified all of them; several grants naming one role give it to a person meeting any of them. In a site's permissions `{ type: "own", key }` names the caller's own entries and `{ type: "ids", desk_ids }` the desks a person may start a chat at. `conversations` takes `{ type: "in_desks", desk_ids }` beside the person filters, so a reception role reads only its desk's conversations; a role naming a desk that isn't the tenant's is refused with `400 GENERAL.VALIDATION_FAILED`, the error `PERMISSION.TARGET_MISSING` at `permissions.{i}.filters.{j}`, and `{ type: "transcription" }` allows the listen and write calls. An assistant reads and changes what the roles of its `tenant.assistantIdentityRoles` allow. `tenant.identityRoles.getOwn` and `findOwn` answer `access` as `{ owner, roles: [{ role_id, permissions }] }`, which `arky-sdk/utils` checks as the Server does: `tenantAccessIsAdmin`, `tenantAccessHolds`, `tenantAccessReads` (an area-wide permission), `tenantAccessPermits` (an area-wide write), `tenantAccessCovers` and `tenantAccessLocations` (fulfillment and inventory branches, `{ type: "all" }` or `{ type: "at_locations", tenant_location_ids }`, `null` for none). The owner and `admin` hold every tenant area with write, collections, forms and `transcription` included, but `calls`. A record the caller may change answers `access: "write"`, one it may only read `access: "read"`: on staff answers for identities (one identity, and each item of the identities list and search), collections, entries, forms, form submissions, conversations, calendars (`BookingResource`), booking services, the `full` rows of the booking-line list, Orders, payments and company memberships, and on the site only for companies, company locations and company memberships. A staff message of type `call` carries `access: "read"` when the caller may open that call and `null` when not; other messages have no `access`, and a person's export carries none. These decide what to show; the Server decides every read and write.
- **Tenant-provider webhooks.** The merchant makes a webhook at Arky's address and pastes its signing secret. A Stripe login saves it with `tenant.provider.saveStripeWebhookSecret`, for the first paste and every roll; a Resend login carries it as `webhook_secret` in `tenant.provider.connectResend` and `replaceResendKey`. `tenant.provider.checkStripeSetup` and `checkResendSetup` answer the address and events to set and name each problem they find. Make the Stripe webhook a Snapshot destination (Stripe suggests Thin), on any API version. Give a Resend connection a Full access API key: a Sending access key can only send, and Arky also reads the account's webhooks, domains, suppressions and received mail.
- **Card logins.** A card option charges through a tenant provider, so connect the login first: `tenant.provider.connectStripe({ tenant_id, id, restricted_key, publishable_key })` or `connectMonri({ tenant_id, id, environment, merchant_key, authenticity_token })`, and on a test tenant `connectArkyStripe` or `connectArkyMonri({ tenant_id, id })`. Then make the option with `tenant.paymentOption.createStripe`, `createMonri`, `createArkyStripe` or `createArkyMonri({ tenant_id, provider_id, id, key, blocks, status, saved_card_terms })`. A login of another supplier is refused with `TENANT_PROVIDER.TYPE_MISMATCH`. The option's `type` carries the login's `provider_id`, `provider_status` and `provider_updated_at` with the login's own fields. `replaceStripeKeys`, `refreshStripe` and `replaceMonriMerchantKey` act on the login and answer the `TenantProvider`. Only the tenant owner connects a card login or changes its keys, merchant key or webhook secret.
- **Card payment posts.** `notification.providerEvent.find({ tenant_id, payment_option_id, status, limit?, cursor? })` lists one Stripe or Monri option's received posts, `get({ tenant_id, id })` reads one and `resolve({ tenant_id, id, expected_updated_at, resolution })` settles one.
- **Tenant webhook posts.** A tenant's webhooks are `webhook` message rules, `{ type: "webhook", tenant_id, events, url, headers, secret }`, and each post Arky sends to a rule's `url` is `{ id, type, timestamp, tenant_id, tenant, user, data }`. `user` is `null` when the event names no user, `{ id, tenant_id }` when it names one by id only (a Private form's `form_submission.created` and `stage_changed`, every `form_submission.deleted`, `user.erased`, and a user that is gone), and otherwise `{ id, tenant_id, emails, phones }` with the user's confirmed contacts. No post's `data` carries `notify_user`: `order.cancelled`, `refund.succeeded`, `fulfillment.ready`, `fulfillment.dispatched` and `fulfillment.delivered` leave it out.
- **Invoices.** An Order has at most one live invoice plus its credit notes; placing it does not create a draft. `eshop.order.invoice.find({ tenant_id, order_id?, limit?, cursor? })` lists documents and `get({ tenant_id, invoice_id })` reads one. `findUnissued({ tenant_id, reason, limit?, cursor? })` lists obligations for one required reason and supplies a read-only `explanation`: ready, paused, awaiting an outside number, or blocked with a code and message. `issue({ tenant_id, order_id, buyer, memo })` issues against the Order, with `buyer` chosen from the Order or supplied explicitly and `memo` set to none or text. `attachOutside({ tenant_id, order_id, number, document })` also addresses the Order. `detachOutside({ tenant_id, invoice_id, expected_updated_at })` returns the renewed waiting obligation or `null`; a credited outside document cannot be detached or replaced. `createOutsideCreditNote({ tenant_id, invoice_id, id, order_credit_id, number, document })` retains that invoice relationship. `reissue({ tenant_id, invoice_id, expected_updated_at, reversal_id, new_invoice_id, reason, buyer, memo, void_credit_ids })` returns `{ reversed, reversal, invoice }`. Issued documents keep their frozen facts. `tenant.seller` owns legal and payment-reference details. `tenant.invoicing.set({ tenant_id, expected_updated_at, invoicing })` selects `{ type: "none" }`, `{ type: "outside" }` or `{ type: "arky" }`; an eligible Arky seller uses one annual Tenant invoice counter, managed through `tenant.invoiceCounter.find` and `confirm`. `eshop.payment.record({ tenant_id, order_id, fiscal_device_id, payments })` returns `{ payments, fiscal_receipts }`. `eshop.order.fiscalReceipt.issue({ tenant_id, order_id, fiscal_device_id })` creates the receipts currently due on that device.
- **Fiscal receipts and devices.** Every `FiscalReceipt` carries its frozen `print` decision, `at_desk` or `not_printed`, and the desk agent's claim answers `buyer_present` as `print === "at_desk"`. An `advance` names its `chain`: `{ type: "goods" }` or `{ type: "target", target }`. `eshop.order.fiscalReceipt.settle({ tenant_id, fiscal_receipt_id, outcome })` takes `{ type: "issued_on_other_device", number, issued_at }` for a requested TaxCore receipt or a requested receipt of a `manual` FBiH device, `{ type: "written_by_hand", hand_number, written_at }` for a requested receipt of an FBiH printer, which the printer then prints, and `{ type: "not_issued" }` for an `unknown` receipt or a `print_failed_after_hand` one, which the printer then prints again. The other hand path answers `409 FISCAL_RECEIPT.HAND_PATH_MISMATCH`. A restore holds every active fiscal device: its `status` is `held_after_restore` and its readiness `{ type: "not_ready", reason: "held_after_restore" }`, it sends nothing, and a desk agent's claim answers `409 FISCAL_RECEIPT.DEVICE_HELD`. Only the tenant owner releases it with `tenant.fiscalDevice.release({ tenant_id, id, expected_updated_at })`, which answers the device; an archived device answers `409 FISCAL_DEVICE.ARCHIVED`. A TaxCore claim's `request` is `{ type: "tax_core", body }`, the body the box takes: `body.invoiceRequest` holds the invoice, with `dateAndTimeOfIssue` on an advance paid by bank transfer and `referentDocumentNumber` and `referentDocumentDT` together when the receipt names an earlier one, and beside it an advance settle carries `advanceFinal: true` and a final `advanceFinal: true`, `advancePaid`, `advanceTax`, `advanceLastInvoiceNumber` and `advanceLastInvoiceDateTime`. The agent reports the box's `sdcDateTime` text as the answer's `sdc_date_time`, and a `done` TaxCore receipt keeps it next to `signed_at`. A Croatian receipt freezes, when it is made, its `seller` (`name`, `address`, `oib`), its `cashier` (the staff member's name, or `Online` for an automatic save) and its `payment_method` (`cash`, `card`, `transaction_account` or `other`). Arky stops sending an offline Croatian receipt again at its `clearance_due_at`; past it, `eshop.order.fiscalReceipt.deliver({ tenant_id, fiscal_receipt_id })` sends it once more by hand and answers the receipt. The same call on an OFS cloud receipt still `requested` once its automatic tries have ended, `limits.fiscal.cloud_tries_seconds` after the receipt was made (24 hours by default), queues one more send and answers the receipt as it is, still `requested`. Any other receipt, or one before then, is refused with `409 FISCAL_RECEIPT.NOT_DELIVERABLE`, and a held device with `409 FISCAL_RECEIPT.DEVICE_HELD`. A desk PC works through `createFiscalDeviceAgent({ apiUrl, tenantId, token, redirect? })` from `arky-sdk/admin`, with the device key the owner made; `redirect` goes to every request's `fetch` (`"follow"`, as every client does, when it is absent), so a desk app that must not follow a redirect names `"error"`, which ends such a request as `ArkyNetworkError` `network`, or `"manual"`, which ends it as `unreadable_answer` with the answer's `statusCode`. Every staff receipt answer (`find`'s items, `get`, `copy`, `correct`, `settle`, `deliver` and `issue`) is a `FiscalReceiptDetail`: the receipt with `deliverable`, true exactly when `deliver` would take it now, worked out on each answer; offer the action only then. The desk agent's claim and report and `eshop.payment.record`'s `fiscal_receipts` answer the plain `FiscalReceipt`. `eshop.order.fiscalReceipt.find` lists the receipts of up to 100 distinct Orders with `order_ids`, Order by Order in the order named and each Order's oldest first, or the tenant's receipts, the `open` ones alone with `open: true`, within `created_at_from` and `created_at_to` (epoch milliseconds, both inclusive); `order_ids` with `open` or with the range answers `400`.
- **Money left on an Order.** The admin `eshop.order.get` answers the Order with `money_left`: `{ type: "shown", credit_left, refund_allocation_maximums }` for a caller who reads Orders or Payments, and `{ type: "not_shown" }` for one who reaches the Order only through a Bookings scope. `credit_left` lists each target with money left as `{ target, subtotal, total }`: `subtotal` is the most a `part` credit may take and `total` what a `remaining` credit gives back, per unit for a product `span` and for the whole booking, rental-use line or delivery group. `refund_allocation_maximums` lists each Active credit's allocation a new refund may still name, `{ order_credit_id, order_credit_allocation_id, target, maximum }`, net of the refunds that succeeded or are in flight on it. The credit and refund writes use the same rules, so a page shows the limit Arky enforces.
- **Payment lists.** `eshop.payment.find` takes `order_ids` (up to 100 Orders), `created_at_from` and `created_at_to` (inclusive), a recorded payment's `method` (`cash`, `card`, `bank_transfer` or `other`), `cashier_identity_id` (the member that recorded it) and `tenant_location_id` (the Order's place of sale), each combining with the others.
- **Voiding a payment.** Every staff payment answer (`eshop.payment.get`, `find` and `record`, and the admin `eshop.order.findPayments`) carries `void`, the answer `eshop.payment.void` would give now: `{ type: "available" }`, `not_recorded` (card money is refunded instead, `400`), `voided` (`PAYMENT.VOIDED`), `refunded` (a refund is requested or sent, `PAYMENT.REFUNDED`) or `receipted` (a fiscal receipt names it, `PAYMENT.RECEIPTED`). Offer Void only on `available`. Storefront payment copies have no `void`.
- **Refunds.** `eshop.payment.allocateRefund({ tenant_id, payment_id, refund_id, expected_updated_at, application })` explains a refund Stripe started, as `{ type: "commercial_credit", allocations }` or `{ type: "excess_collection", reason }`; the refund's `allocated` source then carries that `application`, and a second allocation answers `409 PAYMENT.REFUND_ALLOCATED`. Each refund on a staff payment names its `type`: `stripe` (one Arky sent, with its `request`), `stripe_dashboard` (one Stripe reported that Arky didn't send, with its `source`, `unallocated` or `allocated`, the only kind `allocateRefund` takes), `monri` or `recorded`; the buyer's copy is unchanged. `recordRefundReceipt` records a recorded refund as `{ type: "sent", reference, method }`, where `method` is `{ type: "cash" }`, `{ type: "card" }`, `{ type: "bank_transfer" }` or `{ type: "other" }`, and later as `{ type: "returned", reference }`; the refund's `sent` status keeps the method. The buyer's copy from the storefront's `eshop.order.findPayments` and `getPayment` names the same `method` on `sent` and on `returned.sent`, and leaves out each part's `reference` and who recorded it.
- **Monri.** `tenant.provider.replaceMonriMerchantKey` gives a Monri login a new merchant key, and `eshop.payment.recordMadeRefund` records a refund already made in Monri's back office.
- **Support.** `support.conversation.assign({ expected_assigned_identity_id, assigned_identity_id })` and `selectReplyEmail({ expected_message_rule_id, message_rule_id })` name the value they read. `reply`, `resolve` and `sendSms({ tenant_id, conversation_id, id, newest_message_sequence, text, resolve? })` name the newest message the person read as `newest_message_sequence` (`null` when the thread has none); a newer one answers `409 GENERAL.CONFLICT`. `markRead` and `markUnread({ tenant_id, conversation_id, sequence })` move the tenant's read position. A thread's `subject` sits in its `type` (`chat`, `email` and `chat_and_email` have one, `phone` none), and it has `tenant_read` and `unread`, which the Server works out for the tenant's side: whether a message from the user's side follows `tenant_read`. Every conversation names its `desk_id` and its `participants`, a map from the person's identity id or the assistant's id to `{ type: "user", read }` (its one user), `{ type: "member", read }` or `{ type: "assistant", has_turn }`, each `read` that participant's own read position and `has_turn` true for the one assistant answering now, at most one; members who read through their roles are not listed and share `tenant_read`. While an assistant answers, the conversation's `state` is `{ type: "assistant", assistant_id, flow }`. `addParticipant({ tenant_id, conversation_id, participant })` lists `{ type: "member", identity_id }`, a member of the tenant (`409 CONVERSATION.PARTICIPANT_NOT_MEMBER`), or `{ type: "assistant", assistant_id }`, an active chat assistant of the conversation's desk (`409 CONVERSATION.ASSISTANT_NOT_ALLOWED`; a conversation with no chat answers `409 CONVERSATION.NO_CHAT`), which takes the turn of a conversation that waits or is with another assistant. `removeParticipant({ tenant_id, conversation_id, participant_id })` takes a member or an assistant off (the user stays, `409 CONVERSATION.USER_STAYS`), and `handBackToAssistant({ tenant_id, conversation_id, assistant_id })` hands a waiting conversation, or one with another assistant, to a listed assistant (`409 CONVERSATION.ASSISTANT_NOT_LISTED`; while a flow runs, `409 CONVERSATION.FLOW_RUNNING`; a resolved one, `409 CONVERSATION.ENDED`); each answers the conversation. `ConversationRefusalCode` lists the codes conversation calls refuse with. `support.conversation.find` takes `desk_id` (one desk's threads), `unread` (`true` or `false`) and `unassigned: true` (threads with no assignee; with `assigned_identity_id` it is refused with `400`). It waits as `waiting_for_tenant` with its `reason` (`message`, `booking_change_requested`, `callback_requested` or `reopened`), and a `phone` thread holds `sms`, `reminder`, `booking_response` and `call` messages. An SMS is refused with `CONVERSATION.NO_PHONE` or `CONVERSATION.SMS_NOT_SET_UP`. `startChat({ tenant_id, id, message_id, desk_id, identity_id, language, subject, text, files? })` starts a chat at one desk with a user whose first message is the staff reply (`startEmail` names its `desk_id` too), shown in the user's own chats. `reply` and `startChat` take `files` (`File[]`) for a reply delivered to the chat alone and send one multipart request; files with an emailed reply are refused with `CONVERSATION.FILES_CHAT_ONLY`, and a `reply` message keeps its files in its `delivery`, `{ type: "chat", attachments }`. `sendUserSms({ tenant_id, identity_id, desk_id, id, text, resolve? })` texts a user straight into their Phone thread on that desk, which it opens when they have none there, under the same rules as `sendSms` but naming no message. `reopen({ tenant_id, conversation_id, newest_message_sequence })` makes a resolved conversation wait for the tenant again as `reopened`, without a message.
- **Desks.** A desk is where conversations start and who answers them: `support.desk` (`create`, `update`, `get`, `find({ key?, query?, sort_field?, sort_direction?, limit?, cursor? })`, `delete`, under the app's id and a `key`) holds its `starts`, its `steps` and its `assistants`. A desk's `starts` may hold `{ type: "phone", phone_number_id, language, start_step_key }`, one desk per phone line (`409 DESK.PHONE_NUMBER_TAKEN`). A phone start reaches only `phone_say` (`prompt`, `next_step_key`), `phone_menu` (`prompt`, `options` of `{ digit, next_step_key }`, digits 0 to 9, and `no_answer_step_key`; the caller has the configured seconds to press a digit), `phone_ring` (`number`, `ring` in milliseconds within the configured bounds, 5 to 60 seconds in production), `phone_assistant`, `open_hours` (`hours`, whose windows are `{ from, to }` times of day in milliseconds, `open_step_key`, `closed_step_key`), `hand_to_tenant` and `resolve`. A `prompt` is `{ type: "speak", text }`, with text in the start's `language` and only in languages Twilio's voices speak (`409 DESK.NO_TWILIO_VOICE`), or `{ type: "play", media_id }`, a Public MP3 or WAV file of the tenant played to the caller in every language (`409 DESK.PROMPT_NOT_AUDIO` for another kind of file); while a desk plays a file, deleting it answers `409 REFERENCE.STILL_REFERENCED`. A call whose recording is gone fails that step with `prompt_recording_missing` and waits for the tenant's callback. `media.findVoices({ tenant_id, provider_id, limit?, cursor? })` lists one ElevenLabs login's voices as `{ voice_id, name, preview_url, languages }`, and `media.speak({ tenant_id, media_id, text, language, login, voice })` records a text in one of the tenant's languages as a Public MP3 under the app's `media_id` (its `alt` keeps the text), which a prompt then plays as `{ type: "play", media_id }`; the same `media_id` again answers that media while `text` and `language` are the same, and `409` for another `text` or `language`. A chat reaches `chat_assistant` (`assistant_id`, `hand_over_step_key`). Beside `hand_to_tenant`, a flow may end in `hand_to_members` (`identity_ids`): those members become `member` participants and the conversation waits for them. A hand-over naming someone who isn't an active member of the tenant is refused with `409 DESK.NOT_A_MEMBER`, and removing a member a desk hands to answers `409 REFERENCE.STILL_REFERENCED` until the desk changes. `phone_assistant` holds `assistant_id`, `greeting`, `voice` (`{ type: "eleven_labs", voice_id }`, one of the login's voices), `recording` (`{ type: "off" }` or `{ type: "keep", period }`, a number of days from 1 to the configured 365 in production) and `transfer_step_key`. `assistant_id` names one of the desk's `assistants`, a map from the app's assistant id (a UUID v4, or `create` and `update` throw a `TypeError`) to `{ key, status, login, languages, instructions, tools }`; `status` is `{ type: "active" }` or `{ type: "paused" }`, and `support.desk.pauseAssistant({ tenant_id, desk_id, assistant_id })` and `resumeAssistant` change it with one small write that answers the desk. `login` names the login it runs on, `{ type: "tenant", provider_id }` for one of the tenant's providers or `{ type: "network", provider_id }` for one of its network's: an ElevenLabs login (`eleven_labs` or `arky_eleven_labs`; a test tenant names only its `arky_eleven_labs`, `409 TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_ELEVENLABS`), or for a chat assistant, which answers in text only, an Anthropic one (`anthropic` or `arky_anthropic`); a `phone_assistant` on an Anthropic login is refused with `409 DESK_ASSISTANT.PHONE_NEEDS_ELEVENLABS`. Whoever may save desks picks it from `tenant.provider.findLogins({ tenant_id, limit?, cursor? })`, the tenant's own providers, and `tenant.provider.findNetworkLogins({ tenant_id })`, the network's `resend`, `twilio`, `eleven_labs` and `anthropic` logins the tenant may use (none for a test tenant), each as `{ id, type, status }` with no secret or setup detail. `tools` maps each tool's key, which is its name to the model, to a tool with its settings: `{ type: "find_items" | "find_slots" | "book", sales_channel_id, market_id, package_id }`, `{ type: "order", sales_channel_id, market_id, package_id, place_of_sale }`, and `find_locations`, `find_entries`, `find_orders`, `read_user`, `save_user`, `save_entry`, `move`, `cancel` and `confirm_attendance`. A key is letters, digits, `_` and `-`, at most 128 (`409 DESK_ASSISTANT.TOOL_KEY_INVALID`), and `hand_over` is reserved (`409 DESK_ASSISTANT.TOOL_KEY_RESERVED`); the Server checks both, not the SDK. An assistant on an ElevenLabs login holds each type once (`409 DESK_ASSISTANT.TOOL_TYPE_REPEATED`), one on an Anthropic login several of one type, and a `book` needs a `find_slots` and an `order` a `find_items` on the same ids (`409 DESK_ASSISTANT.TOOL_WITHOUT_FIND`). An assistant's offer names the tool that made it as `tool_key`. An `order` tool's `place_of_sale` is `{ type: "none" }` or `{ type: "tenant_location", tenant_location_id }`, the place of sale of the orders it places (a branch of another tenant answers `404`, a Deleting one `409 REFERENCE.DELETING`, and deleting a branch an assistant names `409 REFERENCE.STILL_REFERENCED`). An Active assistant whose login holds no agent, or no ElevenLabs id for one of its `tools`, is refused with `409 DESK_ASSISTANT.NOT_READY`; a login set up again holds all thirteen. What its tools read and change follows the roles of its own membership, `tenant.assistantMembership` (none of them holding `admin`). A paused assistant keeps every setting and answers nothing: a call goes straight on to `transfer_step_key`, and a chat's next user message goes on to `hand_over_step_key`. On the network's login, an assistant whose tenant has used up its plan's month limit, `assistant_seconds_month` on ElevenLabs or `model_tokens_month` on Anthropic, fails its step with `assistant_limit_reached`. An active assistant needs its login active and `ready` (`DESK_ASSISTANT.NOT_READY`); a paused one only needs a login the tenant may use, and each tool's sales channel must sell in its market (`DESK_ASSISTANT.MARKET_NOT_LISTED`). Any active member of the tenant reads its desks with `support.desk.find` and `get`; creating, changing and deleting them needs `support`. A save checks its whole desk and answers `400 GENERAL.VALIDATION_FAILED` with each fault at its place: a step naming an assistant the desk doesn't hold at `steps.<step>.assistant_id`, an assistant key that isn't a key at `assistants.<id>.key`, an assistant with no languages, one named twice or one the tenant doesn't have at `assistants.<id>.languages`, and instructions over the configured length at `assistants.<id>.instructions`. Two assistants of one desk with one `key` answer `409 DESK_ASSISTANT.KEY_TAKEN`, an assistant id another desk of the tenant holds `409 DESK_ASSISTANT.ID_TAKEN`, and a login that is neither ElevenLabs nor Anthropic `409 DESK_ASSISTANT.LOGIN_UNSUPPORTED`. A desk a conversation was started at or a booking reminder names can't be deleted, and an assistant can't leave its desk, by a save or a delete, while a conversation lists it or a live call runs it: each answers `409 REFERENCE.STILL_REFERENCED`, whose message names the holder, such as `conversation '<id>' retains the assistant <assistant_id>` or, for a live call, `conversation_message '<id>' retains the assistant <assistant_id>`.
- **Phone calls.** `support.call.find({ tenant_id, outcomes?, waiting_callback?, phone_number_id?, query?, limit?, cursor? })` lists calls as `{ call, identity_id, waiting_callback, access }` under the tenant's conversations scope, `access` being `"read"` when the caller may open that call and `null` when not; `outcomes` takes the call outcomes and `missed`. `call` is the call message without its transcript, as every message read shows it, and a `spoken` confirmation's `caller_text` is blank there too. `support.call.get({ tenant_id, conversation_id, message_id })` reads the call with its transcript, and `getRecordingLink` answers `{ url, expires_at }` for five minutes while the recording is `stored` (`CONVERSATION.NO_RECORDING` otherwise). A recording whose copy never reached Arky ends `not_received` with its `at` once its keep period ends, and one Twilio refused to delete is `delete_failed` with its `recording_sid` and `error`. Both need a `calls` permission that covers the call's line and user, which `admin` doesn't hold. Each read the permission allows or refuses writes an audit row (`call_read` or `call_recording_read`). `counts.getReport` reads `calls_by_outcome_day` (one outcome per segment), `missed_calls_day` and `call_seconds_day`. A call's `state` names its `handler` once connected, its `assistant_session` says whether an assistant took it, each transcript line's `at` is milliseconds from the call's start, and a flow's `failure` is `{ type: "none" }` or `{ type: "failed", step_key, reason, at }`. While ElevenLabs holds an assistant call's conversation, its `elevenlabs_conversation` is `{ type: "kept", login, conversation_id }`, `login` the assistant's `{ type, provider_id }`; a wiped call stays as a `wiped_call` message, naming its `elevenlabs_login`, until its `delete_at`. Twilio and ElevenLabs posts about calls are read and settled per login: `support.twilioPost` and `support.elevenLabsPost`, each with `find({ tenant_id, provider_id, status, limit?, cursor? })` and `resolve({ tenant_id, id, expected_updated_at, resolution, reason? })`, where `resolution` is `apply` or `ignore`.
- **SMS and phone lines.** A tenant's SMS senders and phone lines sit on a Twilio login it may use, its own (`tenant.provider.connectTwilio({ tenant_id, id, account_sid, auth_token })`) or its network's, named by its `provider_id`: `connectSmsNumber({ tenant_id, id, provider_id, number })` and `connectSmsName({ tenant_id, id, provider_id, name })` add a sender on it. A test tenant connects only Arky's Twilio twin, keylessly (`connectArkyTwilio({ tenant_id, id })`), and its senders and lines sit on it; `connectTwilio` on a test tenant answers `409 TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_TWILIO`, and `connectArkyTwilio` on a live tenant `409 TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT`.
- **The Anthropic login.** A live tenant may connect its own Anthropic key (`tenant.provider.connectAnthropic({ tenant_id, id, api_key })`) and give it a new one with `replaceAnthropicKey({ tenant_id, id, expected_updated_at, api_key })`, which only the tenant's own Anthropic login takes (`409 TENANT_PROVIDER.NOT_ANTHROPIC` for any other login, the twin included); a test tenant connects Arky's Anthropic twin keylessly (`connectArkyAnthropic({ tenant_id, id })`), which a live tenant can't (`409 TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT`). Only the tenant owner makes these changes. A network connects its own with `network.provider.connectAnthropic({ network_id, id, api_key })` and gives it a new key with `replaceAnthropicKey({ network_id, id, expected_updated_at, api_key })`. A chat assistant and the write call run on it.
- **The assistant's ElevenLabs login.** A live tenant may connect its own ElevenLabs account (`tenant.provider.connectElevenLabs({ tenant_id, id, api_key, region })`, `region` one of `global`, `us`, `eu`, `in` and `sg`), and a test tenant Arky's ElevenLabs twin keylessly (`connectArkyElevenLabs({ tenant_id, id })`), which has no region. Arky then sets up the agent and its tools there: the provider's `setup` goes from `waiting` to `ready` (with `agent_id`, `tools` and `at`) or `failed`, and `setUpElevenLabsAgain({ tenant_id, id, expected_updated_at })` repeats it from `ready` or `failed`. A test tenant's phone assistant may also run on a real ElevenLabs login, the tenant's own `connectElevenLabs` account or its network's login, which `findNetworkLogins` lists for it; its chat assistant runs only on the twin (`409 TENANT_PROVIDER.TEST_TENANT_NEEDS_ARKY_ELEVENLABS`), and a live tenant can't connect the twin (`409 TENANT_PROVIDER.ARKY_PROVIDER_NEEDS_TEST_TENANT`). `replaceTwilioAuthToken` changes a Twilio login's token; only the tenant owner makes these changes. `tenant.phoneNumber.create({ tenant_id, id, provider_id, number })` adds a phone line in E.164 form; its `setup` goes from `waiting` to `ready` or `failed`, and `setUpAgain` retries it. Any active member of the tenant reads its lines with `tenant.phoneNumber.find` and `get`. `tenant.phoneNumber.delete({ tenant_id, id, expected_updated_at })` answers `{ deleted: true }`. While a desk's phone start names the line or a live call runs on it, it is refused with `409 REFERENCE.STILL_REFERENCED`, whose validation errors are `holder_type` (`desk` or `conversation_message`) and `holder_id`; while the tenant's SMS sender names it, with `409 PHONE_NUMBER.USED_AS_SMS_SENDER`. A role's `calls` permission doesn't hold it: deleting the line takes it out of every such permission.
- **Broadcast wording.** An email broadcast holds its own wording: `type: { type: "email", email: { email_address_id, from_name, reply_to_address_id, email_layout_id, default_language, content }, audience }` for create and update, and a phone broadcast `{ type: "phone", content, audience }`, each language's `{ viber, whatsapp, sms }`. Reads keep the same wording beside the audience and status. Scheduling freezes reviewed content in the status.
- **Sent history.** `notification.outgoingMessage.find` lists the tenant's emails, phone messages and webhook posts, one flat `type` per kind of send (`event_email`, `event_phone`, `order_booking_item_reminder_phone`, `broadcast_phone`, `webhook` and so on), each naming the message rule or broadcast it came from. `to` takes an email address or an E.164 number, and `order_id` goes only with `type: "order_created_resend_email"`: it finds that Order's confirmation resends. A phone message's `status` is `phone_waiting`, `phone_sending`, `phone_accepted` (with its `delivery`), `phone_not_sent` (with its `reason`) or `phone_unknown`, each naming the login it goes through: `{ type: "viber", provider_id }`, `{ type: "whats_app", provider_id }`, `{ type: "tenant_sms", provider_id }` or `{ type: "network_sms", provider_id }`. A webhook post's is `webhook_waiting`, `webhook_sending`, `webhook_retrying`, `webhook_acknowledged` or `webhook_unacknowledged` (with its `reason`). A send on the network's login that the tenant's plan keeps off it, or whose month limit is used up, is not sent, with the reason `network_login_not_in_plan` or `month_limit_exceeded`, as a phone message's `{ type }` and an email's `reason` text. A phone message past the day's limit of the tenant's plan (`phone_messages_day`, a `DayFeatureType`, `{ type: "unlimited" }` or `{ type: "max", count }`) is not sent, with `message_budget_reached`.
- **Message rules.** Each automatic message is one `notification.messageRule` record that holds its own wording: `create({ tenant_id, id, name, type, status })` with a flat `type` such as `{ type: "order_created_email", tenant_id, email }`, `{ type: "order_booking_item_confirmed_phone", tenant_id, content }` or `{ type: "order_booking_item_reminder_phone", tenant_id, before, services, desk_id, content }`, and `status: "active" | "paused"`; a read answers `status` as `{ type: "active", since }` or `{ type: "paused" }`. An email kind holds `email: { email_address_id, from_name, reply_to_address_id, email_layout_id, default_language, content }`, where `content` maps each language to `{ subject, preheader, html, text }`. A phone kind holds `content`, mapping each language to `{ viber, whatsapp, sms }`: Viber and WhatsApp send an approved template (`{ type: "approved", name, values }`) and SMS a `{ type: "text", text }`, each `{ type: "none" }` to skip that channel, and the network's `phone_order` says which channel is tried first. Alerts to the tenant team also hold `recipients`, `{ type: "role", role_id, language }` or `{ type: "email", email, language }`, and a phone alert a role or `{ type: "assigned_member" }`. A form's emails are rules that name its `form_id`: `form_submission_created_email`, `form_submission_stage_changed_email` and `form_submission_created_alert_email`. A booking reminder names the `desk_id` whose phone thread holds the sent reminder and the patient's answer; when its replies arrive at another desk's start, through the email's reply-to address or the tenant's SMS line, the save is refused with `409 MESSAGE_RULE.REMINDER_DESK_ELSEWHERE`. `MessageRuleRefusalCode` lists the codes a save refuses with. Lengths of time are milliseconds (`before`, `after` on the after-visit messages, `at` on the daily overview) or whole days (`after` on the offer reminder, `after_visit` on recalls); `services` is `{ type: "all" }` or `{ type: "ids", booking_service_ids }`. A message with no rule, or a paused one, sends nothing. Reminders, recalls, after-visit messages, form rules, conversation message emails and webhooks may have several rules; every other kind has one per tenant (`409 MESSAGE_RULE.TYPE_TAKEN`). `find({ tenant_id, type?, limit?, cursor? })`, `get`, `update` (it sends the whole `name`, `type` and `status`, and a different type name is refused with `MESSAGE_RULE.TYPE_CHANGED`) and `delete({ tenant_id, id, expected_updated_at })` complete it. The network's own sign-in, code, invite and login-change messages are `network.messageRule` records, with `find`, `findStarters`, `get`, `create`, `update`, `delete` and `preview` under `network_id`.
- **Wording, preview and test.** `notification.messageRule.findStarters({ tenant_id })` answers each kind's starter wording as a plain array, with the `allowed_fields` its wording may print and the `list_fields` it may loop over; a wording that prints another field is refused, and a starter is never saved by itself. `preview({ tenant_id, id, language, wording })` renders the saved rule with its type's sample data, as `{ type: "email", language, subject, html, text }` or `{ type: "phone", language, viber, whatsapp, sms }`; `wording` is `main`, or `code` or `link` for a cart confirmation rule. `test({ tenant_id, message_rule_id, id, language, wording })` sends an email rule's wording, with its sender and layout, to the signed-in member's own sign-in email as a `message_rule_test_email`; a webhook rule's test posts a test event, and a phone rule has none (`409 MESSAGE_RULE.WRONG_TYPE`). `sendBookingReminder({ tenant_id, order_id, order_booking_item_id, message_rule_id })` sends one booking's reminder now and answers `{ type: "sent", outgoing_message_ids }` or `{ type: "skipped", reason }`. `notification.layout.find` answers `EmailLayoutSummary` rows (`languages` in place of `content`) and `broadcast.find` answers `BroadcastSummary` rows, whose status has no copied `content`, and reads up to 100 broadcasts by `ids` alone; `get` reads the whole record.
- **Suppressions.** `identities.suppression` lists one row per destination and kind: `email_unsubscribe`, `email_block`, `email_hard_bounce`, `email_complaint`, `sms_block` and `sms_opt_out`. Staff record them with `blockEmail`, `recordUnsubscribe` and `blockSms`, and release them with `unblockEmail`, `recordResubscribe` and `releaseSms`, each with a `note`.
- **Member terms.** `eshop.packageMember.reviewTerms` and `changeTerms` send the whole accepted `terms`, its `purchase_order_number` included (`null` for a person's membership). A terms record answers its rental items without `tax_category_id` (`PackageMemberPackage`, the buyer's `PackageMemberSelfPackage`), and a change sends its terms in the same shape (`PackageMemberAcceptedTerms`); the cart's package lines keep `tax_category_id` (`PackageSnapshot`). The tenant team never makes a renewing membership's next renewal charge more (`PACKAGE_MEMBER.HIGHER_PRICE`, see [Changing a package](#changing-a-package)).
- **Form stages.** A form's `stages` are optional. Each stage is `{ id, key }`; the email a submission's user gets when it moves to another stage is the form's `form_submission_stage_changed_email` rule, whose wording can test `stage.id`. A submission's `stage` is `{ type: "none" }` or `{ type: "at", stage_id, changed_at }`, the storefront copy's `stage_id` is `null` at no stage, and `forms.findSubmissions` filters with `stage`: a stage id, or `"none"`. `forms.changeSubmissionStage` names the stage it read as `expected_stage`.
- **Stage-change notes.** A stage change that names a note writes it with the target `{ type: "form_submission_stage_change", form_submission_id, changed_at }`, the change it explains, and the submission's `stage_history` names no note. The note lists with the submission's notes and its author can edit it, but deleting it is refused with `NOTE.STAGE_CHANGE_REASON`.
- **Collection cleanup.** `content.collection.getCleanup({ tenant_id, id })` shows a deleting collection's cleanup: `running`, or the entry or collection where it stopped with what blocks it.
- **Bookings.** A booking service has its `length` and `slot_interval` in milliseconds, a `booking_window` (`opens`: `{ type: "any_time" }` or `{ type: "before_start", period }`, and `closes_before_start`) and `user_changes` (`{ type: "not_allowed" }` or `{ type: "until_before_start", period }`), every period in milliseconds. A booking resource has no type; its `hours` hold windows `{ tenant_location_id, from, to }`, so one resource works at several branches, and its `daily_limits` cap bookings of a service a day (`{ booking_service_id, bookings }`). A booking offering joins a service to the resources it may use (`resources`: `{ type: "category", category_id }` or `{ type: "ids", booking_resource_ids }`), its `times` (`{ from, to }` times of day), its branches (`locations`: `all`, `ids` or `elsewhere` with one `tenant_location_id`), its `hours` (`all`, or `only` with its own hours) and its `add_ons` (`{ id, booking_service_id, resources, from }`, an extra service booked from `from` into the visit). `bookingService.getAvailability` reads one branch (`tenant_location_id`). `eshop.order.findBookingItems` rows carry the Order's `order_blocks`, `source`, `sales_channel_id`, `booking_line_count` and `live_invoice` (or `null`), and the list takes `tenant_location_id` (the line's own branch) and `not_invoiced: true` (attended lines whose Order has no live invoice). `eshop.order.findBookingReminders({ tenant_id, order_id, order_booking_item_id })` answers, for each active reminder rule covering the line's service, `{ message_rule_id, result, sent_at }`, where `result` is `null` until a reminder was made for the line's current start. Staff change a sold line with `eshop.order.updateBookingItem({ tenant_id, order_id, order_booking_item_id, expected_updated_at, update, notify_user })`, where `update` is `start`, `length`, `branch`, `offering`, `resource`, `add_on` (an add-on's start and resource) or `add_add_on`, and take one add-on off with `takeOffBookingAddOn({ tenant_id, order_id, order_booking_item_id, add_on_id, credit_id, expected_updated_at })`, which credits it under the app's `credit_id`. A visit's steps go through `stepBookingItem({ tenant_id, order_id, order_booking_item_id, expected_updated_at, step })`, where `attended` and `no_show` also name the desk's `fiscal_device_id` or `null`. Every booking line call names the line as `order_booking_item_id`. `counts.getReport` reads one branch's bookings with `booking_lines_by_location_status_day`, `bookings_by_location_sales_channel_day` and `booked_minutes_by_location_resource_day`, which take `tenant_location_id`, and one booking resource's lines by outcome with `booking_lines_by_resource_status_day`, which takes `booking_resource_id`; every total, breakdown and series answers its `booking_resource_id` (or `null`). The report also reads `booking_lines_by_resource_day`, `invoices_issued_by_location_day`, `payments_by_method_day`, `payments_by_cashier_day`, `receivables_by_market_due_day` and `sales_by_package_day` by segment, `booking_lines_by_start_hour_day` by the hour a capacity-holding line starts on its branch's clock (`segment` `"0"` to `"23"`, day counts only; a weekday-by-hour view reads one series per hour, at most `limits.counts.report_series` series a report), and `invoiced_value_by_location_day`, `invoiced_value_by_service_day`, `paid_value_by_resource_day`, `paid_value_by_method_day` and `paid_value_by_cashier_day` within one `market_id`.
- **Reads by ids and record pages.** These lists read up to 100 records by `ids`, alone, answering them in the order named with `cursor: null` and leaving out unknown ids and other tenants' ones: `companies.find`, `companies.location.find`, `eshop.packageMember.find`, `eshop.promotion.find`, `eshop.promotionCode.find` and `eshop.bookingOffering.find` (which also takes a `limit` with `ids`). `eshop.package.findByIds({ tenant_id, ids })` answers whole packages, as `get` does, and `eshop.packageMember.findCurrent({ tenant_id, ids })` each member's current terms, as `getCurrent` does. `companies.membership.find({ tenant_id, company_id, email })` answers the open invite for that email, and `{ tenant_id, company_id, identity_id }` the user's active or disabled membership, zero or one, from Arky's own records; neither takes `role_id`, `limit` or `cursor`. `companies.find({ tenant_id, tax_registration_country, tax_registration_identifier, limit?, cursor? })`, both together and no other filter (`limit` 1 to 200), pages every company holding exactly that registration, whatever its status; the identifier matches byte for byte as it was typed. Staff member rows carry `first_order_id`, `eshop.packageMember.find` takes `renewal_type` (`never` or `every`), `findOrders({ id, sort_direction: "asc", limit: 1 })` answers a member's first Order, and the staff `eshop.order.find` lists the Orders of up to 100 members with `package_member_ids`. Booking definitions have pages read from Arky's own records, each `{ tenant_id, limit?, cursor? }` (`limit` 1 to 100, default 100): `bookingOffering.findAll` (the tenant's offerings, for code that loads them to act on them), `bookingOffering.findByService({ booking_service_id })`, `bookingOffering.findByResource({ booking_resource_id })`, `bookingService.findAll`, `bookingService.findByBlockTarget({ block_target_id })` (the services whose blocks name that form, media, entry or product), `bookingResource.findAll` and `bookingResource.findByCategory({ category_id })` (that category, not its children). A page leaves out what the caller may not read, so it can come back short. `category.getByKey({ tenant_id, key })`, `content.collection.getByKey({ tenant_id, key })` and `content.entry.getByKey({ tenant_id, collection_id, key })` read one record by its key, and `content.collection.findEntries({ tenant_id, id, identity_id?, status?, limit?, cursor? })` pages a collection's entries from Arky's own records (`limit` 1 to 100, default 20; see [Collections and entries](#collections-and-entries)). `content.entry.find` takes `status`.
- **Packages and their automatic items.** `eshop.package.create` and `update` save a package and its automatic items together: `items` is a list of operations, `{ action: "create", id, type }`, `{ action: "update", id, expected_updated_at, type }` and `{ action: "delete", id, expected_updated_at }`, where `type` is a `get_product` or `rent_product` type. A `get_product` delivery is `none`, `once_per_period` (`offset` and `window` in days) or `repeating_in_period`. A renewing package's `timing` holds `retry_offsets` and `recovery_window` in milliseconds and `reminder`, `{ type: "none" }` or `{ type: "before", period }` in days. A stay ends with `renew`, `renew_once`, `continue_without_stay` or `stop`. A `variants` minimum lists `variant_ids`, and each unit counts by its variant's `measure`, which a physical variant holds in its `fulfillment` (`{ type: "physical", shipping_profile_id, inventory_requirements, backorder, measure }`); a digital variant has none. A `schedule` that names only an end, `{ type: "scheduled", starts_at: null, ends_at }`, starts at the save's own time. `find` lists packages with `automatic_item_count` and `market_ids`, and `get` and `getByKey` answer `items` too. `eshop.package.copy({ tenant_id, id, source_package_id, source_market_id, target_market_id, cursor })` copies one market's priced items.
- **Priced items.** `eshop.packageItem` creates one per parent and market (`{ tenant_id, id, package_id, market_id, item }`), and `update` changes only its `position`. `item` is `{ type: "product", product_id }`, `{ type: "booking_service", booking_service_id }` or `{ type: "package", package_id, price: { id, amount, compare_at, changes, schedule, status } }`: a plan is listed together with its one price, `0` when the plan is free. An item's prices sit in their wrappers: a `product` item's `prices` are `{ variant_id, price }`, a `booking_service` item's `{ booking_offering_id, price }`, and a `package` item holds one `price`, which can be archived or removed with the item but never deleted alone (`PACKAGE_ITEM_PRICE.REQUIRED`). An item has no status or schedule of its own: `setAllPrices({ tenant_id, id, expected_updated_at, status, schedule })` archives or schedules all its prices at once, applying started dated changes first, and it forgets which were already archived.
- **Item prices.** Prices live inside their item and change only by named operations on `eshop.packageItemPrice`: `create`, `update` with that price's own `updated_at`, `delete` and `batch`. A price answer carries `package_item_updated_at`, the item's new version, so a later reorder gives no false stale error. `getByChoice({ tenant_id, package_item_id, sellable })` reads one item's price for one choice exactly, archived or not, and answers 404 when that choice has no price. `find` names a `package_item_id` or a `sellable` and answers `{ items, cursor }` straight from Arky's own records. A price answer names its choice as `sellable`, taken from its wrapper. `create`, `update` and `packageItem.setAllPrices` take a `schedule` that may name only an end, `{ type: "scheduled", starts_at: null, ends_at }`, which starts at the save's own time; `batch`, and a plan's price inside `packageItem.create` and `packageItem.batch`, need a `starts_at`.
- **Access rows.** `eshop.packageAccess` creates and deletes rows, never edits them, so a row has no `updated_at`: `delete({ tenant_id, id })` names only the row, and `find` lists a package's rows by `created_at`, with `sort_direction`.
- **Offerings.** `eshop.packageOffering` saves `{ key, blocks, package_ids }`. An offering has no status: each of its packages sells, takes joins and moves under its own status and schedule.
- **Promotion schedules.** `promotion.create` and `update` take a `schedule` that may name only an end, `{ type: "scheduled", starts_at: null, ends_at }`, which starts at the save's own time; a promotion read answers the saved start. A condition's list is named for what it holds: `{ type: "user", identity_ids }`, `package` with `package_ids`, `package_offering` with `package_offering_ids`, `company` with `company_ids`, `company_location` with `company_location_ids`, `market` with `market_ids` and `sales_channel` with `sales_channel_ids`.
- **Promotion limits.** Promotions and their codes use `limit: { type: "unlimited" }` or `limit: { type: "limited", max_uses: number }`. Whether a promotion or code has a cap is fixed when it is created; a later edit may change a limited cap's number. A promotion's `user_limit` caps its uses per buyer email in the same shape, and an edit may change it either way: a signed-in user counts by their verified email, a guest by the checkout's contact email. Reads return `uses`, with uncapped uses appearing after the count queue applies them. Taking or returning a use leaves the promotion and code's `updated_at` unchanged. `PromotionWebhookPayload` and `PromotionCodeWebhookPayload` carry settings, including `limit` and the promotion's `user_limit`, without `uses`.

A promotion taken through a code, capped at 1,000 uses in all and one per buyer email:

```typescript
const tenant_id = "8f2b6d41-3c95-4e07-b1a8-7d4c0e9f2b63";
const promotion = await admin.eshop.promotion.create({
  tenant_id,
  id: crypto.randomUUID(),
  key: "welcome-ten",
  blocks: [],
  activation: { type: "codes" },
  conditions: [],
  effects: [{ type: "order_percentage", id: crypto.randomUUID(), basis_points: 1000 }],
  stacking: { type: "continue" },
  priority: 0,
  limit: { type: "limited", max_uses: 1000 },
  user_limit: { type: "limited", max_uses: 1 },
  schedule: { type: "always" },
  status: { type: "active" },
});
await admin.eshop.promotionCode.create({
  tenant_id,
  id: crypto.randomUUID(),
  promotion_id: promotion.id,
  code: "WELCOME10",
  limit: { type: "unlimited" },
  status: { type: "active" },
});
```

Inventory movement reads report a warehouse unit write-off as `reason: { type: "written_off", actor, reason }`, and a fulfillment's dispatch as `reason: { type: "dispatched" }`, whose fulfillment is the movement's `action_id`. `eshop.inventoryUnit.writeOff` owns that action; manual stock adjustments keep their existing reason types. A written-off unit's `status` names where it was lost, with its ids flat: `{ type: "written_off_at_warehouse", tenant_location_id }`, `{ type: "written_off_on_rental", rental_id, fulfillment_id }` or `{ type: "written_off_at_return", return_id, tenant_location_id }`, each with `actor`, `reason` and `written_off_at`. `eshop.inventoryUnit.find` filters all three with `status: "written_off"`. `eshop.inventoryItem.find` and `eshop.inventoryUnit.find` read up to 100 records by `ids` (alone, in the order named, `cursor: null`), and `eshop.inventoryLevel.find` and `findStock` take up to 32 stock items as `inventory_item_ids`.

A fulfillment job line has no `quantity` of its own. A product line's count is the units of its `source.order_unit_spans`, and a rental line's source is `{ type: "rental_issue", rental_id, package_member_terms_id, quantity }`. The `fulfillment_job.*` webhooks carry the same lines, and the fulfillment unit helpers count the same way. `eshop.fulfillmentJob.findItems` still answers each item's `quantity`. `eshop.fulfillment.find` and `eshop.fulfillmentJob.find` take several Orders as `order_ids`; a job answers its Order's `order_number` (`null` for a rental replacement), and `eshop.return.find` rows carry `order_number` too (`null` for a rental return).

What a delete answers is what Arky answers:
- the record marked `deleting`, for records that clean up after themselves: markets, tenant locations, packages, products, booking services, offerings and resources, categories, collections, media and companies. Promotions and promotion codes answer it too, and one that is already gone answers `404`. Variants answer it, or nothing when the variant is already gone;
- `{ deleted: true }`, for inventory items, inventory levels, package item prices, package items, package accesses and package offerings, and `404` for one that is missing or another tenant's. Inventory items have only `active` and `archived` statuses; their delete removes the item and its empty levels together;
- nothing, for experiments;
- `true` or `false`, for message rules, layouts, providers and addresses;
- the note, for notes;
- `{ deleted }`, for every other delete.

## Collections and entries

Collections and entries have no type: what a collection holds is its `schema`, and who reads an entry is the roles' choice. `content.collection` makes, finds (`find` with the usual filters), reads (`get`, `getByKey`), updates and deletes collections, and `content.entry` makes, finds, reads (`get`, `getByKey`), updates, deletes and prints their entries. A field that names a person is an `identity` field, `{ type: "identity", required, on_delete }`, and its block is `{ type: "identity", value }`, the person's id or `null`; a `slug` field holds an entry's slugs, `{ type: "slug", value }` with one slug per language.

```typescript
const tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const identity_id = "07b6e8c1-4f39-4a25-89d3-2e6c1b7f0a54";
const charts = await admin.content.collection.create({
  tenant_id,
  id: crypto.randomUUID(),
  key: "charts",
  schema: [{ id: crypto.randomUUID(), key: "patient", type: { type: "identity", required: true, on_delete: { type: "delete_entry" } } }],
  blocks: [],
});

const chart_id = crypto.randomUUID();
const entry = await admin.content.entry.create({
  tenant_id,
  collection_id: charts.id,
  id: chart_id,
  key: chart_id,
  blocks: [{ id: crypto.randomUUID(), key: "patient", type: "identity", value: identity_id }],
  status: { type: "draft" },
});

const history = await admin.content.collection.findEntries({ tenant_id, id: charts.id, identity_id, limit: 20 });
const found = await admin.content.entry.find({
  tenant_id,
  collection_id: charts.id,
  filters: [{ type: "identity", key: "patient", identity_ids: [identity_id] }],
  limit: 50,
});
const printed = await admin.content.entry.print({ tenant_id, id: entry.id });
console.log(entry.access, history.items.length, history.cursor, found.items.length, printed.id);
```

- **Entries.** An entry has its `key`, unique in its collection, its `blocks`, a `status` (`active`, `draft`, `scheduled` with `publish_at`, `archived`, `deleting`, `final` with `by` and `finalized_at`, or `withdrawn` with `finalized_by`, `finalized_at`, `by` and `withdrawn_at`) and `access`, `read` or `write` for the caller. A `final` or `withdrawn` entry's `key` and `blocks` no longer change (`409 ENTRY.FINAL`, also for a save that doesn't move it), and its user sees a `final` one as an `active` one; `update` with `status: { type: "withdrawn" }` takes it back from its user and `{ type: "final" }` puts it back with its first `by` and `finalized_at`. A finished entry only moves between the two or is deleted: back to draft, active, scheduled or archived is refused with `409 ENTRY.WRONG_STATUS`, and so is withdrawing an entry that isn't `final`. `create` takes `final` but not `withdrawn` (`400 GENERAL.VALIDATION_FAILED` at `status`; `EntryCreateStatus` leaves it out), and the Server fills in who and when; an actor Arky itself is `{ type: "arky" }`, on the changes it makes by rule to a finished entry. `get`, `update` and `delete` name `tenant_id` and `id`; writes also name `expected_updated_at`. `getByKey({ tenant_id, collection_id, key })` reads one by its key.
- **One collection's entries.** `content.collection.findEntries({ tenant_id, id, identity_id?, status?, limit?, cursor? })` reads a collection's entries from Arky's own records, newest first, so a screen shows a save at once: all of them, one `status` (`final` and `withdrawn` among them, as in `content.entry.find`), or the entries whose `identity` fields name `identity_id` in every status. A status with a user is refused with `400 GENERAL.VALIDATION_FAILED`, and the params type takes one or the other. It takes no text and no filters, and a page can come back short for entries the caller's filters leave out. Text search, block filters (`{ type: "identity", key, identity_ids }` among them) and sorting are `content.entry.find`, which needs `collection_id` unless it reads up to 100 `ids`.
- **When a person goes.** Erasing or deleting an identity runs each `identity` field's `on_delete` on every entry naming them: `{ type: "delete_entry" }` deletes the entry, `{ type: "clear" }` empties the field. A required `identity` field takes `delete_entry`: a schema with a required `clear` is refused with `400 GENERAL.VALIDATION_FAILED`. A merge moves the entries to the person kept, and taking a person off the team changes no entry, so a note still shows who wrote it.
- **Printing.** `content.entry.print({ tenant_id, id })` answers the entry, like `get`, and writes one `{ action: "entry_printed", collection_id, entry_id, identity_ids }` audit row; a refused print writes a `refused` row.
- **Permissions.** `{ type: "collections", action, filters }` opens collections and their entries: `[]` every collection, also later ones; `{ type: "in_collections", collection_ids }` or `{ type: "in_collection_keys", keys }` those collections; and beside it filters on the entries' blocks by key, `text`, `number`, `boolean`, `own` (an `identity` field naming the caller itself) and `identity` with a person filter (`ids`, `with_roles`, `booked_on_resources`, `booked_on_services`, `booked_at_locations`, `in_packages`, `in_companies`, `in_categories` and the rest of `PermissionIdentityFilter`), read on the person an `identity` field names. Every filter must hold. A collection is made and deleted with an area-wide write, and its own record and schema change with an area-wide write or one whose list only names it. The owner and `admin` reach every entry and every Private file; an API token reads what its identity's roles reach, with nothing held back.
- **Files.** An entry's files are Private media it names. `content.entry.fileLink({ tenant_id, id, media_id, variant? })` answers `{ url, expires_at }` for one of them, valid for five minutes, with the entry's read reach, and writes an `entry_file_read` row naming the file. Media metadata has `visibility` and null URLs for Private files; media search lists Public files only, and a Private file is never read by id.
- **Audit log.** `tenant.auditLog.find({ tenant_id, limit?, cursor? })` reads the tenant's audit log, newest first; add `identity_id` for one person's actions, or `subject_type` with `subject_id` for one record's history (such as `{ subject_type: "entry", subject_id }` or `{ subject_type: "note", subject_id }`). Each row has its `actor`, an `action` such as `{ action: "entry_printed", collection_id, entry_id, identity_ids }`, a `result` of `allowed` or `refused`, `ip`, the client address of the staff member's or user's request that wrote it (`null` for the assistant's rows and rows written outside a request), and `at`. Only `admin` reads it. The listen and write calls write `transcription_started` and `text_written` with the `identity_ids` the caller named, desks `desk_created`, `desk_updated` and `desk_deleted` with `desk_id` (subject `desk`). Entry rows (`entry_created`, `entry_updated`, `entry_finalized`, `entry_withdrawn`, `entry_deleted`, `entry_printed` and `entry_file_read` with its `media_id`) carry `identity_ids`, every person the entry names, and no `owner`, and are filed under each of them, so `{ subject_type: "user", subject_id }` answers who printed, changed or opened a file of any entry naming that patient. Finishing an entry writes `entry_finalized`, also when a withdrawn entry is finished again, and withdrawing it `entry_withdrawn`, each in place of `entry_updated`. When a person a finished entry names is deleted, erased or merged into another, Arky writes, with the actor `{ type: "arky" }`, `entry_identity_deleted` or `entry_user_erased` with `collection_id`, `entry_id` and `identity_id`, or `entry_user_merged` with `target_identity_id` as well; other entries write no row for it. Reads and lists of entries and of form submissions write no row. A person's channels write `user_login_added` and `user_login_removed`, and a delegate given or taken writes `identity_delegate_granted` or `identity_delegate_revoked` with the `delegate_identity_id` and `identity_roles_id`. Rows about a conversation and its messages carry `identity_ids`, every user the conversation names, and rows about a user's calls and form submissions carry `identity_id`, and note rows (`note_created`, `note_updated` and `note_deleted` with `note_id`, and `note_list_read`) carry an `owner` that is a user or a company. Staff reads of a thread's messages write `conversation_message_list_read`, attachment links `conversation_message_file_read` and form file links `form_submission_file_read`, each naming the file by its `sha256`; the patient export writes `user_exported`.
- **Patient export.** `identities.export({ tenant_id, id })` answers one person's data in one JSON answer: `user`, the identity with its channels, `company_memberships`, `booking_lines`, `entries` (each with five-minute `files` links), `form_submissions` (with file links), `conversations` (messages, attachment links and call recordings), `cut` and `exported_at`. It needs an `identities` permission covering the person; each part follows its own permission, and `cut` names each part the caller's permissions or the configured size cut (`{ part, reason: "grant" | "size" }`), so a partial export never passes for a whole one. Each export writes one `user_exported` row.
- **Notes.** Existing user, company, order, conversation and form-submission note calls keep their request and response shapes. Notes are records of their own, not entries, and a tenant has no built-in Notes collection; each answers its author as `actor` and writes its own audit rows.

## Networks and tenant plans

A live tenant has `type: { type: "live", identity_id }`, naming its owner's identity, and its `network_id` on top. Its network owns its plans and its provider logins. `tenant.create({ id, key, timezone, languages, location_id, location_address, market, sales_channel, type })` opens one, where `type` is `{ type: "live", network_id, plan, owner }` and `owner` is `{ type: "caller" }` (the signed-in caller owns it) or `{ type: "email", email, language }` (the network's identity holding that email owns it). A person without a session opens their own tenant with `tenant.open`, which takes the same fields with `owner: { type: "code", session_id, code }`, a code sent at the network, and sends no credential. It answers `{ tenant, session }`: the new tenant and a signed-in session at it, which the client keeps, so the owner is signed in there. The session's PIN isn't verified yet; the owner chooses one when a route asks for it. A tenant has no main location: its creation names the id and address of its first location, keyed `default`. Platform admins manage networks, their logins and their plans through `network`. `network.tenant.find({ network_id })` lists the network's live tenants newest first, and `network.tenant.search({ network_id, query?, city?, status?, limit?, cursor?, sort_direction? })` finds them by key, the exact city of any of their active locations and status (`active`, `suspended`, `wiping`, `wiping_suspended` or `deleting`; `limit` 50 and `sort_direction` `asc` unless named). In place of `sort_direction` it takes `sort_field`, one of the month usage numbers, with the `month` it is for (`"YYYY-MM"`), and lists the tenants that used most first. The network's tenant read answers `counts` as `{ members, users }` and `usage`, one month's numbers: `{ month, assistant_seconds, model_input_tokens, model_output_tokens, transcriptions, call_seconds, sms, emails }`. A plan's `features` hold month limits, the `MonthFeatureType`s `assistant_seconds_month`, `model_tokens_month`, `transcriptions_month`, `call_seconds_month`, `sms_month`, `viber_messages_month`, `whatsapp_messages_month` and `emails_month`, beside the current-number `FeatureType`s. Each is checked against the month's count so far on the network's logins; a tenant's own logins have no month limit. A use on the network's login once the month's count reaches the limit is refused with `409 TENANT.MONTH_LIMIT_EXCEEDED`, and a limit of `{ type: "max", count: 0 }` keeps the tenant off the network's login for that use with `409 TENANT.NETWORK_LOGIN_NOT_IN_PLAN`. `tenant.usage.get` lists each with its count so far, so a usage item's `feature` is a `FeatureType` or a `MonthFeatureType`.

`network.create({ id, key, phone_order? })` makes a network. A `Network` holds `id`, `key`, `roles`, the role grants (`{ conditions, role_ids }`) that give people of the network their roles, changed with `replaceRoles`, `status`, `phone_order`, the order Arky tries `viber`, `whats_app` and `sms` in, changed with `replacePhoneOrder`, and its timestamps. Its logins are `NetworkProvider`s, which `network.provider.find({ network_id })` lists. A login's `type` is one of:

- `resend`: the network's sign-in sender, with `from_name`, `from_address` and `tenant_addresses`. `tenant_addresses` is `{ type: "off" }` or `{ type: "domain", domain }`: whether tenants may make email addresses on the network's domain. A tenant reads it with `notification.emailAddress.getNetworkDomain({ tenant_id })`.
- `stripe`: tenant billing, with `account_id`, `publishable_key` and `secret_key`, which names the key's kind, `standard` or `restricted`.
- `twilio` with `account_sid`: the Twilio login a tenant's phone lines and SMS senders may name by its `provider_id`.
- **Network wording** lives in the network's message rules, not on its logins: the code, invite, login-change and PIN-locked messages (`network_user_code_email`, `network_user_code_phone`, `network_user_invite_email`, `network_user_invite_phone`, `network_user_login_changed_email`, `network_user_login_changed_phone` and `network_user_pin_locked_phone`) and the delegate invite and change messages (`network_identity_delegate_invite_email`, `network_identity_delegate_invite_phone`, `network_identity_delegate_changed_email` and `network_identity_delegate_changed_phone`). `network.messageRule` makes and changes them.
- `eleven_labs`, with `region` (`global`, `us`, `eu`, `in` or `sg`) and `setup`: `waiting`, `ready` with `agent_id`, `tools` and `at`, or `failed` with `error` and `at`. `tools` names the assistant's tools by their ElevenLabs ids: `confirm`, `transfer` and `request_callback`, and `optional`, which maps each of the thirteen tool types (`find_items` to `order`) to its id; a login set up again holds all thirteen.
- `anthropic`, with no fields: the key a chat assistant and the write call run on.

`network.provider.connectResend({ network_id, id, api_key, from_name, from_address, tenant_addresses })`, `connectStripe`, `connectTwilio({ network_id, id, account_sid, auth_token })`, `connectElevenLabs` and `connectAnthropic({ network_id, id, api_key })` connect a login with an app-picked `id`. Connecting an active login disables the network's earlier active login of the same type. `updateResend` changes the sender fields and `tenant_addresses`. It, `replaceResendKey`, `replaceStripeKeys`, `replaceTwilioAuthToken`, `setUpElevenLabsAgain`, `replaceAnthropicKey`, `setStatus` and `delete` each name the login's `expected_updated_at`.

`network.plan.find({ network_id })` lists the plans the caller may see. A plan's `access` is `{ type: "public", price }`, a plan any tenant owner may pick, or `{ type: "network_only", price }`, a plan only a platform Admin or the network's team sees and grants (a tenant's own pick of one is refused with `409 NETWORK_PLAN.NETWORK_ONLY`). A price is `free`, `lifetime` with `amount` and `currency`, `monthly` with those fields plus `months` and `trial`, or `yearly` with `years` and `trial`; a `network_only` price may also be `outside`, which Arky never charges because the network bills the tenant itself. A renewing price requires `trial: { type: "none" }` or `{ type: "days", period }`, a number of days. Every amount is for the whole tenant. Features use `{ type: "unlimited" }` or `{ type: "max", count }`, including `test_tenants`. Move tenants off a plan before deleting it.

```typescript
const network_id = "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60";
const plan_id = "93ac1e72-8b40-42d5-a617-c49f02b8653e";
const tenant = await admin.tenant.create({
  id: crypto.randomUUID(),
  type: { type: "live", network_id, plan: { type: "free", plan_id }, owner: { type: "caller" } },
  key: "my-shop",
  timezone: "Europe/Sarajevo",
  languages: ["en"],
  location_id: crypto.randomUUID(),
  location_address: { country: "BA" },
  market: { id: crypto.randomUUID(), key: "eu", currency: "eur", tax_mode: "inclusive" },
  sales_channel: { id: crypto.randomUUID(), key: "web" },
});
```

For a paid plan, call `tenant.subscription.createCardSetup({ network_id, id, tenant_id })` with a stable app-picked id and the tenant the card is for: for a new tenant, the id its create will name, so pick the tenant's id first; for an existing tenant, a live open tenant of that network that the caller owns. Mount its answer with `mountPaymentMethodSetup`, confirm it, then create the tenant with `plan: { type: "card", plan_id, provider_id, setup_intent_id }`, naming the Stripe login the card setup answered. A platform admin may instead choose `{ type: "grant", plan_id }`.

`tenant.subscription.get({ tenant_id })` returns a flat `plan` state: `granted`, `trialing`, `active`, `paid_lifetime`, `past_due`, `trial_cancellation_scheduled`, `paid_cancellation_scheduled`, `unpaid` or `cancelled`. Every state names its `plan_id`; every state but Granted and Cancelled holds the plan's `card`, `{ type: "stripe", provider_id, stripe_customer_id, stripe_payment_method_id, brand, last4, exp_month, exp_year }`, the tenant's own Stripe customer and the card that pays. Trialing and TrialCancellationScheduled carry `trial_ends_at`; Active and PaidCancellationScheduled carry `paid_until` and the period's calendar `anchor`, and PastDue carries `paid_until`. Unpaid and Cancelled have no plan access. Test tenants use their live tenant's plan and have no subscription of their own. The network's team (`Plans` read) and platform Admins read up to 100 of the network's tenants' subscriptions at once with `network.tenant.findSubscriptions({ network_id, ids })`, a plain array in the order named; a tenant outside the network answers `404`.

- `changePlan({ tenant_id, plan_id, expected_updated_at, card? })` changes the plan, where `card` is `{ provider_id, setup_intent_id }`. There is no credit and no proration: the owner's switch from one paid plan to another charges the new plan's full price, and the tenant keeps its plan and access until that charge is paid, when the new period starts. Asking for the plan the tenant holds resumes a scheduled cancellation and drops a switch still being charged. A change by the network's team or a platform Admin is a move: the tenant holds the new plan at once with its card and period, and nothing is charged; such a move names no `card` (`400 GENERAL.BAD_REQUEST` with one). `endGrant` takes the same fields.
- `setCard({ tenant_id, provider_id, setup_intent_id, expected_updated_at })` saves a newly confirmed card setup.
- `pendingPayment({ tenant_id })` returns `{ type: "none" }`, `{ type: "stripe", payment_intent_id, publishable_key, client_secret, payment_method_id, runs_on }` for a charge whose card the owner must confirm with the bank, or `{ type: "report", payment_intent_id }` once the payment no longer waits for the owner (or the owner already reported it): the owner's "check payment" sends `reportPayment({ tenant_id, payment_intent_id })`, which marks the charge `action_reported` and answers it (`409 TENANT_SUBSCRIPTION.PAYMENT_NOT_WAITING` when no charge waits for that payment).
- `findCharges({ tenant_id, limit?, cursor? })` lists the plan's charges newest first. A `TenantPlanCharge` holds its `purpose` (`renewal`, `new_period`, `lifetime`, `switch` or `switch_lifetime`, each with its `plan_id`), `money`, `type` (`{ type: "stripe", provider_id, stripe_customer_id, stripe_payment_method_id, status }`) and `waits_for_owner`, true while the owner must act.
- `cancel({ tenant_id, expected_updated_at })` schedules the end of paid access. `grant({ tenant_id, plan_id, expected_updated_at })` is a platform-admin action; `endGrant({ tenant_id, plan_id, expected_updated_at, card? })` names the replacement plan and a card setup when needed.
- Network provider posts go to `/v1/networks/{network_id}/providers/{provider_id}/webhooks/stripe` and `/v1/networks/{network_id}/providers/{provider_id}/webhooks/resend`. `platform.stripeBillingEvent` and `platform.resendEvent` require `network_id` and `provider_id` for both `find` and `resolve`. Their types are `stripe_billing_payment_succeeded` (with `tenant_plan_charge_id`, `stripe_payment_intent_id`, `amount_received` and `currency`), `stripe_billing_payment_cancelled` (with `tenant_plan_charge_id` and `stripe_payment_intent_id`) and `network_resend`; each carries its `network_id` and `provider_id`. A Resend post's `event`, on `network_resend` and on a tenant's `tenant_resend` (`notification.resendEvent`), names a received email's sender as `from`, the address as Arky normalizes it, or `null` when the post's sender isn't a usable address; a report on an email Arky sent (`email.sent`, `email.delivered`, `email.bounced` and the rest) always has `from: null`. A billing post applied to a plan charge names it as `{ type: "tenant_plan_charge", tenant_plan_charge_id }`. A platform Admin lists the charges waiting for a person at one login with `platform.tenantPlanCharge.find({ network_id, provider_id, limit?, cursor? })` and settles one with `settle({ id, tenant_id, expected_updated_at, outcome })`, where `outcome` is `{ type: "paid" }`, `{ type: "not_paid" }` or `{ type: "refunded", stripe_refund_id }` (`409 TENANT_PLAN_CHARGE.NOT_SETTLEABLE` otherwise). A platform Admin lists one network login's other provider posts with `platform.networkProviderEvent.find({ network_id, provider_id, status, limit?, cursor? })` and resolves one with `resolve({ network_id, provider_id, id, expected_updated_at, resolution, reason? })`. A tenant's SMS report is a `twilio_sms` post.

## API tokens

A script, CI job or agent works through an API token, passed as `createAdmin({ apiUrl, apiToken })`. It acts as the identity that made it, with that identity's current roles, and history records it as the actor `{ type: "api_token", identity_id, api_token_id }`. A token client has no session and reports no `onAuthStateChanged` callbacks.

A signed-in identity makes its own:

```typescript
const network_id = "0f6a3c84-2d19-4e75-b8a1-5c9e7d3b2f60";
const live_tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const made = await admin.me.token.create({
  id: crypto.randomUUID(),
  name: "CI",
  scope: { type: "network", network_id, tenants: { type: "ids", tenant_ids: [live_tenant_id] } },
  expiry: { type: "never" },
});
if (made.type === "secret_created") console.log(made.token.token_hint, made.value.length);
```

- **Shown once.** `secret_created` carries the token and its `value`; Arky keeps only its hash, so the value can't be read again. The same create again under the same `id` answers `existing` with the token and no value, and the same `id` with anything else changed answers `409 GENERAL.CONFLICT`. `expiry` is required: `{ type: "never" }`, or `{ type: "at", expires_at }` with a time later than now.
- **Where it works.** `scope` is `{ type: "platform" }`, `{ type: "network", network_id, tenants }` or `{ type: "tenant", tenant_id }`, where `tenants` is `{ type: "all" }` or `{ type: "ids", tenant_ids }`. A token acts only where its identity belongs (`409 API_TOKEN.SCOPE`), and its identity's current access still applies to every request.
- **Listing, revoking, deleting.** `me.token.find({ limit?, cursor? })` lists the identity's tokens newest first, each with its `token_hint` and never the value. `revoke({ id, expected_updated_at })` takes effect at once and answers the revoked token; revoking it again answers `409 API_TOKEN.REVOKED`. `delete({ id, expected_updated_at })` removes a revoked token and answers `{ deleted: true }`; an active one answers `409 API_TOKEN.ACTIVE`. No call edits a token: rotate by making a new one, deploying it, then revoking the old one. An identity holds at most the configured number of tokens, revoked ones included until they are deleted (`409 API_TOKEN.LIMIT`).

## Test tenants

A test tenant belongs to a live tenant through `type: { type: "test", tenant_id }`, naming the live tenant. It inherits the live tenant's owner and plan access, and holds its own roles and memberships. Its payments and emails use test providers, and the live plan's `test_tenants` limit bounds how many children it holds; children being deleted still count until removal finishes.

Use the live tenant owner's session or an API token that reaches that live tenant. `tenant.testTenants.find({ tenant_id: live_tenant_id })` lists its children. `tenant.testTenants.findByLiveTenants({ live_tenant_ids, limit?, cursor? })` reads the children of up to 100 distinct live tenants in one page, in the order the live tenants are named; group them by `type.tenant_id`, and follow `cursor` with the same list in the same order (another list or order answers `400` on `cursor`). Each named tenant must be one whose children the caller may read, or the whole read is refused with that tenant's answer. `tenant.find({ query?, type?, status?, limit?, cursor?, sort_field?, sort_direction? })` filters by `type` (`live` or `test`) and `status` (`active`, `suspended`, `wiping`, `wiping_suspended` or `deleting`); a cursor belongs to the filters it was made with, and a page filtered from the caller's own identity roles can come back short and still carry a cursor. A test tenant cannot choose its own plan. `tenant.wipe({ id, expected_updated_at, confirmation })` clears a tenant's business data while keeping its settings, team, connections and billing; the tenant refuses ordinary use while its status is `wiping`.

The tenant's type decides which providers it may connect:

| Tenant | Card payments | Email |
|---|---|---|
| `live` | `stripe` with live keys, `monri` in `live` | `resend` |
| `test` | `arky_stripe`, `arky_monri`, `stripe` with test keys, `monri` in `test` | `arky_resend` |

Making a tenant sets up no providers, for either type. A test tenant's setup script connects them with keyless calls, and nothing picks a provider for you:

```typescript
const live_tenant_id = "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19";
const tenant = await admin.tenant.create({
  id: crypto.randomUUID(),
  type: { type: "test", tenant_id: live_tenant_id },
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
  blocks: [],
  status: "active",
  saved_card_terms: { en: "Save this card for the renewals you agree to." },
});

await admin.tenant.provider.connectArkyResend({
  tenant_id: tenant.id,
  id: crypto.randomUUID(),
  domains: ["shop.example.com"],
});
```

`tenant.provider.connectArkyMonri` and `tenant.paymentOption.createArkyMonri` take the same fields as their ArkyStripe calls. A storefront still reads `stripe` or `monri` as the option's `type`; `arky_stripe` and `arky_monri` show only on Admin's `PaymentOption`. To finish with a test tenant, call `tenant.requestDeletion`, as for any tenant. The owner's API token can close or wipe live and test tenants within its reach. Each call still needs the exact name in `confirmation` and the current `expected_updated_at`.

**Paying in a browser.** On a simulated value `mountCheckoutAction` and `mountPaymentMethodSetup` load no provider script and work on a plain `http` page. They mount a small panel in the page's own words, `simulator_texts: { title, description, complete, decline, expire, cancel }`, which the mount requires (`ArkyError` `not_ready` without them), with a button per outcome, each marked `data-arky-simulator-outcome`:

- **Stripe checkout:** `complete`, `decline` and `expire`. A click plays that outcome and then runs `onComplete`, and the mount has `type: "simulator"`. A decline leaves the page open for another try.
- **Monri:** `complete` and `decline`. A click picks the outcome, and the mount's `confirm(details)` sends it, `complete` until another is picked.
- **Card setup:** `complete`, `decline` and `cancel`. A click picks the outcome, and `confirm` sends it and throws `ArkyError` `declined` for a decline.

A site that wants its own controls checks `isSimulatedPayment` and calls `simulatePayment`. It posts to the address the answer names, with no credentials, and throws a `TypeError` before sending anything for a value that runs on the real provider:

```typescript
import { isSimulatedPayment, simulatePayment } from "arky-sdk/storefront";

const { placed } = arky.eshop.checkoutFlow({ buyer: { type: "user" }, package_id }).state.get();
if (placed && placed.payment_action.type === "stripe_embedded_checkout" && isSimulatedPayment(placed.payment_action)) {
  await simulatePayment({ simulation: { type: "stripe_checkout", action: placed.payment_action, outcome: "decline" } });
}
```

Anything but a confirmed answer throws `ArkyError` `not_confirmed`, and repeating an outcome is safe.

A pending tenant subscription payment with `type: "stripe"` and simulator `runs_on` uses `simulatePayment({ simulation: { type: "stripe_payment_intent", action: payment, outcome: "complete" } })`, which also sends the payment's card (`payment_method_id`). Its offered outcomes are `complete` and `decline`.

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
- **Calls.** `calls.start({ tenant_id, to, from })` rings one of the tenant's simulated phone lines, `from` a caller's number or `null` for a withheld one, and `calls.get({ tenant_id, call_sid })` reads it again; both answer `{ id, from, to, status, audio, created_at }`. `audio` is `{ type: "stream", url, parameters }` while the call waits at the assistant, and `{ type: "none" }` otherwise. A page can stand in for the phone: open a WebSocket to `url`, speak Twilio's media-stream messages on it with `parameters` as the start message's `customParameters`, send the microphone and play what comes back. That is how a test tenant whose phone assistant runs on a real ElevenLabs login is talked to; the twin's address carries no sound. `calls.setStatus` reports the call's status as Twilio would, and `calls.findConversations`, `calls.callTool` and `calls.finishConversation` play the assistant's side on the twin. A conversation names the `voice_id` and `max_duration_seconds` its registration named (or `null`); `callTool` takes a tool's path name (`find-items` to `transfer`) and `said` lines of `role` and `message`.
- **Planned outcomes.** `plannedOutcomes.create` makes the next matching call of one operation fail or wait, once. `matching` is `{ type: "any" }`, `{ type: "to", address }` for `send_email`, or `{ type: "payment", payment_id }`. `outcome` is `refused`, `rate_limited`, `unavailable`, `lost_response`, `delayed`, `declined`, `missing_link`, `expired_link`, or, for `send_email` only, `daily_quota_exceeded` or `monthly_quota_exceeded`, which answer Resend's `429` with that name and send nothing. The Anthropic twin (`provider: "anthropic"`) plans `create_message`, and the ElevenLabs twin also `create_single_use_token`, the listen call's token. `plannedOutcomes.find` lists the plans not used yet, and `plannedOutcomes.remove` answers `{ deleted }`.

Nothing moves the clock, so month ends and expiry dates can't be reached ahead of their date.

**Going live.** Run the setup script against the parent live tenant with live provider keys. Test data stays in its test tenant. The site's environment supplies the live tenant ID and sales-channel ID; its storefront code stays the same.

## React

`arky-sdk/react` turns the Admin or storefront client into [TanStack Query](https://tanstack.com/query) options: a page reads with `useQuery` and writes with `useMutation`. It needs `react` 19 and `@tanstack/react-query` 5, both optional peer dependencies; no other entry of the SDK loads React.

```typescript
import { QueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { createArkyReact } from "arky-sdk/react";
import type { AdminClient } from "arky-sdk/admin";

export const { ArkyProvider, useArky } = createArkyReact<AdminClient>();
export const queryClient = new QueryClient();

export function useUserPage(tenant_id: string, id: string) {
  const arky = useArky();
  const user = useQuery(arky.identities.get.query({ tenant_id, id }));
  const notes = useQuery(arky.identities.notes.find.query({ tenant_id, identity_id: id }, { staleTime: 30_000 }));
  const save = useMutation(arky.identities.update.mutation({ invalidates: [arky.eshop.order.key()] }));
  return { user, notes, save };
}
```

Render `<ArkyProvider client={admin} queryClient={queryClient}>` once around the app, in client code (a `"use client"` module in Next.js); it also provides the `QueryClient` to TanStack. `useArky()` answers a tree that mirrors the client, built once by a plain walk over its methods:

- **Reads** are the `get…` and `find…` methods, plus the ones `ARKY_METHOD_TYPES` names because their verb doesn't say it: the quotes, previews and package member reviews Arky takes as a POST, the Stripe and Resend setup checks, `pendingPayment`, `identities.export` and `identities.previewImport`, file links, downloads, `content.load` and `loadEntries`, `order.fromLink` and `retainedToken`, `pendingSubmission` and `pendingCheckout`, and `network.tenant.search`. Each has `query(params, options?)`, the query options with their `queryKey` and `queryFn` and any `useQuery` option you add, and `key(params, request?)`.
- **Writes** are every other method, the tax registration reviews and `media.speak` included. Each has `mutation(options?)`: the mutation options, with any `useMutation` option you add, an `invalidates` list of more keys and the call's `request` options.
- **Keys** are `["arky", ...group path, method, params]`, such as `["arky", "identities", "find", { tenant_id }]`. A storefront read adds the `order_token` it is given and the language and market it runs under, the call's own or else the client's, after the params, because they change the answer: `["arky", "eshop", "order", "get", { id }, { order_token, locale: "en", market: "eu" }]`. So after `setContext` a read under the new language or market is a new query, and a cached answer in the old language is never shown under the new one. Every group's `key()` is its prefix, `arky.key()` is `["arky"]`, and a read's `key(params, request?)` carries its data type, so `queryClient.setQueryData(arky.identities.get.key(params), update)` is typed.
- **Invalidation.** A write that succeeds invalidates its own group's prefix and each key in `invalidates`, then runs your `onSuccess`. `identities.update` invalidates every identities read, nested groups included, `identities.notes.create` only the notes, and a write on the client itself, such as `logout`, every Arky query.
- **Request options.** A call's request options go in `request`: `query(params, { request: { order_token } })` for a read, and `mutation({ request: { order_token } })` for a write, which sends the same `request` with every call of that mutation. A read adds TanStack's abort signal to them, so its `request` takes no `signal`. Only `order_token`, `locale` and `market` join the key; `headers`, `onSuccess` and `onError` don't. A method without params, such as `me.getMe()` (`ARKY_METHODS_WITHOUT_PARAMS` lists them), takes the request options as its only argument, abort signal included. The Admin hooks' `request` is the Admin client's `AdminRequestOptions`, so it has no `locale`, `market` or `order_token`.
- Getters such as `session`, `actAs` and `isAuthenticated` stay on the client. While the client acts for someone, every read's key also names that identity as `act_as`, so an answer read for one identity is never shown for another. `useArky()` outside an `ArkyProvider` throws a `TypeError`.

## Utilities

`arky-sdk/storefront` exports the helpers a storefront uses. Each one that shows text takes the locale explicitly.

- **Blocks:** `findBlock(record, key)`, `getBlockTextValue(block, locale)`, `getBlockValue(record, key)`, `getBlockContentValue(record, key, locale)`, `getBlockValues(record, key)`, `formatBlockValue(block, locale)`, `selectLocalizedText(value, locale)`, `getImageUrl(media, size)`, and `collectBlockReferences(blocks)`, which answers `{ media_ids, entry_ids, form_ids, product_ids }`.
- **Money:** `formatPrice(price, locale)`, `formatMoney(money, locale)`, `formatMinor(amount, currency, locale)`, `getPriceAmount`, `getCurrencySymbol`, `getCurrencyName`, `getCurrencyMinorUnits`, `convertToMajor`, `convertToMinor` and `CURRENCY_MINOR_UNITS`. Money is integer minor units with a `Currency`.
- **Time:** moments are epoch milliseconds (`epochMilliseconds`, `epochMillisecondsNow`, `epochMillisecondsFromDate`, `epochMillisecondsToDate`); days are `"YYYY-MM-DD"`.
- **Paging:** `readAllPages(read)` and `paginate(read)` refuse a cursor that doesn't advance and stop after `max_pages` (1,000 unless you say otherwise).
- **Payments:** `paymentOutcome`, `latestPayment` and `paymentAmounts`; `mountCheckoutAction` and `mountPaymentMethodSetup`.
- **Forms:** `buildFormAnswers(form, values)` and `formValuesFromAnswers(answers)`.
- **Addresses:** `missingShippingFields(address)` names the fields a shipping address still misses, in the order Arky checks them, with `COUNTRIES_WITHOUT_POSTAL_CODES` and `COUNTRIES_WITH_SHIPPING_STATES` (from `arky-sdk/utils`). Arky saves an address or contact phone only in E.164 form and an email only as a valid address, and refuses anything else with `400 GENERAL.VALIDATION_FAILED` on that field (for example `billing_address.phone`). `toE164(country, input)` (from `arky-sdk/storefront` or `arky-sdk/utils`) turns a number typed for an address in `country` into E.164, or answers why it can't: `empty`, `invalid_characters`, `unknown_country` (write it with `+` and the country code), `national_prefix_missing` (with the prefix, such as `0`) or `invalid_number`.
- **Lines:** `cartProductItems(cart)`, `cartBookingItems`, `cartPackageItems`, `orderProductItems(order)`, `orderBookingItems`, `orderPackageItems`, `orderRentalUseItems` and `orderLineItemsOfType(order, type)` pick the lines of one type.
- **Ids:** `requireId`, `isCanonicalId`, `createOrderToken` and `isOrderToken`.
- **Provider simulator.** `isSimulatedPayment(value)` says a checkout action, card setup or pending tenant payment runs on Arky's provider simulator. `simulatePayment({ simulation }, { signal? })` plays a checkout, card-setup or tenant-payment outcome ([Test tenants](#test-tenants)).

`arky-sdk/utils` has the same helpers, without the payment mounts, the simulator, the line pickers and `CURRENCY_MINOR_UNITS`, plus a few for apps and back offices:
- key checks: `isValidKey`, `validateKey` and `toKey`; currencies: `isCurrency` and `SUPPORTED_TENANT_CURRENCIES`;
- requests an app makes retry-safe itself: `getOrCreateDurableRequest`, `readDurableRequest`, `durableRequestPayload`, `clearDurableRequest` and `withDurableRequestLock`;
- `pollScheduledResult(first, read, isPending, signal?)`, which reads again until work Arky runs later is done and throws `ScheduledResultTimeoutError` after 20 seconds;
- the Admin fulfillment unit helpers and tenant permission checks;
- `copyPackagePriceRef(price)`, which copies the `{ package_id, package_item_id, price_id }` a cart line names out of a price answer.

## Releasing

SDK packages are released by tagging the protected `master` commit with `v<package.json version>`. The `Publish SDK` workflow runs the tests and publishes with npm provenance. Version bumps are patch-only.
