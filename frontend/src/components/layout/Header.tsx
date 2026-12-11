"use client";
import { BRAND } from "@/config/brand";

import Image from "next/image";
import { useState } from "react";
import AccountMenu from "./AccountMenu";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="p-[2.188rem] bg-white flex justify-between items-center shadow-md w-full relative">
      <div className="flex items-center">
        <Image src={BRAND.logo} alt={BRAND.name} width={80} height={20} />
      </div>
      <nav className="flex gap-6 items-center">
        <div
          className="w-6 h-6 cursor-pointer relative"
        >
          <Image
            src="/images/header/Settings.svg"
            alt="Settings"
            width={24}
            height={24}
          />
        </div>
        <button className="border border-[#EBEAED] text-[#1E0E62] px-4 py-2 rounded-full hover:bg-gray-100 transition-all">
          Upgrade
        </button>
        <div className="w-8 h-8 rounded-full overflow-hidden cursor-pointer ">
          <Image
            src="/images/header/User Circle.svg"
            alt="User Profile"
            width={32}
            height={32}
            onClick={() => setIsMenuOpen((prev) => !prev)}

          />
        </div>
      </nav>
      {isMenuOpen && (
        <AccountMenu onClose={() => setIsMenuOpen(false)} />
      )}
    </header>
  );
};
export default Header;