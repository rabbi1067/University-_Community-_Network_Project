export interface ScopedAssociation {
  id: string;
  slug: string;
  name: string;
  roleCode: string;
}

export interface MeResponse {
  userId: string;
  email: string;
  status: string;
  displayName: string;
  phone?: string;
  avatarUrl?: string;
  verificationStatus: string;
  bloodGroup?: string;
  presentAddress?: string;
  departmentName?: string;
  batchLabel?: string;
  homeDistrict?: string;
  homeUpazila?: string;
  primaryAssociationId?: string;
  primaryAssociationName?: string;
  roles: string[];
  permissions: string[];
  scopedAssociations?: ScopedAssociation[];
  createdAt?: string;
  profileIncomplete?: boolean;
  profileDaysRemaining?: number;
  profileGateLocked?: boolean;
  missingProfileFields?: string[];
  demoMode?: boolean;
}

export interface Association {
  id: string;
  slug: string;
  name: string;
  level?: string;
  status: string;
  membershipOpen?: boolean;
  joinable?: boolean;
  description?: string;
  mission?: string;
  missionPoints?: string[];
  vision?: string;
  visionPoints?: string[];
  goals?: Array<string | { text: string; pillar?: string }>;
  responsibilities?: Array<{ title: string; tag?: string; detail: string }>;
  coverImageUrl?: string | null;
  motto?: string;
  foundedYear?: string;
}

export interface EventItem {
  id: string;
  associationId?: string;
  associationName?: string;
  title: string;
  venue: string;
  description?: string;
  guests?: string;
  highlights?: string;
  startsAt: string;
  endsAt?: string;
  day?: string;
  month?: string;
  capacity?: number;
  registeredCount?: number;
  status: string;
  coverImageUrl?: string | null;
}

export interface CampaignItem {
  id: string;
  associationId?: string;
  associationName?: string;
  title: string;
  description?: string;
  serviceArea?: string;
  goalAmount?: number;
  raisedAmount?: number;
  raised?: string;
  progress?: number;
  scope?: string;
  status: string;
  coverImageUrl?: string | null;
}

export interface NoticeItem {
  id: string;
  associationId?: string | null;
  associationName?: string;
  title: string;
  body: string;
  audience?: string;
  status?: string;
  urgent?: boolean;
  pinned?: boolean;
  publishAt?: string;
  publishedAt?: string;
  createdAt?: string;
  coverImageUrl?: string | null;
}

export interface BloodCallItem {
  id: string;
  associationId?: string;
  associationName?: string;
  bloodGroup: string;
  hospital: string;
  coarseLocation?: string;
  neededBy?: string;
  status: string;
  requesterName?: string;
  contactPhone?: string;
  contactEmail?: string;
  notes?: string;
  donorCount?: number;
  createdAt?: string;
}

export interface CareerItem {
  id: string;
  title: string;
  employer: string;
  listingType: string;
  location?: string;
  skills?: string;
  stipend?: string;
  isPublic?: boolean;
  description?: string;
  applicationUrl?: string;
  deadline?: string;
  status?: string;
  coverImageUrl?: string | null;
  createdAt?: string;
}

export interface BlogPostItem {
  id: string;
  associationId?: string;
  associationName?: string;
  authorName?: string;
  title: string;
  category: string;
  caption?: string;
  location?: string;
  eventDate?: string;
  tags?: string[];
  images?: string[];
  coverImageUrl?: string | null;
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
  createdAt?: string;
}

export interface AdminUserItem {
  userId: string;
  email: string;
  status: string;
  studentNumber?: string;
  displayName?: string;
  departmentName?: string;
  batchLabel?: string;
  phone?: string;
  roleCode?: string;
  associationId?: string;
  associationName?: string;
  homeDistrict?: string;
  homeUpazila?: string;
  bloodGroup?: string;
  presentAddress?: string;
  verificationStatus?: string;
  createdAt?: string;
}

export interface MemberItem {
  id: string;
  userId: string;
  associationId: string;
  associationName?: string;
  displayName?: string;
  email?: string;
  phone?: string;
  membershipNumber?: string;
  roleCode?: string;
  delegatedRole?: string;
  district?: string;
  upazila?: string;
  status: string;
  reason?: string;
  createdAt?: string;
}

export interface AuditLogItem {
  id: string;
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  targetLabel?: string;
  associationId?: string;
  associationName?: string;
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  targetName?: string;
  reason?: string;
  targetRoute?: string;
  ipAddress?: string;
  userAgent?: string;
  beforeData?: string;
  afterData?: string;
  occurredAt: string;
}
