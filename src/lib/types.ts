/** Response shapes of the KickOff Arena API (only the fields the UI reads). */

export interface Ref {
  _id: string;
  username: string;
  role?: string;
  email?: string;
}

export interface RecordStats {
  played: number;
  wins: number;
  losses: number;
  draws: number;
  goalsFor: number;
  goalsAgainst: number;
}

export interface Achievement {
  title: string;
  tournament?: string;
  placement?: number;
  verified: boolean;
  awardedAt: string;
}

export interface Profile {
  _id: string;
  user: string;
  userId?: string;
  username: string;
  fullName?: string;
  avatarUrl?: string;
  coverUrl?: string;
  country?: string;
  state?: string;
  city?: string;
  phone?: string;
  platform?: string;
  efootballId?: string;
  bio?: string;
  experienceYears?: number;
  elo: number;
  peakElo?: number;
  currentStreak?: number;
  bestStreak?: number;
  tournamentsPlayed?: number;
  tournamentsWon?: number;
  followersCount?: number;
  followingCount?: number;
  profileCompleted?: boolean;
  casual?: RecordStats;
  competitive?: RecordStats;
  achievements?: Achievement[];
  rank?: number | null;
  competitiveWinRate?: number;
  casualWinRate?: number;
  winRate?: number;
  totals?: { played: number; wins: number; losses: number; draws: number };
  completion?: { percent: number; missing: string[] };
  role?: string;
  memberSince?: string;
  viewer?: { isFollowing: boolean; friendship: "none" | "friends" | "request_sent" | "request_received"; friendshipId?: string };
}

export interface Side {
  users: Ref[];
  registration?: string;
  score: number | null;
}

export interface MatchResult {
  _id: string;
  submittedBy: Ref;
  submitterSide: number;
  scoreA: number;
  scoreB: number;
  penaltyWinnerSide?: number | null;
  notes?: string;
  status: string;
  respondedBy?: Ref;
  disputeReason?: string;
  resolvedBy?: Ref;
  resolutionNote?: string;
  createdAt: string;
  autoConfirmAt?: string;
}

export interface Evidence {
  _id: string;
  url: string;
  caption?: string;
  uploadedBy: Ref;
  createdAt: string;
}

export interface Match {
  _id: string;
  category: string;
  matchType: string;
  platform: string;
  room?: string | { _id: string; title: string };
  tournament?: { _id: string; name: string; slug?: string; organizer?: string };
  tournamentMatch?: string;
  sides: Side[];
  status: string;
  winnerSide?: number | null;
  penaltyWinnerSide?: number | null;
  eloChanges?: { user: string; before: number; after: number }[];
  scheduledAt?: string;
  confirmedAt?: string;
  createdAt: string;
  results?: MatchResult[];
  evidence?: Evidence[];
  profiles?: { user: string; efootballId?: string; elo: number }[];
  viewer?: { side: number | null; canModerate: boolean; isParticipant: boolean };
}

export interface Room {
  _id: string;
  title: string;
  matchType: string;
  platform: string;
  description?: string;
  requirements?: string;
  visibility: string;
  status: string;
  owner: Ref;
  capacity: number;
  participantCount: number;
  minElo?: number;
  match?: string;
  gameRoomId?: string;
  gameRoomPassword?: string;
  inviteCode?: string;
  hasCredentials?: boolean;
  createdAt: string;
  participants?: { id: string; username: string; isOwner: boolean; team: number; joinedAt: string; profile?: { platform?: string; efootballId?: string; elo: number; avatarUrl?: string } }[];
  viewer?: { isOwner: boolean; isParticipant: boolean; isInvited: boolean };
}

export interface Tournament {
  _id: string;
  name: string;
  slug: string;
  bannerUrl?: string;
  description?: string;
  gameVersion?: string;
  platform: string;
  format: string;
  maxParticipants: number;
  groupSize?: number;
  advancePerGroup?: number;
  registrationStart: string;
  registrationDeadline: string;
  startDate: string;
  entryFee: number;
  prizePool: number;
  prizeSplits?: { placement: number; amount: number }[];
  rules?: string;
  eligibility?: string;
  minElo?: number;
  stateRestriction?: string;
  organizer: Ref;
  managers?: Ref[] | string[];
  status: string;
  rejectionReason?: string;
  cancelledReason?: string;
  registeredCount: number;
  bracketGenerated?: boolean;
  currentRound?: number;
  finalStandings?: { registration: string; placement: number; label: string }[];
  featured?: boolean;
  createdAt: string;
  completedAt?: string;
  winner?: { _id: string; user: string; displayName: string } | string;
  viewer?: { canManage: boolean; registration: Registration | null };
}

export interface Registration {
  _id: string;
  tournament: string | Partial<Tournament>;
  user: string | Ref;
  partner?: string | Ref;
  displayName: string;
  teamName?: string;
  status: string;
  seed?: number;
  group?: string;
  eliminated?: boolean;
  finalPlacement?: number;
  transaction?: string;
  confirmedAt?: string;
  createdAt: string;
}

export interface Fixture {
  _id: string;
  stage: string;
  roundNumber: number;
  round: string;
  position: number;
  group?: string;
  sideA: { _id: string; displayName: string; user: string; seed?: number } | null;
  sideB: { _id: string; displayName: string; user: string; seed?: number } | null;
  isBye: boolean;
  match?: string;
  status: string;
  scheduledAt?: string;
  scoreA?: number;
  scoreB?: number;
  winner: { _id: string; displayName: string } | null;
}

export interface Round {
  _id: string;
  stage: string;
  number: number;
  name: string;
  group?: string;
  status: string;
}

export interface StandingRow {
  id: string;
  displayName?: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

export interface Bracket {
  rounds: Round[];
  matches: Fixture[];
  standings?: Record<string, StandingRow[]> | null;
}

export interface Post {
  _id: string;
  author: Ref;
  authorProfile?: { fullName?: string; avatarUrl?: string; elo?: number };
  category: string;
  content: string;
  images: string[];
  tournament?: { _id: string; name: string } | string;
  likesCount: number;
  commentsCount: number;
  hidden: boolean;
  likedByMe?: boolean;
  isMine?: boolean;
  createdAt: string;
}

export interface Comment {
  _id: string;
  author: Ref;
  authorProfile?: { avatarUrl?: string };
  content: string;
  createdAt: string;
  isMine?: boolean;
}

export interface Transaction {
  _id: string;
  user?: Ref;
  tournament?: { _id: string; name: string };
  registration?: string;
  amount: number;
  commissionAmount?: number;
  refundedAmount?: number;
  failureReason?: string;
  currency: string;
  status: string;
  purpose?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  method?: string;
  flagged?: boolean;
  receipt?: string;
  paidAt?: string;
  createdAt: string;
}

export interface Refund {
  _id: string;
  transaction: string | Transaction;
  user?: Ref;
  tournament?: { _id: string; name: string };
  amount: number;
  reason: string;
  status: string;
  reviewNote?: string;
  reviewedBy?: Ref;
  createdAt: string;
}

export interface Prize {
  _id: string;
  tournament?: { _id: string; name: string };
  recipient?: Ref;
  registration?: string;
  placement: number;
  amount: number;
  status: string;
  payoutReference?: string;
  payoutMethod?: string;
  note?: string;
  requestedBy?: Ref;
  approvedBy?: Ref;
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}
