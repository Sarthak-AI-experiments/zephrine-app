import { API_URL } from "@/config/brand";
interface SignUpData {
  fullName: string;
  email: string;
  password: string;
  repeatPassword: string;
}

export async function signupUser({
  fullName,
  email,
  password,
  repeatPassword,
}: SignUpData) {
  const nameParts = fullName.trim().split(" ");
  const first_name = nameParts[0] || "";
  const last_name = nameParts[1] || "";

  const payload = {
    username: fullName, 
    email,
    password,
    confirm_password: repeatPassword,
    first_name,
    last_name,
  };

  const response = await fetch(`${API_URL}/api/v2/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw errorData;
  }
  return response.json();
}