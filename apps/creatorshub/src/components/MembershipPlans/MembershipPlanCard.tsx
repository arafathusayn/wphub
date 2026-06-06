import type { MembershipPlan } from "./types";

export default function MembershipPlanCard({
  name,
  monthly,
  quarterly,
  features,
  highlighted,
  image,
}: MembershipPlan) {
  return (
    <div
      className="flex flex-col h-full bg-white rounded-2xl overflow-hidden"
      style={
        highlighted
          ? {
              border: "2px solid var(--color-primary)",
              boxShadow: "0 4px 24px rgba(26,79,181,0.12)",
            }
          : { border: "2px solid transparent" }
      }
    >
      {/* Image */}
      <div className="relative">
        <img src={image} alt={name} className="w-full object-cover" style={{ height: "200px" }} />
        {highlighted && (
          <span
            className="absolute top-4 left-4 px-3 py-1 rounded-full text-white text-xs font-semibold"
            style={{ backgroundColor: "var(--color-primary)" }}
          >
            Most Popular
          </span>
        )}
      </div>

      <div className="flex flex-col flex-1 p-6">
        {/* Plan name */}
        <h3 className="text-gray-900 text-[24px] mb-5" style={{ fontWeight: 600 }}>
          {name}
        </h3>

        {/* Pricing grid */}
        <div className="grid grid-cols-2 gap-4 mb-5 pb-5 border-b border-gray-100">
          <div>
            <p className="text-gray-500 text-[13px] mb-1">30 Days</p>
            <p className="font-bold text-[20px]" style={{ color: "var(--color-primary)" }}>
              {monthly.price}
            </p>
            <p className="text-gray-600 text-[13px] mt-1">{monthly.hours}</p>
          </div>
          <div>
            <p className="text-gray-500 text-[13px] mb-1">90 Days</p>
            <p className="font-bold text-[20px]" style={{ color: "var(--color-primary)" }}>
              {quarterly.price}
            </p>
            <p className="text-gray-600 text-[13px] mt-1">{quarterly.hours}</p>
          </div>
        </div>

        {/* Features */}
        <ul className="flex flex-col gap-2 mb-6">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-gray-700 text-[15px]">
              <span
                className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: "var(--color-primary)" }}
              />
              {f}
            </li>
          ))}
        </ul>

        {/* CTA */}
        <a
          href="#enquire"
          className="mt-auto w-full py-3 rounded-full font-semibold text-[15px] transition-opacity hover:opacity-90 block text-center"
          style={
            highlighted
              ? { backgroundColor: "var(--color-primary)", color: "#fff" }
              : {
                  border: "2px solid var(--color-primary)",
                  color: "var(--color-primary)",
                  backgroundColor: "transparent",
                }
          }
        >
          Enquire
        </a>
      </div>
    </div>
  );
}
