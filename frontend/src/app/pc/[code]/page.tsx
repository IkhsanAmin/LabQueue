"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Clock, QrCode, Send, Shield, Smartphone, WifiOff, X } from "lucide-react";
import { toast } from "sonner";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cancelManualCheckin,
  fetchPcStatus,
  requestManualCheckin,
  setStudentToken,
} from "@/lib/api";
import { useLabRealtime } from "@/lib/echo";
import type { PcPairingStatus } from "@/lib/types";

export default function LabPcPairingPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const deskCode = String(params?.code || "B4").toUpperCase();
  const validCode = /^[A-E](10|[1-9])$/.test(deskCode);

  const [pcStatus, setPcStatus] = useState<PcPairingStatus | null>(null);
  const [origin, setOrigin] = useState("http://localhost:3001");
  const [showNoPhoneForm, setShowNoPhoneForm] = useState(false);
  const [nim, setNim] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const checkPairing = useCallback(() => {
    if (!validCode) return;
    void fetchPcStatus(deskCode)
      .then(res => {
        setPcStatus(res);
        if (res.status === "bound" && res.token) {
          setStudentToken(res.token);
          toast.success(`Desk ${res.desk_code} activated for ${res.user?.name || "Student"}`);
          router.replace("/workspace");
        }
      })
      .catch(() => {});
  }, [deskCode, validCode, router]);

  const wsConnected = useLabRealtime(checkPairing);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setOrigin(window.location.origin);
    });
    checkPairing();
    return () => {
      active = false;
    };
  }, [checkPairing]);

  const handleRequestApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nim.trim() || !name.trim()) {
      toast.error("Enter both your Student ID (NIM) and Full Name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestManualCheckin(deskCode, {
        nim: nim.trim(),
        name: name.trim(),
      });
      setPcStatus(prev =>
        prev
          ? { ...prev, status: "pending_approval", pending_request: res.pending_request }
          : null
      );
      setShowNoPhoneForm(false);
      toast.info(`Approval request sent for Desk ${deskCode}. Waiting for TA 1-tap ACC.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit approval request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async () => {
    setSubmitting(true);
    try {
      await cancelManualCheckin(deskCode);
      setPcStatus(prev => (prev ? { ...prev, status: "empty", pending_request: null } : null));
      toast.info("Manual check-in request cancelled.");
    } catch {
      toast.error("Failed to cancel request.");
    } finally {
      setSubmitting(false);
    }
  };

  const qrUrl = `${origin.replace(/\/+$/, "")}/desk/${deskCode}`;
  const pending = pcStatus?.pending_request || null;

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-950">
      <header className="border-b border-zinc-200/90 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <LabQueueLogo size={30} />
            <span className="text-sm font-extrabold tracking-tight text-zinc-950">LabQueue</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-zinc-100 border border-zinc-200 text-[11px] font-semibold text-zinc-700">
              <WifiOff className="w-3 h-3 text-teal-700" aria-hidden="true" />
              Intranet LAN · Offline Lab PC
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              <span
                className={`w-1.5 h-1.5 rounded-full ${wsConnected ? "bg-teal-600" : "bg-zinc-400"}`}
              />
              Desk {deskCode} · Awaiting Check-In
            </span>
            <Link
              href="/staff/login"
              className="text-xs font-semibold text-zinc-600 hover:text-zinc-950 hidden sm:inline"
            >
              TA Console
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <section className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-zinc-950 text-white text-xs font-mono font-bold">
            LAB PC · DESK {deskCode}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 leading-tight">
            Scan QR to bind your seat and unlock LabQueue on this PC.
          </h1>

          <p className="text-sm text-zinc-600 leading-relaxed">
            Use your phone camera for 5 seconds to bind your Student ID to Desk {deskCode}. Once confirmed, put your phone away and run all debugging requests directly from this LAN Lab PC.
          </p>

          <div className="space-y-3 pt-1">
            {[
              {
                n: "1",
                title: "Scan this desk QR with your phone",
                desc: "Uses mobile data or campus Wi-Fi to bind your Student ID in 5 seconds.",
              },
              {
                n: "2",
                title: "Lab PC unlocks & seat turns Green on TA map",
                desc: `Zero manual desk selection. Seat ${deskCode} immediately turns Green (Active PC).`,
              },
              {
                n: "3",
                title: "Get 60s Socratic Hints & Spatial-Semantic Clustering",
                desc: "The local lab server proxies Gemini 3.5 Flash Lite (<4s SLA) while lab PCs stay internet-free.",
              },
            ].map(item => (
              <div key={item.n} className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-zinc-950 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {item.n}
                </span>
                <div>
                  <p className="text-xs font-bold text-zinc-950">{item.title}</p>
                  <p className="text-xs text-zinc-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6">
          <SpotlightCard className="p-6 sm:p-8 text-center space-y-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-600 inline-flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-teal-700" aria-hidden="true" />
                Desk Pairing QR
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-zinc-950 text-emerald-400 font-mono text-xs font-bold">
                {deskCode}
              </span>
            </div>

            <div className="inline-flex p-4 rounded-2xl bg-white border-2 border-zinc-200 mx-auto">
              <QRCodeSVG
                value={qrUrl}
                size={192}
                level="M"
                bgColor="#ffffff"
                fgColor="#09090b"
              />
            </div>

            <div className="space-y-1">
              <p className="text-sm font-bold text-zinc-950">
                Waiting for phone check-in at Desk {deskCode}
              </p>
              <p className="text-xs text-zinc-600 font-mono">
                /desk/{deskCode}
                {pcStatus ? ` · Row ${pcStatus.row}, Col ${pcStatus.col}` : ""}
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              {pending ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-left space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                      <Clock className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      Waiting for TA Approval (ACC)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 font-mono text-[10px] font-bold">
                      Desk {deskCode}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Request sent for <strong>{pending.student_name}</strong> (
                    <span className="font-mono">{pending.student_nim}</span>). A TA only needs to tap{" "}
                    <strong>Approve</strong> on /lab-map to unlock this PC automatically.
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleCancelRequest()}
                    className="text-[11px] font-semibold text-amber-900 hover:underline"
                  >
                    Cancel request
                  </button>
                </div>
              ) : showNoPhoneForm ? (
                <form
                  onSubmit={handleRequestApproval}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold text-zinc-950">
                      No-Phone Check-In Request (Desk {deskCode})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowNoPhoneForm(false)}
                      aria-label="Close no-phone form"
                      className="text-zinc-500 hover:text-zinc-900"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-600">
                    Enter your Student ID and Full Name. A TA will verify and approve with 1 tap on /lab-map.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label htmlFor="nophone-nim" className="text-[11px]">
                        Student ID (NIM)
                      </Label>
                      <Input
                        id="nophone-nim"
                        type="text"
                        required
                        value={nim}
                        onChange={e => setNim(e.target.value)}
                        placeholder="e.g. 24.12.019"
                        className="h-9 bg-white font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="nophone-name" className="text-[11px]">
                        Full Name
                      </Label>
                      <Input
                        id="nophone-name"
                        type="text"
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Your full name"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full">
                    <Send className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                    {submitting ? "Sending Request..." : "Submit Request for TA Approval"}
                  </Button>
                </form>
              ) : (
                <>
                  <Button asChild size="lg" className="w-full">
                    <Link href={`/desk/${deskCode}`}>
                      <Smartphone className="w-4 h-4 text-teal-400" aria-hidden="true" />
                      Open Phone Scanner View (/desk/{deskCode})
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setShowNoPhoneForm(true)}
                  >
                    <Shield className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    No Phone? Request TA Approval
                  </Button>
                </>
              )}
            </div>
          </SpotlightCard>
        </section>
      </main>
    </div>
  );
}
