import { useState } from "react";
import NavDesktop from "./NavDesktop";
import NavDrawer from "./NavDrawer";
import NavMobile from "./NavMobile";

export default function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <nav
        className="fixed top-0 z-50 w-full border-b border-gray-100"
        style={{ backgroundColor: "var(--color-neutral)" }}
      >
        <div
          className="mx-auto flex items-center px-6 lg:px-8 h-[70px] lg:h-[96px]"
          style={{ maxWidth: "1280px" }}
        >
          <NavDesktop />
          <NavMobile onOpenDrawer={() => setDrawerOpen(true)} />
        </div>
      </nav>

      <NavDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
