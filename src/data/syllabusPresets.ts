import type { BranchCode, StudySession, Subject, Topic, TrackerState } from '../types/tracker';
import { shiftDateKey, getTodayDateKey } from '../utils/trackerLogic';

export interface BranchMeta {
  code: BranchCode;
  name: string;
  shortName: string;
}

export const BRANCH_LIST: BranchMeta[] = [
  { code: 'CS', name: 'Computer Science & Information Technology', shortName: 'CS & IT' },
  { code: 'DA', name: 'Data Science & Artificial Intelligence', shortName: 'DS & AI' },
  { code: 'EC', name: 'Electronics & Communication Engineering', shortName: 'Electronics' },
  { code: 'EE', name: 'Electrical Engineering', shortName: 'Electrical' },
  { code: 'ME', name: 'Mechanical Engineering', shortName: 'Mechanical' },
];

function makeTopic(
  id: string,
  title: string,
  subtopics: string[],
  opts?: Partial<Topic>
): Topic {
  const lecturesTotal = opts?.lecturesTotal ?? Math.max(2, subtopics.length);
  const pyqsTotal = opts?.pyqsTotal ?? 25;
  return {
    id,
    title,
    subtopics: subtopics.map((st, idx) => ({
      id: `${id}-st-${idx + 1}`,
      title: st,
      completed: opts?.lecturesDone ? true : false,
    })),
    lecturesDone: false,
    lecturesCount: 0,
    lecturesTotal,
    pyqsDone: false,
    pyqsSolved: 0,
    pyqsTotal,
    revisionDone: false,
    revisionCount: 0,
    targetHours: opts?.targetHours ?? Math.max(4, subtopics.length * 1.5),
    priority: opts?.priority ?? 'medium',
    confidence: opts?.confidence ?? 3,
    notes: opts?.notes ?? '',
    lastStudiedAt: opts?.lastStudiedAt ?? null,
    ...opts,
  };
}

function buildCSSyllabus(withSeedProgress: boolean): Subject[] {
  const doneAll = (id: string, title: string, subs: string[], pyqs: number, note = '', rev = 2) =>
    makeTopic(id, title, subs, withSeedProgress ? {
      lecturesDone: true,
      lecturesCount: subs.length,
      lecturesTotal: subs.length,
      pyqsDone: true,
      pyqsSolved: pyqs,
      pyqsTotal: pyqs,
      revisionDone: true,
      revisionCount: rev,
      confidence: 4,
      priority: 'high',
      notes: note,
      subtopics: subs.map((st, i) => ({ id: `${id}-st-${i + 1}`, title: st, completed: true })),
    } : { pyqsTotal: pyqs, priority: 'high' });

  const inProg = (id: string, title: string, subs: string[], lecDone: number, pyqSolved: number, pyqTot: number, prio: 'high' | 'medium' | 'low' = 'high', note = '') =>
    makeTopic(id, title, subs, withSeedProgress ? {
      lecturesDone: lecDone >= subs.length,
      lecturesCount: lecDone,
      lecturesTotal: subs.length,
      pyqsDone: false,
      pyqsSolved: pyqSolved,
      pyqsTotal: pyqTot,
      revisionDone: false,
      revisionCount: lecDone >= subs.length ? 1 : 0,
      confidence: 3,
      priority: prio,
      notes: note,
      subtopics: subs.map((st, i) => ({ id: `${id}-st-${i + 1}`, title: st, completed: i < lecDone })),
    } : { pyqsTotal: pyqTot, priority: prio });

  return [
    {
      id: 'cs-ga',
      code: 'GA',
      title: 'General Aptitude',
      weightage: 15,
      targetDate: null,
      topics: [
        doneAll('cs-ga-1', 'Verbal Aptitude', ['Basic English grammar', 'Sentence completion & idioms', 'Reading comprehension', 'Narrative sequencing'], 30, 'Practice 2 RCs weekly for speed.'),
        inProg('cs-ga-2', 'Quantitative Aptitude', ['Data interpretation & charts', 'Ratios, percentages & powers', 'Logarithms, series & permutations', 'Geometry & mensuration'], 3, 24, 40, 'high', 'Focus on DI tables under timed conditions.'),
        makeTopic('cs-ga-3', 'Analytical & Spatial Aptitude', ['Deduction & induction', 'Analogy & numerical relations', 'Mirroring, rotation & paper folding'], { priority: 'medium', pyqsTotal: 25 }),
      ],
    },
    {
      id: 'cs-em',
      code: 'EM',
      title: 'Engineering Mathematics',
      weightage: 13,
      targetDate: null,
      topics: [
        doneAll('cs-em-1', 'Discrete Mathematics', ['Propositional & first-order logic', 'Sets, relations & functions', 'Partial orders, lattices & groups', 'Graph connectivity, matching & coloring', 'Combinatorics & recurrence relations'], 45, 'Master pigeonhole principle & generating functions.'),
        doneAll('cs-em-2', 'Linear Algebra', ['Matrices & determinants', 'Systems of linear equations', 'Eigenvalues & eigenvectors', 'LU decomposition'], 32, 'Quick check: trace = sum of eigenvalues.'),
        inProg('cs-em-3', 'Calculus', ['Limits, continuity & differentiability', 'Maxima & minima', 'Mean value theorem', 'Integration'], 2, 12, 28, 'medium'),
        makeTopic('cs-em-4', 'Probability & Statistics', ['Random variables & distributions', 'Conditional probability & Bayes theorem', 'Mean, median, mode & standard deviation', 'Uniform, normal, exponential, Poisson & binomial'], { priority: 'high', pyqsTotal: 35 }),
      ],
    },
    {
      id: 'cs-dl',
      code: 'DL',
      title: 'Digital Logic',
      weightage: 6,
      targetDate: null,
      topics: [
        doneAll('cs-dl-1', 'Boolean Algebra & Minimization', ['Logic gates & canonical forms', 'K-map minimization', 'Combinational circuits & multiplexers', 'Arithmetic circuits & adders'], 30, 'Revise hazard-free expressions.'),
        inProg('cs-dl-2', 'Sequential Circuits & Number Systems', ['Flip-flops, counters & registers', 'State minimization', 'Fixed & floating-point (IEEE 754)', 'Binary & signed arithmetic'], 3, 19, 32, 'medium', 'Re-solve IEEE 754 edge cases.'),
      ],
    },
    {
      id: 'cs-coa',
      code: 'COA',
      title: 'Computer Organization & Architecture',
      weightage: 9,
      targetDate: null,
      topics: [
        inProg('cs-coa-1', 'Machine Instructions & Datapath', ['Addressing modes & instruction formats', 'ALU, data-path & control unit', 'Hardwired vs microprogrammed control'], 2, 10, 28, 'medium'),
        makeTopic('cs-coa-2', 'Instruction Pipelining', ['Pipeline stages & speedup', 'Data, structural & control hazards', 'Forwarding & branch prediction'], { priority: 'high', pyqsTotal: 36 }),
        makeTopic('cs-coa-3', 'Memory Hierarchy & I/O', ['Cache mapping & replacement', 'AMAT & multi-level caches', 'Main & secondary storage', 'Interrupts & DMA'], { priority: 'high', pyqsTotal: 42 }),
      ],
    },
    {
      id: 'cs-pds',
      code: 'PDS',
      title: 'Programming & Data Structures',
      weightage: 10,
      targetDate: null,
      topics: [
        doneAll('cs-pds-1', 'Programming in C', ['Pointers & arrays', 'Parameter passing & scoping', 'Recursion & static storage'], 40, 'Always trace pointer arithmetic on paper.', 3),
        doneAll('cs-pds-2', 'Linear Data Structures', ['Arrays, stacks & queues', 'Linked lists & circular lists', 'Infix/postfix expression evaluation'], 30),
        inProg('cs-pds-3', 'Trees, BSTs & Heaps', ['Binary tree traversals', 'Binary Search Trees (BST)', 'AVL & balanced trees', 'Binary heaps & priority queues'], 4, 28, 38, 'high', 'Double-check AVL rotations and build-heap O(n).'),
        makeTopic('cs-pds-4', 'Graphs & Hashing', ['Adjacency list & matrix', 'Hash functions & collision resolution', 'Separate chaining & open addressing'], { priority: 'medium', pyqsTotal: 26 }),
      ],
    },
    {
      id: 'cs-algo',
      code: 'ALGO',
      title: 'Algorithms',
      weightage: 8,
      targetDate: null,
      topics: [
        doneAll('cs-algo-1', 'Asymptotic Analysis & Recurrences', ['Big-O, Omega & Theta bounds', 'Master theorem & recursion trees', 'Space-time tradeoffs'], 28),
        inProg('cs-algo-2', 'Sorting, Searching & Greedy', ['Merge sort, quicksort & heapsort', 'Selection & counting sort', 'Huffman coding, MST & Dijkstra'], 2, 16, 34, 'high'),
        makeTopic('cs-algo-3', 'Dynamic Programming & Graph Algorithms', ['LCS, knapsack & matrix chain', 'BFS, DFS & topological sort', 'Bellman-Ford & Floyd-Warshall', 'Strongly connected components'], { priority: 'high', pyqsTotal: 40 }),
      ],
    },
    {
      id: 'cs-toc',
      code: 'TOC',
      title: 'Theory of Computation',
      weightage: 7,
      targetDate: null,
      topics: [
        inProg('cs-toc-1', 'Regular Languages & Finite Automata', ['DFA, NFA & epsilon transitions', 'Regular expressions & minimization', 'Pumping lemma for regular languages'], 3, 21, 35, 'high', 'Practice Myhill-Nerode state counting.'),
        makeTopic('cs-toc-2', 'Context-Free Languages & PDA', ['Context-free grammars & parse trees', 'Chomsky normal form & CYK', 'Pushdown automata', 'Closure properties'], { priority: 'medium', pyqsTotal: 32 }),
        makeTopic('cs-toc-3', 'Turing Machines & Undecidability', ['Turing machine design', 'Recursive & recursively enumerable sets', 'Halting problem & Rice theorem', 'Mapping reductions'], { priority: 'high', pyqsTotal: 28 }),
      ],
    },
    {
      id: 'cs-cd',
      code: 'CD',
      title: 'Compiler Design',
      weightage: 5,
      targetDate: null,
      topics: [
        makeTopic('cs-cd-1', 'Lexical Analysis & Parsing', ['Tokenization & regular definitions', 'LL(1) & FIRST/FOLLOW sets', 'LR(0), SLR(1), CLR(1) & LALR(1)'], { priority: 'high', pyqsTotal: 34 }),
        makeTopic('cs-cd-2', 'SDT, IR & Code Optimization', ['Syntax-directed translation', 'Three-address code & SSA form', 'Basic blocks, liveness & DAG optimization', 'Runtime environments'], { priority: 'medium', pyqsTotal: 24 }),
      ],
    },
    {
      id: 'cs-os',
      code: 'OS',
      title: 'Operating Systems',
      weightage: 9,
      targetDate: null,
      topics: [
        inProg('cs-os-1', 'Processes, Threads & Scheduling', ['Process states & system calls', 'Threads & context switching', 'FCFS, SJF, SRTF, RR & MLFQ scheduling'], 3, 20, 34, 'high'),
        makeTopic('cs-os-2', 'Synchronization & Deadlocks', ['Critical section, mutex & semaphores', 'Classic IPC problems', 'Deadlock detection, prevention & Bankers algo'], { priority: 'high', pyqsTotal: 38 }),
        makeTopic('cs-os-3', 'Memory Management & File Systems', ['Paging, segmentation & TLB', 'Page replacement policies & Belady anomaly', 'Virtual memory & thrashing', 'Inodes & disk scheduling'], { priority: 'high', pyqsTotal: 42 }),
      ],
    },
    {
      id: 'cs-dbms',
      code: 'DBMS',
      title: 'Databases',
      weightage: 8,
      targetDate: null,
      topics: [
        doneAll('cs-dbms-1', 'ER Model, Relational Algebra & SQL', ['ER diagrams & schema conversion', 'Relational algebra & tuple calculus', 'SQL joins, subqueries & aggregation'], 36, 'Watch NULL semantics in NOT IN & COUNT(*).'),
        inProg('cs-dbms-2', 'Functional Dependencies & Normalization', ['Closure & candidate keys', 'Minimal cover & canonical sets', '1NF, 2NF, 3NF & BCNF decomposition', 'Dependency preservation & lossless join'], 3, 18, 30, 'high'),
        makeTopic('cs-dbms-3', 'Transactions & Indexing', ['ACID & conflict/view serializability', '2PL, strict 2PL & timestamp ordering', 'B and B+ tree indexing', 'File organization'], { priority: 'high', pyqsTotal: 36 }),
      ],
    },
    {
      id: 'cs-cn',
      code: 'CN',
      title: 'Computer Networks',
      weightage: 10,
      targetDate: null,
      topics: [
        makeTopic('cs-cn-1', 'Data Link & Switching', ['OSI & TCP/IP layering', 'Framing, CRC & error control', 'Stop-and-Wait, GBN & Selective Repeat', 'CSMA/CD & Ethernet switching'], { priority: 'high', pyqsTotal: 38 }),
        makeTopic('cs-cn-2', 'Network Layer & Routing', ['IPv4 addressing & CIDR subnetting', 'NAT, ICMP & fragmentation', 'Distance vector & link state routing', 'ARP & DHCP'], { priority: 'high', pyqsTotal: 44 }),
        makeTopic('cs-cn-3', 'Transport & Application Layers', ['TCP congestion & flow control', '3-way handshake & slow start', 'UDP headers & sockets', 'DNS, HTTP, SMTP & TLS basics'], { priority: 'high', pyqsTotal: 34 }),
      ],
    },
  ];
}

function buildDASyllabus(): Subject[] {
  return [
    {
      id: 'da-ga', code: 'GA', title: 'General Aptitude', weightage: 15, targetDate: null,
      topics: [
        makeTopic('da-ga-1', 'Verbal & Analytical Aptitude', ['Grammar & comprehension', 'Deduction & logical puzzles', 'Spatial reasoning'], { priority: 'medium', pyqsTotal: 25 }),
        makeTopic('da-ga-2', 'Quantitative Aptitude', ['Data interpretation', 'Ratios, percentages & logs', 'Permutations & geometry'], { priority: 'high', pyqsTotal: 30 }),
      ],
    },
    {
      id: 'da-ps', code: 'PS', title: 'Probability & Statistics', weightage: 18, targetDate: null,
      topics: [
        makeTopic('da-ps-1', 'Probability Foundations', ['Axioms & conditional probability', 'Bayes theorem & independence', 'Discrete & continuous distributions'], { priority: 'high', pyqsTotal: 30 }),
        makeTopic('da-ps-2', 'Statistical Inference', ['CLT & sampling distributions', 'MLE & hypothesis testing', 'Confidence intervals, t-test & chi-square'], { priority: 'high', pyqsTotal: 26 }),
      ],
    },
    {
      id: 'da-la', code: 'LA', title: 'Linear Algebra & Calculus', weightage: 20, targetDate: null,
      topics: [
        makeTopic('da-la-1', 'Vector Spaces & Matrix Decompositions', ['Rank, nullity & orthogonality', 'Eigenvalues & spectral theorem', 'SVD, LU & Cholesky decomposition'], { priority: 'high', pyqsTotal: 32 }),
        makeTopic('da-la-2', 'Multivariable Calculus & Optimization', ['Gradients, Jacobians & Hessians', 'Taylor series & convexity', 'Single & multi-variable optimization'], { priority: 'high', pyqsTotal: 24 }),
      ],
    },
    {
      id: 'da-pda', code: 'PDA', title: 'Programming, DSA & Databases', weightage: 17, targetDate: null,
      topics: [
        makeTopic('da-pda-1', 'Python Programming & Algorithms', ['Stacks, queues, trees & graphs', 'Sorting, searching & hashing', 'Graph traversals & complexity'], { priority: 'high', pyqsTotal: 28 }),
        makeTopic('da-pda-2', 'DBMS & Data Warehousing', ['ER model & relational algebra', 'SQL & normalization', 'OLAP, star & snowflake schemas'], { priority: 'medium', pyqsTotal: 22 }),
      ],
    },
    {
      id: 'da-ml', code: 'ML', title: 'Machine Learning', weightage: 18, targetDate: null,
      topics: [
        makeTopic('da-ml-1', 'Supervised Learning', ['Linear, ridge & lasso regression', 'Logistic regression, k-NN & Naive Bayes', 'SVM, decision trees & boosting'], { priority: 'high', pyqsTotal: 32 }),
        makeTopic('da-ml-2', 'Unsupervised & Deep Learning Basics', ['k-means, hierarchical clustering & PCA', 'Bias-variance tradeoff & cross-validation', 'Neural networks & backpropagation'], { priority: 'high', pyqsTotal: 26 }),
      ],
    },
    {
      id: 'da-ai', code: 'AI', title: 'Artificial Intelligence', weightage: 12, targetDate: null,
      topics: [
        makeTopic('da-ai-1', 'Search & Adversarial Planning', ['BFS, DFS, A* & heuristic search', 'Minimax & alpha-beta pruning'], { priority: 'medium', pyqsTotal: 20 }),
        makeTopic('da-ai-2', 'Logic & Probabilistic Reasoning', ['Propositional & predicate logic', 'Bayesian networks & variable elimination', 'Exact & approximate inference'], { priority: 'medium', pyqsTotal: 20 }),
      ],
    },
  ];
}

function buildECSyllabus(): Subject[] {
  return [
    { id: 'ec-ga', code: 'GA', title: 'General Aptitude', weightage: 15, targetDate: null, topics: [makeTopic('ec-ga-1', 'Verbal, Quant & Spatial Aptitude', ['Grammar & RC', 'Data interpretation', 'Logical & spatial reasoning'], { priority: 'high', pyqsTotal: 30 })] },
    { id: 'ec-em', code: 'EM', title: 'Engineering Mathematics', weightage: 13, targetDate: null, topics: [makeTopic('ec-em-1', 'Linear Algebra, Calculus & Diff. Eqs', ['Eigenvalues & matrices', 'Vector calculus', 'ODEs & PDEs'], { priority: 'high' }), makeTopic('ec-em-2', 'Complex Analysis & Probability', ['Cauchy-Riemann & residue theorem', 'Random variables & distributions'], { priority: 'medium' })] },
    { id: 'ec-nt', code: 'NT', title: 'Networks, Signals & Systems', weightage: 18, targetDate: null, topics: [makeTopic('ec-nt-1', 'Network Analysis', ['KCL, KVL & network theorems', 'Two-port networks & transients', 'Sinusoidal steady state'], { priority: 'high' }), makeTopic('ec-nt-2', 'Signals & Systems', ['LTI systems & convolution', 'Fourier, Laplace & Z transforms', 'Sampling theorem'], { priority: 'high' })] },
    { id: 'ec-ed', code: 'ED', title: 'Electronic Devices & Analog Circuits', weightage: 18, targetDate: null, topics: [makeTopic('ec-ed-1', 'Semiconductor Physics & Devices', ['Energy bands & carrier transport', 'PN junction, BJT & MOSFET', 'Optoelectronic devices'], { priority: 'high' }), makeTopic('ec-ed-2', 'Analog Circuits', ['Diode & amplifier circuits', 'Op-amps & active filters', 'Oscillators & feedback'], { priority: 'high' })] },
    { id: 'ec-dc', code: 'DC', title: 'Digital Circuits & Control Systems', weightage: 16, targetDate: null, topics: [makeTopic('ec-dc-1', 'Digital Electronics', ['Boolean algebra & combinational logic', 'Sequential circuits & FSMs', 'ADC/DAC & microprocessors'], { priority: 'high' }), makeTopic('ec-dc-2', 'Control Systems', ['Block diagrams & stability', 'Root locus, Bode & Nyquist', 'State-space analysis'], { priority: 'medium' })] },
    { id: 'ec-cm', code: 'CM', title: 'Communications & Electromagnetics', weightage: 20, targetDate: null, topics: [makeTopic('ec-cm-1', 'Analog & Digital Communications', ['AM/FM & random processes', 'PCM, BPSK, QPSK & matched filter', 'Information theory & Shannon bound'], { priority: 'high' }), makeTopic('ec-cm-2', 'Electromagnetics', ['Maxwells equations & plane waves', 'Transmission lines & Smith chart', 'Waveguides & antennas'], { priority: 'high' })] },
  ];
}

function buildEESyllabus(): Subject[] {
  return [
    { id: 'ee-ga', code: 'GA', title: 'General Aptitude', weightage: 15, targetDate: null, topics: [makeTopic('ee-ga-1', 'Verbal, Quant & Spatial Aptitude', ['Reading & grammar', 'Data interpretation', 'Analytical reasoning'], { priority: 'high' })] },
    { id: 'ee-em', code: 'EM', title: 'Engineering Mathematics', weightage: 13, targetDate: null, topics: [makeTopic('ee-em-1', 'Core Engineering Math', ['Linear algebra & calculus', 'Differential equations & transforms', 'Complex variables & probability'], { priority: 'high' })] },
    { id: 'ee-ec', code: 'EC', title: 'Electric Circuits & EM Fields', weightage: 15, targetDate: null, topics: [makeTopic('ee-ec-1', 'Electric Circuits', ['Network theorems & graph theory', 'Three-phase & resonance', 'Two-port networks'], { priority: 'high' }), makeTopic('ee-ec-2', 'Electromagnetic Fields', ['Electrostatics & Gauss law', 'Magnetostatics & Faradays law'], { priority: 'medium' })] },
    { id: 'ee-emch', code: 'MCH', title: 'Electrical Machines', weightage: 15, targetDate: null, topics: [makeTopic('ee-emch-1', 'Transformers & DC Machines', ['Equivalent circuit & tests', 'Three-phase transformers', 'DC motors & generators'], { priority: 'high' }), makeTopic('ee-emch-2', 'AC Machines', ['Induction motors', 'Synchronous generators & motors', 'Special machines'], { priority: 'high' })] },
    { id: 'ee-ps', code: 'PS', title: 'Power Systems & Power Electronics', weightage: 22, targetDate: null, topics: [makeTopic('ee-ps-1', 'Power Systems', ['Transmission line models', 'Load flow & fault analysis', 'Protection & stability'], { priority: 'high' }), makeTopic('ee-ps-2', 'Power Electronics', ['Rectifiers & phase control', 'DC-DC choppers & inverters', 'PWM techniques'], { priority: 'high' })] },
    { id: 'ee-cs', code: 'CS', title: 'Control, Signals & Measurements', weightage: 20, targetDate: null, topics: [makeTopic('ee-cs-1', 'Control Systems', ['Feedback & root locus', 'Bode, Nyquist & PID', 'State-space representation'], { priority: 'high' }), makeTopic('ee-cs-2', 'Signals & Analog/Digital Electronics', ['Fourier, Laplace & Z transforms', 'Op-amps & converters', 'Measurements & bridges'], { priority: 'medium' })] },
  ];
}

function buildMESyllabus(): Subject[] {
  return [
    { id: 'me-ga', code: 'GA', title: 'General Aptitude', weightage: 15, targetDate: null, topics: [makeTopic('me-ga-1', 'Verbal, Quant & Spatial Aptitude', ['Verbal reasoning', 'Quantitative aptitude', 'Spatial visualization'], { priority: 'high' })] },
    { id: 'me-em', code: 'EM', title: 'Engineering Mathematics', weightage: 13, targetDate: null, topics: [makeTopic('me-em-1', 'Engineering Math', ['Linear algebra & calculus', 'Differential equations', 'Numerical methods & probability'], { priority: 'high' })] },
    { id: 'me-am', code: 'AM', title: 'Applied Mechanics & Design', weightage: 24, targetDate: null, topics: [makeTopic('me-am-1', 'Engineering Mechanics & SOM', ['Equilibrium, friction & trusses', 'Stress, strain & Mohr circle', 'Bending, torsion & columns'], { priority: 'high' }), makeTopic('me-am-2', 'Theory of Machines & Design', ['Planar mechanisms & gears', 'Vibrations & balancing', 'Static & fatigue failure theories'], { priority: 'high' })] },
    { id: 'me-ft', code: 'FT', title: 'Fluid Mechanics & Thermal Sciences', weightage: 26, targetDate: null, topics: [makeTopic('me-ft-1', 'Fluid Mechanics & Heat Transfer', ['Hydrostatics & Bernoulli', 'Boundary layer & laminar flow', 'Conduction, convection & radiation'], { priority: 'high' }), makeTopic('me-ft-2', 'Thermodynamics & Applications', ['Laws of thermodynamics & entropy', 'Power & refrigeration cycles', 'Compressible flow & turbomachinery'], { priority: 'high' })] },
    { id: 'me-mf', code: 'MF', title: 'Materials, Manufacturing & Industrial', weightage: 22, targetDate: null, topics: [makeTopic('me-mf-1', 'Manufacturing Processes', ['Casting, forming & welding', 'Machining & metal cutting', 'Metrology & CNC'], { priority: 'high' }), makeTopic('me-mf-2', 'Industrial Engineering', ['Inventory control & forecasting', 'Linear programming & queuing', 'PERT/CPM scheduling'], { priority: 'medium' })] },
  ];
}

export function getSyllabusForBranch(branch: BranchCode, withSeedProgress = false): Subject[] {
  switch (branch) {
    case 'CS':
      return buildCSSyllabus(withSeedProgress);
    case 'DA':
      return buildDASyllabus();
    case 'EC':
      return buildECSyllabus();
    case 'EE':
      return buildEESyllabus();
    case 'ME':
      return buildMESyllabus();
    default:
      return buildCSSyllabus(withSeedProgress);
  }
}

export function createSeedSessions(todayKey: string = getTodayDateKey()): StudySession[] {
  // Deterministic 28-day study log for immediate rich analytics visualization
  const pattern: Array<{ offset: number; mins: number; subjectId: string; topicId: string | null; note: string }> = [
    { offset: 0, mins: 50, subjectId: 'cs-algo', topicId: 'cs-algo-2', note: 'Quicksort & heapsort proofs' },
    { offset: 0, mins: 25, subjectId: 'cs-ga', topicId: 'cs-ga-2', note: 'Data interpretation timed set' },
    { offset: 1, mins: 50, subjectId: 'cs-os', topicId: 'cs-os-1', note: 'SRTF vs Round Robin Gantt charts' },
    { offset: 1, mins: 50, subjectId: 'cs-dbms', topicId: 'cs-dbms-2', note: 'BCNF lossless join checks' },
    { offset: 2, mins: 25, subjectId: 'cs-toc', topicId: 'cs-toc-1', note: 'DFA minimization PYQs' },
    { offset: 2, mins: 50, subjectId: 'cs-toc', topicId: 'cs-toc-1', note: 'Pumping lemma practice' },
    { offset: 3, mins: 50, subjectId: 'cs-pds', topicId: 'cs-pds-3', note: 'AVL rotation edge cases' },
    { offset: 3, mins: 45, subjectId: 'cs-dl', topicId: 'cs-dl-2', note: 'IEEE 754 single precision drills' },
    { offset: 4, mins: 75, subjectId: 'cs-coa', topicId: 'cs-coa-1', note: 'Addressing modes & datapath' },
    { offset: 5, mins: 50, subjectId: 'cs-em', topicId: 'cs-em-3', note: 'Mean value theorem & integration' },
    { offset: 5, mins: 50, subjectId: 'cs-dbms', topicId: 'cs-dbms-1', note: 'SQL correlated subqueries revision' },
    { offset: 6, mins: 120, subjectId: 'cs-pds', topicId: 'cs-pds-3', note: 'BST & heap PYQ sprint' },
    { offset: 8, mins: 60, subjectId: 'cs-em', topicId: 'cs-em-1', note: 'Graph coloring & recurrence revision' },
    { offset: 9, mins: 90, subjectId: 'cs-algo', topicId: 'cs-algo-1', note: 'Master theorem PYQs' },
    { offset: 10, mins: 50, subjectId: 'cs-pds', topicId: 'cs-pds-2', note: 'Stack postfix evaluation' },
    { offset: 11, mins: 110, subjectId: 'cs-em', topicId: 'cs-em-2', note: 'Eigenvalue properties & LU' },
    { offset: 12, mins: 75, subjectId: 'cs-dl', topicId: 'cs-dl-1', note: 'K-map don-t care minimization' },
    { offset: 13, mins: 45, subjectId: 'cs-ga', topicId: 'cs-ga-1', note: 'Reading comprehension sets' },
    { offset: 15, mins: 100, subjectId: 'cs-pds', topicId: 'cs-pds-1', note: 'Pointer arithmetic deep dive' },
    { offset: 16, mins: 60, subjectId: 'cs-dbms', topicId: 'cs-dbms-1', note: 'Relational algebra joins' },
    { offset: 17, mins: 140, subjectId: 'cs-em', topicId: 'cs-em-1', note: 'First-order logic proofs' },
    { offset: 19, mins: 80, subjectId: 'cs-dl', topicId: 'cs-dl-1', note: 'MUX & decoder circuits' },
    { offset: 20, mins: 50, subjectId: 'cs-ga', topicId: 'cs-ga-2', note: 'Percentages & series' },
    { offset: 21, mins: 95, subjectId: 'cs-pds', topicId: 'cs-pds-1', note: 'Recursion stack tracing' },
    { offset: 23, mins: 60, subjectId: 'cs-em', topicId: 'cs-em-2', note: 'Determinants & rank' },
    { offset: 24, mins: 130, subjectId: 'cs-em', topicId: 'cs-em-1', note: 'Combinatorics marathon' },
    { offset: 26, mins: 45, subjectId: 'cs-ga', topicId: 'cs-ga-1', note: 'Sentence completion PYQs' },
    { offset: 27, mins: 70, subjectId: 'cs-dl', topicId: 'cs-dl-1', note: 'Boolean identities' },
  ];

  return pattern.map((item, idx) => {
    const date = shiftDateKey(todayKey, -item.offset);
    return {
      id: `seed-sess-${idx + 1}`,
      date,
      startedAt: `${date}T${String(10 + (idx % 9)).padStart(2, '0')}:15:00.000Z`,
      durationMinutes: item.mins,
      mode: idx % 3 === 0 ? 'manual' : 'focus',
      subjectId: item.subjectId,
      topicId: item.topicId,
      note: item.note,
    };
  });
}

export function createInitialState(): TrackerState {
  const todayKey = getTodayDateKey();
  return {
    version: 1,
    exam: {
      examLabel: 'GATE 2028',
      examYear: 2028,
      branchCode: 'CS',
      branchName: 'Computer Science & Information Technology',
      targetDate: '2028-02-05',
      dailyGoalMinutes: 180,
      targetScore: 75,
      tagline: 'Official syllabus · offline study workspace',
    },
    subjects: getSyllabusForBranch('CS', true),
    sessions: createSeedSessions(todayKey),
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      autoStartBreaks: false,
      autoStartFocus: false,
      soundEnabled: true,
      notificationsEnabled: false,
    },
    preferences: {
      colorMode: 'dark',
      accent: 'arctic',
      density: 'comfortable',
      progressWeights: {
        lectures: 40,
        pyqs: 35,
        revision: 25,
      },
      revisionCyclesTarget: 3,
      showFloatingWidget: false,
      widgets: {
        countdown: true,
        dailyGoal: true,
        quickTimer: true,
        priorityQueue: true,
        subjectSummary: true,
        weeklyBars: true,
        streakHeatmap: true,
        recentSessions: true,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}
