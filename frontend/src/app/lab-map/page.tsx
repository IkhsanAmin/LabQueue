"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Layers,
  Lightbulb,
  LogOut,
  Navigation,
  QrCode,
  RotateCcw,
  Shield,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { AnimatedList } from "@/components/reactbits/AnimatedList";
import { CountUp } from "@/components/reactbits/CountUp";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  approveCheckinRequest,
  claimCluster,
  claimSingleTicket,
  declineCheckinRequest,
  fetchStaffMe,
  fetchTaLabMap,
  getStaffToken,
  resetStaffSession,
  resolveCluster,
  resolveSingleTicket,
  setStaffToken,
} from "@/lib/api";
import { useLabRealtime } from "@/lib/echo";
import type {
  ClusterItem,
  DeskCell,
  LabSnapshot,
  LabUser,
  PendingCheckinRequest,
  TicketItem,
} from "@/lib/types";

const ROWS = ["A", "B", "C", "D", "E"];

type SelectedTarget =
  | { kind: "cluster"; cluster: ClusterItem }
  | { kind: "desk"; cell: DeskCell };

export default function TaLabMapPage() {
  const router = useRouter();
  const [user, setUser] = useState<LabUser | null>(null);
  const [snapshot, setSnapshot] = useState<LabSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SelectedTarget | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const refreshMap = useCallback(() => {
    if (!getStaffToken()) return;
    void fetchTaLabMap()
      .then(nextSnapshot => {
        setSnapshot(nextSnapshot);
      })
      .catch(() => {});
  }, []);

  const wsConnected = useLabRealtime(refreshMap);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = getStaffToken();
        if (!token) {
          router.replace("/staff/login");
          return;
        }
        const [me, map] = await Promise.all([fetchStaffMe(), fetchTaLabMap()]);
        if (!active) return;
        setUser(me.user);
        setSnapshot(map);
      } catch {
        setStaffToken(null);
        if (active) router.replace("/staff/login");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = () => {
    setStaffToken(null);
    router.replace("/staff/login");
  };

  const handleApproveRequest = async (req: PendingCheckinRequest) => {
    setBusyAction(true);
    try {
      const res = await approveCheckinRequest(req.id);
      setSnapshot(res.snapshot);
      setSelected(null);
      toast.success(`Approved Desk ${req.desk_code} for ${req.student_name}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve check-in request.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeclineRequest = async (req: PendingCheckinRequest) => {
    setBusyAction(true);
    try {
      const res = await declineCheckinRequest(req.id);
      setSnapshot(res.snapshot);
      setSelected(null);
      toast.info(`Declined check-in request for Desk ${req.desk_code}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to decline request.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleClaimCluster = async (cluster: ClusterItem) => {
    setBusyAction(true);
    try {
      const res = await claimCluster(cluster.id);
      setSnapshot(res.snapshot);
      const updated = res.snapshot.clusters.find(c => c.id === cluster.id);
      if (updated) setSelected({ kind: "cluster", cluster: updated });
      toast.success(`${cluster.label} claimed. Student screens updated live.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to claim cluster.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleResolveCluster = async (cluster: ClusterItem) => {
    setBusyAction(true);
    try {
      const res = await resolveCluster(cluster.id);
      setSnapshot(res.snapshot);
      setSelected(null);
      toast.success(`${cluster.label} resolved. Desks returned to Active PC (Green).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resolve cluster.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleClaimTicket = async (ticket: TicketItem) => {
    setBusyAction(true);
    try {
      const res = await claimSingleTicket(ticket.id);
      setSnapshot(res.snapshot);
      const cell = res.snapshot.desks.find(d => d.code === ticket.desk_code);
      if (cell) setSelected({ kind: "desk", cell });
      toast.success(`Desk ${ticket.desk_code} claimed.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to claim ticket.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleResolveTicket = async (ticket: TicketItem) => {
    setBusyAction(true);
    try {
      const res = await resolveSingleTicket(ticket.id);
      setSnapshot(res.snapshot);
      setSelected(null);
      toast.success(`Desk ${ticket.desk_code} marked resolved.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resolve ticket.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmReset = async () => {
    setBusyAction(true);
    try {
      const res = await resetStaffSession();
      setSnapshot(res.snapshot);
      setSelected(null);
      setResetOpen(false);
      toast.success("Lab session reset to initial seed state.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset session.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleCopyLog = (text: string) => {
    void navigator.clipboard.writeText(text);
    toast.success("Error log copied to clipboard.");
  };

  const getSeatClasses = (cell: DeskCell) => {
    if (cell.pending_request) {
      return "bg-amber-50 border-amber-500 border-dashed text-amber-950 ring-1 ring-amber-400";
    }
    switch (cell.visual_status) {
      case "active":
        return "bg-emerald-100 border-emerald-500 text-emerald-950 hover:bg-emerald-200/80";
      case "hinting":
        return "bg-amber-100 border-amber-400 text-amber-950 hover:bg-amber-200/80";
      case "queued":
        return "bg-rose-100 border-rose-400 text-rose-950 hover:bg-rose-200/80";
      case "clustered":
        return "bg-purple-100 border-purple-500 text-purple-950 ring-1 ring-purple-400 hover:bg-purple-200/80";
      case "claimed":
        return "bg-sky-100 border-sky-500 text-sky-950 hover:bg-sky-200/80";
      default:
        return "bg-zinc-100 border-zinc-200 text-zinc-500 hover:bg-zinc-200/70";
    }
  };

  if (loading || !user || !snapshot) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
        <p className="text-xs font-medium text-zinc-600">Loading TA floor console...</p>
      </main>
    );
  }

  const priorityItems = [
    ...(snapshot.pending_checkin_requests || []).map(req => ({
      key: `req-${req.id}`,
      node: (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
              <Shield className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              No-Phone Check-In: Desk {req.desk_code}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-bold">
              Needs ACC
            </span>
          </div>
          <p className="text-xs text-amber-950">
            <strong>{req.student_name}</strong>{" "}
            <span className="font-mono text-[11px]">({req.student_nim})</span>
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="teal"
              disabled={busyAction}
              onClick={() => void handleApproveRequest(req)}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Approve (ACC)
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busyAction}
              onClick={() => void handleDeclineRequest(req)}
              className="border-amber-300 bg-white hover:bg-amber-100 text-amber-950"
            >
              Decline
            </Button>
          </div>
        </div>
      ),
    })),
    ...snapshot.clusters.map(cluster => ({
      key: `cluster-${cluster.id}`,
      node: (
        <SpotlightCard
          className={`p-4 border transition-colors ${
            cluster.status === "claimed"
              ? "border-sky-300 bg-sky-50/40"
              : "border-purple-300 bg-purple-50/40"
          }`}
        >
          <button
            type="button"
            onClick={() => setSelected({ kind: "cluster", cluster })}
            className="w-full text-left space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-950">
                <Layers className="w-3.5 h-3.5 text-purple-700" aria-hidden="true" />
                {cluster.label}: Desks {cluster.desk_codes.join(", ")}
              </span>
              <Badge variant={cluster.status === "claimed" ? "claimed" : "clustered"}>
                {cluster.status === "claimed"
                  ? `Claimed by ${cluster.claimed_by_name}`
                  : `${cluster.tickets.length} desks · ${cluster.max_wait_minutes}m`}
              </Badge>
            </div>
            <p className="font-mono text-[11px] text-zinc-700 line-clamp-1">
              [{cluster.module}] {cluster.tickets[0]?.error_log}
            </p>
            <div className="flex items-center justify-between text-[11px] text-zinc-600">
              <span>Manhattan &lt;= 2 · Cosine {(cluster.avg_similarity * 100).toFixed(0)}%</span>
              <span className="font-semibold text-zinc-900">Inspect</span>
            </div>
          </button>
        </SpotlightCard>
      ),
    })),
    ...snapshot.single_tickets.map(ticket => ({
      key: `ticket-${ticket.id}`,
      node: (
        <button
          type="button"
          onClick={() => {
            const cell = snapshot.desks.find(d => d.code === ticket.desk_code);
            if (cell) setSelected({ kind: "desk", cell });
          }}
          className={`w-full text-left rounded-2xl border p-4 transition-colors ${
            ticket.status === "claimed"
              ? "border-sky-300 bg-sky-50/50"
              : "border-zinc-200/90 bg-white hover:border-rose-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-zinc-950">
              Desk {ticket.desk_code}: {ticket.student_name}
            </span>
            <Badge variant={ticket.status === "claimed" ? "claimed" : "queued"}>
              {ticket.status === "claimed"
                ? `Claimed by ${ticket.claimed_by_name}`
                : `${ticket.module} · ${ticket.wait_minutes}m`}
            </Badge>
          </div>
          <p className="font-mono text-[11px] text-zinc-600 mt-1.5 line-clamp-1">
            {ticket.error_log}
          </p>
        </button>
      ),
    })),
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-950">
        {/* Strictly Staff-Only Header */}
        <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <LabQueueLogo size={30} />
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight">LabQueue Console</span>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-teal-400">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${wsConnected ? "bg-teal-400" : "bg-zinc-500"}`}
                  />
                  {wsConnected ? "Reverb Live" : "Connecting"}
                </span>
              </div>
            </div>

            <nav aria-label="Staff navigation" className="flex items-center gap-2">
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="text-zinc-200 hover:text-white hover:bg-zinc-900"
              >
                <Link href="/lab-map/qr-codes">
                  <QrCode className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                  <span className="hidden sm:inline">QR Stickers</span>
                </Link>
              </Button>

              <Dialog open={resetOpen} onOpenChange={setResetOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-zinc-200 hover:text-white hover:bg-zinc-900"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Reset Session</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Reset Lab Session?</DialogTitle>
                    <DialogDescription>
                      This clears all active tickets, clusters, and check-in requests and restores the initial lab seed state.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex justify-end gap-2 pt-3">
                    <Button variant="outline" onClick={() => setResetOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={busyAction}
                      onClick={() => void handleConfirmReset()}
                    >
                      Yes, Reset Session
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <span className="hidden md:inline-block text-xs text-zinc-300 font-medium px-2">
                {user.name} ({user.identifier})
              </span>

              <Button
                size="sm"
                variant="outline"
                onClick={handleLogout}
                className="border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 hover:text-white"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </Button>
            </nav>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* 3 Concise MVP KPIs */}
          <section aria-label="Session summary" className="grid grid-cols-3 gap-3 sm:gap-4">
            <SpotlightCard className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                <span>Active Queue</span>
                <Users className="w-4 h-4 text-rose-700" aria-hidden="true" />
              </div>
              <p className="text-2xl font-extrabold text-zinc-950 mt-1">
                <CountUp to={snapshot.stats.active_queue_count} />
              </p>
            </SpotlightCard>

            <SpotlightCard className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                <span>Avg Wait Time</span>
                <Clock className="w-4 h-4 text-amber-700" aria-hidden="true" />
              </div>
              <p className="text-2xl font-extrabold text-zinc-950 mt-1">
                <CountUp to={snapshot.stats.avg_wait_minutes} decimals={1} suffix="m" />
              </p>
            </SpotlightCard>

            <SpotlightCard className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                <span>Total Self-Resolved</span>
                <CheckCircle2 className="w-4 h-4 text-teal-700" aria-hidden="true" />
              </div>
              <p className="text-2xl font-extrabold text-zinc-950 mt-1">
                <CountUp to={snapshot.stats.self_resolved_count} />
              </p>
            </SpotlightCard>
          </section>

          {/* Responsive Split Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: 5x10 Lab Seating Grid */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-zinc-200/90 p-4 sm:p-5 space-y-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-base font-extrabold text-zinc-950">Lab Floor Map (5x10)</h1>
                  <p className="text-xs text-zinc-600">
                    {snapshot.stats.active_pc_count} active PCs checked in · Tap any seat or cluster to inspect.
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                  {snapshot.stats.active_pc_count} / 50 Active PCs
                </span>
              </div>

              <div className="w-full py-1.5 px-3 rounded-lg bg-zinc-100 border border-zinc-200 text-center text-[10px] font-bold tracking-wider uppercase text-zinc-700">
                Front: Whiteboard &amp; TA Desk
              </div>

              <div className="space-y-1.5">
                {ROWS.map(rChar => {
                  const rowDesks = snapshot.desks.filter(d => d.code.startsWith(rChar));
                  const left = rowDesks.slice(0, 5);
                  const right = rowDesks.slice(5, 10);

                  const renderSeat = (cell: DeskCell) => (
                    <Tooltip key={cell.code}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => {
                            if (cell.visual_status === "clustered" && cell.ticket?.cluster_id) {
                              const found = snapshot.clusters.find(
                                c => c.id === cell.ticket?.cluster_id
                              );
                              if (found) {
                                setSelected({ kind: "cluster", cluster: found });
                                return;
                              }
                            }
                            setSelected({ kind: "desk", cell });
                          }}
                          aria-label={`Desk ${cell.code}, status ${cell.pending_request ? "pending approval" : cell.visual_status}`}
                          className={`relative h-10 sm:h-12 rounded-lg border flex flex-col items-center justify-center text-[10px] sm:text-xs font-bold transition-colors ${getSeatClasses(cell)}`}
                        >
                          <span>{cell.code}</span>
                          {cell.pending_request && <span className="text-[9px]">ACC</span>}
                          {!cell.pending_request && cell.visual_status === "hinting" && (
                            <span className="text-[9px]">60s</span>
                          )}
                          {!cell.pending_request && cell.visual_status === "queued" && (
                            <span className="text-[9px] font-mono">
                              {cell.ticket?.wait_minutes}m
                            </span>
                          )}
                          {!cell.pending_request && cell.visual_status === "clustered" && (
                            <span className="text-[9px] font-mono">
                              {cell.cluster_label?.replace("Cluster ", "C") || "CL"}
                            </span>
                          )}
                          {!cell.pending_request && cell.visual_status === "claimed" && (
                            <span className="text-[9px]">TA</span>
                          )}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        Desk {cell.code}
                        {cell.occupant
                          ? `: ${cell.occupant.name}`
                          : cell.pending_request
                            ? ` (Pending ACC: ${cell.pending_request.student_name})`
                            : " (Empty)"}
                      </TooltipContent>
                    </Tooltip>
                  );

                  return (
                    <div key={rChar} className="grid grid-cols-11 gap-1 sm:gap-1.5 items-center">
                      <div className="col-span-5 grid grid-cols-5 gap-1 sm:gap-1.5">
                        {left.map(renderSeat)}
                      </div>
                      <div className="col-span-1 text-center text-[10px] font-bold text-zinc-600">
                        {rChar}
                      </div>
                      <div className="col-span-5 grid grid-cols-5 gap-1 sm:gap-1.5">
                        {right.map(renderSeat)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 6-State Legend */}
              <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-zinc-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-zinc-100 border border-zinc-300" />
                  Empty
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 border border-emerald-500" />
                  Active PC
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-100 border border-amber-400" />
                  Hinting
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-100 border border-rose-400" />
                  Queued
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-purple-100 border border-purple-500" />
                  Clustered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-100 border border-sky-500" />
                  Claimed
                </span>
              </div>
            </section>

            {/* Right: Priority Queue */}
            <section className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Priority Triage Queue
                </h2>
                <span className="text-xs text-zinc-600">Requests &amp; Clusters pinned first</span>
              </div>

              {priorityItems.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center text-xs text-zinc-600">
                  Queue clear. All active lab PCs are running without open tickets.
                </div>
              ) : (
                <AnimatedList items={priorityItems} className="space-y-2.5" />
              )}
            </section>
          </div>
        </main>

        {/* Radix Sheet Detail Drawer */}
        <Sheet open={Boolean(selected)} onOpenChange={open => !open && setSelected(null)}>
          <SheetContent side="right">
            {selected?.kind === "cluster" ? (
              <div className="space-y-4 pt-2">
                <div className="space-y-1">
                  <Badge variant={selected.cluster.status === "claimed" ? "claimed" : "clustered"}>
                    {selected.cluster.label} · {selected.cluster.tickets.length} Desks
                  </Badge>
                  <SheetTitle>
                    Desks {selected.cluster.desk_codes.join(", ")} ({selected.cluster.module})
                  </SheetTitle>
                  <SheetDescription>
                    {selected.cluster.tickets
                      .map(t => `${t.student_name} (${t.desk_code})`)
                      .join(", ")}
                  </SheetDescription>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-700">Shared Error Log</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyLog(selected.cluster.tickets[0]?.error_log || "")}
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Log
                    </Button>
                  </div>
                  <pre className="rounded-xl bg-zinc-950 p-3.5 font-mono text-[11px] text-zinc-100 whitespace-pre-wrap max-h-40 overflow-y-auto">
                    {selected.cluster.tickets[0]?.error_log}
                  </pre>
                </div>

                {selected.cluster.tickets[0]?.socratic_hint && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-1">
                    <span className="text-[11px] font-bold text-amber-900 inline-flex items-center gap-1">
                      <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                      Socratic Hint Already Shown
                    </span>
                    <p className="text-xs text-amber-950 leading-relaxed">
                      {selected.cluster.tickets[0].socratic_hint}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  <Button
                    disabled={busyAction || selected.cluster.status === "claimed"}
                    onClick={() => void handleClaimCluster(selected.cluster)}
                    className="bg-sky-700 hover:bg-sky-800"
                  >
                    <Navigation className="w-4 h-4" aria-hidden="true" />
                    {selected.cluster.status === "claimed" ? "On My Way" : "Claim / On My Way"}
                  </Button>
                  <Button
                    variant="teal"
                    disabled={busyAction}
                    onClick={() => void handleResolveCluster(selected.cluster)}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Mark Resolved ({selected.cluster.tickets.length})
                  </Button>
                </div>
              </div>
            ) : selected?.kind === "desk" ? (
              <div className="space-y-4 pt-2">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-zinc-600">
                    Row {selected.cell.row}, Column {selected.cell.col}
                  </span>
                  <SheetTitle>
                    Desk {selected.cell.code}
                    {selected.cell.occupant ? `: ${selected.cell.occupant.name}` : " (Empty)"}
                  </SheetTitle>
                  <SheetDescription>
                    {selected.cell.occupant
                      ? `ID ${selected.cell.occupant.identifier}`
                      : selected.cell.pending_request
                        ? "Pending manual check-in approval."
                        : "No student has checked in at this desk yet."}
                  </SheetDescription>
                </div>

                {!selected.cell.ticket ? (
                  selected.cell.pending_request ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                      <p className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        Pending No-Phone Check-In Approval
                      </p>
                      <p className="text-xs text-amber-900">
                        <strong>{selected.cell.pending_request.student_name}</strong> (
                        <span className="font-mono">
                          {selected.cell.pending_request.student_nim}
                        </span>
                        ) requested activation for Desk {selected.cell.code}.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="teal"
                          disabled={busyAction}
                          onClick={() => void handleApproveRequest(selected.cell.pending_request!)}
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Approve (ACC)
                        </Button>
                        <Button
                          variant="outline"
                          disabled={busyAction}
                          onClick={() => void handleDeclineRequest(selected.cell.pending_request!)}
                        >
                          Decline
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`rounded-xl border p-4 text-xs ${
                        selected.cell.occupant
                          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                          : "border-zinc-200 bg-zinc-50 text-zinc-700"
                      }`}
                    >
                      {selected.cell.occupant
                        ? "Lab PC is active and running normally with no open help tickets."
                        : "This seat is currently empty."}
                    </div>
                  )
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Badge>{selected.cell.ticket.module}</Badge>
                      <Badge variant="outline">Status: {selected.cell.ticket.status}</Badge>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-zinc-700">Error Log</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopyLog(selected.cell.ticket?.error_log || "")}
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy Log
                        </Button>
                      </div>
                      <pre className="rounded-xl bg-zinc-950 p-3.5 font-mono text-[11px] text-zinc-100 whitespace-pre-wrap max-h-40 overflow-y-auto">
                        {selected.cell.ticket.error_log}
                      </pre>
                    </div>

                    {selected.cell.ticket.socratic_hint && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-1">
                        <span className="text-[11px] font-bold text-amber-900">
                          Socratic Hint Shown to Student
                        </span>
                        <p className="text-xs text-amber-950 leading-relaxed">
                          {selected.cell.ticket.socratic_hint}
                        </p>
                      </div>
                    )}

                    {["queued", "claimed"].includes(selected.cell.ticket.status) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                        <Button
                          disabled={busyAction || selected.cell.ticket.status === "claimed"}
                          onClick={() => void handleClaimTicket(selected.cell.ticket!)}
                          className="bg-sky-700 hover:bg-sky-800"
                        >
                          <Navigation className="w-4 h-4" aria-hidden="true" />
                          {selected.cell.ticket.status === "claimed"
                            ? "On My Way"
                            : "Claim / On My Way"}
                        </Button>
                        <Button
                          variant="teal"
                          disabled={busyAction}
                          onClick={() => void handleResolveTicket(selected.cell.ticket!)}
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Mark Resolved
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : null}
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  );
}
