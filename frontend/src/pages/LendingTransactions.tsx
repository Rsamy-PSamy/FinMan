import React, { useEffect, useState } from 'react'
import { fetchBorrowers, fetchLendingTransactions, fetchInvestments } from '../api'

interface Borrower {
  _id: string
  name: string
  contact?: string
  address?: string
  notes?: string
  created_at: string
}

interface Investment {
  _id: string
  amount: number
  disinvested_amount?: number
}

interface LendingTransaction {
  _id: string
  borrower_id: string
  amount: number
  lending_date: string
  interest_rate_per_month: number
  notes?: string
  repayments?: Array<{ amount: number; repayment_date: string; created_at: string }>
  created_at: string
}

const formatINR = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount)
}

export default function LendingTransactions() {
  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [transactions, setTransactions] = useState<LendingTransaction[]>([])
  const [investments, setInvestments] = useState<Investment[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    borrower_id: '',
    amount: '',
    lending_date: '',
    interest_rate_per_month: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [showRepaymentModal, setShowRepaymentModal] = useState(false)
  const [repaymentingTransactionId, setRepaymentingTransactionId] = useState<string | null>(null)
  const [repaymentData, setRepaymentData] = useState({ amount: '', repayment_date: '' })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [borrowerData, transactionData, investmentData] = await Promise.all([
        fetchBorrowers(),
        fetchLendingTransactions(),
        fetchInvestments()
      ])

      setBorrowers(borrowerData || [])
      setTransactions(transactionData || [])
      setInvestments(investmentData || [])

      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.borrower_id || !formData.amount || !formData.interest_rate_per_month) {
      alert('Please fill in required fields')
      return
    }

    const lendingAmount = parseFloat(formData.amount);

    // Check available limit
    // For editing, we must not include the current outstanding amount in the total outstanding limit
    const currentTransactionId = editingTransactionId;
    let otherOutstanding = 0;
    if (editingTransactionId) {
      otherOutstanding = transactions.reduce((sum, tx) => {
        if (tx._id === currentTransactionId) return sum;
        const repaid = tx.repayments ? tx.repayments.reduce((rSum, r) => rSum + r.amount, 0) : 0;
        return sum + (tx.amount - repaid);
      }, 0);
    } else {
      otherOutstanding = totalOutstanding;
    }

    const availableForThisTx = totalInvested - otherOutstanding;
    if (lendingAmount > availableForThisTx) {
      alert(`Lending amount exceeds available investment. Available: ${formatINR(availableForThisTx)}`);
      return;
    }

    try {
      setIsSubmitting(true)
      const token = localStorage.getItem('finman_token')
      const url = editingTransactionId
        ? `/lending-transactions/${editingTransactionId}`
        : '/lending-transactions/'

      const method = editingTransactionId ? 'PUT' : 'POST'

      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          borrower_id: formData.borrower_id,
          amount: parseFloat(formData.amount),
          lending_date: formData.lending_date || null,
          interest_rate_per_month: parseFloat(formData.interest_rate_per_month),
          notes: ''
        })
      })

      if (!response.ok) throw new Error('Failed to save lending transaction')

      setFormData({ borrower_id: '', amount: '', lending_date: '', interest_rate_per_month: '' })
      setEditingTransactionId(null)
      setShowForm(false)
      setShowDropdown(false)
      setSearchInput('')
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error saving lending transaction')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Are you sure you want to delete this lending transaction?')) return

    try {
      const token = localStorage.getItem('finman_token')
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/lending-transactions/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Failed to delete lending transaction')
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error deleting lending transaction')
    }
  }

  function startEdit(transaction: LendingTransaction) {
    const borrowerName = getBorrowerName(transaction.borrower_id)
    setFormData({
      borrower_id: transaction.borrower_id,
      amount: transaction.amount.toString(),
      lending_date: transaction.lending_date.split('T')[0],
      interest_rate_per_month: transaction.interest_rate_per_month.toString()
    })
    setSearchInput(borrowerName)
    setEditingTransactionId(transaction._id)
    setShowForm(true)
  }

  function cancelEdit() {
    setFormData({ borrower_id: '', amount: '', lending_date: '', interest_rate_per_month: '' })
    setEditingTransactionId(null)
    setShowForm(false)
    setShowDropdown(false)
    setSearchInput('')
  }

  function openRepaymentModal(transactionId: string) {
    setRepaymentingTransactionId(transactionId)
    setRepaymentData({ amount: '', repayment_date: '' })
    setShowRepaymentModal(true)
  }

  function closeRepaymentModal() {
    setShowRepaymentModal(false)
    setRepaymentingTransactionId(null)
    setRepaymentData({ amount: '', repayment_date: '' })
  }

  async function handleRepayment(e: React.FormEvent) {
    e.preventDefault()
    if (!repaymentData.amount || !repaymentingTransactionId) {
      alert('Please fill in the repayment amount')
      return
    }

    try {
      setIsSubmitting(true)
      const token = localStorage.getItem('finman_token')
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/lending-transactions/${repaymentingTransactionId}/repay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(repaymentData.amount),
          repayment_date: repaymentData.repayment_date || null
        })
      })

      if (!response.ok) throw new Error('Failed to record repayment')
      closeRepaymentModal()
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error recording repayment')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getBorrowerName = (borrowerId: string) => {
    return borrowers.find((b: Borrower) => b._id === borrowerId)?.name || 'Unknown'
  }

  const filteredBorrowers = borrowers.filter((borrower: Borrower) =>
    borrower.name.toLowerCase().includes(searchInput.toLowerCase())
  )

  const handleSelectBorrower = (borrowerId: string, borrowerName: string) => {
    setFormData({ ...formData, borrower_id: borrowerId })
    setSearchInput(borrowerName)
    setShowDropdown(false)
  }

  // Calculate total invested
  const totalInvested = investments.reduce((sum: number, inv: Investment) => sum + (inv.amount - (inv.disinvested_amount || 0)), 0);

  // Calculate outstanding amount: principal minus repayments
  const totalOutstanding = transactions.reduce((sum: number, tx: LendingTransaction) => {
    const repaid = tx.repayments ? tx.repayments.reduce((rSum: number, r: { amount: number }) => rSum + r.amount, 0) : 0;
    return sum + (tx.amount - repaid);
  }, 0);

  const availableInvestment = totalInvested - totalOutstanding;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Lending Transactions</h1>
        <button
          onClick={() => {
            if (showForm) {
              cancelEdit()
            } else {
              setShowForm(true)
              setSearchInput('')
              setFormData({ borrower_id: '', amount: '', lending_date: '', interest_rate_per_month: '' })
            }
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Add Lending'}
        </button>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-100 p-4 rounded">
          <p className="text-gray-600">Total Outstanding Amount</p>
          <p className="text-3xl font-bold text-green-600">{formatINR(totalOutstanding)}</p>
        </div>
        <div className="bg-gray-100 p-4 rounded">
          <p className="text-gray-600">Available to Lend</p>
          <p className={`text-3xl font-bold ${availableInvestment < 0 ? 'text-red-600' : 'text-blue-600'}`}>
            {formatINR(availableInvestment)}
          </p>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded mb-6 border shadow">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="relative">
              <label className="block text-sm font-medium mb-1">Borrower *</label>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value)
                  setShowDropdown(true)
                  if (!e.target.value) {
                    setFormData({ ...formData, borrower_id: '' })
                  }
                }}
                onFocus={() => setShowDropdown(true)}
                className="w-full p-2 border rounded"
                placeholder="Type to search borrowers..."
              />
              {showDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded shadow-lg z-10 max-h-60 overflow-y-auto">
                  {filteredBorrowers.length > 0 ? (
                    filteredBorrowers.map((borrower) => (
                      <div
                        key={borrower._id}
                        onClick={() => handleSelectBorrower(borrower._id, borrower.name)}
                        className={`px-4 py-2 cursor-pointer hover:bg-blue-100 ${formData.borrower_id === borrower._id ? 'bg-blue-200' : ''
                          }`}
                      >
                        {borrower.name}
                        {borrower.contact && <span className="text-xs text-gray-500 ml-2">({borrower.contact})</span>}
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-gray-500">No borrowers found</div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date of Lending</label>
              <input
                type="date"
                value={formData.lending_date}
                onChange={(e) => setFormData({ ...formData, lending_date: e.target.value })}
                className="w-full p-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Interest Rate Per Month (%) *</label>
              <input
                type="number"
                step="0.01"
                value={formData.interest_rate_per_month}
                onChange={(e) => setFormData({ ...formData, interest_rate_per_month: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              {isSubmitting ? 'Saving...' : (editingTransactionId ? 'Update' : 'Create')}
            </button>
            {editingTransactionId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {/* Error Message */}
      {error && <p className="text-red-500 mb-4">Error: {error}</p>}

      {/* Loading State */}
      {loading && <p>Loading data...</p>}

      {/* Empty State */}
      {!loading && !error && transactions.length === 0 && (
        <p className="text-gray-500 text-center py-8">No lending transactions yet. Create one to get started!</p>
      )}

      {/* Transactions List */}
      {transactions.length > 0 && (
        <div className="bg-white rounded shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium">Borrower</th>
                <th className="px-6 py-3 text-left text-sm font-medium">Amount</th>
                <th className="px-6 py-3 text-left text-sm font-medium">Lending Date</th>
                <th className="px-6 py-3 text-left text-sm font-medium">Interest Rate (% p.m.)</th>
                <th className="px-6 py-3 text-center text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {[...transactions]
                .sort((a, b) => new Date(b.lending_date).getTime() - new Date(a.lending_date).getTime())
                .map((transaction) => (
                  <tr key={transaction._id} className="border-t hover:bg-gray-50">
                    <td className="px-6 py-3 font-semibold text-gray-800">{getBorrowerName(transaction.borrower_id)}</td>
                    <td className="px-6 py-3 font-semibold text-green-600">
                      {transaction.repayments && transaction.repayments.length > 0 ? (
                        <span>
                          {formatINR(transaction.amount)} → {formatINR(transaction.amount - transaction.repayments.reduce((sum: number, r: { amount: number }) => sum + r.amount, 0))}
                          <div className="text-xs text-red-600 font-normal">
                            -{formatINR(transaction.repayments.reduce((sum: number, r: { amount: number }) => sum + r.amount, 0))} repaid
                          </div>
                        </span>
                      ) : (
                        formatINR(transaction.amount)
                      )}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-600">
                      {new Date(transaction.lending_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-600">{transaction.interest_rate_per_month}%</td>
                    <td className="px-6 py-3 text-center">
                      <div className="flex gap-2 justify-center">
                        <button
                          onClick={() => startEdit(transaction)}
                          className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => openRepaymentModal(transaction._id)}
                          className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                        >
                          Repay
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Repayment Modal */}
      {showRepaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded shadow-lg p-6 max-w-sm w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Record Repayment</h2>
            <form onSubmit={handleRepayment}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Repayment Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={repaymentData.amount}
                  onChange={(e) => setRepaymentData({ ...repaymentData, amount: e.target.value })}
                  className="w-full p-2 border rounded"
                  placeholder="0.00"
                  autoFocus
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Repayment Date</label>
                <input
                  type="date"
                  value={repaymentData.repayment_date}
                  onChange={(e) => setRepaymentData({ ...repaymentData, repayment_date: e.target.value })}
                  className="w-full p-2 border rounded"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={closeRepaymentModal}
                  className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  {isSubmitting ? 'Recording...' : 'Record Repayment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
