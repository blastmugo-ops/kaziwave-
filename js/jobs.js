/*
 * KaziWave job listings — REAL, VERIFIED OPENINGS ONLY.
 *
 * RULES
 * - Every job MUST have a `url` (official application portal) or an `email` (official application
 *   address). CI rejects listings without an apply path.
 * - `deadline` (YYYY-MM-DD) where the employer published one. Jobs past their deadline show as
 *   CLOSED automatically.
 * - `county`: a Kenyan county from js/counties.js, or "Nationwide" (matches any county filter).
 * - Record the `source` where you found it. Re-verify before every repost; delete closed listings.
 * - NEVER list an employer or agent that charges job seekers a fee. KDF, PSC, KRA etc. recruit free.
 *
 * SOURCES TO MONITOR WEEKLY
 * - Government: psckjobs.go.ke (PSC active adverts), treasury.go.ke/vacancies, ministry career
 *   pages (KETRACO, PPRA, NTSA, KEBS, KRA), mod.go.ke (KDF), county public service boards
 * - Newspapers: Daily Nation, The Standard, MyGov classifieds
 * - NGOs: Career Point Kenya (NGO section), ReliefWeb, UN Jobs, Impactpool, org career pages
 * - Corporate: employer career pages (Equity, KCB, Co-op Bank, Safaricom), Fuzu, BrighterMonday
 *
 * LAST VERIFIED: 2026-12-01
 */

const JOBS = [
  {
    id: "kw-031",
    title: "Multiple Positions: Engineers, Technical & Corporate Roles (10 Posts)",
    company: "KETRACO — Kenya Electricity Transmission Co.",
    county: "Nairobi",
    category: "Government",
    type: "Permanent & Pensionable",
    salary: "Per KETRACO salary scales",
    posted: "2026-11-28",
    deadline: "2026-12-04",
    url: "https://www.ketraco.co.ke/about-us/careers",
    source: "MyGov / Pulse Kenya (Nov 2026)",
    featured: true,
    description: "KETRACO has advertised 10 vacant positions for engineers, technical specialists and corporate professionals on permanent and pensionable terms.\n\nRoles include senior legal, project planning & economic regulation, and supply chain management positions (KET 5 grades and similar).\n\nDEADLINE: Friday, 4 December 2026. Review full specifications and submit your application package via the KETRACO website portal.\n\nApplication is FREE — never pay anyone claiming to secure you a KETRACO job."
  },
  {
    id: "kw-032",
    title: "35 Vacancies Across 21 Positions (Legal, ICT, Finance, Audit, HR & More)",
    company: "PPRA — Public Procurement Regulatory Authority",
    county: "Nairobi",
    category: "Government",
    type: "Permanent & Pensionable",
    salary: "Per PPRA salary scales",
    posted: "2026-11-28",
    deadline: "2026-12-10",
    url: "https://www.ppra.go.ke/",
    source: "PPRA advert (Nov 2026)",
    featured: false,
    description: "PPRA has announced 35 job vacancies across 21 positions covering legal services, compliance, ICT, finance, internal audit, records management, human resource management and corporate communications.\n\nDEADLINE: Thursday, 10 December 2026, 5:00 PM EAT.\n\nPPRA is an equal opportunity employer — youth, women, persons with disabilities and candidates from marginalised communities are encouraged to apply.\n\nApplication is FREE. Report anyone soliciting money for these positions."
  },
  {
    id: "kw-033",
    title: "41 Job Opportunities Across Treasury, NYS & State Agencies",
    company: "The National Treasury & Economic Planning",
    county: "Nairobi",
    category: "Government",
    type: "Permanent & Pensionable / Contract",
    salary: "Per advertised scales",
    posted: "2026-11-27",
    deadline: "2026-12-10",
    url: "https://www.treasury.go.ke/vacancies/",
    source: "The Star (17 Nov 2026)",
    featured: false,
    description: "State agencies under the National Treasury have opened 41 job opportunities spanning project management, commercial enterprise, administration, finance, procurement regulation and transport.\n\nRoles range from senior management to administrative and support positions. Applications close between 30 November and 10 December 2026 depending on the agency — check each advert.\n\nApply via the Treasury vacancies page. Hard-copy rules and document requirements (including CUE-equated foreign certificates) are stated in each advert."
  },
  {
    id: "kw-034",
    title: "Senior Finance & Accounts Officer / Office Administrators (3 Posts)",
    company: "Kenya National Council for Population and Development (KNCPD)",
    county: "Nairobi",
    category: "Government",
    type: "Permanent & Pensionable",
    salary: "Per KNCPD scales",
    posted: "2026-11-27",
    deadline: "2026-12-08",
    url: "https://www.treasury.go.ke/vacancies/",
    source: "KNCPD advert 07-09/2026",
    featured: false,
    description: "KNCPD, a semi-autonomous government agency under the National Treasury, is recruiting:\n\n• Senior Finance and Accounts Officer (Ref 07/2026)\n• Senior Office Administrator (Ref 08/2026)\n• Assistant Office Administrator (Ref 09/2026)\n\nApplications by email as directed in the advert or delivered to the Director General, Chancery Building, 4th floor, Nairobi. DEADLINE: 8 December 2026, 5:00 PM.\n\nApplicants are warned against using unofficial email addresses — follow the advert exactly. Canvassing leads to automatic disqualification."
  },
  {
    id: "kw-035",
    title: "16 Vacancies: Senior Management, Technical & Audit Roles",
    company: "NTSA — National Transport and Safety Authority",
    county: "Nairobi",
    category: "Government",
    type: "Permanent & Pensionable",
    salary: "NTSA Grade 2–7 scales",
    posted: "2026-11-26",
    deadline: "2026-12-01",
    url: "https://www.ntsa.go.ke/",
    source: "MyGov (Nov 2026)",
    featured: false,
    description: "NTSA advertised 16 vacancies across senior management, technical and audit functions — from Director of Road Safety, Registration and Licensing (Grade NTSA 2) down to Audit Officer I (Grade NTSA 7).\n\nDEADLINE: 1 December 2026, 5:00 PM.\n\nApplication is FREE."
  },
  {
    id: "kw-036",
    title: "KDF December Recruitment: GSO Cadets, Specialist Officers, Tradesmen & General Duty Recruits",
    company: "Kenya Defence Forces — Ministry of Defence",
    county: "Nationwide",
    category: "Government",
    type: "Uniformed service (Permanent)",
    salary: "KDF scales + training",
    posted: "2026-11-25",
    deadline: "2026-12-12",
    url: "https://www.mod.go.ke/",
    source: "MoD advert (12 Nov 2026)",
    featured: true,
    description: "KDF has announced its December 2026 recruitment:\n\n• GSO Cadets, Specialist Officers (chaplaincy, legal, medical) and Tradesmen/women — apply ONLINE at recruit.mod.go.ke by 12 December 2026.\n• General Duty Recruits — walk-in physical recruitment at 432 centres across all 47 counties, 14–28 December 2026.\n\nRequirements: Kenyan citizen with valid National ID, no criminal record, medically fit. Shortlists appear on www.mod.go.ke 21–25 December. Identification is biometric only — KDF issues NO calling letters.\n\nKDF RECRUITMENT IS 100% FREE. Anyone selling a 'calling letter' or 'slot' is committing a crime. Anti-corruption hotline: 0183749488."
  },
  {
    id: "kw-037",
    title: "Sports Coordinator / Sports Manager / YDN Director",
    company: "CFK Africa",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time",
    salary: "Negotiable",
    posted: "2026-11-30",
    url: "https://cfkafrica.org/",
    source: "Career Point Kenya",
    featured: false,
    description: "CFK Africa (Carolina for Kibera) is hiring for several roles including Sports Coordinator, Sports Manager and Youth Development Network (YDN) Director, plus locum positions.\n\nCFK runs youth sports, health and leadership programmes based in Kibera, Nairobi.\n\nApply via the CFK Africa website careers section with your CV and cover letter."
  },
  {
    id: "kw-038",
    title: "Theatre Nurse & Accounting Interns",
    company: "Matibabu Foundation",
    county: "Siaya",
    category: "NGO",
    type: "Full-time / Internship",
    salary: "Per organisation scales",
    posted: "2026-11-30",
    url: "https://www.careerpointkenya.co.ke/category/ngo-jobs-in-kenya/",
    source: "Career Point Kenya",
    featured: false,
    description: "Matibabu Foundation (health programmes in Siaya County) is hiring a Theatre Nurse and Accounting Interns.\n\nTheatre Nurse: valid Nursing Council of Kenya licence and theatre experience required.\nAccounting Interns: accounting/finance students or recent graduates.\n\nSee the full adverts on Career Point Kenya's NGO jobs section and apply as directed. Application is FREE."
  },
  {
    id: "kw-039",
    title: "HR Officer & Senior Hospitality Officer",
    company: "YWCA Kenya",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time",
    salary: "Negotiable",
    posted: "2026-11-29",
    url: "https://www.careerpointkenya.co.ke/category/ngo-jobs-in-kenya/",
    source: "Career Point Kenya",
    featured: false,
    description: "YWCA Kenya is recruiting an HR Officer and a Senior Hospitality Officer.\n\nHR Officer: HR degree/diploma with relevant experience.\nSenior Hospitality Officer: hospitality management background with supervisory experience.\n\nView the full adverts on Career Point Kenya and apply as directed."
  },
  {
    id: "kw-040",
    title: "Project & Regions Finance Manager",
    company: "ILRI — International Livestock Research Institute",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time",
    salary: "International research institute scale",
    posted: "2026-11-29",
    url: "https://www.ilri.org/jobs",
    source: "Career Point Kenya / ILRI careers",
    featured: false,
    description: "ILRI is hiring a Project & Regions Finance Manager at its Nairobi campus.\n\nThe role oversees project financial management, budgeting and donor reporting across ILRI's regional programmes.\n\nRequirements: accounting/finance degree with professional qualification (CPA/ACCA), significant NGO or research-sector experience.\n\nApply via the ILRI jobs page. ILRI is an equal opportunity employer."
  },
  {
    id: "kw-041",
    title: "Grants & Compliance Manager",
    company: "Catholic Relief Services (CRS)",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time",
    salary: "CRS scale",
    posted: "2026-11-29",
    url: "https://www.crs.org/about/careers",
    source: "Career Point Kenya / CRS careers",
    featured: false,
    description: "CRS Kenya is hiring a Grants & Compliance Manager to support donor-funded programmes.\n\nRequirements: degree in a relevant field, strong knowledge of donor regulations (USG/EU), grants management and compliance experience.\n\nApply through the official CRS careers page. CRS never charges application fees."
  },
  {
    id: "kw-042",
    title: "Project Manager",
    company: "DRC — Danish Refugee Council",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time / Contract",
    salary: "DRC scale",
    posted: "2026-11-28",
    url: "https://drc.ngo/careers/",
    source: "Career Point Kenya / DRC careers",
    featured: false,
    description: "DRC Kenya is hiring a Project Manager.\n\nThe role leads implementation of humanitarian/displacement programmes, managing teams, budgets and partner relationships.\n\nRequirements: degree in social sciences/development or related, NGO project management experience.\n\nApply only via the official DRC careers portal."
  },
  {
    id: "kw-043",
    title: "Monitoring & Evaluation Officer",
    company: "Plan International",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time",
    salary: "Plan International scale",
    posted: "2026-11-28",
    url: "https://plan-international.org/jobs/",
    source: "Career Point Kenya / Plan careers",
    featured: false,
    description: "Plan International Kenya is hiring an M&E Officer to support monitoring, evaluation, accountability and learning for child-centred development programmes.\n\nRequirements: degree in statistics/social sciences/related, M&E experience with NGOs, data tools (Kobo, DHIS2, Excel).\n\nApply via the Plan International careers page. Plan follows strict child-safeguarding recruitment."
  },
  {
    id: "kw-044",
    title: "IT Support Officer & Senior Financial Officer",
    company: "Women's Empowerment Link / US Pharmacopeia (USP)",
    county: "Nairobi",
    category: "NGO",
    type: "Full-time",
    salary: "KSh 100,000 – 250,000+ (role-dependent)",
    posted: "2026-11-27",
    url: "https://www.corporatestaffing.co.ke/category/ngo-jobs-in-kenya/",
    source: "Corporate Staffing Services",
    featured: false,
    description: "Two current Nairobi NGO-sector openings:\n\n• IT Support Officer — Women's Empowerment Link: helpdesk support, user account management, system troubleshooting, IT asset administration; IT/Computer Science degree or diploma with 2–3 years' experience.\n\n• Senior Financial Officer — US Pharmacopeial Convention (USP): accounting, payables, payroll, tax compliance, month-end close and donor reporting; accounting/finance degree with 5+ years' experience, NGO/donor-funded preferred.\n\nSee the full adverts on Corporate Staffing Services and apply as directed."
  },
  {
    id: "kw-045",
    title: "KRA Internship Programme 2027 (Paid: KSh 25,000/18,000 monthly)",
    company: "Kenya Revenue Authority (KRA)",
    county: "Nationwide",
    category: "Internship",
    type: "Internship (12 months: Jan–Dec 2027)",
    salary: "KSh 25,000 (degree) / KSh 18,000 (diploma) monthly stipend",
    posted: "2026-11-30",
    deadline: "2026-12-14",
    url: "https://www.kra.go.ke/careers/2420-internship-program-opportunities-january-2027-to-december-2027-intake",
    source: "MyGov (24 Nov 2026) / KRA careers",
    featured: true,
    description: "KRA is seeking Bachelor's Degree and Diploma graduates for its January–December 2027 Internship Programme across 50+ disciplines (finance, ICT, law, engineering, media and more).\n\nRequirements: graduated between January 2024 and December 2026 from a recognised institution; full-time availability for the entire 12 months; no previous internship undertaken. Persons with disability are encouraged to apply.\n\nDEADLINE: Monday, 14 December 2026. Apply online via erecruitment.kra.go.ke (register, complete your profile, select the internship listing and submit).\n\nKRA does NOT charge any fee at any stage of recruitment — application, shortlisting, interview or offer. Report anyone asking for money."
  },
  {
    id: "kw-046",
    title: "KRA Pupillage Programme & Industrial Attachment (Jan–Mar 2027 Intake)",
    company: "Kenya Revenue Authority (KRA)",
    county: "Nairobi",
    category: "Internship",
    type: "Pupillage (12 months) / Attachment (3 months)",
    salary: "Stipend per KRA policy",
    posted: "2026-11-30",
    deadline: "2026-12-14",
    url: "https://www.kra.go.ke/careers",
    source: "MyGov (24 Nov 2026) / KRA careers",
    featured: false,
    description: "Two more KRA 2027 opportunities:\n\n• Pupillage Programme (Ref KRAPPL 01-2027): law graduates enrolled in the Advocates Training Programme at the Kenya School of Law between January 2024 and December 2026. 12-month placement.\n\n• Industrial Attachment Programme (Jan–Mar 2027 intake): continuing students with a valid introduction letter from a recognised university or college. 3-month placement.\n\nDEADLINE for both: Monday, 14 December 2026, via erecruitment.kra.go.ke.\n\nKRA recruitment is FREE at every stage."
  },
  {
    id: "kw-047",
    title: "Kazi Majuu: Overseas Jobs Recruitment — Nurses, Drivers, Security, Riders, Construction & More",
    company: "Ministry of Labour and Social Protection",
    county: "Nairobi",
    category: "Casual",
    type: "Overseas employment",
    salary: "Varies by country & role",
    posted: "2026-11-30",
    deadline: "2026-12-05",
    url: "https://www.labour.go.ke/",
    source: "CS Alfred Mutua announcement (29 Nov 2026)",
    featured: true,
    description: "The Government's Kazi Majuu programme has thousands of overseas vacancies in Germany, Belgium, Qatar, UAE, Serbia, Saudi Arabia, Bahrain and Oman.\n\nRoles include: nurses, caregivers, drivers, construction workers, security personnel, motorcycle riders, baristas, aircraft cleaners and farm workers.\n\nRecruitment days: 2, 3 and 5 December 2026 at the KICC, Nairobi — carried certificates, professional qualifications and a valid Kenyan passport (or a slip confirming pending passport biometrics).\n\n⚠️ Use ONLY government-approved recruitment agencies. Some positions may attract transport/visa costs set by agencies — confirm everything in writing first, and never pay for a 'job slot'.\n\nBefore paying ANY fee or signing any contract, verify the agency on the official National Employment Authority (NEA) register: https://neaims.go.ke/EmploymentAgencyList.aspx (also at https://diaspora.go.ke/verify). A legitimate agency will give you its NEA registration number — if it refuses, walk away. Report fraud: +254 799 891 192."
  },
  {
    id: "kw-048",
    title: "15 Full-Time Roles: Commercial, Risk, Credit & Foundation (incl. Regional Coordinator)",
    company: "Equity Bank Kenya",
    county: "Nationwide",
    category: "Corporate",
    type: "Full-time",
    salary: "Equity Bank scales",
    posted: "2026-11-26",
    deadline: "2026-12-17",
    url: "https://equitygroupholdings.co.ke/careers",
    source: "Tuko.co.ke (Nov 2026) / Equity careers portal",
    featured: true,
    description: "Equity Bank Kenya has advertised 15 full-time positions across commercial, risk, credit and Equity Foundation functions — all based in Kenya.\n\nMost roles closed in late November, but several remain open: the Regional Coordinator role closes 17 December 2026, with others closing 5 December.\n\nApply through Equity Bank's official careers portal. Equity never charges recruitment fees — report anyone demanding payment."
  },
  {
    id: "kw-049",
    title: "Casual Waiters & Waitresses (On-Call Staff Pool)",
    company: "Recruitment client (via MyJobMag)",
    county: "Nairobi",
    category: "Casual",
    type: "Casual / On-call",
    salary: "Per event",
    posted: "2026-11-30",
    url: "https://www.myjobmag.co.ke/jobs-by-title/casual",
    source: "MyJobMag Kenya",
    featured: false,
    description: "An events-recruitment client is building an on-call staff pool of casual waiters and waitresses to support events, functions and venues — including a prestigious upcoming corporate event.\n\nLooking for: energetic, customer-focused, professional candidates available on-call.\n\nView the full listing under MyJobMag's casual jobs section and apply as directed. Legitimate recruiters never charge candidates — report anyone asking for money."
  },
  {
    id: "kw-050",
    title: "Receptionist, Accounts Clerk, IT Trainer & Cosmetology Trainer",
    company: "Petanns Kenya",
    county: "Nairobi",
    category: "Corporate",
    type: "Full-time",
    salary: "Negotiable",
    posted: "2026-11-27",
    url: "https://www.myjobmag.co.ke/cp/casual-jobs-nairobi",
    source: "MyJobMag Kenya",
    featured: false,
    description: "Petanns Kenya (Nairobi training institution) is hiring: Transport Manager, Accounts Clerk, Receptionist, IT Trainer and Cosmetology Trainer.\n\nRequirements vary by role — trainers need relevant professional qualifications and teaching ability; accounts/clerical roles need certification and computer literacy.\n\nSee the full adverts via MyJobMag's Nairobi jobs listing and apply as directed."
  }
];
