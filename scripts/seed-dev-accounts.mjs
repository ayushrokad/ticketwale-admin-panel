import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const STORE_PATH = path.resolve(process.cwd(), '.dev-accounts.json')

const DEV_ACCOUNTS = [
  {
    id: 'usr-dev-admin',
    username: 'admin',
    email: 'admin@ticketwale.example',
    name: 'Admin',
    phone: '',
    role: 'ADMIN',
    organizationId: 'org-ticketwale-dev',
    organizationName: 'Ticketwale Operations',
    initialPassword: process.env.TW_DEV_ADMIN_PASSWORD || 'TwAdmin#2026!A9',
  },
  {
    id: 'usr-dev-organizer',
    username: 'organizer',
    email: 'organizer@ticketwale.example',
    name: 'Organizer',
    phone: '',
    role: 'ORGANIZER',
    organizationId: 'org-ticketwale-dev',
    organizationName: 'Ticketwale Operations',
    initialPassword: process.env.TW_DEV_ORGANIZER_PASSWORD || 'TwOrg#2026!B7',
  },
  {
    id: 'usr-dev-subadmin',
    username: 'subadmin',
    email: 'subadmin@ticketwale.example',
    name: 'Sub Admin',
    phone: '',
    role: 'SUB_ADMIN',
    organizationId: 'org-ticketwale-dev',
    organizationName: 'Ticketwale Operations',
    initialPassword: process.env.TW_DEV_SUBADMIN_PASSWORD || 'TwSub#2026!C4',
  },
  {
    id: 'usr-dev-gatestaff',
    username: 'gatestaff',
    email: 'staff@ticketwale.example',
    name: 'Gate Staff',
    phone: '',
    role: 'GATE_STAFF',
    organizationId: 'org-ticketwale-dev',
    organizationName: 'Ticketwale Operations',
    initialPassword: process.env.TW_DEV_GATESTAFF_PASSWORD || 'TwGate#2026!D8',
  },
]

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function seedDevAccounts({ silent = false } = {}) {
  let store = { seededAt: new Date().toISOString(), accounts: [] }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'))
      if (Array.isArray(parsed.accounts)) {
        store = parsed
      }
    } catch {
      store = { seededAt: new Date().toISOString(), accounts: [] }
    }
  }

  let createdCount = 0
  let skippedCount = 0

  for (const seed of DEV_ACCOUNTS) {
    const exists = store.accounts.some(
      (acc) =>
        acc.username.toLowerCase() === seed.username.toLowerCase() ||
        acc.email.toLowerCase() === seed.email.toLowerCase()
    )

    // Repeatable & non-destructive: never duplicate or overwrite changed passwords
    if (exists) {
      skippedCount += 1
      continue
    }

    store.accounts.push({
      id: seed.id,
      username: seed.username,
      email: seed.email,
      name: seed.name,
      phone: seed.phone,
      role: seed.role,
      organizationId: seed.organizationId,
      organizationName: seed.organizationName,
      passwordHash: hashPassword(seed.initialPassword),
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
    })
    createdCount += 1
  }

  if (createdCount > 0 || !fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8')
  }

  if (!silent) {
    console.log(
      `[Ticketwale Dev Seed] Created: ${createdCount}, Skipped existing: ${skippedCount} (${STORE_PATH})`
    )
  }

  return { createdCount, skippedCount, total: store.accounts.length }
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) ===
  path.resolve(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'))

if (isDirectRun) {
  if (process.env.NODE_ENV === 'production') {
    console.error('[Ticketwale Dev Seed] Refusing to seed demo credentials in production.')
    process.exit(1)
  }
  seedDevAccounts()
}
