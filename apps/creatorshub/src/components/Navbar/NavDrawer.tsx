import { ChevronDown, CloseIcon } from "./NavIcons";
import { MOBILE_NAV } from "./navData";

interface NavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NavDrawer({ isOpen, onClose }: NavDrawerProps) {
  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close menu backdrop"
        aria-hidden={!isOpen}
        disabled={!isOpen}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div
        className={`fixed top-0 right-0 z-50 h-full transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ backgroundColor: "var(--color-primary)", width: "75%", maxWidth: "320px" }}
      >
        {/* Close button */}
        <div className="flex justify-end p-5">
          <button
            type="button"
            className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center cursor-pointer"
            onClick={onClose}
            aria-label="Close menu"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex flex-col px-6 mt-4">
          {MOBILE_NAV.map((item, i) => (
            <a
              key={item.label}
              href={item.href}
              className={`flex items-center justify-between text-white font-semibold text-[18px] py-5 ${
                i < MOBILE_NAV.length - 1 ? "border-b border-white/20" : ""
              }`}
              style={{ fontFamily: "'Kantumruy Pro', sans-serif" }}
            >
              {item.label}
              {item.hasDropdown && <ChevronDown />}
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}
