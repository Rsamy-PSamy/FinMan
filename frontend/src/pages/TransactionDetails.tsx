import React, { useEffect, useState } from 'react';
import { fetchLenders, fetchBorrowers, fetchInvestments, fetchLendingTransactions } from '../api';

interface UnifiedTransaction {
    id: string; // generated unique id
    date: string;
    name: string;
    userType: 'Lender' | 'Borrower';
    investmentAmount: number | null;
    lendingAmount: number | null;
    interestAmount: number | null;
}

const formatINR = (amount: number | null) => {
    if (amount === null || amount === undefined) return '-';
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function TransactionDetails() {
    const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filters state
    const [filterPeriodStart, setFilterPeriodStart] = useState<string>('');
    const [filterPeriodEnd, setFilterPeriodEnd] = useState<string>('');
    const [filterName, setFilterName] = useState<string>('');
    const [filterUserType, setFilterUserType] = useState<string>('All');
    const [filterAmountType, setFilterAmountType] = useState<string>('All');
    const [filterMinAmount, setFilterMinAmount] = useState<string>('');
    const [filterMaxAmount, setFilterMaxAmount] = useState<string>('');

    useEffect(() => {
        async function loadData() {
            try {
                setLoading(true);
                const [lenders, borrowers, investments, lendingTxs] = await Promise.all([
                    fetchLenders(),
                    fetchBorrowers(),
                    fetchInvestments(),
                    fetchLendingTransactions(),
                ]);

                const unified: UnifiedTransaction[] = [];

                // Helper to get names
                const getLenderName = (id: string) => lenders.find((l: any) => l._id === id)?.name || 'Unknown Lender';
                const getBorrowerName = (id: string) => borrowers.find((b: any) => b._id === id)?.name || 'Unknown Borrower';

                // Process Investments
                for (const inv of investments) {
                    const lenderName = getLenderName(inv.lender_id);

                    // Investment
                    if (inv.invested_date && inv.amount) {
                        unified.push({
                            id: `inv_${inv._id}`,
                            date: new Date(inv.invested_date).toISOString(),
                            name: lenderName,
                            userType: 'Lender',
                            investmentAmount: inv.amount,
                            lendingAmount: null,
                            interestAmount: null,
                        });
                    }

                    // Disinvestment (Negative Investment)
                    if (inv.disinvested_date && inv.disinvested_amount) {
                        unified.push({
                            id: `disinv_${inv._id}`,
                            date: new Date(inv.disinvested_date).toISOString(),
                            name: lenderName,
                            userType: 'Lender',
                            investmentAmount: -inv.disinvested_amount,
                            lendingAmount: null,
                            interestAmount: null,
                        });
                    }
                }

                // Process Lending Transactions
                for (const tx of lendingTxs) {
                    const borrowerName = getBorrowerName(tx.borrower_id);

                    // Principal Lending
                    if (tx.lending_date && tx.amount) {
                        unified.push({
                            id: `lend_${tx._id}`,
                            date: new Date(tx.lending_date).toISOString(),
                            name: borrowerName,
                            userType: 'Borrower',
                            investmentAmount: null,
                            lendingAmount: tx.amount,
                            interestAmount: null,
                        });
                    }

                    // Repayments (Negative Lending)
                    if (tx.repayments && Array.isArray(tx.repayments)) {
                        tx.repayments.forEach((rep: any, idx: number) => {
                            if (rep.repayment_date && rep.amount) {
                                unified.push({
                                    id: `rep_${tx._id}_${idx}`,
                                    date: new Date(rep.repayment_date).toISOString(),
                                    name: borrowerName,
                                    userType: 'Borrower',
                                    investmentAmount: null,
                                    lendingAmount: -rep.amount,
                                    interestAmount: null,
                                });
                            }
                        });
                    }

                    // Interest Settlements
                    if (tx.settlements && Array.isArray(tx.settlements)) {
                        tx.settlements.forEach((set: any, idx: number) => {
                            if (set.settlement_date && set.settled_amount) {
                                unified.push({
                                    id: `set_${tx._id}_${idx}`,
                                    date: new Date(set.settlement_date).toISOString(),
                                    name: borrowerName,
                                    userType: 'Borrower',
                                    investmentAmount: null,
                                    lendingAmount: null,
                                    interestAmount: set.settled_amount,
                                });
                            }
                        });
                    }
                }

                // Sort descending by date
                unified.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                setTransactions(unified);
                setError(null);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Error loading transaction details');
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, []);

    const filteredTransactions = transactions.filter(tx => {
        if (filterPeriodStart && tx.date < new Date(filterPeriodStart).toISOString()) return false;
        if (filterPeriodEnd) {
            const end = new Date(filterPeriodEnd);
            end.setHours(23, 59, 59, 999);
            if (new Date(tx.date) > end) return false;
        }
        if (filterName && !tx.name.toLowerCase().includes(filterName.toLowerCase())) return false;
        if (filterUserType !== 'All' && tx.userType !== filterUserType) return false;
        
        if (filterAmountType !== 'All') {
            if (filterAmountType === 'Investment' && tx.investmentAmount === null) return false;
            if (filterAmountType === 'Lending' && tx.lendingAmount === null) return false;
            if (filterAmountType === 'Interest' && tx.interestAmount === null) return false;
        }

        const txAmount = tx.investmentAmount !== null ? Math.abs(tx.investmentAmount) :
                         tx.lendingAmount !== null ? Math.abs(tx.lendingAmount) :
                         tx.interestAmount !== null ? Math.abs(tx.interestAmount) : 0;
                         
        if (filterMinAmount !== '' && txAmount < Number(filterMinAmount)) return false;
        if (filterMaxAmount !== '' && txAmount > Number(filterMaxAmount)) return false;

        return true;
    });

    return (
        <div className="max-w-6xl mx-auto p-4">
            <h1 className="text-3xl font-bold mb-6">Transaction Details</h1>

            {/* Filters Section */}
            <div className="bg-white p-4 rounded shadow mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Start Date</label>
                    <input type="date" className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterPeriodStart} onChange={e => setFilterPeriodStart(e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">End Date</label>
                    <input type="date" className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterPeriodEnd} onChange={e => setFilterPeriodEnd(e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Name / Entity</label>
                    <input type="text" placeholder="Search name..." className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterName} onChange={e => setFilterName(e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">User Type</label>
                    <select className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterUserType} onChange={e => setFilterUserType(e.target.value)}>
                        <option value="All">All</option>
                        <option value="Lender">Lender</option>
                        <option value="Borrower">Borrower</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Amount Type</label>
                    <select className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterAmountType} onChange={e => setFilterAmountType(e.target.value)}>
                        <option value="All">All</option>
                        <option value="Investment">Investment</option>
                        <option value="Lending">Lending</option>
                        <option value="Interest">Interest</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Min Amount</label>
                    <input type="number" placeholder="Min Amount" className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterMinAmount} onChange={e => setFilterMinAmount(e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Max Amount</label>
                    <input type="number" placeholder="Max Amount" className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" value={filterMaxAmount} onChange={e => setFilterMaxAmount(e.target.value)} />
                </div>
                <div className="flex items-end">
                    <button 
                        onClick={() => {
                            setFilterPeriodStart(''); setFilterPeriodEnd(''); setFilterName('');
                            setFilterUserType('All'); setFilterAmountType('All');
                            setFilterMinAmount(''); setFilterMaxAmount('');
                        }}
                        className="w-full p-2 bg-gray-200 text-gray-700 font-medium rounded hover:bg-gray-300 transition"
                    >
                        Clear Filters
                    </button>
                </div>
            </div>

            {loading && <p>Loading unified transactions...</p>}
            {error && <p className="text-red-500 mb-4">{error}</p>}

            {!loading && !error && filteredTransactions.length === 0 && (
                <p className="text-gray-500 text-center py-8">No transaction data available for the selected filters.</p>
            )}

            {!loading && !error && filteredTransactions.length > 0 && (
                <div className="bg-white rounded shadow overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-100 border-b">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-medium">Date</th>
                                <th className="px-6 py-3 text-left text-sm font-medium">Name</th>
                                <th className="px-6 py-3 text-left text-sm font-medium">User Type</th>
                                <th className="px-6 py-3 text-right text-sm font-medium">Investment Amount</th>
                                <th className="px-6 py-3 text-right text-sm font-medium">Lending Amount</th>
                                <th className="px-6 py-3 text-right text-sm font-medium">Interest Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTransactions.map((tx) => (
                                <tr key={tx.id} className="border-t hover:bg-gray-50">
                                    <td className="px-6 py-3 text-sm text-gray-600">
                                        {new Date(tx.date).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-3 font-semibold text-gray-800">{tx.name}</td>
                                    <td className="px-6 py-3 text-sm">
                                        <span
                                            className={`px-2 py-1 rounded text-xs font-semibold ${tx.userType === 'Lender' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                                }`}
                                        >
                                            {tx.userType}
                                        </span>
                                    </td>
                                    <td className={`px-6 py-3 text-right font-semibold ${tx.investmentAmount !== null ? (tx.investmentAmount >= 0 ? 'text-blue-600' : 'text-red-600') : 'text-gray-400'}`}>
                                        {formatINR(tx.investmentAmount)}
                                    </td>
                                    <td className={`px-6 py-3 text-right font-semibold ${tx.lendingAmount !== null ? (tx.lendingAmount >= 0 ? 'text-green-600' : 'text-red-600') : 'text-gray-400'}`}>
                                        {formatINR(tx.lendingAmount)}
                                    </td>
                                    <td className={`px-6 py-3 text-right font-semibold ${tx.interestAmount !== null ? (tx.interestAmount >= 0 ? 'text-purple-600' : 'text-red-600') : 'text-gray-400'}`}>
                                        {formatINR(tx.interestAmount)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
