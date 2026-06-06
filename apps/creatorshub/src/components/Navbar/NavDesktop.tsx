import logo from "../../assets/logo/creatorshub (1).jpg";
import { ChevronDown } from "./NavIcons";
import { NAV_ITEMS, type NavItem } from "./navData";

function NavLink({ label, hasDropdown, href }: NavItem) {
  return (
    <a
      href={href}
      className="text-[#1a1a1a] text-[16px] font-normal relative group whitespace-nowrap"
      style={{ fontFamily: "'Kantumruy Pro', sans-serif" }}
    >
      {label}
      {hasDropdown && <ChevronDown />}
      <span className="absolute left-0 -bottom-1 w-0 h-[1.5px] bg-[#1a1a1a] transition-all duration-200 group-hover:w-full" />
    </a>
  );
}

export default function NavDesktop() {
  return (
    <div className="hidden lg:flex items-center justify-between w-full">
      <a href="/" className="shrink-0">
        <img src={logo} alt="Creators Hub" width={170} height={36} className="block" />
      </a>

      <div className="flex items-center gap-[43px]">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.label} {...item} />
        ))}
        <a
          href="#enquire"
          className="text-white text-[15px] font-semibold px-5 py-2.5 rounded-full whitespace-nowrap transition-opacity duration-200 hover:opacity-90"
          style={{ backgroundColor: "var(--color-info)" }}
        >
          Book a tour
        </a>
      </div>
    </div>
  );
}
