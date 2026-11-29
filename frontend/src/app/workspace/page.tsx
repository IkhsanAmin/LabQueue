"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Layers,
  Lightbulb,
  LogOut,
  MapPin,
  Navigation,
  QrCode,
  RefreshCw,
  Send,
  Server,
  Unlink,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { BlurText } from "@/components/reactbits/BlurText";
import { CountUp } from "@/components/reactbits/CountUp";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchStudentMe,
  getStudentToken,
  joinQueue,
  markSelfResolved,
  setStudentToken,
  submitStudentTicket,
  unbindDesk,
} from "@/lib/api";
import { useLabRealtime } from "@/lib/echo";
import type { LabUser, TicketItem } from "@/lib/types";

export default function StudentWorkspacePage() {
  const router = useRouter();
  const [user, setUser] = useState<LabUser | null>(null);
  const [activeTicket, setActiveTicket] = useState<TicketItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [unbinding, setUnbinding] = useState(false);

  // Composer state
  const [selectedModule, setSelectedModule] = useState("PHP/SQL");
  const [errorLog, setErrorLog] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const syncStudentSession = useCallback(() => {
    void (async () => {
      try {
        if (!getStudentToken()) return;
        const me = await fetchStudentMe();
        setUser(prevUser => {
          if (prevUser && !prevUser.desk_code && me.user.desk_code) {
            toast.success(`Desk ${me.user.desk_code} bound via QR check-in`);
          }
          return me.user;
        });
        setActiveTicket(prevTicket => {
          if (
            prevTicket &&
            prevTicket.status === "queued" &&
            me.active_ticket?.status === "claimed"
          ) {
            toast.info(
              `TA ${me.active_ticket.claimed_by_name || "Lab"} is heading to Desk ${me.active_ticket.desk_code}`
            );
          }
          if (
            prevTicket &&
            ["queued", "claimed", "hinting"].includes(prevTicket.status) &&
            !me.active_ticket
          ) {
            toast.success("Ticket resolved. Your seat returned to Active PC (Green).");
          }
          return me.active_ticket;
        });
        if (me.active_ticket?.status === "hinting") {
          setSecondsLeft(me.active_ticket.hint_seconds_left);
        }
      } catch {
        // Ignore transient background refresh errors
      }
    })();
  }, []);

  const wsConnected = useLabRealtime(syncStudentSession);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = getStudentToken();
        if (!token) {
          router.replace("/pc/B4");
          return;
        }
        const me = await fetchStudentMe();
        if (!active) return;
        setUser(me.user);
        setActiveTicket(me.active_ticket);
        if (me.active_ticket?.status === "hinting") {
          setSecondsLeft(me.active_ticket.hint_seconds_left);
        }
      } catch {
        setStudentToken(null);
        if (active) router.replace("/pc/B4");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!activeTicket || activeTicket.status !== "hinting") return;
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTicket, secondsLeft]);

  const handleLogout = () => {
    const desk = user?.desk_code || "B4";
    setStudentToken(null);
    router.replace(`/pc/${desk}`);
  };

  const handleUnbind = async () => {
    const prevDesk = user?.desk_code || "B4";
    setUnbinding(true);
    try {
      await unbindDesk();
      setStudentToken(null);
      toast.info(`Desk ${prevDesk} released.`);
      router.replace(`/pc/${prevDesk}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to release desk.");
    } finally {
      setUnbinding(false);
    }
  };

  const handleSubmitError = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!errorLog.trim()) {
      toast.error("Paste a compiler or terminal error log first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitStudentTicket({
        module: selectedModule,
        error_log: errorLog,
      });
      setActiveTicket(res.ticket);
      if (res.timed_out) {
        toast.warning("Gemini exceeded the 4s SLA. Ticket bypassed hint and entered TA queue.");
      } else {
        setSecondsLeft(res.ticket.hint_seconds_left || 60);
        toast.info("60-second Socratic Hint is ready.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelfResolved = async () => {
    if (!activeTicket) return;
    setSubmitting(true);
    try {
      await markSelfResolved(activeTicket.id);
      setActiveTicket(null);
      setErrorLog("");
      setSecondsLeft(0);
      toast.success("Marked as Self-Resolved. Seat returned to Green (Active PC).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update ticket status.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinQueue = async () => {
    if (!activeTicket) return;
    setSubmitting(true);
    try {
      const res = await joinQueue(activeTicket.id);
      setActiveTicket(res.ticket);
      setSecondsLeft(0);
      toast.success(
        res.ticket.cluster_label
          ? `Joined TA queue and auto-merged into ${res.ticket.cluster_label}`
          : "Ticket added to the active TA queue"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to join queue yet.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
        <p className="text-xs font-medium text-zinc-600">Loading student lab workspace...</p>
      </main>
    );
  }

  const lineCount = errorLog ? errorLog.split("\n").length : 0;
  const currentStep = !user.desk_code
    ? 1
    : !activeTicket
      ? 2
      : activeTicket.status === "hinting"
        ? 3
        : 4;

  const progressDash = 2 * Math.PI * 20;
  const dashOffset = progressDash * (1 - secondsLeft / 60);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-950">
      {/* Strictly Student-Scoped Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-white/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LabQueueLogo size={30} />
            <span className="text-sm font-extrabold tracking-tight text-zinc-950">LabQueue</span>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-[11px] font-semibold text-zinc-700">
              <WifiOff className="w-3 h-3 text-teal-700" aria-hidden="true" />
              Intranet LAN
            </span>
            <Badge variant={wsConnected ? "resolved" : "secondary"} className="hidden sm:inline-flex">
              <span
                className={`w-1.5 h-1.5 rounded-full ${wsConnected ? "bg-teal-600" : "bg-zinc-400"}`}
              />
              {wsConnected ? "Reverb Live" : "Connecting"}
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-zinc-950 leading-tight">{user.name}</p>
              <p className="text-[11px] font-mono text-zinc-600">ID {user.identifier}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Rail: Active PC Desk Status & Stepper */}
        <aside className="lg:col-span-4 space-y-4">
          <SpotlightCard className="p-5 space-y-4 border-emerald-300/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Lab PC Status
              </span>
              {user.desk_code ? (
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[11px] font-bold">
                  Active PC
                </span>
              ) : (
                <Badge variant="hinting">Awaiting QR</Badge>
              )}
            </div>

            {user.desk_code ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="h-14 w-16 rounded-xl bg-zinc-950 text-white font-mono text-xl font-extrabold flex items-center justify-center border-b-4 border-emerald-400 shrink-0">
                    {user.desk_code}
                  </div>
                  <div>
                    <h1 className="text-base font-extrabold text-zinc-950 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      Desk {user.desk_code}
                    </h1>
                    <p className="text-xs text-zinc-600">
                      Row {user.desk_row}, Col {user.desk_col} · Lab 1
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 leading-relaxed">
                  Seat {user.desk_code} is Green (Active PC) on the TA floor map. Continue your lab session directly on this PC.
                </p>

                {!activeTicket && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={unbinding}
                    onClick={() => void handleUnbind()}
                    className="w-full"
                  >
                    <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
                    Release Desk &amp; Return to QR
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <h1 className="text-base font-extrabold text-zinc-950">Bind Your Desk via QR</h1>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Open the Lab PC Pairing screen to scan your desk QR or submit a no-phone approval request to a TA.
                </p>
                <Button asChild size="sm" className="w-full">
                  <Link href="/pc/B4">
                    <QrCode className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                    Open Lab PC Pairing (/pc/B4)
                  </Link>
                </Button>
              </div>
            )}
          </SpotlightCard>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">4-Stage MVP Flow</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {[
                { step: 1, title: "QR Desk Check-In", desc: "Seat binds & turns Green." },
                { step: 2, title: "Submit Error Log", desc: "Pick module & paste trace." },
                { step: 3, title: "60s Socratic Hint", desc: "Seat turns Yellow while reflecting." },
                { step: 4, title: "Queue & Clustering", desc: "Red/Purple then Blue when claimed." },
              ].map(item => {
                const done = currentStep > item.step;
                const active = currentStep === item.step;
                return (
                  <div key={item.step} className="flex items-start gap-2.5">
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        done
                          ? "bg-teal-700 text-white"
                          : active
                            ? "bg-zinc-950 text-white"
                            : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {item.step}
                    </span>
                    <div>
                      <p className={`font-semibold ${active || done ? "text-zinc-950" : "text-zinc-600"}`}>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-zinc-600">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </aside>

        {/* Right Primary Workbench */}
        <section className="lg:col-span-8 min-w-0">
          {!activeTicket ? (
            <Card>
              <CardHeader>
                <CardTitle>Ask Socratic Hint or Join Queue</CardTitle>
                <CardDescription>
                  Select your lab module and paste your compiler or terminal error. Gemini 3.5 Flash Lite returns 1 guiding question within a strict 4s SLA before opening the TA queue.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitError} className="space-y-5">
                  <div className="space-y-2">
                    <Label>Lab Module</Label>
                    <Tabs value={selectedModule} onValueChange={setSelectedModule}>
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="C++" className="gap-1.5">
                          <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                          C++
                        </TabsTrigger>
                        <TabsTrigger value="PHP/SQL" className="gap-1.5">
                          <Database className="w-3.5 h-3.5" aria-hidden="true" />
                          PHP / SQL
                        </TabsTrigger>
                        <TabsTrigger value="Linux" className="gap-1.5">
                          <Server className="w-3.5 h-3.5" aria-hidden="true" />
                          Linux
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="student-error-log">Compiler or Terminal Error Log</Label>
                      <span className="text-[11px] font-mono text-zinc-600">{lineCount} lines</span>
                    </div>
                    <Textarea
                      id="student-error-log"
                      rows={8}
                      value={errorLog}
                      onChange={e => setErrorLog(e.target.value)}
                      placeholder="Paste full error output with line numbers from VS Code or terminal..."
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-zinc-600">
                      {user.desk_code
                        ? `Ticket will be linked to Desk ${user.desk_code}.`
                        : "Bind your desk first on the left panel."}
                    </p>
                    <Button type="submit" size="lg" disabled={submitting || !user.desk_code}>
                      {submitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                          Analyzing Error (&lt;4s)...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 text-teal-400" aria-hidden="true" />
                          Get Hint / Ask Help
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : activeTicket.status === "hinting" ? (
            <Card className="border-amber-300">
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="hinting">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      60s Reflection Timer
                    </Badge>
                    <Badge variant="secondary">{activeTicket.module}</Badge>
                  </div>
                  <CardTitle className="pt-1">Socratic Hint for Desk {activeTicket.desk_code}</CardTitle>
                  <CardDescription>
                    Inspect your code using the guiding question below. Seat {activeTicket.desk_code} is Yellow on the TA map.
                  </CardDescription>
                </div>

                {/* Circular Countdown Ring */}
                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                    <circle cx="24" cy="24" r="20" fill="none" stroke="#fde68a" strokeWidth="4" />
                    <circle
                      cx="24"
                      cy="24"
                      r="20"
                      fill="none"
                      stroke="#09090b"
                      strokeWidth="4"
                      strokeDasharray={progressDash}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round"
                      className="transition-all duration-700"
                    />
                  </svg>
                  <span className="absolute font-mono text-xs font-extrabold text-zinc-950">
                    <CountUp to={secondsLeft} suffix="s" />
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Lightbulb className="w-4 h-4" aria-hidden="true" />
                    Guiding Question
                  </div>
                  <BlurText
                    text={activeTicket.socratic_hint || ""}
                    className="text-sm font-medium text-zinc-950 leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button
                    variant="teal"
                    size="lg"
                    disabled={submitting}
                    onClick={() => void handleSelfResolved()}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Self-Resolved
                  </Button>

                  <Button
                    size="lg"
                    disabled={submitting || secondsLeft > 0}
                    onClick={() => void handleJoinQueue()}
                  >
                    <AlertCircle className="w-4 h-4" aria-hidden="true" />
                    {secondsLeft > 0 ? `Join Queue (${secondsLeft}s)` : "Join Queue"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <Badge
                    variant={
                      activeTicket.status === "claimed"
                        ? "claimed"
                        : activeTicket.cluster_label
                          ? "clustered"
                          : "queued"
                    }
                  >
                    {activeTicket.status === "claimed"
                      ? "TA On The Way"
                      : activeTicket.cluster_label
                        ? activeTicket.cluster_label
                        : "In Queue"}
                  </Badge>
                  <span className="font-mono text-xs text-zinc-600">
                    Desk {activeTicket.desk_code} · {activeTicket.module}
                  </span>
                </div>
                <CardTitle className="pt-1">
                  {activeTicket.status === "claimed"
                    ? `TA ${activeTicket.claimed_by_name || "Lab"} is heading to Desk ${activeTicket.desk_code}`
                    : activeTicket.cluster_label
                      ? `Your error was grouped into ${activeTicket.cluster_label}`
                      : `Waiting for TA assistance at Desk ${activeTicket.desk_code}`}
                </CardTitle>
                <CardDescription>
                  {activeTicket.status === "claimed"
                    ? "Keep your editor and terminal open. The TA has already reviewed your error log and Socratic Hint."
                    : activeTicket.cluster_label && activeTicket.cluster_desk_codes?.length
                      ? `Nearby desks with the same root cause: ${activeTicket.cluster_desk_codes.join(", ")}. The TA can assist the whole group in one trip.`
                      : "This screen updates automatically as soon as a TA claims your ticket."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {activeTicket.status === "claimed" && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 flex items-center gap-3 text-xs font-semibold text-sky-950">
                    <Navigation className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
                    The TA has reviewed your submitted error log and Socratic Hint.
                  </div>
                )}

                {activeTicket.status === "queued" && activeTicket.cluster_label && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 flex items-center gap-3 text-xs font-semibold text-purple-950">
                    <Layers className="w-4 h-4 text-purple-700 shrink-0" aria-hidden="true" />
                    <span>
                      Spatial-Semantic Cluster active
                      {activeTicket.cluster_similarity
                        ? ` (Cosine similarity ${(activeTicket.cluster_similarity * 100).toFixed(0)}%)`
                        : ""}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-zinc-600">Submitted Error Log</span>
                  <pre className="rounded-xl bg-zinc-950 p-3.5 font-mono text-xs text-zinc-100 whitespace-pre-wrap overflow-x-auto">
                    {activeTicket.error_log}
                  </pre>
                </div>

                {activeTicket.status === "queued" && (
                  <div className="flex justify-end pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={submitting}
                      onClick={() => void handleSelfResolved()}
                    >
                      Mark Self-Resolved
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </section>
      </main>
    </div>
  );
}
