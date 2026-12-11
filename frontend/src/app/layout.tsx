import { BRAND } from "@/config/brand";
import type { Metadata } from "next";
import "../styles/globals.css";
import ConditionalHeader from "@/components/layout/ConditionalHeader"; 
import { HeroUIProvider } from "@heroui/react";
import Providers from "@/providers/Providers"
import AuthInitializer from "@/components/AuthInitializer";

export const metadata: Metadata = {
  title: BRAND.name,
  description: BRAND.tagline,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <HeroUIProvider>
          <AuthInitializer />
          <ConditionalHeader />
          <Providers>
          {children}
          </Providers>
        </HeroUIProvider>
      </body>
    </html>
  );
}
