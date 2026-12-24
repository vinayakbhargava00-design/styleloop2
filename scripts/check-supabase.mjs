#!/usr/bin/env node
/**
 * StyleLoop V2 — Safe Supabase Configuration & Schema Check
 * NEVER prints secret credential values.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

function loadEnvFile(filename) {
  const filePath = path.resolve(process.cwd(), filename)
  if (!fs.existsSync(filePath)) return false
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const eq = t.indexOf('=')
    if (eq === -1) continue
    const k = t.slice(0, eq).trim()
    let v = t.slice(eq + 1).trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1)
    }
    if (!process.env[k]) process.env[k] = v
  }
  return true
}

const isPlaceholder = (v) =>
  !v || /YOUR_PROJECT_REF|YOUR_.*KEY|placeholder|example\.com/i.test(v)

const REQUIRED_TABLES = [
  'admin_users',
  'categories',
  'brands',
  'products',
  'product_images',
  'collections',
  'collection_products',
  'affiliate_links',
  'affiliate_clicks',
  'reviews',
  'wishlists',
]

async function main() {
  const hasEnvLocal = loadEnvFile('.env.local')
  const hasEnv = loadEnvFile('.env')
  console.log(`\nEnv files: .env.local=${hasEnvLocal ? 'FOUND' : 'MISSING'}, .env=${hasEnv ? 'FOUND' : 'MISSING'}`)

  const keys = [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
  ]
  let missing = 0
  for (const k of keys) {
    const val = process.env[k] || ''
    if (!val) {
      console.log(`  ${k}: MISSING`)
      missing++
    } else if (isPlaceholder(val)) {
      console.log(`  ${k}: PLACEHOLDER (replace with real value)`)
      missing++
    } else {
      console.log(`  ${k}: SET (length=${val.length})`)
    }
  }

  // Key separation check
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || ''
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (anonKey && serviceKey && anonKey === serviceKey) {
    console.error('\nCRITICAL: VITE_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are IDENTICAL! Never put the service role key in VITE_SUPABASE_ANON_KEY.')
    process.exit(1)
  }
  if (process.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
    console.error('\nCRITICAL: VITE_SUPABASE_SERVICE_ROLE_KEY is defined! Remove the VITE_ prefix immediately.')
    process.exit(1)
  }

  if (missing > 0) {
    console.error('\nSTOP: Supabase configuration is incomplete. No connectivity or migration tests could run.')
    console.error('Copy .env.example to .env.local and fill in your real Supabase project values.\n')
    process.exit(1)
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const client = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  console.log('\nChecking Supabase Auth connectivity…')
  const { error: authErr } = await client.auth.admin.listUsers({ page: 1, perPage: 1 })
  if (authErr) {
    console.error(`  Auth connectivity FAILED: ${authErr.message}`)
    process.exit(1)
  }
  console.log('  Auth connectivity: OK')

  console.log('\nChecking required database tables…')
  let missingTables = 0
  for (const tbl of REQUIRED_TABLES) {
    const { error, status } = await client.from(tbl).select('*', { count: 'exact' }).limit(0)
    if (error || status >= 400) {
      const label = error?.code === '42501' ? '[NO GRANT]' : '[MISSING]'
      console.log(`  ${label.padEnd(10)} public.${tbl} (status=${status}, ${error?.code || 'ERR'}: ${error?.message || 'not found'})`)
      missingTables++
    } else {
      console.log(`  [OK]       public.${tbl}`)
    }
  }

  // Verify admin_users columns
  const { error: colErr } = await client
    .from('admin_users')
    .select('id, user_id, email, display_name, role, created_at')
    .limit(1)
  if (colErr) {
    console.log(`\n  [ACTION NEEDED] admin_users columns check failed: ${colErr.message}`)
    console.log('  Run supabase/migrations/003_admin_auth_upgrade.sql in Supabase SQL Editor.')
  } else {
    console.log('\n  [OK]      admin_users has all required columns (id, user_id, email, display_name, role, created_at)')
  }

  if (missingTables > 0) {
    console.error(`\n${missingTables} table(s) missing. Run supabase/migrations/001_styleloop_v2.sql and 003_admin_auth_upgrade.sql in Supabase SQL Editor.`)
    process.exit(1)
  }
  console.log('\nAll Supabase connectivity & schema checks PASSED.\n')
}

main().catch((err) => {
  console.error(`\nCheck failed: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
