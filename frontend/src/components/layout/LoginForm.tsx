"use client";
import { BRAND } from "@/config/brand";

import React, { useState, FormEvent, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Input } from "@/components/HeroUI/Input/Input";
import { Button } from "@/components/HeroUI/Button/Button";
import { initAuthService, setupTokenRefreshTimer } from "@/services/authService";
import ForgotPasswordForm from "./ForgotPasswordForm";
import { googleLogin } from "@/lib/api/backend/auth";

const LoginForm: React.FC = () => {
  const login = useAuthStore((state) => state.login);
  const [email , setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const router = useRouter();
  
  useEffect(() => {
    initAuthService();
  }, []);
  
  const validateEmail = (value: string) => {
    if (!value) return "Email address is required";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return "Please enter a valid email address";
    return "";
  };
  
  const validatePassword = (value: string) => {
    if (!value) return "Password is required";
    if (value.length < 6) return "Password must be at least 6 characters";
    return "";
  };
  
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (touchedEmail) {
      setEmailError(validateEmail(e.target.value));
    }
  };
  
  const handleEmailBlur = () => {
    setTouchedEmail(true);
    setEmailError(validateEmail(email));    
  };
  
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (touchedPassword) {
      setPasswordError(validatePassword(e.target.value));
    }
  };
  
  const handlePasswordBlur = () => {
    setTouchedPassword(true);
    setPasswordError(validatePassword(password));  
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouchedEmail(true);
    setTouchedPassword(true);
    const emailErr = validateEmail(email);
    const pwdErr   = validatePassword(password);
    setEmailError(emailErr);
    setPasswordError(pwdErr);
    if (emailErr || pwdErr) return;
    try {
      await login(email, password);
      setupTokenRefreshTimer();
      router.push("/recipes");
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (showForgotPassword) {
    return <ForgotPasswordForm onBackToLogin={() => setShowForgotPassword(false)} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] px-4">
      <div className="bg-white rounded-xl shadow-md w-full max-w-md py-8 px-6 sm:px-10">
        <h3 className="text-lg font-semibold mb-[2.215rem] text-black">Log in</h3>
        <Button
          type="button"
          onPress={() => {
            googleLogin()}}
          variant="bordered"
          color="default"
          size="lg"
          className="w-full flex items-center justify-center gap-2 py-4 mb-6"
        >
          <Image
            src="/images/login/Google.svg"
            alt="Google Logo"
            width={20}
            height={20}
          />
          Sign in with Google
        </Button>
        <div className="flex items-center justify-center mt-[2.6rem]">
          <div className="border-t border-gray-200 flex-grow mr-3"></div>
          <span className="text-gray-400 font-medium">OR</span>
          <div className="border-t border-gray-200 flex-grow ml-3"></div>
        </div>
        {error && (
          <div className="mb-4 text-red-500 text-center text-sm">{error}</div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="mt-[2.6rem]">
            <Input
              label="Email Address"
              type="text"
              size="lg"
              placeholder="Enter your email"
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}            
              isInvalid={!!emailError}
              errorMessage={emailError}
            />
          </div>
          <div className="mb-4 mt-[2.6rem]">
            <Input
              label="Password"
              type="password"
              size="lg"
              placeholder="Enter Password"
              value={password}
              onChange={handlePasswordChange}
              onBlur={handlePasswordBlur}         
              isInvalid={!!passwordError}
              errorMessage={passwordError}
            />
          </div>
          <Button
            type="submit"
            color="secondary"
            size="lg"
            className="w-full py-4 mt-[2.1rem]"
          >
            Log in
          </Button>
        </form>
        <div className="mt-[2.1rem] flex justify-center">
        <p className="text-sm text-black mt-[0.7rem] mr-[0.1rem]">
        New to {BRAND.name}? </p>
          <Button
            onPress={() => router.push("/sign-up")}
            variant="light"
            color="secondary"
            className="text-sm font-medium"
          >
            Create an account
          </Button>
        </div>
        <div className="mt-[2.1rem] text-center">
          <Button
            onPress={() => setShowForgotPassword(true)}
            variant="light"
            color="secondary"
            className="text-sm font-medium"
          >
            Forgot your password?
          </Button>
        </div>
        <p className="text-xs text-gray-500 text-center mt-[2.1rem]">
          By signing up, you agree to {BRAND.name}{" "}
          <a href={BRAND.termsUrl} className="text-[#7828C8]">Terms</a> and{" "}
          <a href={BRAND.privacyUrl} className="text-[#7828C8]">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
};
export default LoginForm;