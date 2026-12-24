#!/usr/bin/env node
/**
 * StyleLoop V2 — Secure Interactive Admin Account Setup
 *
 * Usage:
 *   npm run setup:admin
 *   npm run setup:admin -- --email "you@example.com" --name "Your Name"
 *
 * Security guarantees:
 * - Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY strictly from environment / .env.local.
 * - Prompts for password using hidden TTY input (never echoed, never logged, never saved).
 * - Requires password confirmation and enforces strong password rules.
 * - Never prints secrets or passwords.
 * - Creates the Supabase Auth user and assigns role='admin' in public.admin_users.
 * - Verifies both records afterward.
 */

import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { createClient } from '@supabase/supabase-js'

// Load .env.local / .env without printing values
function loadLocalEnv() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename)
    if (!fs.existsSync(filePath)) continue
    const content = fs.readFileSync(filePath, 'utf8')
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim()
      let val = trimmed.slice(eq + 1).trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      if (!process.env[key]) process.env[key] = val
    }
  }
}

function parseArg(flag) {
  const idx = process.argv.indexOf(flag)
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1].trim()
  return ''
}

function askVisible(promptText) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => {
      rl.close()
      resolve(answer.trim())
    })
  })
}

function askHidden(promptText) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Hidden password input requires an interactive terminal (TTY). Run this script directly in your local terminal.'))
      return
    }

    process.stdout.write(promptText)
    let input = ''
    const stdin = process.stdin
    const wasRaw = Boolean(stdin.isRaw)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')

    const onData = (chunk) => {
      const str = String(chunk)
      for (const ch of str) {
        if (ch === '\r' || ch === '\n' || ch === '\u0004') {
          stdin.setRawMode(wasRaw)
          stdin.pause()
          stdin.removeListener('data', onData)
          process.stdout.write('\n')
          resolve(input)
          return
        }
        if (ch === '\u0003') {
          stdin.setRawMode(wasRaw)
          stdin.pause()
          stdin.removeListener('data', onData)
          process.stdout.write('\nSetup cancelled.\n')
          process.exit(130)
        }
        if (ch === '\u007f' || ch === '\b') {
          if (input.length > 0) {
            input = input.slice(0, -1)
            process.stdout.write('\b \b')
          }
          continue
        }
        if (ch >= ' ') {
          input += ch
          process.stdout.write('*')
        }
      }
    }

    stdin.on('data', onData)
  })
}

function validatePassword(pw) {
  const issues = []
  if (pw.length < 10) issues.push('at least 10 characters')
  if (!/[a-z]/.test(pw)) issues.push('a lowercase letter')
  if (!/[A-Z]/.test(pw)) issues.push('an uppercase letter')
  if (!/[0-9]/.test(pw)) issues.push('a number')
  if (!/[^A-Za-z0-9]/.test(pw)) issues.push('a special character')
  return issues
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

async function main() {
  loadLocalEnv()

  console.log('\n================================================')
  console.log(' StyleLoop V2 — Secure Admin Account Setup')
  console.log('================================================\n')

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('YOUR_PROJECT_REF')) {
    console.error('ERROR: Missing required server-side Supabase credentials.\n')
    console.error('Please add the following to .env.local (never commit this file):')
    console.error('  SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co')
    console.error('  SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY')
    console.error('  VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co')
    console.error('  VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY\n')
    console.error('Then re-run: npm run setup:admin\n')
    process.exit(1)
  }

  // Preflight check: verify public.admin_users exists BEFORE prompting for password
  const preflight = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error: preErr, status: preStatus } = await preflight
    .from('admin_users')
    .select('id, user_id, email, display_name, role, created_at')
    .limit(0)
  if (preErr || preStatus >= 400) {
    console.error('ERROR: Database tables are not ready yet!')
    console.error(`  ${preErr?.message || `HTTP ${preStatus}`}\n`)
    console.error('Fix this first (takes 30 seconds):')
    console.error('  1. Open Supabase SQL Editor:')
    console.error(`     ${supabaseUrl.replace('https://', 'https://supabase.com/dashboard/project/').replace('.supabase.co', '/sql/new')}`)
    console.error('  2. Copy and run supabase/RUN_ME_FIRST.sql (or 001_styleloop_v2.sql then 003_admin_auth_upgrade.sql).')
    console.error('  3. Run: npm run check:supabase')
    console.error('  4. Then re-run: npm run setup:admin\n')
    process.exit(1)
  }

  let email = parseArg('--email')
  while (!isValidEmail(email)) {
    if (email) console.log('Please enter a valid email address.')
    email = await askVisible('Admin email address: ')
  }

  let displayName = parseArg('--name')
  while (!displayName) {
    displayName = await askVisible('Admin display name: ')
  }

  let password = ''
  while (true) {
    password = await askHidden('Enter admin password (hidden): ')
    const issues = validatePassword(password)
    if (issues.length > 0) {
      console.log(`Password must include ${issues.join(', ')}. Please try again.\n`)
      continue
    }
    const confirm = await askHidden('Confirm admin password (hidden): ')
    if (password !== confirm) {
      console.log('Passwords do not match. Please try again.\n')
      continue
    }
    break
  }

  console.log('\nSummary (password hidden):')
  console.log(`  Email:        ${email}`)
  console.log(`  Display Name: ${displayName}`)
  console.log('  Role:         admin')
  console.log(`  Supabase URL: ${supabaseUrl}\n`)

  const proceed = await askVisible('Create/update this admin account now? (yes/no): ')
  if (!['y', 'yes'].includes(proceed.toLowerCase())) {
    console.log('Cancelled. No changes were made.')
    process.exit(0)
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Step A: Find existing Auth user or create a new one
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (listErr) {
    console.error(`\nFailed to query Supabase Auth: ${listErr.message}`)
    console.error('Verify that SUPABASE_SERVICE_ROLE_KEY belongs to this project and has admin privileges.')
    process.exit(1)
  }

  let userId = listData.users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase())?.id || ''

  if (userId) {
    console.log('\nExisting Auth user found. Updating password and metadata securely…')
    const { error: updErr } = await supabase.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    })
    if (updErr) {
      console.error(`Failed to update Auth user: ${updErr.message}`)
      process.exit(1)
    }
  } else {
    console.log('\nCreating Supabase Auth user…')
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    })
    if (createErr || !created?.user?.id) {
      console.error(`Failed to create Auth user: ${createErr?.message || 'Unknown error'}`)
      process.exit(1)
    }
    userId = created.user.id
  }

  // Wipe password from local variable immediately
  password = ''

  // Step B: Assign admin profile & role='admin' in public.admin_users
  console.log('Assigning admin role in public.admin_users…')
  const { error: dbErr } = await supabase
    .from('admin_users')
    .upsert(
      {
        user_id: userId,
        email: email.toLowerCase(),
        display_name: displayName,
        role: 'admin',
      },
      { onConflict: 'user_id' },
    )

  if (dbErr) {
    console.error(`\nFailed to write public.admin_users: ${dbErr.message}`)
    console.error('Make sure you ran supabase/migrations/001_styleloop_v2.sql and 003_admin_auth_upgrade.sql first.')
    process.exit(1)
  }

  // Step C: Verify both Auth record and DB profile
  const { data: verifyUser, error: vuErr } = await supabase.auth.admin.getUserById(userId)
  const { data: verifyProfile, error: vpErr } = await supabase
    .from('admin_users')
    .select('id, user_id, email, display_name, role, created_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (vuErr || !verifyUser?.user || vpErr || !verifyProfile) {
    console.error('\nVerification check failed. Please inspect Supabase Auth and public.admin_users.')
    process.exit(1)
  }

  console.log('\n✅ SUCCESS — Admin account created and verified!')
  console.log(`  Admin Profile ID: ${verifyProfile.id}`)
  console.log(`  Auth User ID:     ${verifyProfile.user_id}`)
  console.log(`  Email:            ${verifyProfile.email}`)
  console.log(`  Display Name:     ${verifyProfile.display_name}`)
  console.log(`  Role:             ${verifyProfile.role}`)
  console.log(`  Email Confirmed:  ${Boolean(verifyUser.user.email_confirmed_at)}`)
  console.log('\nYou can now sign in at: /admin/login\n')
}

main().catch((err) => {
  console.error(`\nSetup error: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
