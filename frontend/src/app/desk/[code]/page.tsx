"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, MapPin, Monitor, QrCode } from "lucide-react";
import { toast } from "sonner";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  bindDesk,
  fetchStudentMe,
  getStudentToken,
  setStudentToken,
  studentLogin,
} from "@/lib/api";
import { useLabRealtime } from "@/lib/echo";
import type { LabUser } from "@/lib/types";

export default function DeskCheckinPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const deskCode = String(params?.code || "B4").toUpperCase();
  const validCode = /^[A-E](10|[1-9])$/.test(deskCode);

  const [user, setUser] = useState<LabUser | null>(null);
  const [nim, setNim] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [binding, setBinding] = useState(false);
  const [bound, setBound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRealtime = useCallback(() => {}, []);
  useLabRealtime(handleRealtime);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (!validCode) return;
        const token = getStudentToken();
        if (!token) return;
        try {
          await fetchStudentMe();
        } catch {
          setStudentToken(null);
          return;
        }
        const res = await bindDesk(deskCode);
        if (!active) return;
        setUser(res.user);
        setBound(true);
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [deskCode, validCode]);

  const handleBindWithLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNim = nim.trim();
    if (!cleanNim) {
      setErrorMsg("Please enter your Student ID (NIM) first.");
      return;
    }

    setErrorMsg(null);
    setBinding(true);
    try {
      await studentLogin({
        nim: cleanNim,
        name: name.trim() || undefined,
      });
      const res = await bindDesk(deskCode);
      setUser(res.user);
      setBound(true);
      toast.success(`Desk ${deskCode} bound to ${res.user.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to bind desk.");
    } finally {
      setBinding(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <LabQueueLogo size={30} />
            <span className="text-sm font-extrabold text-zinc-950">LabQueue Check-In</span>
          </div>
          <Badge variant="outline" className="font-mono">
            /desk/{deskCode}
          </Badge>
        </div>

        {!validCode ? (
          <Card>
            <CardContent className="p-6 text-center space-y-3">
              <p className="text-sm font-bold text-rose-800">Invalid Desk Code</p>
              <p className="text-xs text-zinc-600">
                Code <span className="font-mono font-semibold">{deskCode}</span> is not valid. Scan an official desk QR sticker (A1 through E10).
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link href="/pc/B4">Back to Lab PC</Link>
              </Button>
            </CardContent>
          </Card>
        ) : loading ? (
          <Card>
            <CardContent className="p-8 text-center text-xs text-zinc-600">
              Binding session to Desk {deskCode}...
            </CardContent>
          </Card>
        ) : bound && user ? (
          <SpotlightCard className="p-6 text-center space-y-5 border-emerald-300">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Check-In Confirmed
              </span>
              <h1 className="text-2xl font-extrabold text-zinc-950 flex items-center justify-center gap-1.5">
                <MapPin className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                Desk {user.desk_code}
              </h1>
              <p className="text-xs text-zinc-600">
                {user.name} (ID {user.identifier}) · Row {user.desk_row}, Col {user.desk_col}
              </p>
            </div>

            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-left text-xs text-emerald-950 leading-relaxed">
              Your Lab PC is now unlocked and seat {user.desk_code} is Green (Active PC) on the TA floor map. You can put your phone away and continue on the Lab PC.
            </p>

            <Button onClick={() => router.push("/workspace")} size="lg" className="w-full">
              <Monitor className="w-4 h-4 text-teal-400" aria-hidden="true" />
              Open Lab PC Workspace
            </Button>
          </SpotlightCard>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                  5-Second Phone QR Check-In
                </span>
                <div className="h-9 px-3 rounded-lg border-2 border-zinc-950 bg-zinc-950 text-emerald-400 font-mono text-sm font-extrabold flex items-center">
                  {deskCode}
                </div>
              </div>
              <CardTitle>Activate Desk {deskCode}</CardTitle>
              <CardDescription>
                Enter your Student ID to bind your seat and unlock the Lab PC automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBindWithLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="qr-nim">Student ID (NIM)</Label>
                  <Input
                    id="qr-nim"
                    type="text"
                    value={nim}
                    onChange={e => setNim(e.target.value)}
                    placeholder="e.g. 24.12.019"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qr-name">Full Name (optional)</Label>
                  <Input
                    id="qr-name"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                  >
                    {errorMsg}
                  </div>
                )}

                <Button type="submit" variant="teal" size="lg" disabled={binding} className="w-full">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  {binding ? "Binding Desk..." : `Confirm Check-In for Desk ${deskCode}`}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
