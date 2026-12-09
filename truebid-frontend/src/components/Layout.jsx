import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Gavel,
  Trophy,
  Bookmark,
  PlusCircle,
  FolderKanban,
  Receipt,
  User,
  Info,
  HelpCircle,
  LogOut,
  LogIn,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const role = (user?.role || '').toLowerCase()

  function handleSignOut() {
    logout()
    navigate('/login')
  }

  const navClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive
        ? 'bg-orange-50 text-orange-600'
        : 'text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div className="min-h-screen flex bg-[#f8f9fa] text-gray-900">
      <aside className="w-64 shrink-0 bg-white border-r border-gray-200 flex flex-col justify-between p-4">
        <div className="space-y-6">
          <Link to="/" className="flex items-center gap-2 px-2">
            <span className="h-8 w-8 rounded-lg bg-orange-600 text-white flex items-center justify-center">
              <Gavel className="w-4 h-4" />
            </span>
            <span className="text-lg font-bold tracking-tight">TrueBid</span>
          </Link>

          {isAuthenticated && user && (
            <div className="px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200">
              <p className="text-sm font-semibold truncate">
                {user.full_name || user.name || user.email}
              </p>
              <p className="text-xs text-orange-600 capitalize">
                {user.role || 'member'}
              </p>
            </div>
          )}

          <nav className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Explore
            </p>
            <NavLink to="/auctions" className={navClass}>
              <Gavel className="w-4 h-4" /> Auctions
            </NavLink>
            <NavLink to="/leaderboard" className={navClass}>
              <Trophy className="w-4 h-4" /> Leaderboard
            </NavLink>

            {isAuthenticated && (
              <>
                <p className="px-3 pt-4 text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  My Items
                </p>
                <NavLink to="/watchlist" className={navClass}>
                  <Bookmark className="w-4 h-4" /> Watchlist
                </NavLink>
              </>
            )}

            {role === 'auctioneer' && (
              <>
                <p className="px-3 pt-4 text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                  Auctioneer
                </p>
                <NavLink to="/create-auction" className={navClass}>
                  <PlusCircle className="w-4 h-4" /> Create Auction
                </NavLink>
                <NavLink to="/my-auctions" className={navClass}>
                  <FolderKanban className="w-4 h-4" /> My Auctions
                </NavLink>
                <NavLink to="/submit-commission" className={navClass}>
                  <Receipt className="w-4 h-4" /> Submit Commission
                </NavLink>
              </>
            )}

            <p className="px-3 pt-4 text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Info
            </p>
            {isAuthenticated && (
              <NavLink to="/me" className={navClass}>
                <User className="w-4 h-4" /> My Profile
              </NavLink>
            )}
            <NavLink to="/how-it-works" className={navClass}>
              <HelpCircle className="w-4 h-4" /> How it works
            </NavLink>
            <NavLink to="/about" className={navClass}>
              <Info className="w-4 h-4" /> About Us
            </NavLink>
          </nav>
        </div>

        <div className="pt-4 border-t border-gray-200 space-y-2">
          {isAuthenticated ? (
            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          ) : (
            <div className="space-y-2">
              <Link
                to="/login"
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-orange-600 text-white text-sm font-medium hover:bg-orange-700"
              >
                <LogIn className="w-4 h-4" /> Sign In
              </Link>
              <Link
                to="/register"
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <UserPlus className="w-4 h-4" /> Create Account
              </Link>
            </div>
          )}
          <p className="text-[11px] text-gray-400 px-1 pt-1">© 2026 TrueBid</p>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
    </div>
  )
}