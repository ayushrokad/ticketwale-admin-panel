import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { hashPassword, seedDevAccounts } from './scripts/seed-dev-accounts.mjs'

const STORE_PATH = path.resolve(process.cwd(), '.dev-accounts.json')
const SESSIONS_PATH = path.resolve(process.cwd(), '.dev-sessions.json')
const SESSION_TTL_MS = 1000 * 60 * 60 * 8 // 8 hours

interface StoredAccount {
  id: string
  username: string
  email: string
  name: string
  phone: string
  role: 'ORGANIZER' | 'ADMIN' | 'SUB_ADMIN' | 'GATE_STAFF'
  organizationId: string
  organizationName: string
  passwordHash: string
  mustChangePassword: boolean
}

interface StoredDevSession {
  accountId: string
  role: string
  expiresAt: number
}

function loadPersistedSessions(): Map<string, StoredDevSession> {
  const map = new Map<string, StoredDevSession>()
  if (!fs.existsSync(SESSIONS_PATH)) return map
  try {
    const raw = JSON.parse(fs.readFileSync(SESSIONS_PATH, 'utf8')) as Record<string, StoredDevSession>
    const now = Date.now()
    for (const [token, sess] of Object.entries(raw)) {
      if (sess && typeof sess.expiresAt === 'number' && sess.expiresAt > now) {
        map.set(token, sess)
      }
    }
  } catch {
    // Ignore corrupted session store
  }
  return map
}

function savePersistedSessions(sessions: Map<string, StoredDevSession>) {
  const now = Date.now()
  const out: Record<string, StoredDevSession> = {}
  for (const [token, sess] of sessions.entries()) {
    if (sess.expiresAt > now) {
      out[token] = sess
    }
  }
  try {
    fs.writeFileSync(SESSIONS_PATH, JSON.stringify(out, null, 2), 'utf8')
  } catch {
    // Ignore disk write error in dev plugin
  }
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':')
  if (!salt || !keyHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(keyHex, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

function readAccounts(): StoredAccount[] {
  if (!fs.existsSync(STORE_PATH)) {
    seedDevAccounts({ silent: true })
  }
  try {
    const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as {
      accounts?: StoredAccount[]
    }
    return Array.isArray(raw.accounts) ? raw.accounts : []
  } catch {
    return []
  }
}

function writeAccounts(accounts: StoredAccount[]) {
  fs.writeFileSync(
    STORE_PATH,
    JSON.stringify({ seededAt: new Date().toISOString(), accounts }, null, 2),
    'utf8'
  )
}

function sanitizeUser(acc: StoredAccount) {
  return {
    id: acc.id,
    username: acc.username,
    name: acc.name,
    email: acc.email,
    phone: acc.phone,
    role: acc.role,
    organizationId: acc.organizationId,
    organizationName: acc.organizationName,
    mustChangePassword: acc.mustChangePassword,
  }
}

function readBody(req: NodeJS.ReadableStream): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += String(chunk)
    })
    req.on('end', () => {
      try {
        resolve(data ? (JSON.parse(data) as Record<string, unknown>) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(
  res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void },
  status: number,
  payload: unknown
) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

/**
 * Development-only authentication middleware.
 * Persists dev sessions in `.dev-sessions.json` (git-ignored) so server restarts do not
 * prematurely invalidate active browser sessions. Never bundled into production builds.
 */
export function devAuthPlugin(): Plugin {
  const activeSessions = loadPersistedSessions()

  const getValidSession = (headers: Record<string, string | string[] | undefined>) => {
    const customJwt = typeof headers['jwt'] === 'string' ? headers['jwt'] : ''
    const authHeader = typeof headers.authorization === 'string' ? headers.authorization : ''
    const token = (customJwt || authHeader.replace(/^Bearer\s+/i, '')).trim()
    if (!token) return null
    const session = activeSessions.get(token)
    if (!session || session.expiresAt < Date.now()) {
      if (session) {
        activeSessions.delete(token)
        savePersistedSessions(activeSessions)
      }
      return null
    }
    return { token, session }
  }

  return {
    name: 'ticketwale-dev-auth',
    apply: 'serve',
    configureServer(server) {
      // Idempotent initialization on dev startup: skips existing accounts so password changes persist
      seedDevAccounts({ silent: true })

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/__dev-auth/')) {
          return next()
        }

        try {
          if (req.url === '/__dev-auth/login' && req.method === 'POST') {
            const body = await readBody(req)
            const identifier = String(body.identifier ?? '').trim().toLowerCase()
            const password = String(body.password ?? '')
            if (!identifier || !password) {
              return sendJson(res, 400, { error: 'Username/email and password are required.' })
            }

            const accounts = readAccounts()
            const account = accounts.find(
              (a) =>
                a.username.toLowerCase() === identifier ||
                a.email.toLowerCase() === identifier
            )

            if (!account || !verifyPassword(password, account.passwordHash)) {
              return sendJson(res, 401, { error: 'Invalid username/email or password.' })
            }

            const token = crypto.randomBytes(24).toString('hex')
            const expiresAt = Date.now() + SESSION_TTL_MS
            activeSessions.set(token, {
              accountId: account.id,
              role: account.role,
              expiresAt,
            })
            savePersistedSessions(activeSessions)

            return sendJson(res, 200, {
              token,
              expiresAt,
              user: sanitizeUser(account),
            })
          }

          if (req.url === '/__dev-auth/session' && req.method === 'GET') {
            const found = getValidSession(req.headers)
            if (!found) {
              return sendJson(res, 401, { error: 'Session expired or invalid.' })
            }
            const account = readAccounts().find((a) => a.id === found.session.accountId)
            if (!account) {
              return sendJson(res, 401, { error: 'Account no longer exists.' })
            }
            return sendJson(res, 200, {
              user: sanitizeUser(account),
              expiresAt: found.session.expiresAt,
            })
          }

          if (req.url === '/__dev-auth/verify-password' && req.method === 'POST') {
            const found = getValidSession(req.headers)
            if (!found) {
              return sendJson(res, 401, { error: 'Session expired. Please sign in again.' })
            }
            const body = await readBody(req)
            const password = String(body.password ?? '')
            const account = readAccounts().find((a) => a.id === found.session.accountId)
            if (!account || !verifyPassword(password, account.passwordHash)) {
              return sendJson(res, 403, { error: 'Incorrect confirmation password.' })
            }
            return sendJson(res, 200, { verified: true })
          }

          if (req.url === '/__dev-auth/profile' && req.method === 'PATCH') {
            const found = getValidSession(req.headers)
            if (!found) {
              return sendJson(res, 401, { error: 'Session expired. Please sign in again.' })
            }
            const body = await readBody(req)
            const accounts = readAccounts()
            const idx = accounts.findIndex((a) => a.id === found.session.accountId)
            if (idx === -1) {
              return sendJson(res, 404, { error: 'Account not found.' })
            }
            const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : accounts[idx].name
            const nextPhone = typeof body.phone === 'string' ? body.phone.trim() : accounts[idx].phone
            accounts[idx] = { ...accounts[idx], name: nextName, phone: nextPhone }
            writeAccounts(accounts)
            return sendJson(res, 200, { user: sanitizeUser(accounts[idx]) })
          }

          if (req.url === '/__dev-auth/change-password' && req.method === 'POST') {
            const found = getValidSession(req.headers)
            if (!found) {
              return sendJson(res, 401, { error: 'Session expired. Please sign in again.' })
            }

            const body = await readBody(req)
            const currentPassword = String(body.currentPassword ?? '')
            const newPassword = String(body.newPassword ?? '')

            if (newPassword.length < 8) {
              return sendJson(res, 400, {
                error: 'New password must be at least 8 characters.',
              })
            }

            const accounts = readAccounts()
            const idx = accounts.findIndex((a) => a.id === found.session.accountId)
            if (idx === -1) {
              return sendJson(res, 404, { error: 'Account not found.' })
            }

            if (!verifyPassword(currentPassword, accounts[idx].passwordHash)) {
              return sendJson(res, 403, { error: 'Current password is incorrect.' })
            }

            accounts[idx] = {
              ...accounts[idx],
              passwordHash: hashPassword(newPassword),
              mustChangePassword: false,
            }
            writeAccounts(accounts)

            return sendJson(res, 200, {
              message: 'Password updated successfully.',
              user: sanitizeUser(accounts[idx]),
            })
          }

          if (req.url === '/__dev-auth/logout' && req.method === 'POST') {
            const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
            if (token) {
              activeSessions.delete(token)
              savePersistedSessions(activeSessions)
            }
            return sendJson(res, 200, { ok: true })
          }

          return sendJson(res, 404, { error: 'Unknown dev-auth endpoint.' })
        } catch (err) {
          return sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Internal dev auth error.',
          })
        }
      })
    },
  }
}
