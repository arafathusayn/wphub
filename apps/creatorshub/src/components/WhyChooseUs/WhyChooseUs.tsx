import {
  Users,
  Wifi,
  Armchair,
  Star,
  SlidersHorizontal,
  Heart,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { WHY_ITEMS, type WhyItem } from './whyData'

const ICON_MAP: Record<string, LucideIcon> = {
  Users,
  Wifi,
  Armchair,
  Star,
  SlidersHorizontal,
  Heart,
}

function WhyCard({ icon, title, description }: WhyItem) {
  const Icon = ICON_MAP[icon]

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        {Icon && <Icon size={28} color="#e05a3a" strokeWidth={1.5} />}
        <h3
          className="text-gray-900 text-[20px] lg:text-[26px]"
          style={{ fontWeight: 600 }}
        >
          {title}
        </h3>
      </div>
      <p
        className="text-gray-700 leading-relaxed"
        style={{ fontSize: '16px', fontWeight: 400 }}
      >
        {description}
      </p>
    </div>
  )
}

export default function WhyChooseUs() {
  return (
    <section
      className="w-full py-16 lg:py-24"
      style={{ backgroundColor: 'var(--color-neutral)' }}
    >
      <div
        className="mx-auto px-6 lg:px-8"
        style={{ maxWidth: '1280px' }}
      >
        {/* Heading */}
        <h2
          className="text-center text-gray-900 mb-16 text-[28px] lg:text-[56px]"
          style={{ fontWeight: 600 }}
        >
          Why choose Creators Hub
        </h2>

        {/* Grid — 1 col mobile, 2 col tablet, 3 col large */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-16">
          {WHY_ITEMS.map((item) => (
            <WhyCard key={item.title} {...item} />
          ))}
        </div>
      </div>
    </section>
  )
}
