import { Link } from 'react-router-dom'
import {
  Anchor,
  ShieldCheck,
  Sparkles,
  Users,
  Heart,
} from 'lucide-react'

const CORE_VALUES = [
  {
    title: 'Integrity',
    description:
      'We prioritize honesty and transparency in all our dealings, ensuring a fair and ethical auction experience for everyone.',
    Icon: ShieldCheck,
  },
  {
    title: 'Innovation',
    description:
      'We continually enhance our platform with modern technology and real-time bidding features to provide a seamless auction process.',
    Icon: Sparkles,
  },
  {
    title: 'Community',
    description:
      'We foster a vibrant community of buyers and sellers who share a passion for finding and offering distinct items.',
    Icon: Users,
  },
  {
    title: 'Customer Focus',
    description:
      'We are committed to clear workflows and helpful resources so users can navigate listings, watchlists, and bids with ease.',
    Icon: Heart,
  },
]

export default function About() {
  return (
    <div className="max-w-5xl mx-auto py-4 space-y-12">
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold text-orange-600 tracking-tight">
          About Us
        </h1>
        <p className="text-sm sm:text-base text-gray-500 max-w-2xl mx-auto leading-relaxed">
          Welcome to TrueBid, a real-time online auction platform built for
          transparent bidding and seamless item discovery. We connect buyers
          and sellers in a clear, structured marketplace with live bid updates
          and bidder leaderboards.
        </p>
      </div>

      {/* Our Mission */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-3">
          <div className="flex items-center gap-2 text-orange-600 font-bold text-lg">
            <Anchor className="w-5 h-5" />
            <h2>Our Mission</h2>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            At TrueBid, our mission is to make online auctions clear, fast, and
            trustworthy for every participant. We aim to give bidders live price
            visibility and watchlists while giving auctioneers a straightforward
            way to list items, track bids, and manage settlements.
          </p>
        </div>

        <div className="md:col-span-5">
          <div className="h-36 sm:h-40 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-orange-600 shadow-xs" />
        </div>
      </div>

      {/* Core Values */}
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 inline-block pb-2 border-b-2 border-orange-500">
            Core Values
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CORE_VALUES.map(({ title, description, Icon }) => (
            <div
              key={title}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs space-y-3"
            >
              <Icon className="w-5 h-5 text-orange-600" />
              <h3 className="text-base font-bold text-gray-900">{title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Our Story */}
      <div className="rounded-2xl bg-orange-50/80 border border-orange-100 p-6 sm:p-8 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <span className="w-1 h-5 rounded-full bg-orange-600 inline-block" />
          <h2 className="text-lg font-bold text-gray-900">Our Story</h2>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed pl-3.5">
          TrueBid was built to bring real-time auction tracking, clear bid
          rankings, and a clean user experience together in one place. Our team
          continues to refine the platform so buying and selling through live
          auctions feels intuitive and reliable.
        </p>
      </div>

      {/* Join Our Community */}
      <div className="text-center space-y-4 pt-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Join Our Community
        </h2>
        <p className="text-sm text-gray-500 max-w-xl mx-auto leading-relaxed">
          Whether you&apos;re looking to bid on live listings, save items to
          your watchlist, or host auctions, TrueBid gives you the tools to
          participate with confidence.
        </p>
        <div className="pt-1">
          <Link
            to="/auctions"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition"
          >
            Get Started
          </Link>
        </div>
      </div>

      {/* Closing Quote */}
      <div className="pt-6 border-t border-orange-100 text-center">
        <p className="text-sm font-semibold italic text-orange-600">
          &ldquo;Thank you for choosing TrueBid. We look forward to being a part
          of your auction journey!&rdquo;
        </p>
      </div>
    </div>
  )
}