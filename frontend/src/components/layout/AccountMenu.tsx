"use client";

import Image from "next/image";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
interface AccountMenuProps {
  onClose: () => void;
}

const AccountMenu: React.FC<AccountMenuProps> = ({ onClose }) => {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleScroll = () => {
      onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);  // :contentReference[oaicite:0]{index=0}
    window.addEventListener("scroll", handleScroll);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [onClose]);

  const handleSignOut = () => {
    logout();
    onClose();
    router.push("/login");
  };

  if (!user) {
    return <div>Unknown User</div>;
  }
  return (
    <div
      ref={menuRef}  
      className="
        absolute 
        top-[5.5rem] 
        right-[2rem] 
        w-[16rem] 
        bg-white 
        rounded-xl 
        shadow-lg 
        border border-gray-200 
        z-50
      "
    >
      <div className="flex flex-col items-center justify-center px-6 py-4 border-b">
        <div className="w-12 h-12 rounded-full flex items-center justify-center">
          <Image
            src="/images/header/User Circle.svg"
            alt="User Avatar"
            width={40}
            height={40}
          />
        </div>
        <h2 className="mt-2 text-base font-semibold text-gray-800">
          {user.username}
        </h2>
        <p className="text-sm text-gray-500">{user.email}</p>
      </div>

      <div className="flex flex-col text-sm text-gray-700">
        {["Account Settings","Billing and plans","Privacy Policy","Terms and Conditions","Contact Us"].map(label => (
          <button key={label} className="text-left px-6 py-3 hover:bg-gray-50">
            {label}
          </button>
        ))}
      </div>
      <div className="border-t border-gray-200">
        <button
          className="text-left px-6 py-3 text-red-700 hover:bg-gray-50 w-full"
          onClick={handleSignOut}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
};
export default AccountMenu;