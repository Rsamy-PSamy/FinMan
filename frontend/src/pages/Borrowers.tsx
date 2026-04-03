import React, { useEffect, useState } from 'react'
import { fetchBorrowers } from '../api'

interface Borrower {
  _id: string
  name: string
  contact?: string
  address?: string
  notes?: string
  created_at: string
}

export default function Borrowers() {
  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showBorrowerForm, setShowBorrowerForm] = useState(false)
  const [editingBorrowerId, setEditingBorrowerId] = useState<string | null>(null)
  const [borrowerFormData, setBorrowerFormData] = useState({
    name: '',
    contact: '',
    address: '',
    notes: ''
  })
  const [isSubmittingBorrower, setIsSubmittingBorrower] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const borrowerData = await fetchBorrowers()
      setBorrowers(borrowerData || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddBorrower(e: React.FormEvent) {
    e.preventDefault()
    if (!borrowerFormData.name) {
      alert('Please fill in borrower name')
      return
    }

    try {
      setIsSubmittingBorrower(true)
      const token = localStorage.getItem('finman_token')
      const url = editingBorrowerId
        ? `/borrowers/${editingBorrowerId}`
        : '/borrowers/'

      const method = editingBorrowerId ? 'PUT' : 'POST'

      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: borrowerFormData.name,
          contact: borrowerFormData.contact || null,
          address: borrowerFormData.address || null,
          notes: borrowerFormData.notes || null
        })
      })

      if (!response.ok) throw new Error(editingBorrowerId ? 'Failed to update borrower' : 'Failed to create borrower')

      setBorrowerFormData({ name: '', contact: '', address: '', notes: '' })
      setEditingBorrowerId(null)
      setShowBorrowerForm(false)
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error saving borrower')
    } finally {
      setIsSubmittingBorrower(false)
    }
  }

  async function handleDeleteBorrower(id: string) {
    if (!window.confirm('Are you sure you want to delete this borrower?')) return

    try {
      const token = localStorage.getItem('finman_token')
      const BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
      const response = await fetch(`${BASE}/borrowers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Failed to delete borrower')
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error deleting borrower')
    }
  }

  function startEditBorrower(borrower: Borrower) {
    setBorrowerFormData({
      name: borrower.name,
      contact: borrower.contact || '',
      address: borrower.address || '',
      notes: borrower.notes || ''
    })
    setEditingBorrowerId(borrower._id)
    setShowBorrowerForm(true)
  }

  function cancelBorrowerEdit() {
    setBorrowerFormData({ name: '', contact: '', address: '', notes: '' })
    setEditingBorrowerId(null)
    setShowBorrowerForm(false)
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Borrowers</h1>
        <button
          onClick={() => showBorrowerForm ? cancelBorrowerEdit() : setShowBorrowerForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {showBorrowerForm ? 'Cancel' : 'Add Borrower'}
        </button>
      </div>

      {/* Add/Edit Borrower Form */}
      {showBorrowerForm && (
        <form onSubmit={handleAddBorrower} className="bg-white p-6 rounded mb-6 border shadow">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-1">Borrower Name *</label>
              <input
                type="text"
                value={borrowerFormData.name}
                onChange={(e) => setBorrowerFormData({ ...borrowerFormData, name: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Enter borrower name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Contact</label>
              <input
                type="text"
                value={borrowerFormData.contact}
                onChange={(e) => setBorrowerFormData({ ...borrowerFormData, contact: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Phone or email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Address</label>
              <input
                type="text"
                value={borrowerFormData.address}
                onChange={(e) => setBorrowerFormData({ ...borrowerFormData, address: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Street address"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1">Notes</label>
              <input
                type="text"
                value={borrowerFormData.notes}
                onChange={(e) => setBorrowerFormData({ ...borrowerFormData, notes: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Any notes..."
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={isSubmittingBorrower}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              {isSubmittingBorrower ? 'Saving...' : (editingBorrowerId ? 'Update Borrower' : 'Create Borrower')}
            </button>
            {editingBorrowerId && (
              <button
                type="button"
                onClick={cancelBorrowerEdit}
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
      {!loading && !error && borrowers.length === 0 && (
        <p className="text-gray-500 text-center py-8">No borrowers yet. Create one to get started!</p>
      )}

      {/* Borrowers List */}
      {borrowers.length > 0 && (
        <div className="bg-white rounded shadow overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-3 font-semibold text-sm">Name</th>
                <th className="px-6 py-3 font-semibold text-sm">Contact</th>
                <th className="px-6 py-3 font-semibold text-sm">Address</th>
                <th className="px-6 py-3 font-semibold text-sm">Notes</th>
                <th className="px-6 py-3 font-semibold text-sm">Added</th>
                <th className="px-6 py-3 font-semibold text-sm text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {borrowers.map((borrower) => (
                <tr key={borrower._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-semibold text-gray-800">{borrower.name}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{borrower.contact || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{borrower.address || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{borrower.notes || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {new Date(borrower.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => startEditBorrower(borrower)}
                        className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                      >
                        Edit
                      </button>
                    </div>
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
