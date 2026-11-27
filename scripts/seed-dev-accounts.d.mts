export function hashPassword(password: string): string
export function seedDevAccounts(opts?: { silent?: boolean }): {
  createdCount: number
  skippedCount: number
  total: number
}
