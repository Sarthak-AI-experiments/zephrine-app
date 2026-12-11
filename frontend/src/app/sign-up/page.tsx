"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signupUser } from "@/lib/api/backend/signup";
import { Input } from "@/components/HeroUI/Input/Input";
import { Button } from "@/components/HeroUI/Button/Button";

export default function SignUp() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    repeatPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      const result = await signupUser(formData);
      console.log("Signup successful:", result);
      setSuccess(true);
      router.push("/login");
    } catch (err: any) {
      console.error("Signup error:", err);
      let errorMessage = "Signup failed";
      if (err.detail) {
        errorMessage = err.detail;
      } else if (err.message) {
        errorMessage = err.message;
      }
      setError(errorMessage);
    }
    setLoading(false);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-10">
        <h1 className="text-2xl font-medium mb-8 text-black mt-4">Create an account</h1>

        {error && <div className="mb-4 text-red-500">{error}</div>}
        {success && <div className="mb-4 text-green-500">Signup successful!</div>}

        <form onSubmit={handleSubmit} className="space-y-8">
          <Input
            label="Username"
            name="fullName"
            type="text"
            size="lg"
            placeholder="Enter your user name"
            value={formData.fullName}
            onChange={handleChange}
            className="
              w-full
              bg-gray-100
              rounded-md
              placeholder-gray-500
              
            "
          />

          <Input
            label="Email Address"
            name="email"
            size="lg"
            type="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            className="
              w-full
              bg-gray-100
              rounded-md
              placeholder-gray-500
              
            "
          />

          <Input
            label="Password"
            name="password"
            size="lg"
            type="password"
            placeholder="Enter Password"
            value={formData.password}
            onChange={handleChange}
            className="
              w-full
              bg-gray-100
              rounded-md
              placeholder-gray-500
              
            "
          />

          <Input
            label="Repeat Password"
            name="repeatPassword"
            type="password"
            size="lg"
            placeholder="Enter Password"
            value={formData.repeatPassword}
            onChange={handleChange}
            className="
              w-full
              bg-gray-100
              rounded-md
              placeholder-gray-500
            "
          />

          <div className="text-sm text-[#999999] mt-1 ">
            Password must contain:
            <div >
            • Minimum of 10 characters
            <br />• At least one upper case
            <br />• At least one special character
            </div>
          </div>

          <Button
            type="submit"
            color="secondary"
            size="lg"
            className="w-full py-4 mt-4"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>

        {/* <button
          type="button"
          className="
            w-full
            py-4
            mt-4
            border
            border-[#7828C8]
            text-[#7828C8]
            font-medium
            rounded-md
            hover:bg-purple-50
            transition
            duration-200
          "
        >
          Log in with SSO
        </button> */}

      
        <div className="text-center mt-4">
          <Button
            as={Link}
            href="/login"
            variant="light"
            color="secondary"
            className="text-sm font-medium"
          >
            Back to Login
          </Button>
        </div>
      </div>
    </div>
  );
}
