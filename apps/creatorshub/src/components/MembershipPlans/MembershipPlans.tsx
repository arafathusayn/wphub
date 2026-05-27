import MembershipPlanCard from './MembershipPlanCard'
import type { MembershipPlan } from './types'

export default function MembershipPlans({ items }: { items: MembershipPlan[] }) {
  return (
    <section className="w-full py-16 lg:py-24" style={{ backgroundColor: 'var(--color-base-100)' }}>
      <div className="mx-auto px-6 lg:px-8" style={{ maxWidth: '1280px' }}>

        <h2
          className="text-gray-900 text-[28px] lg:text-[52px] mb-3"
          style={{ fontWeight: 600 }}
        >
          Membership Plans
        </h2>
        <p
          className="text-gray-600 leading-relaxed mb-12"
          style={{ fontSize: '16px' }}
        >
          Choose the plan that fits your work style. All plans include access to our
          coworking space at Finlay Square, Nasirabad, Chattogram.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((plan, i) => {
            const isLast = i === items.length - 1
            return (
              <div
                key={plan.id}
                className={
                  isLast
                    ? 'md:col-span-2 md:w-[calc(50%-0.75rem)] md:mx-auto lg:col-span-1 lg:w-auto lg:mx-0'
                    : ''
                }
              >
                <MembershipPlanCard {...plan} />
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
