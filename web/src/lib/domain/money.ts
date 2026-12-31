/** Number of minor-unit digits, e.g. 2 for INR and 0 for JPY. */
export const minorDigits = (currency: string): number =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
  }).resolvedOptions().maximumFractionDigits ?? 2

export const currencySymbol = (currency: string): string =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value ?? currency

/** Parses a typed amount to minor units; NaN if it isn't a valid amount. */
export function parseMinor(text: string, currency: string): number {
  const digits = minorDigits(currency)
  const match = /^(\d+)(?:\.(\d*))?$/.exec(text.trim())
  const fraction = match?.[2] ?? ''
  if (!match || fraction.length > digits) return Number.NaN
  return Number(`${match[1]}${fraction.padEnd(digits, '0')}`)
}

export function formatMinorForInput(minor: number, currency: string): string {
  const digits = minorDigits(currency)
  return (minor / 10 ** digits).toFixed(digits)
}
