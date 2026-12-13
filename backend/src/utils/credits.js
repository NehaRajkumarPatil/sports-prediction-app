const decimalPattern = /^(0|[1-9]\d{0,9})(\.\d{1,2})?$/

export const MAX_CREDIT_CENTS = 999999999999n

export function decimalToCents(value) {
  const stringValue = String(value)
  if (!decimalPattern.test(stringValue)) {
    throw new TypeError('Invalid virtual-credit decimal')
  }

  const [whole, fraction = ''] = stringValue.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
}

export function centsToDecimal(cents) {
  const negative = cents < 0n
  const absolute = negative ? -cents : cents
  const whole = absolute / 100n
  const fraction = String(absolute % 100n).padStart(2, '0')
  return `${negative ? '-' : ''}${whole}.${fraction}`
}

export function calculatePayoutCents(stakeCents, multiplier) {
  const multiplierCents = decimalToCents(multiplier)
  return (stakeCents * multiplierCents + 50n) / 100n
}
