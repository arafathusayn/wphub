import logo from "../../assets/logo/creatorshub (1).jpg";
import { HamburgerIcon } from "./NavIcons";

interface NavMobileProps {
  onOpenDrawer: () => void;
}

export default function NavMobile({ onOpenDrawer }: NavMobileProps) {
  return (
    <div className="flex lg:hidden items-center justify-between w-full">
      <a href="/">
        <img src={logo} alt="Creators Hub" width={120} height={25} className="block" />
      </a>

      <button
        type="button"
        className="text-[#1a1a1a] cursor-pointer"
        aria-label="Open menu"
        onClick={onOpenDrawer}
      >
        <HamburgerIcon />
      </button>
    </div>
  );
}
