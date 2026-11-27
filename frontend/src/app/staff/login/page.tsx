"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Shield } from "lucide-react";
import { toast } from "sonner";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { staffLogin } from "@/lib/api";

export default function StaffLoginPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !password) {
      setErrorMsg("Enter both your TA Code and Staff Password.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await staffLogin({ code: code.trim(), password });
      toast.success(`Signed in as TA: ${res.user.name}`);
      router.push("/lab-map");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Staff authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-center gap-3">
          <LabQueueLogo size={38} />
          <div>
            <span className="text-base font-extrabold tracking-tight text-white block leading-none">
              LabQueue Console
            </span>
            <span className="text-[11px] font-medium text-teal-400">
              Teaching Assistant &amp; Lab Staff Portal
            </span>
          </div>
        </div>

        <Card className="bg-zinc-900 border-zinc-800 text-zinc-50 shadow-2xl">
          <CardHeader>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-400 mb-1">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              Restricted Staff Access
            </div>
            <CardTitle className="text-white">TA Console Sign-In</CardTitle>
            <CardDescription className="text-zinc-400">
              Dedicated console for monitoring the 5x10 floor map, approving no-phone requests, triaging error clusters, and printing QR stickers.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="staff-code" className="text-zinc-200">
                  TA Code
                </Label>
                <Input
                  id="staff-code"
                  type="text"
                  autoComplete="username"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  placeholder="e.g. TA-01"
                  className="bg-zinc-950 border-zinc-700 text-white placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff-password" className="text-zinc-200">
                  Staff Password
                </Label>
                <Input
                  id="staff-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="bg-zinc-950 border-zinc-700 text-white placeholder:text-zinc-500"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2.5 text-xs text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              <Button type="submit" variant="teal" size="lg" disabled={submitting} className="w-full">
                <Lock className="w-4 h-4" aria-hidden="true" />
                {submitting ? "Verifying..." : "Enter TA Console"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-zinc-400">
          Student participant?{" "}
          <Link
            href="/pc/B4"
            className="text-teal-400 hover:text-teal-300 font-semibold underline underline-offset-2"
          >
            Open Student Lab PC Pairing
          </Link>
        </p>
      </div>
    </main>
  );
}
