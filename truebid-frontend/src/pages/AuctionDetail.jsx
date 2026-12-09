import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Bookmark,
  Gavel,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Trophy,
  TrendingUp,
} from 'lucide-react'
import api, { resolveAssetUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { normalizeStatus } from '../components/AuctionCard'

const RECENTLY_VIEWED_KEY = 'truebid_recently_viewed'

function recordRecentlyViewed(auction) {
  if (!auction?.auction_id) return
  try {
    const existing = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]')
    const filtered = Array.isArray(existing)
      ? existing.filter((item) => item.auction_id !== auction.auction_id)
      : []
    const next = [
      {
        auction_id: auction.auction_id,
        title: auction.title,
        status: auction.status,
        current_price: auction.current_price,
        starting_price: auction.starting_price,
        item_image:
          auction.item_image ||
          auction.image_url ||
          auction.image ||
          auction.photo_url ||
          '',
        auction_start_time: auction.auction_start_time,
        auction_end_time: auction.auction_end_time,
      },
      ...filtered,
    ].slice(0, 6)
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
}

function getAuctionTimeState(auction, nowMs = Date.now()) {
  if (!auction) {
    return { isLive: false, label: 'CLOSED', reason: 'closed' }
  }

  const rawStatus = normalizeStatus(auction.status)
  if (rawStatus !== 'active') {
    return { isLive: false, label: 'CLOSED', reason: 'closed' }
  }

  const startMs = auction.auction_start_time
    ? new Date(auction.auction_start_time).getTime()
    : null
  const endMs = auction.auction_end_time
    ? new Date(auction.auction_end_time).getTime()
    : null

  if (startMs && !Number.isNaN(startMs) && nowMs < startMs) {
    return { isLive: false, label: 'UPCOMING', reason: 'upcoming' }
  }

  if (endMs && !Number.isNaN(endMs) && nowMs >= endMs) {
    return { isLive: false, label: 'ENDED', reason: 'ended' }
  }

  return { isLive: true, label: 'LIVE', reason: 'live' }
}

function getRankBadge(rank) {
  if (rank === 1) {
    return {
      label: '1st Place',
      pillClass: 'bg-amber-200/80 text-amber-900',
      rowClass: 'bg-amber-50/90 border-amber-300',
      amountClass: 'text-amber-700',
      barClass: 'bg-amber-100/60',
    }
  }
  if (rank === 2) {
    return {
      label: '2nd Place',
      pillClass: 'bg-slate-200 text-slate-700',
      rowClass: 'bg-white border-gray-200',
      amountClass: 'text-gray-900',
      barClass: 'bg-slate-100/90',
    }
  }
  if (rank === 3) {
    return {
      label: '3rd Place',
      pillClass: 'bg-orange-100 text-orange-800',
      rowClass: 'bg-white border-gray-200',
      amountClass: 'text-gray-900',
      barClass: 'bg-orange-50/90',
    }
  }
  return {
    label: `#${rank}`,
    pillClass: 'bg-gray-100 text-gray-600',
    rowClass: 'bg-white border-gray-200',
    amountClass: 'text-gray-900',
    barClass: 'bg-gray-100/80',
  }
}

export default function AuctionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  const [auction, setAuction] = useState(null)
  const [bids, setBids] = useState([])
  const [bidAmount, setBidAmount] = useState('')
  const [isWatched, setIsWatched] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [loading, setLoading] = useState(true)
  const [bidding, setBidding] = useState(false)
  const [watching, setWatching] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const clock = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(clock)
  }, [])

  async function loadDetail(silent = false) {
    if (!silent) setLoading(true)
    setError('')
    try {
      const res = await api.get(`/auctions/${id}`)
      const data = res.data?.auction || res.data
      setAuction(data)
      setIsWatched(Boolean(data?.is_watched))
      setNowMs(Date.now())
      recordRecentlyViewed(data)

      try {
        const bidsRes = await api.get(`/auctions/${id}/bids`)
        const list = Array.isArray(bidsRes.data)
          ? bidsRes.data
          : bidsRes.data?.bids || bidsRes.data?.items || []
        setBids(list)
      } catch {
        if (Array.isArray(data?.bids)) {
          setBids(data.bids)
        } else {
          try {
            const fallbackRes = await api.get(`/bids/auction/${id}`)
            const list = Array.isArray(fallbackRes.data)
              ? fallbackRes.data
              : fallbackRes.data?.bids || fallbackRes.data?.items || []
            setBids(list)
          } catch {
            setBids([])
          }
        }
      }
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Could not load auction details.'
      )
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadDetail()
  }, [id])

  const timeState = useMemo(
    () => getAuctionTimeState(auction, nowMs),
    [auction, nowMs]
  )

  useEffect(() => {
    if (!auction || !timeState.isLive) return
    const timer = setInterval(() => {
      loadDetail(true)
    }, 5000)
    return () => clearInterval(timer)
  }, [id, auction, timeState.isLive])

  const rankedBids = useMemo(() => {
    const sorted = [...bids].sort(
      (a, b) =>
        Number(b.bid_amount ?? b.amount ?? 0) -
        Number(a.bid_amount ?? a.amount ?? 0)
    )
    const topAmount =
      sorted.length > 0
        ? Number(sorted[0].bid_amount ?? sorted[0].amount ?? 0)
        : 0

    return sorted.map((b, index) => {
      const amount = Number(b.bid_amount ?? b.amount ?? 0)
      const rank = index + 1
      const behindTop = Math.max(0, topAmount - amount)
      const fillPercent =
        topAmount > 0 ? Math.max(12, Math.round((amount / topAmount) * 100)) : 0
      const username =
        b.username ||
        b.bidder_username ||
        b.bidder?.username ||
        b.user?.username ||
        b.bidder_name ||
        b.user_email?.split('@')[0] ||
        `Bidder #${b.user_id ?? b.bidder_id ?? rank}`
      const avatarUrl = resolveAssetUrl(
        b.profile_image ||
          b.avatar_url ||
          b.bidder?.profile_image ||
          b.user?.profile_image ||
          ''
      )

      return {
        ...b,
        rank,
        amount,
        behindTop,
        fillPercent,
        username,
        avatarUrl,
      }
    })
  }, [bids])

  const topBidAmount =
    rankedBids.length > 0
      ? rankedBids[0].amount
      : Number(auction?.current_price ?? auction?.starting_price ?? 0)

  const minNextBid =
    rankedBids.length > 0
      ? topBidAmount + 1
      : Number(auction?.starting_price ?? 1)

  function handleQuickIncrement(increment) {
    const base = Number(bidAmount) >= minNextBid ? Number(bidAmount) : minNextBid
    setBidAmount(String(base + increment))
  }

  async function handlePlaceBid(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    if (!timeState.isLive) {
      setError(
        timeState.reason === 'upcoming'
          ? 'This auction has not started yet.'
          : 'This auction is closed or has ended.'
      )
      return
    }

    const numericBid = Number(bidAmount || minNextBid)
    if (!numericBid || numericBid < minNextBid) {
      setError(`Bid must be at least ₹${minNextBid.toLocaleString('en-IN')}.`)
      return
    }

    setBidding(true)
    try {
      await api.post('/bids/', {
        auction_id: Number(id),
        bid_amount: String(numericBid),
      })
      setBidAmount('')
      setMessage('Bid placed successfully!')
      await loadDetail(true)
    } catch (err) {
      const detail = err.response?.data?.detail
      const text =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((d) => d.msg).join(', ')
            : 'Could not place bid.'
      setError(text)
      if (/closed|ended|not started/i.test(text)) {
        await loadDetail(true)
      }
    } finally {
      setBidding(false)
    }
  }

  async function handleToggleWatchlist() {
    setError('')
    setMessage('')
    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    setWatching(true)
    try {
      const res = await api.post(`/watchlist/${id}`)
      const nextWatched =
        typeof res.data?.watched === 'boolean' ? res.data.watched : !isWatched
      setIsWatched(nextWatched)
      setMessage(
        res.data?.message ||
          (nextWatched ? 'Added to watchlist.' : 'Removed from watchlist.')
      )
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((d) => d.msg).join(', ')
            : 'Could not update watchlist.'
      )
    } finally {
      setWatching(false)
    }
  }

  async function handleDeleteAuction() {
    if (!window.confirm('Delete this auction permanently?')) return
    setDeleting(true)
    setError('')
    try {
      await api.delete(`/auctions/${id}`)
      navigate('/my-auctions')
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Could not delete auction.'
      )
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 animate-pulse h-80" />
    )
  }

  if (!auction) {
    return (
      <div className="space-y-4">
        <Link
          to="/auctions"
          className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900"
        >
          Back to Auctions
        </Link>
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-sm text-red-600">
          {error || 'Auction not found.'}
        </div>
      </div>
    )
  }

  const conditionValue =
    auction.item_condition || auction.condition || 'Not specified'
  const imageUrl = resolveAssetUrl(
    auction.item_image ||
      auction.image_url ||
      auction.image ||
      auction.photo_url ||
      ''
  )
  const currentUserId = user?.user_id ?? user?.id
  const ownerId = auction.owner_id ?? auction.auctioneer_id ?? auction.user_id
  const isOwner =
    currentUserId !== undefined &&
    ownerId !== undefined &&
    Number(currentUserId) === Number(ownerId)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/auctions" className="hover:text-gray-900 font-medium">
            Auctions
          </Link>
          <span>&gt;</span>
          <span className="text-gray-900 font-semibold truncate max-w-xs">
            {auction.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleWatchlist}
            disabled={watching}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition ${
              isWatched
                ? 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Bookmark
              className={`w-4 h-4 ${
                isWatched ? 'fill-orange-600 text-orange-600' : ''
              }`}
            />
            {watching ? 'Saving...' : isWatched ? 'Watching' : 'Watchlist'}
          </button>

          {isOwner && (
            <button
              onClick={handleDeleteAuction}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-sm font-medium text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? 'Deleting...' : 'Delete Auction'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-2.5 rounded-xl bg-green-50 border border-green-200 p-3.5 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="w-32 h-28 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={auction.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <Gavel className="w-8 h-8" />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-gray-900">
                {auction.title}
              </h1>
              <p className="text-sm font-medium text-gray-700">
                Condition:{' '}
                <span className="text-orange-600 font-semibold capitalize">
                  {conditionValue}
                </span>
              </p>
              <p className="text-sm font-medium text-gray-700">
                Minimum Bid:{' '}
                <span className="text-orange-600 font-bold">
                  ₹{Number(auction.starting_price ?? 0).toLocaleString('en-IN')}
                </span>
              </p>

              <div className="pt-1 flex items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                    timeState.isLive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      timeState.isLive ? 'bg-green-600' : 'bg-gray-500'
                    }`}
                  />
                  {timeState.label}
                </span>
                <span className="text-xs text-gray-400">
                  Auction #{auction.auction_id}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200 space-y-2.5">
            <h2 className="text-base font-bold text-gray-900">
              Auction Item Description
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
              {auction.description || 'No description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 text-xs text-gray-500">
            <div>
              <span className="font-semibold text-gray-700 block">
                Start Time
              </span>
              {auction.auction_start_time
                ? new Date(auction.auction_start_time).toLocaleString('en-IN')
                : 'Not specified'}
            </div>
            <div>
              <span className="font-semibold text-gray-700 block">
                End Time
              </span>
              {auction.auction_end_time
                ? new Date(auction.auction_end_time).toLocaleString('en-IN')
                : 'Not specified'}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-gray-200 bg-gray-50/70 overflow-hidden shadow-xs">
          <div className="bg-gray-100/90 px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-extrabold tracking-wide text-gray-900">
                BIDS
              </h2>
              {timeState.isLive && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
                  Auto-updating
                </span>
              )}
            </div>
          </div>

          <div className="bg-white px-5 py-2.5 border-b border-gray-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-gray-700 font-semibold">
              <TrendingUp className="w-3.5 h-3.5 text-orange-600" />
              <span>
                {rankedBids.length}{' '}
                {rankedBids.length === 1 ? 'bid' : 'bids'} placed
              </span>
              {timeState.isLive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-bold text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                  LIVE
                </span>
              )}
            </div>

            <div className="text-gray-500">
              <span className="font-bold text-orange-600">
                ₹ {topBidAmount.toLocaleString('en-IN')}
              </span>{' '}
              top bid
            </div>
          </div>

          <div className="p-4 space-y-2.5 max-h-[430px] overflow-y-auto">
            {rankedBids.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-500">
                No bids placed yet. Be the first to place a bid!
              </div>
            ) : (
              rankedBids.map((bid) => {
                const style = getRankBadge(bid.rank)
                const initial = bid.username.charAt(0).toUpperCase()

                return (
                  <div
                    key={bid.bid_id ?? bid.id ?? `${bid.rank}-${bid.amount}`}
                    className={`relative overflow-hidden rounded-xl border px-3.5 py-2.5 flex items-center justify-between transition ${style.rowClass}`}
                  >
                    {bid.rank > 1 && (
                      <div
                        className={`absolute inset-y-0 left-0 ${style.barClass} pointer-events-none`}
                        style={{ width: `${bid.fillPercent}%` }}
                      />
                    )}

                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {bid.avatarUrl ? (
                          <img
                            src={bid.avatarUrl}
                            alt={bid.username}
                            className="w-9 h-9 rounded-full object-cover border border-amber-300"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-orange-600 text-white font-bold text-sm flex items-center justify-center">
                            {initial}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-gray-900 truncate">
                            {bid.username}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${style.pillClass}`}
                          >
                            {style.label}
                          </span>
                        </div>

                        {bid.rank === 1 ? (
                          <p className="text-xs text-amber-700 font-medium flex items-center gap-1 mt-0.5">
                            <Trophy className="w-3 h-3" />
                            Highest bidder
                          </p>
                        ) : (
                          <p className="text-xs text-gray-400 mt-0.5">
                            ₹{bid.behindTop.toLocaleString('en-IN')} behind top
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className={`relative z-10 font-extrabold text-sm sm:text-base shrink-0 pl-3 ${style.amountClass}`}
                    >
                      ₹ {bid.amount.toLocaleString('en-IN')}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {timeState.isLive ? (
            <form
              onSubmit={handlePlaceBid}
              className="bg-orange-600 px-5 py-4 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: '+₹100', value: 100 },
                  { label: '+₹500', value: 500 },
                  { label: '+₹1K', value: 1000 },
                  { label: '+₹5K', value: 5000 },
                ].map((chip) => (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => handleQuickIncrement(chip.value)}
                    className="px-3 py-1 rounded-full bg-orange-500/80 hover:bg-orange-400 text-white text-xs font-semibold border border-orange-400/60 transition"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <span className="text-white font-bold text-base shrink-0">
                    Place Bid
                  </span>
                  <input
                    type="number"
                    min={minNextBid}
                    step="any"
                    required
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    placeholder={`Min ₹${minNextBid.toLocaleString('en-IN')}`}
                    className="w-full max-w-[180px] rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                </div>

                <button
                  type="submit"
                  disabled={bidding}
                  title="Submit Bid"
                  className="w-11 h-11 rounded-full bg-amber-950/70 hover:bg-amber-950 text-white flex items-center justify-center disabled:opacity-60 transition shrink-0 cursor-pointer"
                >
                  <Gavel className="w-5 h-5" />
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-gray-200 px-5 py-3.5 text-center text-sm font-medium text-gray-700">
              {timeState.reason === 'upcoming'
                ? 'This auction has not started yet.'
                : 'This auction is closed. Bidding has ended.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}