import { useEffect, useMemo, useState } from 'react'
import { TrendingUp, IndianRupee, Trophy, RefreshCw, AlertCircle } from 'lucide-react'
import api from '../api/client'
import { normalizeStatus } from '../components/AuctionCard'

function getRankCircleStyle(rank) {
  if (rank === 1) return 'bg-amber-400 text-amber-950'
  if (rank === 2) return 'bg-slate-300 text-slate-800'
  if (rank === 3) return 'bg-orange-400 text-orange-950'
  return 'bg-gray-200 text-gray-700'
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

export default function Leaderboard() {
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadLeaderboard() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/leaderboard')
      const payload = res.data
      const list = Array.isArray(payload)
        ? payload
        : payload?.leaderboard || payload?.bidders || payload?.items || []

      if (list.length > 0) {
        const normalized = list.map((entry, idx) => ({
          userId: entry.user_id ?? entry.bidder_id ?? idx + 1,
          username:
            entry.username ||
            entry.bidder_name ||
            entry.name ||
            `Bidder #${entry.user_id ?? idx + 1}`,
          totalExpenditure: Number(
            entry.total_bid_amount ??
              entry.bid_expenditure ??
              entry.total_spent ??
              entry.total_bids_amount ??
              0
          ),
          auctionsWon: Number(
            entry.auctions_won ?? entry.won_count ?? entry.wins ?? 0
          ),
        }))
        setRows(normalized)
        setSummary(payload?.summary || payload?.stats || null)
        return
      }
    } catch {
      // Fallback to aggregating from auctions & bids endpoints below
    }

    try {
      const auctionsRes = await api.get('/auctions/', { params: { limit: 100 } })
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

          const current = bidderMap.get(uid) || {
            userId: uid,
            username: uname,
            totalExpenditure: 0,
            auctionsWon: 0,
          }
          if (uname && current.username.startsWith('Bidder #')) {
            current.username = uname
          }
          current.totalExpenditure += amount
          bidderMap.set(uid, current)
        })

        const status = normalizeStatus(auction.status)
        const isFinished = ['closed', 'ended', 'completed'].includes(status)
        const winnerId =
          auction.winner?.user_id ??
          (isFinished && sortedBids.length > 0
            ? sortedBids[0].user_id ?? sortedBids[0].bidder_id
            : null)

        if (winnerId !== null && winnerId !== undefined) {
          const winnerEntry = bidderMap.get(winnerId) || {
            userId: winnerId,
            username:
              auction.winner?.username ||
              sortedBids[0]?.username ||
              `Bidder #${winnerId}`,
            totalExpenditure: 0,
            auctionsWon: 0,
          }
          winnerEntry.auctionsWon += 1
          bidderMap.set(winnerId, winnerEntry)
        }
      })

      const ranked = Array.from(bidderMap.values()).sort(
        (a, b) =>
          b.totalExpenditure - a.totalExpenditure || b.auctionsWon - a.auctionsWon
      )

      setRows(ranked)
      setSummary(null)
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Could not load bidders leaderboard.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLeaderboard()
  }, [])

  const stats = useMemo(() => {
    const participants =
      summary?.total_participants ?? summary?.participants ?? rows.length
    const totalBidsAmount =
      summary?.total_bids ??
      summary?.total_bid_expenditure ??
      rows.reduce((acc, r) => acc + Number(r.totalExpenditure || 0), 0)

    return {
      participants,
      totalBidsAmount,
    }
  }, [rows, summary])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Bidders Leaderboard
        </h1>

        <button
          onClick={loadLeaderboard}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
            <TrendingUp className="w-3.5 h-3.5 text-orange-600" />
            <span>Total Participants</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {Number(stats.participants || 0).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
            <span>Total Bids</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            ₹{Number(stats.totalBidsAmount || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-orange-600 text-white text-xs font-semibold">
                <th className="py-3.5 px-5 w-28">Rank</th>
                <th className="py-3.5 px-5">Bidder</th>
                <th className="py-3.5 px-5">
                  <span className="inline-flex items-center gap-1">
                    Bid Expenditure <IndianRupee className="w-3.5 h-3.5" />
                  </span>
                </th>
                <th className="py-3.5 px-5">
                  <span className="inline-flex items-center gap-1">
                    Auctions Won <Trophy className="w-3.5 h-3.5" />
                  </span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-10 px-5 text-center text-gray-400">
                    Loading leaderboard...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 px-5 text-center text-gray-500">
                    No bidder activity recorded yet.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => {
                  const rank = index + 1
                  return (
                    <tr
                      key={row.userId ?? `${row.username}-${rank}`}
                      className="hover:bg-orange-50/30 transition"
                    >
                      <td className="py-3.5 px-5">
                        <span
                          className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-bold ${getRankCircleStyle(rank)}`}
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-medium text-gray-900">
                        {row.username}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-gray-800">
                        ₹{Number(row.totalExpenditure || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5 text-gray-700">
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
    </div>
  )
}