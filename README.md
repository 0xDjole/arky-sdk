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
| A website or storefront web app | `initialize({ spaceId, salesChannelId }, options)` — reactive store (entity `.find`, `store.live`, cart, checkout, booking calendar, `store.arky`) | `arky-sdk` |
| Staff consoles, scripts, agents, custom state | `createArky(config)` — unified client (`arky.index`, entity `.find`, `arky.me.find*`, `arky.live`, domain namespaces) | `arky-sdk` |
| A React app | `createArkyReact<ArkyClient>()` / `createArkyReact<ArkyStore>()` — `.useQuery`, `.useLive`, `.useInfiniteQuery`, `.useInfiniteLive`, `.useMutation`, `.options`, `.key` | `arky-sdk/react` |
| Standalone helpers | Price formatting, field extraction, image URLs, pagination, payment outcomes, order tokens | `arky-sdk/utils` |
| Types & errors only | TypeScript types, `ArkyError`, `ArkyApiError`, `ArkyNetworkError` | `arky-sdk/types` |

## Unified Index & Entity `.find` Model

Every indexed search across spaces uses entity-owned flat `.find` methods on `createArky` and `initialize`:

- **`arky.index.{create, find, get, delete, available}`**: manage named search indexes under `/v1/tenants/{space_id}/indexes` and discover ready indexes for a screen via `GET /v1/tenants/{space_id}/indexes/available?target=<IndexTarget>&collection_id=<Id?>`.
- **Entity `.find({ space_id, index, ...filters })`**: query any entity index via `POST /v1/tenants/{space_id}/<entity>/query` with flat `{ index, ...filters }` (`arky.commerce.catalog.find`, `arky.commerce.order.find`, `arky.content.record.find`, etc.).
- **`arky.me.{findBookings, findRecords, findMemberships, findSpaces}`**: query caller-scoped indexes via `POST /v1/identities/me/{bookings,records,memberships,spaces}/query`.
- **`store.<entity>.find({ index, ...filters })`**: storefront reads omit `space_id` and automatically retry once from `cursor: null` on a `409` stale-cursor conflict (`isIndexCursorConflict`).

### Defining and Querying a Catalog Index

`catalog_item_search` indexes bind `sales_channel_id`, `market_id`, `tier`, and optional `language` directly on the index definition at creation time. Runtime `commerce.catalog.find` calls pass flat query and filter fields directly (`query`, `mode`, `types`, `records`, `filters`, `choice_filters`, `price`, `price_basis`, `buy_only`, `include_price`, `company_id`, `company_location_id`, `sort`, `direction`, `limit`, `cursor`) — never `sales_channel_id`, `market_id`, `tier`, `language`, or a `context` wrapper.

```typescript
import { createArky } from "arky-sdk";

const arky = createArky({ apiUrl: "https://api.arky.io", apiToken: process.env.ARKY_API_TOKEN });

await arky.index.create({
  space_id: spaceId,
  id: indexId,
  key: "storefront-eu",
  definition: {
    type: "catalog_item_search",
    sales_channel_id: salesChannelId,
    market_id: marketId,
    tier: "default",
    language: "en",
    fields: ["name", "description"],
    collection_ids: [categoryCollectionId],
    parent_field_ids: [],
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
import { createOrderToken, initialize } from "arky-sdk";

const store = initialize(
  { spaceId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" },
  {
    locale: "en",
    market: "eu",
    createSessionId: () => crypto.randomUUID(),
    createId: () => crypto.randomUUID(),
    createOrderToken,
  },
);

const setup = await store.space.load();
const access = await store.commerce.catalog.getAccess();
console.log(setup.key, setup.languages, store.currency.get(), access.tiers);
```

- **App-picked IDs and order tokens**: creations and sessions use IDs supplied by `createId`, `createSessionId`, and `createOrderToken`.
- **Sessions**: kept in `localStorage` per API URL, sign-in space, and optional `identity_scope`. For SSR, pass a request-local `sessionStorage` adapter. Child spaces under a Network space can pass `parentSession: networkStore.arky`.
- **`store.space.load()`**: reads `/v1/tenants/{space_id}/setup` and the selected market (`/v1/tenants/{space_id}/markets/by-key/{key}`), hydrating `setup`, `market`, and `currency` atoms.
- **`store.setContext({ locale, market })`**: switches the active market or locale, resetting cart stores cleanly on market changes.
- **Public resolution**: `resolveSpace({ domain })`, `getSpaceSetup({ space_id })`, `getSpaceListing({ space_id })`, and `getChildSpaceByKey({ space_id, key })` work without constructing a store instance.

## 2. Catalog, Products & Bookings

```typescript
import { findField, formatMinor, getFieldTextValue, getImageUrl } from "arky-sdk";
import type { ClientProduct, Media } from "arky-sdk";

const page = await store.commerce.catalog.find({
  index: "storefront-eu",
  include_price: true,
  types: ["product"],
  limit: 24,
});

const productIds = page.items.flatMap((item) => (item.item.type === "product" ? [item.item.product_id] : []));
const { items: products } = await store.commerce.catalog.findProductsByIds({ ids: productIds });
const productById = new Map<string, ClientProduct>(products.map((product) => [product.id, product]));
const imageIds = [
  ...new Set(
    products.flatMap((product) => {
      const image = findField(product, "image");
      return image?.type.type === "media" ? [image.type.media_id] : [];
    }),
  ),
];
const images = await Promise.all(imageIds.map((id) => store.media.get({ id })));
const imageById = new Map<string, Media>(images.map((image) => [image.id, image]));

const product = await store.commerce.catalog.getProduct({ slug: "classic" });
const variant = await store.commerce.catalog.getProductVariant({
  product_id: product.id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});
```

- Exact reads on `/v1/tenants/{space_id}/catalog-items/...`: `getProduct`, `getProductByKey`, `findProductsByIds`, `findProductVariants`, `findProductVariantsByIds`, `getProductVariantById`, `getProductVariant`, `getBookingService`, `getBookingServiceByKey`, `findBookingServicesByIds`, `getBookingServiceAvailability`, `findBookingServiceOfferings`, `getBookingOffering`, `findBookingOfferingsByIds`, `getBookingResource`, `findBookingResourcesByIds`.
- Priced access offering ladders: `store.commerce.accessOffering.{find, get, getByKey}` (hitting `/v1/tenants/{space_id}/access-offerings/catalog`).

## 3. Cart, Checkout & Bookings

- **Cart store**: `store.commerce.cart({ buyer, tier })` gives reactive atoms (`cart`, `product_items`, `booking_items`, `subscription_items`, `quote_result`, `status`, `item_count`) and actions (`ensure`, `addProduct`, `addBooking`, `addSubscription`, `setProductQuantity`, `removeItem`, `shipTo`, `selectShippingMethod`, `setBillingAddress`, `setBuyer`, `setPlaceOfSale`, `setPromotionCodes`, `quote`, `checkout`, `retainCheckout`, `pendingCheckout`, `recoverCheckout`).
- **Headless checkout**: `store.commerce.checkoutFlow({ buyer, tier })` coordinates steps (`cart`, `details`, `shipping`, `payment`, `paying`, `placed`), presentation digest changes (`CheckoutFlowError` with `code === "presentation_changed"`), `mountCheckoutAction`, `resumePayment`, `refreshPayment`, and `openOrder`.
- **Booking calendar**: `store.commerce.bookingCalendar({ buyer, tier })` loads service availability via `commerce.catalog.getBookingService` / `findBookingOfferingsByIds` / `getBookingServiceAvailability`, builds month days and slots, and adds selected slots directly to the cart.

## 4. Collections, Records & Access

- **Records & collections**: `arky.content.collection.{get, getByKey, findRecords, create, update, delete, getCleanup}` and `arky.content.record.{get, getByKey, create, import, update, delete, print, fileLink, share}`. `arky.content.load` and `arky.content.loadRecords` resolve fields and referenced media (`arky.media.get`).
- **Role-gated DTOs**: `Order`, `Payment`, and `ContentRecord` carry optional operator fields (`Order.delivery_step`, `Order.access`, `Payment.void`, `Payment.access`, `ContentRecord.validation_errors`, `ContentRecord.access`) populated when the caller holds operator permissions.
- **Access & grants**: `arky.access.{get, getByKey, create, update, delete}`, `arky.parentAccess`, `arky.agentIdentityAccess`, `arky.accessGrant`, `arky.defaultAccessGrant`, `arky.space.identityAccess.getOwn({ space_id })`. Named index reads are granted via `AccessRule` `{ type: "read_indexes", keys: [...] }` on dedicated non-`"admin"` access definitions (no `expected_indexes`).

## 5. Auth, `me` & Server/Operator Usage

- **Auth**: `arky.auth.{openAnonymous, ensureSession, requestCode, verify, enterPin, refresh, getSession, enterSessionPin, changePin, push, channel, visitorToken, logout}`.
- **Account (`arky.me`)**: `arky.me.{query, bookingResource, getMe, updateMe, deleteMe, getTenants, getFile, exportMe, setAlertPhone, sessions, tokens, bookings, unsubscribe, resubscribe}`.
- **API tokens**: `createArky({ apiUrl, apiToken })` runs without browser storage or session callbacks for CLI scripts, agents, and backend workers.

## 6. React (`arky-sdk/react`)

```tsx
import { QueryClient } from "@tanstack/react-query";
import { createArkyReact } from "arky-sdk/react";
import type { ArkyClient } from "arky-sdk";

const { ArkyProvider, useArky } = createArkyReact<ArkyClient>();
```

`useArky()` exposes tRPC-style TanStack Query hooks on every entity read (`.useQuery`, `.useLive`, `.options`, `.key`, plus `.useInfiniteQuery`, `.useInfiniteLive`, `.infiniteOptions` on cursor-paginated `.find*` reads) and `.useMutation` / `.options` on every write, invalidating matching group prefixes on success.
