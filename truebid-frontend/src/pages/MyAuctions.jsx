import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PlusCircle, Trash2, RefreshCw, AlertCircle, Gavel } from 'lucide-react'
import api, { resolveAssetUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { normalizeStatus } from '../components/AuctionCard'

export default function MyAuctions() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  const [auctions, setAuctions] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')

  const currentUserId = user?.user_id ?? user?.id

  async function loadMyAuctions() {
    setLoading(true)
    setError('')
    try {
      let list = []
      try {
        const myRes = await api.get('/auctions/my')
        list = Array.isArray(myRes.data)
          ? myRes.data
          : myRes.data?.auctions || myRes.data?.items || []
      } catch {
        const allRes = await api.get('/auctions/', { params: { limit: 100 } })
        const allItems = Array.isArray(allRes.data)
          ? allRes.data
          : allRes.data?.auctions || allRes.data?.items || []
        list = allItems.filter((item) => {
          const ownerId =
            item.user_id ?? item.owner_id ?? item.auctioneer_id
          return (
            currentUserId !== undefined &&
            ownerId !== undefined &&
            Number(ownerId) === Number(currentUserId)
          )
        })
      }
      setAuctions(list)
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Could not load your auctions.'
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
    loadMyAuctions()
  }, [isAuthenticated, authLoading])

  async function handleDelete(auctionId) {
    if (!window.confirm('Delete this auction permanently?')) return
    setDeletingId(auctionId)
    setError('')
    try {
      await api.delete(`/auctions/${auctionId}`)
      setAuctions((prev) =>
        prev.filter((a) => (a.auction_id ?? a.id) !== auctionId)
      )
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Could not delete auction.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = useMemo(() => {
    const now = Date.now()
    return auctions.filter((item) => {
      if (statusFilter === 'all') return true
      return normalizeStatus(item.status, item, now) === statusFilter
    })
  }, [auctions, statusFilter])

  if (authLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 animate-pulse h-64" />
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <Gavel className="w-8 h-8 text-orange-600 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Sign In to View My Auctions</h1>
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
          <h1 className="text-2xl font-bold text-gray-900">My Auctions</h1>
          <p className="text-sm text-gray-500">
            Manage listings you have published on TrueBid
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadMyAuctions}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <Link
            to="/create-auction"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" /> Create Auction
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {['all', 'active', 'upcoming', 'closed'].map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium capitalize transition cursor-pointer ${
              statusFilter === tab
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {tab}
          </button>
        ))}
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
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-3">
          <p className="text-gray-700 font-medium">No auctions found in this view.</p>
          <Link
            to="/create-auction"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
          >
            <PlusCircle className="w-4 h-4" /> Create Your First Auction
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const auctionId = item.auction_id ?? item.id
            const status = normalizeStatus(item.status, item)
            const price = item.current_price ?? item.starting_price ?? 0
            const imgUrl = resolveAssetUrl(
              item.item_image || item.image_url || item.image || ''
            )

            return (
              <div
                key={auctionId}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <Link
                    to={`/auctions/${auctionId}`}
                    className="block aspect-4/3 bg-gray-100 relative overflow-hidden"
                  >
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={item.title}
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
                          : status === 'upcoming'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {status}
                    </span>
                  </Link>

                  <div className="p-4 space-y-1">
                    <Link
                      to={`/auctions/${auctionId}`}
                      className="font-semibold text-gray-900 hover:text-orange-600 line-clamp-1 block"
                    >
                      {item.title}
                    </Link>
                    <p className="text-sm font-bold text-gray-900">
                      ₹{Number(price).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
                  <Link
                    to={`/auctions/${auctionId}`}
                    className="text-xs font-semibold text-orange-600 hover:underline"
                  >
                    Open Auction
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDelete(auctionId)}
                    disabled={deletingId === auctionId}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-200 bg-red-50 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {deletingId === auctionId ? 'Deleting...' : 'Delete'}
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