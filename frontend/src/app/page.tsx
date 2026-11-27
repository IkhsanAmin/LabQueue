"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  fetchStaffMe,
  fetchStudentMe,
  getStaffToken,
  getStudentToken,
  setStaffToken,
  setStudentToken,
} from "@/lib/api";

export default function EntryRouterPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    void (async () => {
      const staffToken = getStaffToken();
      if (staffToken) {
        try {
          await fetchStaffMe();
          if (active) router.replace("/lab-map");
          return;
        } catch {
          setStaffToken(null);
        }
      }

      const studentToken = getStudentToken();
      if (studentToken) {
        try {
          await fetchStudentMe();
          if (active) router.replace("/workspace");
          return;
        } catch {
          setStudentToken(null);
        }
      }

      if (active) router.replace("/pc/B4");
    })();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <p className="text-xs font-medium text-zinc-600">Redirecting to active lab session...</p>
    </main>
  );
}
