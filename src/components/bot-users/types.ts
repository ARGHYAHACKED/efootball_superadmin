import { SocketEvent } from "@kickoff/shared";
import { useEffect, useRef } from "react";
import { useSocketEvent } from "@/lib/socket";

export type HostGroup = "A" | "B" | "C";
export type RoomState = "none" | "open" | "occupied";

export interface HostRow {
  _id: string;
  code: string;
  number: number;
  username: string;
  displayName: string;
  avatarUrl?: string;
  active: boolean;
  accountStatus: string;
  group: HostGroup;
  onShift: boolean;
  autoOpenRoom: boolean;
  room: { _id: string; status: string; participantCount: number; capacity: number; expiresAt?: string; title: string } | null;
  roomState: RoomState;
  waiting: boolean;
  playersJoined: number;
  matchesPlayed: number;
  roomsOpened: number;
  unreadNotifications: number;
  lastActivityAt?: string;
}

export interface ShiftInfo {
  group: HostGroup;
  paused: boolean;
  startedAt: string | null;
  endsAt: string | null;
  nextGroup: HostGroup | null;
  shiftHours: number;
  lastTickAt?: string;
  lastRotationAt?: string;
  pausedAt?: string;
  groups?: { group: HostGroup; accounts: number; active: number; nextStartAt: string | null }[];
}

export interface HostSummary {
  total: number;
  active: number;
  inactive: number;
  activeRooms: number;
  openRooms: number;
  occupiedRooms: number;
  waiting: number;
  playersJoined: number;
  matches: number;
  unreadNotifications: number;
  shift: ShiftInfo;
}

export interface RoomParticipant {
  id: string;
  username: string;
  isOwner: boolean;
  team: number;
  joinedAt: string;
  officialHost?: boolean;
  profile?: { avatarUrl?: string; elo?: number; efootballId?: string; platform?: string };
}

export interface HostRoom {
  _id: string;
  title: string;
  status: string;
  matchType: string;
  platform: string;
  visibility: string;
  description?: string;
  requirements?: string;
  capacity: number;
  participantCount: number;
  gameRoomId?: string;
  gameRoomPassword?: string;
  match?: string;
  createdAt: string;
  expiresAt?: string;
  closedAt?: string;
  participants?: RoomParticipant[];
}

export interface HostDetail {
  _id: string;
  code: string;
  number: number;
  group: HostGroup;
  active: boolean;
  displayName: string;
  avatarUrl?: string;
  bio: string;
  notes: string;
  autoOpenRoom: boolean;
  roomTemplate: { title?: string; platform: string; description: string; requirements?: string };
  user: { _id: string; username: string; status: string; statusReason?: string; createdAt: string };
  createdAt: string;
  updatedAt: string;
  lastActivityAt?: string;
  counts: { roomsOpened: number; playersJoined: number; matchesPlayed: number; unreadNotifications: number };
  shift: { onShift: boolean; currentGroup: HostGroup; paused: boolean; nextStartAt: string | null; currentEndsAt: string | null };
  room: HostRoom | null;
  lastRoom: { _id: string; title: string; status: string; createdAt: string; closedAt?: string } | null;
  classification: string;
}

export const GROUP_RANGE: Record<HostGroup, string> = { A: "HOST-001 – 016", B: "HOST-017 – 032", C: "HOST-033 – 048" };

export const ROOM_STATE_LABEL: Record<RoomState, string> = { none: "No room", open: "Room open", occupied: "Occupied" };

/** Reload when the API reports host changes, and every 30 s while the tab is visible. */
export function useHostsLive(reload: () => unknown, code?: string) {
  const ref = useRef(reload);
  useEffect(() => { ref.current = reload; });
  useSocketEvent<{ code?: string }>(SocketEvent.HOST_UPDATED, (p) => {
    if (!code || !p?.code || p.code === code) void ref.current();
  });
  useSocketEvent<{ code?: string }>(SocketEvent.HOST_JOINED, (p) => {
    if (!code || p?.code === code) void ref.current();
  });
  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") void ref.current(); };
    const timer = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
}
