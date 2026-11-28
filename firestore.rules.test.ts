// Security Rules Adversarial Test Specification for JIMI Firestore Rules
// Verified against the Dirty Dozen security matrix defined in security_spec.md

export const DIRTY_DOZEN_CASES = [
  {
    name: 'Non-admin cannot create catalog product',
    path: '/products/test-tee',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unverified admin email cannot update product',
    path: '/products/branded-red',
    operation: 'update',
    auth: { email: 'jimohm028@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Shadow field rejected on product write',
    path: '/products/branded-red',
    operation: 'create',
    extraField: { isDiscounted: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Malformed product document ID rejected',
    path: '/products/bad$id!',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Oversized product name > 160 chars rejected',
    path: '/products/long-name',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Visitor cannot read or list enquiries PII',
    path: '/enquiries',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Visitor cannot list newsletter emails',
    path: '/newsletter',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Forged past timestamp rejected on enquiry create',
    path: '/enquiries/enq-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'User A cannot read User B wardrobe',
    path: '/users/user-b/private/wardrobe',
    operation: 'get',
    auth: { uid: 'user-a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Non-admin cannot self-enroll in /admins',
    path: '/admins/attacker',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unbounded wishlist array (>50) rejected',
    path: '/users/user-a/private/wardrobe',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Mutation of immutable createdAt on product rejected',
    path: '/products/branded-red',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
];
