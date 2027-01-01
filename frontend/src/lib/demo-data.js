// Demo Simulation Data & In-Memory Router (ONLY used when user chooses Demo Preview or backend is offline!)
// Explicitly labeled "Demo Simulation — Not real authentication or authorization."
const DEMO_KEY = 'ucn-demo-role';

export const DIVISION_DISTRICTS = {
  dhaka:      ['Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Manikganj', 'Munshiganj', 'Narsingdi', 'Faridpur', 'Gopalganj', 'Madaripur', 'Rajbari', 'Shariatpur', 'Kishoreganj'],
  rajshahi:   ['Rajshahi', 'Bogura', 'Joypurhat', 'Naogaon', 'Natore', 'Chapainawabganj', 'Pabna', 'Sirajganj'],
  chattogram: ['Chattogram', 'Cox\'s Bazar', 'Cumilla', 'Feni', 'Brahmanbaria', 'Noakhali', 'Lakshmipur', 'Chandpur', 'Rangamati', 'Khagrachhari', 'Bandarban'],
  khulna:     ['Khulna', 'Bagerhat', 'Satkhira', 'Jashore', 'Jhenaidah', 'Magura', 'Narail', 'Kushtia', 'Chuadanga', 'Meherpur'],
  rangpur:    ['Rangpur', 'Dinajpur', 'Kurigram', 'Gaibandha', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Thakurgaon'],
  barishal:   ['Barishal', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur', 'Barguna'],
  sylhet:     ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  mymensingh: ['Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur'],
};

const ASSOCS = [
  {
    id: '00000000-0000-0000-0002-000000000001', slug: 'dhaka', name: 'Dhaka Association', status: 'ACTIVE', membershipOpen: true, foundedYear: '2018',
    motto: 'Unity, Service & Student Excellence',
    description: 'Official regional student community representing all 13 districts of Dhaka division at Southeast University — uniting undergraduates, seniors, and working alumni.',
    mission: 'To stand beside every Dhaka division student from orientation day to graduation. We coordinate practical academic mentorship, verified emergency blood donations, seasonal welfare drives, and safe campus onboarding so no student feels alone during university life.',
    missionPoints: [
      'Rapid 24/7 emergency blood donor & hospital coordination across Dhaka',
      'Peer-led course guidance, exam prep circles, and lab/project mentorship',
      'Transparent student welfare support and annual winter relief campaigns',
    ],
    vision: 'To build the most organized, trustworthy, and career-focused regional network at Southeast University — connecting current students directly with senior engineers, executives, researchers, and alumni leaders from Dhaka division.',
    visionPoints: [
      'Bridge every incoming batch with verified mentors from CSE, SE, EEE, BBA & Law',
      'Launch dedicated district chapters across all 13 districts under one charter',
      'Create a lasting internship, job referral & higher-study scholarship pipeline',
    ],
    goals: [
      { text: 'Organize at least 2 verified blood donation & winter relief drives every semester', pillar: 'Welfare' },
      { text: 'Host Freshers Reception, Pitha Utsab, career talks & inter-batch sports annually', pillar: 'Community' },
      { text: 'Grow active verified member & alumni participation across all 13 districts', pillar: 'Network' },
      { text: 'Maintain transparent committee elections, event records & maker-checker finance', pillar: 'Governance' },
    ],
    responsibilities: [
      { title: 'Student Welfare & Blood Desk', tag: '24/7 Aid', detail: 'Coordinate urgent blood donor matching, hospital visits, medical support referrals, and annual winter blanket distribution for families in need.' },
      { title: 'Academic & Career Mentorship', tag: 'Growth', detail: 'Pair juniors with senior mentors and alumni for Spring Boot, programming, IELTS, research teams, CV reviews, and mock interviews.' },
      { title: 'Culture, Picnics & Sports', tag: 'Events', detail: 'Plan Freshers Reception, cultural evenings, annual river picnics, Ramadan iftar gatherings, and friendly cricket/football tournaments.' },
      { title: 'Newcomer & Housing Help', tag: 'Support', detail: 'Guide newly admitted students with trusted mess/hostel listings near Tejgaon and Banani, commute routes, and campus paperwork.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000002', slug: 'rajshahi', name: 'Rajshahi Association', status: 'ACTIVE', membershipOpen: true, foundedYear: '2019',
    motto: 'Brotherhood Beyond Borders',
    description: 'Vibrant student & alumni community uniting all 8 districts of Rajshahi division at Southeast University with strong cultural pride and peer support.',
    mission: 'To create a welcoming second home in Dhaka where students from Rajshahi division support each other academically, emotionally, and socially. From bus-terminal guidance for freshers to rapid blood donor matching, we put student solidarity first.',
    missionPoints: [
      'Maintain an active cross-district blood donor roster in both Dhaka & Rajshahi',
      'Assist newcomers arriving from northern districts with verified housing & campus advice',
      'Preserve regional traditions through annual festivals, Padma picnic & mango meetups',
    ],
    vision: 'To empower graduates of Rajshahi division to excel in technology, business, law, and higher studies through an enduring bridge between campus juniors, senior mentors, and established alumni across the country.',
    visionPoints: [
      'Strengthen internship & job referral ties with alumni in leading BD tech firms',
      'Build self-sustaining scholarship & textbook relief funds for deserving students',
      'Develop ethical student leaders who represent all 8 districts transparently',
    ],
    goals: [
      { text: 'Host the annual Padma picnic, Pitha Utsab & Freshers Welcome with 150+ attendees', pillar: 'Heritage' },
      { text: 'Run semester-wise career workshops, CV clinics & alumni mock interview sessions', pillar: 'Career' },
      { text: 'Expand student welfare & textbook relief coverage for financially needy peers', pillar: 'Welfare' },
      { text: 'Keep district representatives active across all 8 districts of Rajshahi division', pillar: 'Network' },
    ],
    responsibilities: [
      { title: 'Emergency Welfare & Blood', tag: '24/7 Aid', detail: 'Fast donor coordination across Dhaka and Rajshahi medical hospitals alongside private peer support during emergencies.' },
      { title: 'Heritage & Cultural Programs', tag: 'Tradition', detail: 'Organize Pitha Utsab, Padma Riverbank picnic, seasonal mango meetups, and Freshers Welcome celebrations.' },
      { title: 'Career & Alumni Bridge', tag: 'Career', detail: 'Connect undergraduates with Rajshahi alumni for internships, Java/web mentoring, SOP feedback, and job referrals.' },
      { title: 'Housing & Arrival Care', tag: 'Support', detail: 'Help new students find safe messes, understand Dhaka transport, and adjust smoothly to Southeast University life.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000003', slug: 'chattogram', name: 'Chattogram Association', status: 'ONBOARDING', membershipOpen: false, foundedYear: '2026',
    motto: 'Strength in Community',
    description: 'Uniting SEU students from all 11 districts of Chattogram division. Committee onboarding underway.',
    mission: 'Connect coastal & hill-tract students for mutual support, culture, and campus success.',
    vision: 'Become the strongest regional student & alumni bridge for Chattogram division at SEU.',
    goals: ['Appoint inaugural executive committee', 'Launch verified blood donor registry', 'Host first division meetup in Dhaka'],
    responsibilities: [
      { title: 'Welfare & Blood', detail: 'Shared emergency calls & student support.' },
      { title: 'Freshers Help', detail: 'Accommodation & Dhaka city orientation.' },
      { title: 'Cultural Nights', detail: 'Mezban, music & heritage celebrations.' },
      { title: 'Alumni Bridge', detail: 'Career mentorship & job referrals.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000004', slug: 'khulna', name: 'Khulna Association', status: 'ONBOARDING', membershipOpen: false, foundedYear: '2026',
    motto: 'Together We Rise',
    description: 'Upcoming association for students across all 10 districts of Khulna division.',
    mission: 'Build close peer support for Khulna students studying away from home in Dhaka.',
    vision: 'Foster academic excellence, welfare service, and lifelong alumni ties.',
    goals: ['Form founding student committee', 'Open membership intake', 'Organize welcome seminar & blood drive'],
    responsibilities: [
      { title: 'Peer Support', detail: 'Guidance for new arrivals from Khulna.' },
      { title: 'Blood Network', detail: 'Cross-division emergency response.' },
      { title: 'Study Circles', detail: 'Course notes & senior tutoring.' },
      { title: 'Community Events', detail: 'Seasonal gatherings & sports.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000005', slug: 'rangpur', name: 'Rangpur Association', status: 'ONBOARDING', membershipOpen: false, foundedYear: '2026',
    motto: 'Warmth, Service & Unity',
    description: 'Upcoming community for students from all 8 districts of Rangpur division.',
    mission: 'Stand beside students from northern districts with welfare, mentorship, and winter relief.',
    vision: 'Create impactful social projects connecting campus energy back to home communities.',
    goals: ['Establish winter relief & blanket fund', 'Onboard committee volunteers', 'Host northern cultural showcase'],
    responsibilities: [
      { title: 'Relief Drives', detail: 'Annual winter clothing campaigns.' },
      { title: 'Welfare Desk', detail: 'Student emergencies & blood calls.' },
      { title: 'Mentorship', detail: 'Department-wise senior guidance.' },
      { title: 'Events', detail: 'Annual tour, picnic & freshers day.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000006', slug: 'barishal', name: 'Barishal Association', status: 'ONBOARDING', membershipOpen: false, foundedYear: '2026',
    motto: 'Rooted in Brotherhood',
    description: 'Upcoming association uniting SEU students across all 6 districts of Barishal division.',
    mission: 'Offer friendly campus onboarding, trusted welfare support, and shared memories.',
    vision: 'Grow an active, transparent student community across Barishal division.',
    goals: ['Launch district representatives list', 'Activate emergency blood group', 'Plan inaugural river-side picnic'],
    responsibilities: [
      { title: 'Onboarding', detail: 'Help juniors find housing & campus info.' },
      { title: 'Blood & Aid', detail: 'Coordinated donor & welfare help.' },
      { title: 'Culture', detail: 'Regional traditions & gatherings.' },
      { title: 'Career Prep', detail: 'Alumni talks & internship tips.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000007', slug: 'sylhet', name: 'Sylhet Association', status: 'ONBOARDING', membershipOpen: false, foundedYear: '2026',
    motto: 'Harmony & Leadership',
    description: 'Upcoming association for students from all 4 districts of Sylhet division.',
    mission: 'Keep Sylhet students connected through culture, service, and career mentorship.',
    vision: 'Inspire confident leaders backed by a supportive alumni & student network.',
    goals: ['Appoint division coordinators', 'Build verified member directory', 'Launch tea-town cultural evening'],
    responsibilities: [
      { title: 'Welfare', detail: 'Urgent blood & student assistance.' },
      { title: 'Culture', detail: 'Festivals, music & annual meetups.' },
      { title: 'Mentorship', detail: 'IELTS, research & career coaching.' },
      { title: 'Alumni', detail: 'Long-term networking & referrals.' },
    ],
  },
  {
    id: '00000000-0000-0000-0002-000000000008', slug: 'mymensingh', name: 'Mymensingh Association', status: 'ONBOARDING', membershipOpen: false, foundedYear: '2026',
    motto: 'Care, Culture & Growth',
    description: 'Upcoming association serving students from all 4 districts of Mymensingh division.',
    mission: 'Make campus life warmer and easier through peer care, study help, and joint events.',
    vision: 'Connect every Mymensingh student and alumnus into one reliable university family.',
    goals: ['Form founding executive team', 'Start open blood & volunteer roster', 'Host freshers orientation'],
    responsibilities: [
      { title: 'Student Care', detail: 'Housing, transit & newcomer support.' },
      { title: 'Volunteering', detail: 'Campus drives & relief teamwork.' },
      { title: 'Academics', detail: 'Note sharing & senior prep sessions.' },
      { title: 'Events', detail: 'Annual reunion, picnic & sports.' },
    ],
  },
];

export const DEMO_ACCOUNTS = [
  {
    key: 'student',
    label: 'Student',
    subtitle: 'Verified · Dhaka Association',
    userId: 'demo-u-student',
    email: 'farhana.cse@seu.edu.bd',
    phone: '01755-667788',
    displayName: 'Farhana Islam',
    studentNumber: '2023200000101',
    verificationStatus: 'VERIFIED',
    roles: ['STUDENT'],
    permissions: ['ASSOCIATION_READ', 'MEMBERS_APPLY'],
    associations: [{ id: ASSOCS[0].id, slug: 'dhaka', name: 'Dhaka Association', roleCode: 'STUDENT' }],
  },
  {
    key: 'committee',
    label: 'Committee Member',
    subtitle: 'Rajshahi Association · Events & Tasks',
    userId: 'demo-u-committee',
    email: 'rafiq.bba@seu.edu.bd',
    phone: '01911-998877',
    displayName: 'Rafiq Hasan',
    studentNumber: '2022200000214',
    verificationStatus: 'VERIFIED',
    roles: ['COMMITTEE_MEMBER'],
    permissions: ['ASSOCIATION_READ', 'MEMBERS_READ', 'VOLUNTEER_MANAGE', 'FINANCE_MANAGE'],
    associations: [{ id: ASSOCS[1].id, slug: 'rajshahi', name: 'Rajshahi Association', roleCode: 'COMMITTEE_MEMBER' }],
  },
  {
    key: 'dhaka_admin',
    label: 'Dhaka Assoc. Admin',
    subtitle: 'Dhaka Admin · Approvals & Committee',
    userId: 'demo-u-dhaka-admin',
    email: 'dhaka.admin@seu.edu.bd',
    phone: '01722-334455',
    displayName: 'Kamrul Hasan',
    studentNumber: '2021200000044',
    verificationStatus: 'VERIFIED',
    roles: ['ASSOCIATION_ADMIN'],
    permissions: ['ASSOCIATION_READ', 'MEMBERS_READ', 'MEMBERS_DECIDE', 'COMMITTEE_MANAGE', 'NOTICE_MANAGE', 'EVENT_MANAGE', 'CAMPAIGN_MANAGE', 'VOLUNTEER_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE', 'FINANCE_MANAGE', 'FINANCE_APPROVE', 'AUDIT_READ'],
    associations: [{ id: ASSOCS[0].id, slug: 'dhaka', name: 'Dhaka Association', roleCode: 'ASSOCIATION_ADMIN' }],
  },
  {
    key: 'assoc_admin',
    label: 'Rajshahi Assoc. Admin',
    subtitle: 'Rajshahi Admin · Approvals & Management',
    userId: 'demo-u-assoc-admin',
    email: 'tanvir.admin@seu.edu.bd',
    phone: '01611-445566',
    displayName: 'Tanvir Ahmed',
    studentNumber: '2021200000089',
    verificationStatus: 'VERIFIED',
    roles: ['ASSOCIATION_ADMIN'],
    permissions: ['ASSOCIATION_READ', 'MEMBERS_READ', 'MEMBERS_DECIDE', 'COMMITTEE_MANAGE', 'NOTICE_MANAGE', 'EVENT_MANAGE', 'CAMPAIGN_MANAGE', 'VOLUNTEER_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE', 'FINANCE_MANAGE', 'FINANCE_APPROVE', 'AUDIT_READ'],
    associations: [{ id: ASSOCS[1].id, slug: 'rajshahi', name: 'Rajshahi Association', roleCode: 'ASSOCIATION_ADMIN' }],
  },
  {
    key: 'central_admin',
    label: 'Central Admin',
    subtitle: 'University-wide · Verifications & Moderation',
    userId: 'demo-u-central',
    email: 'central.mod@seu.edu.bd',
    phone: '01710-001122',
    displayName: 'Nusrat Jahan',
    studentNumber: 'SEU-STAFF-014',
    verificationStatus: 'VERIFIED',
    roles: ['CENTRAL_ADMIN'],
    permissions: ['ASSOCIATION_READ', 'ASSOCIATION_MANAGE', 'MEMBERS_READ', 'MEMBERS_DECIDE', 'VERIFICATION_DECIDE', 'USER_MANAGE', 'COMMITTEE_MANAGE', 'NOTICE_MANAGE', 'EVENT_MANAGE', 'CAMPAIGN_MANAGE', 'CAMPAIGN_APPROVE', 'VOLUNTEER_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE', 'MODERATION_MANAGE', 'FINANCE_MANAGE', 'FINANCE_APPROVE', 'OPPORTUNITY_MODERATE', 'AUDIT_READ'],
    associations: ASSOCS.map((a) => ({ id: a.id, slug: a.slug, name: a.name, roleCode: 'CENTRAL_SCOPE' })),
  },
  {
    key: 'alumni_demo',
    label: 'Verified Alumni',
    subtitle: 'Graduated · View-only for Student Events',
    userId: 'demo-u-alumni',
    email: 'ariful.alumni@seu.edu.bd',
    phone: '01715-220011',
    displayName: 'Ariful Rahman',
    studentNumber: '2018200000012',
    verificationStatus: 'VERIFIED',
    roles: ['ALUMNI'],
    permissions: ['ASSOCIATION_READ'],
    associations: [{ id: ASSOCS[0].id, slug: 'dhaka', name: 'Dhaka Association', roleCode: 'ALUMNI' }],
  },
  {
    key: 'super_admin',
    label: 'Super Admin',
    subtitle: 'Full Platform · All 8 Divisions & Governance',
    userId: 'demo-u-super',
    email: 'superadmin@seu.edu.bd',
    phone: '01700-000001',
    displayName: 'Md. Fazle Rabbi',
    studentNumber: 'SEU-ADMIN-001',
    verificationStatus: 'VERIFIED',
    roles: ['SUPER_ADMIN'],
    permissions: ['ASSOCIATION_READ', 'ASSOCIATION_MANAGE', 'MEMBERS_READ', 'MEMBERS_DECIDE', 'MEMBERS_APPLY', 'VERIFICATION_DECIDE', 'USER_MANAGE', 'ROLE_MANAGE', 'COMMITTEE_MANAGE', 'NOTICE_MANAGE', 'EVENT_MANAGE', 'CAMPAIGN_MANAGE', 'CAMPAIGN_APPROVE', 'VOLUNTEER_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE', 'MODERATION_MANAGE', 'FINANCE_MANAGE', 'FINANCE_APPROVE', 'OPPORTUNITY_MODERATE', 'AUDIT_READ'],
    associations: ASSOCS.map((a) => ({ id: a.id, slug: a.slug, name: a.name, roleCode: 'CENTRAL_SCOPE' })),
  },
  {
    key: 'google_student',
    label: 'Google Sign-In (New)',
    subtitle: 'Missing Phone, Division, Blood & Address (7d Gate)',
    userId: 'demo-u-google',
    email: 'new.google.user@gmail.com',
    phone: '',
    displayName: 'Google Student',
    studentNumber: 'G-NEW-USER',
    verificationStatus: 'UNDER_REVIEW',
    authProvider: 'GOOGLE',
    roles: ['STUDENT'],
    permissions: ['ASSOCIATION_READ', 'MEMBERS_APPLY'],
    associations: [],
  },
];

// Live mutable sample database for interactive demo session
const MEDIA_STORAGE_KEY = 'ucn-demo-media-v1';
function loadStoredMedia() {
  try { return JSON.parse(localStorage.getItem(MEDIA_STORAGE_KEY) || '{}') || {}; } catch { return {}; }
}
function saveStoredMedia(patch) {
  try {
    const next = { ...loadStoredMedia(), ...patch };
    localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(next));
  } catch { /* ignore quota errors */ }
}
const storedMedia = loadStoredMedia();
const storedAssocCovers = storedMedia.assocCovers || {};

const DEFAULT_ASSOC_COVERS = {
  dhaka: '/assets/ucn-assoc-dhaka.jpg',
  rajshahi: '/assets/ucn-assoc-rajshahi.jpg',
  chattogram: '/assets/ucn-assoc-chattogram.jpg',
  khulna: '/assets/ucn-assoc-khulna.jpg',
  rangpur: '/assets/ucn-assoc-rangpur.jpg',
  barishal: '/assets/ucn-assoc-barishal.jpg',
  sylhet: '/assets/ucn-assoc-sylhet.jpg',
  mymensingh: '/assets/ucn-assoc-mymensingh.jpg',
};

const db = {
  siteSettings: {
    exploreHeroImageUrl: storedMedia.exploreHeroImageUrl || null,
  },
  associations: structuredClone(ASSOCS).map((a) => ({
    ...a,
    coverImageUrl: storedAssocCovers[a.id] || DEFAULT_ASSOC_COVERS[a.slug] || null,
  })),
  users: [
    { userId: 'demo-u-super', displayName: 'Md. Fazle Rabbi', studentNumber: 'SEU-ADMIN-001', email: 'superadmin@seu.edu.bd', phone: '01700-000001', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'SUPER_ADMIN', associationName: 'Central (All Divisions)' },
    { userId: 'demo-u-central', displayName: 'Nusrat Jahan', studentNumber: 'SEU-STAFF-014', email: 'central.mod@seu.edu.bd', phone: '01710-001122', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'CENTRAL_ADMIN', associationName: 'Central (All Divisions)' },
    { userId: 'demo-u-dhaka-admin', displayName: 'Kamrul Hasan', studentNumber: '2021200000044', email: 'dhaka.admin@seu.edu.bd', phone: '01722-334455', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'PRESIDENT', associationName: 'Dhaka Association' },
    { userId: 'demo-u-assoc-admin', displayName: 'Tanvir Ahmed', studentNumber: '2021200000089', email: 'tanvir.admin@seu.edu.bd', phone: '01611-445566', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'ASSOCIATION_ADMIN', associationName: 'Rajshahi Association' },
    { userId: 'demo-u-committee', displayName: 'Rafiq Hasan', studentNumber: '2022200000214', email: 'rafiq.bba@seu.edu.bd', phone: '01911-998877', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'COMMITTEE_MEMBER', associationName: 'Rajshahi Association' },
    { userId: 'demo-u-alumni', displayName: 'Ariful Rahman', studentNumber: '2018200000012', email: 'ariful.alumni@seu.edu.bd', phone: '01715-220011', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'ALUMNI', associationName: 'Dhaka Association' },
    { userId: 'demo-u-student', displayName: 'Farhana Islam', studentNumber: '2023200000101', email: 'farhana.cse@seu.edu.bd', phone: '01755-667788', status: 'ACTIVE', verificationStatus: 'VERIFIED', verificationReason: 'Approved', roleCode: 'STUDENT', associationName: 'Dhaka Association' },
    { userId: 'demo-u-pending-1', displayName: 'Sadia Rahman', studentNumber: '2024200000412', email: 'sadia.eee@seu.edu.bd', phone: '01711-223344', status: 'ACTIVE', verificationStatus: 'UNDER_REVIEW', verificationReason: null, roleCode: 'STUDENT', associationName: 'Rajshahi Association' },
    { userId: 'demo-u-pending-2', displayName: 'Imran Chowdhury', studentNumber: '2024200000518', email: 'imran.cse@seu.edu.bd', phone: '01812-334455', status: 'ACTIVE', verificationStatus: 'UNDER_REVIEW', verificationReason: null, roleCode: 'STUDENT', associationName: 'Dhaka Association' },
  ],
  members: [
    { id: 'mem-1', associationId: ASSOCS[1].id, userId: 'demo-u-pending-1', status: 'PENDING', membershipNumber: null, district: 'Naogaon', upazila: 'Naogaon Sadar', reason: 'Awaiting Rajshahi committee review' },
    { id: 'mem-2', associationId: ASSOCS[1].id, userId: 'demo-u-committee', status: 'APPROVED', membershipNumber: 'UCN-RAJ00142', district: 'Rajshahi', upazila: 'Boalia', reason: 'Verified student' },
    { id: 'mem-3', associationId: ASSOCS[1].id, userId: 'demo-u-assoc-admin', status: 'APPROVED', membershipNumber: 'UCN-RAJ00011', district: 'Bogura', upazila: 'Bogura Sadar', reason: 'Executive member' },
    { id: 'mem-4', associationId: ASSOCS[0].id, userId: 'demo-u-student', status: 'APPROVED', membershipNumber: 'UCN-DHA00208', district: 'Dhaka', upazila: 'Tejgaon', reason: 'Verified student' },
    { id: 'mem-5', associationId: ASSOCS[0].id, userId: 'demo-u-pending-2', status: 'PENDING', membershipNumber: null, district: 'Gazipur', upazila: 'Sreepur', reason: 'New Dhaka division application' },
  ],
  committee: [
    { id: 'ct-1', associationId: ASSOCS[1].id, title: 'Executive Committee 2026–2027', startsOn: '2026-01-01', endsOn: '2026-12-31', status: 'ACTIVE' },
    { id: 'ct-2', associationId: ASSOCS[0].id, title: 'Executive Committee 2026–2027', startsOn: '2026-01-01', endsOn: '2026-12-31', status: 'ACTIVE' },
  ],
  committeeMembers: [
    // Dhaka Association — 12-member 4-tier hierarchy
    { id: 'cm-d1', associationId: ASSOCS[0].id, hierarchyTier: 1, position: 'President', fullName: 'Kamrul Hasan', department: 'CSE · Batch 58', district: 'Dhaka', bio: 'Leading Dhaka Association initiatives across all 13 districts — student welfare, mentorship, and transparent governance.', email: 'dhaka.admin@seu.edu.bd', phone: '01722-334455', whatsapp: '8801722334455', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d2', associationId: ASSOCS[0].id, hierarchyTier: 2, position: 'Vice President', fullName: 'Mehedi Karim', department: 'EEE · Batch 59', district: 'Gazipur', email: 'mehedi.eee@seu.edu.bd', phone: '01711-556677', whatsapp: '8801711556677', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d3', associationId: ASSOCS[0].id, hierarchyTier: 2, position: 'General Secretary', fullName: 'Farhana Islam', department: 'CSE · Batch 61', district: 'Narayanganj', email: 'farhana.cse@seu.edu.bd', phone: '01755-667788', whatsapp: '8801755667788', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d4', associationId: ASSOCS[0].id, hierarchyTier: 2, position: 'Treasurer', fullName: 'Nadia Akter', department: 'BBA · Batch 60', district: 'Tangail', email: 'nadia.bba@seu.edu.bd', phone: '01811-443322', whatsapp: '8801811443322', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d5', associationId: ASSOCS[0].id, hierarchyTier: 3, position: 'Joint Secretary', fullName: 'Sajidul Islam', department: 'SE · Batch 60', district: 'Munshiganj', email: 'sajid.se@seu.edu.bd', phone: '01733-221144', whatsapp: '8801733221144', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d6', associationId: ASSOCS[0].id, hierarchyTier: 3, position: 'Organizing Secretary', fullName: 'Tanjila Chowdhury', department: 'BBA · Batch 61', district: 'Narsingdi', email: 'tanjila.bba@seu.edu.bd', phone: '01844-556611', whatsapp: '8801844556611', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d7', associationId: ASSOCS[0].id, hierarchyTier: 3, position: 'Cultural Secretary', fullName: 'Ashikur Rahman', department: 'English · Batch 62', district: 'Manikganj', email: 'ashik.eng@seu.edu.bd', phone: '01911-334499', whatsapp: '8801911334499', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d8', associationId: ASSOCS[0].id, hierarchyTier: 3, position: 'Press & Media Secretary', fullName: 'Maimuna Rahman', department: 'CSE · Batch 62', district: 'Faridpur', email: 'maimuna.cse@seu.edu.bd', phone: '01677-889900', whatsapp: '8801677889900', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-d9', associationId: ASSOCS[0].id, hierarchyTier: 4, position: 'Executive Member', fullName: 'Arifuzzaman Khan', department: 'CSE · Batch 63', district: 'Gopalganj', email: 'arif.cse@seu.edu.bd', phone: '01744-112233', whatsapp: '8801744112233', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
    { id: 'cm-d10', associationId: ASSOCS[0].id, hierarchyTier: 4, position: 'Executive Member', fullName: 'Lamia Tasnim', department: 'Law · Batch 63', district: 'Madaripur', email: 'lamia.law@seu.edu.bd', phone: '01822-334466', whatsapp: '8801822334466', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
    { id: 'cm-d11', associationId: ASSOCS[0].id, hierarchyTier: 4, position: 'Executive Member', fullName: 'Shakil Ahmed', department: 'EEE · Batch 63', district: 'Rajbari', email: 'shakil.eee@seu.edu.bd', phone: '01955-667700', whatsapp: '8801955667700', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
    { id: 'cm-d12', associationId: ASSOCS[0].id, hierarchyTier: 4, position: 'Executive Member', fullName: 'Samira Afrin', department: 'Pharmacy · Batch 62', district: 'Kishoreganj', email: 'samira.phr@seu.edu.bd', phone: '01766-998811', whatsapp: '8801766998811', facebookUrl: 'https://facebook.com', linkedinUrl: '' },

    // Rajshahi Association — 8-member 4-tier hierarchy
    { id: 'cm-r1', associationId: ASSOCS[1].id, hierarchyTier: 1, position: 'President', fullName: 'Tanvir Ahmed', department: 'CSE · Batch 58', district: 'Rajshahi', bio: 'Representing all 8 districts of Rajshahi division with strong welfare, heritage, and alumni mentorship programs.', email: 'tanvir.admin@seu.edu.bd', phone: '01611-445566', whatsapp: '8801611445566', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-r2', associationId: ASSOCS[1].id, hierarchyTier: 2, position: 'Vice President', fullName: 'Rafiq Hasan', department: 'BBA · Batch 59', district: 'Bogura', email: 'rafiq.bba@seu.edu.bd', phone: '01911-998877', whatsapp: '8801911998877', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-r3', associationId: ASSOCS[1].id, hierarchyTier: 2, position: 'General Secretary', fullName: 'Sadia Rahman', department: 'EEE · Batch 62', district: 'Naogaon', email: 'sadia.eee@seu.edu.bd', phone: '01711-223344', whatsapp: '8801711223344', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-r4', associationId: ASSOCS[1].id, hierarchyTier: 2, position: 'Treasurer', fullName: 'Rashedul Islam', department: 'Law · Batch 61', district: 'Pabna', email: 'rashed.law@seu.edu.bd', phone: '01922-113355', whatsapp: '8801922113355', facebookUrl: 'https://facebook.com', linkedinUrl: 'https://linkedin.com' },
    { id: 'cm-r5', associationId: ASSOCS[1].id, hierarchyTier: 3, position: 'Organizing Secretary', fullName: 'Naimur Rahman', department: 'CSE · Batch 61', district: 'Natore', email: 'naim.cse@seu.edu.bd', phone: '01788-224466', whatsapp: '8801788224466', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
    { id: 'cm-r6', associationId: ASSOCS[1].id, hierarchyTier: 3, position: 'Sports & Cultural Secretary', fullName: 'Fariha Sultana', department: 'BBA · Batch 62', district: 'Joypurhat', email: 'fariha.bba@seu.edu.bd', phone: '01833-445599', whatsapp: '8801833445599', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
    { id: 'cm-r7', associationId: ASSOCS[1].id, hierarchyTier: 4, position: 'Executive Member', fullName: 'Hasibur Rahman', department: 'SE · Batch 63', district: 'Sirajganj', email: 'hasib.se@seu.edu.bd', phone: '01712-345678', whatsapp: '8801712345678', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
    { id: 'cm-r8', associationId: ASSOCS[1].id, hierarchyTier: 4, position: 'Executive Member', fullName: 'Jannatul Ferdous', department: 'Textile · Batch 62', district: 'Chapainawabganj', email: 'jannat.tex@seu.edu.bd', phone: '01622-987654', whatsapp: '8801622987654', facebookUrl: 'https://facebook.com', linkedinUrl: '' },
  ],
  financeLedger: [
    {
      id: 'fn-1', kind: 'DONATION', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      targetType: 'CAMPAIGN', targetId: 'cp-1', targetTitle: 'Winter Clothing & Warmth Drive',
      donorName: 'Batch 52 Alumni Pool', paymentMethod: 'bKash', txnId: 'BKS-89241A',
      amount: 15000, reference: 'RCP-2026-0142', note: 'Winter blanket sets for Tejgaon families',
      status: 'APPROVED', submittedBy: 'demo-u-dhaka-admin', submittedByName: 'Kamrul Hasan', createdAt: '2026-12-18T10:00:00Z',
    },
    {
      id: 'fn-2', kind: 'EXPENSE', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association',
      targetType: 'EVENT', targetId: 'ev-1', targetTitle: 'Pitha Utsab 2027',
      donorName: '—', paymentMethod: 'Cash', txnId: 'VCH-0081',
      amount: 4200, reference: 'EXP-2026-0081', note: 'Banner printing & stage lights',
      status: 'SUBMITTED', submittedBy: 'demo-u-assoc-admin', submittedByName: 'Tanvir Ahmed', createdAt: '2026-12-19T14:30:00Z',
    },
    {
      id: 'fn-3', kind: 'DONATION', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      targetType: 'CAMPAIGN', targetId: 'cp-1', targetTitle: 'Winter Clothing & Warmth Drive',
      donorName: 'Rafiq Hasan', paymentMethod: 'Nagad', txnId: 'NGD-55109C',
      amount: 8500, reference: 'RCP-2026-0155', note: 'Community contribution from Rajshahi peers',
      status: 'SUBMITTED', submittedBy: 'demo-u-committee', submittedByName: 'Rafiq Hasan', createdAt: '2026-12-20T09:00:00Z',
    },
    {
      id: 'fn-4', kind: 'SPONSORSHIP', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association',
      targetType: 'EVENT', targetId: 'ev-1', targetTitle: 'Pitha Utsab 2027',
      donorName: 'TechNova BD Ltd', paymentMethod: 'Bank', txnId: 'DBBL-774102',
      amount: 20000, reference: 'SPR-2026-0012', note: 'Gold event sponsor for Pitha Utsab 2027',
      status: 'APPROVED', submittedBy: 'demo-u-assoc-admin', submittedByName: 'Tanvir Ahmed', createdAt: '2026-12-19T08:15:00Z',
    },
    {
      id: 'fn-5', kind: 'SPONSORSHIP', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      targetType: 'EVENT', targetId: 'ev-3', targetTitle: 'Career & CV Mentoring Session',
      donorName: 'BrightApps Ltd', paymentMethod: 'Bank', txnId: 'EBL-309921',
      amount: 12000, reference: 'SPR-2026-0018', note: 'Refreshment & certificate sponsorship',
      status: 'APPROVED', submittedBy: 'demo-u-dhaka-admin', submittedByName: 'Kamrul Hasan', createdAt: '2026-12-17T11:45:00Z',
    },
    {
      id: 'fn-6', kind: 'DONATION', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      targetType: 'CAMPAIGN', targetId: 'cp-2', targetTitle: 'Campus Blood Donation Week',
      donorName: 'Farhana Islam', paymentMethod: 'bKash', txnId: 'BKS-44820Z',
      amount: 3500, reference: 'RCP-2026-0168', note: 'Donor juice & saline kit fund',
      status: 'APPROVED', submittedBy: 'demo-u-student', submittedByName: 'Farhana Islam', createdAt: '2026-12-16T15:20:00Z',
    },
    {
      id: 'fn-7', kind: 'EXPENSE', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      targetType: 'CAMPAIGN', targetId: 'cp-1', targetTitle: 'Winter Clothing & Warmth Drive',
      donorName: '—', paymentMethod: 'Cash', txnId: 'VCH-0104',
      amount: 6000, reference: 'EXP-2026-0104', note: 'Transport & packaging for 120 winter kits',
      status: 'APPROVED', submittedBy: 'demo-u-dhaka-admin', submittedByName: 'Kamrul Hasan', createdAt: '2026-12-19T17:10:00Z',
    },
    {
      id: 'fn-8', kind: 'DONATION', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      targetType: 'GENERAL', targetId: null, targetTitle: 'General Association Treasury',
      donorName: 'Anonymous Alumni', paymentMethod: 'bKash', txnId: 'BKS-90012X',
      amount: 10000, reference: 'RCP-2026-0175', note: 'Annual general emergency reserve',
      status: 'SUBMITTED', submittedBy: 'demo-u-dhaka-admin', submittedByName: 'Kamrul Hasan', createdAt: '2026-12-20T18:00:00Z',
    },
  ],
  savedCareers: [],
  mentorRequests: [],
  researchRequests: [
    {
      id: 'rr-seed-1',
      researchId: 'rs-2',
      researchTitle: 'Smart Campus Energy Monitoring',
      ownerName: 'Rafiq Hasan',
      ownerEmail: 'rafiq.bba@seu.edu.bd',
      ownerPhone: '01911-998877',
      requesterName: 'Farhana Islam',
      studentId: '2023100000123',
      phone: '01755-667788',
      email: 'farhana.cse@seu.edu.bd',
      skills: 'ESP32, MQTT, Python',
      message: 'Worked with MQTT sensors last semester and can handle node calibration.',
      status: 'PENDING',
    },
  ],
  housingRequests: [
    {
      id: 'hr-seed-1',
      housingId: 'hs-1',
      userId: 'demo-u-committee',
      requesterName: 'Rafiq Hasan',
      requesterPhone: '01911-998877',
      requesterEmail: 'rafiq.bba@seu.edu.bd',
      message: 'Can I visit the 2-seat Tejgaon room tomorrow at 5 PM?',
      status: 'PENDING',
      createdAt: '2026-12-20T12:15:00Z',
    },
  ],
  notices: [
    {
      id: 'nt-1', scope: 'ASSOCIATION', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      category: 'VOLUNTEER', title: 'Winter Blanket Drive — Volunteer Briefing',
      body: 'All registered Dhaka Association volunteers are invited to join the briefing on Friday at 3:00 PM in Seminar Room 402.',
      status: 'PUBLISHED', urgent: true, publishedAt: '2026-12-20T15:00:00Z',
      actionLabel: 'Open Volunteer Hub →', actionUrl: '#support', readByMe: false, coverImageUrl: null,
    },
    {
      id: 'nt-2', scope: 'ASSOCIATION', associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      category: 'COMMITTEE', title: 'Spring 2027 Committee Nomination Open',
      body: 'Active verified members of Dhaka Association can submit executive committee nominations until 15 January 2027.',
      status: 'PUBLISHED', urgent: false, publishedAt: '2026-12-19T11:30:00Z',
      actionLabel: 'View Committee →', actionUrl: '#associations', readByMe: false, coverImageUrl: null,
    },
    {
      id: 'nt-3', scope: 'ASSOCIATION', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association',
      category: 'EVENT', title: 'Pitha Utsab 2027 — Stall Registration Open',
      body: 'Rajshahi Association members wishing to coordinate cultural stalls or performances should confirm by 10 January.',
      status: 'PUBLISHED', urgent: true, publishedAt: '2026-12-20T10:15:00Z',
      actionLabel: 'Open Events →', actionUrl: '#activities', readByMe: false, coverImageUrl: null,
    },
    {
      id: 'nt-4', scope: 'PUBLIC', associationId: null, associationName: 'Central (All Divisions)',
      category: 'POLICY', title: 'Official WhatsApp & Telegram Group Policy',
      body: 'Only moderator-approved official group links are listed inside each association’s Official Groups directory.',
      status: 'PUBLISHED', urgent: false, publishedAt: '2026-12-18T16:45:00Z',
      actionLabel: 'Explore Associations →', actionUrl: '#associations', readByMe: true, coverImageUrl: null,
    },
    {
      id: 'nt-5', scope: 'PUBLIC', associationId: null, associationName: 'Central (All Divisions)',
      category: 'EVENT', title: 'SEU Career & CV Mentoring Session — Seats Open',
      body: 'University-wide mentoring session with senior alumni from Pathao & bKash. All departments welcome.',
      status: 'PUBLISHED', urgent: false, publishedAt: '2026-12-20T09:00:00Z',
      actionLabel: 'Register in Activities →', actionUrl: '#activities', readByMe: false, coverImageUrl: null,
    },
  ],
  events: [
    {
      id: 'ev-1', title: 'Pitha Utsab 2027', venue: 'SEU Main Plaza · Rajshahi Assoc.',
      capacity: 120, registeredCount: 48, startsAt: '2027-01-24T10:00:00Z', status: 'PUBLISHED', day: '24', month: 'JAN',
      coverImageUrl: '/assets/ucn-assoc-rajshahi.jpg',
      description: 'Annual cultural festival celebrating winter traditions from Rajshahi & all 8 divisions with homemade pithas, folk music, and student reunions.',
      guests: 'Honorable Vice Chancellor (SEU), Dean of Science & Engineering, Senior Alumni Panel',
      highlights: 'Traditional Pitha Stalls · Live Baul & Folk Music · Freshers Welcome · Photo Booth',
    },
    {
      id: 'ev-2', title: 'Winter Support Distribution', venue: 'Dhaka North Hub · Dhaka Assoc.',
      capacity: 80, registeredCount: 31, startsAt: '2027-01-30T09:00:00Z', status: 'PUBLISHED', day: '30', month: 'JAN',
      coverImageUrl: '/assets/ucn-assoc-rangpur.jpg',
      description: 'On-ground relief drive packaging and distributing warm blankets, sweaters, and essential food kits to low-income families.',
      guests: 'Dr. Mahfuzur Rahman (Faculty Advisor), Student Welfare Coordinator',
      highlights: 'Volunteer Briefing 9:00 AM · Carton Sorting · Field Distribution Team A & B',
    },
    {
      id: 'ev-3', title: 'Career & CV Mentoring Session', venue: 'Auditorium 301 · Central',
      capacity: 150, registeredCount: 64, startsAt: '2027-02-06T14:00:00Z', status: 'PUBLISHED', day: '06', month: 'FEB',
      coverImageUrl: '/assets/ucn-campus-login.jpg',
      description: 'Hands-on workshop helping CSE, EEE, BBA & Law students build ATS-friendly CVs, prepare for Java/Software interviews, and connect with alumni mentors.',
      guests: 'Ariful Rahman (Sr. Engineer, Pathao), Tasnim Chowdhury (Product Manager, bKash)',
      highlights: 'Live CV Roast · Mock Technical Interviews · Alumni Q&A · Internship Referrals',
    },
  ],
  eventRegistrations: [
    { id: 'reg-seed-1', eventId: 'ev-1', userId: 'demo-u-committee', fullName: 'Rafiq Hasan', email: 'rafiq.bba@seu.edu.bd', phone: '01911-998877', status: 'CONFIRMED' },
    { id: 'reg-seed-2', eventId: 'ev-1', userId: 'demo-u-assoc-admin', fullName: 'Tanvir Ahmed', email: 'tanvir.admin@seu.edu.bd', phone: '01611-445566', status: 'CONFIRMED' },
    { id: 'reg-seed-3', eventId: 'ev-2', userId: 'demo-u-pending-1', fullName: 'Sadia Rahman', email: 'sadia.eee@seu.edu.bd', phone: '01711-223344', status: 'WAITLISTED' },
  ],
  campaigns: [
    {
      id: 'cp-1', title: 'Winter Clothing & Warmth Drive', scope: 'JOINT', category: 'Welfare',
      status: 'PUBLISHED', progress: 74, raised: '740 / 1,000 sets',
      coverImageUrl: '/assets/ucn-assoc-sylhet.jpg',
      objectives: 'Providing warm blankets, jackets, and winter essentials to underprivileged families and day laborers during peak January cold waves.',
      serviceArea: 'Kurigram, Rangpur, Rajshahi Char areas & Tejgaon slum hubs',
      donationInfo: 'Drop off clean winter clothes at SEU Room 402 Desk OR submit a verified BDT pledge (Maker-Checker treasurer approval).',
    },
    {
      id: 'cp-2', title: 'Campus Blood Donation Week', scope: 'CENTRAL', category: 'Health',
      status: 'PUBLISHED', progress: 58, raised: '116 / 200 donors',
      coverImageUrl: '/assets/ucn-campus-login.jpg',
      objectives: 'Building a verified voluntary blood donor pool across all 8 divisions so emergency hospital calls receive instant support.',
      serviceArea: 'SEU Main Campus Plaza · Partnering with Dhaka & Rajshahi Medical Centers',
      donationInfo: 'Register as a voluntary donor inside Welfare & Blood → Blood Calls, or contribute to medical refreshment kits.',
    },
    {
      id: 'cp-3', title: 'Student Textbook Relief Fund', scope: 'DIVISION', category: 'Education',
      status: 'PUBLISHED', progress: 42, raised: '42 / 100 kits',
      coverImageUrl: '/assets/ucn-assoc-khulna.jpg',
      objectives: 'Helping financially struggling first-year students receive required semester textbooks, lab manuals, and scientific calculators.',
      serviceArea: 'Southeast University — CSE, EEE, BBA, LAW & TEX Departments',
      donationInfo: 'Donate gently used semester books or pledge BDT 500 per book kit (receipt logged in Finance Ledger).',
    },
  ],
  campaignParticipants: [
    { id: 'cpq-1', campaignId: 'cp-1', campaignTitle: 'Winter Clothing & Warmth Drive', userId: 'demo-u-student', name: 'Farhana Islam', email: 'farhana.cse@seu.edu.bd', phone: '01755-667788', note: 'Available for packaging', status: 'PENDING' },
    { id: 'cpq-2', campaignId: 'cp-1', campaignTitle: 'Winter Clothing & Warmth Drive', userId: 'demo-u-committee', name: 'Rafiq Hasan', email: 'rafiq.bba@seu.edu.bd', phone: '01911-998877', note: 'Logistics team lead', status: 'APPROVED' },
    { id: 'cpq-3', campaignId: 'cp-2', campaignTitle: 'Campus Blood Donation Week', userId: 'demo-u-pending-1', name: 'Sadia Rahman', email: 'sadia.eee@seu.edu.bd', phone: '01711-223344', note: 'Registration volunteer', status: 'PENDING' },
  ],
  bloodCalls: [
    { id: 'bl-1', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', requesterId: 'demo-u-student', requesterName: 'Farhana Islam', requesterPhone: '01755-667788', requesterWhatsapp: '8801755667788', requesterEmail: 'farhana.cse@seu.edu.bd', bloodGroup: 'O+', hospital: 'Dhaka Medical College Hospital', coarseLocation: 'Dhaka · Needed today', status: 'VERIFIED', responseCount: 2 },
    { id: 'bl-2', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', requesterId: 'demo-u-assoc-admin', requesterName: 'Tanvir Ahmed', requesterPhone: '01611-445566', requesterWhatsapp: '8801611445566', requesterEmail: 'tanvir.admin@seu.edu.bd', bloodGroup: 'A-', hospital: 'Rajshahi Medical College', coarseLocation: 'Rajshahi · Needed tomorrow', status: 'VERIFIED', responseCount: 1 },
    { id: 'bl-3', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', requesterId: 'demo-u-committee', requesterName: 'Rafiq Hasan', requesterPhone: '01911-998877', requesterWhatsapp: '8801911998877', requesterEmail: 'rafiq.bba@seu.edu.bd', bloodGroup: 'B+', hospital: 'Square Hospital Panthapath', coarseLocation: 'Dhaka · Needed in 2 days', status: 'MATCHING', responseCount: 1 },
  ],
  bloodResponses: [
    { bloodRequestId: 'bl-1', userId: 'demo-u-committee', fullName: 'Rafiq Hasan', email: 'rafiq.bba@seu.edu.bd', phone: '01911-998877', whatsapp: '8801911998877', status: 'ACCEPTED', respondedAt: '2026-12-20T09:10:00Z' },
    { bloodRequestId: 'bl-1', userId: 'demo-u-assoc-admin', fullName: 'Tanvir Ahmed', email: 'tanvir.admin@seu.edu.bd', phone: '01611-445566', whatsapp: '8801611445566', status: 'ACCEPTED', respondedAt: '2026-12-20T09:45:00Z' },
    { bloodRequestId: 'bl-2', userId: 'demo-u-committee', fullName: 'Rafiq Hasan', email: 'rafiq.bba@seu.edu.bd', phone: '01911-998877', whatsapp: '8801911998877', status: 'ACCEPTED', respondedAt: '2026-12-20T08:30:00Z' },
    { bloodRequestId: 'bl-3', userId: 'demo-u-assoc-admin', fullName: 'Tanvir Ahmed', email: 'tanvir.admin@seu.edu.bd', phone: '01611-445566', whatsapp: '8801611445566', status: 'ACCEPTED', respondedAt: '2026-12-20T07:50:00Z' },
  ],
  helpRequests: [
    {
      id: 'hp-1', reference: 'HLP-9A21C4', userId: 'demo-u-student', requesterName: 'Farhana Islam',
      category: 'MEDICAL', urgency: 'HIGH', visibility: 'PRIVATE', status: 'IN_PROGRESS',
      description: 'Need confidential medical assistance for emergency lab test support.',
      phone: '01755-667788', email: 'farhana.cse@seu.edu.bd', helpers: [],
    },
    {
      id: 'hp-2', reference: 'HLP-4F88D1', userId: 'demo-u-committee', requesterName: 'Rafiq Hasan',
      category: 'HOUSING', urgency: 'NORMAL', visibility: 'COMMUNITY', status: 'VERIFIED',
      description: 'A first-semester Rajshahi student needs a quiet temporary mess seat near Tejgaon for 2 weeks.',
      phone: '01911-998877', email: 'rafiq.bba@seu.edu.bd',
      helpers: [{ userId: 'demo-u-assoc-admin', name: 'Tanvir Ahmed', phone: '01611-445566', email: 'tanvir.admin@seu.edu.bd', note: 'I can connect you with our Banani mess lead.' }],
    },
    {
      id: 'hp-3', reference: 'HLP-7C12E9', userId: 'demo-u-dhaka-admin', requesterName: 'Kamrul Hasan',
      category: 'TRANSPORT', urgency: 'HIGH', visibility: 'COMMUNITY', status: 'VERIFIED',
      description: 'Looking for 2 students heading toward Uttara to help carry winter relief cartons after 5 PM.',
      phone: '01722-334455', email: 'dhaka.admin@seu.edu.bd', helpers: [],
    },
  ],
  volunteerCalls: [
    { id: 'vc-1', title: 'Pitha Utsab 2027 — Registration & Stage Desk', eventName: 'Pitha Utsab 2027', shift: 'Morning Shift (9 AM – 1 PM)', hours: 4, slots: 10, associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', visibility: 'DIVISION_ONLY', status: 'OPEN' },
    { id: 'vc-2', title: 'Winter Blanket Packaging & Distribution', eventName: 'Winter Support Distribution', shift: 'Afternoon Shift (2 PM – 6 PM)', hours: 4, slots: 15, associationId: ASSOCS[0].id, associationName: 'Dhaka Association', visibility: 'ALL_ASSOCIATIONS', status: 'OPEN' },
    { id: 'vc-3', title: 'SEU Central Blood Camp — Coordination Team', eventName: 'Campus Blood Donation Week', shift: 'Full Day Shift', hours: 6, slots: 20, associationId: null, associationName: 'Central (All Divisions)', visibility: 'ALL_ASSOCIATIONS', status: 'OPEN' },
  ],
  volunteerApplications: [
    { id: 'va-1', callId: 'vc-1', callTitle: 'Pitha Utsab 2027 — Registration & Stage Desk', hostAssociation: 'Rajshahi Association', shift: 'Morning Shift (9 AM – 1 PM)', userId: 'demo-u-student', applicantName: 'Farhana Islam', applicantDivision: 'Dhaka Association', phone: '01755-667788', skills: 'Crowd coordination, registration desk', status: 'PENDING' },
  ],
  volunteerTasks: [
    { id: 'vt-1', title: 'Sort winter relief packages', hours: 4, status: 'ASSIGNED' },
    { id: 'vt-2', title: 'Registration desk — Pitha Utsab', hours: 5, status: 'ACCEPTED' },
  ],
  posts: [
    { id: 'ps-1', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', authorId: 'demo-u-assoc-admin', authorName: 'Tanvir Ahmed', visibility: 'ANNOUNCEMENT', body: 'Thanks to everyone who joined the Rajshahi Association meetup! Photos will be shared after consent review.', publishedAt: '2026-12-20T09:15:00Z', supportCount: 14, supportedByMe: false },
    { id: 'ps-2', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', authorId: 'demo-u-central', authorName: 'Nusrat Jahan', visibility: 'ANNOUNCEMENT', body: 'Reminder: please verify your student ID profile so you can apply to join your division association when intake opens.', publishedAt: '2026-12-19T16:40:00Z', supportCount: 9, supportedByMe: true },
    { id: 'ps-3', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', authorId: 'demo-u-student', authorName: 'Farhana Islam', visibility: 'DISCUSSION', body: 'Anyone attending the Career & CV Mentoring Session next month? Looking for peers to review Spring Boot resumes together!', publishedAt: '2026-12-18T11:20:00Z', supportCount: 6, supportedByMe: false },
  ],
  comments: [
    { id: 'cm-1', postId: 'ps-1', authorId: 'demo-u-committee', authorName: 'Rafiq Hasan', body: 'Awesome turnout! Already prepping for Pitha Utsab 2027.', createdAt: '2026-12-20T09:40:00Z' },
    { id: 'cm-2', postId: 'ps-3', authorId: 'demo-u-committee', authorName: 'Rafiq Hasan', body: 'Count me in! Let us meet near Seminar Room 402.', createdAt: '2026-12-18T12:05:00Z' },
  ],
  contentReports: [],
  groupLinks: [
    { id: 'gl-1', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', kind: 'GROUP', platform: 'WHATSAPP', title: 'Dhaka Association Official WhatsApp', adminName: 'Kamrul Hasan', adminPhone: '01722-334455', groupUrl: 'https://chat.whatsapp.com/example-dhaka', joinStatus: 'APPROVED', members: '320 members' },
    { id: 'gl-2', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', kind: 'PAGE',  platform: 'FACEBOOK_PAGE', title: 'Dhaka Association Official Page', adminName: 'Kamrul Hasan', adminPhone: '01722-334455', groupUrl: 'https://facebook.com', joinStatus: 'PUBLIC', members: '2.4k followers' },
    { id: 'gl-3', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', kind: 'GROUP', platform: 'TELEGRAM', title: 'Rajshahi Association Telegram Channel', adminName: 'Tanvir Ahmed', adminPhone: '01611-445566', groupUrl: 'https://t.me/seu_ucn_rajshahi', joinStatus: 'NONE', members: '190 members' },
    { id: 'gl-4', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', kind: 'GROUP', platform: 'FACEBOOK_GROUP', title: 'Rajshahi Association Community Group', adminName: 'Tanvir Ahmed', adminPhone: '01611-445566', groupUrl: 'https://facebook.com/groups', joinStatus: 'NONE', members: '840 members' },
    { id: 'gl-5', associationId: null, associationName: 'Central (All Divisions)', kind: 'PAGE', platform: 'FACEBOOK_PAGE', title: 'UCN Southeast University Official Page', adminName: 'Nusrat Jahan', adminPhone: '01710-001122', groupUrl: 'https://facebook.com', joinStatus: 'PUBLIC', members: '5.1k followers' },
    { id: 'gl-6', associationId: null, associationName: 'Central (All Divisions)', kind: 'GROUP', platform: 'DISCORD', title: 'SEU Tech & Career Discord Hub', adminName: 'Nusrat Jahan', adminPhone: '01710-001122', groupUrl: 'https://discord.com', joinStatus: 'NONE', members: '610 members' },
  ],
  groupJoinRequests: [],
  notifications: [
    { id: 'nf-1', category: 'SYSTEM', title: 'Welcome to UCN Workspace', safeBody: 'Switch division scope at the top to inspect each association individually.', createdAt: '2026-12-20T10:00:00Z', readAt: null },
    { id: 'nf-2', category: 'EVENT', title: 'Upcoming: Pitha Utsab 2027', safeBody: 'Registration is open for Rajshahi Association cultural evening.', createdAt: '2026-12-20T09:15:00Z', readAt: null },
    { id: 'nf-3', category: 'BLOOD', title: 'Urgent Blood Call (A-)', safeBody: 'Rajshahi Medical College needs A- donors — cross-division support is open.', createdAt: '2026-12-20T08:40:00Z', readAt: null },
    { id: 'nf-4', category: 'VERIFICATION', title: 'Account Verification Approved', safeBody: 'Your Southeast University account is active.', createdAt: '2026-12-19T14:20:00Z', readAt: '2026-12-19T15:00:00Z' },
  ],
  auditRetentionDays: 90,
  auditLogs: [
    { id: 'au-0', action: 'LOGIN_SUCCESS', resourceType: 'AUTH', targetRoute: '/dashboard/users', actorName: 'Md. Fazle Rabbi', actorEmail: 'admin@seu.edu.bd', actorRole: 'SUPER_ADMIN', associationId: null, associationName: 'Central (All Divisions)', targetName: 'Workspace Session', reason: 'Signed in with role SUPER_ADMIN', occurredAt: new Date(Date.now() - 10 * 60 * 1000).toISOString() },
    { id: 'au-1', action: 'LOGIN_SUCCESS', resourceType: 'AUTH', targetRoute: '/dashboard/users', actorName: 'Kamrul Hasan', actorEmail: 'dhaka.admin@seu.edu.bd', actorRole: 'ASSOCIATION_ADMIN', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', targetName: 'Workspace Session', reason: 'Signed in with role ASSOCIATION_ADMIN', occurredAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString() },
    { id: 'au-2', action: 'DONATION_SUBMITTED', resourceType: 'FINANCE', targetRoute: '/dashboard/finance', actorName: 'Rafiq Hasan', actorEmail: 'rafiq.cse@seu.edu.bd', actorRole: 'COMMITTEE_MEMBER', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', targetName: 'Winter Clothing & Warmth Drive', reason: '৳8,500 · Nagad TrxID NGD-55109C (RCP-2026-0155)', occurredAt: new Date(Date.now() - 1 * 86400000).toISOString() },
    { id: 'au-3', action: 'STUDENT_VERIFIED', resourceType: 'USER', targetRoute: '/dashboard/users', actorName: 'Nusrat Jahan', actorEmail: 'central@seu.edu.bd', actorRole: 'CENTRAL_ADMIN', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', targetName: 'Farhana Islam', reason: 'SEU ID proof verified', occurredAt: new Date(Date.now() - 3 * 86400000).toISOString() },
    { id: 'au-4', action: 'MEMBERSHIP_APPROVED', resourceType: 'MEMBERSHIP', targetRoute: '/dashboard/members', actorName: 'Tanvir Ahmed', actorEmail: 'rajshahi.admin@seu.edu.bd', actorRole: 'ASSOCIATION_ADMIN', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', targetName: 'Rafiq Hasan', reason: 'Verified student (Rajshahi · Boalia)', occurredAt: new Date(Date.now() - 5 * 86400000).toISOString() },
    { id: 'au-5', action: 'FINANCE_APPROVED', resourceType: 'FINANCE', targetRoute: '/dashboard/finance', actorName: 'Md. Fazle Rabbi', actorEmail: 'admin@seu.edu.bd', actorRole: 'SUPER_ADMIN', associationId: ASSOCS[1].id, associationName: 'Rajshahi Association', targetName: 'Pitha Utsab 2027', reason: 'Approved ৳20,000 sponsorship (TechNova BD Ltd)', occurredAt: new Date(Date.now() - 12 * 86400000).toISOString() },
    { id: 'au-6', action: 'COMMITTEE_MEMBER_ADDED', resourceType: 'COMMITTEE', targetRoute: '/dashboard/committee', actorName: 'Kamrul Hasan', actorEmail: 'dhaka.admin@seu.edu.bd', actorRole: 'ASSOCIATION_ADMIN', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', targetName: 'Mehedi Karim', reason: 'Appointed Vice President (Gazipur)', occurredAt: new Date(Date.now() - 45 * 86400000).toISOString() },
    { id: 'au-7', action: 'EVENT_UPDATED', resourceType: 'EVENT', targetRoute: '/dashboard/activities', actorName: 'Kamrul Hasan', actorEmail: 'dhaka.admin@seu.edu.bd', actorRole: 'ASSOCIATION_ADMIN', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', targetName: 'Career & CV Mentoring Session', reason: 'Updated speakers & seat limit', occurredAt: new Date(Date.now() - 110 * 86400000).toISOString() },
    { id: 'au-8', action: 'ASSOCIATION_ACTIVATED', resourceType: 'ASSOCIATION', targetRoute: '/dashboard/associations', actorName: 'Md. Fazle Rabbi', actorEmail: 'admin@seu.edu.bd', actorRole: 'SUPER_ADMIN', associationId: ASSOCS[0].id, associationName: 'Dhaka Association', targetName: 'Dhaka Association', reason: 'Launch ready', occurredAt: new Date(Date.now() - 200 * 86400000).toISOString() },
  ],
  careers: [
    {
      id: 'cr-1', title: 'Junior Java Backend Intern', employer: 'TechNova BD', listingType: 'INTERNSHIP',
      location: 'Banani, Dhaka', skills: 'Java 21+, Spring Boot, PostgreSQL, REST API',
      stipend: 'BDT 12,000 / mo', deadline: '2027-01-30', isPublic: true,
      associationName: 'Central (All Divisions)',
      description: 'Work alongside senior backend engineers building Spring Boot microservices, SQL queries, and JUnit tests for fintech APIs.',
      applicationUrl: 'https://example.com/apply/java-intern', coverImageUrl: null,
    },
    {
      id: 'cr-2', title: 'Frontend Developer Trainee', employer: 'BrightApps Ltd', listingType: 'JOB',
      location: 'Remote / Dhaka', skills: 'HTML5, CSS3, JavaScript, Responsive UI',
      stipend: 'BDT 18,000 / mo', deadline: '2027-02-10', isPublic: true,
      associationName: 'Central (All Divisions)',
      description: 'Build fast, accessible, responsive web interfaces and collaborate directly with product designers.',
      applicationUrl: 'https://example.com/apply/frontend', coverImageUrl: null,
    },
    {
      id: 'cr-3', title: 'Data Analytics & AI Fellowship', employer: 'SEU Innovation Lab', listingType: 'FELLOWSHIP',
      location: 'Tejgaon Campus / Hybrid', skills: 'Python, SQL, Data Visualization',
      stipend: 'Certificate + Stipend', deadline: '2027-02-20', isPublic: true,
      associationName: 'Central (All Divisions)',
      description: '12-week mentorship fellowship analyzing real-world Bangladesh datasets with faculty and alumni mentors.',
      applicationUrl: 'https://example.com/apply/data-fellowship', coverImageUrl: null,
    },
  ],
  mentors: [
    {
      userId: 'mn-1',
      mentorName: 'Ariful Rahman',
      department: 'CSE · Batch 52',
      topics: 'Spring Boot & System Design',
      availability: 'Sat & Tue evenings',
      bio: 'Backend APIs, Spring Boot 4 & system design viva prep.',
      status: 'ACTIVE',
      playlists: [
        {
          title: 'Spring Boot 3/4 Full Course',
          url: 'https://www.youtube.com/watch?v=9SGDpanrc8U',
          videoId: '9SGDpanrc8U',
          duration: '12 videos',
          covered: ['REST Controllers & DTO Records', 'JDBC / JPA & Flyway Migrations', 'Spring Security & JWT Sessions', 'SOLID Service Architecture & JUnit'],
        },
        {
          title: 'System Design Fundamentals',
          url: 'https://www.youtube.com/watch?v=UzLMhqg3_Wc',
          videoId: 'UzLMhqg3_Wc',
          duration: '8 videos',
          covered: ['Load Balancing & Reverse Proxy', 'Horizontal vs Vertical Scaling', 'Redis Caching & Rate Limiting', 'Database Indexing & Sharding'],
        },
      ],
    },
    {
      userId: 'mn-2',
      mentorName: 'Tasnim Chowdhury',
      department: 'BBA · Batch 50',
      topics: 'IELTS & Higher Studies',
      availability: 'Weekends',
      bio: 'IELTS bands, SOP reviews & scholarship applications.',
      status: 'ACTIVE',
      playlists: [
        {
          title: 'IELTS Complete Preparation',
          url: 'https://www.youtube.com/watch?v=jul2urjuS_Y',
          videoId: 'jul2urjuS_Y',
          duration: '15 videos',
          covered: ['Reading Skim & Scan Tactics', 'Task 1 Charts & Task 2 Essays', 'Listening Traps & Map Questions', 'Speaking Part 2 Cue Cards'],
        },
        {
          title: 'SOP & Scholarship Guide',
          url: 'https://www.youtube.com/watch?v=H14bBuluwB8',
          videoId: 'H14bBuluwB8',
          duration: '6 videos',
          covered: ['Structuring a Strong SOP', 'Cold-Emailing Professors', 'CV Formatting for Funded Tracks', 'Interview Prep & Checklist'],
        },
      ],
    },
    {
      userId: 'mn-3',
      mentorName: 'Nusrat Jahan',
      department: 'SE · Batch 53',
      topics: 'Frontend UI & JavaScript',
      availability: 'Sun & Thu nights',
      bio: 'Modern HTML5, CSS Grid, ES Modules & portfolio reviews.',
      status: 'ACTIVE',
      playlists: [
        {
          title: 'Responsive CSS & UI Systems',
          url: 'https://www.youtube.com/watch?v=1PnVor36_40',
          videoId: '1PnVor36_40',
          duration: '10 videos',
          covered: ['CSS Grid & Flexbox Layouts', 'Design Tokens & Dark/Light Mode', 'Mobile-First Responsive Breakpoints', 'Accessible Modals & Forms'],
        },
        {
          title: 'Vanilla JS & REST Integration',
          url: 'https://www.youtube.com/watch?v=W6NZfCO5SIk',
          videoId: 'W6NZfCO5SIk',
          duration: '9 videos',
          covered: ['ES Modules & Clean DOM Rendering', 'Fetch API, Errors & Auth Headers', 'Live Search & Debouncing', 'State Patterns Without Frameworks'],
        },
      ],
    },
  ],
  research: [
    {
      id: 'rs-1',
      ownerId: 'demo-u-assoc-admin',
      ownerName: 'Tanvir Ahmed',
      ownerEmail: 'tanvir.admin@seu.edu.bd',
      ownerPhone: '01611-445566',
      title: 'Bangla NLP Sentiment Analysis',
      domain: 'AI / NLP',
      skills: 'Python, Transformers, PyTorch',
      neededMembers: 5,
      acceptedMembers: 2,
      scope: 'Fine-tune Bangla sentiment classifiers on campus & news feedback and benchmark accuracy against baseline models.',
      models: 'BanglaBERT, XLM-RoBERTa, BiLSTM baseline',
      devices: 'Laptop (16 GB RAM), Google Colab T4 / RTX GPU',
      status: 'OPEN',
    },
    {
      id: 'rs-2',
      ownerId: 'demo-u-committee',
      ownerName: 'Rafiq Hasan',
      ownerEmail: 'rafiq.bba@seu.edu.bd',
      ownerPhone: '01911-998877',
      title: 'Smart Campus Energy Monitoring',
      domain: 'IoT',
      skills: 'Embedded C, MQTT, ESP32',
      neededMembers: 3,
      acceptedMembers: 2,
      scope: 'Track live classroom power usage and publish alert dashboards to cut idle AC and lighting load.',
      models: 'MQTT broker, Time-series anomaly check, REST API',
      devices: 'ESP32 board, ACS712 current sensor, Raspberry Pi 4',
      status: 'OPEN',
    },
    {
      id: 'rs-3',
      ownerId: 'demo-u-dhaka-admin',
      ownerName: 'Kamrul Hasan',
      ownerEmail: 'dhaka.admin@seu.edu.bd',
      ownerPhone: '01722-334455',
      title: 'SEU Transit & Route Optimization',
      domain: 'Data',
      skills: 'Python, SQL, GIS, Statistics',
      neededMembers: 4,
      acceptedMembers: 1,
      scope: 'Analyze peak-hour bus stops and commute times to propose optimal student shuttle schedules across Dhaka.',
      models: 'k-Means clustering, Dijkstra routing, Pandas / PostGIS',
      devices: 'Standard laptop (8 GB RAM+), smartphone GPS logs',
      coverImageUrl: null,
      status: 'OPEN',
    },
    {
      id: 'rs-4',
      ownerId: 'demo-u-central',
      ownerName: 'Nusrat Jahan',
      ownerEmail: 'central.mod@seu.edu.bd',
      ownerPhone: '01710-001122',
      title: 'Smart QR Attendance & Portal',
      domain: 'Web',
      skills: 'Java, Spring Boot, PostgreSQL',
      neededMembers: 4,
      acceptedMembers: 2,
      scope: 'Build a fast anti-proxy QR attendance web app with live section reports for SEU faculty.',
      models: 'Spring Boot 4, Redis OTP, Responsive Web UI',
      devices: 'Any laptop + mobile camera for QR tests',
      coverImageUrl: null,
      status: 'OPEN',
    },
  ],
  lostFound: [
    {
      id: 'lf-1', kind: 'FOUND', category: 'Books', title: 'Blue Spiral Java Notebook',
      approximateLocation: 'Library 3rd Floor', description: 'Contains Spring Boot & DBMS notes with name written inside front cover.',
      associationId: ASSOCS[1].id, associationName: 'Rajshahi Association',
      postedById: 'demo-u-committee', postedBy: 'Rafiq Hasan', posterPhone: '01911-998877', posterWhatsapp: '8801911998877', posterEmail: 'rafiq.bba@seu.edu.bd',
      status: 'OPEN', postedAt: '2026-12-20T09:00:00Z', resolvedAt: null, resolvedNote: null,
    },
    {
      id: 'lf-2', kind: 'LOST', category: 'Electronics', title: 'Black USB-C Laptop Charger',
      approximateLocation: 'Lab 502 · Main Campus', description: '65W matte black USB-C adapter left near row 3 seat 14.',
      associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      postedById: 'demo-u-student', postedBy: 'Farhana Islam', posterPhone: '01755-667788', posterWhatsapp: '8801755667788', posterEmail: 'farhana.cse@seu.edu.bd',
      status: 'CLAIM_PENDING', postedAt: '2026-12-19T15:30:00Z', resolvedAt: null, resolvedNote: null,
    },
    {
      id: 'lf-3', kind: 'FOUND', category: 'ID Card', title: 'SEU Student ID Card (EEE)',
      approximateLocation: 'Main Gate Security Desk', description: 'Batch 61 EEE student ID card deposited at guard desk.',
      associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      postedById: 'demo-u-dhaka-admin', postedBy: 'Kamrul Hasan', posterPhone: '01722-334455', posterWhatsapp: '8801722334455', posterEmail: 'dhaka.admin@seu.edu.bd',
      status: 'OPEN', postedAt: '2026-12-18T11:20:00Z', resolvedAt: null, resolvedNote: null,
    },
    {
      id: 'lf-4', kind: 'LOST', category: 'Stationery', title: 'Silver Fountain Pen Case',
      approximateLocation: 'Room 402 Seminar Hall', description: 'Returned to owner after ID check.',
      associationId: ASSOCS[1].id, associationName: 'Rajshahi Association',
      postedById: 'demo-u-assoc-admin', postedBy: 'Tanvir Ahmed', posterPhone: '01611-445566', posterWhatsapp: '8801611445566', posterEmail: 'tanvir.admin@seu.edu.bd',
      status: 'RESOLVED', postedAt: '2026-12-14T10:00:00Z', resolvedAt: '2026-12-15T16:40:00Z', resolvedNote: 'Handed over to verified owner.',
    },
  ],
  lostFoundClaims: [
    { id: 'lfc-seed-1', itemId: 'lf-2', userId: 'demo-u-committee', claimantName: 'Rafiq Hasan', claimantPhone: '01911-998877', claimantEmail: 'rafiq.bba@seu.edu.bd', evidenceNote: 'Found a 65W charger with a small sticker on the cord near Lab 502.', status: 'PENDING', createdAt: '2026-12-20T07:20:00Z' },
  ],
  housing: [
    {
      id: 'hs-1', housingType: 'MESS', title: '2-Seat Student Mess near Tejgaon', areaName: 'Tejgaon, Dhaka',
      houseNo: 'House 24/B', roadNo: 'Road 7', floor: '4th Floor (Flat 4A)', rentBdt: 3800, depositBdt: 3800,
      seatsAvailable: 2, gender: 'MALE', utilities: ['WiFi', 'Gas', 'Water', 'Meal', 'Security'],
      details: 'Clean, quiet 2-seat room 5 minutes walking distance from SEU campus. Includes tiled attached washroom, open balcony, filtered drinking water, and 3-time healthy meal system.',
      images: [],
      associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      ownerId: 'demo-u-dhaka-admin', ownerName: 'Kamrul Hasan', ownerPhone: '01722-334455', ownerWhatsapp: '8801722334455', ownerEmail: 'dhaka.admin@seu.edu.bd',
      postedBy: 'Kamrul Hasan', status: 'PUBLISHED',
    },
    {
      id: 'hs-2', housingType: 'HOSTEL', title: 'Quiet Single Room — Banani Link', areaName: 'Banani, Dhaka',
      houseNo: 'House 11', roadNo: 'Road 14, Block C', floor: '6th Floor', rentBdt: 6500, depositBdt: 6500,
      seatsAvailable: 1, gender: 'MALE', utilities: ['WiFi', 'Lift', 'Gas', 'Water', 'Attached Bath', 'Security'],
      details: 'Private furnished single room with study table, wardrobe, sunny balcony, and high-speed fiber WiFi. Elevator & 24/7 guard available.',
      images: [],
      associationId: ASSOCS[1].id, associationName: 'Rajshahi Association',
      ownerId: 'demo-u-assoc-admin', ownerName: 'Tanvir Ahmed', ownerPhone: '01611-445566', ownerWhatsapp: '8801611445566', ownerEmail: 'tanvir.admin@seu.edu.bd',
      postedBy: 'Tanvir Ahmed', status: 'PUBLISHED',
    },
    {
      id: 'hs-3', housingType: 'SUBLET', title: 'Furnished Female Sublet — Mohakhali', areaName: 'Mohakhali, Dhaka',
      houseNo: 'House 58', roadNo: 'Wireless Gate Lane 2', floor: '3rd Floor', rentBdt: 5200, depositBdt: 5200,
      seatsAvailable: 1, gender: 'FEMALE', utilities: ['WiFi', 'Gas', 'Water', 'Attached Bath', 'Balcony', 'Security'],
      details: 'Bright female student sublet inside a family apartment building. Shared kitchen access, attached washroom, peaceful study environment.',
      images: [],
      associationId: null, associationName: 'Central (All Divisions)',
      ownerId: 'demo-u-central', ownerName: 'Nusrat Jahan', ownerPhone: '01710-001122', ownerWhatsapp: '8801710001122', ownerEmail: 'central.mod@seu.edu.bd',
      postedBy: 'Nusrat Jahan', status: 'PUBLISHED',
    },
    {
      id: 'hs-4', housingType: 'SEAT', title: 'Single Seat — Niketon Gate 2', areaName: 'Niketon, Gulshan',
      houseNo: 'House 32', roadNo: 'Road 4, Block B', floor: '5th Floor', rentBdt: 3200, depositBdt: 3200,
      seatsAvailable: 1, gender: 'MALE', utilities: ['WiFi', 'Gas', 'Water', 'Security', 'Balcony'],
      details: 'Clean corner seat inside a 3-student flat, 8 minutes from SEU campus with wide balcony and fiber WiFi.',
      images: [],
      associationId: ASSOCS[0].id, associationName: 'Dhaka Association',
      ownerId: 'demo-u-dhaka-admin', ownerName: 'Kamrul Hasan', ownerPhone: '01722-334455', ownerWhatsapp: '8801722334455', ownerEmail: 'dhaka.admin@seu.edu.bd',
      postedBy: 'Kamrul Hasan', status: 'PUBLISHED',
    },
  ],
  blogPosts: [
    {
      id: 'bg-1',
      associationId: ASSOCS[1].id,
      associationName: 'Rajshahi Association',
      authorId: 'demo-u-assoc-admin',
      authorName: 'Tanvir Ahmed',
      category: 'PICNIC',
      tags: ['Picnic', 'Tour', 'Alumni'],
      title: 'Annual Winter Picnic — Padma Riverbank 2026',
      caption: '140+ students and alumni joined our day picnic with traditional games, boat rides & homemade lunch!',
      eventDate: '2026-02-14',
      location: 'Padma Garden, Rajshahi',
      coverImageUrl: '/assets/ucn-assoc-rajshahi.jpg',
      images: [
        '/assets/ucn-assoc-rajshahi.jpg',
        '/assets/ucn-assoc-rangpur.jpg',
        '/assets/ucn-assoc-barishal.jpg',
        '/assets/ucn-campus-login.jpg',
      ],
      likeCount: 42,
      likedByMe: false,
      createdAt: '2026-02-15T09:00:00Z',
    },
    {
      id: 'bg-2',
      associationId: ASSOCS[0].id,
      associationName: 'Dhaka Association',
      authorId: 'demo-u-dhaka-admin',
      authorName: 'Kamrul Hasan',
      category: 'CAMPAIGN',
      tags: ['Campaign', 'Relief', 'Volunteers'],
      title: 'Winter Blanket Distribution Drive — 500 Families',
      caption: 'Volunteers delivered warm blankets and winter kits across Tejgaon and Gazipur communities.',
      eventDate: '2026-01-22',
      location: 'Tejgaon & Gazipur Hub, Dhaka',
      coverImageUrl: '/assets/ucn-assoc-dhaka.jpg',
      images: [
        '/assets/ucn-assoc-dhaka.jpg',
        '/assets/ucn-assoc-chattogram.jpg',
        '/assets/ucn-assoc-sylhet.jpg',
      ],
      likeCount: 68,
      likedByMe: true,
      createdAt: '2026-01-23T12:30:00Z',
    },
    {
      id: 'bg-3',
      associationId: ASSOCS[0].id,
      associationName: 'Dhaka Association',
      authorId: 'demo-u-student',
      authorName: 'Farhana Islam',
      category: 'CULTURAL',
      tags: ['Freshers', 'Cultural', 'SEU'],
      title: 'Spring Freshers Reception & Cultural Evening',
      caption: 'Welcoming our newest Southeast University batch with music, drama, and regional stories.',
      eventDate: '2026-03-08',
      location: 'SEU Main Auditorium, Dhaka',
      coverImageUrl: '/assets/ucn-assoc-mymensingh.jpg',
      images: [
        '/assets/ucn-assoc-mymensingh.jpg',
        '/assets/ucn-campus-login.jpg',
        '/assets/ucn-assoc-khulna.jpg',
        '/assets/ucn-assoc-dhaka.jpg',
      ],
      likeCount: 31,
      likedByMe: false,
      createdAt: '2026-03-09T15:10:00Z',
    },
  ],
  blogComments: [
    { id: 'bc-1', postId: 'bg-1', authorId: 'demo-u-committee', authorName: 'Rafiq Hasan', body: 'Best picnic ever! Can not wait for next winter.', createdAt: '2026-02-15T10:15:00Z', likeCount: 4, dislikeCount: 0, reactions: {} },
    { id: 'bc-2', postId: 'bg-2', authorId: 'demo-u-student', authorName: 'Farhana Islam', body: 'So proud of everyone who volunteered!', createdAt: '2026-01-23T14:00:00Z', likeCount: 7, dislikeCount: 1, reactions: {} },
  ],
  alumni: [
    {
      userId: 'demo-u-alumni',
      displayName: 'Ariful Rahman',
      associationId: ASSOCS[0].id,
      associationName: 'Dhaka Association',
      graduationYear: 2022,
      batchLabel: 'Batch 52',
      departmentName: 'CSE',
      occupation: 'Senior Software Engineer',
      employer: 'Pathao',
      phone: '01715-220011',
      email: 'ariful.alumni@seu.edu.bd',
      facebookUrl: 'https://facebook.com',
      linkedinUrl: 'https://linkedin.com',
      bio: 'Mentoring SEU juniors on Java, Spring Boot, and distributed backend careers.',
      verificationStatus: 'VERIFIED',
    },
    {
      userId: 'al-2',
      displayName: 'Tasnim Chowdhury',
      associationId: ASSOCS[1].id,
      associationName: 'Rajshahi Association',
      graduationYear: 2021,
      batchLabel: 'Batch 50',
      departmentName: 'BBA',
      occupation: 'Product Manager',
      employer: 'bKash',
      phone: '01819-445522',
      email: 'tasnim.alumni@seu.edu.bd',
      facebookUrl: 'https://facebook.com',
      linkedinUrl: 'https://linkedin.com',
      bio: 'Helping Rajshahi division students with internships and product analytics.',
      verificationStatus: 'VERIFIED',
    },
    {
      userId: 'al-pending-1',
      displayName: 'Shakib Mahmud',
      associationId: ASSOCS[0].id,
      associationName: 'Dhaka Association',
      graduationYear: 2025,
      batchLabel: 'Batch 57',
      departmentName: 'EEE',
      occupation: 'Graduate Engineer',
      employer: 'Walton Hi-Tech',
      phone: '01912-667788',
      email: 'shakib.eee@seu.edu.bd',
      facebookUrl: 'https://facebook.com',
      linkedinUrl: 'https://linkedin.com',
      bio: 'Completed BSc in EEE — requesting promotion from Student to Alumni.',
      verificationStatus: 'PENDING',
    },
  ],
};

const SYNC_STORAGE_KEY = 'ucn-demo-db-v3';
const SYNC_COLLECTIONS = ['associations', 'blogPosts', 'blogComments', 'events', 'campaigns', 'notices', 'careers', 'alumni', 'committeeMembers'];

function hydrateDemoDb() {
  // Interactive Sandbox mode: keep demo mutations strictly in-memory so every refresh/logout resets cleanly
  try { localStorage.removeItem(SYNC_STORAGE_KEY); } catch { /* ignore */ }
}

function persistDemoDb() {
  // Intentionally no-op: demo changes live only for the current session/tab and reset on refresh or logout
}

export function isDemoAllowed() {
  if (typeof window === 'undefined') return false;
  if (window.UCN_ALLOW_DEMO === false) return false;
  return true;
}

export function getDemoRoleKey() {
  if (!isDemoAllowed()) return null;
  try { return sessionStorage.getItem(DEMO_KEY); } catch { return null; }
}

export function setDemoRoleKey(key) {
  try {
    if (key && isDemoAllowed()) sessionStorage.setItem(DEMO_KEY, key);
    else sessionStorage.removeItem(DEMO_KEY);
  } catch { /* ignore */ }
}

export function isDemoActive() {
  return isDemoAllowed() && Boolean(getDemoRoleKey());
}

export function getDemoAccount() {
  const key = getDemoRoleKey();
  return DEMO_ACCOUNTS.find((a) => a.key === key) || null;
}

function resolveAuditRoute(resourceType, action = '') {
  const rt = String(resourceType || '').toUpperCase();
  const act = String(action || '').toUpperCase();
  if (rt === 'FINANCE' || act.includes('DONATION') || act.includes('SPONSOR') || act.includes('EXPENSE')) return '/dashboard/finance';
  if (rt === 'COMMITTEE') return '/dashboard/committee';
  if (rt === 'MEMBERSHIP') return '/dashboard/members';
  if (rt === 'AUTH' || act.includes('LOGIN')) return '/dashboard/users';
  if (rt === 'USER') return '/dashboard/users';
  if (rt === 'EVENT' || rt === 'CAMPAIGN') return '/dashboard/activities';
  if (rt === 'ASSOCIATION') return '/dashboard/associations';
  if (rt === 'BLOOD' || rt === 'HELP' || rt === 'VOLUNTEER') return '/dashboard/support';
  if (rt === 'CAREER' || rt === 'LOST_FOUND' || rt === 'HOUSING' || rt === 'RESEARCH') return '/dashboard/services';
  if (rt === 'BLOG') return '/dashboard/blog';
  if (rt === 'NOTICE') return '/dashboard/notices';
  return '/dashboard';
}

function pushAudit(account, action, resourceType, reason, { associationId = null, targetName = '', targetRoute = null } = {}) {
  const assoc = associationId ? db.associations.find((a) => a.id === associationId) : null;
  db.auditLogs.unshift({
    id: `au-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    action,
    resourceType,
    targetRoute: targetRoute || resolveAuditRoute(resourceType, action),
    actorName: account?.displayName || 'System',
    actorEmail: account?.email || '',
    actorRole: account?.roles?.[0] || 'USER',
    associationId: assoc?.id || associationId || null,
    associationName: assoc?.name || 'Central (All Divisions)',
    targetName: targetName || reason || '—',
    reason: reason || '—',
    occurredAt: new Date().toISOString(),
  });
}

let __liveMediaSynced = false;
/**
 * Read-only enrichment: pulls live public image URLs from the real database API
 * (zero mutations to the real database!) so demo accounts showcase real Cloudinary covers
 * whenever available, while keeping local /assets/ucn-*.jpg fallbacks always working.
 */
export async function syncLiveDemoImages() {
  if (__liveMediaSynced || typeof fetch === 'undefined') return;
  __liveMediaSynced = true;
  const safeUrl = (u) => typeof u === 'string' && /^https:\/\//.test(u.trim()) ? u.trim() : null;
  const readJson = async (url) => {
    try {
      const r = await fetch(url, { credentials: 'omit' });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  };
  const [assocs, events, camps, blog] = await Promise.all([
    readJson('/api/v1/public/associations'),
    readJson('/api/v1/public/events'),
    readJson('/api/v1/public/campaigns'),
    readJson('/api/v1/public/blog'),
  ]);
  if (Array.isArray(assocs)) {
    assocs.forEach((la) => {
      const url = safeUrl(la?.coverImageUrl);
      if (!url) return;
      const slug = String(la?.slug || '').toLowerCase();
      const target = db.associations.find((a) => String(a.slug || '').toLowerCase() === slug);
      if (target && !storedAssocCovers[target.id]) target.coverImageUrl = url;
    });
  }
  const applyCovers = (live, local) => {
    if (!Array.isArray(live)) return;
    live.forEach((item, i) => {
      const url = safeUrl(item?.coverImageUrl);
      if (url && local[i]) local[i].coverImageUrl = url;
      if (Array.isArray(item?.images) && local[i]) {
        const cleanImgs = item.images.map(safeUrl).filter(Boolean);
        if (cleanImgs.length) local[i].images = cleanImgs;
      }
    });
  };
  applyCovers(events, db.events);
  applyCovers(camps, db.campaigns);
  applyCovers(blog, db.blogPosts);
}

export function handleDemoRequest(method, rawPath, body) {
  hydrateDemoDb();
  if (typeof window !== 'undefined' && !__liveMediaSynced) {
    syncLiveDemoImages().catch(() => {});
  }
  const result = dispatchDemoRequest(method, rawPath, body);
  if (method !== 'GET' && method !== 'HEAD' && !rawPath.startsWith('/auth/')) {
    persistDemoDb();
  }
  return result;
}

function dispatchDemoRequest(method, rawPath, body) {
  const [path, queryStr] = rawPath.split('?');
  const params = new URLSearchParams(queryStr || '');
  const account = getDemoAccount();

  if (method === 'POST' && path === '/auth/logout') {
    setDemoRoleKey(null);
    return null;
  }
  if (method === 'POST' && path === '/auth/password/forgot') {
    const email = String(body?.email || '').trim().toLowerCase();
    const exists = db.users.some((u) => u.email.toLowerCase() === email);
    const resp = {
      message: 'If an active account matches that email, password reset instructions have been sent.',
    };
    if (exists && isDemoAllowed()) {
      const token = `UCN-RST-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      db.__resetTokens = db.__resetTokens || {};
      db.__resetTokens[token] = { email, expiresAt: Date.now() + 30 * 60 * 1000 };
      resp.demoResetToken = token;
    }
    return resp;
  }
  if (method === 'POST' && path === '/auth/password/reset') {
    const token = String(body?.token || '').trim();
    const newPw = String(body?.newPassword || '');
    if (newPw.length < 8) throw Object.assign(new Error('Password must be at least 8 characters.'), { status: 400 });
    const entry = db.__resetTokens?.[token];
    if (!entry || entry.expiresAt < Date.now()) {
      throw Object.assign(new Error('Reset token is invalid or has expired.'), { status: 400, code: 'INVALID_TOKEN' });
    }
    delete db.__resetTokens[token];
    pushAudit(null, 'PASSWORD_RESET_COMPLETED', 'USER', `Password reset for ${entry.email}`);
    return { message: 'Password updated successfully. Please sign in again.' };
  }
  if (method === 'POST' && path === '/auth/register') {
    const email = (body?.email || '').trim().toLowerCase();
    const phoneDigits = String(body?.phone || '').replace(/\D/g, '').replace(/^880(1\d{9})$/, '0$1');
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw Object.assign(new Error('An account with this email already exists.'), { status: 409, code: 'EMAIL_EXISTS' });
    }
    if (db.users.some((u) => String(u.phone || '').replace(/\D/g, '') === phoneDigits)) {
      throw Object.assign(new Error('An account with this phone number already exists.'), { status: 409, code: 'PHONE_EXISTS' });
    }
    const divisionSlug = String(body?.divisionSlug || '').trim().toLowerCase();
    const district = String(body?.district || '').trim();
    const upazila = String(body?.upazila || '').trim();
    const targetAssoc = db.associations.find((a) => a.slug === divisionSlug || a.id === body?.associationId) || null;
    const locLabel = [district, upazila].filter(Boolean).join(' · ');

    const created = {
      userId: `demo-u-${Date.now()}`,
      displayName: body?.displayName || 'New Student',
      studentNumber: '—',
      email,
      phone: phoneDigits,
      status: 'ACTIVE',
      verificationStatus: 'UNDER_REVIEW',
      verificationReason: null,
      roleCode: 'STUDENT',
      associationName: targetAssoc?.name || 'Central (Unassigned)',
      district: district || '',
      upazila: upazila || '',
    };
    db.users.unshift(created);

    // Route ONE pending membership request EXCLUSIVELY to the selected division association
    if (targetAssoc) {
      db.members.unshift({
        id: `mem-${Date.now()}`,
        associationId: targetAssoc.id,
        userId: created.userId,
        status: 'PENDING',
        membershipNumber: null,
        district: district || '',
        upazila: upazila || '',
        reason: locLabel
          ? `Registered from ${locLabel} — routed to ${targetAssoc.name} admin`
          : `Registered requesting ${targetAssoc.name}`,
      });
      pushAudit(created, 'MEMBERSHIP_APPLIED', 'MEMBERSHIP', locLabel ? `${locLabel}` : 'Initial registration request', {
        associationId: targetAssoc.id,
        targetName: created.displayName,
      });
    } else {
      pushAudit(created, 'USER_REGISTERED', 'USER', 'Account created without division', { targetName: created.displayName });
    }

    const msg = targetAssoc
      ? `Account created! Request sent to ${targetAssoc.name} Admin${locLabel ? ` (${locLabel})` : ''} for verification.`
      : 'Registration submitted! An admin must approve your account before member access.';
    return { ...created, associationId: targetAssoc?.id || null, associationName: targetAssoc?.name || null, message: msg };
  }
  if (method === 'GET' && path === '/me') {
    let overrides = {};
    try { overrides = JSON.parse(localStorage.getItem('ucn-demo-profile-overrides') || '{}'); } catch { /* ignore */ }
    const saved = overrides[account?.userId] || {};
    const isGoogleNew = account?.authProvider === 'GOOGLE';
    const defaultMeta = {
      bloodGroup: isGoogleNew ? '' : (account?.bloodGroup || 'O+'),
      presentAddress: isGoogleNew ? '' : (account?.presentAddress || 'Tejgaon, Dhaka'),
      phone: isGoogleNew ? '' : (account?.phone || '01700-000001'),
      departmentName: account?.departmentName || (isGoogleNew ? '' : 'CSE'),
      batchLabel: account?.batchLabel || (isGoogleNew ? '' : 'Batch 61'),
      homeDistrict: saved.homeDistrict || (isGoogleNew ? '' : 'Dhaka'),
      homeUpazila: saved.homeUpazila || '',
      createdAt: account?.createdAt || new Date(Date.now() - (isGoogleNew ? 1 : 2) * 86400000).toISOString(),
    };
    const merged = { ...account, ...defaultMeta, ...saved };
    if (saved.associationId && saved.associationName) {
      merged.associations = [{ id: saved.associationId, slug: saved.divisionSlug || '', name: saved.associationName, roleCode: 'STUDENT' }];
    }
    const roles = merged.roles || [];
    const isGlobal = roles.includes('SUPER_ADMIN') || roles.includes('CENTRAL_ADMIN');
    const hasDivision = isGlobal || (merged.associations || []).length > 0 || Boolean(String(merged.homeDistrict || '').trim());
    const complete = !isGoogleNew || Boolean(
      String(merged.bloodGroup || '').trim()
      && String(merged.presentAddress || '').trim()
      && String(merged.phone || '').trim()
      && hasDivision
    );
    const daysElapsed = Math.max(0, Math.floor((Date.now() - new Date(merged.createdAt).getTime()) / 86400000));
    const graceDaysLeft = complete ? 0 : Math.max(0, 7 - daysElapsed);
    const profileRequired = !complete && daysElapsed >= 7;
    const missingProfileFields = [];
    if (!String(merged.phone || '').trim()) missingProfileFields.push('phone');
    if (!hasDivision) missingProfileFields.push('division');
    if (!String(merged.bloodGroup || '').trim()) missingProfileFields.push('bloodGroup');
    if (!String(merged.presentAddress || '').trim()) missingProfileFields.push('presentAddress');
    const scopedAssociations = merged.associations || [];
    return {
      ...merged,
      scopedAssociations,
      primaryAssociationId: scopedAssociations[0]?.id || undefined,
      primaryAssociationName: scopedAssociations[0]?.name || undefined,
      profileComplete: complete,
      profileIncomplete: !complete,
      profileGraceDaysLeft: graceDaysLeft,
      profileDaysRemaining: graceDaysLeft,
      profileRequired,
      profileGateLocked: profileRequired,
      missingProfileFields,
      demoMode: true,
    };
  }

  if (method === 'GET' && path === '/public/site-settings') return db.siteSettings;
  if (method === 'PATCH' && path === '/admin/site-settings') {
    if (body && 'exploreHeroImageUrl' in body) {
      db.siteSettings.exploreHeroImageUrl = body.exploreHeroImageUrl || null;
      saveStoredMedia({ exploreHeroImageUrl: db.siteSettings.exploreHeroImageUrl });
      pushAudit(account, 'SITE_BANNER_UPDATED', 'ASSOCIATION', 'Updated Explore hero banner image', { targetName: 'Explore Hero Banner' });
    }
    return db.siteSettings;
  }
  if (method === 'GET' && path === '/public/associations') return db.associations;
  if (method === 'GET' && path === '/public/events') return db.events;
  if (method === 'GET' && path === '/public/notices') {
    return db.notices.filter((n) => n.scope === 'PUBLIC' && !n.associationId);
  }
  if (method === 'GET' && path === '/notices') {
    const roles = account?.roles || [];
    const isGlobal = roles.includes('SUPER_ADMIN') || roles.includes('CENTRAL_ADMIN');
    if (isGlobal) return db.notices;
    const myAssocIds = new Set((account?.associations || []).map((a) => a.id));
    return db.notices.filter((n) => (n.scope === 'PUBLIC' && !n.associationId) || (n.associationId && myAssocIds.has(n.associationId)));
  }
  if (method === 'POST' && path === '/notices') {
    const assoc = body?.scope === 'PUBLIC' ? null : (db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0] || null);
    const created = {
      id: `nt-${Date.now()}`,
      scope: body?.scope === 'PUBLIC' ? 'PUBLIC' : 'ASSOCIATION',
      associationId: assoc?.id || null,
      associationName: assoc?.name || 'Central (All Divisions)',
      category: String(body?.category || 'OFFICIAL').toUpperCase(),
      title: body?.title || 'New Notice',
      body: body?.body || '',
      status: 'PUBLISHED',
      urgent: Boolean(body?.urgent),
      publishedAt: new Date().toISOString(),
      actionLabel: body?.actionLabel || '',
      actionUrl: body?.actionUrl || '',
      readByMe: false,
      coverImageUrl: body?.coverImageUrl || null,
    };
    db.notices.unshift(created);
    pushAudit(account, 'NOTICE_PUBLISHED', 'NOTICE', created.title, { associationId: created.associationId, targetName: created.associationName });
    return created;
  }
  if (method === 'PATCH' && /^\/notices\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const n = db.notices.find((x) => x.id === id);
    if (n && body) {
      const assoc = body.scope === 'PUBLIC' ? null : (db.associations.find((a) => a.id === body.associationId) || (n.associationId ? db.associations.find((a) => a.id === n.associationId) : null));
      Object.assign(n, {
        scope: body.scope || n.scope,
        associationId: body.scope === 'PUBLIC' ? null : (assoc?.id || n.associationId),
        associationName: body.scope === 'PUBLIC' ? 'Central (All Divisions)' : (assoc?.name || n.associationName),
        category: body.category || n.category,
        title: body.title || n.title,
        body: body.body ?? n.body,
        urgent: body.urgent != null ? Boolean(body.urgent) : n.urgent,
        actionLabel: body.actionLabel ?? n.actionLabel,
        actionUrl: body.actionUrl ?? n.actionUrl,
      });
      if (body.coverImageUrl) n.coverImageUrl = body.coverImageUrl;
      pushAudit(account, 'NOTICE_UPDATED', 'NOTICE', n.title, { associationId: n.associationId, targetName: n.associationName });
    }
    return n;
  }
  if (method === 'DELETE' && /^\/notices\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.notices.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const removed = db.notices.splice(idx, 1)[0];
      pushAudit(account, 'NOTICE_DELETED', 'NOTICE', removed.title, { associationId: removed.associationId, targetName: removed.associationName });
    }
    return null;
  }
  if (method === 'POST' && /^\/notices\/[^/]+\/read$/.test(path)) {
    const id = path.split('/')[2];
    const n = db.notices.find((x) => x.id === id);
    if (n) n.readByMe = true;
    return n;
  }
  if (method === 'GET' && path === '/public/campaigns') return db.campaigns;
  if (method === 'GET' && path === '/public/urgent-blood-calls') {
    // Public homepage is strictly privacy-safe (NO phone numbers, WhatsApp, or emails exposed publicly!)
    return db.bloodCalls.map((b) => ({
      id: b.id,
      associationId: b.associationId,
      associationName: b.associationName,
      bloodGroup: b.bloodGroup,
      hospital: b.hospital,
      coarseLocation: b.coarseLocation,
      status: b.status,
      responseCount: b.responseCount,
    }));
  }
  if (method === 'GET' && path === '/blood-requests/active') {
    return db.bloodCalls.map((b) => ({
      ...b,
      isRequester: Boolean(account && b.requesterId === account.userId),
      respondedByMe: db.bloodResponses.some((r) => r.bloodRequestId === b.id && r.userId === account?.userId && r.status === 'ACCEPTED'),
    }));
  }
  if (method === 'POST' && path === '/blood-requests') {
    const assoc = db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0];
    const created = {
      id: `bl-${Date.now()}`,
      associationId: assoc?.id || ASSOCS[0].id,
      associationName: assoc?.name || 'Central Community',
      requesterId: account?.userId || 'demo-u-student',
      requesterName: account?.displayName || 'SEU Student',
      requesterPhone: body?.phone || account?.phone || '',
      requesterWhatsapp: body?.whatsapp || body?.phone || account?.phone || '',
      requesterEmail: body?.email || account?.email || '',
      bloodGroup: String(body?.bloodGroup || 'O+').toUpperCase(),
      hospital: body?.hospital || 'Hospital',
      coarseLocation: body?.coarseLocation || 'Dhaka · Pending verification',
      status: 'VERIFIED',
      responseCount: 0,
    };
    db.bloodCalls.unshift(created);
    return created;
  }
  if (method === 'POST' && /^\/blood-requests\/[^/]+\/respond$/.test(path)) {
    const reqId = path.split('/')[2];
    const call = db.bloodCalls.find((b) => b.id === reqId);
    const nextStatus = body?.status || 'ACCEPTED';
    const existing = db.bloodResponses.find((r) => r.bloodRequestId === reqId && r.userId === account?.userId);
    const donorPhone = body?.phone || account?.phone || '01700-000000';
    const donorWa = body?.whatsapp || donorPhone;
    const donorEmail = body?.email || account?.email || '';
    if (existing) {
      if (existing.status === 'ACCEPTED' && nextStatus !== 'ACCEPTED' && call) call.responseCount = Math.max(0, call.responseCount - 1);
      if (existing.status !== 'ACCEPTED' && nextStatus === 'ACCEPTED' && call) call.responseCount += 1;
      existing.status = nextStatus;
      existing.phone = donorPhone;
      existing.whatsapp = donorWa;
      existing.email = donorEmail;
      existing.respondedAt = new Date().toISOString();
    } else {
      db.bloodResponses.unshift({
        bloodRequestId: reqId,
        userId: account?.userId,
        fullName: account?.displayName || 'Verified Student',
        email: donorEmail,
        phone: donorPhone,
        whatsapp: donorWa,
        status: nextStatus,
        respondedAt: new Date().toISOString(),
      });
      if (nextStatus === 'ACCEPTED' && call) call.responseCount += 1;
    }
    if (nextStatus === 'ACCEPTED' && call && call.requesterId !== account?.userId) {
      db.notifications.unshift({
        id: `nf-${Date.now()}`,
        title: `Donor matched for ${call.bloodGroup}`,
        safeBody: `${account?.displayName || 'A donor'} (${donorEmail}, ${donorPhone}) responded to your request at ${call.hospital}.`,
        readAt: null,
      });
    }
    return { status: nextStatus, responseCount: call?.responseCount || 0 };
  }
  if (method === 'GET' && /^\/blood-requests\/[^/]+\/responses$/.test(path)) {
    const reqId = path.split('/')[2];
    const call = db.bloodCalls.find((b) => b.id === reqId);
    const canManage = account?.permissions?.includes('BLOOD_MANAGE');
    const isOwner = account && call?.requesterId === account.userId;
    if (!isOwner && !canManage) {
      throw Object.assign(new Error('Only the requester or blood coordinator can view donor contact details.'), { status: 403, code: 'FORBIDDEN' });
    }
    return db.bloodResponses
      .filter((r) => r.bloodRequestId === reqId && r.status === 'ACCEPTED')
      .map((r) => ({ donorUserId: r.userId, fullName: r.fullName, email: r.email, phone: r.phone, whatsapp: r.whatsapp, status: r.status, respondedAt: r.respondedAt }));
  }
  if (method === 'POST' && path === '/events') {
    const dt = body?.startsAt ? new Date(body.startsAt) : new Date(Date.now() + 86400000 * 7);
    const ev = {
      id: `ev-${Date.now()}`,
      title: body?.title || 'New Event',
      venue: body?.venue || 'Southeast University',
      capacity: Number(body?.capacity || 100),
      registeredCount: 0,
      startsAt: dt.toISOString(),
      status: body?.status || 'PUBLISHED',
      description: body?.description || '',
      guests: body?.guests || '',
      highlights: body?.highlights || '',
      coverImageUrl: body?.coverImageUrl || null,
      day: String(dt.getDate()).padStart(2, '0'),
      month: dt.toLocaleString('en', { month: 'short' }).toUpperCase(),
    };
    db.events.unshift(ev);
    db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'EVENT_CREATED', resourceType: 'EVENT', reason: ev.title, occurredAt: new Date().toISOString() });
    return ev;
  }
  if (method === 'PATCH' && /^\/events\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const ev = db.events.find((x) => x.id === id);
    if (ev && body) {
      Object.assign(ev, {
        title: body.title || ev.title,
        venue: body.venue || ev.venue,
        capacity: Number(body.capacity || ev.capacity),
        status: body.status || ev.status,
        description: body.description ?? ev.description,
        guests: body.guests ?? ev.guests,
        highlights: body.highlights ?? ev.highlights,
      });
      if (body.startsAt) {
        const dt = new Date(body.startsAt);
        ev.startsAt = dt.toISOString();
        ev.day = String(dt.getDate()).padStart(2, '0');
        ev.month = dt.toLocaleString('en', { month: 'short' }).toUpperCase();
      }
      if (body.coverImageUrl) ev.coverImageUrl = body.coverImageUrl;
      db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'EVENT_UPDATED', resourceType: 'EVENT', reason: ev.title, occurredAt: new Date().toISOString() });
    }
    return ev;
  }
  if (method === 'DELETE' && /^\/events\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.events.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const removed = db.events.splice(idx, 1)[0];
      db.eventRegistrations = db.eventRegistrations.filter((r) => r.eventId !== id);
      db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'EVENT_DELETED', resourceType: 'EVENT', reason: removed.title, occurredAt: new Date().toISOString() });
    }
    return null;
  }
  if (method === 'GET' && /^\/events\/[^/]+\/registrations$/.test(path)) {
    const eventId = path.split('/')[2];
    return db.eventRegistrations.filter((r) => r.eventId === eventId);
  }
  if (method === 'POST' && path === '/campaigns') {
    const cp = {
      id: `cp-${Date.now()}`,
      title: body?.title || 'New Campaign',
      scope: body?.scope || 'DIVISION',
      category: body?.category || 'Welfare',
      status: body?.status || 'PUBLISHED',
      progress: Number(body?.progress || 0),
      raised: body?.raised || '0 / 100 target',
      objectives: body?.objectives || '',
      serviceArea: body?.serviceArea || '',
      donationInfo: body?.donationInfo || '',
      coverImageUrl: body?.coverImageUrl || null,
    };
    db.campaigns.unshift(cp);
    return cp;
  }
  if (method === 'PATCH' && /^\/campaigns\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const cp = db.campaigns.find((x) => x.id === id);
    if (cp && body) {
      Object.assign(cp, {
        title: body.title || cp.title,
        scope: body.scope || cp.scope,
        category: body.category || cp.category,
        status: body.status || cp.status,
        progress: body.progress != null ? Number(body.progress) : cp.progress,
        raised: body.raised || cp.raised,
        objectives: body.objectives ?? cp.objectives,
        serviceArea: body.serviceArea ?? cp.serviceArea,
        donationInfo: body.donationInfo ?? cp.donationInfo,
      });
      if (body.coverImageUrl) cp.coverImageUrl = body.coverImageUrl;
    }
    return cp;
  }
  if (method === 'DELETE' && /^\/campaigns\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.campaigns.findIndex((x) => x.id === id);
    if (idx >= 0) db.campaigns.splice(idx, 1);
    db.campaignParticipants = db.campaignParticipants.filter((p) => p.campaignId !== id);
    return null;
  }
  if (method === 'GET' && path === '/campaign-participants') return db.campaignParticipants;
  if (method === 'POST' && /^\/campaigns\/[^/]+\/participants$/.test(path)) {
    const cid = path.split('/')[2];
    const cp = db.campaigns.find((x) => x.id === cid);
    if (db.campaignParticipants.some((p) => p.campaignId === cid && p.userId === account?.userId)) {
      throw Object.assign(new Error('You already requested to join this campaign.'), { status: 409 });
    }
    const rec = {
      id: `cpq-${Date.now()}`,
      campaignId: cid,
      campaignTitle: cp?.title || 'Campaign',
      userId: account?.userId,
      name: account?.displayName || 'SEU Student',
      email: account?.email || '',
      phone: account?.phone || '',
      note: body?.note || 'Volunteer participant',
      status: 'PENDING',
    };
    db.campaignParticipants.unshift(rec);
    return rec;
  }
  if (method === 'POST' && /^\/campaign-participants\/[^/]+\/(approve|reject)$/.test(path)) {
    const [, , id, act] = path.split('/');
    const p = db.campaignParticipants.find((x) => x.id === id);
    if (p) p.status = act === 'approve' ? 'APPROVED' : 'REJECTED';
    return p;
  }
  if (method === 'PATCH' && /^\/campaign-participants\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const p = db.campaignParticipants.find((x) => x.id === id);
    if (p && body) Object.assign(p, { note: body.note ?? p.note, status: body.status || p.status });
    return p;
  }
  if (method === 'PATCH' && /^\/blog\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const b = db.blogPosts.find((x) => x.id === id);
    if (!b) throw Object.assign(new Error('Story not found.'), { status: 404 });
    const roles = account?.roles || [];
    const isGlobal = roles.includes('SUPER_ADMIN') || roles.includes('CENTRAL_ADMIN');
    const isOwnAssocAdmin = roles.includes('ASSOCIATION_ADMIN') && (account?.associations || []).some((a) => a.id === b.associationId);
    const isAuthor = account?.userId && b.authorId === account.userId;
    if (!isGlobal && !isOwnAssocAdmin && !isAuthor) {
      throw Object.assign(new Error('You can only edit your own stories or stories inside your division.'), { status: 403 });
    }
    if (b && body) {
      Object.assign(b, {
        title: body.title || b.title,
        category: body.category || b.category,
        eventDate: body.eventDate || b.eventDate,
        location: body.location ?? b.location,
        caption: body.caption || b.caption,
      });
      if (Array.isArray(body.tags)) b.tags = body.tags;
      if (Array.isArray(body.images)) {
        b.images = body.images.slice(0, 15);
        b.coverImageUrl = b.images[0] || body.coverImageUrl || null;
      } else if (body.coverImageUrl !== undefined) {
        b.coverImageUrl = body.coverImageUrl;
      }
      pushAudit(account, 'BLOG_POST_UPDATED', 'BLOG', `Edited "${b.title}"`, { associationId: b.associationId, targetName: b.title, targetRoute: '/dashboard/blog' });
    }
    return b;
  }
  if (method === 'GET' && path === '/me/event-registrations') {
    return db.eventRegistrations.filter((r) => r.userId === account?.userId && r.status !== 'CANCELLED');
  }
  if (method === 'GET' && path === '/public/careers') return db.careers;
  if (method === 'GET' && path === '/me/saved-careers') return db.savedCareers;
  if (method === 'POST' && path === '/careers') {
    const item = {
      id: `cr-${Date.now()}`,
      title: body?.title || 'New Opportunity',
      employer: body?.employer || 'Employer',
      listingType: String(body?.listingType || 'INTERNSHIP').toUpperCase(),
      location: body?.location || 'Dhaka',
      skills: body?.skills || '',
      stipend: body?.stipend || '',
      deadline: body?.deadline || '',
      isPublic: body?.isPublic !== false,
      associationName: body?.associationName || 'Central (All Divisions)',
      description: body?.description || '',
      applicationUrl: body?.applicationUrl || 'https://example.com',
      coverImageUrl: body?.coverImageUrl || null,
    };
    db.careers.unshift(item);
    pushAudit(account, 'CAREER_POSTED', 'CAREER', item.title, { targetName: item.employer });
    return item;
  }
  if (method === 'PATCH' && /^\/careers\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const item = db.careers.find((x) => x.id === id);
    if (item && body) {
      Object.assign(item, {
        title: body.title || item.title,
        employer: body.employer || item.employer,
        listingType: body.listingType || item.listingType,
        location: body.location ?? item.location,
        skills: body.skills ?? item.skills,
        stipend: body.stipend ?? item.stipend,
        deadline: body.deadline ?? item.deadline,
        isPublic: body.isPublic != null ? Boolean(body.isPublic) : item.isPublic,
        description: body.description ?? item.description,
        applicationUrl: body.applicationUrl || item.applicationUrl,
      });
      if (body.coverImageUrl) item.coverImageUrl = body.coverImageUrl;
      pushAudit(account, 'CAREER_UPDATED', 'CAREER', item.title, { targetName: item.employer });
    }
    return item;
  }
  if (method === 'DELETE' && /^\/careers\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.careers.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const removed = db.careers.splice(idx, 1)[0];
      pushAudit(account, 'CAREER_DELETED', 'CAREER', removed.title, { targetName: removed.employer });
    }
    return null;
  }
  if (method === 'GET' && path === '/public/research') {
    return db.research.filter((r) => r.status !== 'FULL' && (r.acceptedMembers || 0) < (r.neededMembers || 5));
  }
  if (method === 'GET' && path === '/public/lost-found') {
    return db.lostFound.map((item) => ({
      ...item,
      claimCount: db.lostFoundClaims.filter((c) => c.itemId === item.id && c.status === 'PENDING').length,
    }));
  }
  if (method === 'POST' && path === '/lost-found') {
    const assoc = db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0];
    const item = {
      id: `lf-${Date.now()}`,
      kind: String(body?.kind || 'LOST').toUpperCase(),
      category: body?.category || 'Other',
      title: body?.title || 'Campus Item',
      approximateLocation: body?.approximateLocation || 'Southeast University',
      description: body?.description || '',
      coverImageUrl: body?.coverImageUrl || null,
      associationId: assoc?.id || null,
      associationName: assoc?.name || 'Central (All Divisions)',
      postedById: account?.userId,
      postedBy: body?.posterName || account?.displayName || 'SEU Student',
      posterPhone: body?.posterPhone || account?.phone || '',
      posterWhatsapp: body?.posterWhatsapp || body?.posterPhone || account?.phone || '',
      posterEmail: body?.posterEmail || account?.email || '',
      status: 'OPEN',
      postedAt: new Date().toISOString(),
      resolvedAt: null,
      resolvedNote: null,
    };
    db.lostFound.unshift(item);
    pushAudit(account, `LOST_FOUND_${item.kind}_POSTED`, 'LOST_FOUND', item.title, { associationId: item.associationId, targetName: item.postedBy });
    return item;
  }
  if (method === 'PATCH' && /^\/lost-found\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const item = db.lostFound.find((x) => x.id === id);
    if (item && body) {
      Object.assign(item, {
        kind: body.kind || item.kind,
        category: body.category || item.category,
        title: body.title || item.title,
        approximateLocation: body.approximateLocation ?? item.approximateLocation,
        description: body.description ?? item.description,
        posterPhone: body.posterPhone ?? item.posterPhone,
        posterWhatsapp: body.posterWhatsapp ?? item.posterWhatsapp,
        posterEmail: body.posterEmail ?? item.posterEmail,
      });
      if (body.coverImageUrl) item.coverImageUrl = body.coverImageUrl;
      pushAudit(account, 'LOST_FOUND_UPDATED', 'LOST_FOUND', item.title, { associationId: item.associationId, targetName: item.postedBy });
    }
    return item;
  }
  if (method === 'DELETE' && /^\/lost-found\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.lostFound.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const removed = db.lostFound.splice(idx, 1)[0];
      db.lostFoundClaims = db.lostFoundClaims.filter((c) => c.itemId !== id);
      pushAudit(account, 'LOST_FOUND_DELETED', 'LOST_FOUND', removed.title, { associationId: removed.associationId, targetName: removed.postedBy });
    }
    return null;
  }
  if (method === 'POST' && /^\/lost-found\/[^/]+\/resolve$/.test(path)) {
    const id = path.split('/')[2];
    const item = db.lostFound.find((x) => x.id === id);
    if (item) {
      item.status = 'RESOLVED';
      item.resolvedAt = new Date().toISOString();
      item.resolvedNote = body?.note || `Resolved by ${account?.displayName || 'Admin'}`;
      pushAudit(account, 'LOST_FOUND_RESOLVED', 'LOST_FOUND', item.resolvedNote, { associationId: item.associationId, targetName: item.title });
    }
    return item;
  }
  if (method === 'GET' && /^\/lost-found\/[^/]+\/claims$/.test(path)) {
    const itemId = path.split('/')[2];
    return db.lostFoundClaims.filter((c) => c.itemId === itemId);
  }
  if (method === 'POST' && /^\/lost-found\/[^/]+\/claims$/.test(path)) {
    const itemId = path.split('/')[2];
    const item = db.lostFound.find((x) => x.id === itemId);
    if (item && item.status === 'RESOLVED') {
      throw Object.assign(new Error('This item is already resolved and moved to history.'), { status: 409 });
    }
    if (item) item.status = 'CLAIM_PENDING';
    const claim = {
      id: `lfc-${Date.now()}`,
      itemId,
      userId: account?.userId,
      claimantName: account?.displayName || 'SEU Student',
      claimantPhone: body?.phone || account?.phone || '',
      claimantEmail: body?.email || account?.email || '',
      evidenceNote: body?.evidenceNote || '',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    db.lostFoundClaims.unshift(claim);
    return claim;
  }
  if (method === 'POST' && /^\/lost-found\/claims\/[^/]+\/accept$/.test(path)) {
    const claimId = path.split('/')[3];
    const claim = db.lostFoundClaims.find((c) => c.id === claimId);
    if (claim) {
      claim.status = 'ACCEPTED';
      const item = db.lostFound.find((x) => x.id === claim.itemId);
      if (item) {
        item.status = 'RESOLVED';
        item.resolvedAt = new Date().toISOString();
        item.resolvedNote = `Matched & handed over to ${claim.claimantName} (${claim.claimantPhone || claim.claimantEmail || 'verified student'})`;
        pushAudit(account, 'LOST_FOUND_RESOLVED', 'LOST_FOUND', item.resolvedNote, { associationId: item.associationId, targetName: item.title });
      }
    }
    return claim;
  }
  if (method === 'GET' && path === '/public/housing') {
    return db.housing
      .filter((h) => h.status !== 'BOOKED')
      .map((h) => ({
        ...h,
        requestCount: db.housingRequests.filter((r) => r.housingId === h.id && r.status === 'PENDING').length,
      }));
  }
  if (method === 'GET' && /^\/housing\/[^/]+\/contact-requests$/.test(path)) {
    const hid = path.split('/')[2];
    return db.housingRequests.filter((r) => r.housingId === hid);
  }
  if (method === 'POST' && /^\/housing\/contact-requests\/[^/]+\/accept$/.test(path)) {
    const reqId = path.split('/')[3];
    const req = db.housingRequests.find((r) => r.id === reqId);
    if (req) {
      req.status = 'ACCEPTED';
      db.housingRequests.forEach((other) => {
        if (other.housingId === req.housingId && other.id !== req.id && other.status === 'PENDING') {
          other.status = 'DECLINED';
        }
      });
      const h = db.housing.find((x) => x.id === req.housingId);
      if (h) {
        h.status = 'BOOKED';
        h.bookedBy = req.requesterName;
        pushAudit(account, 'HOUSING_BOOKED', 'HOUSING', `Booked by ${req.requesterName}`, { associationId: h.associationId, targetName: h.title });
      }
    }
    return req;
  }
  if (method === 'POST' && /^\/housing\/[^/]+\/mark-booked$/.test(path)) {
    const hid = path.split('/')[2];
    const h = db.housing.find((x) => x.id === hid);
    if (h) {
      h.status = 'BOOKED';
      h.bookedBy = body?.bookedBy || account?.displayName || 'Confirmed tenant';
      pushAudit(account, 'HOUSING_BOOKED', 'HOUSING', `Marked booked (${h.bookedBy})`, { associationId: h.associationId, targetName: h.title });
    }
    return h;
  }
  if (method === 'POST' && path === '/housing') {
    const assoc = db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0];
    const item = {
      id: `hs-${Date.now()}`,
      housingType: String(body?.housingType || 'MESS').toUpperCase(),
      title: body?.title || 'Student Housing',
      areaName: body?.areaName || 'Dhaka',
      houseNo: body?.houseNo || '',
      roadNo: body?.roadNo || '',
      floor: body?.floor || '',
      rentBdt: Number(body?.rentBdt || 4000),
      depositBdt: Number(body?.depositBdt || body?.rentBdt || 4000),
      seatsAvailable: Number(body?.seatsAvailable || 1),
      gender: body?.gender || 'ANY',
      utilities: Array.isArray(body?.utilities) ? body.utilities : [],
      details: body?.details || '',
      images: Array.isArray(body?.images) ? body.images : [],
      associationId: assoc?.id || null,
      associationName: assoc?.name || 'Central (All Divisions)',
      ownerId: account?.userId,
      ownerName: body?.ownerName || account?.displayName || 'SEU Student',
      ownerPhone: body?.ownerPhone || account?.phone || '',
      ownerWhatsapp: body?.ownerWhatsapp || body?.ownerPhone || account?.phone || '',
      ownerEmail: body?.ownerEmail || account?.email || '',
      postedBy: account?.displayName || 'SEU Student',
      status: 'PUBLISHED',
    };
    db.housing.unshift(item);
    pushAudit(account, 'HOUSING_LISTING_POSTED', 'HOUSING', item.title, { associationId: item.associationId, targetName: item.postedBy });
    return item;
  }
  if (method === 'PATCH' && /^\/housing\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const item = db.housing.find((x) => x.id === id);
    if (item && body) {
      Object.assign(item, {
        housingType: body.housingType || item.housingType,
        title: body.title || item.title,
        areaName: body.areaName ?? item.areaName,
        houseNo: body.houseNo ?? item.houseNo,
        roadNo: body.roadNo ?? item.roadNo,
        floor: body.floor ?? item.floor,
        rentBdt: body.rentBdt != null ? Number(body.rentBdt) : item.rentBdt,
        depositBdt: body.depositBdt != null ? Number(body.depositBdt) : item.depositBdt,
        seatsAvailable: body.seatsAvailable != null ? Number(body.seatsAvailable) : item.seatsAvailable,
        gender: body.gender || item.gender,
        utilities: Array.isArray(body.utilities) ? body.utilities : item.utilities,
        details: body.details ?? item.details,
        images: Array.isArray(body.images) ? body.images : item.images,
        ownerPhone: body.ownerPhone ?? item.ownerPhone,
        ownerWhatsapp: body.ownerWhatsapp ?? item.ownerWhatsapp,
        ownerEmail: body.ownerEmail ?? item.ownerEmail,
      });
      pushAudit(account, 'HOUSING_LISTING_UPDATED', 'HOUSING', item.title, { associationId: item.associationId, targetName: item.ownerName });
    }
    return item;
  }
  if (method === 'DELETE' && /^\/housing\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.housing.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const removed = db.housing.splice(idx, 1)[0];
      pushAudit(account, 'HOUSING_LISTING_DELETED', 'HOUSING', removed.title, { associationId: removed.associationId, targetName: removed.ownerName });
    }
    return null;
  }
  if (method === 'GET' && path === '/public/blog') {
    const q = (params.get('q') || '').trim().toLowerCase();
    const cat = (params.get('category') || 'ALL').toUpperCase();
    const assocId = params.get('associationId');
    return db.blogPosts
      .filter((b) => {
        const okCat = cat === 'ALL' || b.category === cat;
        const okAssoc = !assocId || b.associationId === assocId;
        const okQ = !q || `${b.title} ${b.caption} ${b.location} ${b.associationName} ${b.category} ${(b.tags || []).join(' ')}`.toLowerCase().includes(q);
        return okCat && okAssoc && okQ;
      })
      .map((b) => ({
        ...b,
        commentCount: db.blogComments.filter((c) => c.postId === b.id).length,
      }));
  }
  if (method === 'POST' && path === '/blog') {
    const assoc = db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0];
    const imgs = Array.isArray(body?.images) ? body.images.slice(0, 15) : (body?.coverImageUrl ? [body.coverImageUrl] : []);
    const post = {
      id: `bg-${Date.now()}`,
      associationId: assoc?.id || ASSOCS[0].id,
      associationName: assoc?.name || 'Central Community',
      authorId: account?.userId,
      authorName: account?.displayName || 'SEU Student',
      category: String(body?.category || 'EVENT').toUpperCase(),
      tags: Array.isArray(body?.tags) ? body.tags : [],
      title: body?.title || 'Campus Memory',
      caption: body?.caption || '',
      eventDate: body?.eventDate || new Date().toISOString().slice(0, 10),
      location: body?.location || 'Southeast University',
      coverImageUrl: imgs[0] || body?.coverImageUrl || null,
      images: imgs,
      likeCount: 0,
      likedByMe: false,
      createdAt: new Date().toISOString(),
    };
    db.blogPosts.unshift(post);
    return post;
  }
  if (method === 'PUT' && /^\/blog\/[^/]+\/like$/.test(path)) {
    const id = path.split('/')[2];
    const b = db.blogPosts.find((x) => x.id === id);
    if (b && !b.likedByMe) { b.likedByMe = true; b.likeCount = (b.likeCount || 0) + 1; }
    return b;
  }
  if (method === 'DELETE' && /^\/blog\/[^/]+\/like$/.test(path)) {
    const id = path.split('/')[2];
    const b = db.blogPosts.find((x) => x.id === id);
    if (b && b.likedByMe) { b.likedByMe = false; b.likeCount = Math.max(0, (b.likeCount || 1) - 1); }
    return null;
  }
  if (method === 'GET' && /^\/blog\/[^/]+\/comments$/.test(path)) {
    const id = path.split('/')[2];
    const uid = account?.userId || 'anon';
    return db.blogComments
      .filter((c) => c.postId === id)
      .map((c) => ({
        ...c,
        likeCount: c.likeCount || 0,
        dislikeCount: c.dislikeCount || 0,
        myReaction: (c.reactions && c.reactions[uid]) || null,
      }));
  }
  if (method === 'POST' && /^\/blog\/comments\/[^/]+\/react$/.test(path)) {
    const cid = path.split('/')[3];
    const uid = account?.userId || 'anon';
    const c = db.blogComments.find((x) => x.id === cid);
    if (!c) throw Object.assign(new Error('Comment not found.'), { status: 404 });
    if (!c.reactions) c.reactions = {};
    const prev = c.reactions[uid] || null;
    const next = String(body?.reaction || 'NONE').toUpperCase();
    if (prev === 'LIKE') c.likeCount = Math.max(0, (c.likeCount || 1) - 1);
    if (prev === 'DISLIKE') c.dislikeCount = Math.max(0, (c.dislikeCount || 1) - 1);
    if (next === 'LIKE') { c.reactions[uid] = 'LIKE'; c.likeCount = (c.likeCount || 0) + 1; }
    else if (next === 'DISLIKE') { c.reactions[uid] = 'DISLIKE'; c.dislikeCount = (c.dislikeCount || 0) + 1; }
    else { delete c.reactions[uid]; }
    return { likeCount: c.likeCount || 0, dislikeCount: c.dislikeCount || 0, myReaction: c.reactions[uid] || null };
  }
  if (method === 'DELETE' && /^\/blog\/comments\/[^/]+$/.test(path)) {
    const cid = path.split('/')[3];
    const idx = db.blogComments.findIndex((x) => x.id === cid);
    if (idx >= 0) db.blogComments.splice(idx, 1);
    return null;
  }
  if (method === 'POST' && /^\/blog\/[^/]+\/comments$/.test(path)) {
    const id = path.split('/')[2];
    const c = { id: `bc-${Date.now()}`, postId: id, authorId: account?.userId, authorName: account?.displayName || 'Student', body: body?.body || '', createdAt: new Date().toISOString(), likeCount: 0, dislikeCount: 0, reactions: {} };
    db.blogComments.push(c);
    return { ...c, myReaction: null };
  }
  if (method === 'DELETE' && /^\/blog\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.blogPosts.findIndex((x) => x.id === id);
    if (idx < 0) return null;
    const b = db.blogPosts[idx];
    const roles = account?.roles || [];
    const isGlobal = roles.includes('SUPER_ADMIN') || roles.includes('CENTRAL_ADMIN');
    const isOwnAssocAdmin = roles.includes('ASSOCIATION_ADMIN') && (account?.associations || []).some((a) => a.id === b.associationId);
    const isAuthor = account?.userId && b.authorId === account.userId;
    if (!isGlobal && !isOwnAssocAdmin && !isAuthor) {
      throw Object.assign(new Error('You can only delete your own stories or stories inside your division.'), { status: 403 });
    }
    db.blogPosts.splice(idx, 1);
    pushAudit(account, 'BLOG_POST_DELETED', 'BLOG', `Deleted "${b.title}"`, { associationId: b.associationId, targetName: b.title, targetRoute: '/dashboard/blog' });
    return null;
  }
  if (method === 'GET' && path === '/public/alumni') return db.alumni.filter((a) => a.verificationStatus === 'VERIFIED');
  if (method === 'GET' && path === '/admin/alumni/pending') return db.alumni.filter((a) => a.verificationStatus === 'PENDING');
  if (method === 'PUT' && path === '/me/alumni-profile') {
    const assoc = db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0];
    const existing = db.alumni.find((a) => a.userId === account?.userId);
    const next = {
      userId: account?.userId,
      displayName: account?.displayName || 'SEU Student',
      associationId: assoc?.id || ASSOCS[0].id,
      associationName: assoc?.name || 'Southeast University',
      graduationYear: Number(body?.graduationYear || 2026),
      batchLabel: body?.batchLabel || 'Batch 60',
      departmentName: body?.departmentName || 'CSE',
      occupation: body?.occupation || 'Graduate',
      employer: body?.employer || '',
      phone: body?.phone || account?.phone || '',
      email: body?.email || account?.email || '',
      facebookUrl: body?.facebookUrl || '',
      linkedinUrl: body?.linkedinUrl || '',
      photoUrl: body?.photoUrl || account?.avatarUrl || null,
      coverUrl: body?.coverUrl || null,
      bio: body?.bio || '',
      verificationStatus: existing?.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING',
    };
    if (existing) Object.assign(existing, next);
    else db.alumni.unshift(next);
    return next;
  }
  if (method === 'PATCH' && /^\/admin\/alumni\/[^/]+$/.test(path)) {
    const uid = path.split('/')[3];
    const a = db.alumni.find((x) => x.userId === uid);
    if (a && body) {
      const assoc = db.associations.find((x) => x.id === body.associationId);
      Object.assign(a, {
        displayName: body.displayName || a.displayName,
        email: body.email || a.email,
        phone: body.phone ?? a.phone,
        batchLabel: body.batchLabel || a.batchLabel,
        departmentName: body.departmentName || a.departmentName,
        graduationYear: Number(body.graduationYear || a.graduationYear),
        occupation: body.occupation ?? a.occupation,
        employer: body.employer ?? a.employer,
        facebookUrl: body.facebookUrl ?? a.facebookUrl,
        linkedinUrl: body.linkedinUrl ?? a.linkedinUrl,
        bio: body.bio ?? a.bio,
        associationId: assoc ? assoc.id : a.associationId,
        associationName: assoc ? assoc.name : a.associationName,
      });
      db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'ALUMNI_UPDATED', resourceType: 'ALUMNI', reason: a.displayName || uid, occurredAt: new Date().toISOString() });
    }
    return a;
  }
  if (method === 'DELETE' && /^\/admin\/alumni\/[^/]+$/.test(path)) {
    const uid = path.split('/')[3];
    const idx = db.alumni.findIndex((x) => x.userId === uid);
    if (idx >= 0) {
      const removed = db.alumni.splice(idx, 1)[0];
      db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'ALUMNI_DELETED', resourceType: 'ALUMNI', reason: removed.displayName || uid, occurredAt: new Date().toISOString() });
    }
    return null;
  }
  if (method === 'POST' && /^\/admin\/alumni\/[^/]+\/verify$/.test(path)) {
    const uid = path.split('/')[3];
    const a = db.alumni.find((x) => x.userId === uid);
    if (a) a.verificationStatus = 'VERIFIED';
    db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'STUDENT_PROMOTED_TO_ALUMNI', resourceType: 'ALUMNI', reason: a?.displayName || uid, occurredAt: new Date().toISOString() });
    return null;
  }
  if (method === 'POST' && /^\/admin\/alumni\/[^/]+\/reject$/.test(path)) {
    const uid = path.split('/')[3];
    const a = db.alumni.find((x) => x.userId === uid);
    if (a) a.verificationStatus = 'REJECTED';
    return null;
  }
  if (method === 'PUT' && path === '/me/avatar') {
    if (account) account.avatarUrl = body?.avatarUrl || null;
    return null;
  }
  if (method === 'DELETE' && path === '/me/avatar') {
    if (account) account.avatarUrl = null;
    return null;
  }
  if (method === 'GET' && /^\/associations\/[^/]+\/committee\/members$/.test(path)) {
    const assocId = path.split('/')[2];
    const rank = (m) => {
      if (m.hierarchyTier) return m.hierarchyTier;
      const p = String(m.position || '').toLowerCase();
      if (p.includes('president') && !p.includes('vice')) return 1;
      if (p.includes('vice president') || p.includes('general secretary') || p.includes('treasurer')) return 2;
      if (p.includes('secretary') || p.includes('coordinator')) return 3;
      return 4;
    };
    return db.committeeMembers
      .filter((m) => m.associationId === assocId)
      .sort((a, b) => rank(a) - rank(b));
  }
  if (method === 'POST' && /^\/associations\/[^/]+\/committee\/members$/.test(path)) {
    const assocId = path.split('/')[2];
    const pos = String(body?.position || 'Executive Member');
    const pLow = pos.toLowerCase();
    const tier = pLow.includes('president') && !pLow.includes('vice') ? 1
      : (pLow.includes('vice president') || pLow.includes('general secretary') || pLow.includes('treasurer')) ? 2
      : (pLow.includes('secretary') || pLow.includes('coordinator')) ? 3 : 4;
    const m = {
      id: `cm-${Date.now()}`,
      associationId: assocId,
      hierarchyTier: tier,
      position: pos,
      fullName: body?.fullName || 'Member',
      department: body?.department || '',
      district: body?.district || '',
      bio: body?.bio || '',
      email: body?.email || '',
      phone: body?.phone || '',
      whatsapp: body?.whatsapp || '',
      facebookUrl: body?.facebookUrl || '',
      linkedinUrl: body?.linkedinUrl || '',
    };
    db.committeeMembers.push(m);
    pushAudit(account, 'COMMITTEE_MEMBER_ADDED', 'COMMITTEE', `${m.position} — ${m.fullName}`, { associationId: assocId, targetName: m.fullName });
    return m;
  }
  if (method === 'PATCH' && /^\/associations\/[^/]+\/committee\/members\/[^/]+$/.test(path)) {
    const assocId = path.split('/')[2];
    const mid = path.split('/')[5];
    const m = db.committeeMembers.find((x) => x.id === mid && x.associationId === assocId);
    if (m && body) {
      const pos = body.position || m.position;
      const pLow = String(pos).toLowerCase();
      m.hierarchyTier = pLow.includes('president') && !pLow.includes('vice') ? 1
        : (pLow.includes('vice president') || pLow.includes('general secretary') || pLow.includes('treasurer')) ? 2
        : (pLow.includes('secretary') || pLow.includes('coordinator')) ? 3 : 4;
      Object.assign(m, {
        position: pos,
        fullName: body.fullName || m.fullName,
        department: body.department ?? m.department,
        district: body.district ?? m.district,
        bio: body.bio ?? m.bio,
        phone: body.phone ?? m.phone,
        whatsapp: body.whatsapp ?? m.whatsapp,
        email: body.email ?? m.email,
        facebookUrl: body.facebookUrl ?? m.facebookUrl,
        linkedinUrl: body.linkedinUrl ?? m.linkedinUrl,
      });
      pushAudit(account, 'COMMITTEE_MEMBER_UPDATED', 'COMMITTEE', `${m.position} — ${m.fullName}`, { associationId: assocId, targetName: m.fullName });
    }
    return m;
  }
  if (method === 'DELETE' && /^\/associations\/[^/]+\/committee\/members\/[^/]+$/.test(path)) {
    const assocId = path.split('/')[2];
    const mid = path.split('/')[5];
    const idx = db.committeeMembers.findIndex((x) => x.id === mid && x.associationId === assocId);
    if (idx >= 0) {
      const removed = db.committeeMembers.splice(idx, 1)[0];
      pushAudit(account, 'COMMITTEE_MEMBER_REMOVED', 'COMMITTEE', `${removed.position} — ${removed.fullName}`, { associationId: assocId, targetName: removed.fullName });
    }
    return null;
  }
  if (method === 'PATCH' && /^\/admin\/(events|campaigns|notices)\/[^/]+\/cover$/.test(path)) {
    const [, , kind, id] = path.split('/');
    const item = db[kind]?.find((x) => x.id === id);
    if (item) item.coverImageUrl = body?.coverImageUrl || null;
    return item;
  }
  if (method === 'GET' && path === '/mentors') return db.mentors;
  if (method === 'GET' && path === '/volunteer-tasks') return db.volunteerTasks;
  if (method === 'GET' && path === '/me/help-requests') return db.helpRequests.filter((r) => r.userId === account?.userId || account?.permissions?.includes('WELFARE_MANAGE'));
  if (method === 'GET' && path === '/help-requests/community') return db.helpRequests.filter((r) => r.visibility === 'COMMUNITY');
  if (method === 'POST' && /^\/help-requests\/[^/]+\/offer$/.test(path)) {
    const id = path.split('/')[2];
    const req = db.helpRequests.find((x) => x.id === id);
    if (!req) throw Object.assign(new Error('Help request not found.'), { status: 404 });
    if (!req.helpers.some((h) => h.userId === account?.userId)) {
      req.helpers.push({
        userId: account?.userId,
        name: account?.displayName || 'SEU Student',
        phone: body?.phone || account?.phone || '',
        email: body?.email || account?.email || '',
        note: body?.note || 'Ready to help!',
      });
    }
    return req;
  }
  if (method === 'POST' && /^\/help-requests\/[^/]+\/(verify|reject)$/.test(path)) {
    const [, , id, act] = path.split('/');
    const req = db.helpRequests.find((x) => x.id === id);
    if (req) {
      req.status = act === 'verify' ? 'VERIFIED' : 'REJECTED';
      db.auditLogs.unshift({ id: `au-${Date.now()}`, action: `HELP_${req.status}`, resourceType: 'HELP_REQUEST', reason: req.reference, occurredAt: new Date().toISOString() });
    }
    return req;
  }
  if (method === 'POST' && path === '/help-requests') {
    const req = {
      id: `hp-${Date.now()}`,
      reference: `HLP-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
      userId: account?.userId,
      requesterName: account?.displayName || 'SEU Student',
      category: body?.category || 'OTHER',
      urgency: body?.urgency || 'NORMAL',
      visibility: body?.visibility || 'PRIVATE',
      description: body?.description || '',
      phone: body?.phone || account?.phone || '',
      email: body?.email || account?.email || '',
      status: body?.visibility === 'COMMUNITY' ? 'VERIFIED' : 'SUBMITTED',
      helpers: [],
    };
    db.helpRequests.unshift(req);
    return req;
  }
  if (method === 'GET' && path === '/volunteer-calls') {
    const isGlobal = account?.permissions?.includes('ASSOCIATION_MANAGE') || account?.permissions?.includes('ROLE_MANAGE');
    const myAssocId = params.get('associationId') || account?.associations?.[0]?.id;
    if (isGlobal && !params.get('associationId')) return db.volunteerCalls;
    return db.volunteerCalls.filter((c) => c.visibility === 'ALL_ASSOCIATIONS' || !c.associationId || (myAssocId && c.associationId === myAssocId));
  }
  if (method === 'POST' && path === '/volunteer-calls') {
    const assocId = body?.associationId || null;
    const assocObj = assocId ? db.associations.find((a) => a.id === assocId) : null;
    const visibility = body?.visibility === 'DIVISION_ONLY' ? 'DIVISION_ONLY' : 'ALL_ASSOCIATIONS';
    const call = {
      id: `vc-${Date.now()}`,
      title: body?.title || 'Volunteer Shift',
      eventName: body?.eventName || 'Campus Event',
      shift: body?.shift || 'Morning Shift',
      hours: Number(body?.hours || 4),
      slots: Number(body?.slots || 10),
      associationId: assocObj?.id || assocId || null,
      associationName: assocObj?.name || body?.associationName || account?.associations?.[0]?.name || 'Central (All Divisions)',
      visibility,
      coverImageUrl: body?.coverImageUrl || null,
      status: 'OPEN',
    };
    db.volunteerCalls.unshift(call);
    pushAudit(account, 'VOLUNTEER_CALL_POSTED', 'VOLUNTEER', `${call.title} (${visibility === 'ALL_ASSOCIATIONS' ? 'Public All Divisions' : 'Division Only'})`, { associationId: call.associationId, targetName: call.associationName });
    return call;
  }
  if (method === 'GET' && path === '/volunteer-applications') return db.volunteerApplications;
  if (method === 'POST' && /^\/volunteer-calls\/[^/]+\/apply$/.test(path)) {
    if (account?.roles?.includes('ALUMNI')) {
      throw Object.assign(new Error('Alumni accounts cannot apply for student volunteer shifts.'), { status: 403, code: 'ALUMNI_RESTRICTED' });
    }
    const callId = path.split('/')[2];
    const call = db.volunteerCalls.find((x) => x.id === callId);
    if (!call) throw Object.assign(new Error('Volunteer call not found.'), { status: 404 });
    if (db.volunteerApplications.some((a) => a.callId === callId && a.userId === account?.userId)) {
      throw Object.assign(new Error('You have already applied for this shift.'), { status: 409, code: 'DUPLICATE_APPLICATION' });
    }
    const app = {
      id: `va-${Date.now()}`,
      callId,
      callTitle: call.title,
      hostAssociation: call.associationName || 'Central (All Divisions)',
      shift: call.shift,
      userId: account?.userId,
      applicantName: account?.displayName || 'SEU Student',
      applicantDivision: account?.associations?.[0]?.name || 'Central',
      phone: body?.phone || account?.phone || '',
      skills: body?.skills || '',
      status: 'PENDING',
    };
    db.volunteerApplications.unshift(app);
    return app;
  }
  if (method === 'POST' && /^\/volunteer-applications\/[^/]+\/(approve|reject)$/.test(path)) {
    const [, , id, act] = path.split('/');
    const app = db.volunteerApplications.find((x) => x.id === id);
    if (app) {
      app.status = act === 'approve' ? 'SELECTED' : 'REJECTED';
      if (act === 'approve') {
        const call = db.volunteerCalls.find((c) => c.id === app.callId);
        db.volunteerTasks.unshift({ id: `vt-${Date.now()}`, title: `${app.callTitle} (${app.shift})`, hours: call?.hours || 4, status: 'ASSIGNED' });
      }
    }
    return app;
  }
  if (method === 'POST' && path === '/group-links') {
    const assoc = db.associations.find((a) => a.id === body?.associationId);
    const created = {
      id: `gl-${Date.now()}`,
      associationId: assoc?.id || null,
      associationName: assoc?.name || 'Central (All Divisions)',
      kind: body?.platform === 'FACEBOOK_PAGE' ? 'PAGE' : 'GROUP',
      platform: body?.platform || 'WHATSAPP',
      title: body?.title || 'Official Group',
      adminName: body?.adminName || account?.displayName || '',
      adminPhone: body?.adminPhone || account?.phone || '',
      groupUrl: body?.groupUrl || 'https://facebook.com',
      joinStatus: body?.platform === 'FACEBOOK_PAGE' ? 'PUBLIC' : 'NONE',
      members: 'New',
    };
    db.groupLinks.unshift(created);
    return created;
  }
  if (method === 'DELETE' && /^\/group-links\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.groupLinks.findIndex((x) => x.id === id);
    if (idx >= 0) db.groupLinks.splice(idx, 1);
    return null;
  }
  if (method === 'POST' && /^\/group-links\/[^/]+\/request-join$/.test(path)) {
    const id = path.split('/')[2];
    const g = db.groupLinks.find((x) => x.id === id);
    if (g) g.joinStatus = 'PENDING';
    if (!db.groupJoinRequests.some((r) => r.groupId === id && r.userId === account?.userId)) {
      db.groupJoinRequests.unshift({ id: `gj-${Date.now()}`, groupId: id, groupTitle: g?.title || 'Group', userId: account?.userId, userName: account?.displayName || 'Student', status: 'PENDING' });
    }
    return g;
  }
  if (method === 'GET' && path === '/group-join-requests') return db.groupJoinRequests;
  if (method === 'POST' && /^\/group-join-requests\/[^/]+\/approve$/.test(path)) {
    const id = path.split('/')[2];
    const r = db.groupJoinRequests.find((x) => x.id === id);
    if (r) {
      r.status = 'APPROVED';
      const g = db.groupLinks.find((x) => x.id === r.groupId);
      if (g) g.joinStatus = 'APPROVED';
    }
    return r;
  }
  if (method === 'GET' && path === '/me/memberships') return db.members.filter((m) => m.userId === account?.userId);
  if (method === 'GET' && path === '/posts') {
    return db.posts.map((p) => ({
      ...p,
      commentCount: db.comments.filter((c) => c.postId === p.id).length,
      reportedByMe: db.contentReports.some((r) => r.postId === p.id && r.reporterId === account?.userId && r.state === 'OPEN'),
    }));
  }
  if (method === 'GET' && /^\/posts\/[^/]+\/comments$/.test(path)) {
    const postId = path.split('/')[2];
    return db.comments.filter((c) => c.postId === postId);
  }
  if (method === 'POST' && /^\/posts\/[^/]+\/comments$/.test(path)) {
    const postId = path.split('/')[2];
    const cm = { id: `cm-${Date.now()}`, postId, authorId: account?.userId, authorName: account?.displayName || 'Student', body: (body?.body || '').trim(), createdAt: new Date().toISOString() };
    db.comments.push(cm);
    return cm;
  }
  if (method === 'PUT' && /^\/posts\/[^/]+\/reaction$/.test(path)) {
    const postId = path.split('/')[2];
    const p = db.posts.find((x) => x.id === postId);
    if (p && !p.supportedByMe) { p.supportedByMe = true; p.supportCount = (p.supportCount || 0) + 1; }
    return p;
  }
  if (method === 'DELETE' && /^\/posts\/[^/]+\/reaction$/.test(path)) {
    const postId = path.split('/')[2];
    const p = db.posts.find((x) => x.id === postId);
    if (p && p.supportedByMe) { p.supportedByMe = false; p.supportCount = Math.max(0, (p.supportCount || 1) - 1); }
    return null;
  }
  if (method === 'POST' && path === '/content-reports') {
    const rep = { id: `rp-${Date.now()}`, reporterId: account?.userId, postId: body?.postId || null, commentId: body?.commentId || null, reason: body?.reason || 'Flagged', state: 'OPEN', createdAt: new Date().toISOString() };
    db.contentReports.unshift(rep);
    db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'CONTENT_REPORTED', resourceType: 'POST', reason: rep.reason, occurredAt: rep.createdAt });
    return rep;
  }
  if (method === 'GET' && path === '/moderation/reports') {
    return db.contentReports.filter((r) => r.state === 'OPEN');
  }
  if (method === 'POST' && /^\/moderation\/reports\/[^/]+\/resolve$/.test(path)) {
    const id = path.split('/')[3];
    const rep = db.contentReports.find((r) => r.id === id);
    if (rep) rep.state = 'RESOLVED';
    return null;
  }
  if (method === 'GET' && path === '/group-links') return db.groupLinks;
  if (method === 'GET' && path === '/notifications') return db.notifications;

  if (method === 'GET' && path === '/public/search') {
    const q = (params.get('q') || '').trim().toLowerCase();
    const hits = [
      ...db.associations.map((a) => ({ type: 'ASSOCIATION', id: a.id, title: a.name, subtitle: a.status, href: '#associations' })),
      ...db.events.map((e) => ({ type: 'EVENT', id: e.id, title: e.title, subtitle: e.venue, href: '#events' })),
      ...db.notices.map((n) => ({ type: 'NOTICE', id: n.id, title: n.title, subtitle: 'Official notice', href: '#notices' })),
      ...db.careers.map((c) => ({ type: 'CAREER', id: c.id, title: c.title, subtitle: c.employer, href: '#career' })),
      ...db.housing.map((h) => ({ type: 'HOUSING', id: h.id, title: h.title, subtitle: h.areaName, href: '#housing' })),
    ].filter((x) => x.title.toLowerCase().includes(q) || x.subtitle.toLowerCase().includes(q)).slice(0, 10);
    return { query: q, results: hits, total: hits.length };
  }

  if (method === 'GET' && path === '/admin/verifications') {
    const status = params.get('status') || 'UNDER_REVIEW';
    return { items: db.users.filter((u) => u.verificationStatus === status) };
  }
  if (method === 'POST' && path.startsWith('/admin/verifications/') && path.endsWith('/approve')) {
    const id = path.split('/')[3];
    const u = db.users.find((x) => x.userId === id);
    if (u) { u.verificationStatus = 'VERIFIED'; u.verificationReason = body?.reason || 'Approved'; }
    db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'STUDENT_VERIFIED', resourceType: 'USER', reason: u?.displayName || id, occurredAt: new Date().toISOString() });
    return u;
  }
  if (method === 'POST' && path.startsWith('/admin/verifications/') && path.endsWith('/reject')) {
    const id = path.split('/')[3];
    const u = db.users.find((x) => x.userId === id);
    if (u) { u.verificationStatus = 'REJECTED'; u.verificationReason = body?.reason || 'Rejected'; }
    db.auditLogs.unshift({ id: `au-${Date.now()}`, action: 'STUDENT_REJECTED', resourceType: 'USER', reason: body?.reason || '', occurredAt: new Date().toISOString() });
    return u;
  }

  if (method === 'GET' && path === '/admin/users') return { items: db.users };
  if (method === 'POST' && /^\/admin\/users\/[^/]+\/(suspend|activate|block)$/.test(path)) {
    const [, , , id, action] = path.split('/');
    const u = db.users.find((x) => x.userId === id);
    if (!u) throw Object.assign(new Error('User not found.'), { status: 404 });
    const isSuper = Boolean(account?.roles?.includes('SUPER_ADMIN'));
    if (u.roleCode === 'SUPER_ADMIN') throw Object.assign(new Error('Super Admin account cannot be modified this way.'), { status: 403 });
    if (u.roleCode === 'CENTRAL_ADMIN' && !isSuper) throw Object.assign(new Error('Only Super Admin can manage Central Admin accounts.'), { status: 403 });
    u.status = action === 'activate' ? 'ACTIVE' : action === 'block' ? 'BLOCKED' : 'SUSPENDED';
    const assoc = db.associations.find((a) => a.name === u.associationName);
    pushAudit(account, `USER_${u.status}`, 'USER', body?.reason || `Account ${u.status.toLowerCase()}`, { associationId: assoc?.id || null, targetName: u.displayName });
    return u;
  }
  if (method === 'POST' && /^\/admin\/users\/[^/]+\/role$/.test(path)) {
    const id = path.split('/')[3];
    const u = db.users.find((x) => x.userId === id);
    if (!u) throw Object.assign(new Error('User not found.'), { status: 404 });
    const isSuper = Boolean(account?.roles?.includes('SUPER_ADMIN'));
    if ((u.roleCode === 'SUPER_ADMIN' || u.roleCode === 'CENTRAL_ADMIN' || body?.roleCode === 'SUPER_ADMIN' || body?.roleCode === 'CENTRAL_ADMIN') && !isSuper) {
      throw Object.assign(new Error('Only Super Admin can appoint or modify Central Admin / Super Admin roles.'), { status: 403 });
    }
    if (u && body) {
      if (body.roleCode) u.roleCode = body.roleCode;
      if (body.associationName) u.associationName = body.associationName;
      const assoc = db.associations.find((a) => a.name === u.associationName);
      pushAudit(account, 'USER_ROLE_CHANGED', 'USER', `Role set to ${u.roleCode}`, { associationId: assoc?.id || null, targetName: u.displayName });
    }
    return u;
  }
  if (method === 'DELETE' && /^\/admin\/users\/[^/]+$/.test(path)) {
    const id = path.split('/')[3];
    const idx = db.users.findIndex((x) => x.userId === id);
    if (idx >= 0) {
      const target = db.users[idx];
      const isSuper = Boolean(account?.roles?.includes('SUPER_ADMIN'));
      if (target.roleCode === 'SUPER_ADMIN') throw Object.assign(new Error('Super Admin account cannot be deleted.'), { status: 403 });
      if (target.roleCode === 'CENTRAL_ADMIN' && !isSuper) throw Object.assign(new Error('Only Super Admin can delete Central Admin accounts.'), { status: 403 });
      db.users.splice(idx, 1);
      db.members = db.members.filter((m) => m.userId !== id);
      const assoc = db.associations.find((a) => a.name === target.associationName);
      pushAudit(account, 'USER_DELETED', 'USER', body?.reason || `Deleted ${target.email}`, { associationId: assoc?.id || null, targetName: target.displayName });
    }
    return null;
  }
  if (method === 'PATCH' && path.startsWith('/admin/users/')) {
    const id = path.split('/')[3];
    const u = db.users.find((x) => x.userId === id);
    const isSuper = Boolean(account?.roles?.includes('SUPER_ADMIN'));
    if (u && (u.roleCode === 'SUPER_ADMIN' || u.roleCode === 'CENTRAL_ADMIN') && !isSuper && u.userId !== account?.userId) {
      throw Object.assign(new Error('Only Super Admin can edit Central Admin / Super Admin accounts.'), { status: 403 });
    }
    if (u && body) Object.assign(u, { email: body.email || u.email, phone: body.phone ?? u.phone, studentNumber: body.studentNumber || u.studentNumber, displayName: body.displayName || u.displayName, status: body.status || u.status });
    const assoc = db.associations.find((a) => a.name === u?.associationName);
    pushAudit(account, 'USER_UPDATED_BY_ADMIN', 'USER', body?.reason || 'Admin edit', { associationId: assoc?.id || null, targetName: u?.displayName || id });
    return u;
  }
  if (method === 'PATCH' && path === '/me/profile') {
    const bg = String(body?.bloodGroup || '').trim().toUpperCase();
    const addr = String(body?.presentAddress || '').trim();
    const phone = String(body?.phone || '').trim();
    if (!['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(bg)) {
      throw Object.assign(new Error('Please select a valid blood group.'), { status: 400 });
    }
    if (addr.length < 5) {
      throw Object.assign(new Error('Please enter your full present address.'), { status: 400 });
    }
    if (phone.length < 11) {
      throw Object.assign(new Error('Please enter a valid 11-digit BD phone number (01XXXXXXXXX).'), { status: 400 });
    }
    let chosenAssoc = null;
    if (body?.divisionSlug) {
      chosenAssoc = db.associations.find((a) => a.slug === String(body.divisionSlug).toLowerCase()) || null;
    }
    if (account) {
      if (body?.displayName) account.displayName = body.displayName.trim();
      account.phone = phone;
      account.bloodGroup = bg;
      account.presentAddress = addr;
      account.departmentName = body?.departmentName || account.departmentName || '';
      account.batchLabel = body?.batchLabel || account.batchLabel || '';
      if (body?.district) account.homeDistrict = body.district;
      if (body?.upazila) account.homeUpazila = body.upazila;
      if (chosenAssoc && (account.associations || []).length === 0) {
        account.associations = [{ id: chosenAssoc.id, slug: chosenAssoc.slug, name: chosenAssoc.name, roleCode: 'STUDENT' }];
      }
      try {
        const allOv = JSON.parse(localStorage.getItem('ucn-demo-profile-overrides') || '{}');
        allOv[account.userId] = {
          displayName: account.displayName,
          phone: account.phone,
          bloodGroup: bg,
          presentAddress: addr,
          departmentName: account.departmentName,
          batchLabel: account.batchLabel,
          homeDistrict: account.homeDistrict || '',
          homeUpazila: account.homeUpazila || '',
          associationId: chosenAssoc?.id || account.associations?.[0]?.id || '',
          associationName: chosenAssoc?.name || account.associations?.[0]?.name || '',
          divisionSlug: chosenAssoc?.slug || account.associations?.[0]?.slug || '',
        };
        localStorage.setItem('ucn-demo-profile-overrides', JSON.stringify(allOv));
      } catch { /* ignore */ }
      pushAudit(account, 'PROFILE_COMPLETED', 'USER', `Updated profile (${bg} · ${addr.slice(0, 40)})`, { targetName: account.displayName, targetRoute: '/dashboard/profile' });
    }
    return { ...account, email: account?.email, profileComplete: true, profileGraceDaysLeft: 0, profileRequired: false };
  }

  if (method === 'GET' && /^\/associations\/[^/]+\/members$/.test(path)) {
    const assocId = path.split('/')[2];
    const assoc = db.associations.find((a) => a.id === assocId);
    const enriched = db.members
      .filter((m) => m.associationId === assocId)
      .map((m) => {
        const u = db.users.find((x) => x.userId === m.userId);
        return {
          ...m,
          associationName: assoc?.name || 'Division Association',
          displayName: u?.displayName || m.userId,
          email: u?.email || '—',
          phone: u?.phone || '—',
          roleCode: m.delegatedRole || u?.roleCode || 'STUDENT',
          district: m.district || u?.district || '',
          upazila: m.upazila || u?.upazila || '',
          verificationStatus: u?.verificationStatus || 'VERIFIED',
        };
      });
    return { items: enriched };
  }
  if (method === 'POST' && /^\/memberships\/[^/]+\/(suspend|block|reactivate)$/.test(path)) {
    const [, , id, action] = path.split('/');
    const m = db.members.find((x) => x.id === id);
    if (m) {
      m.status = action === 'suspend' ? 'SUSPENDED' : action === 'block' ? 'BLOCKED' : 'APPROVED';
      m.reason = body?.reason || `Marked ${m.status} by admin`;
      const u = db.users.find((x) => x.userId === m.userId);
      pushAudit(account, `MEMBERSHIP_${m.status}`, 'MEMBERSHIP', m.reason, { associationId: m.associationId, targetName: u?.displayName || m.userId });
    }
    return m;
  }
  if (method === 'DELETE' && /^\/memberships\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const idx = db.members.findIndex((x) => x.id === id);
    if (idx >= 0) {
      const removed = db.members.splice(idx, 1)[0];
      const u = db.users.find((x) => x.userId === removed.userId);
      pushAudit(account, 'MEMBERSHIP_DELETED', 'MEMBERSHIP', body?.reason || removed.membershipNumber || id, { associationId: removed.associationId, targetName: u?.displayName || removed.userId });
    }
    return null;
  }
  if (method === 'PATCH' && /^\/memberships\/[^/]+$/.test(path)) {
    const id = path.split('/')[2];
    const m = db.members.find((x) => x.id === id);
    if (m) {
      if (body?.reason != null) m.reason = body.reason;
      if (body?.membershipNumber != null) m.membershipNumber = body.membershipNumber;
      if (body?.district != null) m.district = body.district;
      if (body?.upazila != null) m.upazila = body.upazila;
      const u = db.users.find((x) => x.userId === m.userId);
      if (u && body) {
        if (body.displayName) u.displayName = body.displayName;
        if (body.email) u.email = body.email;
        if (body.phone != null) u.phone = body.phone;
      }
      pushAudit(account, 'MEMBERSHIP_UPDATED', 'MEMBERSHIP', m.reason || m.membershipNumber || id, { associationId: m.associationId, targetName: u?.displayName || m.userId });
    }
    return m;
  }
  if (method === 'GET' && path === '/finance/ledger') {
    const aFilter = params.get('associationId');
    return db.financeLedger.filter((f) => !aFilter || aFilter === 'ALL' || f.associationId === aFilter);
  }
  if (method === 'POST' && (path === '/finance/donations' || path === '/finance/sponsorships' || path === '/finance/expenses')) {
    const kind = path.endsWith('sponsorships') ? 'SPONSORSHIP' : (path.endsWith('donations') ? 'DONATION' : 'EXPENSE');
    const assoc = db.associations.find((a) => a.id === body?.associationId) || account?.associations?.[0] || ASSOCS[0];
    const targetType = String(body?.targetType || 'GENERAL').toUpperCase();
    const rec = {
      id: `fn-${Date.now()}`,
      kind,
      associationId: assoc.id,
      associationName: assoc.name,
      targetType,
      targetId: body?.targetId || null,
      targetTitle: body?.targetTitle || (targetType === 'GENERAL' ? 'General Association Treasury' : 'Community Activity'),
      donorName: body?.donorName || (kind === 'EXPENSE' ? '—' : (account?.displayName || 'Member')),
      paymentMethod: body?.paymentMethod || 'bKash',
      txnId: body?.txnId || '',
      amount: Number(body?.amount || 0),
      reference: body?.receiptReference || body?.reference || `${kind.slice(0, 3)}-${Date.now().toString().slice(-4)}`,
      note: body?.note || '',
      status: 'SUBMITTED',
      submittedBy: account?.userId,
      submittedByName: account?.displayName || 'Member',
      rejectReason: null,
      createdAt: new Date().toISOString(),
    };
    db.financeLedger.unshift(rec);
    pushAudit(account, `${kind}_SUBMITTED`, 'FINANCE', `৳${rec.amount.toLocaleString()} · ${rec.targetTitle} (${rec.reference})`, { associationId: rec.associationId, targetName: rec.donorName, targetRoute: '/dashboard/finance' });
    return rec;
  }
  if (method === 'POST' && /^\/finance\/[^/]+\/(approve|reject)$/.test(path)) {
    const [, , id, act] = path.split('/');
    const rec = db.financeLedger.find((x) => x.id === id);
    if (!rec) throw Object.assign(new Error('Record not found.'), { status: 404 });
    if (act === 'approve' && rec.submittedBy === account?.userId) {
      throw Object.assign(new Error('Maker-checker rule: you cannot approve your own submission.'), { status: 403 });
    }
    rec.status = act === 'approve' ? 'APPROVED' : 'REJECTED';
    if (act === 'reject') rec.rejectReason = body?.reason || 'Rejected by reviewer';
    pushAudit(account, `FINANCE_${rec.status}`, 'FINANCE', `${rec.kind} ৳${Number(rec.amount || 0).toLocaleString()} · ${rec.targetTitle}${act === 'reject' && rec.rejectReason ? ` (${rec.rejectReason})` : ''}`, { associationId: rec.associationId, targetName: rec.reference, targetRoute: '/dashboard/finance' });
    return rec;
  }
  if (method === 'POST' && /^\/careers\/[^/]+\/save$/.test(path)) {
    const id = path.split('/')[2];
    if (!db.savedCareers.includes(id)) db.savedCareers.push(id);
    return { saved: true };
  }
  if (method === 'POST' && path === '/mentorship/requests') {
    const req = { id: `mr-${Date.now()}`, ...body, userId: account?.userId, studentName: account?.displayName, status: 'PENDING', playlistUrl: null, createdAt: new Date().toISOString() };
    db.mentorRequests.unshift(req);
    return req;
  }
  if (method === 'GET' && path === '/mentorship/requests') return db.mentorRequests;
  if (method === 'POST' && /^\/mentorship\/requests\/[^/]+\/accept$/.test(path)) {
    const id = path.split('/')[3];
    const r = db.mentorRequests.find((x) => x.id === id);
    if (r) { r.status = 'ACCEPTED'; r.playlistUrl = body?.playlistUrl || null; }
    return r;
  }
  if (method === 'POST' && path === '/research') {
    const needed = Math.max(2, Number(body?.neededMembers || 4));
    const item = {
      id: `rs-${Date.now()}`,
      ownerId: account?.userId,
      ownerName: account?.displayName || 'SEU Student',
      ownerEmail: account?.email || '',
      ownerPhone: body?.phone || account?.phone || '',
      title: body?.title || 'Research Topic',
      domain: body?.domain || 'General',
      skills: body?.skills || '',
      neededMembers: needed,
      acceptedMembers: 1,
      scope: body?.scope || '',
      models: body?.models || '',
      devices: body?.devices || '',
      coverImageUrl: body?.coverImageUrl || null,
      status: 'OPEN',
    };
    db.research.unshift(item);
    pushAudit(account, 'RESEARCH_POSTED', 'RESEARCH', item.title, { targetName: item.domain });
    return item;
  }
  if (method === 'DELETE' && /^\/research\/[^/]+$/.test(path)) {
    const rid = path.split('/')[2];
    const idx = db.research.findIndex((x) => x.id === rid);
    if (idx >= 0) {
      const removed = db.research.splice(idx, 1)[0];
      db.researchRequests = db.researchRequests.filter((r) => r.researchId !== rid);
      pushAudit(account, 'RESEARCH_DELETED', 'RESEARCH', removed.title, { targetName: removed.ownerName });
    }
    return null;
  }
  if (method === 'POST' && /^\/research\/[^/]+\/requests$/.test(path)) {
    const rid = path.split('/')[2];
    const rItem = db.research.find((x) => x.id === rid);
    if (rItem && (rItem.status === 'FULL' || (rItem.acceptedMembers || 0) >= (rItem.neededMembers || 5))) {
      throw Object.assign(new Error('This research team is already full.'), { status: 409 });
    }
    const req = {
      id: `rr-${Date.now()}`,
      researchId: rid,
      researchTitle: rItem?.title || 'Research',
      ownerName: rItem?.ownerName || 'Lead Researcher',
      ownerEmail: rItem?.ownerEmail || '',
      ownerPhone: rItem?.ownerPhone || '',
      requesterName: body?.name || account?.displayName || 'Student',
      studentId: body?.studentId || account?.studentNumber || '',
      phone: body?.phone || account?.phone || '',
      email: body?.email || account?.email || '',
      skills: body?.skills || '',
      message: body?.message || '',
      status: 'PENDING',
    };
    db.researchRequests.unshift(req);
    return req;
  }
  if (method === 'GET' && path === '/research/requests') return db.researchRequests;
  if (method === 'POST' && /^\/research\/requests\/[^/]+\/(accept|decline)$/.test(path)) {
    const [, , , id, act] = path.split('/');
    const req = db.researchRequests.find((x) => x.id === id);
    if (req && req.status === 'PENDING') {
      req.status = act === 'accept' ? 'ACCEPTED' : 'DECLINED';
      if (act === 'accept') {
        const rItem = db.research.find((x) => x.id === req.researchId);
        if (rItem) {
          rItem.acceptedMembers = (rItem.acceptedMembers || 1) + 1;
          if (rItem.acceptedMembers >= (rItem.neededMembers || 5)) {
            rItem.status = 'FULL';
            pushAudit(account, 'RESEARCH_TEAM_FULL', 'RESEARCH', `${rItem.acceptedMembers}/${rItem.neededMembers} slots filled — hidden from Open Topics`, { targetName: rItem.title });
          } else {
            pushAudit(account, 'RESEARCH_MEMBER_ACCEPTED', 'RESEARCH', `${req.requesterName} joined (${rItem.acceptedMembers}/${rItem.neededMembers})`, { targetName: rItem.title });
          }
        }
      }
    }
    return req;
  }
  if (method === 'POST' && /^\/housing\/[^/]+\/contact-requests$/.test(path)) {
    const req = {
      id: `hr-${Date.now()}`,
      housingId: path.split('/')[2],
      userId: account?.userId,
      requesterName: body?.name || account?.displayName || 'SEU Student',
      requesterPhone: body?.phone || account?.phone || '',
      requesterEmail: body?.email || account?.email || '',
      message: body?.message || '',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    db.housingRequests.unshift(req);
    return req;
  }
  if (method === 'POST' && /^\/volunteer-tasks\/[^/]+\/(accept|complete)$/.test(path)) {
    if (account?.roles?.includes('ALUMNI')) {
      throw Object.assign(new Error('Alumni accounts cannot participate in student volunteer tasks.'), { status: 403, code: 'ALUMNI_RESTRICTED' });
    }
    const [, , id, act] = path.split('/');
    const t = db.volunteerTasks.find((x) => x.id === id);
    if (t) t.status = act === 'accept' ? 'ACCEPTED' : 'DONE';
    return t;
  }
  if (method === 'GET' && path === '/me/blood-stats') {
    const count = db.bloodResponses.filter((r) => r.userId === account?.userId && r.status === 'ACCEPTED').length;
    return { respondedCount: count, bloodGroup: account?.bloodGroup || 'O+' };
  }
  if (method === 'POST' && /^\/associations\/[^/]+\/memberships$/.test(path)) {
    const assocId = path.split('/')[2];
    const assoc = db.associations.find((a) => a.id === assocId);
    if (assoc && assoc.status !== 'ACTIVE') {
      throw Object.assign(new Error('This association is not accepting applications yet.'), { status: 409, code: 'ASSOCIATION_INACTIVE' });
    }
    if (assoc && assoc.membershipOpen === false) {
      throw Object.assign(new Error('Association admins have currently closed new membership applications.'), { status: 409, code: 'APPLICATIONS_CLOSED' });
    }
    const alreadyApproved = db.members.some((m) => m.userId === account?.userId && (m.status === 'APPROVED' || m.status === 'SUSPENDED'));
    if (alreadyApproved) {
      throw Object.assign(new Error('You are already a member of a division association and cannot join another.'), { status: 409, code: 'ALREADY_IN_AN_ASSOCIATION' });
    }
    const duplicate = db.members.some((m) => m.userId === account?.userId && m.associationId === assocId && m.status === 'PENDING');
    if (duplicate) {
      throw Object.assign(new Error('You already have a pending application for this association.'), { status: 409, code: 'DUPLICATE_MEMBERSHIP' });
    }
    const created = { id: `mem-${Date.now()}`, associationId: assocId, userId: account?.userId, status: 'PENDING', membershipNumber: null, district: body?.district || '', upazila: body?.upazila || '', reason: 'Applied' };
    db.members.unshift(created);
    pushAudit(account, 'MEMBERSHIP_APPLIED', 'MEMBERSHIP', `Applied to ${assoc?.name || assocId}`, { associationId: assocId, targetName: account?.displayName || account?.userId });
    return created;
  }
const DELEGATABLE_ROLES = [
  { code: 'STUDENT',           label: 'Member (Student)',   summary: 'Standard verified member access',                                        perms: ['ASSOCIATION_READ'] },
  { code: 'COMMITTEE_MEMBER',  label: 'Committee Member',   summary: 'Events, volunteers & submit finance entries (no self-approval)',         perms: ['ASSOCIATION_READ', 'MEMBERS_READ', 'VOLUNTEER_MANAGE', 'FINANCE_MANAGE'] },
  { code: 'TREASURER',         label: 'Treasurer',          summary: 'Submit & peer-verify division finance & audit logs (no self-approval)',  perms: ['ASSOCIATION_READ', 'MEMBERS_READ', 'FINANCE_MANAGE', 'FINANCE_APPROVE', 'AUDIT_READ'] },
  { code: 'EVENT_COORDINATOR', label: 'Event Coordinator',  summary: 'Manage events, campaigns, volunteers & division notices',                perms: ['ASSOCIATION_READ', 'MEMBERS_READ', 'EVENT_MANAGE', 'CAMPAIGN_MANAGE', 'VOLUNTEER_MANAGE', 'NOTICE_MANAGE'] },
  { code: 'REPRESENTATIVE',    label: 'Representative',     summary: 'District/batch lead: member care, notices & welfare coordination',       perms: ['ASSOCIATION_READ', 'MEMBERS_READ', 'NOTICE_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE'] },
  { code: 'MODERATOR',         label: 'Division Moderator', summary: 'Moderate community posts, blog stories & welfare requests',              perms: ['ASSOCIATION_READ', 'MEMBERS_READ', 'MODERATION_MANAGE', 'NOTICE_MANAGE', 'WELFARE_MANAGE', 'BLOOD_MANAGE'] },
];

  if (method === 'GET' && (path === '/admin/delegatable-roles' || path === '/memberships/delegatable-roles')) {
    return DELEGATABLE_ROLES;
  }
  if (method === 'POST' && /^\/memberships\/[^/]+\/role$/.test(path)) {
    const id = path.split('/')[2];
    const m = db.members.find((x) => x.id === id);
    if (!m) throw Object.assign(new Error('Membership not found.'), { status: 404 });
    const requested = String(body?.roleCode || '').trim().toUpperCase();
    const isGlobal = account?.permissions?.includes('ROLE_MANAGE');
    const isAllowed = isGlobal || DELEGATABLE_ROLES.some((r) => r.code === requested);
    if (!isAllowed) {
      throw Object.assign(new Error('Security rule: association admins can only assign division-scoped roles.'), { status: 403 });
    }
    const isOwnScope = isGlobal || account?.associations?.some((a) => a.id === m.associationId);
    if (!isOwnScope) {
      throw Object.assign(new Error('You can only delegate roles inside your own division.'), { status: 403 });
    }
    m.delegatedRole = requested;
    const u = db.users.find((x) => x.userId === m.userId);
    if (u) u.roleCode = requested;
    pushAudit(account, 'MEMBER_ROLE_ASSIGNED', 'MEMBERSHIP', `${body?.reason || `Role set to ${requested}`}`, {
      associationId: m.associationId,
      targetName: u?.displayName || m.userId,
      targetRoute: '/dashboard/members',
    });
    return { ...m, roleCode: requested };
  }
  if (method === 'GET' && path === '/admin/members') {
    const assocFilter = params.get('associationId');
    return {
      items: db.members
        .filter((m) => !assocFilter || assocFilter === 'ALL' || m.associationId === assocFilter)
        .map((m) => {
          const u = db.users.find((x) => x.userId === m.userId);
          const a = db.associations.find((x) => x.id === m.associationId);
          return {
            ...m,
            associationName: a?.name || 'Division Association',
            displayName: u?.displayName || m.userId,
            email: u?.email || '—',
            phone: u?.phone || '—',
            roleCode: m.delegatedRole || u?.roleCode || 'STUDENT',
            district: m.district || u?.district || '',
            upazila: m.upazila || u?.upazila || '',
          };
        }),
    };
  }
  if (method === 'POST' && /^\/memberships\/[^/]+\/(approve|reject)$/.test(path)) {
    const [, , id, action] = path.split('/');
    const m = db.members.find((x) => x.id === id);
    if (m) {
      const u = db.users.find((x) => x.userId === m.userId);
      if (action === 'approve') {
        const alreadyElsewhere = db.members.some((x) => x.userId === m.userId && x.id !== m.id && x.status === 'APPROVED');
        if (alreadyElsewhere) {
          throw Object.assign(new Error('This student is already an active member of another division association.'), { status: 409 });
        }
        m.status = 'APPROVED';
        m.reason = body?.reason || 'Approved';
        if (!m.membershipNumber) m.membershipNumber = `UCN-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
        // Auto-withdraw all other pending applications for this user across other divisions
        db.members.forEach((other) => {
          if (other.userId === m.userId && other.id !== m.id && other.status === 'PENDING') {
            other.status = 'WITHDRAWN';
            other.reason = 'Auto-withdrawn after joining another division association';
          }
        });
      } else {
        m.status = 'REJECTED';
        m.reason = body?.reason || 'Rejected';
      }
      pushAudit(account, `MEMBERSHIP_${m.status}`, 'MEMBERSHIP', m.reason, { associationId: m.associationId, targetName: u?.displayName || m.userId });
    }
    return m;
  }
  if (method === 'GET' && /^\/associations\/[^/]+\/committee\/terms$/.test(path)) {
    const assocId = path.split('/')[2];
    return db.committee.filter((c) => c.associationId === assocId);
  }
  if (method === 'GET' && path === '/admin/audit-logs') {
    const filterAssoc = params.get('associationId');
    const filterCat = String(params.get('category') || '').trim().toUpperCase();
    const filterGroup = String(params.get('actionGroup') || '').trim().toUpperCase();
    const filterDays = Number(params.get('days') || 0);
    const q = String(params.get('q') || '').trim().toLowerCase();
    const limit = Math.min(Math.max(Number(params.get('limit') || 300), 1), 500);
    let enriched = db.auditLogs.map((l) => ({
      ...l,
      targetRoute: l.targetRoute || resolveAuditRoute(l.resourceType, l.action),
      actorRole: l.actorRole || 'ADMIN',
      actorEmail: l.actorEmail || '',
      targetLabel: l.targetLabel || l.targetName || l.resourceType,
      ipAddress: l.ipAddress || '103.145.138.12',
      userAgent: l.userAgent || 'Chrome/131 Windows NT 10.0',
    }));
    if (filterAssoc && filterAssoc !== 'ALL') {
      enriched = enriched.filter((l) => l.associationId === filterAssoc);
    }
    if (filterCat && filterCat !== 'ALL') {
      enriched = enriched.filter((l) => String(l.resourceType || '').toUpperCase() === filterCat);
    }
    if (filterGroup === 'AUTH') {
      enriched = enriched.filter((l) => /AUTH|LOGIN|LOGOUT|REGISTER/.test(`${l.resourceType} ${l.action}`.toUpperCase()));
    } else if (filterGroup === 'EDITS') {
      enriched = enriched.filter((l) => /UPDATE|EDIT|ROLE|RETENTION/.test(String(l.action || '').toUpperCase()));
    } else if (filterGroup === 'APPROVALS') {
      enriched = enriched.filter((l) => /APPROVE|VERIFY|CREATE|ADD|ACTIVATE/.test(String(l.action || '').toUpperCase()));
    } else if (filterGroup === 'DANGER') {
      enriched = enriched.filter((l) => /DELETE|REJECT|BLOCK|SUSPEND|DEACTIVATE|REVOKE/.test(String(l.action || '').toUpperCase()));
    }
    if (filterDays > 0) {
      const cutoff = Date.now() - filterDays * 86400000;
      enriched = enriched.filter((l) => Date.parse(l.occurredAt) >= cutoff);
    }
    if (q) {
      enriched = enriched.filter((l) =>
        `${l.action} ${l.resourceType} ${l.actorName || ''} ${l.actorEmail || ''} ${l.ipAddress || ''} ${l.reason || ''} ${l.targetLabel || ''} ${l.beforeData || ''} ${l.afterData || ''} ${l.associationName || ''}`
          .toLowerCase()
          .includes(q)
      );
    }
    return enriched.slice(0, limit);
  }
  if (method === 'GET' && path === '/admin/audit-logs/retention') {
    if (!account?.permissions?.includes('ROLE_MANAGE')) {
      throw Object.assign(new Error('Only Super Admin can view retention policy.'), { status: 403 });
    }
    const todayDhaka = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    const loginsToday = db.auditLogs.filter((l) => new Date(l.occurredAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) === todayDhaka && /AUTH|LOGIN/.test(`${l.resourceType} ${l.action}`)).length;
    const changesToday = db.auditLogs.filter((l) => new Date(l.occurredAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) === todayDhaka && !/AUTH|LOGIN/.test(`${l.resourceType} ${l.action}`)).length;
    const oldest = db.auditLogs.reduce((min, l) => (!min || Date.parse(l.occurredAt) < Date.parse(min) ? l.occurredAt : min), null);
    return { days: db.auditRetentionDays || 90, totalLogs: db.auditLogs.length, loginsToday, changesToday, oldestLogAt: oldest, purgedNow: 0, allowedDays: [30, 90, 180, 365] };
  }
  if (method === 'PUT' && path === '/admin/audit-logs/retention') {
    if (!account?.permissions?.includes('ROLE_MANAGE')) {
      throw Object.assign(new Error('Only Super Admin can update retention policy.'), { status: 403 });
    }
    const days = Number(body?.days);
    if (![30, 90, 180, 365].includes(days)) {
      throw Object.assign(new Error('Retention period must be 30, 90, 180, or 365 days.'), { status: 400 });
    }
    db.auditRetentionDays = days;
    const cutoff = Date.now() - days * 86400000;
    const before = db.auditLogs.length;
    db.auditLogs = db.auditLogs.filter((l) => Date.parse(l.occurredAt) >= cutoff);
    const purgedNow = before - db.auditLogs.length;
    pushAudit(account, 'AUDIT_RETENTION_UPDATED', 'AUDIT', `Rolling retention set to ${days} days (purged ${purgedNow} old rows)`, { targetName: 'Retention Policy', targetRoute: '/dashboard/audit-logs' });
    const oldest = db.auditLogs.reduce((min, l) => (!min || Date.parse(l.occurredAt) < Date.parse(min) ? l.occurredAt : min), null);
    return { days, totalLogs: db.auditLogs.length, oldestLogAt: oldest, purgedNow, allowedDays: [30, 90, 180, 365] };
  }

  const assertAssocManageAccess = (assocId, globalOnly = false) => {
    const isGlobal = account?.permissions?.includes('ASSOCIATION_MANAGE') || account?.permissions?.includes('ROLE_MANAGE');
    if (isGlobal) return;
    if (globalOnly) {
      throw Object.assign(new Error('Only Super Admin or Central Admin can perform this action.'), { status: 403, code: 'GLOBAL_ADMIN_REQUIRED' });
    }
    const owns = account?.permissions?.includes('MEMBERS_DECIDE') && account?.associations?.some((x) => x.id === assocId);
    if (!owns) {
      throw Object.assign(new Error('Access denied: you can only modify your own division association.'), { status: 403, code: 'WRONG_ASSOCIATION_SCOPE' });
    }
  };
  if (method === 'PATCH' && /^\/admin\/associations\/[^/]+\/cover$/.test(path)) {
    const id = path.split('/')[3];
    assertAssocManageAccess(id, false);
    const a = db.associations.find((x) => x.id === id);
    if (a && body?.coverImageUrl) {
      a.coverImageUrl = body.coverImageUrl;
      const covers = { ...(loadStoredMedia().assocCovers || {}), [id]: body.coverImageUrl };
      saveStoredMedia({ assocCovers: covers });
      pushAudit(account, 'ASSOCIATION_COVER_UPDATED', 'ASSOCIATION', 'Updated association thumbnail cover', { associationId: a.id, targetName: a.name });
    }
    return a;
  }
  if (method === 'POST' && /^\/admin\/associations\/[^/]+\/membership-intake$/.test(path)) {
    const id = path.split('/')[3];
    assertAssocManageAccess(id, false);
    const a = db.associations.find((x) => x.id === id);
    if (a) a.membershipOpen = Boolean(body?.open);
    pushAudit(account, body?.open ? 'MEMBERSHIP_INTAKE_OPENED' : 'MEMBERSHIP_INTAKE_CLOSED', 'ASSOCIATION', body?.reason || a?.name || id, { associationId: a?.id, targetName: a?.name || id });
    return a;
  }
  if (method === 'PATCH' && /^\/admin\/associations\/[^/]+$/.test(path)) {
    const id = path.split('/')[3];
    assertAssocManageAccess(id, true);
    const a = db.associations.find((x) => x.id === id);
    if (a && body) Object.assign(a, { name: body.name || a.name, description: body.description ?? a.description, status: body.status || a.status });
    pushAudit(account, 'ASSOCIATION_UPDATED', 'ASSOCIATION', body?.description || a?.name || id, { associationId: a?.id, targetName: a?.name || id });
    return a;
  }
  if (method === 'POST' && /^\/admin\/associations\/[^/]+\/archive$/.test(path)) {
    const id = path.split('/')[3];
    assertAssocManageAccess(id, true);
    const a = db.associations.find((x) => x.id === id);
    if (a) { a.status = 'ARCHIVED'; a.membershipOpen = false; }
    pushAudit(account, 'ASSOCIATION_ARCHIVED', 'ASSOCIATION', body?.reason || a?.name || id, { associationId: a?.id, targetName: a?.name || id });
    return a;
  }
  if (method === 'POST' && path.startsWith('/admin/associations/')) {
    const [, , , id, action] = path.split('/');
    assertAssocManageAccess(id, true);
    const a = db.associations.find((x) => x.id === id);
    if (a) {
      a.status = action === 'activate' ? 'ACTIVE' : 'SUSPENDED';
      pushAudit(account, `ASSOCIATION_${a.status}`, 'ASSOCIATION', body?.reason || a.name, { associationId: a.id, targetName: a.name });
    }
    return a;
  }
  if (method === 'POST' && path === '/posts') {
    const assoc = account?.associations?.[0];
    const post = {
      id: `ps-${Date.now()}`,
      associationId: assoc?.id || null,
      associationName: assoc?.name || 'Central Community',
      authorId: account?.userId,
      authorName: account?.displayName || 'Student',
      visibility: body?.visibility || 'DISCUSSION',
      body: body?.body || '',
      publishedAt: new Date().toISOString(),
      supportCount: 0,
      commentCount: 0,
      supportedByMe: false,
    };
    db.posts.unshift(post);
    return post;
  }
  if (method === 'POST' && /^\/notifications\/[^/]+\/read$/.test(path)) {
    const id = path.split('/')[2];
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.readAt = new Date().toISOString();
    return n;
  }
  if (method === 'POST' && path === '/notifications/read-all') {
    db.notifications.forEach((n) => { n.readAt = new Date().toISOString(); });
    return null;
  }
  if (method === 'POST' && /^\/events\/[^/]+\/registrations$/.test(path)) {
    if (account?.roles?.includes('ALUMNI')) {
      throw Object.assign(new Error('Alumni accounts can view student events but cannot register as student participants.'), { status: 403, code: 'ALUMNI_RESTRICTED' });
    }
    const eventId = path.split('/')[2];
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) throw Object.assign(new Error('Event not found.'), { status: 404 });
    const existing = db.eventRegistrations.find((r) => r.eventId === eventId && r.userId === account?.userId && r.status !== 'CANCELLED');
    if (existing) return existing;
    const status = (ev.registeredCount || 0) < ev.capacity ? 'CONFIRMED' : 'WAITLISTED';
    const reg = { id: `reg-${Date.now()}`, eventId, userId: account?.userId, status };
    db.eventRegistrations.push(reg);
    if (status === 'CONFIRMED') ev.registeredCount = (ev.registeredCount || 0) + 1;
    return reg;
  }
  if (method === 'DELETE' && /^\/events\/[^/]+\/registrations\/me$/.test(path)) {
    const eventId = path.split('/')[2];
    const idx = db.eventRegistrations.findIndex((r) => r.eventId === eventId && r.userId === account?.userId && r.status !== 'CANCELLED');
    if (idx >= 0) {
      const removed = db.eventRegistrations.splice(idx, 1)[0];
      const ev = db.events.find((e) => e.id === eventId);
      if (ev && removed.status === 'CONFIRMED') ev.registeredCount = Math.max(0, (ev.registeredCount || 1) - 1);
    }
    return null;
  }
  return {};
}
