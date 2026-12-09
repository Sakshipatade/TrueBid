import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PlusCircle, AlertCircle, CheckCircle2, ImagePlus } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

const MAX_AUCTION_IMAGE_BYTES = 10 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function toIsoString(localDateTimeValue) {
  if (!localDateTimeValue) return ''
  const parsed = new Date(localDateTimeValue)
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString()
}

function formatApiError(err) {
  const status = err?.response?.status
  const detail = err?.response?.data?.detail

  let message = ''
  if (typeof detail === 'string') {
    message = detail
  } else if (Array.isArray(detail)) {
    message = detail
      .map((d) => {
        const loc = Array.isArray(d?.loc) ? d.loc.slice(1).join('.') : ''
        return loc ? `${loc}: ${d.msg}` : d?.msg || JSON.stringify(d)
      })
      .join(' | ')
  } else if (detail && typeof detail === 'object') {
    message = JSON.stringify(detail)
  } else {
    message = err?.message || 'Could not create auction.'
  }

  return status ? `(${status}) ${message}` : message
}

async function uploadAuctionImage(file) {
  if (!file) return null

  if (!ALLOWED_IMAGE_TYPES.has((file.type || '').toLowerCase())) {
    throw new Error('Only JPEG, PNG, and WEBP images are allowed.')
  }
  if (file.size > MAX_AUCTION_IMAGE_BYTES) {
    throw new Error('Image size exceeds the 10 MB limit.')
  }

  const formData = new FormData()
  formData.append('file', file)

  const res = await api.post('/uploads/auction-image', formData)
  return res.data?.url || null
}

export default function CreateAuction() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const isAuctioneer = (user?.role || '').toLowerCase() === 'auctioneer'

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [itemCondition, setItemCondition] = useState('new')
  const [startingPrice, setStartingPrice] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [imageFile, setImageFile] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    const numericPrice = Number(startingPrice)
    if (!numericPrice || numericPrice <= 0) {
      setError('Starting price must be greater than ₹0.')
      return
    }

    const startIso = toIsoString(startTime)
    const endIso = toIsoString(endTime)
    if (!startIso || !endIso) {
      setError('Please provide both a valid start time and end time.')
      return
    }
    if (new Date(endIso) <= new Date(startIso)) {
      setError('End time must be after start time.')
      return
    }

    setSubmitting(true)
    try {
      let uploadedImageUrl = null
      if (imageFile) {
        uploadedImageUrl = await uploadAuctionImage(imageFile)
      }

      const res = await api.post('/auctions/', {
        title: title.trim(),
        description: description.trim() || null,
        item_condition: itemCondition,
        starting_price: numericPrice,
        auction_start_time: startIso,
        auction_end_time: endIso,
        item_image: uploadedImageUrl,
      })

      const created = res.data?.auction || res.data
      const createdId = created?.auction_id ?? created?.id
      setMessage('Auction created successfully!')
      if (createdId) {
        navigate(`/auctions/${createdId}`)
      } else {
        navigate('/my-auctions')
      }
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-gray-200 p-8 animate-pulse h-80" />
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <PlusCircle className="w-8 h-8 text-orange-600 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Sign In to Create Auction</h1>
        <p className="text-sm text-gray-500">
          Log in with an auctioneer account to publish new listings.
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

  if (!isAuctioneer) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Auctioneer Access Required</h1>
        <p className="text-sm text-gray-500">
          Your current account role is{' '}
          <span className="font-semibold capitalize">{user?.role || 'bidder'}</span>.
          Switch to an auctioneer account to create auctions.
        </p>
        <Link
          to="/auctions"
          className="inline-block mt-2 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
        >
          Browse Auctions
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Auction</h1>
        <p className="text-sm text-gray-500">
          List an item with starting price, condition, and bidding window
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-2.5 rounded-xl bg-green-50 border border-green-200 p-4 text-sm text-green-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-2xs"
      >
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">
            Item Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sony Alpha A7 III Camera Body"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Condition *
            </label>
            <select
              value={itemCondition}
              onChange={(e) => setItemCondition(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
                <option value="new">New</option>
                <option value="used">Used</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Starting Price (₹) *
            </label>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={startingPrice}
              onChange={(e) => setStartingPrice(e.target.value)}
              placeholder="1000"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Start Time *
            </label>
            <input
              type="datetime-local"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              End Time *
            </label>
            <input
              type="datetime-local"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">
            Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include item specs, accessories, or pickup/shipping notes..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-gray-700">
            Item Image (JPEG, PNG, WEBP — Max 10 MB)
          </label>
          <label className="flex items-center gap-2.5 rounded-lg border border-dashed border-gray-300 px-4 py-3 text-xs text-gray-600 hover:border-orange-400 cursor-pointer">
            <ImagePlus className="w-4 h-4 text-orange-600 shrink-0" />
            <span className="truncate">
              {imageFile ? imageFile.name : 'Choose an image file...'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <Link
            to="/my-auctions"
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {submitting ? 'Publishing...' : 'Publish Auction'}
          </button>
        </div>
      </form>
    </div>
  )
}