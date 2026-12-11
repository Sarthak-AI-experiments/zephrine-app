"use client";
import { API_URL } from "@/config/brand";
import React, { useState, FormEvent } from "react";
// import { useRouter } from "next/navigation";
import { Input } from "@/components/HeroUI/Input/Input";
import { Button } from "@/components/HeroUI/Button/Button";
import { showErrorToast, showSuccessToast } from "../HeroUI/Toast";

interface ForgotPasswordFormProps {
  onBackToLogin?: () => void;
}
const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({ onBackToLogin }) => {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getEmailError = (value: string): string => {
    if (!value) return "Email address is required";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return "Please enter a valid email address";
    return "";
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEmail = e.target.value;
    setEmail(newEmail);
    if (touchedEmail) {
      const err = getEmailError(newEmail);
      setEmailError(err);
    }
  };

  const handleEmailBlur = () => {
    setTouchedEmail(true);
    setEmailError(getEmailError(email));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouchedEmail(true);
    const err = getEmailError(email);
    setEmailError(err);
    if (err) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({ email }),
        }
      );
      const data = await response.json();
      showSuccessToast(
        "Success!",
        data.message ||
          "If the email exists, a password reset link will be sent"
      );
      setEmail("");
      setTouchedEmail(false);
      setEmailError("");
      if (onBackToLogin) {
        setTimeout(() => onBackToLogin(), 2000);
      }
    } catch (error) {
      showErrorToast(
        "Error",
        "Failed to process your request. Please try again later."
      );
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] px-4">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md py-8 px-6 sm:px-10">
        <h3 className="text-lg font-semibold text-black mb-[2.215rem]">
          Forgot Password
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="mt-[1.5rem]">
            <Input
              label="Email"
              type="text"
              id="email"
              name="email"
              size="lg"
              placeholder="Enter your registered email address"
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              isInvalid={touchedEmail && !!emailError}
              errorMessage={emailError}
            />
          </div>
          <Button
            type="submit"
            color="secondary"
            variant="solid"
            size="lg"
            className="
              w-full 
              py-4
              hover:bg-purple-700 
              font-semibold 
              
              duration-150
              mt-[2.1rem]
            "
            disabled={isSubmitting}
          >
            {isSubmitting ? "Sending..." : "Request a reset link"}
          </Button>
        </form>
        <div className="mt-[2.1rem] text-center">
          <Button
            onPress={onBackToLogin}
            variant="light"
            color="secondary"
            className="text-sm font-medium text-[#9664D7]"
          >
            Back to login
          </Button>
        </div>
      </div>
    </div>
  );
};
export default ForgotPasswordForm;