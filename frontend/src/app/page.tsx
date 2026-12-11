"use client";
import React from "react";
import Recipes from "@/components/layout/Recipes";
import LoginForm from "@/components/layout/LoginForm";
import { useAuthStore } from "@/store/authStore";

export default function Home() {
  const token = useAuthStore((state) => state.token);

  return (
    <div>
      <main>{token ? <Recipes /> : <LoginForm />}</main>
    </div>
  );
}
