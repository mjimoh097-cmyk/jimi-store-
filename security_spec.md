# JIMI Fashion Platform — Security Specification (Phase 0)

## 1. Data Invariants
1. **Catalog Integrity**: Every `/products/{productId}` write (`create`, `update`, `delete`) is exclusively restricted to verified studio administrators (`isAdmin()`). Visitors can only read `/products`.
2. **PII Isolation**: Visitor emails, phone numbers, and messages in `/enquiries/{enquiryId}` and `/newsletter/{subscriberId}` are write-once (`create`) by visitors and readable/deletable strictly by `isAdmin()`. No visitor can list or inspect another person's PII.
3. **Private Wardrobe Ownership**: `/users/{userId}/private/wardrobe` can only be read or written by the authenticated user matching `userId` with `email_verified == true`.
4. **Immutable Audit Fields & Server Time**: `createdAt` is immutable on update and validated against `request.time` on creation.
5. **Bounded Arrays & String Sizes**: All strings have explicit `.size()` checks matching `firebase-blueprint.json`, and arrays (`colors`, `sizes`, `wishlistIds`, `shortlist`) have strict `.size()` upper bounds.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Non-admin authenticated user attempts `create` on `/products/fake-item` -> `PERMISSION_DENIED`.
2. Admin with `email_verified == false` attempts `update` on `/products/branded-red` -> `PERMISSION_DENIED`.
3. Product payload includes undocumented shadow field `isDiscounted: true` -> `PERMISSION_DENIED`.
4. Product `id` contains path traversal `../evil` -> `PERMISSION_DENIED`.
5. Product `name` exceeds 160 chars -> `PERMISSION_DENIED`.
6. Unauthenticated or non-admin user attempts `get` or `list` on `/enquiries` -> `PERMISSION_DENIED`.
7. Unauthenticated or non-admin user attempts `list` on `/newsletter` -> `PERMISSION_DENIED`.
8. Enquiry payload sets forged `createdAt` in the past instead of `request.time` -> `PERMISSION_DENIED`.
9. User A attempts to read `/users/userB/private/wardrobe` -> `PERMISSION_DENIED`.
10. Non-admin user attempts `create` on `/admins/{uid}` to self-escalate -> `PERMISSION_DENIED`.
11. Unbounded `wishlistIds` list (> 50 elements) on `/users/{uid}/private/wardrobe` -> `PERMISSION_DENIED`.
12. Update on `/products/{id}` attempts to mutate immutable `createdAt` -> `PERMISSION_DENIED`.
