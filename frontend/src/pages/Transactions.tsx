import React, { useEffect, useState } from 'react'
import { fetchTransactions } from '../api'

interface Transaction {
  _id: string
  amount: number
  category: string
  note?: string
  created_at: string
}

export default function Transactions() {
  const [txs, setTxs] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ amount: '', category: '', note: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    loadTransactions()
  }, [])

  async function loadTransactions() {
    try {
      setLoading(true)
      const list = await fetchTransactions()
      setTxs(list || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.amount || !formData.category) {
      alert('Please fill in amount and category')
      return
    }

    try {
      setIsSubmitting(true)
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/transactions/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('finman_token')}`
        },
        body: JSON.stringify({
          amount: parseFloat(formData.amount),
          category: formData.category,
          note: formData.note || null
        })
      })

      if (!response.ok) {
        throw new Error('Failed to create transaction')
      }

      setFormData({ amount: '', category: '', note: '' })
      setShowForm(false)
      await loadTransactions()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error creating transaction')
    } finally {
      setIsSubmitting(false)
    }
  }

  const totalAmount = txs.reduce((sum, tx) => sum + tx.amount, 0)

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Transactions</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Add Transaction'}
        </button>
      </div>

      {/* Summary Card */}
      <div className="bg-gray-100 p-4 rounded mb-6">
        <p className="text-gray-600">Total Amount</p>
        <p className="text-3xl font-bold text-green-600">${totalAmount.toFixed(2)}</p>
      </div>

      {/* Add Transaction Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded mb-6 border shadow">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-sm font-medium mb-1">Amount</label>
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
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-2 border rounded"
              >
                <option value="">Select Category</option>
                <option value="Food">Food</option>
                <option value="Transport">Transport</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Utilities">Utilities</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Shopping">Shopping</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note (Optional)</label>
              <input
                type="text"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Add a note..."
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            {isSubmitting ? 'Creating...' : 'Create Transaction'}
          </button>
        </form>
      )}

      {/* Error Message */}
      {error && <p className="text-red-500 mb-4">Error: {error}</p>}

      {/* Loading State */}
      {loading && <p>Loading transactions...</p>}

      {/* Empty State */}
      {!loading && !error && txs.length === 0 && (
        <p className="text-gray-500 text-center py-8">No transactions yet. Create one to get started!</p>
      )}

      {/* Transactions List */}
      {txs.length > 0 && (
        <div className="bg-white rounded shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-200">
              <tr>
                <th className="px-4 py-2 text-left">Category</th>
                <th className="px-4 py-2 text-right">Amount</th>
                <th className="px-4 py-2 text-left">Note</th>
                <th className="px-4 py-2 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((tx) => (
                <tr key={tx._id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{tx.category}</td>
                  <td className="px-4 py-3 text-right font-semibold text-green-600">
                    ${tx.amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{tx.note || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {new Date(tx.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
