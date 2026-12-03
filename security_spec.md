# Divine Organics — Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is unconditionally denied for read and write.
2. **Admin Authorization**: Administrative writes to `/products`, `/categories`, `/settings`, `/coupons`, `/admins`, and order/review moderation require a verified email (`request.auth.token.email_verified == true`) matching either the verified business owner (`divineorganics062@gmail.com`), the bootstrapped project owner (`musclemenia8@gmail.com`), or a trusted `/admins/{uid}` document.
3. **Product & Category Visibility**: Public shoppers can only read `active` products and `active` categories. Draft products and deactivated categories are readable only by admins.
4. **PII Isolation (Orders & Private User State)**: Customer order records contain PII (name, mobile, address, PIN code). Public listing or cross-user reads are forbidden. Only admins or the authenticated order owner (`existing().userId == request.auth.uid`) may read an order.
5. **Review Moderation Integrity**: Customer review submissions must enter with `status == 'pending'`. Only admins may transition review status to `approved` or `rejected`. Public reads are restricted to `approved` reviews.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update. `orderNumber` is immutable after creation.
7. **Strict Schema & Size Guards**: Every document write validates required/allowed keys (`hasAll` + `hasOnly`), field types, string `.size()` bounds, array `.size()` caps, and ID regex (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Product**: Create/update product with extra ghost field `isVerified: true` -> MUST FAIL (`hasOnly` rejection).
2. **Unverified Admin Email Spoof**: Request with `email: 'divineorganics062@gmail.com'` and `email_verified: false` -> MUST FAIL (`email_verified == true` check).
3. **Public Order PII Scraping**: Unauthenticated or non-owner `list` or `get` on `/orders` -> MUST FAIL (PII isolation).
4. **Customer Self-Approving Review**: Public create on `/reviews` with `status: 'approved'` -> MUST FAIL (forced `status == 'pending'`).
5. **Customer Forging Order Status**: Public create on `/orders` with `status: 'confirmed'` or `'paid'` -> MUST FAIL (forced `status == 'pending_whatsapp'`).
6. **Price / Inventory Tampering by Customer**: Authenticated non-admin updating `/products/{id}` variants/prices -> MUST FAIL (admin-only).
7. **Spin & Win Config Tampering**: Non-admin updating `/settings/spinWin` probabilities -> MUST FAIL (admin-only).
8. **ID Poisoning**: Document creation with 1500-char or special-character document ID -> MUST FAIL (`isValidId` check).
9. **Client Timestamp Forgery**: Creating a document with backdated `createdAt` instead of `serverTimestamp()` -> MUST FAIL (`request.time` check).
10. **Immutable Field Overwrite**: Admin or user modifying `orderNumber` or `createdAt` on an existing order -> MUST FAIL (`incoming().field == existing().field`).
11. **Oversized Array / Denial of Wallet**: Creating an order with 500 items or product with 50 variants -> MUST FAIL (`.size()` array cap).
12. **Cross-User Private Cart/Wishlist Read**: Signed-in User A attempting to read `/users/{userB}/private/state` -> MUST FAIL (`request.auth.uid == userId`).
