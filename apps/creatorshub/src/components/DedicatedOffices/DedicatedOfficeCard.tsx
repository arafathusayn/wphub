import type { DedicatedOffice } from "./types";

export default function DedicatedOfficeCard({
  name,
  subtitle,
  shortTerm,
  longTerm,
  image,
}: DedicatedOffice) {
  return (
    <div className="shrink-0 bg-white rounded-2xl overflow-hidden flex flex-col w-[260px] h-110 lg:w-[370px] lg:h-[470px]">
      <img
        src={image}
        alt={name}
        className="w-full shrink-0 object-cover"
        style={{ height: "200px" }}
      />

      <div className="flex flex-col flex-1 p-5 pb-6">
        <h3 className="text-gray-900 mb-1 text-[20px] lg:text-[26px]" style={{ fontWeight: 600 }}>
          {name}
        </h3>
        <p className="text-gray-500 text-[13px] mb-4">{subtitle}</p>

        <div className="flex flex-col gap-3 mb-4 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-[13px]">Short Term</span>
            <span className="font-semibold text-[15px]" style={{ color: "var(--color-primary)" }}>
              {shortTerm}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-[13px]">Long Term</span>
            <span className="font-semibold text-[15px]" style={{ color: "var(--color-primary)" }}>
              {longTerm}
            </span>
          </div>
        </div>

        <a
          href="#enquire"
          className="mt-auto w-fit px-5 py-2.5 rounded-full text-white text-sm font-semibold transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--color-primary)" }}
        >
          Enquire
        </a>
      </div>
    </div>
  );
}
