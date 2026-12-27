# arky-sdk

Official TypeScript SDK for [Arky](https://arky.io). It provides one unified client (`createArky`) for storefronts, web apps, staff consoles, scripts, and agents, plus a reactive browser store (`initialize`), TanStack Query hooks (`arky-sdk/react`), utilities (`arky-sdk/utils`), and types (`arky-sdk/types`).

## Install

```bash
npm install --save-exact arky-sdk@<version>
```

Pin the exact version so the Server, Admin, and storefront apps move together.

## Entrypoints

| Building | Call | Import from |
|---|---|---|
| A website or storefront web app | `initialize({ spaceId, salesChannelId }, options)` — reactive store (`catalog_access`, entity `.find`, `store.live`, `content.resolveFields`, cart, checkout, booking calendar, `store.arky`) | `arky-sdk` |
| Staff consoles, scripts, agents, custom state | `createArky(config)` — unified client (`arky.index`, entity `.find`, `arky.me.find*`, `arky.live`, domain namespaces) | `arky-sdk` |
| A React app | `createArkyReact<ArkyClient>()` / `createArkyReact<ArkyStore>()` — `.useQuery`, `.useInfiniteQuery`, `.useMutation`, `.options`, `.key`, `.infiniteOptions`, `.infiniteKey`, plus explicit `useLive(spaceId, topics, queryKeys, enabled?)` | `arky-sdk/react` |
| Standalone helpers | `PIN_MIN_DIGITS`, `PIN_MAX_DIGITS`, `isValidPin`, `mountChallenge`, `preferredCatalogPriceList`, `canBrowseCatalog`, price formatting, field extraction, collection fields (`topLevelFields`, `childFields`, `collectionFieldInput`), image URLs, pagination, record links (`recordLink`, `recordField`, `RECORD_LINK_TYPES`), payment outcomes, order tokens | `arky-sdk` / `arky-sdk/utils` |
| Types & errors only | TypeScript types, `ArkyError`, `ArkyApiError`, `ArkyNetworkError` | `arky-sdk/types` |

## Unified Index & Entity `.find` Model

Every indexed search across spaces uses entity-owned flat `.find` methods on `createArky` and `initialize`:

- **`arky.index.{create, find, get, delete, available}`**: manage named search indexes under `/v1/spaces/{space_id}/indexes` and discover ready indexes for a screen via `GET /v1/spaces/{space_id}/indexes/available?target=<IndexTarget>&collection_id=<Id?>`.
- **Entity `.find({ space_id, index, ...filters })`**: query any entity index via `POST /v1/spaces/{space_id}/<entity>/query` with flat `{ index, ...filters }` (`arky.commerce.catalog.find`, `arky.commerce.order.find`, `arky.content.collectionRecord.find`, etc.).
- **`arky.me.{findBookings, findMemberships, findSpaces}`**: query caller-scoped indexes via `POST /v1/identities/me/{bookings,memberships,spaces}/query`.
- **`store.<entity>.find({ index, ...filters })`**: storefront reads omit `space_id` and automatically retry once from `cursor: null` on a `409` stale-cursor conflict (`isIndexCursorConflict`).

### What Is Always Right and What Lags

- A search index and the counts follow a save after a moment. Show what the save answered instead of reading the list again.
- `get`, `getByKey`, `commerce.price.getByTarget` and the `findBy…` reads come straight from the stored rows. Ask them when something is decided, for example whether a key is taken.
- What belongs to one order or one rental needs no index: `arky.commerce.fulfillment.{findByOrder, findByRental}`, `arky.commerce.return.{findByOrder, findByRental}`, `arky.commerce.order.fiscalReceipt.findByOrder`.
- `expected_updated_at` says which version a change is made to. An older one is refused with `409 GENERAL.CONFLICT`: read the item again and repeat the change on it.

### Defining and Querying a Catalog Index

A `catalog_item_search` index binds `sales_channel_id`, `market_id`, `price_list_id` and `language` when it is created. Its `links` say which records describe the items: the collection, its field that names the item (`link_field_id`), the fields to search and filter by (`field_ids`) and the fields that lead to a parent record (`parent_field_ids`). `fields` names the text values that free text search covers, as `<collection_id>.<link_field_id>.<field_id>`; an empty list covers all of them. Runtime `commerce.catalog.find` calls pass flat query and filter fields directly (`query`, `mode`, `types`, `records`, `choices`, `price`, `price_basis`, `buy_only`, `include_price`, `company_id`, `company_location_id`, `sort`, `direction`, `limit`, `cursor`) — never `sales_channel_id`, `market_id`, `price_list_id`, `language`, or a `context` wrapper.

```typescript
import { createArky } from "arky-sdk";

const arky = createArky({ apiUrl: "https://api.arky.io", apiToken: process.env.ARKY_API_TOKEN });

await arky.index.create({
  space_id: spaceId,
  id: indexId,
  key: "storefront-eu",
  type: {
    type: "catalog_item_search",
    sales_channel_id: salesChannelId,
    market_id: marketId,
    price_list_id: "9a4c6e18-2b5d-4f07-8a3e-1c7d5b9f2e40",
    language: { type: "language", language: "en" },
    fields: [],
    links: [
      { collection_id: textsCollectionId, link_field_id: productFieldId, field_ids: [nameFieldId], parent_field_ids: [] },
    ],
    embedding: { type: "none" },
  },
});

const ready = await arky.index.available({ space_id: spaceId, target: "catalog_items" });
```

### Typed Flat `.find` Ergonomics

Every `.find` method carries a concrete compile-time return type (`Promise<PaginatedResponse<T>>`) with zero manual generics:

```typescript
import { createArky } from "arky-sdk";

const typedArky = createArky({ apiUrl: "https://api.arky.io" });
const page = await typedArky.commerce.catalog.find({
  space_id: spaceId,
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  limit: 24,
});
```

## 1. Set Up the Store (`initialize`)

```typescript
import { initialize, preferredCatalogPriceList } from "arky-sdk";

const store = initialize(
  { spaceId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" },
  {
    locale: "en",
    market: "eu",
  },
);

const setup = await store.space.load();
const access = await store.loadCatalogAccess();
console.log(setup.key, store.market.get()?.seller, store.currency.get(), preferredCatalogPriceList(access, "product"));
```

- **Web Crypto defaults for IDs & order tokens**: `createId`, `createSessionId`, and `createOrderToken` default automatically via `globalThis.crypto` (`randomUUID` / `getRandomValues`) and can still be overridden in runtimes without Web Crypto.
- **Sessions**: kept in `localStorage` per API URL, sign-in space, and optional `identity_scope`. For SSR, pass a request-local `sessionStorage` adapter. Child spaces under a Network space can pass `parentSession: networkStore.arky`.
- **`store.space.load()` & `store.loadCatalogAccess()`**: hydrate reactive `setup`, `market`, `currency`, and `catalog_access` atoms (auto-resetting `catalog_access` on auth, `actAs`, or market changes).
- **`store.setContext({ locale, market })`**: switches the active market or locale, resetting cart stores and `catalog_access` cleanly on market changes.
- **Public resolution**: `resolveSpace({ domain })`, `getSpaceSetup({ space_id })`, `getSpaceListing({ space_id })`, and `getChildSpaceByKey({ space_id, key })` work without constructing a store instance.

## 2. Catalog, Products & Bookings

```typescript
import { formatPrice, getImageUrl } from "arky-sdk";

const page = await store.commerce.catalog.find({
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  limit: 24,
});

const productIds = page.items.flatMap((item) => (item.item.type === "product" ? [item.item.product_id] : []));
const texts = await store.content.loadLinked({
  collection_id: textsCollectionId,
  link_field_id: productFieldId,
  target_ids: productIds,
});
const cards = productIds.map((id) => ({
  id,
  name: texts[id]?.[0]?.text("name"),
  image: getImageUrl(texts[id]?.[0]?.media("image"), "medium"),
}));

const { items: addresses } = await store.content.collectionRecord.find({
  collection_id: addressesCollectionId,
  index: "product-addresses",
  values: ["en", "blue-linen"],
});
const address = addresses[0]?.fields.find((field) => field.type.type === "product")?.type;
if (address?.type === "product") {
  const variants = await store.commerce.productVariant.find({ product_id: address.product_id, include_price: true });
  console.log(cards, variants.items.map((variant) => (variant.price ? formatPrice(variant.price, "en") : null)));
}
```

- **A product, service, plan, offering, market or location has no texts of its own.** Its names, pictures, labels and web addresses are records that link to it. `content.loadLinked` reads the records of a whole page of items in one call and answers them by item id; `content.collectionRecord.findLinked` answers the plain records.
- **A web address** is a record with the item, a language and a slug. A unique `record_lookup` index over the language and the slug finds it, and stops two items from taking the same address.
- Canonical per-entity storefront reads under `/v1/spaces/{space_id}/catalog-items/...`: `store.commerce.product.{get, getByKey, findByIds}`, `store.commerce.productVariant.{find, findByIds, getById, get}`, `store.commerce.bookingService.{find, findByIds, get, getByKey, getAvailability}`, `store.commerce.bookingOffering.{find, get, findByIds}`, `store.commerce.bookingResource.{find, get, findByIds}`.
- Priced access offering ladders: `store.commerce.accessOffering.{find, get, getByKey}` (hitting `/v1/spaces/{space_id}/access-offerings/catalog`).

## 3. Cart, Checkout & Bookings

- **Cart store**: `store.commerce.cart({ buyer, price_list_id })` gives reactive atoms (`cart`, `product_lines`, `booking_lines`, `subscription_lines`, `forms`, `quote_result`, `confirmation`, `status`, `item_count`) and actions (`ensure`, `addLine`, `setProductQuantity`, `setLineRecords`, `removeLine`, `shipTo`, `selectShippingMethod`, `setBillingAddress`, `setBuyer`, `setPlaceOfSale`, `setPromotionCodes`, `quote`, `precheck`, `review`, `issueChallenge`, `proveCode`, `checkout`, `retainCheckout`, `pendingCheckout`, `recoverCheckout`).
- **Forms**: a store's Access rules say which forms a buyer fills in. After `quote()` the atom `forms` lists them for each line with `answered`. Create the answer as a record of that collection and hand its id to `setLineRecords({ cart_line_id, record_ids })`. A `required_once` form counts as answered as soon as the person has a record in its collection.
- **Headless checkout**: `store.commerce.checkoutFlow({ buyer, price_list_id })` coordinates steps (`cart`, `details`, `shipping`, `payment`, `paying`, `placed`), multi-channel checkout confirmation (`precheck`, `reviewConfirmation`, `continueConfirmation`, `issueChallenge`, `proveCode`), B2B `on_account` placement, presentation digest changes (`CheckoutFlowError` with `code === "presentation_changed"`), `mountCheckoutAction`, `resumePayment`, `refreshPayment`, and `openOrder`.
- **Booking calendar**: `store.commerce.bookingCalendar({ buyer, price_list_id })` loads service availability, builds month days and slots, and adds selected slots directly to the cart. `select({ booking_service_id, location_id, selection })` and `setSelection({ guests, booking_offering_id, picks })` set the party and the picked extra services; a slot carries the complete `picks`, the price of every extra service and the whole visit in `from` and `to`.

## 4. Collections, Records & Access

- **Records & collections**: `arky.content.collection.{get, getByKey, findRecords, create, update, delete, getCleanup}` and `arky.content.collectionRecord.{find, findLinked, get, getByKey, create, import, update, delete, print, fileLink}`. `arky.content.load`, `arky.content.loadRecords`, `arky.content.loadLinked` and `arky.content.resolveFields` read the referenced media with them. Only a record has `fields`. An update is a change: a field you leave out stays, `clear_field_ids` removes stored fields.
- **Links**: a field can name one of 25 kinds of things. `recordField("plan", recordLink("access_plan", planId))` writes one, `recordLinkTarget(link)` reads its id.
- **Role-gated DTOs**: `Order`, `Payment`, and `CollectionRecord` carry optional operator fields (`Order.delivery_step`, `Order.access`, `Payment.void`, `Payment.access`, `CollectionRecord.validation_errors`, `CollectionRecord.access`) populated when the caller holds operator permissions.
- **Access & grants**: `arky.access.{get, getByKey, create, update, delete}`, `arky.parentAccess`, `arky.accessGrant`, `arky.defaultAccessGrant`, `arky.space.identityAccess.getOwn({ space_id })` (returning `AccessEntry.{key, rules}`) and `arky.space.identityAccess.get({ space_id, id })`, one team member as they are now. A rule is `{ id, type }`: the `id` is yours to make and stays the same when you edit the rule, `type` is one of 65 cases. Named index reads are granted via `{ id, type: { type: "read_indexes", keys: [...] } }` on dedicated non-`"admin"` access definitions.

## 5. Auth, Challenges, `me` & Server/Operator Usage

- **Auth & PINs**: `arky.auth.{openAnonymous, ensureSession, requestCode, verify, enterPin, refresh, getSession, enterSessionPin, changePin, push, channel, visitorToken, logout}` alongside `PIN_MIN_DIGITS` (`4`), `PIN_MAX_DIGITS` (`64`), and `isValidPin(pin)`.
- **Bot challenges**: `mountChallenge(container, challenge, { apiUrl? })`, `isChallengeRefusal(error)`, `challengeSiteKey(challenge)`, `ChallengeUnavailableError`, and `sendWithChallenge` auto-switch production Cloudflare Turnstile vs the space simulator.
- **Account (`arky.me`)**: `arky.me.{findBookings, findMemberships, findSpaces, bookingResource, cartConfirmations, getMe, updateProfile, delete, getSpaces, getFile, export, setAlertPhone, sessions, tokens, unsubscribe, resubscribe}`.
- **API tokens**: `createArky({ apiUrl, apiToken })` runs without browser storage or session callbacks for CLI scripts, agents, and backend workers.
- **Stopped work (`arky.jobs`)**: `arky.jobs.{find, get, retry, dismiss}` lists the background work of a space that stopped and waits for somebody: incoming payments, emails and phone messages, the cleanup of calls, and the moves of a plan. `retry` starts it again and `dismiss` takes it off the list; a move of a plan is paused, resumed and stopped at its plan (`arky.commerce.accessOffering.{findMigrations, pauseMigration, resumeMigration, stopMigration}`).

## 6. React (`arky-sdk/react`)

```tsx
import { QueryClient } from "@tanstack/react-query";
import { createArkyReact } from "arky-sdk/react";
import type { ArkyClient } from "arky-sdk";

const { ArkyProvider, useArky } = createArkyReact<ArkyClient>();
```

`useArky()` exposes tRPC-style TanStack Query hooks on every entity read (`.useQuery`, `.options`, `.key`, plus `.useInfiniteQuery`, `.infiniteOptions`, `.infiniteKey` on cursor-paginated `.find*` reads) and `.useMutation` / `.options` on every write, invalidating matching group prefixes on success. For real-time invalidation, pair any read hook with explicit `useLive(spaceId, topics, queryKeys, enabled?)` from `arky-sdk/react`.
