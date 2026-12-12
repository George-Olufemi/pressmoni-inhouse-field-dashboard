"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

// components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// images
import logo from "@/assets/pressmoni-logo.png";

import { toast } from "@/components/ui/toast";

// api
import { forgotPassword, resetPassword } from "@/collection/auth";

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
    arrow: "M5 12h14M13 6l6 6-6 6",
    back: "M19 12H5M11 18l-6-6 6-6",
    check: "M20 6L9 17l-5-5",
  };
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-semibold">
      {label}
      {children}
    </label>
  );
}

type Step = "request" | "reset" | "done";

export default function ForgotPassword() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("request");

  // request step — email only
  const [email, setEmail] = useState("");

  // reset step — token + new password
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const forgotMutation = useMutation({
    mutationFn: forgotPassword,
    onSuccess: (res: any) => {
      toast.add({
        type: "success",
        description:
          res?.message ||
          "If an account exists with that email, a reset code has been sent.",
      });
      setStep("reset");
    },
    onError: (error: Error) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description:
          error.message || "Unable to send reset code. Please try again.",
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: resetPassword,
    onSuccess: (res: any) => {
      toast.add({
        type: "success",
        description: res?.message || "Password reset successful.",
      });
      setStep("done");
    },
    onError: (error: Error) => {
      toast.add({
        type: "error",
        title: "Reset failed",
        description:
          error.message || "Unable to reset password. Please try again.",
      });
    },
  });

  const handleRequest = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.add({
        type: "error",
        title: "Email required",
        description: "Enter the email associated with your account.",
      });
      return;
    }
    forgotMutation.mutate({ email: email.trim() });
  };

  const handleReset = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!token.trim() || !password) {
      toast.add({
        type: "error",
        title: "Missing fields",
        description: "Enter the reset code and your new password.",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast.add({
        type: "error",
        title: "Passwords don't match",
        description: "Make sure both passwords are identical.",
      });
      return;
    }

    resetMutation.mutate({ token: token.trim(), password });
  };

  const isPending = forgotMutation.isPending || resetMutation.isPending;

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2 max-lg:block">
      {/* Brand panel */}
      <section className="hidden flex-col bg-[linear-gradient(135deg,rgba(8,45,42,.9),rgba(11,53,49,.96)),url('https://images.unsplash.com/photo-1632923943917-a1dd60878fa4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=85&w=1600')] bg-cover bg-center p-12 text-white lg:flex">
        <Image height={100} width={100} alt="Pressmoni Logo" src={logo} />
        <div className="my-auto max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3 py-2 text-xs text-lime-300">
            <Icon name="shield" /> Secure workforce operations
          </span>
          <h1 className="mt-7 text-6xl font-bold leading-[1.08] tracking-[-.04em]">
            Every workday.
            <br />
            <span className="text-lime-300">Clearly managed.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-7 text-emerald-100/75">
            Field Officer Operations Portal (BOP) is a secure, cloud-based
            platform that empowers your workforce to manage attendance, people
            and workplace operations with ease.
          </p>
        </div>
        <div className="border-l-2 border-lime-300 pl-5 text-sm text-emerald-100">
          "Pressmoni BOP gives our people one reliable view of every workday."
          <span className="mt-2 block text-emerald-100/60">
            <b className="text-emerald-100">George Olufemi</b> · Product
            Experience Engineer
          </span>
        </div>
      </section>

      <section className="grid place-items-center p-6 max-lg:min-h-screen">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Image height={200} width={200} alt="Pressmoni Logo" src={logo} />
          </div>

          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Pressmoni Enterprise
          </p>

          {/* ---------- STEP 1: request code (email only) ---------- */}
          {step === "request" && (
            <form onSubmit={handleRequest}>
              <h2 className="mt-3 text-3xl font-bold">Forgot Password</h2>
              <p className="mt-2 text-sm text-slate-500">
                Enter the email associated with your account and we'll send you
                a reset code.
              </p>

              <div className="mt-8 space-y-5">
                <Field label="Work email">
                  <Input
                    type="email"
                    placeholder="work@pressmoni.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                    disabled={isPending}
                  />
                </Field>
              </div>

              <Button
                type="submit"
                className="mt-5 h-11 w-full gap-2"
                disabled={isPending}
              >
                {forgotMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Send reset code <Icon name="arrow" />
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => router.push("/")}
                className="mt-6 flex w-full items-center justify-center gap-2 text-xs font-semibold text-[var(--green)]"
              >
                <Icon name="back" /> Back to sign in
              </button>
            </form>
          )}

          {/* ---------- STEP 2: reset password (token + password) ---------- */}
          {step === "reset" && (
            <form onSubmit={handleReset}>
              <h2 className="mt-3 text-3xl font-bold">Reset Password</h2>
              <p className="mt-2 text-sm text-slate-500">
                Enter the code sent to <b>{email}</b> and choose a new password.
              </p>

              <div className="mt-8 space-y-5">
                <Field label="Reset code">
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter the code from your email"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    autoComplete="one-time-code"
                    required
                    disabled={isPending}
                  />
                </Field>

                <Field label="New password">
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your new password"
                      className="pr-14"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                      disabled={isPending}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      disabled={isPending}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--green)] disabled:opacity-50"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </Field>

                <Field label="Confirm password">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    disabled={isPending}
                  />
                </Field>
              </div>

              <Button
                type="submit"
                className="mt-5 h-11 w-full gap-2"
                disabled={isPending}
              >
                {resetMutation.isPending ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Reset password <Icon name="arrow" />
                  </>
                )}
              </Button>

              <div className="mt-5 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep("request")}
                  disabled={isPending}
                  className="flex items-center gap-1.5 font-semibold text-[var(--green)] disabled:opacity-50"
                >
                  <Icon name="back" /> Change email
                </button>
                <button
                  type="button"
                  onClick={() => forgotMutation.mutate({ email: email.trim() })}
                  disabled={isPending}
                  className="font-semibold text-[var(--green)] disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          {/* ---------- STEP 3: done ---------- */}
          {step === "done" && (
            <div>
              <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Icon name="check" />
              </div>
              <h2 className="mt-4 text-3xl font-bold">Password reset</h2>
              <p className="mt-2 text-sm text-slate-500">
                Your password has been updated successfully. You can now sign in
                with your new password.
              </p>

              <Button
                type="button"
                className="mt-8 h-11 w-full gap-2"
                onClick={() => router.push("/")}
              >
                Back to sign in <Icon name="arrow" />
              </Button>
            </div>
          )}

          <p className="mt-8 text-center text-xs text-slate-400">
            Protected by enterprise-grade security ·{" "}
            <a className="font-semibold text-[var(--green)]" href="#support">
              Contact support
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
