import { Link } from 'react-router-dom'
import { Clock, Gavel } from 'lucide-react'
import { resolveAssetUrl } from '../api/client'

export function normalizeStatus(rawStatus, auction = null, nowMs = Date.now()) {
  const lowered = String(rawStatus || '').toLowerCase()

  if (['closed', 'ended', 'completed', 'cancelled', 'canceled'].includes(lowered)) {
    return 'closed'
  }

  if (auction) {
    const startMs = auction.auction_start_time
      ? new Date(auction.auction_start_time).getTime()
      : null
    const endMs = auction.auction_end_time
      ? new Date(auction.auction_end_time).getTime()
      : null

    if (endMs && !Number.isNaN(endMs) && nowMs >= endMs) {
      return 'closed'
    }
    if (startMs && !Number.isNaN(startMs) && nowMs < startMs) {
      return 'upcoming'
    }
  }

  return lowered === 'active' || !lowered ? 'active' : lowered
}

export default function AuctionCard({ auction }) {
  const auctionId = auction?.auction_id
  if (!auctionId) return null

  const status = normalizeStatus(auction.status, auction)
  const isActive = status === 'active'
  const price = auction.current_price ?? auction.starting_price ?? 0
  const bidCount = auction.bid_count ?? auction.bids?.length ?? 0
  const imageUrl = resolveAssetUrl(
    auction.item_image ||
      auction.image_url ||
      auction.image ||
      auction.photo_url ||
      ''
  )

  return (
    <Link
      to={`/auctions/${auctionId}`}
      className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-orange-300 hover:shadow-sm transition flex flex-col"
    >
      <div className="aspect-4/3 bg-gray-100 overflow-hidden relative">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={auction.title || 'Auction item'}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-200"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <Gavel className="w-8 h-8" />
          </div>
        )}

        <span
          className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
            isActive
              ? 'bg-green-100 text-green-800'
              : status === 'upcoming'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-gray-200 text-gray-700'
          }`}
        >
          {status}
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-orange-600 transition">
            {auction.title}
          </h3>
          {auction.description && (
            <p className="text-xs text-gray-500 line-clamp-2 mt-1">
              {auction.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-sm">
          <div>
            <p className="text-[11px] text-gray-400">Current Bid</p>
            <p className="font-bold text-gray-900">
              ₹{Number(price).toLocaleString('en-IN')}
            </p>
          </div>

          <div className="text-right text-xs text-gray-500 space-y-0.5">
            <p className="font-medium text-gray-700">{bidCount} bids</p>
            {auction.auction_end_time && (
              <p className="flex items-center justify-end gap-1">
                <Clock className="w-3 h-3" />
                {new Date(auction.auction_end_time).toLocaleDateString('en-IN')}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}