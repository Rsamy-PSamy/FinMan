import React, { useState } from 'react'
import Transactions from './Transactions'
import Lenders from './Lenders'
import Borrowers from './Borrowers'
import LendingTransactions from './LendingTransactions'

import InterestSettlement from './InterestSettlement'
import TransactionDetails from './TransactionDetails'

export default function Dashboard() {
  const [currentPage, setCurrentPage] = useState('dashboard')

  const handleLogout = () => {
    localStorage.removeItem('finman_token')
    window.location.reload()
  }

  return (
    <div>
      {/* Navigation */}
      <nav className="bg-blue-600 text-white mb-6">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">FinMan</h2>
          <div className="space-x-2 flex items-center flex-wrap gap-y-2">
            <button
              onClick={() => setCurrentPage('dashboard')}
              className={`px-3 py-2 rounded ${currentPage === 'dashboard' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setCurrentPage('transaction-details')}
              className={`px-3 py-2 rounded ${currentPage === 'transaction-details' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Transaction Details
            </button>
            <button
              onClick={() => setCurrentPage('transactions')}
              className={`px-3 py-2 rounded ${currentPage === 'transactions' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Transactions
            </button>
            <button
              onClick={() => setCurrentPage('lenders')}
              className={`px-3 py-2 rounded ${currentPage === 'lenders' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Lenders
            </button>
            <button
              onClick={() => setCurrentPage('borrowers')}
              className={`px-3 py-2 rounded ${currentPage === 'borrowers' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Borrowers
            </button>
            <button
              onClick={() => setCurrentPage('lending')}
              className={`px-3 py-2 rounded ${currentPage === 'lending' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Lending
            </button>
            {/* Amortization removed */}
            <button
              onClick={() => setCurrentPage('interest-settlement')}
              className={`px-3 py-2 rounded ${currentPage === 'interest-settlement' ? 'bg-blue-800' : 'hover:bg-blue-700'}`}
            >
              Interest Settlement
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-2 bg-red-600 rounded hover:bg-red-700 ml-2"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Page Content */}
      <div className="p-4">
        {currentPage === 'dashboard' && <DashboardHome />}
        {currentPage === 'transaction-details' && <TransactionDetails />}
        {currentPage === 'transactions' && <Transactions />}
        {currentPage === 'lenders' && <Lenders />}
        {currentPage === 'borrowers' && <Borrowers />}
        {currentPage === 'lending' && <LendingTransactions />}
        {/* Amortization removed */}
        {currentPage === 'interest-settlement' && <InterestSettlement />}
      </div>
    </div>
  )
}

function DashboardHome() {
  // Ainthogai dashboard for FY
  // Placeholder: fetch and calculate all metrics
  // TODO: Replace with real API calls and calculations
  const [fy, setFY] = React.useState('all');
  const [metrics, setMetrics] = React.useState({
    investments: 0,
    repayments: 0,
    interestIncome: 0,
    documentExpenses: 0,
    lendingAmount: 0,
    otherExpenses: 0,
    amountsInHand: 0
  });

  // Fetch and calculate metrics for selected FY
  React.useEffect(() => {
    async function fetchMetrics() {
      // Fetch all investments
      const investments = await (await import('../api')).fetchInvestments();
      // Calculate FY start and end
      let startDate = new Date(0);
      let endDate = new Date(0);

      if (fy !== 'all') {
        const [fyStart, fyEnd] = fy.split('-').map(Number);
        startDate = new Date(fyStart, 3, 1); // April 1
        endDate = new Date(fyEnd, 2, 31, 23, 59, 59, 999); // March 31
      }

      // Filter investments for FY and sum (amount - disinvested_amount)
      const totalInvestments = investments
        .filter(inv => {
          if (fy === 'all') return true;
          const invested = new Date(inv.invested_date);
          return invested >= startDate && invested <= endDate;
        })
        .reduce((sum, inv) => sum + (inv.amount - (inv.disinvested_amount || 0)), 0);

      // Fetch lending transactions to get repayments
      const lendingTxs = await (await import('../api')).fetchLendingTransactions();
      // Sum all repayments from all lending transactions within FY
      let totalRepayments = 0;
      for (const tx of lendingTxs) {
        if (tx.repayments && Array.isArray(tx.repayments)) {
          for (const rep of tx.repayments) {
            if (fy === 'all') {
              totalRepayments += rep.amount;
            } else {
              const repDate = new Date(rep.repayment_date);
              if (repDate >= startDate && repDate <= endDate) {
                totalRepayments += rep.amount;
              }
            }
          }
        }
      }

      // Calculate Interest Income from settled amounts in lending transactions
      let totalInterestIncome = 0;
      for (const tx of lendingTxs) {
        if (tx.settlements && Array.isArray(tx.settlements)) {
          for (const s of tx.settlements) {
            if (fy === 'all') {
              totalInterestIncome += s.settled_amount || 0;
            } else {
              if (s.settlement_date) {
                const sDate = new Date(s.settlement_date);
                if (sDate >= startDate && sDate <= endDate) {
                  totalInterestIncome += s.settled_amount || 0;
                }
              }
            }
          }
        }
      }

      // Fetch transactions to get expenses
      const transactions = await (await import('../api')).fetchTransactions();

      // Document expenses (category: 'document_expense')
      const totalDocumentExpenses = transactions
        .filter(tx => tx.category === 'document_expense')
        .filter(tx => {
          if (fy === 'all') return true;
          const txDate = new Date(tx.created_at);
          return txDate >= startDate && txDate <= endDate;
        })
        .reduce((sum, tx) => sum + tx.amount, 0);

      // Total lending amount (sum of lending transactions in FY)
      const totalLendingAmount = lendingTxs
        .filter(tx => {
          if (fy === 'all') return true;
          const lendDate = new Date(tx.lending_date);
          return lendDate >= startDate && lendDate <= endDate;
        })
        .reduce((sum, tx) => sum + tx.amount, 0);

      // Other expenses (category: 'other_expense')
      const totalOtherExpenses = transactions
        .filter(tx => tx.category === 'other_expense')
        .filter(tx => {
          if (fy === 'all') return true;
          const txDate = new Date(tx.created_at);
          return txDate >= startDate && txDate <= endDate;
        })
        .reduce((sum, tx) => sum + tx.amount, 0);

      // Total amounts in hand = investments + repayments + interest income - document expenses - lending amount - other expenses
      const amountsInHand =
        totalInvestments + totalRepayments + totalInterestIncome - totalDocumentExpenses - totalLendingAmount - totalOtherExpenses;

      setMetrics(prev => ({
        ...prev,
        investments: totalInvestments,
        repayments: totalRepayments,
        interestIncome: totalInterestIncome,
        documentExpenses: totalDocumentExpenses,
        lendingAmount: totalLendingAmount,
        otherExpenses: totalOtherExpenses,
        amountsInHand
      }));
    }
    fetchMetrics();
  }, [fy]);

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Ainthogai Dashboard {fy === 'all' ? '(Overall)' : `(${fy})`}</h1>
      <div className="mb-4">
        <label className="font-semibold mr-2">Financial Year:</label>
        <select value={fy} onChange={e => setFY(e.target.value)} className="p-2 border rounded">
          {/* TODO: Populate FY options dynamically */}
          <option value="all">Overall (All Time)</option>
          <option value="2025-2026">2025-2026</option>
          <option value="2024-2025">2024-2025</option>
          <option value="2023-2024">2023-2024</option>
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-100 p-6 rounded-lg">
          <p className="text-gray-600 text-sm">Total Investments (Excl. Disinvestments)</p>
          <p className="text-3xl font-bold text-blue-600">₹{metrics.investments.toLocaleString()}</p>
        </div>
        <div className="bg-green-100 p-6 rounded-lg">
          <p className="text-gray-600 text-sm">Repayments from Lenders</p>
          <p className="text-3xl font-bold text-green-600">₹{metrics.repayments.toLocaleString()}</p>
        </div>
        <div className="bg-purple-100 p-6 rounded-lg">
          <p className="text-gray-600 text-sm">Interest Income</p>
          <p className="text-3xl font-bold text-purple-600">₹{metrics.interestIncome.toLocaleString()}</p>
        </div>
        <div className="bg-yellow-100 p-6 rounded-lg">
          <p className="text-gray-600 text-sm">Document Expenses</p>
          <p className="text-3xl font-bold text-yellow-600">₹{metrics.documentExpenses.toLocaleString()}</p>
        </div>
        <div className="bg-pink-100 p-6 rounded-lg">
          <p className="text-gray-600 text-sm">Total Lending Amount</p>
          <p className="text-3xl font-bold text-pink-600">₹{metrics.lendingAmount.toLocaleString()}</p>
        </div>
        <div className="bg-gray-200 p-6 rounded-lg">
          <p className="text-gray-600 text-sm">Other Expenses</p>
          <p className="text-3xl font-bold text-gray-600">₹{metrics.otherExpenses.toLocaleString()}</p>
        </div>
        <div className="bg-teal-100 p-6 rounded-lg col-span-1 md:col-span-3">
          <p className="text-gray-600 text-sm">Total Amounts In Hand (Including Interest)</p>
          <p className="text-3xl font-bold text-teal-600">₹{metrics.amountsInHand.toLocaleString()}</p>
        </div>
      </div>
    </div>
  )
}
