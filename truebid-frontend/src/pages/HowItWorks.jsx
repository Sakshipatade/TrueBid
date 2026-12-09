import { Link } from 'react-router-dom'
import {
  UserPlus,
  Gavel,
  Mail,
  CircleDollarSign,
  FileCheck2,
  RotateCcw,
} from 'lucide-react'

const STEPS = [
  {
    number: '01',
    title: 'User Registration',
    description:
      'Users must register or log in to perform operations such as posting auctions, bidding on items, tracking watchlists, and submitting commission details.',
    Icon: UserPlus,
  },
  {
    number: '02',
    title: 'Role Selection',
    description:
      'Users can register as either a "Bidder" or "Auctioneer." Bidders can place bids on live items, while Auctioneers can create and manage auction listings.',
    Icon: Gavel,
  },
  {
    number: '03',
    title: 'Winning Bid Notification',
    description:
      'Once an auction closes, the highest bidder is recorded as the winner and receives payment instructions and the Auctioneer’s preferred payment details.',
    Icon: Mail,
  },
  {
    number: '04',
    title: 'Commission Payment',
    description:
      'When a winning bid is settled, the Auctioneer submits the platform commission payment according to TrueBid’s commission terms.',
    Icon: CircleDollarSign,
  },
  {
    number: '05',
    title: 'Proof of Payment',
    description:
      'Payment proof and transaction details can be submitted through the platform so commission records and settlement status stay transparent and verifiable.',
    Icon: FileCheck2,
  },
  {
    number: '06',
    title: 'Reposting Items',
    description:
      'If a winning bid is not completed or paid, the Auctioneer can list the item again in a new auction cycle.',
    Icon: RotateCcw,
  },
]

export default function HowItWorks() {
  return (
    <div className="max-w-5xl mx-auto py-4 space-y-10">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold text-orange-600 tracking-tight">
          How TrueBid Operates
        </h1>
        <p className="text-sm sm:text-base text-gray-500 max-w-xl mx-auto">
          A step-by-step guide to understanding our auction process and platform
          operations
        </p>
      </div>

      {/* 6-Step Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {STEPS.map(({ number, title, description, Icon }) => (
          <div
            key={number}
            className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs hover:border-orange-200 transition flex flex-col space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold text-gray-800">{number}</span>
            </div>

            <h2 className="text-lg font-bold text-gray-900">{title}</h2>

            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              {description}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="pt-2 flex justify-center">
        <Link
          to="/auctions"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          Get Started Now
        </Link>
      </div>
    </div>
  )
}