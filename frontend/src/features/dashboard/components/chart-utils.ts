export function amountAsCents(value: string): bigint {
  return BigInt(value.replaceAll(',', '').replace('.', ''))
}

export function percentOfMaximum(value: string, maximum: bigint): number {
  if (maximum <= 0n) return 0
  return Number((amountAsCents(value) * 10000n) / maximum) / 100
}
