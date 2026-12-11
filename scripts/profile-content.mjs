/* Hand-written content of the GitHub profile README and its SVG tiles.
   scripts/build-profile.mjs renders assets/profile/*.svg and README.md from this file
   plus scripts/profile-data.json (live GitHub counts).
   Theme: Midnight Obsidian & Electric Amber. */

const SITE = "https://achmad-portfolio.vercel.app";
const GITHUB = "https://github.com/Achmad96";

const TOPICS = [
  {
    key: "vision",
    pal: "parchment",
    href: `${GITHUB}/DRIVER-DROWSINESS-DETECTION-YOLOV11`,
    title: "Computer vision & deep learning",
    q: "Can models perceive fast and accurately under real-world noise?",
    how: "PyTorch, Ultralytics YOLO, OpenCV, and synthetic data generation.",
  },
  {
    key: "rag",
    pal: "violet",
    href: `${GITHUB}/jimamet`,
    title: "Hybrid retrieval & NLP",
    q: "How do we ground model outputs in verified domain knowledge?",
    how: "Hybrid RAG (pgvector + TF-IDF), IndoBERT, and imbalanced-class modeling.",
  },
  {
    key: "systems",
    pal: "amber",
    href: `${GITHUB}/nongki`,
    title: "Production web & mobile",
    q: "How do backends and apps stay fast under contention and drops?",
    how: "Django ASGI, Spring Boot 3, Next.js, React Native, and atomic SQLite.",
  },
];

const LOOP = {
  head: "ML-TO-PROD LOOP",
  cycle: (k) => `CYCLE ${k}`,
  steps: ["Ingest", "Detect", "Retrieve", "Ship"],
  caps: [
    "Raw frames, telemetry, and user events stream in from web and mobile clients.",
    "YOLO and deep classifiers detect objects, fatigue, and anomalies in real time.",
    "Hybrid RAG blends pgvector embeddings with TF-IDF to retrieve grounded context.",
    "Django ASGI, Spring Boot, Next.js, and Expo deliver low-latency results to users.",
  ],
  legend: {
    ingest: "input stream",
    detect: "yolo / dl",
    rag: "hybrid rag",
    ship: "prod deploy",
    loop: "feedback",
  },
  note: "Illustration, not live telemetry",
  alt: "Illustration of an ML-to-production loop: data streams in, deep learning models detect signals, Hybrid RAG retrieves context, and web and mobile systems ship responses.",
};

const HIGHLIGHTS = [
  {
    key: "fraud",
    pal: "obsidian",
    icon: "shield",
    href: `${GITHUB}/anomaly-fraud-detection`,
    chip: "98% Accuracy · NVIDIA NeMo + Deep Classifier",
    q: "Synthetic transactional fraud generation paired with supervised deep anomaly detection.",
  },
  {
    key: "nutrition",
    pal: "emerald",
    icon: "pulse",
    href: "https://toddler-nutrition-analysis.streamlit.app/",
    chip: "Live App · Streamlit & WHO Standards",
    q: "Toddler nutrition & stunting analyzer benchmarking child growth against WHO curves.",
  },
];

export const content = {
  login: "Achmad96",
  github: GITHUB,
  site: SITE,
  articles: `${SITE}/articles`,
  linkedin: "https://www.linkedin.com/in/achmad-raihan-mamad",
  kaggle: "https://www.kaggle.com/achmadraihan96",
  leetcode: "https://leetcode.com/u/achmad-raihan/",
  mail: "mailto:work.achmadraihan@gmail.com",

  eyebrow: "Surabaya, ID · ML & Software Engineering",
  nameHead: "Achmad ",
  nameTail: "Raihan",
  lead: [
    "I build deep learning & computer vision models,",
    "and the web and mobile systems that ship them.",
  ],
  bannerAlt: `Achmad Raihan. I build deep learning and computer vision models, and the web and mobile systems that ship them. ${LOOP.alt}`,

  bio: "Machine Learning & Software Engineer in Surabaya, Indonesia, studying Information Systems at UIN Sunan Ampel Surabaya (GPA 3.86/4.00). I work on deep learning, computer vision, and the web and mobile systems that run them reliably in production—from real-time YOLO inference and Hybrid RAG to transactional backends and offline-first mobile apps.",

  loop: LOOP,
  fig: {
    frame: "FRAME",
    score: "0.98",
    dense: "pgvector",
    sparse: "TF-IDF",
    ranked: "top-k",
    api: "API",
    ok: "200 OK",
  },

  buttons: [
    { key: "portfolio", label: "Portfolio", pal: "amber", href: SITE },
    { key: "linkedin", label: "LinkedIn", pal: "violet", href: "https://www.linkedin.com/in/achmad-raihan-mamad" },
    { key: "articles", label: "Articles", pal: "parchment", href: `${SITE}/articles` },
    { key: "kaggle", label: "Kaggle", pal: "emerald", href: "https://www.kaggle.com/achmadraihan96" },
    { key: "leetcode", label: "LeetCode", pal: "obsidian", href: "https://leetcode.com/u/achmad-raihan/" },
    { key: "mail", label: "Email", pal: "coral", href: "mailto:work.achmadraihan@gmail.com" },
  ],

  headings: {
    focus: "Engineering Focus",
    projects: "Selected Projects",
    stack: "Engineering Stack",
    activity: "Activity",
  },
  question: "How do machine learning models become reliable software in people's hands?",

  topics: TOPICS,
  highlights: HIGHLIGHTS,

  /* Eight featured repositories. `weight` controls visual area & ramp intensity in the treemap;
     live stars, forks, and primary language are refreshed daily from the GitHub API. */
  own: [
    {
      name: "jimamet",
      icon: "layers",
      weight: 100,
      tags: ["YOLO", "Hybrid RAG", "Django ASGI", "Next.js", "Expo"],
      desc: "Multimodal nutrition platform pairing real-time Ultralytics YOLO food detection with Hybrid RAG (pgvector + TF-IDF).",
      bigDesc: "Multimodal nutrition platform pairing real-time Ultralytics YOLO food detection with Hybrid RAG (pgvector + TF-IDF) across Django ASGI, Next.js, and Expo.",
    },
    {
      name: "nongki",
      icon: "server",
      weight: 56,
      tags: ["Spring Boot 3", "Java 17", "React 19", "MySQL 8"],
      desc: "Workspace reservation system with PESSIMISTIC_WRITE row locks, Idempotency-Key guards, and RS256 JWT.",
    },
    {
      name: "AeroStride",
      icon: "mobile",
      weight: 48,
      tags: ["React Native", "SQLite", "Android"],
      desc: "Offline-first GPS tracker with Android foreground services and 5-second atomic SQLite crash recovery.",
    },
    {
      name: "DRIVER-DROWSINESS-DETECTION-YOLOV11",
      displayName: "drowsiness-yolov11",
      icon: "eye",
      weight: 30,
      tags: ["YOLOv11", "OpenCV"],
      desc: "Real-time fatigue, eye-closure, and yawning detection.",
    },
    {
      name: "anomaly-fraud-detection",
      icon: "shield",
      weight: 28,
      tags: ["PyTorch", "98% Acc"],
      desc: "Supervised deep anomaly classifier for fraud detection.",
    },
    {
      name: "synthetic-fraud-detection-dataset",
      displayName: "synthetic-fraud-data",
      icon: "spark",
      weight: 26,
      tags: ["NeMo", "Tabular"],
      desc: "Synthetic transactional fraud generator via NVIDIA NeMo.",
    },
    {
      name: "industrial_animation_movie_analysis",
      displayName: "indobert-sentiment",
      icon: "brain",
      weight: 24,
      tags: ["IndoBERT", "SMOTE"],
      desc: "Indonesian sentiment analysis with IndoBERT + SMOTE.",
    },
    {
      name: "geotera",
      icon: "compass",
      weight: 22,
      tags: ["Expo", "Django"],
      desc: "On-demand waste dispatch with live Socket.IO tracking.",
    },
  ],

  /* Custom SVG Engineering Stack Bento (2 large tiles + 3 compact tiles). */
  stack: [
    {
      key: "ml",
      title: "AI, ML & Vision",
      icon: "brain",
      weight: 56,
      summary: "End-to-end modeling from synthetic tabular data and fine-tuned transformers to real-time edge vision.",
      items: ["PyTorch", "TensorFlow", "Ultralytics YOLO", "OpenCV", "scikit-learn", "IndoBERT", "pgvector", "NeMo"],
    },
    {
      key: "backend",
      title: "Backend & Data",
      icon: "server",
      weight: 50,
      summary: "Concurrency-safe APIs, async inference workers, relational modeling, and low-latency caching.",
      items: ["Django ASGI", "Spring Boot 3", "Node.js", "Express", "NestJS", "PostgreSQL", "MySQL", "Redis", "SQLite"],
    },
    {
      key: "frontend",
      title: "Web & Mobile",
      icon: "mobile",
      weight: 36,
      summary: "Type-safe web interfaces and offline-first native mobile apps.",
      items: ["Next.js", "React 19", "React Native", "Expo", "Tailwind CSS", "Vite"],
    },
    {
      key: "languages",
      title: "Languages",
      icon: "code",
      weight: 34,
      summary: "Systems, ML scripting, enterprise backends, and editor config.",
      items: ["Python", "TypeScript", "JavaScript", "Java", "Kotlin", "C++", "PHP", "Lua"],
    },
    {
      key: "tooling",
      title: "Infra & Tooling",
      icon: "terminal",
      weight: 30,
      summary: "Containerized builds, schema migrations, and fast local workflows.",
      items: ["Docker", "Supabase", "Prisma", "Maven", "Vercel", "Neovim", "Git"],
    },
  ],

  footer: (asOf, publicRepos) =>
    `Public repositories (${publicRepos} total). Numbers as of ${asOf}, refreshed daily via GitHub Actions.`,
};

export default content;
