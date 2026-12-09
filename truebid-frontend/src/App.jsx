import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Auctions from './pages/Auctions'
import AuctionDetail from './pages/AuctionDetail'
import Watchlist from './pages/Watchlist'
import Leaderboard from './pages/Leaderboard'
import Profile from './pages/Profile'
import HowItWorks from './pages/HowItWorks'
import About from './pages/About'
import CreateAuction from './pages/CreateAuction'
import MyAuctions from './pages/MyAuctions'
import SubmitCommission from './pages/SubmitCommission'

function PlaceholderPage({ title }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-sm text-gray-500 mt-1">Ready to wire to TrueBid API.</p>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/auctions" element={<Auctions />} />
            <Route path="/auctions/:id" element={<AuctionDetail />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/create-auction" element={<CreateAuction />} />
            <Route path="/my-auctions" element={<MyAuctions />} />
            <Route path="/submit-commission" element={<SubmitCommission />} />
            <Route path="/me" element={<Profile />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  )
}