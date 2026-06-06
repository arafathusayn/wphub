function DropdownField({ placeholder }: { placeholder: string }) {
  return (
    <div className="flex items-center justify-between w-full border border-gray-500 rounded-lg px-4 py-3 bg-white cursor-pointer">
      <span className="text-gray-600" style={{ fontSize: "16px", fontWeight: 400 }}>
        {placeholder}
      </span>
      <svg
        width="14"
        height="14"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 ml-2"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M2 4L6 8L10 4"
          stroke="#6b7280"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function SearchCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-white rounded-2xl shadow-sm px-8 py-6 mx-auto w-full lg:h-[185px] ${className}`}
      style={{ maxWidth: "1152px" }}
    >
      <h2 className="text-gray-900 font-bold mb-5" style={{ fontSize: "24px" }}>
        Find your workspace
      </h2>

      {/* Stacked on mobile/tablet, side-by-side on lg */}
      <div className="flex flex-col lg:flex-row gap-3">
        <DropdownField placeholder="Location" />
        <DropdownField placeholder="Membership" />

        <button
          type="button"
          className="w-full lg:w-auto shrink-0 px-8 py-3 rounded-full transition-opacity hover:opacity-70 cursor-pointer"
          style={{
            border: "2px solid var(--color-primary)",
            color: "var(--color-primary)",
            backgroundColor: "transparent",
            fontSize: "16px",
            fontWeight: 500,
          }}
        >
          Find your space
        </button>
      </div>
    </div>
  );
}
