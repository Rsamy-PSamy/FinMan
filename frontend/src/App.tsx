import React from 'react'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

export default function App(){
  const token = localStorage.getItem('finman_token')
  return (
    <div className="p-4">
      {token ? <Dashboard /> : <Login />}
    </div>
  )
}
