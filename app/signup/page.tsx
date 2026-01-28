"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSignup = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/login`,
      },
    });

    if (error) {
      setError(error.message);
    } else {
      setSuccess(`Confirmation link sent to your ${email}`);
      // Optional: clear form
      setEmail("");
      setPassword("");
    }

    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-md sm:p-8">
        <h1 className="mb-6 text-center text-2xl font-bold sm:text-3xl">
          Create Account
        </h1>

        <div className="space-y-4">
          <input
            className="w-full rounded border p-3 text-sm sm:text-base"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            className="w-full rounded border p-3 text-sm sm:text-base"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && (
            <p className="text-center text-sm text-red-500">{error}</p>
          )}

          {success && (
            <p className="text-center text-sm text-green-600">{success}</p>
          )}

          <button
            onClick={handleSignup}
            disabled={loading}
            className="w-full rounded bg-black p-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50 sm:text-base"
          >
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </div>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <button
            onClick={() => router.push("/login")}
            className="font-medium text-black underline"
          >
            Login
          </button>
        </p>
      </div>
    </div>
  );
}
