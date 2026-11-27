import type {
  LabSnapshot,
  LabUser,
  PcPairingStatus,
  PendingCheckinRequest,
  TicketItem,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/backend-api";
const STUDENT_TOKEN_KEY = "labqueue_student_token";
const STAFF_TOKEN_KEY = "labqueue_staff_token";

export function getStudentToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STUDENT_TOKEN_KEY);
}

export function setStudentToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(STUDENT_TOKEN_KEY, token);
  else window.localStorage.removeItem(STUDENT_TOKEN_KEY);
}

export function getStaffToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STAFF_TOKEN_KEY);
}

export function setStaffToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(STAFF_TOKEN_KEY, token);
  else window.localStorage.removeItem(STAFF_TOKEN_KEY);
}

async function apiFetch<T>(
  path: string,
  roleScope: "student" | "ta" | "public",
  init: RequestInit = {}
): Promise<T> {
  const token =
    roleScope === "student"
      ? getStudentToken()
      : roleScope === "ta"
        ? getStaffToken()
        : null;

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof payload?.message === "string"
        ? payload.message
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return payload as T;
}

// --- Public LAN Lab PC Pairing & No-Phone Request ---

export async function fetchPcStatus(deskCode: string): Promise<PcPairingStatus> {
  return apiFetch(`/pc/${encodeURIComponent(deskCode)}/status`, "public");
}

export async function requestManualCheckin(
  deskCode: string,
  params: { nim: string; name: string }
): Promise<{ pending_request: PendingCheckinRequest }> {
  return apiFetch(`/pc/${encodeURIComponent(deskCode)}/manual-checkin-request`, "public", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function cancelManualCheckin(deskCode: string): Promise<{ message: string }> {
  return apiFetch(`/pc/${encodeURIComponent(deskCode)}/manual-checkin-cancel`, "public", {
    method: "POST",
  });
}

// --- Student Auth & Actions ---

export async function studentLogin(params: {
  nim: string;
  name?: string;
}): Promise<{ token: string; user: LabUser; active_ticket: TicketItem | null }> {
  const data = await apiFetch<{
    token: string;
    user: LabUser;
    active_ticket: TicketItem | null;
  }>("/auth/student/login", "public", {
    method: "POST",
    body: JSON.stringify(params),
  });
  setStudentToken(data.token);
  return data;
}

export async function fetchStudentMe(): Promise<{
  user: LabUser;
  active_ticket: TicketItem | null;
}> {
  return apiFetch("/student/me", "student");
}

export async function bindDesk(deskCode: string): Promise<{ user: LabUser }> {
  return apiFetch("/student/desks/bind", "student", {
    method: "POST",
    body: JSON.stringify({ desk_code: deskCode }),
  });
}

export async function unbindDesk(): Promise<{ user: LabUser }> {
  return apiFetch("/student/desks/unbind", "student", { method: "POST" });
}

export async function submitStudentTicket(params: {
  module: string;
  error_log: string;
}): Promise<{ timed_out: boolean; ticket: TicketItem }> {
  return apiFetch("/student/tickets", "student", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export async function markSelfResolved(
  ticketId: number
): Promise<{ ticket: TicketItem }> {
  return apiFetch(`/student/tickets/${ticketId}/self-resolve`, "student", {
    method: "POST",
  });
}

export async function joinQueue(
  ticketId: number
): Promise<{ embedding_source: string; ticket: TicketItem }> {
  return apiFetch(`/student/tickets/${ticketId}/join-queue`, "student", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

// --- Staff / TA Auth & Actions ---

export async function staffLogin(params: {
  code: string;
  password: string;
}): Promise<{ token: string; user: LabUser }> {
  const data = await apiFetch<{ token: string; user: LabUser }>(
    "/auth/staff/login",
    "public",
    {
      method: "POST",
      body: JSON.stringify(params),
    }
  );
  setStaffToken(data.token);
  return data;
}

export async function fetchStaffMe(): Promise<{ user: LabUser }> {
  return apiFetch("/ta/me", "ta");
}

export async function fetchTaLabMap(): Promise<LabSnapshot> {
  return apiFetch("/ta/lab-map", "ta");
}

export async function approveCheckinRequest(
  requestId: number
): Promise<{ message: string; snapshot: LabSnapshot }> {
  return apiFetch(`/ta/checkin-requests/${requestId}/approve`, "ta", {
    method: "POST",
  });
}

export async function declineCheckinRequest(
  requestId: number
): Promise<{ message: string; snapshot: LabSnapshot }> {
  return apiFetch(`/ta/checkin-requests/${requestId}/decline`, "ta", {
    method: "POST",
  });
}

export async function claimCluster(
  clusterId: number
): Promise<{ snapshot: LabSnapshot }> {
  return apiFetch(`/ta/clusters/${clusterId}/claim`, "ta", { method: "POST" });
}

export async function resolveCluster(
  clusterId: number
): Promise<{ snapshot: LabSnapshot }> {
  return apiFetch(`/ta/clusters/${clusterId}/resolve`, "ta", {
    method: "POST",
  });
}

export async function claimSingleTicket(
  ticketId: number
): Promise<{ snapshot: LabSnapshot }> {
  return apiFetch(`/ta/tickets/${ticketId}/claim`, "ta", { method: "POST" });
}

export async function resolveSingleTicket(
  ticketId: number
): Promise<{ snapshot: LabSnapshot }> {
  return apiFetch(`/ta/tickets/${ticketId}/resolve`, "ta", { method: "POST" });
}

export async function resetStaffSession(): Promise<{
  message: string;
  snapshot: LabSnapshot;
}> {
  return apiFetch("/ta/session/reset", "ta", { method: "POST" });
}
