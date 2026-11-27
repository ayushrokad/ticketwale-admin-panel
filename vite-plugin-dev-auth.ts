import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { hashPassword, seedDevAccounts } from './scripts/seed-dev-accounts.mjs'

const STORE_PATH = path.resolve(process.cwd(), '.dev-accounts.json')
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

const activeSessions = new Map<string, { accountId: string; role: string; expiresAt: number }>()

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

function sendJson(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

/**
 * Development-only authentication middleware.
 * Only registered during `vite dev` (apply: 'serve'), never bundled into production builds.
 */
export function devAuthPlugin(): Plugin {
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

            return sendJson(res, 200, {
              token,
              expiresAt,
              user: sanitizeUser(account),
            })
          }

          if (req.url === '/__dev-auth/session' && req.method === 'GET') {
            const auth = req.headers.authorization || ''
            const token = auth.replace(/^Bearer\s+/i, '').trim()
            const session = activeSessions.get(token)
            if (!session || session.expiresAt < Date.now()) {
              activeSessions.delete(token)
              return sendJson(res, 401, { error: 'Session expired or invalid.' })
            }
            const account = readAccounts().find((a) => a.id === session.accountId)
            if (!account) {
              return sendJson(res, 401, { error: 'Account no longer exists.' })
            }
            return sendJson(res, 200, {
              user: sanitizeUser(account),
              expiresAt: session.expiresAt,
            })
          }

          if (req.url === '/__dev-auth/change-password' && req.method === 'POST') {
            const auth = req.headers.authorization || ''
            const token = auth.replace(/^Bearer\s+/i, '').trim()
            const session = activeSessions.get(token)
            if (!session || session.expiresAt < Date.now()) {
              activeSessions.delete(token)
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
            const idx = accounts.findIndex((a) => a.id === session.accountId)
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
            const auth = req.headers.authorization || ''
            const token = auth.replace(/^Bearer\s+/i, '').trim()
            activeSessions.delete(token)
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
