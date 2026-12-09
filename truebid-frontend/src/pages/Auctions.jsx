import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Gavel, PlusCircle, RefreshCw, Search } from 'lucide-react'
import api, { resolveAssetUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { normalizeStatus } from '../components/AuctionCard'

export default function Auctions() {
  const { user } = useAuth()
  const isAuctioneer = (user?.role || '').toLowerCase() === 'auctioneer'

  const [auctions, setAuctions] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadAuctions() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/auctions/', { params: { limit: 100 } })
      const list = Array.isArray(res.data)
        ? res.data
        : res.data?.auctions || res.data?.items || []
      setAuctions(list)
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Could not load auctions.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAuctions()
  }, [])

  const filtered = useMemo(() => {
    const now = Date.now()
    const q = searchQuery.trim().toLowerCase()

    return auctions.filter((item) => {
      const status = normalizeStatus(item.status, item, now)
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false
      }
      if (q) {
        const title = (item.title || '').toLowerCase()
        const desc = (item.description || '').toLowerCase()
        return title.includes(q) || desc.includes(q)
      }
      return true
    })
  }, [auctions, statusFilter, searchQuery])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Auctions</h1>
          <p className="text-sm text-gray-500">
            Browse live, upcoming, and closed auctions across TrueBid
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAuctions}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          {isAuctioneer && (
            <Link
              to="/create-auction"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold"
            >
              <PlusCircle className="w-4 h-4" /> Create Auction
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'active', 'upcoming', 'closed'].map((tab) => (
            <button
              key={tab}
              type="button"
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

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search auctions..."
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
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
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-600">
          No auctions match your current filter.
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
              <Link
                key={auctionId}
                to={`/auctions/${auctionId}`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-orange-300 transition flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-4/3 bg-gray-100 relative overflow-hidden">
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
                  </div>

                  <div className="p-4 space-y-1">
                    <h2 className="font-semibold text-gray-900 line-clamp-1">
                      {item.title}
                    </h2>
                    <p className="text-sm font-bold text-gray-900">
                      ₹{Number(price).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}