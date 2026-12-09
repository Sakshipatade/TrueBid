import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Flame,
  TrendingUp,
  Users,
  Zap,
  Gavel,
  BarChart3,
  Award,
  Wallet,
  History,
  Trophy,
  Sparkles,
} from 'lucide-react'
import api, { resolveAssetUrl } from '../api/client'
import { normalizeStatus } from '../components/AuctionCard'

const RECENTLY_VIEWED_KEY = 'truebid_recently_viewed'

const HIGHLIGHTS = [
  {
    value: 'Live',
    label: 'Real-Time Bidding',
    Icon: Flame,
    iconClass: 'text-orange-600',
  },
  {
    value: '100%',
    label: 'Transparent Bids',
    Icon: TrendingUp,
    iconClass: 'text-emerald-600',
  },
  {
    value: '2 Roles',
    label: 'Bidders & Auctioneers',
    Icon: Users,
    iconClass: 'text-sky-600',
  },
  {
    value: 'Instant',
    label: 'Watchlist & Rank Sync',
    Icon: Zap,
    iconClass: 'text-violet-600',
  },
]

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Post Items',
    description: 'Auctioneers list items with a starting bid and time window.',
    Icon: Gavel,
    badgeClass: 'bg-orange-600 text-white',
  },
  {
    step: '02',
    title: 'Place Bids',
    description: 'Registered bidders compete in real time with live updates.',
    Icon: BarChart3,
    badgeClass: 'bg-blue-600 text-white',
  },
  {
    step: '03',
    title: 'Win & Get Notified',
    description: 'The highest bidder leads the board and receives settlement details.',
    Icon: Award,
    badgeClass: 'bg-emerald-600 text-white',
  },
  {
    step: '04',
    title: 'Pay & Complete',
    description: 'Winner settles with the seller and commission records stay clear.',
    Icon: Wallet,
    badgeClass: 'bg-purple-600 text-white',
  },
]

function getRankCircleStyle(rank) {
  if (rank === 1) return 'bg-amber-400 text-amber-950'
  if (rank === 2) return 'bg-slate-300 text-slate-800'
  if (rank === 3) return 'bg-orange-400 text-orange-950'
  return 'bg-gray-200 text-gray-700'
}

function readRecentlyViewed() {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.slice(0, 6) : []
  } catch {
    return []
  }
}

async function fetchBidsForAuction(auction) {
  const auctionId = auction?.auction_id ?? auction?.id
  if (!auctionId) return []
  if (Array.isArray(auction?.bids)) return auction.bids

  try {
    const res = await api.get(`/auctions/${auctionId}/bids`)
    return Array.isArray(res.data)
      ? res.data
      : res.data?.bids || res.data?.items || []
  } catch {
    try {
      const res = await api.get(`/bids/auction/${auctionId}`)
      return Array.isArray(res.data)
        ? res.data
        : res.data?.bids || res.data?.items || []
    } catch {
      return []
    }
  }
}

export default function Home() {
  const [recentItems, setRecentItems] = useState(() => readRecentlyViewed())
  const [topBidders, setTopBidders] = useState([])
  const [loadingBoard, setLoadingBoard] = useState(true)

  useEffect(() => {
    let active = true

    async function loadTopBidders() {
      setLoadingBoard(true)
      try {
        const auctionsRes = await api.get('/auctions/', { params: { limit: 50 } })
        const auctions = Array.isArray(auctionsRes.data)
          ? auctionsRes.data
          : auctionsRes.data?.auctions || auctionsRes.data?.items || []

        const bidderMap = new Map()
        const bidLists = await Promise.all(
          auctions.map((auction) => fetchBidsForAuction(auction))
        )

        auctions.forEach((auction, idx) => {
          const auctionBids = bidLists[idx] || []
          const sortedBids = [...auctionBids].sort(
            (a, b) =>
              Number(b.bid_amount ?? b.amount ?? 0) -
              Number(a.bid_amount ?? a.amount ?? 0)
          )

          auctionBids.forEach((b) => {
            const uid = b.user_id ?? b.bidder_id
            if (uid === undefined || uid === null) return
            const amount = Number(b.bid_amount ?? b.amount ?? 0)
            const uname =
              b.username ||
              b.bidder_username ||
              b.user?.username ||
              `Bidder #${uid}`
            const avatar = resolveAssetUrl(
              b.profile_image ||
                b.avatar_url ||
                b.user?.profile_image ||
                ''
            )

            const current = bidderMap.get(uid) || {
              userId: uid,
              username: uname,
              avatarUrl: avatar,
              totalExpenditure: 0,
              auctionsWon: 0,
            }
            if (uname && current.username.startsWith('Bidder #')) {
              current.username = uname
            }
            if (!current.avatarUrl && avatar) {
              current.avatarUrl = avatar
            }
            current.totalExpenditure += amount
            bidderMap.set(uid, current)
          })

          const status = normalizeStatus(auction.status, auction)
          const winnerId =
            auction.winner?.user_id ??
            (status === 'closed' && sortedBids.length > 0
              ? sortedBids[0].user_id ?? sortedBids[0].bidder_id
              : null)

          if (winnerId !== null && winnerId !== undefined) {
            const winnerEntry = bidderMap.get(winnerId) || {
              userId: winnerId,
              username:
                auction.winner?.username ||
                sortedBids[0]?.username ||
                `Bidder #${winnerId}`,
              avatarUrl: '',
              totalExpenditure: 0,
              auctionsWon: 0,
            }
            winnerEntry.auctionsWon += 1
            bidderMap.set(winnerId, winnerEntry)
          }
        })

        const ranked = Array.from(bidderMap.values())
          .sort(
            (a, b) =>
              b.totalExpenditure - a.totalExpenditure ||
              b.auctionsWon - a.auctionsWon
          )
          .slice(0, 10)

        if (active) setTopBidders(ranked)
      } catch {
        if (active) setTopBidders([])
      } finally {
        if (active) setLoadingBoard(false)
      }
    }

    loadTopBidders()
    return () => {
      active = false
    }
  }, [])

  function handleClearRecent() {
    try {
      localStorage.removeItem(RECENTLY_VIEWED_KEY)
    } catch {
      // ignore storage errors
    }
    setRecentItems([])
  }

  return (
    <div className="max-w-5xl mx-auto py-2 space-y-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-orange-600 text-white p-7 sm:p-10 shadow-sm">
        <Gavel className="w-40 h-40 text-white/10 absolute -right-4 top-6 pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium backdrop-blur-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-300" />
            Live auctions happening now
          </span>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Transparent Auctions.
            <br />
            Be The Winner.
          </h1>

          <ul className="space-y-1.5 text-xs sm:text-sm text-orange-50">
            {[
              '100% transparent bidding process',
              'Real-time bid rankings and auto-refresh',
              'Watchlist bookmarks and bidder leaderboards',
              'Role-based access for auctioneers and bidders',
            ].map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-white shrink-0" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="pt-1">
            <Link
              to="/auctions"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-orange-600 hover:bg-orange-50 text-sm font-semibold shadow-2xs transition"
            >
              <span>Browse Live Auctions</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4-Card Highlights Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {HIGHLIGHTS.map(({ value, label, Icon, iconClass }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-gray-200 p-5 text-center space-y-1.5 shadow-2xs"
          >
            <Icon className={`w-4 h-4 mx-auto ${iconClass}`} />
            <p className="text-xl sm:text-2xl font-extrabold text-gray-900">
              {value}
            </p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </section>

      {/* How TrueBid Works */}
      <section className="space-y-6">
        <div className="text-center space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-orange-600">
            Simple Process
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            How TrueBid Works
          </h2>
          <p className="text-xs sm:text-sm text-gray-500">
            Four clear steps to start winning auctions and listing items.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PROCESS_STEPS.map(({ step, title, description, Icon, badgeClass }) => (
            <div
              key={step}
              className="relative overflow-hidden bg-white rounded-xl border border-gray-200 p-5 shadow-2xs space-y-3"
            >
              <span className="text-4xl font-extrabold text-gray-100 select-none absolute top-2 right-3">
                {step}
              </span>
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center relative z-10 ${badgeClass}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 relative z-10">
                {title}
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed relative z-10">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Viewed */}
      {recentItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-violet-600" />
              <h2 className="text-base font-bold text-gray-900">
                Recently Viewed
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClearRecent}
              className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              × Clear
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {recentItems.map((item) => {
              const status = normalizeStatus(item.status, item)
              const imgUrl = resolveAssetUrl(item.item_image || '')
              const price = item.current_price ?? item.starting_price ?? 0

              return (
                <Link
                  key={item.auction_id}
                  to={`/auctions/${item.auction_id}`}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-orange-300 transition flex flex-col"
                >
                  <div className="h-28 bg-gray-100 relative overflow-hidden">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <Gavel className="w-6 h-6" />
                      </div>
                    )}
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold capitalize ${
                        status === 'active'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-gray-700 text-white'
                      }`}
                    >
                      {status === 'active' ? 'Live' : 'Ended'}
                    </span>
                  </div>

                  <div className="p-3 space-y-1">
                    <p className="text-xs font-bold text-gray-900 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs font-semibold text-orange-600">
                      ₹{Number(price).toLocaleString('en-IN')}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Top 10 Bidders Leaderboard */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h2 className="text-lg font-bold text-gray-900">
            Top 10 <span className="text-orange-600">Bidders Leaderboard</span>
          </h2>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold text-gray-700 bg-gray-50/60">
                  <th className="py-3 px-4 w-24">Profile Pic</th>
                  <th className="py-3 px-4">username</th>
                  <th className="py-3 px-4">Bid Expenditure</th>
                  <th className="py-3 px-4">Auctions Won</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {loadingBoard ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 px-4 text-center text-gray-400 text-xs"
                    >
                      Loading top bidders...
                    </td>
                  </tr>
                ) : topBidders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 px-4 text-center text-gray-400 text-xs"
                    >
                      No bidder activity yet.
                    </td>
                  </tr>
                ) : (
                  topBidders.map((row, index) => {
                    const rank = index + 1
                    return (
                      <tr key={row.userId} className="hover:bg-orange-50/30">
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${getRankCircleStyle(rank)}`}
                            >
                              {rank}
                            </span>
                            {row.avatarUrl ? (
                              <img
                                src={row.avatarUrl}
                                alt={row.username}
                                className="w-7 h-7 rounded-full object-cover border border-gray-200"
                              />
                            ) : (
                              <span className="w-7 h-7 rounded-full bg-orange-100 text-orange-700 text-xs font-bold inline-flex items-center justify-center">
                                {row.username.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-gray-900">
                          {row.username}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-gray-800">
                          ₹
                          {Number(row.totalExpenditure || 0).toLocaleString(
                            'en-IN'
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-gray-700">
                          {Number(row.auctionsWon || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Link
          to="/leaderboard"
          className="block w-full py-2.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-center text-xs font-semibold text-gray-800 transition"
        >
          Go to Leaderboard
        </Link>
      </section>

      {/* Bottom Dark CTA */}
      <section className="rounded-2xl bg-slate-950 text-white px-6 py-12 text-center space-y-4 shadow-sm">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-600 text-[10px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3 h-3" /> Start Today
        </span>

        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
          Ready to Win Something?
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
          Explore live listings, bookmark items in your watchlist, and place
          competitive bids in real time.
        </p>

        <div className="pt-2">
          <Link
            to="/auctions"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold transition"
          >
            <span>Browse Auctions</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}