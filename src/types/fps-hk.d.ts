declare module 'fps-hk' {
  interface FpsHk {
    setAdditionalCustomerDataRequest(value: string): void
    setBillNumber(value: string): void
    setCustomerLabel(value: string): void
    setBankCode(value: string): void
    setMerchantID(value: string): void
    setMerchantMobileNumber(value: string): void
    setMerchantEmail(value: string): void
    setMobileNumber(value: string): void
    setPurposeOfTransaction(value: string): void
    setLoyaltyNumber(value: string): void
    setReferenceLabel(value: string): void
    setStoreLabel(value: string): void
    setTerminalLabel(value: string): void
    setTransactionAmount(value: string): void
    setTransactionCurrency(value: string): void
    generate(): string
    reset(): void
  }

  const fpsHk: FpsHk
  export default fpsHk
}
