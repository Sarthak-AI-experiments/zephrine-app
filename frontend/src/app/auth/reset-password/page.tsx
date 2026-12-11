"use client";
import { API_URL } from "@/config/brand";
import React, { useState, useEffect, Suspense } from "react";
import { Input } from "@/components/HeroUI/Input/Input";
import { Button } from "@/components/HeroUI/Button/Button";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { showErrorToast, showSuccessToast } from "@/components/HeroUI/Toast";

function ResetPasswordLoading() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md p-6 text-center">
        <h1 className="text-xl font-semibold text-black mb-4">Loading...</h1>
        <p className="mb-6">Please wait while we load your reset password form.</p>
      </div>
    </div>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTokenValid, setIsTokenValid] = useState(true);

  useEffect(() => {
    const tokenFromUrl = searchParams.get("token");
    if (!tokenFromUrl) {
      setIsTokenValid(false);
      showErrorToast("Invalid or missing reset token");
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } else {
      setToken(tokenFromUrl);
    }
  }, [searchParams, router]);

  // Validate password against requirements
  // const validatePassword = (password: string): boolean => {
  //   let valid = true;
  //   const newErrors = { ...errors };
    
  //   // Check minimum length (10 characters)
  //   if (password.length < 10) {
  //     newErrors.password = "Password must be at least 10 characters long";
  //     valid = false;
  //   }
  //   // Check for uppercase
  //   else if (!/[A-Z]/.test(password)) {
  //     newErrors.password = "Password must contain at least one uppercase letter";
  //     valid = false;
  //   }
  //   // Check for special character
  //   else if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
  //     newErrors.password = "Password must contain at least one special character";
  //     valid = false;
  //   } else {
  //     delete newErrors.password;
  //   }
    
  //   setErrors(newErrors);
  //   return valid;
  // };

  // Validate that passwords match
  // const validatePasswordMatch = (): boolean => {
  //   let valid = true;
  //   const newErrors = { ...errors };
    
  //   if (newPassword !== confirmPassword) {
  //     newErrors.confirmPassword = "Passwords do not match";
  //     valid = false;
  //   } else {
  //     delete newErrors.confirmPassword;
  //   }
    
  //   setErrors(newErrors);
  //   return valid;
  // };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form inputs
    // const isPasswordValid = validatePassword(newPassword);
    // const isPasswordMatch = validatePasswordMatch();
    
    // if (!isPasswordValid || !isPasswordMatch) {
    //   return;
    // }
    
    setIsSubmitting(true);
    
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          token,
          new_password: newPassword,
          confirm_password: confirmPassword
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        showSuccessToast(data.message || "Password reset successful!");
        
        setTimeout(() => {
          router.push("/login");
        }, 3000);
      } else {
        showErrorToast(data.message || "Failed to reset password. Please try again.");
      }
    } catch (error) {
      console.error("Password reset error:", error);
      showErrorToast("An error occurred while resetting your password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isTokenValid) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="bg-white rounded-xl shadow-md w-full max-w-md p-6 text-center">
          <h1 className="text-xl font-semibold text-black mb-4">Invalid Reset Link</h1>
          <p className="mb-6">The password reset link is invalid or has expired.</p>
          <Link href="/login" className="text-[#9664D7] font-medium">
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md p-6">
        <h1 className="text-xl font-semibold text-black mb-6">
          Reset Password
        </h1>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <Input
              label="New Password"
              type="password"
              placeholder="Enter a new password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                // validatePassword(e.target.value);
              }}
              // isInvalid={!!errors.password}
              // errorMessage={errors.password}
            />
            <p className="mt-[0.5rem] text-xs text-gray-400">
              Cannot be previously used password
            </p>
          </div>

          <div className="mb-4">
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                // if (newPassword) validatePasswordMatch();
              }}
              // isInvalid={!!errors.confirmPassword}
              // errorMessage={errors.confirmPassword}
            />
          </div>

          <div className="mb-6 text-sm text-[#999999]">
            <p className="font-medium">Password must contain:</p>
            <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
              <li>Minimum of 10 characters</li>
              <li>At least one uppercase letter</li>
              <li>At least one special character</li>
            </ul>
          </div>

          <Button
            type="submit"
            className="
              w-full 
              bg-[#7828C8]
              text-white 
              font-semibold 
              py-3 
              rounded-md 
              hover:bg-purple-700 
              transition-colors
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
            disabled={isSubmitting}
          >
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </Button>
        </form>

        <div className="mt-4 text-center">
          <Link href="/login" className="text-sm text-[#9664D7]">
            Go back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordLoading />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
