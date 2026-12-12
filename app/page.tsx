"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

// components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

// images
import logo from "@/assets/pressmoni-logo.png";

import { toast } from "@/components/ui/toast";

// api
import { login } from "@/collection/auth";
import { clearSession, saveSession } from "@/collection";
import { hasPortalAccess } from "@/lib/navigation";

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
    arrow: "M5 12h14M13 6l6 6-6 6",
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

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: login,
    onSuccess: (res) => {
      if (!hasPortalAccess(res.data.user.role)) {
        clearSession();
        toast.add({
          type: "error",
          title: "Access denied",
          description: "You are not authorized to access this portal.",
        });
        return;
      }

      saveSession(res.data.token, res.data.user);
      toast.add({
        type: "success",
        description: res.message || "Login successful",
      });
      router.push("/spaces");
    },
    onError: (error: Error) => {
      toast.add({
        type: "error",
        title: "Sign-in failed",
        description: error.message || "Unable to sign in. Please try again.",
      });
    },
  });

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.add({
        type: "error",
        title: "Missing credentials",
        description: "Enter both your email and password to continue.",
      });
      return;
    }
    mutate({ email: email.trim(), password });
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2 max-lg:block">
      {/* Brand panel */}
      <section className="hidden flex-col bg-[linear-gradient(135deg,rgba(8,45,42,.9),rgba(11,53,49,.96)),url('https://images.unsplash.com/photo-1632923943917-a1dd60878fa4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=85&w=1600')] bg-cover bg-center p-12 text-white lg:flex">
        <Image height={100} width={100} alt="Pressmoni Logo" src={logo} />
        <div className="my-auto max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3 py-2 text-xs text-lime-300">
            <Icon name="shield" /> Field Officer Operations Portal
          </span>
          <h1 className="mt-7 text-6xl font-bold leading-[1.08] tracking-[-.04em]">
            Every workday.
            <br />
            <span className="text-lime-300">Clearly managed.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-7 text-emerald-100/75">
            Field Officer Operations Portal (BOP) is a secure, cloud-based platform that empowers your workforce to manage attendance, people and workplace operations with ease.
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
        <form className="w-full max-w-sm" onSubmit={handleLogin}>
          <div className="mb-10 lg:hidden">
            <Image height={200} width={200} alt="Pressmoni Logo" src={logo} />
          </div>

          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Field Officer Operations Portal
          </p>
          <h2 className="mt-3 text-3xl font-bold">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-500">
            Sign in to your Pressmoni workspace.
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

            <Field label="Password">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className="pr-14"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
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
          </div>

          <div className="my-5 flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 font-normal">
              <Checkbox disabled={isPending} /> Keep me signed in
            </label>
            <span>
              <p
                onClick={() => {
                  router.push("/forgotpassword");
                }}
                className="font-bold  text-[var(--green)] cursor-pointer"
              >
                Forgot Password?
              </p>
            </span>
          </div>

          <Button
            type="submit"
            className="h-11 w-full gap-2"
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                Sign in securely <Icon name="arrow" />
              </>
            )}
          </Button>

          {/* <div className="relative mt-7 border-t border-[var(--line)] pt-6">
            <span className="absolute left-1/2 top-[-8px] -translate-x-1/2 bg-white px-2.5 text-[10px] text-[#89938f]">
              or continue with
            </span>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full text-sm font-medium"
            >
              <b className="mr-2 text-[#4285f4]">G</b> Google
            </Button>
          </div> */}

          <p className="mt-6 text-center text-xs text-slate-400">
            Protected by enterprise-grade security ·{" "}
            <a className="font-semibold text-[var(--green)]" href="#support">
              Contact support
            </a>
          </p>
        </form>
      </section>
    </div>
  );
}
