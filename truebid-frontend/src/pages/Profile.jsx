import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  User as UserIcon,
  Mail,
  Phone,
  Home,
  Calendar,
  Award,
  IndianRupee,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'
import api, { resolveAssetUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { normalizeStatus } from '../components/AuctionCard'

function formatJoinedDate(rawDate) {
  if (!rawDate) return 'Not available'
  const parsed = new Date(rawDate)
  if (Number.isNaN(parsed.getTime())) return String(rawDate)
  return parsed.toLocaleDateString('en-GB')
}

export default function Profile() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  const [profile, setProfile] = useState(user || null)
  const [stats, setStats] = useState({
    auctionsWon: null,
    totalSpent: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadProfileData() {
    setLoading(true)
    setError('')

    let currentProfile = user || null

    try {
      const meRes = await api.get('/auth/me')
      currentProfile = {
        ...(currentProfile || {}),
        ...(meRes.data?.user || meRes.data || {}),
      }
      setProfile(currentProfile)
    } catch {
      try {
        const usersMeRes = await api.get('/users/me')
        currentProfile = {
          ...(currentProfile || {}),
          ...(usersMeRes.data?.user || usersMeRes.data || {}),
        }
        setProfile(currentProfile)
      } catch {
        setProfile(currentProfile)
      }
    }

    const userId = currentProfile?.user_id ?? currentProfile?.id
    const username = currentProfile?.username

    try {
      const auctionsRes = await api.get('/auctions/', { params: { limit: 100 } })
      const auctions = Array.isArray(auctionsRes.data)
        ? auctionsRes.data
        : auctionsRes.data?.auctions || auctionsRes.data?.items || []

      let wonCount = 0
      let spentSum = 0

      await Promise.all(
        auctions.map(async (auction) => {
          const auctionId = auction?.auction_id ?? auction?.id
          if (!auctionId) return

          let bids = Array.isArray(auction?.bids) ? auction.bids : null
          if (!bids) {
            try {
              const bRes = await api.get(`/auctions/${auctionId}/bids`)
              bids = Array.isArray(bRes.data)
                ? bRes.data
                : bRes.data?.bids || bRes.data?.items || []
            } catch {
              try {
                const bRes = await api.get(`/bids/auction/${auctionId}`)
                bids = Array.isArray(bRes.data)
                  ? bRes.data
                  : bRes.data?.bids || bRes.data?.items || []
              } catch {
                bids = []
              }
            }
          }

          const myBids = bids.filter((b) => {
            const bidUid = b.user_id ?? b.bidder_id
            const bidUname = b.username || b.bidder_username
            if (userId !== undefined && userId !== null && bidUid !== undefined) {
              return Number(bidUid) === Number(userId)
            }
            return username && bidUname === username
          })

          myBids.forEach((b) => {
            spentSum += Number(b.bid_amount ?? b.amount ?? 0)
          })

          const status = normalizeStatus(auction.status, auction)
          const sorted = [...bids].sort(
            (a, b) =>
              Number(b.bid_amount ?? b.amount ?? 0) -
              Number(a.bid_amount ?? a.amount ?? 0)
          )
          const topBid = sorted[0]
          const winnerId =
            auction.winner?.user_id ??
            (status === 'closed' && topBid
              ? topBid.user_id ?? topBid.bidder_id
              : null)

          if (
            userId !== undefined &&
            userId !== null &&
            winnerId !== undefined &&
            winnerId !== null &&
            Number(winnerId) === Number(userId)
          ) {
            wonCount += 1
          }
        })
      )

      const backendWon =
        currentProfile?.auctions_won ??
        currentProfile?.won_auctions ??
        currentProfile?.wins_count
      const backendSpent =
        currentProfile?.total_spent ??
        currentProfile?.total_bid_amount ??
        currentProfile?.bid_expenditure

      setStats({
        auctionsWon:
          backendWon !== undefined && backendWon !== null
            ? Number(backendWon)
            : wonCount > 0
              ? wonCount
              : null,
        totalSpent:
          backendSpent !== undefined && backendSpent !== null
            ? Number(backendSpent)
            : spentSum,
      })
    } catch {
      setStats((prev) => ({
        auctionsWon:
          currentProfile?.auctions_won ?? prev.auctionsWon ?? null,
        totalSpent:
          currentProfile?.total_spent ?? prev.totalSpent ?? 0,
      }))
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
    loadProfileData()
  }, [isAuthenticated, authLoading])

  const displayName = useMemo(() => {
    return (
      profile?.username ||
      profile?.full_name ||
      profile?.name ||
      profile?.email?.split('@')[0] ||
      'User'
    )
  }, [profile])

  const roleLabel = useMemo(() => {
    const raw = String(profile?.role || 'bidder').toLowerCase()
    return raw.charAt(0).toUpperCase() + raw.slice(1)
  }, [profile])

  const avatarUrl = useMemo(() => {
    return resolveAssetUrl(
      profile?.profile_image ||
        profile?.avatar_url ||
        profile?.image_url ||
        ''
    )
  }, [profile])

  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 p-8 animate-pulse h-80" />
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <UserIcon className="w-8 h-8 text-orange-600 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Sign In to View Profile</h1>
        <p className="text-sm text-gray-500">
          Log in to view your account details and bidding statistics.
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

  const email = profile?.email || 'Not available'
  const phone = profile?.phone || profile?.phone_number || 'Not available'
  const address = profile?.address || profile?.location || 'Not available'
  const joinedOn = formatJoinedDate(
    profile?.created_at || profile?.joined_at || profile?.date_joined
  )

  return (
    <div className="max-w-3xl mx-auto py-2 space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => {
            if (!isAuthenticated) return navigate('/login')
            loadProfileData()
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Centered Avatar, Name, and Role */}
      <div className="flex flex-col items-center text-center space-y-2">
        <div className="relative w-28 h-28">
          <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-orange-200 bg-gray-100 flex items-center justify-center shadow-2xs">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-3xl font-bold text-orange-600">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <span
            title={roleLabel}
            className="w-7 h-7 rounded-full bg-white border border-gray-200 shadow-2xs flex items-center justify-center text-orange-600 absolute bottom-0.5 right-0.5"
          >
            <UserIcon className="w-3.5 h-3.5" />
          </span>
        </div>

        <h1 className="text-3xl font-bold text-orange-600 tracking-tight pt-1">
          {displayName}
        </h1>
        <p className="text-xs font-medium text-gray-500">{roleLabel}</p>
      </div>

      {/* Personal Information Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-5">
        <div className="flex items-center gap-2 text-orange-600 font-semibold text-base">
          <UserIcon className="w-4 h-4" />
          <h2>Personal Information</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8">
          <div className="flex items-start gap-3">
            <Mail className="w-4 h-4 text-orange-600 mt-1 shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Email</p>
              <p className="text-sm font-semibold text-gray-800 mt-0.5 break-all">
                {email}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="w-4 h-4 text-orange-600 mt-1 shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Phone</p>
              <p className="text-sm font-semibold text-gray-800 mt-0.5">
                {phone}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Home className="w-4 h-4 text-orange-600 mt-1 shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Address</p>
              <p className="text-sm font-semibold text-gray-800 mt-0.5 capitalize">
                {address}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 text-orange-600 mt-1 shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Joined On</p>
              <p className="text-sm font-semibold text-gray-800 mt-0.5">
                {joinedOn}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-5">
        <div className="flex items-center gap-2 text-orange-600 font-semibold text-base">
          <Award className="w-4 h-4" />
          <h2>Statistics</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8">
          <div>
            <p className="text-xs text-gray-400 font-medium">Auctions Won</p>
            <p className="text-sm font-bold text-gray-900 mt-1">
              {loading
                ? 'Loading...'
                : stats.auctionsWon !== null
                  ? stats.auctionsWon.toLocaleString('en-IN')
                  : 'Not available'}
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <IndianRupee className="w-4 h-4 text-orange-600 mt-1 shrink-0" />
            <div>
              <p className="text-xs text-gray-400 font-medium">Total Spent</p>
              <p className="text-sm font-bold text-gray-900 mt-0.5">
                {loading
                  ? 'Loading...'
                  : `₹${Number(stats.totalSpent || 0).toLocaleString('en-IN')}`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}