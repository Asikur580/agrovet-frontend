// Same rule as SalesReturnController::userCan on the backend:
// admin designation, Developer, or the specific permission.
// Admins don't depend on the permission cookie, which is only refreshed at login.
const isAdmin = (userDesignationSlug) =>
  [].concat(userDesignationSlug || []).map(String).includes("admin");

const hasAny = (userRole, names) =>
  ["Developer", ...names].some((item) => (userRole || []).includes(item));

export const canCreateSalesReturn = (userRole, userDesignationSlug) =>
  isAdmin(userDesignationSlug) || hasAny(userRole, ["Sales-return-create"]);

export const canViewSalesReturns = (userRole, userDesignationSlug) =>
  isAdmin(userDesignationSlug) || hasAny(userRole, ["Sales-return-page", "Sales-return-create"]);
