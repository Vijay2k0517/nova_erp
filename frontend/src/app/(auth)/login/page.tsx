"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@/lib/zodResolver";
import * as z from "zod";
import { useAuth } from "@/providers/AuthProvider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eye, EyeOff, Lock, Mail, Sparkles, AlertCircle } from "lucide-react";

// Form validation schema bindings
const loginSchema = z.object({
  email: z.string().min(1, "Email address is required").email("Please enter a valid email address"),
  password: z.string().min(6, "Password must contain at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setLoading(true);
    setApiError(null);
    try {
      await login(data.email, data.password);
    } catch (err: any) {
      setApiError(err.message || "Failed to log in. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-background">
      {/* 1. Left panel: Corporate illustrations branding */}
      <section className="hidden lg:flex lg:col-span-7 relative bg-slate-950 flex-col justify-between p-12 text-white overflow-hidden select-none">
        {/* Graphic grid shapes */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/30 via-slate-950 to-slate-950 opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30" />
        
        {/* Header Branding */}
        <div className="relative z-10 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white font-extrabold text-xl">
            N
          </div>
          <span className="font-bold text-lg tracking-wider text-white">NovaERP</span>
        </div>

        {/* Content Showcase */}
        <div className="relative z-10 my-auto text-left max-w-xl space-y-6">
          <div className="inline-flex gap-2 items-center p-2 rounded-full border border-primary/25 bg-primary/10 text-primary-foreground text-xs font-semibold select-none pr-4 w-fit">
            <Sparkles className="h-4.5 w-4.5 text-primary shrink-0" />
            <span>Phase 1 Enterprise Foundation Live</span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-tight text-white">
            One Platform.<br />Every Business Operation.
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            Consolidate your human resources directory, projects management boards, stock inventories SKUs, and financial cashflow reports inside an intelligent cloud-native ecosystem.
          </p>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-left text-xs text-slate-500 font-semibold select-none">
          <span>© 2026 NovaERP Inc. All rights reserved.</span>
        </div>
      </section>

      {/* 2. Right panel: Authentications Card */}
      <section className="col-span-1 lg:col-span-5 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md flex flex-col gap-6">
          {/* Form Header */}
          <div className="flex flex-col gap-2 text-left">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Welcome back</h2>
            <p className="text-sm text-muted-foreground leading-normal">
              Enter your enterprise credentials to access your workspace.
            </p>
          </div>

          {/* Social login placeholders */}
          <div className="grid grid-cols-2 gap-3">
            <button className="flex items-center justify-center gap-2 h-10 rounded-md border border-border bg-card hover:bg-muted text-sm font-semibold select-none cursor-pointer">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.87-2.6-2.87-4.53-5.84-4.53z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              Google
            </button>
            <button className="flex items-center justify-center gap-2 h-10 rounded-md border border-border bg-card hover:bg-muted text-sm font-semibold select-none cursor-pointer">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482C19.138 20.193 22 16.44 22 12.017 22 6.484 17.522 2 12 2z" />
              </svg>
              GitHub
            </button>
          </div>

          <div className="relative flex items-center justify-center select-none py-1">
            <span className="absolute inset-x-0 h-px bg-border" />
            <span className="relative z-10 px-3 bg-background text-xs font-semibold text-muted-foreground uppercase">
              Or continue with email
            </span>
          </div>

          {apiError && (
            <div className="flex gap-2.5 p-3 rounded-lg border border-danger/20 bg-danger/5 text-left text-xs text-danger leading-relaxed select-none align-middle font-medium">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <p>{apiError}</p>
            </div>
          )}

          {/* Core Credentials Input Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              {...register("email")}
              label="Enterprise Email"
              type="email"
              placeholder="name@novaerp.com"
              error={errors.email?.message}
            />

            <div className="relative">
              <Input
                {...register("password")}
                label="Security Password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                error={errors.password?.message}
              />
              <button
                type="button"
                className="absolute right-3 top-[32px] p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground border-0 bg-transparent cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between text-xs font-semibold select-none pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
                <input type="checkbox" className="rounded-sm border-border bg-input font-medium focus:ring-primary h-3.5 w-3.5" />
                Remember password
              </label>
              <button type="button" className="text-primary hover:underline hover:border-0 border-0 bg-transparent cursor-pointer">
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              className="w-full font-bold h-10 select-none"
              isLoading={loading}
            >
              Sign In
            </Button>
          </form>

          {/* Quick instructions credentials box */}
          <div className="p-4 rounded-lg border border-border bg-muted/40 text-left text-xs space-y-2 select-none">
            <span className="font-bold text-muted-foreground uppercase tracking-wider block mb-1">
              Seed Credentials CheatSheet:
            </span>
            <div className="grid grid-cols-2 gap-2 text-muted-foreground">
              <div>
                <strong>Admin:</strong><br />
                admin@novaerp.com / Admin_password_123!
              </div>
              <div>
                <strong>HR Manager:</strong><br />
                hr@novaerp.com / HR_password_123!
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
