export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString()
}

export function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return `$${num.toFixed(2)}`
}

export function getApiErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'response' in err) {
    const response = (err as { response?: { status?: number; data?: { error?: string } } }).response
    if (response?.data?.error) {
      return response.data.error
    }
    if (response?.status) {
      if (response.status >= 500) return 'Server error, please try again later'
      if (response.status === 404) return 'Resource not found'
      if (response.status === 409) return 'Conflict: operation cannot be completed'
    }
  }
  if (err instanceof Error) return err.message
  return 'An unexpected error occurred'
}
