import React, { useState, useEffect } from 'react';
import { fetchLendingTransactions, fetchBorrowers, recordLendingSettlement } from '../api';

const getCurrentFY = () => {
  const today = new Date();
  const year = today.getFullYear();
  // If before April, FY is previous year - current year
  if (today.getMonth() < 3) {
    return `${year - 1}-${year}`;
  }
  return `${year}-${year + 1}`;
};

const getFYOptions = (startYear = 2020) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const years = [];
  for (let y = startYear; y <= currentYear + 1; y++) {
    years.push(`${y}-${y + 1}`);
  }
  return years.reverse();
};

const months = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March'
];


const InterestSettlement = () => {
  const [fy, setFY] = useState(getCurrentFY());
  const [lendingData, setLendingData] = useState([]);
  const [borrowers, setBorrowers] = useState([]);
  const [settleDates, setSettleDates] = useState({});
  const [expanded, setExpanded] = useState({});
  const [groupByMonth, setGroupByMonth] = useState(false);

  // Helper: check if a lending has any interest for the selected FY
  function hasInterestForFY(lending, fy) {
    for (let idx = 0; idx < months.length; idx++) {
      const interestObj = getMonthlyInterest(lending, idx, fy);
      if (interestObj && Number(interestObj.amount) > 0) {
        // Only count if interest is for a past or current month
        const interestDate = new Date(interestObj.date);
        if (interestDate <= new Date()) {
          return true;
        }
      }
    }
    return false;
  }

  // Filter lendingData to only those with interest for this FY
  const filteredLendingData = lendingData.filter(lending => hasInterestForFY(lending, fy));

  useEffect(() => {
    async function loadData() {
      try {
        const [lendings, borrowers] = await Promise.all([
          fetchLendingTransactions(),
          fetchBorrowers()
        ]);
        setLendingData(lendings || []);
        setBorrowers(borrowers || []);
      } catch (err) {
        // handle error
      }
    }
    loadData();
  }, []);

  const getBorrowerName = (borrowerId) => {
    const b = borrowers.find(b => b._id === borrowerId);
    return b ? b.name : 'Unknown';
  };

  // Calculate interest for each month in FY, only after lending date month (start from next month, same date)
  function getMonthlyInterest(lending, monthIdx, fy) {
    if (!lending.lending_date) return null;
    const [fyStart, fyEnd] = fy.split('-').map(Number);
    let month = monthIdx + 4;
    let year = fyStart;
    if (month > 12) {
      month = month - 12;
      year = fyEnd;
    }
    const lendDate = new Date(lending.lending_date);
    const lendYear = lendDate.getFullYear();
    const lendMonth = lendDate.getMonth() + 1;
    const lendDay = lendDate.getDate();
    let interestStartMonth = lendMonth + 1;
    let interestStartYear = lendYear;
    if (interestStartMonth > 12) {
      interestStartMonth = 1;
      interestStartYear += 1;
    }
    if (year < interestStartYear || (year === interestStartYear && month < interestStartMonth)) {
      return null;
    }
    let interestDate = new Date(year, month - 1, lendDay);
    if (interestDate.getMonth() !== month - 1) {
      interestDate = new Date(year, month, 0);
    }
    // Calculate outstanding principal up to this month
    let principal = lending.amount;
    if (Array.isArray(lending.repayments)) {
      lending.repayments.forEach(r => {
        const repayDate = new Date(r.repayment_date);
        // If repayment is before or on the interest date, subtract
        if (repayDate <= interestDate) {
          principal -= r.amount;
        }
      });
    }
    principal = Math.max(principal, 0);
    const rate = lending.interest_rate_per_month;
    const interest = (principal * rate) / 100;
    return { amount: interest.toFixed(2), year, month, date: interestDate.toISOString().slice(0, 10), principal: principal.toFixed(2) };
  };

  const handleSettle = async (lendingId, monthIdx, customDate) => {
    const key = `${lendingId}_${monthIdx}`;
    const settleDate = customDate || new Date().toISOString().slice(0, 10);
    setSettleDates({
      ...settleDates,
      [key]: settleDate,
    });
    // Calculate FY year and month (April=0)
    const [fyStart, fyEnd] = fy.split('-').map(Number);
    let month = monthIdx + 4;
    let year = fyStart;
    if (month > 12) {
      month = month - 12;
      year = fyEnd;
    }
    const lending = lendingData.find(l => l._id === lendingId);
    const interestObj = getMonthlyInterest(lending, monthIdx, fy);
    const settled_amount = interestObj ? Number(interestObj.amount) : 0;
    try {
      await recordLendingSettlement(lendingId, {
        year,
        month,
        settled_amount,
        settlement_date: settleDate,
      });
    } catch (err) {
      alert('Failed to record settlement: ' + (err?.message || 'Unknown error'));
    }
  };

  const handleDateChange = (lendingId, monthIdx, date) => {
    const key = `${lendingId}_${monthIdx}`;
    setSettleDates({ ...settleDates, [key]: date });
  };

  const toggleExpand = (lendingId) => {
    setExpanded(exp => ({ ...exp, [lendingId]: !exp[lendingId] }));
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Interest Settlement</h2>
      <div className="mb-4 flex gap-4 items-center">
        <div>
          <label className="mr-2">Financial Year:</label>
          <select value={fy} onChange={e => setFY(e.target.value)}>
            {getFYOptions(2020).map(fyOpt => (
              <option key={fyOpt} value={fyOpt}>{fyOpt}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mr-2">Group by Month:</label>
          <input type="checkbox" checked={groupByMonth} onChange={e => setGroupByMonth(e.target.checked)} />
        </div>
      </div>
      <div>
        {groupByMonth ? (
          <div>
            {months.map((month, idx) => (
              <div key={month} className="mb-6 border p-3 rounded">
                <div className="font-semibold">Month: {month}</div>
                <table className="w-full mt-2 text-sm border-separate" style={{ borderSpacing: '0 0.5rem' }}>
                  <thead>
                    <tr>
                      <th className="text-left px-4 py-2 font-medium text-gray-700">Lender</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-700">Interest</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-700">Due Date</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-700">Settlement Date</th>
                      <th className="text-left px-4 py-2 font-medium text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLendingData.map(lending => {
                      const interestObj = getMonthlyInterest(lending, idx, fy);
                      if (!interestObj || Number(interestObj.amount) <= 0) return null;
                      // Only show for past interest values
                      const today = new Date();
                      const interestDate = new Date(interestObj.date);
                      if (interestDate > today) return null;
                      const isSettled = Array.isArray(lending.settlements) && lending.settlements.some(s => s.year === interestObj.year && s.month === interestObj.month);
                      const key = `${lending._id}_${idx}`;
                      let settlementDate = '';
                      if (isSettled) {
                        const s = lending.settlements.find(s => s.year === interestObj.year && s.month === interestObj.month);
                        settlementDate = s && s.settlement_date ? s.settlement_date.slice(0, 10) : '';
                      }
                      
                      const rowClass = isSettled ? 'bg-green-50' : 'bg-white';
                      const borderClass = isSettled ? 'border-green-200' : 'border-gray-200';

                      return (
                        <tr key={lending._id} className={`${rowClass} shadow-sm hover:shadow-md transition-shadow group`}>
                          <td className={`p-4 border-y border-l rounded-l-lg ${borderClass}`}>{getBorrowerName(lending.borrower_id)} — ₹{lending.amount} @ {lending.interest_rate_per_month}%</td>
                          <td className={`p-4 border-y ${borderClass}`}>₹{interestObj.amount}</td>
                          <td className={`p-4 border-y ${borderClass}`}>
                            <span>{interestObj.date}</span>
                          </td>
                          <td className={`p-4 border-y ${borderClass}`}>
                            {isSettled ? (
                              <span>{settlementDate}</span>
                            ) : (
                              <input
                                type="date"
                                value={settleDates[key] || interestObj.date}
                                onChange={e => handleDateChange(lending._id, idx, e.target.value)}
                                max={today.toISOString().slice(0, 10)}
                                disabled={isSettled}
                                className="border rounded px-2 py-1 bg-white"
                              />
                            )}
                          </td>
                          <td className={`p-4 border-y border-r rounded-r-lg ${borderClass}`}>
                            {isSettled ? (
                              <span className="text-green-700 font-semibold px-2">Settled</span>
                            ) : (
                              <button
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded shadow-sm disabled:opacity-50 transition-colors"
                                onClick={() => handleSettle(lending._id, idx, settleDates[key] || interestObj.date)}
                                disabled={isSettled}
                              >
                                Settle
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ) : (
          <>
            {filteredLendingData.map(lending => (
              <div key={lending._id} className="mb-6 border rounded shadow-sm">
                <div 
                  className="font-semibold flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 cursor-pointer select-none"
                  onClick={() => toggleExpand(lending._id)}
                >
                  <div>
                    <span className="text-lg text-blue-800">{getBorrowerName(lending.borrower_id)}</span>
                    <span className="ml-2 text-gray-600 font-normal">— ₹{lending.amount} @ {lending.interest_rate_per_month}%</span>
                  </div>
                  <span className="text-gray-500 text-sm font-medium">
                    {expanded[lending._id] ? '▼ Collapse' : '▶ Expand'}
                  </span>
                </div>
                {expanded[lending._id] && (
                  <div className="p-4 border-t">
                    <table className="w-full text-sm border-separate" style={{ borderSpacing: '0 0.5rem' }}>
                      <thead>
                      <tr>
                        <th className="text-left px-4 py-2 font-medium text-gray-700">Month</th>
                        <th className="text-left px-4 py-2 font-medium text-gray-700">Interest</th>
                        <th className="text-left px-4 py-2 font-medium text-gray-700">Due Date & Settlement</th>
                        <th className="text-left px-4 py-2 font-medium text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        // Find the latest settlement date for this lending
                        let latestRepaymentDate = null;
                        if (Array.isArray(lending.repayments) && lending.repayments.length > 0) {
                          latestRepaymentDate = lending.repayments
                            .map(r => new Date(r.repayment_date))
                            .sort((a, b) => b - a)[0];
                        }
                        return months.map((month, idx) => {
                          const interestObj = getMonthlyInterest(lending, idx, fy);
                          if (!interestObj || Number(interestObj.amount) <= 0) return null;
                          const today = new Date();
                          const interestDate = new Date(interestObj.date);
                          // If there is a repayment and this interest date is after the latest repayment, skip
                          if (latestRepaymentDate && interestDate > latestRepaymentDate) return null;
                          let settlementDate = '';
                          let isSettled = false;
                          if (Array.isArray(lending.settlements)) {
                            const s = lending.settlements.find(s => s.year === interestObj.year && s.month === interestObj.month);
                            if (s && s.settlement_date) {
                              settlementDate = s.settlement_date.slice(0, 10);
                              isSettled = true;
                            }
                          }
                          const key = `${lending._id}_${idx}`;
                          const showSettle = !isSettled && interestDate <= today;

                          const rowClass = isSettled ? 'bg-green-50' : 'bg-white';
                          const borderClass = isSettled ? 'border-green-200' : 'border-gray-200';

                          return (
                            <tr key={month} className={`${rowClass} shadow-sm hover:shadow-md transition-shadow group`}>
                              <td className={`p-4 border-y border-l rounded-l-lg ${borderClass}`}>{month}</td>
                              <td className={`p-4 border-y ${borderClass}`}>₹{interestObj.amount}</td>
                              <td className={`p-4 border-y ${borderClass}`}>
                                {isSettled ? (
                                  <span className="text-gray-900">{interestObj.date} <span className="text-gray-500 text-xs ml-2">(Settled on {settlementDate})</span></span>
                                ) : (
                                  <div className="flex gap-2 items-center">
                                    <span className="text-gray-900 whitespace-nowrap">{interestObj.date}</span>
                                    {showSettle && (
                                      <input
                                        type="date"
                                        value={settleDates[key] || interestObj.date}
                                        onChange={e => handleDateChange(lending._id, idx, e.target.value)}
                                        max={today.toISOString().slice(0, 10)}
                                        disabled={isSettled}
                                        className="border rounded px-2 py-1 bg-white text-xs"
                                      />
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className={`p-4 border-y border-r rounded-r-lg ${borderClass}`}>
                                {isSettled ? (
                                  <span className="text-green-700 font-semibold px-2">Settled</span>
                                ) : (
                                  showSettle && (
                                    <button
                                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded shadow-sm disabled:opacity-50 transition-colors"
                                      onClick={() => handleSettle(lending._id, idx, settleDates[key] || interestObj.date)}
                                      disabled={isSettled}
                                    >
                                      Settle
                                    </button>
                                  )
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default InterestSettlement;
