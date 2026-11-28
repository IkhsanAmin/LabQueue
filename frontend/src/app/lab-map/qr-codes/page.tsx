"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Monitor } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { LabQueueLogo } from "@/components/LabQueueLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchStaffMe, getStaffToken, setStaffToken } from "@/lib/api";

const ROWS = ["A", "B", "C", "D", "E"];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function StaffQrCodesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [rowFilter, setRowFilter] = useState("ALL");
  const [baseUrl, setBaseUrl] = useState("http://localhost:3001");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setBaseUrl(window.location.origin);
    });

    void (async () => {
      const token = getStaffToken();
      if (!token) {
        router.replace("/staff/login");
        return;
      }
      try {
        await fetchStaffMe();
        if (active) setAuthorized(true);
      } catch {
        setStaffToken(null);
        if (active) router.replace("/staff/login");
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  if (!authorized) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
        <p className="text-xs font-medium text-zinc-600">Verifying staff access...</p>
      </main>
    );
  }

  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const desks = ROWS.flatMap((row, rIdx) =>
    COLS.map(col => ({
      code: `${row}${col}`,
      row: rIdx + 1,
      col,
    }))
  ).filter(d => rowFilter === "ALL" || d.code.startsWith(rowFilter));

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-950">
      <header className="border-b border-zinc-800 bg-zinc-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LabQueueLogo size={28} />
            <span className="text-sm font-extrabold">LabQueue · Lab PC Monitor Setup</span>
          </div>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 hover:text-white"
          >
            <Link href="/lab-map">
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to TA Floor Map
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="bg-white rounded-2xl border border-zinc-200/90 p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-lg font-extrabold text-zinc-950">
              Lab PC Monitor Pairing Directory (A1-E10)
            </h1>
            <p className="text-xs text-zinc-600">
              Each Lab PC monitor opens <code className="font-mono">/pc/[code]</code> to display its on-screen pairing QR (like WhatsApp Web). Pin the matching URL on each workstation.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1 min-w-[240px]">
              <Label htmlFor="qr-base-url">Base URL (set to LAN Wi-Fi IP for phone scanning)</Label>
              <Input
                id="qr-base-url"
                type="url"
                value={baseUrl}
                onChange={e => setBaseUrl(e.target.value)}
                className="h-9 font-mono text-xs"
              />
            </div>

            <Tabs value={rowFilter} onValueChange={setRowFilter}>
              <TabsList>
                <TabsTrigger value="ALL">All</TabsTrigger>
                {ROWS.map(r => (
                  <TabsTrigger key={r} value={r}>
                    {r}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {desks.map(d => {
            const targetUrl = `${normalizedBase}/desk/${d.code}`;
            return (
              <div
                key={d.code}
                className="bg-white rounded-2xl border border-zinc-200/90 p-4 flex flex-col items-center text-center space-y-3"
              >
                <div className="w-full flex items-center justify-between text-[10px] font-bold text-zinc-600">
                  <span className="inline-flex items-center gap-1">
                    <LabQueueLogo size={16} />
                    LAB 1
                  </span>
                  <span>
                    R{d.row} · C{d.col}
                  </span>
                </div>

                <div className="p-2 bg-white rounded-xl border border-zinc-200">
                  <QRCodeSVG
                    value={targetUrl}
                    size={116}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#09090b"
                  />
                </div>

                <div className="space-y-1.5 w-full">
                  <p className="text-sm font-extrabold text-zinc-950 font-mono">PC {d.code}</p>
                  <p className="text-[10px] font-mono text-zinc-600">/pc/{d.code}</p>
                  <Button asChild size="sm" className="w-full h-8 text-[11px]">
                    <Link href={`/pc/${d.code}`}>
                      <Monitor className="w-3 h-3 text-teal-400" aria-hidden="true" />
                      Open Monitor
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
