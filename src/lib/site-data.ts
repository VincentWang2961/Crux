// Default content for the home page, taken from Vincent's CV. British English throughout.
// The site renders `getContent()` (src/lib/content.ts): these defaults, with any section
// saved from the admin dashboard (/admin → Content) taking their place. Edit a section here
// to change its default; once it has been saved from the dashboard, the saved copy wins until
// it is reset there.

// Hero (first screen). British English copy.
export const hero = {
  name: "Vincent Wang",
  greeting: "Hi, I'm",
  roles: ["IT Support & Developer", "Vehicle Engineering Grad", "Gamer & Photographer"],
  intro:
    "Master of IT graduate from UWA with a background in vehicle engineering, based in Perth. " +
    "I fix hardware, build for the web and run servers around the world, and I'm looking for " +
    "a full-time IT role in Australia or New Zealand.",
  links: {
    github: "https://github.com/VincentWang2961",
  },
};

// Contact details shown publicly. The phone number and referees from the CV are
// deliberately left out of the website.
/** Portrait shown in About. `src` is a file in public/; `position` is the focal point
 *  for the 3:4 crop (CSS object-position), so a 4:3 original can be used as it is. */
export type Portrait = {
  src: string;
  alt: string;
  width: number;
  height: number;
  position?: string;
  /** Shown on the back when the photo is flipped: place lines (first is the headline)… */
  place?: string[];
  /** …and the date it was taken, YYYY-MM-DD. */
  taken?: string;
};

export const CONTACT_ICONS = ["mail", "linkedin", "github", "steam"] as const;

export type Contact = {
  icon: (typeof CONTACT_ICONS)[number];
  label: string;
  value: string;
  href: string;
  lang?: string;
};

export const profile = {
  // Up to three short paragraphs; the tags below carry the headlines.
  intro: [
    "Hi, I'm Vincent, an IT support specialist and developer based in Perth, Western Australia. " +
      "I hold a Master of Information Technology from the University of Western Australia, majoring in " +
      "Software Engineering and graduating with a GPA of 6/7. I build and maintain modern websites, have " +
      "worked on IoT projects, and am at home with all kinds of electronic hardware. Before IT, I studied " +
      "Automotive Service Engineering at Jiangsu University of Technology, which gave me a solid grounding " +
      "in mechanics and a very hands-on approach to problems.",
    "These days I work part-time as an Assistant Department Manager at Woolworths, where I run the night " +
      "shift, and as a casual data annotator with Outlier, reviewing and labelling data used to train AI " +
      "models. Alongside that, I look after servers spread around the world and a small collection of " +
      "network gear at home. I'm now looking for a full-time role in IT support or DevOps, and would be " +
      "just as happy working as a developer. I love the working culture and the outdoors in Australia and " +
      "New Zealand, so I'm open to opportunities anywhere in either country.",
    "Away from the keyboard, I'm usually outside: hiking a new trail, swimming, or playing badminton. I " +
      "rarely go anywhere without a camera, and some of my favourite shots from the road are further down " +
      "this page. When I'm in, I'm gaming, whether on Steam, PlayStation, Xbox or Switch.",
  ],
  // Highlights: four at most.
  tags: ["Information Technology", "Vehicle Engineering", "English & Mandarin", "Full Australian Work Rights"],
  // Set to a Portrait once the photo is in public/ (null shows a quiet placeholder).
  portrait: {
    src: "/portrait.jpg",
    alt: "Vincent Wang in sunglasses on a clifftop above a turquoise cove, with a tree-topped rocky islet behind him",
    width: 1500,
    height: 2000,
    position: "50% 50%",
    place: ["McWay Falls", "Big Sur, California"],
    taken: "2026-09-27",
  } as Portrait | null,
  // Shown as icon + name + link. `icon` picks a Tabler icon in cv-sections.tsx;
  // `lang` marks a value that isn't English (so screen readers pronounce it right).
  contacts: [
    { icon: "mail", label: "Email", value: "vincent@vincentwang.au", href: "mailto:vincent@vincentwang.au" },
    {
      icon: "linkedin",
      label: "LinkedIn",
      value: "Vincent Wang",
      href: "https://www.linkedin.com/in/vincent-wang-6967b5307/",
    },
    { icon: "github", label: "GitHub", value: "VincentWang2961", href: "https://github.com/VincentWang2961" },
    { icon: "steam", label: "Steam", value: "淼表", lang: "zh", href: "https://steamcommunity.com/id/miaobiao/" },
  ] as Contact[],
};

/** Organisation marks drawn by org-logo.tsx (Experience, Education, Certifications). Each needs
 *  a file in public/logos/ and an entry in logo-metrics.ts (scripts/measure-logos.py). */
export const ORG_LOGO_KEYS = ["outlier", "woolworths", "cfaa", "uber", "uwa", "jsut", "aws", "comptia", "oracle", "neo4j", "github", "microsoft", "gta"] as const;
export type OrgLogoKey = (typeof ORG_LOGO_KEYS)[number];

export type ExperienceItem = {
  role: string;
  org: string;
  /** Mark shown before the entry (org-logo.tsx). */
  logo: OrgLogoKey;
  place: string;
  period: string;
  /** One short line under the heading, e.g. how the role came about. */
  note?: string;
  /** One short paragraph. */
  summary: string;
};

// Matches LinkedIn (Peer Learning Support is deliberately left off). Newest first.
export const experience: ExperienceItem[] = [
  {
    role: "Data Annotator",
    org: "Outlier",
    logo: "outlier",
    place: "Remote · Freelance",
    period: "Oct 2026 – Present",
    summary: "Annotate and review data used to train and evaluate AI models, on Outlier's platform.",
  },
  {
    role: "Assistant Department Manager",
    org: "Woolworths Group",
    logo: "woolworths",
    place: "Balcatta, WA · Part-time",
    period: "Oct 2025 – Present",
    note: "Promoted from Operations Team Member (Oct 2025 – Sep 2026)",
    summary:
      "Plan the nightly workload and allocate tasks across the nightfill team, receive and check deliveries, " +
      "and keep the store safe, stocked and ready for trading.",
  },
  {
    role: "IT Development Intern",
    org: "Centre for Accessibility Australia",
    logo: "cfaa",
    place: "Perth, WA · Internship",
    period: "Feb 2026 – May 2026",
    note: "Through UWA's McCusker Centre for Citizenship internship programme",
    summary:
      "IT support for an accessibility not-for-profit: deployed a standard Windows image to about 10 workstations, " +
      "built SharePoint pages, compared Jira and Asana in a written report, and tested content against WCAG.",
  },
  {
    role: "Delivery Driver",
    org: "Uber",
    logo: "uber",
    place: "Perth, WA · Freelance",
    period: "Nov 2024 – Oct 2025",
    summary: "Self-employed deliveries across Greater Perth, planning my own hours and routes.",
  },
];

export type Project = {
  name: string;
  kind: string;
  period: string;
  grade?: string;
  stack: string[];
  summary: string;
  href?: string;
  /**
   * Live uptime lights (UptimeRobot) on the card. `monitor` is the monitor's numeric ID
   * (the number in its dashboard URL); `subject` names it in the spoken label.
   * `maintenance`: any time the service isn't up, the card's top-right corner says
   * "Under maintenance" in place of the period (for a lab that goes down on purpose).
   */
  uptime?: { monitor: string; subject: string; maintenance?: boolean };
  /**
   * Shown on the home page by default (keep it to four). The rest fold away under
   * "Show N more projects" (project-more.tsx), in the order they appear here.
   */
  featured?: boolean;
  /**
   * Opens the card into a details panel (project-flip.tsx). Everything fits on one page:
   * photo, overview, sections, stack and links. Only a project with more to say (several
   * services, say) adds `morePages`, which turns the panel into a pager.
   */
  details?: {
    /** Photo beside the text; width/height set its aspect ratio. Files in public/projects/. */
    image?: { src: string; alt: string; width: number; height: number };
    /** A short paragraph on what it is and why. */
    overview: string;
    /** Short titled lists under the overview, e.g. "What I did". Keep them brief. */
    sections: { title: string; items: string[] }[];
    /** Technologies, shown as badges. */
    stack: string[];
    /** Further reading (repository, report, demo). */
    links?: { label: string; href: string }[];
    /** Extra pages after the first, only when one page can't hold it all. */
    morePages?: { label: string; sections: { title: string; items: string[] }[] }[];
  };
};

export const projects: Project[] = [
  {
    name: "Crux",
    featured: true,
    kind: "Personal portfolio website",
    period: "2026–Present",
    stack: ["Next.js", "Tailwind CSS", "Docker", "Cloudflare Tunnel"],
    summary:
      "My personal portfolio website (this website), built with Next.js and shadcn/ui, self-hosted in Docker " +
      "behind a Cloudflare Tunnel and redeployed automatically from GitHub.",
    href: "https://github.com/VincentWang2961/Crux",
    uptime: { monitor: "804588170", subject: "Website" }, // vincentwang.au
    details: {
      overview:
        "The site you're on, designed and built from scratch: a terminal-style first screen, my CV, Markdown posts " +
        "in English and Chinese, a globe of my servers and a spread of travel photos. Self-hosted in Docker behind a " +
        "Cloudflare Tunnel and redeployed automatically from GitHub.",
      sections: [
        {
          title: "What I built",
          items: [
            "A mobile-first layout with light and dark themes, and one motion system across the site, reduced motion included.",
            "Live status lights from the UptimeRobot API, and an availability calendar with a password-protected editor.",
            "A Markdown blog translated by the Claude API, and a canvas-drawn dot globe of my servers.",
            "Optical logo sizing: a script that measures each mark so they all read at the same size.",
          ],
        },
      ],
      stack: ["Next.js 16", "React", "TypeScript", "Tailwind CSS v4", "shadcn/ui", "Docker", "Cloudflare Tunnel", "Claude API"],
      links: [
        { label: "GitHub", href: "https://github.com/VincentWang2961/Crux" },
        { label: "vincentwang.au", href: "https://vincentwang.au" },
      ],
    },
  },
  {
    name: "Personal Home Lab",
    featured: true,
    kind: "Self-hosted infrastructure",
    uptime: { monitor: "804697004", subject: "Home lab", maintenance: true }, // nas.vincentwang.au
    period: "Ongoing",
    stack: ["Ubuntu", "Synology NAS", "Docker", "WireGuard", "SSL/TLS"],
    summary:
      "Ubuntu and Synology servers running 5–10 Docker containers behind a reverse proxy on my own domain, " +
      "hardened with SSH keys, firewall rules and fail2ban, with RAID/SHR storage, scheduled backups and monitoring.",
  },
  {
    // Private repository (VincentWang2961/AutoMailing), so no GitHub link. Copy comes from its
    // docs/job-mail; internal hostnames, paths and secrets are deliberately left out.
    name: "AutoMailing",
    featured: true,
    kind: "Job-mail automation · in testing",
    period: "2026",
    stack: ["n8n", "Python", "FastAPI", "PostgreSQL", "OpenAI API"],
    // Monitors the n8n health webhook through the tunnel; the hostname stays off the site.
    uptime: { monitor: "804841606", subject: "AutoMailing" },
    summary:
      "A self-hosted job-mail assistant that classifies incoming email with an LLM, forwards interview and assessment " +
      "invites with a drafted reply, and can send that reply after a ten-minute hold once every safety check passes.",
    details: {
      overview:
        "AutoMailing monitors a job-application inbox and classifies each email with an LLM. Interview and assessment " +
        "invites are forwarded immediately with a drafted reply; if no manual reply is sent within ten minutes, the draft " +
        "can be sent automatically, but only when every safety gate passes. It also tracks each application from " +
        "receipt to offer, rejection or no response.",
      sections: [
        {
          title: "What it does",
          items: [
            "Polls several IMAP folders every minute, de-duplicates by Message-ID and never marks mail as read.",
            "Sorts mail into receipts, rejections, follow-ups and offers with an LLM, using strict JSON output.",
            "Forwards urgent mail to Gmail with a summary, a British English draft, the planned send time and a cancel link.",
            "Counts applications, marks them as ghosted after 30 days of silence, and charts it all on a dashboard.",
          ],
        },
      ],
      stack: ["n8n", "Python", "FastAPI", "PostgreSQL 17", "OpenAI Responses API", "IMAP / SMTP", "Docker", "Cloudflare Tunnel"],
      morePages: [
        {
          label: "Safety",
          sections: [
            {
              title: "Safety gates",
              items: [
                "Eleven gates before any auto-reply, including email-only actions, passing SPF, DKIM and DMARC, no scam or prompt-injection flags, and only facts from the stored profile.",
                "Just before sending it re-reads the Sent folder and stands down if a manual reply has already been sent or the sender has written again.",
                "At most one auto-reply per thread and ten a day, only between 08:00 and 21:00 Perth time. Offers are never answered automatically.",
                "One-time codes never reach the model, links are cut down to their domains, and email text is treated as untrusted data.",
              ],
            },
            {
              title: "How it runs",
              items: [
                "n8n runs the schedules and alerts, a FastAPI service holds the logic, and PostgreSQL keeps the state, all in Docker behind a Cloudflare Tunnel.",
                "A shadow mode runs the whole pipeline without replying. 52 automated tests and a live regression set check every change.",
                "Nightly backups are encrypted with GPG and stored off the server.",
              ],
            },
          ],
        },
      ],
    },
  },
  {
    name: "AI Study Planner",
    kind: "University capstone project",
    period: "2026",
    grade: "High Distinction",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "OpenAI API"],
    summary:
      "Led AI integration in a team of six, using the OpenAI API to generate personalised study plans and handle " +
      "conversational changes; also looked after the database and Docker deployment.",
  },
  {
    name: "High-Performance 2D Convolution",
    kind: "Parallel computing",
    period: "2025",
    grade: "High Distinction",
    stack: ["C", "MPI", "OpenMP", "Pawsey Setonix"],
    summary:
      "Hybrid MPI/OpenMP 2D convolution on UWA Kaya2 and the Pawsey Setonix supercomputer, with an analysis of " +
      "workload distribution and scalability.",
  },
  {
    name: "Smart Plant Caring System",
    featured: true,
    kind: "IoT plant care platform · team of four",
    period: "2025",
    stack: ["ESP32-S3", "C/C++", "MQTT", "Flask", "GPT-4o"],
    summary:
      "An indoor growing box that waters, lights and climate-controls plants from ESP32 sensors, with a Flask " +
      "dashboard and weekly GPT-4o care reports. I built the LLM analysis, the dashboard pages and the camera firmware.",
    details: {
      image: {
        src: "/projects/smart-plant-care.webp",
        alt: "Seedlings in a foil-lined grow box under LED lights, with the ESP32 board, relays, sensors and a fan wired above them",
        width: 1500,
        height: 2000,
      },
      overview:
        "A modular IoT platform that looks after indoor plants on its own. Sensors in a foil-lined grow box track " +
        "soil moisture, light, temperature and water level; the system waters, lights, heats and ventilates to match, " +
        "keeps a camera on the plants, and asks GPT-4o for a weekly care report. Built by a team of four for a UWA IoT unit.",
      sections: [
        {
          title: "What I did",
          items: [
            "Built the LLM analysis: a Flask service that sends seven days of sensor data and photos to GPT-4o and returns a structured plant health report.",
            "Designed and built the dashboard, plant setup, plant details and analysis pages.",
            "Wrote the ESP32 camera firmware for periodic photos and live streaming.",
            "Top contributor to the repository (26 commits).",
          ],
        },
      ],
      stack: ["XIAO ESP32S3", "C/C++", "MQTT", "Python", "Flask", "SQLite", "Chart.js", "OpenAI GPT-4o"],
      links: [{ label: "GitHub", href: "https://github.com/Cynthiachen2023/Smart-plant-care-system" }],
    },
  },
];

// Skills (skill-grid.tsx): groups of icon chips. `icon` is a key of SKILL_ICON there (Tabler
// outline icons: brand marks where the tool has one, a plain symbol otherwise).
export const SKILL_ICONS = [
  "windows", "office", "directory", "policy", "imaging", "hardware", "printer", "network", "router", "vpn", "firewall", "certificate", "cloudflare", "ubuntu", "docker", "ssh", "nas", "backup", "aws", "azure", "python", "typescript", "nextjs", "react", "bash", "git", "database", "mysql", "graph", "docs", "accessibility", "jira", "asana", "support", "team",
] as const;
export type SkillIcon = (typeof SKILL_ICONS)[number];

export type Skill = { name: string; icon: SkillIcon };
export type SkillGroup = { area: string; items: Skill[] };

export const skillGroups: SkillGroup[] = [
  {
    area: "Support & Windows",
    items: [
      { name: "Windows 10/11", icon: "windows" },
      { name: "Microsoft 365", icon: "office" },
      { name: "Hardware repair", icon: "hardware" },
      { name: "Active Directory", icon: "directory" },
      { name: "Group Policy", icon: "policy" },
      { name: "Imaging · Clonezilla", icon: "imaging" },
      { name: "Printers", icon: "printer" },
    ],
  },
  {
    area: "Networking",
    items: [
      { name: "TCP/IP · DHCP · DNS", icon: "network" },
      { name: "WireGuard", icon: "vpn" },
      { name: "Cloudflare", icon: "cloudflare" },
      { name: "Reverse proxy · TLS", icon: "certificate" },
      { name: "Routers & Wi-Fi", icon: "router" },
      { name: "Firewalls · fail2ban", icon: "firewall" },
    ],
  },
  {
    area: "Servers & cloud",
    items: [
      { name: "Ubuntu", icon: "ubuntu" },
      { name: "Docker", icon: "docker" },
      { name: "SSH", icon: "ssh" },
      { name: "Synology DSM", icon: "nas" },
      { name: "RAID · backups", icon: "backup" },
      { name: "AWS", icon: "aws" },
      { name: "Azure", icon: "azure" },
    ],
  },
  {
    area: "Code & data",
    items: [
      { name: "TypeScript", icon: "typescript" },
      { name: "Next.js", icon: "nextjs" },
      { name: "Python", icon: "python" },
      { name: "Git", icon: "git" },
      { name: "React", icon: "react" },
      { name: "Bash", icon: "bash" },
      { name: "PostgreSQL", icon: "database" },
      { name: "MySQL", icon: "mysql" },
      { name: "Neo4j", icon: "graph" },
    ],
  },
  {
    area: "Ways of working",
    items: [
      { name: "Customer service", icon: "support" },
      { name: "Team leadership", icon: "team" },
      { name: "Documentation", icon: "docs" },
      { name: "WCAG testing", icon: "accessibility" },
      { name: "Jira", icon: "jira" },
      { name: "Asana", icon: "asana" },
    ],
  },
];

export type EducationItem = {
  degree: string;
  org: string;
  /** Mark shown before the entry (org-logo.tsx). */
  logo: OrgLogoKey;
  place: string;
  period: string;
  /** One short line under the heading: specialisation, result. */
  detail: string;
  /** One short paragraph. */
  summary: string;
};

export const education: EducationItem[] = [
  {
    degree: "Master of Information Technology",
    org: "The University of Western Australia",
    logo: "uwa",
    place: "Perth, WA",
    period: "2024 – 2026",
    detail: "Software Systems specialisation · Distinction average (WAM 74.3)",
    summary:
      "High Distinctions in the IT Capstone Project, High Performance Computing, Introduction to Cybersecurity " +
      "and Computational Thinking with Python; recognised by the CSSE department for peer learning support.",
  },
  {
    degree: "Bachelor of Engineering (Automotive Service Engineering)",
    org: "Jiangsu University of Technology",
    logo: "jsut",
    place: "Changzhou, China",
    period: "2019 – 2023",
    detail: "C programming, microcontrollers, electrical and electronic technology",
    summary: "Final-year project: a Java-based vehicle rental management system.",
  },
];

export type CertificationItem = { name: string; issuer: string; logo: OrgLogoKey; date: string; note?: string };

export const certifications: CertificationItem[] = [
  { name: "Microsoft Applied Skills: Get started with identities and access using Microsoft Entra", issuer: "Microsoft", logo: "microsoft", date: "Dec 2026" },
  { name: "AWS Certified AI Practitioner", issuer: "Amazon Web Services", logo: "aws", date: "Dec 2026" },
  { name: "Microsoft Certified: SQL AI Developer Associate", issuer: "Microsoft", logo: "microsoft", date: "Dec 2026" },
  { name: "CompTIA A+", issuer: "CompTIA", logo: "comptia", date: "Jan 2026" },
  { name: "Oracle Certified Professional – MySQL 8.0 Database Administrator", issuer: "Oracle", logo: "oracle", date: "Jul 2025" },
  { name: "MySQL Implementation Certified Associate", issuer: "Oracle", logo: "oracle", date: "Jul 2025" },
  { name: "Neo4j Certified Professional", issuer: "Neo4j", logo: "neo4j", date: "Jul 2025" },
  { name: "GitHub Foundations", issuer: "GitHub", logo: "github", date: "Jun 2025" },
  { name: "Responsible Service of Alcohol (RSA)", issuer: "Galaxy Training Australia Pty. Ltd.", logo: "gta", date: "Nov 2024" },
];

// Server deployment locations: the matrix globe and the list beside it (see AGENTS.md →
// "Servers"). `id` is stable and will be referenced by future SERVER_LINKS (node-to-node
// arcs). `code` is the short region code shown in the list and on the current node.
// `label` picks the quadrant the name tag is drawn in, to avoid overlaps. `mirror: true`
// marks a server that hosts a copy of this site and can therefore be the one serving it.
export const LABEL_PLACEMENTS = ["ne", "nw", "se", "sw"] as const;
export type LabelPlacement = (typeof LABEL_PLACEMENTS)[number];

export type ServerNode = {
  id: string;
  code: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  label: LabelPlacement;
  mirror?: boolean;
};

export const SERVER_NODES: ServerNode[] = [
  { id: "singapore", code: "SIN", name: "Singapore", country: "Singapore", lat: 1.35, lon: 103.82, label: "nw", mirror: true },
  { id: "shanghai", code: "SHA", name: "Shanghai", country: "China", lat: 31.23, lon: 121.47, label: "ne" },
  { id: "perth", code: "PER", name: "Perth", country: "Australia", lat: -31.95, lon: 115.86, label: "sw" },
  { id: "sydney", code: "SYD", name: "Sydney", country: "Australia", lat: -33.87, lon: 151.21, label: "se" },
];

// Setup page (/setup): the hardware in use, drawn as line art. `art` picks the drawing
// (components/setup/device-art.tsx); a new kind of device needs a new drawing there.
export const GEAR_ARTS = ["laptop", "desktop", "headset", "nas", "sbc", "console"] as const;
export type GearArt = (typeof GEAR_ARTS)[number];
export const GEAR_GROUPS = ["dev", "gaming"] as const;
export type GearGroup = (typeof GEAR_GROUPS)[number];

export type GearItem = {
  name: string;
  /** What the device is, in a few words. */
  kind: string;
  art: GearArt;
  group: GearGroup;
  specs: { label: string; value: string }[];
};

export const GEAR: GearItem[] = [
  {
    name: "MacBook Pro 14-inch",
    kind: "Laptop",
    art: "laptop",
    group: "dev",
    specs: [
      { label: "Chip", value: "Apple M2 Pro" },
      { label: "Display", value: "14.2-inch Liquid Retina XDR" },
    ],
  },
  {
    name: "Desktop PC",
    kind: "Mini-ITX build",
    art: "desktop",
    group: "dev",
    specs: [
      { label: "CPU", value: "Intel Core i5-12600KF" },
      { label: "GPU", value: "NVIDIA GeForce RTX 4070 Ti SUPER" },
      { label: "Memory", value: "64 GB" },
    ],
  },
  {
    name: "Meta Quest 3",
    kind: "Mixed-reality headset",
    art: "headset",
    group: "dev",
    specs: [
      { label: "Chip", value: "Snapdragon XR2 Gen 2" },
      { label: "Display", value: "2064 × 2208 per eye" },
    ],
  },
  {
    name: "Synology DS220+",
    kind: "Two-bay NAS",
    art: "nas",
    group: "dev",
    specs: [
      { label: "CPU", value: "Intel Celeron J4025" },
      { label: "Bays", value: "2 × 3.5-inch" },
    ],
  },
  {
    name: "Raspberry Pi 5",
    kind: "Single-board computer",
    art: "sbc",
    group: "dev",
    specs: [
      { label: "SoC", value: "Broadcom BCM2712" },
      { label: "CPU", value: "4 × Cortex-A76, 2.4 GHz" },
    ],
  },
  {
    name: "Xbox Series X",
    kind: "Console",
    art: "console",
    group: "gaming",
    specs: [
      { label: "CPU", value: "8-core AMD Zen 2, 3.8 GHz" },
      { label: "GPU", value: "12 TFLOPS, AMD RDNA 2" },
      { label: "Storage", value: "1 TB NVMe SSD" },
    ],
  },
];

// Photography & travel (bottom of the home page). Drop photos into public/photos/
// (chmod 644) and list them here with their pixel size (used for the
// aspect ratio, so portrait, landscape and square shots all lay out correctly).
export type Photo = {
  src: string;
  alt: string;
  place: string;
  date?: string;
  width: number;
  height: number;
};

export const PHOTOS: Photo[] = [
  { src: "/photos/golden-gate-bridge.jpg", alt: "The Golden Gate Bridge seen from a rocky beach, waves breaking over dark boulders", place: "Golden Gate Bridge, San Francisco", width: 2576, height: 1716 },
  { src: "/photos/osaka-skyline.jpg", alt: "Dense city blocks and a long straight avenue at dusk, seen from high above", place: "Harukas 300, Osaka", width: 1125, height: 1500 },
  { src: "/photos/lake-tahoe.jpg", alt: "Pine trees leaning over clear turquoise water", place: "Lake Tahoe, California", width: 2576, height: 1717 },
  { src: "/photos/kyoto-yasaka-pagoda.jpg", alt: "A five-storey wooden pagoda rising above tiled rooftops and green trees", place: "Yasaka Pagoda, Kyoto", width: 2000, height: 1500 },
  { src: "/photos/shanghai-lujiazui.jpg", alt: "The Oriental Pearl Tower and the Lujiazui skyscrapers under a bright sky", place: "Lujiazui, Shanghai", width: 768, height: 1024 },
  { src: "/photos/santa-monica-pier.jpg", alt: "The Route 66 End of the Trail sign above a crowd on the pier", place: "Santa Monica Pier, Los Angeles", width: 1086, height: 724 },
  { src: "/photos/yosemite-half-dome.jpg", alt: "A lone figure silhouetted on a road, facing Half Dome between dark pines", place: "Half Dome, Yosemite", width: 2000, height: 1333 },
  { src: "/photos/hot-creek.jpg", alt: "A creek winding through a rocky valley below the Sierra Nevada", place: "Hot Creek, Eastern Sierra", width: 2576, height: 1717 },
  { src: "/photos/jewel-changi-rain-vortex.jpg", alt: "The Rain Vortex waterfall pouring through a glass dome into a terraced indoor forest, with a sky train crossing in front", place: "Jewel Changi Airport, Singapore", width: 1500, height: 1125 },
  { src: "/photos/perth-government-house.jpg", alt: "Government House, a red-brick building with slate-roofed turrets on a green lawn, under modern office towers", place: "Government House, Perth", width: 2000, height: 1500 },
];

// Standing weekly availability (availability.ts): fills every day not painted in the admin
// availability editor. Times are local Perth "HH:MM", `end` exclusive; uncovered time is available.
export type WeeklyBlock = { start: string; end: string; status: "available" | "limited" | "unavailable"; note?: string };
export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export type WeeklyAvailability = Record<(typeof WEEKDAYS)[number], WeeklyBlock[]>;

const NIGHT: WeeklyBlock = { start: "02:00", end: "08:00", status: "unavailable" };
const EVENING: WeeklyBlock = { start: "15:00", end: "23:00", status: "limited" };
export const weeklyAvailability: WeeklyAvailability = {
  monday: [NIGHT, EVENING],
  tuesday: [NIGHT],
  wednesday: [NIGHT],
  thursday: [NIGHT],
  friday: [NIGHT],
  saturday: [NIGHT],
  sunday: [NIGHT, EVENING],
};
