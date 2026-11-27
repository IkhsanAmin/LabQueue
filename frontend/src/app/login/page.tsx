"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Layers, Lightbulb, QrCode, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { studentLogin } from "@/lib/api";

export default function StudentLoginPage() {
  const router = useRouter();
  const [nim, setNim] = useState("");
  const [name, setName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNim = nim.trim();
    if (!cleanNim) {
      setErrorMsg("Please enter your Student ID (NIM) first.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await studentLogin({
        nim: cleanNim,
        name: name.trim() || undefined,
      });
      toast.success(`Welcome, ${res.user.name}`);
      router.push("/workspace");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to sign in to the lab session.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-50 grid grid-cols-1 lg:grid-cols-12">
      <section className="lg:col-span-6 bg-zinc-100/80 border-b lg:border-b-0 lg:border-r border-zinc-200/80 p-6 sm:p-10 lg:p-14 flex flex-col justify-between gap-8">
        <div className="flex items-center gap-3">
          <LabQueueLogo size={36} />
          <div>
            <span className="text-base font-extrabold tracking-tight text-zinc-950 block leading-none">
              LabQueue
            </span>
            <span className="text-[11px] font-medium text-zinc-600">Student Lab Portal</span>
          </div>
        </div>

        <div className="space-y-6 max-w-lg">
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 leading-tight">
              Faster lab debugging with zero queue bottlenecks.
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Bind your desk via QR, get a 60-second Socratic Hint without spoiled answers, and track TA arrival live on the lab floor map.
            </p>
          </div>

          <SpotlightCard className="p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-950">1. QR Desk Check-In</p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Scan your desk QR sticker so your seat turns Green (Active PC) on the TA floor map.
                </p>
              </div>
            </div>

            <Separator />

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                <Lightbulb className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-950">2. 60s Socratic Hint AI</p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Paste your error log to receive 1 logical guiding question within a strict 4s SLA.
                </p>
              </div>
            </div>

            <Separator />

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-950">3. Spatial-Semantic Clustering</p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Similar errors on nearby desks are automatically grouped so TAs help the whole cluster at once.
                </p>
              </div>
            </div>
          </SpotlightCard>
        </div>

        <p className="text-xs text-zinc-600">
          Programming Laboratory · Student Practicum Access
        </p>
      </section>

      <section className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Student Sign-In</CardTitle>
              <CardDescription>
                Enter your Student ID (NIM) to access your bound lab workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="student-nim">Student ID (NIM)</Label>
                  <Input
                    id="student-nim"
                    type="text"
                    autoComplete="username"
                    value={nim}
                    onChange={e => setNim(e.target.value)}
                    placeholder="e.g. 24.12.019"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="student-name">Full Name (optional for existing accounts)</Label>
                  <Input
                    id="student-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                  />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800"
                  >
                    {errorMsg}
                  </div>
                )}

                <Button type="submit" size="lg" disabled={submitting} className="w-full">
                  {submitting ? "Signing in..." : "Open Workspace"}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs">
            <span className="text-zinc-600 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-zinc-700" aria-hidden="true" />
              Teaching Assistant or Lab Staff?
            </span>
            <Link
              href="/staff/login"
              className="font-semibold text-teal-800 hover:text-teal-950 underline underline-offset-2"
            >
              Open Staff Console
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
