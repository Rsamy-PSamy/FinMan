const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!res.ok) throw new Error('Login failed')
  const data = await res.json()
  return data.access_token
}

async function authFetch(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('finman_token')
  const headers = { ...options.headers, 'Authorization': `Bearer ${token}` }
  const res = await fetch(`${BASE}${endpoint}`, { ...options, headers })
  if (res.status === 401) {
    localStorage.removeItem('finman_token')
    window.location.href = '/login'
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    console.error(`Failed to fetch ${endpoint}:`, res.status, res.statusText)
    throw new Error(`Failed to fetch ${endpoint}: ${res.statusText}`)
  }
  return await res.json()
}

export async function fetchTransactions() {
  return await authFetch('/transactions/')
}

export async function fetchLenders() {
  return await authFetch('/lenders/')
}

export async function fetchInvestments() {
  return await authFetch('/investments/')
}

export async function fetchBorrowers() {
  return await authFetch('/borrowers/')
}

export async function fetchLendingTransactions() {
  return await authFetch('/lending-transactions/')
}

export async function recordLendingSettlement(transactionId: string, payload: { fy_start_year: number, settled_amount: number, settlement_date: string }) {
  const token = localStorage.getItem('finman_token')
  const res = await fetch(`${BASE}/lending-transactions/${transactionId}/settle`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Failed to record settlement')
  }
  return await res.json()
}