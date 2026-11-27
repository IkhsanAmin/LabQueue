export type UserRole = "student" | "ta";
export type TicketStatus = "hinting" | "queued" | "claimed" | "resolved" | "self_resolved";
export type DeskVisualStatus = "empty" | "active" | "hinting" | "queued" | "clustered" | "claimed";

export interface LabUser {
  id: number;
  identifier: string;
  name: string;
  role: UserRole;
  desk_code: string | null;
  desk_row: number | null;
  desk_col: number | null;
  bound_at: string | null;
}

export interface PendingCheckinRequest {
  id: number;
  desk_code: string;
  desk_row?: number;
  desk_col?: number;
  student_nim: string;
  student_name: string;
  status?: string;
  created_at: string | null;
}

export interface PcPairingStatus {
  desk_code: string;
  row: number;
  col: number;
  status: "empty" | "pending_approval" | "bound";
  token: string | null;
  user: LabUser | null;
  pending_request: PendingCheckinRequest | null;
}

export interface TicketItem {
  id: number;
  desk_code: string;
  desk_row: number;
  desk_col: number;
  student_id: number;
  student_name?: string | null;
  student_nim?: string | null;
  module: string;
  error_log: string;
  socratic_hint: string | null;
  hint_source: string | null;
  status: TicketStatus;
  cluster_id: number | null;
  cluster_label: string | null;
  cluster_desk_codes?: string[];
  cluster_similarity?: number | null;
  claimed_by_name: string | null;
  wait_minutes: number;
  hint_seconds_left: number;
  hint_expires_at: string | null;
  queued_at: string | null;
  claimed_at: string | null;
}

export interface DeskCell {
  code: string;
  row: number;
  col: number;
  visual_status: DeskVisualStatus;
  occupant: {
    id: number;
    identifier: string;
    name: string;
  } | null;
  pending_request: PendingCheckinRequest | null;
  cluster_label: string | null;
  ticket: TicketItem | null;
}

export interface ClusterItem {
  id: number;
  label: string;
  module: string;
  avg_similarity: number;
  status: "queued" | "claimed";
  claimed_by_name: string | null;
  desk_codes: string[];
  max_wait_minutes: number;
  tickets: TicketItem[];
}

export interface LabSnapshot {
  desks: DeskCell[];
  pending_checkin_requests: PendingCheckinRequest[];
  clusters: ClusterItem[];
  single_tickets: TicketItem[];
  stats: {
    active_queue_count: number;
    avg_wait_minutes: number;
    self_resolved_count: number;
    active_pc_count: number;
    gemini_configured: boolean;
  };
  updated_at: string;
}
