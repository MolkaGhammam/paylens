export type Role = 'EMPLOYEE' | 'HR' | 'ADMIN'
export type Session = { token: string; role: Role; email: string; expiresAt?: number }

type Claims = { role?: unknown; exp?: unknown }

function decodeSegment(segment: string): unknown {
  return JSON.parse(atob(segment.replace(/-/g, '+').replace(/_/g, '/')))
}

function isRole(value: unknown): value is Role {
  return value === 'EMPLOYEE' || value === 'HR' || value === 'ADMIN'
}

/**
 * Reads the role and expiry from a JWT so the UI knows what to show.
 * The signature is not checked here: the server is the authorization boundary.
 */
export function readSession(token: string, email: string): Session | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3 || parts.some((part) => !part)) return null
    const header = decodeSegment(parts[0])
    const claims = decodeSegment(parts[1]) as Claims | null
    if (!header || typeof header !== 'object' || !claims || typeof claims !== 'object') return null
    if (!isRole(claims.role)) return null

    const { exp } = claims
    if (exp !== undefined) {
      if (typeof exp !== 'number' || !Number.isFinite(exp) || exp * 1000 <= Date.now()) return null
    }
    return { token, role: claims.role, email, expiresAt: typeof exp === 'number' ? exp * 1000 : undefined }
  } catch {
    return null
  }
}
