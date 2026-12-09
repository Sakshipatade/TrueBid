import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, Trash2, Gavel, RefreshCw, AlertCircle } from 'lucide-react'
import api, { resolveAssetUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { normalizeStatus } from '../components/AuctionCard'

export default function Watchlist() {
  const navigate = useNavigate()
  const { isAuthenticated, loading: authLoading } = useAuth()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [removingId, setRemovingId] = useState(null)
  const [error, setError] = useState('')

  async function loadWatchlist() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/watchlist/')
      const rawList = Array.isArray(res.data)
        ? res.data
        : res.data?.items || res.data?.watchlist || res.data?.auctions || []

      const normalized = rawList
        .map((entry) => {
          const auction = entry?.auction || entry
          const auctionId = auction?.auction_id ?? entry?.auction_id
          if (!auctionId) return null
          return {
            watchlistId: entry?.watchlist_id ?? entry?.id ?? auctionId,
            auctionId,
            auction: {
              ...auction,
              auction_id: auctionId,
            },
          }
        })
        .filter(Boolean)

      setItems(normalized)
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      const detail = err.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : `Failed to load watchlist (${err.response?.status || 'network error'}).`
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    loadWatchlist()
  }, [isAuthenticated, authLoading])

  async function handleRemove(auctionId) {
    setRemovingId(auctionId)
    setError('')
    try {
      await api.post(`/watchlist/${auctionId}`)
      setItems((prev) => prev.filter((item) => item.auctionId !== auctionId))
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : 'Could not remove item from watchlist.'
      )
    } finally {
      setRemovingId(null)
    }
  }

  if (authLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 animate-pulse h-48" />
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <Bookmark className="w-8 h-8 text-orange-600 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Sign In to View Watchlist</h1>
        <p className="text-sm text-gray-500">
          Save auctions you are tracking and check live prices in one place.
        </p>
        <Link
          to="/login"
          className="inline-block mt-2 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
        >
          Go to Login
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Watchlist</h1>
          <p className="text-sm text-gray-500">
            Auctions you&apos;ve bookmarked for quick bidding
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadWatchlist}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <Link
            to="/auctions"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
          >
            Browse Auctions
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 rounded-xl bg-white border border-gray-200 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-gray-400 mx-auto" />
          <p className="text-gray-700 font-medium">Your watchlist is empty.</p>
          <p className="text-sm text-gray-400">
            Open any auction and click Watchlist to save it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map(({ watchlistId, auctionId, auction }) => {
            const status = normalizeStatus(auction.status)
            const price = auction.current_price ?? auction.starting_price ?? 0
            const imageUrl = resolveAssetUrl(auction.item_image || '')

            return (
              <div
                key={watchlistId}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col justify-between hover:border-orange-300 transition"
              >
                <div>
                  <Link
                    to={`/auctions/${auctionId}`}
                    className="block aspect-4/3 bg-gray-100 relative overflow-hidden"
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={auction.title || 'Watched auction'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <Gavel className="w-8 h-8" />
                      </div>
                    )}

                    <span
                      className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {status}
                    </span>
                  </Link>

                  <div className="p-4 space-y-1.5">
                    <Link
                      to={`/auctions/${auctionId}`}
                      className="font-semibold text-gray-900 hover:text-orange-600 line-clamp-1 block"
                    >
                      {auction.title || `Auction #${auctionId}`}
                    </Link>
                    {auction.item_condition && (
                      <p className="text-xs text-gray-500 capitalize">
                        Condition:{' '}
                        <span className="font-medium text-gray-700">
                          {auction.item_condition}
                        </span>
                      </p>
                    )}
                    <p className="text-sm font-bold text-gray-900 pt-1">
                      ₹{Number(price).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
                  <Link
                    to={`/auctions/${auctionId}`}
                    className="text-xs font-semibold text-orange-600 hover:underline"
                  >
                    View &amp; Bid
                  </Link>

                  <button
                    onClick={() => handleRemove(auctionId)}
                    disabled={removingId === auctionId}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-200 bg-red-50 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {removingId === auctionId ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}