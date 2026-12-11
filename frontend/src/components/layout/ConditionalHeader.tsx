"use client";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import Header from "./Header";
const ConditionalHeader: React.FC = () => {
  const pathname = usePathname();
  const token = useAuthStore((state) => state.token);
  if(!token){
    return null;
  }
  if (pathname === "/login" || pathname === "/sign-up") {
    return null;
  }
  return <Header />;
};
export default ConditionalHeader;