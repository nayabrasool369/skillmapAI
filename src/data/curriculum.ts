import type { CodingChallenge, SkillWorld } from '../types/skillmap.ts';

export const SKILL_WORLDS: SkillWorld[] = [
  {
    id: 'algorithms',
    name: 'Algorithmic Logic',
    tagline: 'Efficiency, invariants, and structured problem solving',
    description:
      'Build intuition for search bounds, sliding windows, recursion trees, and hash indexing through interactive visual simulations.',
    imagePath: '/src/assets/images/world_algorithms_1797594316009.jpg',
    accentHex: '#3978F6',
    estimatedHours: 8,
    nodes: [
      {
        id: 'algo-binary-search',
        worldId: 'algorithms',
        title: 'Binary Search Bounds',
        subtitle: 'Halving sorted search spaces in logarithmic time',
        durationMinutes: 12,
        xpReward: 70,
        prerequisites: [],
        position: { x: 18, y: 52 },
        conceptSummary:
          'When data is sorted, each midpoint comparison discards half of the remaining candidates. Maintaining clean left/right invariants prevents off-by-one loops.',
        keyTakeaways: [
          'Sorted order enables O(log n) worst-case lookup.',
          'Compute mid as left + Math.floor((right - left) / 2).',
          'Update bounds strictly past mid to guarantee convergence.',
        ],
        interactiveDemo: {
          kind: 'array-search',
          title: 'Logarithmic Midpoint Stepper',
          instruction: 'Pick a target value and step through how left, mid, and right narrow down.',
        },
        quiz: [
          {
            question: 'At most how many comparisons does binary search need for 1,024 sorted items?',
            options: ['10 comparisons', '512 comparisons', '100 comparisons'],
            correctIndex: 0,
            explanation: '2^10 = 1,024, so halving 10 times reduces the window to a single item.',
          },
          {
            question: 'Why compute mid as left + Math.floor((right - left) / 2)?',
            options: [
              'It prevents integer overflow and keeps mid between left and right.',
              'It sorts unsorted arrays automatically.',
              'It searches right-to-left instead of left-to-right.',
            ],
            correctIndex: 0,
            explanation: 'Offsetting from left avoids overflowing large index sums.',
          },
        ],
      },
      {
        id: 'algo-hash-maps',
        worldId: 'algorithms',
        title: 'Frequency & Hash Indexing',
        subtitle: 'Trading constant space for O(1) lookup',
        durationMinutes: 14,
        xpReward: 80,
        prerequisites: ['algo-binary-search'],
        position: { x: 50, y: 26 },
        conceptSummary:
          'Hash maps transform repeated linear scans into single-pass lookups by storing seen values or counts keyed directly by value.',
        keyTakeaways: [
          'Use Map or Set when checking membership inside a loop.',
          'Complements turn nested O(n^2) pair searches into O(n).',
          'Clear key semantics keep frequency counters bug-free.',
        ],
        interactiveDemo: {
          kind: 'array-search',
          title: 'Single-Pass Lookup Trace',
          instruction: 'Inspect how index tracking resolves targets in a single sweep.',
        },
        quiz: [
          {
            question: 'What is the main advantage of storing visited numbers in a Set during a single scan?',
            options: [
              'Average O(1) existence checks instead of O(n) inner loops.',
              'It guarantees the array becomes sorted.',
              'It eliminates all memory usage.',
            ],
            correctIndex: 0,
            explanation: 'Hash-based Sets check membership in constant average time.',
          },
        ],
      },
      {
        id: 'algo-sliding-window',
        worldId: 'algorithms',
        title: 'Sliding Window Invariants',
        subtitle: 'Tracking contiguous subarrays without recomputing',
        durationMinutes: 16,
        xpReward: 95,
        prerequisites: ['algo-hash-maps'],
        position: { x: 82, y: 54 },
        conceptSummary:
          'Instead of recalculating an entire subarray sum or character count from scratch, slide the window by adding the entering element and subtracting the leaving one.',
        keyTakeaways: [
          'Two pointers (left, right) advance monotonically at most n steps each.',
          'Fixed-size windows update in O(1) per step.',
          'Variable windows expand on valid states and shrink when constraints break.',
        ],
        interactiveDemo: {
          kind: 'array-search',
          title: 'Window Boundary Explorer',
          instruction: 'Observe pointer bounds moving across sorted positions.',
        },
        quiz: [
          {
            question: 'Why does a two-pointer sliding window run in O(n) even with a nested while loop?',
            options: [
              'The left pointer never moves backward, so total increments across both pointers are at most 2n.',
              'JavaScript skips the inner loop automatically.',
              'Arrays are always size 10.',
            ],
            correctIndex: 0,
            explanation: 'Monotonic movement bounds total pointer advances to linear time.',
          },
        ],
      },
    ],
  },
  {
    id: 'web-craft',
    name: 'Web Architecture',
    tagline: 'Responsive systems, spatial grids, and accessible state',
    description:
      'Master layout geometry, state separation, accessible controls, and resilient client-server data flows.',
    imagePath: '/src/assets/images/world_web_craft_1797594316847.jpg',
    accentHex: '#36D9E8',
    estimatedHours: 7,
    nodes: [
      {
        id: 'web-grid-rhythm',
        worldId: 'web-craft',
        title: 'Spatial Grid Rhythm',
        subtitle: 'Proportional columns, gutters, and container balance',
        durationMinutes: 10,
        xpReward: 65,
        prerequisites: [],
        position: { x: 20, y: 48 },
        conceptSummary:
          'Strong visual hierarchy comes from consistent grid tracks and proportional spacing: outer container padding should equal or exceed inner gaps between cards.',
        keyTakeaways: [
          'Keep outer padding >= inner child gap for visual grouping.',
          'Use CSS Grid auto-fit/minmax for fluid cross-device layouts.',
          'Reserve single-line truncation for dynamic labels.',
        ],
        interactiveDemo: {
          kind: 'flex-grid',
          title: 'Responsive Grid Proportion Lab',
          instruction: 'Adjust column count and gap spacing to inspect layout rhythm.',
        },
        quiz: [
          {
            question: 'Which spacing rule prevents cards from feeling detached from their parent section?',
            options: [
              'Outer container padding >= inner gap between children.',
              'Making inner gaps 4x larger than outer margins.',
              'Removing all padding on mobile.',
            ],
            correctIndex: 0,
            explanation: 'Gestalt proximity requires inner gaps to stay tighter than outer margins.',
          },
        ],
      },
      {
        id: 'web-accessible-controls',
        worldId: 'web-craft',
        title: 'Accessible Interaction Design',
        subtitle: 'Keyboard focus, contrast ratios, and touch targets',
        durationMinutes: 12,
        xpReward: 75,
        prerequisites: ['web-grid-rhythm'],
        position: { x: 52, y: 68 },
        conceptSummary:
          'Great products feel effortless on both Windows mouse/keyboard and Android touchscreens when targets exceed 44px and states never rely on hue alone.',
        keyTakeaways: [
          'Pair semantic color changes with explicit text or icon indicators.',
          'Provide visible focus-visible rings for keyboard navigation.',
          'Honor prefers-reduced-motion for vestibular comfort.',
        ],
        interactiveDemo: {
          kind: 'flex-grid',
          title: 'Touch Target & Density Tuner',
          instruction: 'Test column balance across compact and spacious breakpoints.',
        },
        quiz: [
          {
            question: 'Why pair status colors (like green or amber) with text labels or icons?',
            options: [
              'So color-blind users and screen readers still perceive the exact state.',
              'To increase JavaScript bundle size.',
              'To disable keyboard navigation.',
            ],
            correctIndex: 0,
            explanation: 'Dual-coding ensures universal legibility beyond color perception.',
          },
        ],
      },
      {
        id: 'web-state-architecture',
        worldId: 'web-craft',
        title: 'Optimistic State & Sync',
        subtitle: 'Separating UI state from persisted cloud documents',
        durationMinutes: 15,
        xpReward: 90,
        prerequisites: ['web-accessible-controls'],
        position: { x: 82, y: 36 },
        conceptSummary:
          'Keep ephemeral editor drafts in local state and commit clean, validated mutations to Firestore so interactions stay instant without flooding database writes.',
        keyTakeaways: [
          'Debounce or save on explicit commit instead of every keystroke.',
          'Never mutate persisted data inside snapshot listeners.',
          'Design clean empty, loading, and error recovery states.',
        ],
        interactiveDemo: {
          kind: 'flex-grid',
          title: 'Component Surface Hierarchy',
          instruction: 'Preview multi-panel grid density at different viewport scales.',
        },
        quiz: [
          {
            question: 'When editing a long summary in a form, what is the best persistence strategy?',
            options: [
              'Keep drafts in React state and persist on save/submit or bounded debounce.',
              'Write to the database on every single keydown event.',
              'Store drafts inside CSS variables.',
            ],
            correctIndex: 0,
            explanation: 'Local draft state keeps typing responsive and conserves database writes.',
          },
        ],
      },
    ],
  },
  {
    id: 'ai-data',
    name: 'Data & AI Foundations',
    tagline: 'Vectors, similarity geometry, and structured prompting',
    description:
      'Explore how embeddings represent meaning as geometry and how structured schemas turn generative models into reliable software components.',
    imagePath: '/src/assets/images/world_ai_data_1797594316793.jpg',
    accentHex: '#25B982',
    estimatedHours: 9,
    nodes: [
      {
        id: 'ai-vector-similarity',
        worldId: 'ai-data',
        title: 'Cosine Similarity & Vectors',
        subtitle: 'Measuring semantic alignment in multi-dimensional space',
        durationMinutes: 14,
        xpReward: 75,
        prerequisites: [],
        position: { x: 20, y: 58 },
        conceptSummary:
          'Embeddings map concepts to points in space. Cosine similarity measures the angle between two vectors, staying invariant to document length.',
        keyTakeaways: [
          'Cosine similarity ranges from -1 (opposite) to +1 (identical direction).',
          'Normalized vectors let dot products equal cosine similarity.',
          'Angle comparison prevents long texts from dominating short queries.',
        ],
        interactiveDemo: {
          kind: 'vector-dot',
          title: '2D Vector Alignment Explorer',
          instruction: 'Rotate two concept vectors and observe live cosine similarity.',
        },
        quiz: [
          {
            question: 'What is the cosine similarity of two perpendicular (90-degree) vectors?',
            options: ['0', '1', '-1'],
            correctIndex: 0,
            explanation: 'cos(90°) = 0, indicating orthogonal / unrelated directions.',
          },
        ],
      },
      {
        id: 'ai-structured-outputs',
        worldId: 'ai-data',
        title: 'Structured JSON Contracts',
        subtitle: 'Constraining model responses with explicit schemas',
        durationMinutes: 13,
        xpReward: 85,
        prerequisites: ['ai-vector-similarity'],
        position: { x: 54, y: 34 },
        conceptSummary:
          'Production AI features replace brittle regex parsing with typed JSON schemas, ensuring every response validates cleanly before touching UI state.',
        keyTakeaways: [
          'Define required fields and enums explicitly in the schema.',
          'Keep system instructions concise and grounded in real inputs.',
          'Always handle upstream timeouts and quota errors gracefully.',
        ],
        interactiveDemo: {
          kind: 'vector-dot',
          title: 'Semantic Alignment Check',
          instruction: 'Adjust vector angles to simulate query-to-schema relevance.',
        },
        quiz: [
          {
            question: 'Why enforce a JSON schema on server-side AI endpoints?',
            options: [
              'It guarantees predictable field names and types for downstream UI code.',
              'It removes the need for error handling.',
              'It runs models inside CSS.',
            ],
            correctIndex: 0,
            explanation: 'Schema constraints make AI outputs reliably parseable.',
          },
        ],
      },
      {
        id: 'ai-eval-rubrics',
        worldId: 'ai-data',
        title: 'Evaluation & Grounding',
        subtitle: 'Testing AI accuracy against concrete edge cases',
        durationMinutes: 16,
        xpReward: 95,
        prerequisites: ['ai-structured-outputs'],
        position: { x: 84, y: 56 },
        conceptSummary:
          'Measuring real quality requires golden test sets, clear rubrics, and grounding responses in verified context rather than assumptions.',
        keyTakeaways: [
          'Separate fluency from factual accuracy when scoring outputs.',
          'Feed real runtime state into prompts rather than static examples.',
          'Surface honest error messages if an API call fails.',
        ],
        interactiveDemo: {
          kind: 'vector-dot',
          title: 'Confidence Threshold Simulator',
          instruction: 'Explore how vector alignment maps to retrieval thresholds.',
        },
        quiz: [
          {
            question: 'What should an app do when an upstream AI request fails?',
            options: [
              'Surface a clear error state and retry option without fabricating AI results.',
              'Display a hardcoded fake AI answer.',
              'Silently freeze the button.',
            ],
            correctIndex: 0,
            explanation: 'Honest error reporting preserves user trust and debuggability.',
          },
        ],
      },
    ],
  },
  {
    id: 'systems',
    name: 'Systems & Security',
    tagline: 'Zero-trust rules, hashing, and resilient API boundaries',
    description:
      'Understand cryptographic integrity, server-side secret isolation, and attribute-based access control.',
    imagePath: '/src/assets/images/world_systems_1797594317343.jpg',
    accentHex: '#F5AE42',
    estimatedHours: 8,
    nodes: [
      {
        id: 'sys-hashing-integrity',
        worldId: 'systems',
        title: 'Hashing & Data Integrity',
        subtitle: 'Deterministic digests and collision awareness',
        durationMinutes: 12,
        xpReward: 75,
        prerequisites: [],
        position: { x: 20, y: 44 },
        conceptSummary:
          'Deterministic hash functions map arbitrary payloads to fixed-width fingerprints so systems can detect even a 1-character tampering attempt.',
        keyTakeaways: [
          'A tiny input change causes an avalanche shift in the digest.',
          'Hashing is one-way; encryption is two-way with a key.',
          'Use constant-time comparison when verifying sensitive tokens.',
        ],
        interactiveDemo: {
          kind: 'packet-hash',
          title: 'Avalanche Digest Inspector',
          instruction: 'Edit a single character in the payload and watch the hash transform.',
        },
        quiz: [
          {
            question: 'What does the avalanche effect mean for a cryptographic hash?',
            options: [
              'Changing one character changes roughly half the output bits unpredictably.',
              'Longer inputs produce longer hashes.',
              'Hashes can be reversed back into text.',
            ],
            correctIndex: 0,
            explanation: 'The avalanche property prevents attackers from predicting input changes.',
          },
        ],
      },
      {
        id: 'sys-zero-trust-rules',
        worldId: 'systems',
        title: 'Zero-Trust Access Rules',
        subtitle: 'Enforcing ownership and field invariants server-side',
        durationMinutes: 15,
        xpReward: 90,
        prerequisites: ['sys-hashing-integrity'],
        position: { x: 54, y: 62 },
        conceptSummary:
          'Client UI checks are for convenience; security lives in server routes and Firestore security rules that validate identity, types, sizes, and immutable fields.',
        keyTakeaways: [
          'Default-deny catch-all blocks protect unmapped paths.',
          'Verify ownerId == request.auth.uid on both writes and list queries.',
          'Keep API keys strictly on the server via process.env.',
        ],
        interactiveDemo: {
          kind: 'packet-hash',
          title: 'Payload Integrity Check',
          instruction: 'Test payload mutations and observe integrity verification.',
        },
        quiz: [
          {
            question: 'Why must Firestore list rules validate resource.data instead of trusting client queries?',
            options: [
              'Because attackers can call the Firestore API directly, bypassing client UI filters.',
              'Because React components cannot run where() clauses.',
              'To speed up CSS rendering.',
            ],
            correctIndex: 0,
            explanation: 'Rules enforce access boundaries regardless of how requests originate.',
          },
        ],
      },
    ],
  },
];

export const CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: 'two-sum-indices',
    worldId: 'algorithms',
    title: 'Target Pair Indices',
    difficulty: 'Foundations',
    xpReward: 80,
    summary: 'Find two distinct array indices whose values add up to a target in a single pass.',
    prompt:
      'Write a function `findTargetPair(nums, target)` that returns `[i, j]` (`i < j`) for the first pair of numbers summing to `target`, or `null` if no pair exists.',
    functionName: 'findTargetPair',
    starterCode: `function findTargetPair(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    // Check if complement exists in seen, otherwise store nums[i] -> i
  }
  return null;
}`,
    hints: [
      'For each number x at index i, its needed partner is target - x.',
      'If seen.has(complement), return [seen.get(complement), i].',
    ],
    tests: [
      { name: 'Standard match', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { name: 'Middle match', args: [[3, 2, 4], 6], expected: [1, 2] },
      { name: 'Negative numbers', args: [[-5, 1, 9, 4], 4], expected: [0, 2] },
      { name: 'No valid pair', args: [[1, 2, 3], 10], expected: null },
    ],
  },
  {
    id: 'max-window-sum',
    worldId: 'algorithms',
    title: 'Max Sliding Window Sum',
    difficulty: 'Intermediate',
    xpReward: 100,
    summary: 'Compute the maximum sum of any contiguous subarray of length k.',
    prompt:
      'Write `maxWindowSum(nums, k)` returning the highest sum of `k` consecutive elements. Return `0` if `nums.length < k` or `k <= 0`.',
    functionName: 'maxWindowSum',
    starterCode: `function maxWindowSum(nums, k) {
  if (k <= 0 || nums.length < k) return 0;
  // Build initial window of size k, then slide across the array
  return 0;
}`,
    hints: [
      'Sum the first k elements first and set maxSum = windowSum.',
      'For i from k to nums.length - 1, add nums[i] and subtract nums[i - k].',
    ],
    tests: [
      { name: 'Positive window', args: [[2, 1, 5, 1, 3, 2], 3], expected: 9 },
      { name: 'Window size 2', args: [[4, 2, 1, 7, 8, 1, 2], 2], expected: 15 },
      { name: 'All negative values', args: [[-4, -2, -7, -1], 2], expected: -3 },
      { name: 'Array smaller than k', args: [[5, 8], 4], expected: 0 },
    ],
  },
  {
    id: 'clamp-layout-track',
    worldId: 'web-craft',
    title: 'Responsive Grid Columns',
    difficulty: 'Foundations',
    xpReward: 75,
    summary: 'Calculate how many cards fit cleanly inside a container given minimum card width and gap.',
    prompt:
      'Write `computeGridColumns(containerWidth, minCardWidth, gap)` returning the maximum integer columns >= 1 that fit without overflowing `containerWidth`.',
    functionName: 'computeGridColumns',
    starterCode: `function computeGridColumns(containerWidth, minCardWidth, gap) {
  if (containerWidth <= minCardWidth) return 1;
  // Solve: cols * minCardWidth + (cols - 1) * gap <= containerWidth
  return 1;
}`,
    hints: [
      'Rearrange cols * minCardWidth + (cols - 1) * gap <= containerWidth to cols * (minCardWidth + gap) <= containerWidth + gap.',
      'Use Math.max(1, Math.floor((containerWidth + gap) / (minCardWidth + gap))).',
    ],
    tests: [
      { name: 'Desktop 1200px container', args: [1200, 280, 24], expected: 4 },
      { name: 'Tablet 720px container', args: [720, 280, 24], expected: 2 },
      { name: 'Mobile 340px container', args: [340, 280, 24], expected: 1 },
      { name: 'Exact fit boundary', args: [584, 280, 24], expected: 2 },
    ],
  },
  {
    id: 'cosine-similarity-score',
    worldId: 'ai-data',
    title: 'Cosine Similarity Calculator',
    difficulty: 'Intermediate',
    xpReward: 95,
    summary: 'Implement normalized vector cosine similarity rounded to 4 decimal places.',
    prompt:
      'Write `cosineSimilarity(vecA, vecB)` returning the cosine similarity between two equal-length numeric arrays, rounded to 4 decimal places. Return `0` if either vector has zero magnitude.',
    functionName: 'cosineSimilarity',
    starterCode: `function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0;
  // Compute dot product, normA, normB
  return 0;
}`,
    hints: [
      'dot = sum(a[i] * b[i]), magA = Math.sqrt(sum(a[i] ** 2)), magB = Math.sqrt(sum(b[i] ** 2)).',
      'Return Number((dot / (magA * magB)).toFixed(4)).',
    ],
    tests: [
      { name: 'Identical vectors', args: [[1, 2, 3], [1, 2, 3]], expected: 1 },
      { name: 'Orthogonal vectors', args: [[1, 0], [0, 1]], expected: 0 },
      { name: 'Partial alignment', args: [[1, 2, 0], [2, 1, 0]], expected: 0.8 },
      { name: 'Zero vector guard', args: [[0, 0], [3, 4]], expected: 0 },
    ],
  },
  {
    id: 'sanitize-tags-list',
    worldId: 'systems',
    title: 'Tag Allowlist Sanitizer',
    difficulty: 'Applied',
    xpReward: 85,
    summary: 'Normalize, deduplicate, and bound user-submitted tags to enforce security schema rules.',
    prompt:
      'Write `sanitizeTags(rawTags, maxTags)` that trims whitespace, lowercases, drops empty strings or strings longer than 30 chars, deduplicates preserving first order, and caps output at `maxTags`.',
    functionName: 'sanitizeTags',
    starterCode: `function sanitizeTags(rawTags, maxTags) {
  const result = [];
  const seen = new Set();
  // Clean and bound incoming tags safely
  return result;
}`,
    hints: [
      'Loop through rawTags, trim each string, and lowercase it.',
      'Check length >= 1 && length <= 30 and !seen.has(clean), stopping once result.length === maxTags.',
    ],
    tests: [
      {
        name: 'Trims, lowercases, and deduplicates',
        args: [[' React ', 'react', 'TypeScript', ''], 5],
        expected: ['react', 'typescript'],
      },
      {
        name: 'Enforces maxTags cap',
        args: [['a', 'b', 'c', 'd'], 2],
        expected: ['a', 'b'],
      },
      {
        name: 'Drops oversized tags',
        args: [['valid', 'x'.repeat(35), 'ok'], 5],
        expected: ['valid', 'ok'],
      },
    ],
  },
];
