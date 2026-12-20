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
| Standalone helpers | `PIN_MIN_DIGITS`, `PIN_MAX_DIGITS`, `isValidPin`, `mountChallenge`, `preferredCatalogTier`, price formatting, field extraction, image URLs, pagination, payment outcomes, order tokens | `arky-sdk` / `arky-sdk/utils` |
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
import { initialize, preferredCatalogTier } from "arky-sdk";

const store = initialize(
  { spaceId: "5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19", salesChannelId: "e5a8c2d7-3b91-4f06-9d4e-1c7b6a0f3e28" },
  {
    locale: "en",
    market: "eu",
  },
);

const setup = await store.space.load();
const access = await store.loadCatalogAccess();
console.log(setup.key, store.market.get()?.seller, store.currency.get(), preferredCatalogTier(access, "product"));
```

- **Web Crypto defaults for IDs & order tokens**: `createId`, `createSessionId`, and `createOrderToken` default automatically via `globalThis.crypto` (`randomUUID` / `getRandomValues`) and can still be overridden in runtimes without Web Crypto.
- **Sessions**: kept in `localStorage` per API URL, sign-in space, and optional `identity_scope`. For SSR, pass a request-local `sessionStorage` adapter. Child spaces under a Network space can pass `parentSession: networkStore.arky`.
- **`store.space.load()` & `store.loadCatalogAccess()`**: hydrate reactive `setup`, `market`, `currency`, and `catalog_access` atoms (auto-resetting `catalog_access` on auth, `actAs`, or market changes).
- **`store.setContext({ locale, market })`**: switches the active market or locale, resetting cart stores and `catalog_access` cleanly on market changes.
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
const { items: products } = await store.commerce.product.findByIds({ ids: productIds });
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

const product = await store.commerce.product.get({ slug: "classic" });
const variant = await store.commerce.productVariant.get({
  product_id: product.id,
  id: "0195f7c2-6a4b-7d8e-9f01-23456789abcd",
  include_price: true,
});
```

- Canonical per-entity storefront reads under `/v1/tenants/{space_id}/catalog-items/...`: `store.commerce.product.{get, getByKey, findByIds}`, `store.commerce.productVariant.{find, findByIds, getById, get}`, `store.commerce.bookingService.{find, findByIds, get, getByKey, getAvailability}`, `store.commerce.bookingOffering.{find, get, findByIds}`, `store.commerce.bookingResource.{find, get, findByIds}`.
- Priced access offering ladders: `store.commerce.accessOffering.{find, get, getByKey}` (hitting `/v1/tenants/{space_id}/access-offerings/catalog`).

## 3. Cart, Checkout & Bookings

- **Cart store**: `store.commerce.cart({ buyer, tier })` gives reactive atoms (`cart`, `product_items`, `booking_items`, `subscription_items`, `quote_result`, `confirmation`, `status`, `item_count`) and actions (`ensure`, `addProduct`, `addBooking`, `addSubscription`, `setProductQuantity`, `removeItem`, `shipTo`, `selectShippingMethod`, `setBillingAddress`, `setBuyer`, `setPlaceOfSale`, `setPromotionCodes`, `quote`, `precheck`, `review`, `issueChallenge`, `proveCode`, `checkout`, `retainCheckout`, `pendingCheckout`, `recoverCheckout`).
- **Headless checkout**: `store.commerce.checkoutFlow({ buyer, tier })` coordinates steps (`cart`, `details`, `shipping`, `payment`, `paying`, `placed`), multi-channel checkout confirmation (`precheck`, `reviewConfirmation`, `continueConfirmation`, `issueChallenge`, `proveCode`), B2B `on_account` placement, presentation digest changes (`CheckoutFlowError` with `code === "presentation_changed"`), `mountCheckoutAction`, `resumePayment`, `refreshPayment`, and `openOrder`.
- **Booking calendar**: `store.commerce.bookingCalendar({ buyer, tier })` loads service availability, builds month days and slots, and adds selected slots directly to the cart.

## 4. Collections, Records & Access

- **Records & collections**: `arky.content.collection.{get, getByKey, findRecords, create, update, delete, getCleanup}` and `arky.content.record.{get, getByKey, create, import, update, delete, print, fileLink, share}`. `arky.content.load`, `arky.content.loadRecords`, and `store.content.resolveFields` resolve fields and referenced media (`arky.media.get`).
- **Role-gated DTOs**: `Order`, `Payment`, and `ContentRecord` carry optional operator fields (`Order.delivery_step`, `Order.access`, `Payment.void`, `Payment.access`, `ContentRecord.validation_errors`, `ContentRecord.access`) populated when the caller holds operator permissions.
- **Access & grants**: `arky.access.{get, getByKey, create, update, delete}`, `arky.parentAccess`, `arky.accessGrant`, `arky.defaultAccessGrant`, `arky.space.identityAccess.getOwn({ space_id })` (returning `AccessEntry.{key, fields}`). Named index reads are granted via `AccessRule` `{ type: "read_indexes", keys: [...] }` on dedicated non-`"admin"` access definitions.

## 5. Auth, Challenges, `me` & Server/Operator Usage

- **Auth & PINs**: `arky.auth.{openAnonymous, ensureSession, requestCode, verify, enterPin, refresh, getSession, enterSessionPin, changePin, push, channel, visitorToken, logout}` alongside `PIN_MIN_DIGITS` (`4`), `PIN_MAX_DIGITS` (`64`), and `isValidPin(pin)`.
- **Bot challenges**: `mountChallenge(container, challenge, { apiUrl? })`, `isChallengeRefusal(error)`, `challengeSiteKey(challenge)`, `ChallengeUnavailableError`, and `sendWithChallenge` auto-switch production Cloudflare Turnstile vs the tenant simulator.
- **Account (`arky.me`)**: `arky.me.{findBookings, findRecords, findMemberships, findSpaces, bookingResource, cartConfirmations, getMe, updateProfile, delete, getTenants, getFile, export, setAlertPhone, sessions, tokens, unsubscribe, resubscribe}`.
- **API tokens**: `createArky({ apiUrl, apiToken })` runs without browser storage or session callbacks for CLI scripts, agents, and backend workers.

## 6. React (`arky-sdk/react`)

```tsx
import { QueryClient } from "@tanstack/react-query";
import { createArkyReact } from "arky-sdk/react";
import type { ArkyClient } from "arky-sdk";

const { ArkyProvider, useArky } = createArkyReact<ArkyClient>();
```

`useArky()` exposes tRPC-style TanStack Query hooks on every entity read (`.useQuery`, `.options`, `.key`, plus `.useInfiniteQuery`, `.infiniteOptions`, `.infiniteKey` on cursor-paginated `.find*` reads) and `.useMutation` / `.options` on every write, invalidating matching group prefixes on success. For real-time invalidation, pair any read hook with explicit `useLive(spaceId, topics, queryKeys, enabled?)` from `arky-sdk/react`.
