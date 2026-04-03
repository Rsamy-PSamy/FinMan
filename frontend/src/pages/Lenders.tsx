import React, { useEffect, useState } from 'react'
import { fetchLenders, fetchInvestments } from '../api'

interface Lender {
  _id: string
  name: string
  contact?: string
  address?: string
  notes?: string
  created_at: string
}

interface Investment {
  _id: string
  lender_id: string
  amount: number
  invested_date: string
  disinvested_amount?: number
  disinvested_date?: string
  notes?: string
  created_at: string
}

const formatINR = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount)
}

export default function Lenders() {
  const [lenders, setLenders] = useState<Lender[]>([])
  const [investments, setInvestments] = useState<Investment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showLenderForm, setShowLenderForm] = useState(false)
  const [editingLenderId, setEditingLenderId] = useState<string | null>(null)
  const [lenderFormData, setLenderFormData] = useState({
    name: '',
    contact: '',
    address: '',
    notes: ''
  })
  const [isSubmittingLender, setIsSubmittingLender] = useState(false)

  // Investment modal state
  const [showInvestmentModal, setShowInvestmentModal] = useState(false)
  const [selectedLenderId, setSelectedLenderId] = useState<string | null>(null)
  const [investmentFormData, setInvestmentFormData] = useState({
    amount: '',
    invested_date: '',
    notes: ''
  })
  const [isSubmittingInvestment, setIsSubmittingInvestment] = useState(false)

  // Disinvestment modal state
  const [showDisinvestModal, setShowDisinvestModal] = useState(false)
  const [selectedInvestmentId, setSelectedInvestmentId] = useState<string | null>(null)
  const [disinvestFormData, setDisinvestFormData] = useState({
    amount: '',
    disinvested_date: ''
  })
  const [isSubmittingDisinvest, setIsSubmittingDisinvest] = useState(false)

  const [expandedLenders, setExpandedLenders] = useState<Record<string, boolean>>({})
  const toggleExpand = (id: string) => {
    setExpandedLenders(prev => ({ ...prev, [id]: !prev[id] }))
  }

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [lenderData, investmentData] = await Promise.all([
        fetchLenders(),
        fetchInvestments()
      ])

      setLenders(lenderData || [])
      setInvestments(investmentData || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddLender(e: React.FormEvent) {
    e.preventDefault()
    if (!lenderFormData.name) {
      alert('Please fill in lender name')
      return
    }

    try {
      setIsSubmittingLender(true)
      const token = localStorage.getItem('finman_token')
      const url = editingLenderId
        ? `/lenders/${editingLenderId}`
        : '/lenders/'

      const method = editingLenderId ? 'PUT' : 'POST'

      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: lenderFormData.name,
          contact: lenderFormData.contact || null,
          address: lenderFormData.address || null,
          notes: lenderFormData.notes || null
        })
      })

      if (!response.ok) throw new Error(editingLenderId ? 'Failed to update lender' : 'Failed to create lender')

      setLenderFormData({ name: '', contact: '', address: '', notes: '' })
      setEditingLenderId(null)
      setShowLenderForm(false)
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error saving lender')
    } finally {
      setIsSubmittingLender(false)
    }
  }

  async function handleAddInvestment(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedLenderId || !investmentFormData.amount) {
      alert('Please fill in amount')
      return
    }

    try {
      setIsSubmittingInvestment(true)
      const token = localStorage.getItem('finman_token')

      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/investments/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          lender_id: selectedLenderId,
          amount: parseFloat(investmentFormData.amount),
          invested_date: investmentFormData.invested_date || null,
          notes: investmentFormData.notes || null
        })
      })

      if (!response.ok) throw new Error('Failed to add investment')

      setInvestmentFormData({ amount: '', invested_date: '', notes: '' })
      setShowInvestmentModal(false)
      setSelectedLenderId(null)
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error adding investment')
    } finally {
      setIsSubmittingInvestment(false)
    }
  }

  async function handleDeleteLender(id: string) {
    if (!window.confirm('Are you sure you want to delete this lender?')) return

    try {
      const token = localStorage.getItem('finman_token')
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/lenders/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Failed to delete lender')
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error deleting lender')
    }
  }

  async function handleDeleteInvestment(id: string) {
    if (!window.confirm('Are you sure you want to delete this investment?')) return

    try {
      const token = localStorage.getItem('finman_token')
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/investments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Failed to delete investment')
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error deleting investment')
    }
  }

  function startEditLender(lender: Lender) {
    setLenderFormData({
      name: lender.name,
      contact: lender.contact || '',
      address: lender.address || '',
      notes: lender.notes || ''
    })
    setEditingLenderId(lender._id)
    setShowLenderForm(true)
  }

  function openInvestmentModal(lenderId: string) {
    setSelectedLenderId(lenderId)
    setInvestmentFormData({ amount: '', invested_date: '', notes: '' })
    setShowInvestmentModal(true)
  }

  function openDisinvestModal(investmentId: string) {
    setSelectedInvestmentId(investmentId)
    setDisinvestFormData({ amount: '', disinvested_date: '' })
    setShowDisinvestModal(true)
  }

  async function handleDisinvest(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedInvestmentId || !disinvestFormData.amount) {
      alert('Please fill in amount')
      return
    }

    try {
      setIsSubmittingDisinvest(true)
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const token = localStorage.getItem('finman_token')

      const response = await fetch(`${BASE}/investments/${selectedInvestmentId}/disinvest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          disinvested_amount: parseFloat(disinvestFormData.amount),
          disinvested_date: disinvestFormData.disinvested_date || null
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Failed to disinvest')
      }

      setDisinvestFormData({ amount: '', disinvested_date: '' })
      setShowDisinvestModal(false)
      setSelectedInvestmentId(null)
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error processing disinvestment')
    } finally {
      setIsSubmittingDisinvest(false)
    }
  }

  function cancelLenderEdit() {
    setLenderFormData({ name: '', contact: '', address: '', notes: '' })
    setEditingLenderId(null)
    setShowLenderForm(false)
  }

  const getLenderInvestments = (lenderId: string) => {
    return investments.filter(inv => inv.lender_id === lenderId)
  }

  const getTotalInvested = (lenderId: string) => {
    return getLenderInvestments(lenderId).reduce((sum, inv) => {
      const netAmount = (inv.amount || 0) - (inv.disinvested_amount || 0)
      return sum + Math.max(netAmount, 0)
    }, 0)
  }

  const grandTotal = investments.reduce((sum, inv) => {
    const netAmount = (inv.amount || 0) - (inv.disinvested_amount || 0)
    return sum + Math.max(netAmount, 0)
  }, 0)

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Lenders</h1>
        <button
          onClick={() => showLenderForm ? cancelLenderEdit() : setShowLenderForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {showLenderForm ? 'Cancel' : 'Add Lender'}
        </button>
      </div>

      {/* Summary Card */}
      <div className="bg-gray-100 p-4 rounded mb-6">
        <p className="text-gray-600">Total Investment</p>
        <p className="text-3xl font-bold text-blue-600">{formatINR(grandTotal)}</p>
      </div>

      {/* Add/Edit Lender Form */}
      {showLenderForm && (
        <form onSubmit={handleAddLender} className="bg-white p-6 rounded mb-6 border shadow">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Lender Name *</label>
              <input
                type="text"
                value={lenderFormData.name}
                onChange={(e) => setLenderFormData({ ...lenderFormData, name: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Enter lender name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Contact</label>
              <input
                type="text"
                value={lenderFormData.contact}
                onChange={(e) => setLenderFormData({ ...lenderFormData, contact: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Phone or email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Address</label>
              <input
                type="text"
                value={lenderFormData.address}
                onChange={(e) => setLenderFormData({ ...lenderFormData, address: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Street address"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Notes</label>
              <input
                type="text"
                value={lenderFormData.notes}
                onChange={(e) => setLenderFormData({ ...lenderFormData, notes: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Any notes..."
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={isSubmittingLender}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              {isSubmittingLender ? 'Saving...' : (editingLenderId ? 'Update Lender' : 'Create Lender')}
            </button>
            {editingLenderId && (
              <button
                type="button"
                onClick={cancelLenderEdit}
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
      {!loading && !error && lenders.length === 0 && (
        <p className="text-gray-500 text-center py-8">No lenders yet. Create one to get started!</p>
      )}

      {/* Lenders List */}
      {lenders.length > 0 && (
        <div className="space-y-6">
          {lenders.map((lender) => {
            const lenderInvestments = getLenderInvestments(lender._id)
            const totalInvested = getTotalInvested(lender._id)
            const isExpanded = !!expandedLenders[lender._id]

            return (
              <div key={lender._id} className="bg-white rounded shadow overflow-hidden">
                <div
                  className="bg-gray-50 px-6 py-4 flex justify-between items-center cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => toggleExpand(lender._id)}
                >
                  <div className="flex-1 flex items-center gap-3">
                    <span className="text-gray-400 transform transition-transform duration-200" style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>
                      ▶
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold">{lender.name}</h3>
                      {lender.contact && <p className="text-sm text-gray-600">{lender.contact}</p>}
                      {lender.address && <p className="text-sm text-gray-600">📍 {lender.address}</p>}
                      {lender.notes && <p className="text-sm text-gray-600">Notes: {lender.notes}</p>}
                    </div>
                  </div>
                  <div className="text-right mr-4">
                    <p className="text-sm text-gray-600">Total Invested</p>
                    <p className="text-2xl font-bold text-blue-600">{formatINR(totalInvested)}</p>
                  </div>
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => openInvestmentModal(lender._id)}
                      className="px-3 py-2 text-sm bg-green-500 text-white rounded hover:bg-green-600 flex items-center gap-1"
                      title="Add Investment"
                    >
                      ➕ Invest
                    </button>
                    <button
                      onClick={() => startEditLender(lender)}
                      className="px-3 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      Edit
                    </button>
                  </div>
                </div>

                {/* Investments for this lender */}
                {isExpanded && lenderInvestments.length > 0 && (
                  <div className="border-t animate-fade-in">
                    <table className="w-full">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-6 py-2 text-left text-sm">Amount</th>
                          <th className="px-6 py-2 text-left text-sm">Invested Date</th>
                          <th className="px-6 py-2 text-left text-sm">Notes</th>
                          <th className="px-6 py-2 text-center text-sm">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...lenderInvestments]
                          .sort((a, b) => new Date(b.invested_date).getTime() - new Date(a.invested_date).getTime())
                          .map((inv) => (
                            <tr key={inv._id} className="border-t hover:bg-gray-50">
                              <td className="px-6 py-3 font-semibold text-blue-600">
                                {inv.disinvested_amount ? (
                                  <span>
                                    {formatINR(inv.amount)} → {formatINR((inv.amount || 0) - (inv.disinvested_amount || 0))}
                                    <div className="text-xs text-red-600 font-normal">-{formatINR(inv.disinvested_amount)}</div>
                                  </span>
                                ) : (
                                  formatINR(inv.amount)
                                )}
                              </td>
                              <td className="px-6 py-3 text-sm text-gray-600">
                                {new Date(inv.invested_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-3 text-sm text-gray-600">{inv.notes || '-'}</td>
                              <td className="px-6 py-3 text-center">
                                <div className="flex gap-2 justify-center">
                                  <button
                                    onClick={() => openDisinvestModal(inv._id)}
                                    className="px-2 py-1 text-xs bg-yellow-500 text-white rounded hover:bg-yellow-600"
                                    title="Disinvest"
                                  >
                                    💰 Disinvest
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {isExpanded && lenderInvestments.length === 0 && (
                  <div className="p-4 text-center text-gray-500 border-t">No investments yet.</div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Investment Modal */}
      {showInvestmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-96">
            <h2 className="text-2xl font-bold mb-4">Add Investment</h2>
            <form onSubmit={handleAddInvestment}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={investmentFormData.amount}
                    onChange={(e) => setInvestmentFormData({ ...investmentFormData, amount: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="0.00"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Invested Date</label>
                  <input
                    type="date"
                    value={investmentFormData.invested_date}
                    onChange={(e) => setInvestmentFormData({ ...investmentFormData, invested_date: e.target.value })}
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Notes</label>
                  <input
                    type="text"
                    value={investmentFormData.notes}
                    onChange={(e) => setInvestmentFormData({ ...investmentFormData, notes: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="Any notes..."
                  />
                </div>
              </div>
              <div className="mt-6 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowInvestmentModal(false)
                    setSelectedLenderId(null)
                  }}
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInvestment}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  {isSubmittingInvestment ? 'Adding...' : 'Add Investment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Disinvestment Modal */}
      {showDisinvestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-96">
            <h2 className="text-2xl font-bold mb-4">Disinvest</h2>
            <form onSubmit={handleDisinvest}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Disinvestment Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={disinvestFormData.amount}
                    onChange={(e) => setDisinvestFormData({ ...disinvestFormData, amount: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="0.00"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Disinvestment Date</label>
                  <input
                    type="date"
                    value={disinvestFormData.disinvested_date}
                    onChange={(e) => setDisinvestFormData({ ...disinvestFormData, disinvested_date: e.target.value })}
                    className="w-full p-2 border rounded"
                  />
                </div>
              </div>
              <div className="mt-6 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowDisinvestModal(false)
                    setSelectedInvestmentId(null)
                  }}
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDisinvest}
                  className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:bg-gray-400"
                >
                  {isSubmittingDisinvest ? 'Processing...' : 'Disinvest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
