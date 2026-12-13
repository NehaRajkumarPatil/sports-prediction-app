import dotenv from 'dotenv'
import { X509Certificate } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

const backendDirectory = fileURLToPath(new URL('../../', import.meta.url))
const port = Number(process.env.PORT ?? 5000)
const databasePort = Number(process.env.DB_PORT ?? 3306)
const nodeEnv = process.env.NODE_ENV ?? 'development'
const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173'
const initialVirtualCreditsRaw = process.env.INITIAL_VIRTUAL_CREDITS ?? '1000'
const predictionPayoutMultiplierRaw =
  process.env.PREDICTION_PAYOUT_MULTIPLIER ?? '2.0'
const jwtSecret = process.env.JWT_SECRET
const databaseSslCaPath = process.env.DB_SSL_CA
const databaseSslCaFingerprint = process.env.DB_SSL_CA_SHA256
  ?.replace(/:/g, '')
  .toUpperCase()
const databaseSslVerifyIdentityRaw = process.env.DB_SSL_VERIFY_IDENTITY

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535')
}

if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
  throw new Error('DB_PORT must be an integer between 1 and 65535')
}

if (!/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/.test(initialVirtualCreditsRaw)) {
  throw new Error('INITIAL_VIRTUAL_CREDITS must be a nonnegative amount with at most two decimal places')
}

if (
  !/^(0|[1-9]\d{0,3})(\.\d{1,2})?$/.test(predictionPayoutMultiplierRaw) ||
  Number(predictionPayoutMultiplierRaw) < 1 ||
  Number(predictionPayoutMultiplierRaw) > 1000
) {
  throw new Error('PREDICTION_PAYOUT_MULTIPLIER must be between 1 and 1000 with at most two decimal places')
}

if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 bytes')
}

if (databaseSslCaFingerprint && !/^[A-F0-9]{64}$/.test(databaseSslCaFingerprint)) {
  throw new Error('DB_SSL_CA_SHA256 must be a SHA-256 certificate fingerprint')
}

if (databaseSslCaFingerprint && !databaseSslCaPath) {
  throw new Error('DB_SSL_CA is required when DB_SSL_CA_SHA256 is set')
}

if (
  databaseSslVerifyIdentityRaw !== undefined &&
  !['true', 'false'].includes(databaseSslVerifyIdentityRaw.toLowerCase())
) {
  throw new Error('DB_SSL_VERIFY_IDENTITY must be true or false')
}

if (
  databaseSslVerifyIdentityRaw?.toLowerCase() === 'false' &&
  !databaseSslCaFingerprint
) {
  throw new Error('DB_SSL_CA_SHA256 is required when DB_SSL_VERIFY_IDENTITY is false')
}

if (nodeEnv === 'production') {
  if (!process.env.FRONTEND_URL) {
    throw new Error('FRONTEND_URL must be set in production')
  }
  let productionFrontendUrl
  try {
    productionFrontendUrl = new URL(frontendUrl)
  } catch {
    throw new Error('FRONTEND_URL must be a valid HTTPS origin in production')
  }
  if (
    productionFrontendUrl.protocol !== 'https:' ||
    productionFrontendUrl.origin !== frontendUrl
  ) {
    throw new Error('FRONTEND_URL must be a valid HTTPS origin in production')
  }
  if (!databaseSslCaPath) {
    throw new Error('DB_SSL_CA must be configured for production MySQL connections')
  }
}

const databaseSslCa = databaseSslCaPath
  ? readFileSync(resolve(backendDirectory, databaseSslCaPath))
  : undefined

if (databaseSslCa && databaseSslCaFingerprint) {
  const actualFingerprint = new X509Certificate(databaseSslCa).fingerprint256
    .replace(/:/g, '')
    .toUpperCase()
  if (actualFingerprint !== databaseSslCaFingerprint) {
    throw new Error('MySQL TLS CA fingerprint does not match DB_SSL_CA_SHA256')
  }
}

const databaseSsl = databaseSslCa
  ? {
      ca: databaseSslCa,
      rejectUnauthorized: true,
      verifyIdentity:
        databaseSslVerifyIdentityRaw === undefined ||
        databaseSslVerifyIdentityRaw.toLowerCase() === 'true',
    }
  : undefined

export const env = {
  port,
  nodeEnv,
  frontendUrl,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  initialVirtualCredits: Number(initialVirtualCreditsRaw),
  predictionPayoutMultiplier: predictionPayoutMultiplierRaw,
  database: {
    host: process.env.DB_HOST ?? 'localhost',
    port: databasePort,
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    name: process.env.DB_NAME ?? 'sports_prediction_app',
    ssl: databaseSsl,
  },
  databaseConfigured: Boolean(
    process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME,
  ),
}
