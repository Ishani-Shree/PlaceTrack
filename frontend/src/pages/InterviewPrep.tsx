import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search, Bookmark, BookmarkCheck, ChevronDown, ChevronUp,
  AlertTriangle, RefreshCw, Brain, Code2, Calculator, Users2,
  Sparkles, CheckCircle2, Trophy
} from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = 'HR Questions' | 'Technical' | 'Coding' | 'Aptitude';
type Difficulty = 'Easy' | 'Medium' | 'Hard' | null;

interface Question {
  id: string;
  question: string;
  answer: string;
  difficulty?: Difficulty;
  tags?: string[];
}

interface CompanyData {
  hr: Question[];
  technical: Question[];
  coding: Question[];
  aptitude: Question[];
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const HR_COMMON: Question[] = [
  {
    id: 'hr-1',
    question: 'Tell me about yourself.',
    answer:
      'Structure your answer using the Present–Past–Future formula. Start with your current role or academic standing, briefly cover relevant past experience or projects, then pivot to why this company excites you and where you want to grow. Keep it to 90 seconds. Example: "I\'m a final-year Computer Science student at XYZ University where I\'ve specialised in full-stack web development. Last summer I interned at a SaaS startup where I cut API response times by 40% through query optimisation. I\'m drawn to [Company] because of your reputation for engineering excellence, and I\'m eager to bring that mindset to a larger product surface."',
    difficulty: null,
  },
  {
    id: 'hr-2',
    question: 'Why do you want to join this company?',
    answer:
      'Research deeply before answering. Mention specific products, engineering blogs, open-source contributions, or cultural values you admire. Avoid generic praise. Show alignment between the company\'s goals and your own growth trajectory. Example: "I\'ve been following your work on [specific initiative]. The engineering blog post on how your team tackled distributed tracing at scale is exactly the kind of problem space I want to grow in. Your culture of ownership and iterative shipping matches how I like to work."',
    difficulty: null,
  },
  {
    id: 'hr-3',
    question: 'Where do you see yourself in five years?',
    answer:
      'Be honest but align your ambition with the company\'s growth path. For product companies: express desire to grow technically, take on system design ownership, and eventually mentor juniors. For service companies: mention domain expertise, client leadership, and certification goals. Avoid saying "in your position" — it reads as threat. Focus on impact: "I want to be the person colleagues come to for distributed systems questions, and to have shipped products used by millions."',
    difficulty: null,
  },
  {
    id: 'hr-4',
    question: 'Describe a challenge you overcame.',
    answer:
      'Use the STAR method — Situation, Task, Action, Result. Pick a real example with a measurable outcome. "During my final-year project our team lost a core backend developer two weeks before the demo. (S/T) I stepped up, mapped the unfinished APIs, divided them among the remaining team by capability, and set up daily 15-min standups to unblock anyone. (A) We shipped on time and the professor called our system "production-ready". (R)" Always quantify results where possible.',
    difficulty: null,
  },
  {
    id: 'hr-5',
    question: 'What are your greatest strengths and weaknesses?',
    answer:
      'For strengths, pick one or two that are directly relevant to the role and back them with evidence: "My strongest trait is systematic debugging — I once traced a memory leak to a single unclosed socket in a 40k-line codebase." For weaknesses, choose a real one but show active mitigation: "I used to underestimate documentation. I now block 20 minutes at the end of every sprint to write decision logs. It\'s made code reviews 30% faster on my team."',
    difficulty: null,
  },
  {
    id: 'hr-6',
    question: 'How do you handle pressure and tight deadlines?',
    answer:
      'Show a concrete process: "I start by triaging — what must ship versus what can wait. I break the deadline into daily milestones, communicate blockers early rather than at the last hour, and keep a clear head by protecting sleep and short breaks. During my college hackathon we had 24 hours to build a working ML pipeline. I allocated tasks by strength, timeboxed each feature to 3 hours, and cut scope ruthlessly to hit a working demo."',
    difficulty: null,
  },
  {
    id: 'hr-7',
    question: 'Why should we hire you over other candidates?',
    answer:
      'Do not bash competitors. Instead, articulate your unique combination: "I bring both strong CS fundamentals and practical product intuition from shipping a side project with 2 000 real users. I\'m one of the few candidates who can sit comfortably in a system design conversation and also write clean, readable UI code. Most importantly, I learn fast — I went from zero React knowledge to a production component library in six weeks." Confidence without arrogance.',
    difficulty: null,
  },
  {
    id: 'hr-8',
    question: 'Do you prefer working independently or in a team?',
    answer:
      'Avoid picking one — good engineers thrive in both contexts. Explain your self-awareness: "I genuinely enjoy both. Deep focus work — designing an algorithm, writing tests, reviewing architecture — benefits from solo time. But the best solutions I\'ve been part of came from collaborative design reviews where someone challenged my initial instinct. I\'m comfortable leading, facilitating, and following depending on what the task needs."',
    difficulty: null,
  },
];

const TECHNICAL_COMMON: Question[] = [
  {
    id: 'tech-1',
    question: 'Explain the four pillars of Object-Oriented Programming.',
    answer:
      'Encapsulation: bundling data and methods that operate on that data inside a class, hiding internal state and requiring all interaction through well-defined interfaces. Abstraction: exposing only essential features and hiding implementation details (e.g., a Car class exposes drive() without revealing fuel injection mechanics). Inheritance: a child class acquires the properties and behaviours of a parent class, enabling code reuse and hierarchical relationships. Polymorphism: the same interface can represent different underlying forms — method overloading (compile-time) and method overriding (run-time). Example: a Shape base class with a draw() method overridden by Circle and Rectangle subclasses.',
    difficulty: null,
  },
  {
    id: 'tech-2',
    question: 'What is a REST API and what are its key constraints?',
    answer:
      'REST (Representational State Transfer) is an architectural style for distributed hypermedia systems. Six constraints: 1) Client–Server separation — UI concerns decouple from data storage. 2) Statelessness — each request contains all information needed; no session state on server. 3) Cacheability — responses must declare whether they are cacheable. 4) Uniform Interface — resources identified by URIs, manipulated through representations, self-descriptive messages, HATEOAS. 5) Layered System — client cannot tell if it\'s talking to end server or intermediary. 6) Code on Demand (optional) — server can extend client functionality via scripts. HTTP methods map to CRUD: GET (read), POST (create), PUT/PATCH (update), DELETE (remove).',
    difficulty: null,
  },
  {
    id: 'tech-3',
    question: 'Difference between SQL and NoSQL databases.',
    answer:
      'SQL databases are relational, schema-enforced, ACID-compliant, and use structured query language. Best for complex joins, transactions, and well-defined schemas (e.g., PostgreSQL, MySQL). NoSQL covers document (MongoDB), key-value (Redis), column-family (Cassandra), and graph (Neo4j) stores. They offer flexible schemas, horizontal scaling, and eventual consistency. Choose SQL when data relationships are complex and consistency is critical. Choose NoSQL when you need massive write throughput, flexible schemas, or geographically distributed data. CAP theorem: you can guarantee only two of Consistency, Availability, Partition tolerance simultaneously.',
    difficulty: null,
  },
  {
    id: 'tech-4',
    question: 'Explain the SOLID principles.',
    answer:
      'S — Single Responsibility: a class should have only one reason to change. O — Open/Closed: open for extension, closed for modification (use abstractions). L — Liskov Substitution: subclasses must be substitutable for their base class without altering correctness. I — Interface Segregation: no client should be forced to depend on methods it does not use; prefer many specific interfaces over one fat interface. D — Dependency Inversion: high-level modules should not depend on low-level modules; both should depend on abstractions. Collectively they reduce coupling, improve testability, and make code easier to extend.',
    difficulty: null,
  },
  {
    id: 'tech-5',
    question: 'What is time complexity and Big-O notation?',
    answer:
      'Time complexity measures how an algorithm\'s running time grows relative to input size n. Big-O describes the worst-case upper bound. Common classes: O(1) constant — array index access. O(log n) logarithmic — binary search. O(n) linear — simple array traversal. O(n log n) — merge sort, heap sort. O(n²) quadratic — nested loops, bubble sort. O(2ⁿ) exponential — recursive Fibonacci. To determine complexity: count dominant operations, drop constants and lower-order terms, identify how many times loops execute. Space complexity follows the same notation but measures memory usage.',
    difficulty: null,
  },
  {
    id: 'tech-6',
    question: 'What is the difference between process and thread?',
    answer:
      'A process is an independent program in execution with its own memory address space, file handles, and system resources. Processes are isolated; one crashing rarely affects others. A thread is a unit of execution within a process; threads share the same address space and resources. Context switching between threads is cheaper than between processes. Use multiple processes for isolation and fault tolerance (microservices). Use multiple threads for shared-memory concurrency (web server handling requests). Challenges with threads: race conditions, deadlocks, priority inversion — managed with mutexes, semaphores, and atomic operations.',
    difficulty: null,
  },
  {
    id: 'tech-7',
    question: 'Explain HTTP vs HTTPS and how TLS works.',
    answer:
      'HTTP transmits data as plaintext; HTTPS adds TLS (Transport Layer Security) encryption. TLS handshake: 1) Client sends supported cipher suites and TLS version. 2) Server responds with its certificate (containing its public key). 3) Client verifies certificate against trusted Certificate Authorities. 4) Key exchange (RSA or ECDH) establishes a shared session key. 5) All subsequent data is symmetrically encrypted. This provides confidentiality (data cannot be read), integrity (data cannot be tampered without detection), and authentication (server identity verified). Always use HTTPS in production — HTTP/2 and HTTP/3 also require TLS.',
    difficulty: null,
  },
];

const CODING_COMMON: Question[] = [
  {
    id: 'code-1',
    question: 'Two Sum',
    answer:
      'Given an array of integers and a target, return indices of the two numbers that add up to the target.\n\nApproach: Use a hash map for O(n) time.\n\n```python\ndef twoSum(nums, target):\n    seen = {}  # value -> index\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in seen:\n            return [seen[complement], i]\n        seen[num] = i\n    return []\n```\n\nTime: O(n) — single pass. Space: O(n) — hash map stores up to n elements. Key insight: for each element, check if its complement already exists in the map rather than using a nested loop (which would be O(n²)).',
    difficulty: 'Easy',
  },
  {
    id: 'code-2',
    question: 'Reverse a Linked List',
    answer:
      'Reverse a singly linked list in-place.\n\nIterative approach (O(n) time, O(1) space):\n\n```python\ndef reverseList(head):\n    prev = None\n    curr = head\n    while curr:\n        next_node = curr.next  # save next\n        curr.next = prev       # reverse pointer\n        prev = curr            # move prev forward\n        curr = next_node       # move curr forward\n    return prev  # prev is new head\n```\n\nRecursive approach (O(n) time, O(n) stack space):\n```python\ndef reverseList(head):\n    if not head or not head.next:\n        return head\n    new_head = reverseList(head.next)\n    head.next.next = head\n    head.next = None\n    return new_head\n```\n\nPrefer iterative for large lists to avoid stack overflow.',
    difficulty: 'Easy',
  },
  {
    id: 'code-3',
    question: 'LRU Cache',
    answer:
      'Design a data structure that follows Least Recently Used cache eviction with O(1) get and put.\n\nApproach: Combine a doubly linked list (maintains order) with a hash map (O(1) lookup).\n\n```python\nfrom collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity):\n        self.cap = capacity\n        self.cache = OrderedDict()\n\n    def get(self, key):\n        if key not in self.cache:\n            return -1\n        self.cache.move_to_end(key)  # mark as recently used\n        return self.cache[key]\n\n    def put(self, key, value):\n        if key in self.cache:\n            self.cache.move_to_end(key)\n        self.cache[key] = value\n        if len(self.cache) > self.cap:\n            self.cache.popitem(last=False)  # evict LRU\n```\n\nTime: O(1) for both. Space: O(capacity). Key insight: OrderedDict maintains insertion order and supports O(1) move_to_end.',
    difficulty: 'Medium',
  },
  {
    id: 'code-4',
    question: 'Longest Substring Without Repeating Characters',
    answer:
      'Find the length of the longest substring without repeating characters.\n\nApproach: Sliding window with a hash set.\n\n```python\ndef lengthOfLongestSubstring(s):\n    char_set = set()\n    left = 0\n    max_len = 0\n\n    for right in range(len(s)):\n        while s[right] in char_set:\n            char_set.remove(s[left])\n            left += 1\n        char_set.add(s[right])\n        max_len = max(max_len, right - left + 1)\n\n    return max_len\n```\n\nTime: O(n) — each character added and removed at most once. Space: O(min(m,n)) where m is charset size. Example: "abcabcbb" → 3 ("abc"). Common follow-up: extend to return the actual substring.',
    difficulty: 'Medium',
  },
  {
    id: 'code-5',
    question: 'Median of Two Sorted Arrays',
    answer:
      'Find the median of two sorted arrays in O(log(m+n)) time.\n\nApproach: Binary search on the smaller array\'s partition.\n\n```python\ndef findMedianSortedArrays(nums1, nums2):\n    if len(nums1) > len(nums2):\n        nums1, nums2 = nums2, nums1\n    m, n = len(nums1), len(nums2)\n    lo, hi = 0, m\n\n    while lo <= hi:\n        i = (lo + hi) // 2  # partition nums1\n        j = (m + n + 1) // 2 - i  # partition nums2\n        maxL1 = float(\'-inf\') if i == 0 else nums1[i-1]\n        minR1 = float(\'inf\') if i == m else nums1[i]\n        maxL2 = float(\'-inf\') if j == 0 else nums2[j-1]\n        minR2 = float(\'inf\') if j == n else nums2[j]\n\n        if maxL1 <= minR2 and maxL2 <= minR1:\n            if (m + n) % 2 == 1:\n                return max(maxL1, maxL2)\n            return (max(maxL1, maxL2) + min(minR1, minR2)) / 2\n        elif maxL1 > minR2:\n            hi = i - 1\n        else:\n            lo = i + 1\n```\n\nTime: O(log(min(m,n))). Hardest part: understanding what "correct partition" means — left halves combined must be ≤ all right halves.',
    difficulty: 'Hard',
  },
  {
    id: 'code-6',
    question: 'Valid Parentheses',
    answer:
      'Given a string of brackets, determine if it is valid — every open bracket must be closed by the same type in correct order.\n\nApproach: Stack.\n\n```python\ndef isValid(s):\n    stack = []\n    mapping = {\')\': \'(\', \'}\': \'{\', \']\': \'[\'}\n\n    for char in s:\n        if char in mapping:\n            top = stack.pop() if stack else \'#\'\n            if mapping[char] != top:\n                return False\n        else:\n            stack.append(char)\n\n    return not stack  # stack must be empty\n```\n\nTime: O(n). Space: O(n). Edge cases: empty string (valid), only closing brackets, mismatched types. Classic stack application — whenever you need to match the most recent open element.',
    difficulty: 'Easy',
  },
  {
    id: 'code-7',
    question: 'Binary Tree Level Order Traversal',
    answer:
      'Return node values level by level (BFS).\n\nApproach: Queue-based BFS.\n\n```python\nfrom collections import deque\n\ndef levelOrder(root):\n    if not root:\n        return []\n    result = []\n    queue = deque([root])\n\n    while queue:\n        level_size = len(queue)\n        level = []\n        for _ in range(level_size):\n            node = queue.popleft()\n            level.append(node.val)\n            if node.left:\n                queue.append(node.left)\n            if node.right:\n                queue.append(node.right)\n        result.append(level)\n\n    return result\n```\n\nTime: O(n). Space: O(w) where w is max width. Key insight: snapshot queue size at start of each level to process exactly one level per iteration.',
    difficulty: 'Medium',
  },
];

const APTITUDE_COMMON: Question[] = [
  {
    id: 'apt-1',
    question: 'Profit & Loss — A shopkeeper buys goods for ₹800 and sells at 25% profit. Find selling price.',
    answer:
      'Formula: Selling Price = Cost Price × (1 + Profit%/100)\nSP = 800 × (1 + 25/100) = 800 × 1.25 = ₹1000\n\nKey formulas to memorise:\n• Profit% = (Profit / CP) × 100\n• Loss% = (Loss / CP) × 100\n• Profit = SP − CP\n• SP = CP × (100 + P%) / 100\n• CP = SP × 100 / (100 + P%)\n\nDiscount problems: SP after discount = Marked Price × (1 − Discount%/100). Watch out for successive discounts — they are not additive.',
    difficulty: null,
  },
  {
    id: 'apt-2',
    question: 'Time & Work — A can finish a job in 12 days, B in 18 days. Working together, how long?',
    answer:
      'Use the work-rate method: convert to per-day rates.\n\nA\'s rate = 1/12 work/day\nB\'s rate = 1/18 work/day\nCombined = 1/12 + 1/18 = 3/36 + 2/36 = 5/36 work/day\nDays = 36/5 = 7.2 days\n\nGeneral formula: Time together = (a × b) / (a + b)\n= (12 × 18) / (12 + 18) = 216/30 = 7.2 days ✓\n\nFor pipes and cisterns: filling pipes add to rate, emptying pipes subtract. For "A is twice as efficient as B": ratio of their times is 1:2.',
    difficulty: null,
  },
  {
    id: 'apt-3',
    question: 'Number Series — Find the next term: 2, 6, 12, 20, 30, ?',
    answer:
      'Look at differences: 6−2=4, 12−6=6, 20−12=8, 30−20=10. Differences are increasing by 2 (arithmetic progression of differences). Next difference = 12. Answer: 30 + 12 = 42.\n\nThis series is n(n+1): 1×2=2, 2×3=6, 3×4=12, 4×5=20, 5×6=30, 6×7=42.\n\nStrategies for series: (1) Check first-order differences. (2) If not uniform, check second-order differences. (3) Check for alternating series (even/odd terms form separate series). (4) Check for ratio patterns (geometric). (5) Check for prime/square/cube numbers.',
    difficulty: null,
  },
  {
    id: 'apt-4',
    question: 'Logical Reasoning — All roses are flowers. Some flowers fade quickly. Can we conclude: Some roses fade quickly?',
    answer:
      'No — this conclusion does NOT follow.\n\nVenn diagram reasoning: Roses ⊂ Flowers. "Some flowers fade quickly" creates a subset of Flowers that fades. That subset may or may not overlap with Roses.\n\nCounterexample: The flowers that fade quickly could be only tulips. Roses (also flowers) might not fade quickly at all.\n\nIn syllogism: "Some A are B" + "All C are A" does NOT guarantee "Some C are B."\n\nFor exam: draw Venn diagrams. A statement is only valid if it is true in ALL possible Venn configurations, not just some.',
    difficulty: null,
  },
  {
    id: 'apt-5',
    question: 'Speed, Distance & Time — Two trains 300 km apart approach each other at 60 km/h and 90 km/h. When do they meet?',
    answer:
      'Relative speed when moving towards each other = 60 + 90 = 150 km/h\nTime to meet = Distance / Relative Speed = 300 / 150 = 2 hours\n\nKey formulas:\n• Time = Distance / Speed\n• When moving same direction: relative speed = |s₁ − s₂|\n• When moving opposite direction: relative speed = s₁ + s₂\n• Average speed for equal distances = 2ab / (a+b)\n\nUnit conversions: 1 km/h = 5/18 m/s. Multiply km/h by 5/18 to get m/s. Multiply m/s by 18/5 to get km/h.',
    difficulty: null,
  },
  {
    id: 'apt-6',
    question: 'Percentage — A price increases 20% then decreases 20%. What is the net change?',
    answer:
      'Common trap — the answer is NOT 0.\n\nLet original price = 100\nAfter 20% increase: 100 × 1.20 = 120\nAfter 20% decrease: 120 × 0.80 = 96\n\nNet change = 96 − 100 = −4 → net decrease of 4%\n\nFormula for successive percentage changes:\nNet% = x + y + (xy/100) where x and y are the changes\n= 20 + (−20) + (20 × −20)/100 = 0 − 4 = −4%\n\nThis formula works for any two successive changes. For three changes, apply the formula iteratively.',
    difficulty: null,
  },
  {
    id: 'apt-7',
    question: 'Probability — A bag has 4 red and 6 blue balls. What is the probability of drawing 2 red balls?',
    answer:
      'P(both red) = C(4,2) / C(10,2)\n\nC(4,2) = 4! / (2! × 2!) = 6 (ways to choose 2 red from 4)\nC(10,2) = 10! / (2! × 8!) = 45 (ways to choose any 2 from 10)\n\nP = 6/45 = 2/15 ≈ 0.133\n\nIf drawing WITH replacement: P = (4/10) × (4/10) = 16/100 = 4/25\n\nKey distinction: without replacement (combinatorics) vs with replacement (independent events). In interviews always ask which scenario applies.',
    difficulty: null,
  },
];

// Build per-company data with company-specific HR tweaks
const buildCompanyData = (companyName: string): CompanyData => {
  const hrOverride = HR_COMMON.map((q) => ({
    ...q,
    question: q.question.replace('this company', companyName),
    answer: q.answer.replace('[Company]', companyName),
  }));

  return {
    hr: hrOverride,
    technical: TECHNICAL_COMMON,
    coding: CODING_COMMON,
    aptitude: APTITUDE_COMMON,
  };
};

const COMPANIES = [
  'All',
  'Google',
  'Amazon',
  'Microsoft',
  'TCS',
  'Infosys',
  'Wipro',
  'Accenture',
  'Goldman Sachs',
  'Deloitte',
] as const;

type CompanyName = (typeof COMPANIES)[number];

const CATEGORIES: { label: Category; icon: React.ReactNode }[] = [
  { label: 'HR Questions', icon: <Users2 size={15} /> },
  { label: 'Technical', icon: <Brain size={15} /> },
  { label: 'Coding', icon: <Code2 size={15} /> },
  { label: 'Aptitude', icon: <Calculator size={15} /> },
];

const CATEGORY_KEY_MAP: Record<Category, keyof CompanyData> = {
  'HR Questions': 'hr',
  Technical: 'technical',
  Coding: 'coding',
  Aptitude: 'aptitude',
};

const DIFFICULTY_BADGE: Record<NonNullable<Difficulty>, { variant: 'success' | 'warning' | 'error'; label: string }> = {
  Easy: { variant: 'success', label: 'Easy' },
  Medium: { variant: 'warning', label: 'Medium' },
  Hard: { variant: 'error', label: 'Hard' },
};

const COMPANY_COLORS: Record<string, string> = {
  Google: 'from-blue-500 to-red-500',
  Amazon: 'from-orange-500 to-amber-400',
  Microsoft: 'from-blue-600 to-cyan-500',
  TCS: 'from-blue-700 to-blue-500',
  Infosys: 'from-blue-800 to-teal-600',
  Wipro: 'from-teal-600 to-green-500',
  Accenture: 'from-purple-600 to-violet-500',
  'Goldman Sachs': 'from-blue-900 to-blue-700',
  Deloitte: 'from-green-700 to-teal-600',
  All: 'from-blue-600 to-teal-600',
};

const LS_KEY = 'pms_interview_bookmarks';
const LS_REVIEWED_KEY = 'pms_interview_reviewed';

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ─── Main Component ───────────────────────────────────────────────────────────

const InterviewPrep: React.FC = () => {
  const { user } = useAuth();

  const [selectedCompany, setSelectedCompany] = useState<CompanyName>('All');
  const [selectedCategory, setSelectedCategory] = useState<Category>('HR Questions');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [bookmarked, setBookmarked] = useState<Set<string>>(new Set());
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  const [mockModalOpen, setMockModalOpen] = useState(false);
  const [loading] = useState(false);
  const [error] = useState('');

  // Load persisted state
  useEffect(() => {
    try {
      const bm = localStorage.getItem(LS_KEY);
      if (bm) setBookmarked(new Set(JSON.parse(bm)));
      const rv = localStorage.getItem(LS_REVIEWED_KEY);
      if (rv) setReviewed(new Set(JSON.parse(rv)));
    } catch {}
  }, []);

  // Persist bookmarks
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify([...bookmarked]));
  }, [bookmarked]);

  // Persist reviewed
  useEffect(() => {
    localStorage.setItem(LS_REVIEWED_KEY, JSON.stringify([...reviewed]));
  }, [reviewed]);

  // Compute questions for current view
  const currentQuestions = useMemo(() => {
    const catKey = CATEGORY_KEY_MAP[selectedCategory];

    if (selectedCompany === 'All') {
      // Aggregate all companies' questions, deduplicate by id
      const seen = new Set<string>();
      const all: Question[] = [];
      COMPANIES.filter((c) => c !== 'All').forEach((company) => {
        const data = buildCompanyData(company);
        data[catKey].forEach((q) => {
          if (!seen.has(q.id)) {
            seen.add(q.id);
            all.push(q);
          }
        });
      });
      return all;
    }

    const data = buildCompanyData(selectedCompany);
    return data[catKey];
  }, [selectedCompany, selectedCategory]);

  // Apply search filter
  const filteredQuestions = useMemo(() => {
    if (!searchQuery.trim()) return currentQuestions;
    const q = searchQuery.toLowerCase();
    return currentQuestions.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
    );
  }, [currentQuestions, searchQuery]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
        // Mark as reviewed when opened
        setReviewed((r) => {
          const nr = new Set(r);
          nr.add(id);
          return nr;
        });
      }
      return next;
    });
  }, []);

  const toggleBookmark = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const reviewedCount = useMemo(
    () => filteredQuestions.filter((q) => reviewed.has(q.id)).length,
    [filteredQuestions, reviewed]
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p>Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
        <p className="text-red-600 font-medium mb-4">{error}</p>
        <Button variant="outline" icon={<RefreshCw size={15} />} onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* ── Page Header ── */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* Initials avatar */}
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
          >
            {user ? getInitials(user.name) : 'IP'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Interview Prep</h1>
            <p className="text-sm text-gray-500">Company-wise questions, model answers, and coding problems</p>
          </div>
        </div>

        <Button
          variant="primary"
          icon={<Sparkles size={15} />}
          onClick={() => setMockModalOpen(true)}
        >
          Mock Interview
        </Button>
      </div>

      {/* ── Search bar ── */}
      <div className="relative mb-6">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search questions or answers…"
          className="input pl-9 w-full text-sm"
        />
      </div>

      {/* ── Company selector ── */}
      <div className="mb-6">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company</p>
        <div className="flex flex-wrap gap-2">
          {COMPANIES.map((company) => {
            const isActive = selectedCompany === company;
            const gradClass = COMPANY_COLORS[company] ?? 'from-blue-600 to-teal-600';
            return (
              <button
                key={company}
                onClick={() => setSelectedCompany(company)}
                className={`
                  inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium
                  border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1
                  ${isActive
                    ? `border-transparent text-white shadow-sm bg-gradient-to-r ${gradClass}`
                    : 'bg-white border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-700'}
                `}
              >
                {company}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Category tabs ── */}
      <div className="mb-6 flex gap-1 bg-gray-100 p-1 rounded-xl w-fit max-w-full overflow-x-auto">
        {CATEGORIES.map(({ label, icon }) => {
          const isActive = selectedCategory === label;
          return (
            <button
              key={label}
              onClick={() => setSelectedCategory(label)}
              className={`
                inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium
                transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-400
                whitespace-nowrap
                ${isActive
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'}
              `}
            >
              {icon}
              {label}
            </button>
          );
        })}
      </div>

      {/* ── Progress indicator ── */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <CheckCircle2 size={15} className="text-green-500" />
          <span>
            <span className="font-semibold text-gray-700">{reviewedCount}</span> of{' '}
            <span className="font-semibold text-gray-700">{filteredQuestions.length}</span> questions reviewed
          </span>
        </div>
        {bookmarked.size > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-amber-600">
            <Bookmark size={13} className="fill-amber-500" />
            <span>{bookmarked.size} bookmarked</span>
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="mb-6 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-teal-500 rounded-full transition-all duration-500"
          style={{
            width: filteredQuestions.length
              ? `${(reviewedCount / filteredQuestions.length) * 100}%`
              : '0%',
          }}
        />
      </div>

      {/* ── Accordion Q&A list ── */}
      {filteredQuestions.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-center justify-center py-16 text-center">
            <Search size={32} className="text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No questions match your search.</p>
            <p className="text-sm text-gray-400 mt-1">Try a different keyword or clear the search field.</p>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredQuestions.map((item, idx) => {
            const isOpen = expandedIds.has(item.id);
            const isBookmarked = bookmarked.has(item.id);
            const isReviewed = reviewed.has(item.id);

            return (
              <Card key={item.id} className="rounded-2xl border border-gray-200 shadow-sm overflow-visible" hover={false}>
                {/* Accordion header */}
                <button
                  onClick={() => toggleExpand(item.id)}
                  className="w-full flex items-start gap-3 px-5 py-4 text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-400 rounded-2xl"
                  aria-expanded={isOpen}
                >
                  {/* Index */}
                  <span className="shrink-0 mt-0.5 w-6 h-6 flex items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500 font-variant-numeric tabular-nums">
                    {idx + 1}
                  </span>

                  {/* Question text */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${isReviewed ? 'text-gray-600' : 'text-gray-900'}`}>
                      {item.question}
                    </p>
                    {/* Tags row */}
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      {item.difficulty && (
                        <Badge variant={DIFFICULTY_BADGE[item.difficulty].variant} size="sm">
                          {DIFFICULTY_BADGE[item.difficulty].label}
                        </Badge>
                      )}
                      {isReviewed && (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                          <CheckCircle2 size={11} />
                          Reviewed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    {/* Bookmark */}
                    <button
                      onClick={(e) => toggleBookmark(item.id, e)}
                      className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-amber-500"
                      aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck size={15} className="text-amber-500" />
                      ) : (
                        <Bookmark size={15} />
                      )}
                    </button>

                    {/* Expand toggle */}
                    {isOpen ? (
                      <ChevronUp size={16} className="text-gray-400" />
                    ) : (
                      <ChevronDown size={16} className="text-gray-400" />
                    )}
                  </div>
                </button>

                {/* Accordion body */}
                {isOpen && (
                  <div className="px-5 pb-5 pt-0">
                    <div className="ml-9 border-t border-gray-100 pt-4">
                      <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-2">
                        Model Answer
                      </p>
                      <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-mono bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
                        {item.answer}
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Completion banner ── */}
      {filteredQuestions.length > 0 && reviewedCount === filteredQuestions.length && (
        <div className="mt-8 flex items-center gap-3 bg-green-50 border border-green-200 rounded-2xl px-5 py-4">
          <Trophy size={20} className="text-green-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-800">All questions reviewed!</p>
            <p className="text-xs text-green-600 mt-0.5">
              Great work. Try another company or category, or start a Mock Interview.
            </p>
          </div>
          <button
            className="ml-auto text-sm font-medium text-green-700 underline hover:no-underline"
            onClick={() => setMockModalOpen(true)}
          >
            Start Mock
          </button>
        </div>
      )}

      {/* ── Mock Interview Modal ── */}
      <Modal
        open={mockModalOpen}
        onClose={() => setMockModalOpen(false)}
        title="Mock Interview"
        size="md"
      >
        <div className="px-6 py-8 flex flex-col items-center text-center">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
            style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
          >
            <Sparkles size={28} className="text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Coming Soon</h3>
          <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
            Mock interviews powered by AI are on the way. You will be able to answer questions in real-time and receive
            instant feedback on your responses, tone, and structure.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full max-w-xs">
            <Button variant="primary" fullWidth onClick={() => setMockModalOpen(false)}>
              Got it
            </Button>
            <Button variant="outline" fullWidth onClick={() => setMockModalOpen(false)}>
              Dismiss
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InterviewPrep;
