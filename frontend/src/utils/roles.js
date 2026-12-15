/**
 * Role helpers.
 *
 * Kept out of AuthContext.jsx on purpose: a module that exports both a React
 * component and a plain function can't be hot-reloaded, which forced full page
 * reloads during development and made stale-state bugs hard to reason about.
 */

export const ROLE_HOME = {
  admin: '/admin',
  agent: '/agent',
  customer: '/customer',
}

/** Where each role belongs after login. */
export function homePathForRole(role) {
  return ROLE_HOME[role] || '/customer'
}
