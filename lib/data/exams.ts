export interface Question {
  id: string
  text: string
  options: string[]
  correctAnswer: number // index of correct option
  marks: number
}

export interface Exam {
  id: string
  title: string
  subject: string
  description: string
  instructions?: string
  duration: number // minutes
  totalMarks: number
  passingMarks: number
  questions: Question[]
  status: "active" | "upcoming" | "completed"
  startDate: string
  endDate: string
  createdBy: string
  isCustom?: boolean
}

export const sampleExams: Exam[] = [
  {
    id: "exam-1",
    title: "Mathematics Fundamentals",
    subject: "Mathematics",
    description: "Test your knowledge of basic mathematical concepts including algebra, geometry, and calculus fundamentals.",
    duration: 60,
    totalMarks: 40,
    passingMarks: 16,
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "active",
    createdBy: "Yash Patel",
    questions: [
      { id: "m1", text: "What is the value of x in the equation 2x + 5 = 15?", options: ["3", "5", "7", "10"], correctAnswer: 1, marks: 2 },
      { id: "m2", text: "The derivative of x^3 with respect to x is:", options: ["x^2", "3x^2", "3x", "x^3"], correctAnswer: 1, marks: 2 },
      { id: "m3", text: "What is the area of a circle with radius 7 cm? (Use pi = 22/7)", options: ["154 sq cm", "144 sq cm", "148 sq cm", "132 sq cm"], correctAnswer: 0, marks: 2 },
      { id: "m4", text: "The sum of angles in a triangle is:", options: ["90 degrees", "180 degrees", "270 degrees", "360 degrees"], correctAnswer: 1, marks: 2 },
      { id: "m5", text: "What is the integral of 2x dx?", options: ["x^2 + C", "2x^2 + C", "x + C", "2x + C"], correctAnswer: 0, marks: 2 },
      { id: "m6", text: "If log(100) to base 10 is:", options: ["1", "2", "10", "100"], correctAnswer: 1, marks: 2 },
      { id: "m7", text: "The value of sin(90 degrees) is:", options: ["0", "0.5", "1", "-1"], correctAnswer: 2, marks: 2 },
      { id: "m8", text: "What is 15! / 13!?", options: ["210", "30", "15", "120"], correctAnswer: 0, marks: 2 },
      { id: "m9", text: "The quadratic formula solves equations of the form:", options: ["ax + b = 0", "ax^2 + bx + c = 0", "ax^3 + bx = 0", "a/x + b = 0"], correctAnswer: 1, marks: 2 },
      { id: "m10", text: "What is the determinant of matrix [[1,2],[3,4]]?", options: ["-2", "2", "-10", "10"], correctAnswer: 0, marks: 2 },
      { id: "m11", text: "The limit of (sin x)/x as x approaches 0 is:", options: ["0", "1", "infinity", "undefined"], correctAnswer: 1, marks: 2 },
      { id: "m12", text: "If A = {1,2,3} and B = {2,3,4}, what is A intersection B?", options: ["{1,2,3,4}", "{2,3}", "{1,4}", "{}"], correctAnswer: 1, marks: 2 },
      { id: "m13", text: "The number of permutations of 5 objects taken 3 at a time is:", options: ["10", "20", "60", "120"], correctAnswer: 2, marks: 2 },
      { id: "m14", text: "What is the slope of the line y = 3x + 7?", options: ["7", "3", "3/7", "7/3"], correctAnswer: 1, marks: 2 },
      { id: "m15", text: "The probability of getting a head in a single coin toss is:", options: ["0", "0.25", "0.5", "1"], correctAnswer: 2, marks: 2 },
      { id: "m16", text: "What is the value of e (Euler's number) approximately?", options: ["2.718", "3.14", "1.618", "2.236"], correctAnswer: 0, marks: 2 },
      { id: "m17", text: "The Pythagorean theorem states that:", options: ["a + b = c", "a^2 + b^2 = c^2", "a^2 - b^2 = c^2", "2a + 2b = 2c"], correctAnswer: 1, marks: 2 },
      { id: "m18", text: "What is the GCD of 12 and 18?", options: ["2", "3", "6", "36"], correctAnswer: 2, marks: 2 },
      { id: "m19", text: "The sum of first n natural numbers formula is:", options: ["n(n+1)/2", "n^2", "n(n-1)/2", "n(n+1)"], correctAnswer: 0, marks: 2 },
      { id: "m20", text: "What is the value of i^2 (where i is imaginary unit)?", options: ["1", "-1", "i", "-i"], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    id: "exam-2",
    title: "Physics Mechanics",
    subject: "Physics",
    description: "Exam covering Newton's laws, kinematics, dynamics, and basic thermodynamics.",
    duration: 45,
    totalMarks: 30,
    passingMarks: 12,
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "active",
    createdBy: "Naiya Patel",
    questions: [
      { id: "p1", text: "Newton's first law is also known as the law of:", options: ["Acceleration", "Inertia", "Reaction", "Gravity"], correctAnswer: 1, marks: 2 },
      { id: "p2", text: "The SI unit of force is:", options: ["Joule", "Watt", "Newton", "Pascal"], correctAnswer: 2, marks: 2 },
      { id: "p3", text: "What is the acceleration due to gravity on Earth (approx)?", options: ["8.9 m/s^2", "9.8 m/s^2", "10.8 m/s^2", "11.2 m/s^2"], correctAnswer: 1, marks: 2 },
      { id: "p4", text: "Work done is calculated as:", options: ["Force x Time", "Force x Distance", "Force x Velocity", "Mass x Acceleration"], correctAnswer: 1, marks: 2 },
      { id: "p5", text: "The unit of power is:", options: ["Newton", "Joule", "Watt", "Pascal"], correctAnswer: 2, marks: 2 },
      { id: "p6", text: "Kinetic energy formula is:", options: ["mgh", "1/2 mv^2", "Fd", "mv"], correctAnswer: 1, marks: 2 },
      { id: "p7", text: "The speed of light in vacuum is approximately:", options: ["3 x 10^6 m/s", "3 x 10^8 m/s", "3 x 10^10 m/s", "3 x 10^5 m/s"], correctAnswer: 1, marks: 2 },
      { id: "p8", text: "Which law states 'Every action has an equal and opposite reaction'?", options: ["First law", "Second law", "Third law", "Law of gravitation"], correctAnswer: 2, marks: 2 },
      { id: "p9", text: "Momentum is defined as:", options: ["Mass x Velocity", "Mass x Acceleration", "Force x Time", "Energy / Time"], correctAnswer: 0, marks: 2 },
      { id: "p10", text: "The SI unit of pressure is:", options: ["Newton", "Joule", "Pascal", "Bar"], correctAnswer: 2, marks: 2 },
      { id: "p11", text: "An object at rest will remain at rest unless acted upon by:", options: ["Gravity", "An external force", "Friction", "Air resistance"], correctAnswer: 1, marks: 2 },
      { id: "p12", text: "The formula for gravitational potential energy is:", options: ["1/2 mv^2", "mgh", "Fd", "kx^2"], correctAnswer: 1, marks: 2 },
      { id: "p13", text: "What is the unit of frequency?", options: ["Second", "Hertz", "Meter", "Watt"], correctAnswer: 1, marks: 2 },
      { id: "p14", text: "The first law of thermodynamics is about:", options: ["Entropy", "Conservation of energy", "Absolute zero", "Heat transfer"], correctAnswer: 1, marks: 2 },
      { id: "p15", text: "Velocity is a vector quantity because it has:", options: ["Only magnitude", "Only direction", "Both magnitude and direction", "Neither"], correctAnswer: 2, marks: 2 },
    ],
  },
  {
    id: "exam-3",
    title: "Chemistry Basics",
    subject: "Chemistry",
    description: "Fundamental chemistry concepts including atomic structure, periodic table, and chemical reactions.",
    duration: 45,
    totalMarks: 30,
    passingMarks: 12,
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "active",
    createdBy: "Yash Patel",
    questions: [
      { id: "c1", text: "The atomic number of Carbon is:", options: ["4", "6", "8", "12"], correctAnswer: 1, marks: 2 },
      { id: "c2", text: "Water (H2O) is an example of:", options: ["Element", "Compound", "Mixture", "Alloy"], correctAnswer: 1, marks: 2 },
      { id: "c3", text: "The pH of a neutral solution is:", options: ["0", "7", "14", "1"], correctAnswer: 1, marks: 2 },
      { id: "c4", text: "Which gas is most abundant in Earth's atmosphere?", options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"], correctAnswer: 2, marks: 2 },
      { id: "c5", text: "The chemical symbol for Gold is:", options: ["Go", "Gd", "Au", "Ag"], correctAnswer: 2, marks: 2 },
      { id: "c6", text: "Avogadro's number is approximately:", options: ["6.022 x 10^23", "3.14 x 10^23", "6.022 x 10^20", "1.6 x 10^-19"], correctAnswer: 0, marks: 2 },
      { id: "c7", text: "The process of converting solid directly to gas is:", options: ["Evaporation", "Condensation", "Sublimation", "Deposition"], correctAnswer: 2, marks: 2 },
      { id: "c8", text: "Which of these is a noble gas?", options: ["Chlorine", "Neon", "Oxygen", "Nitrogen"], correctAnswer: 1, marks: 2 },
      { id: "c9", text: "The number of electrons in the outermost shell of Sodium is:", options: ["1", "2", "3", "11"], correctAnswer: 0, marks: 2 },
      { id: "c10", text: "Rust is chemically known as:", options: ["Fe2O3", "FeO", "FeSO4", "FeCl3"], correctAnswer: 0, marks: 2 },
      { id: "c11", text: "The lightest element in the periodic table is:", options: ["Helium", "Hydrogen", "Lithium", "Carbon"], correctAnswer: 1, marks: 2 },
      { id: "c12", text: "Acids have a pH value:", options: ["Less than 7", "Equal to 7", "Greater than 7", "Equal to 14"], correctAnswer: 0, marks: 2 },
      { id: "c13", text: "Diamond and Graphite are allotropes of:", options: ["Silicon", "Carbon", "Phosphorus", "Sulfur"], correctAnswer: 1, marks: 2 },
      { id: "c14", text: "The chemical formula for table salt is:", options: ["NaOH", "NaCl", "KCl", "CaCl2"], correctAnswer: 1, marks: 2 },
      { id: "c15", text: "Isotopes have the same number of:", options: ["Neutrons", "Protons", "Electrons and neutrons", "Mass number"], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    id: "exam-4",
    title: "Computer Science Fundamentals",
    subject: "Computer Science",
    description: "Core computer science concepts including programming, data structures, and computer architecture.",
    duration: 60,
    totalMarks: 40,
    passingMarks: 16,
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "active",
    createdBy: "Yash Patel",
    questions: [
      { id: "cs1", text: "The time complexity of binary search is:", options: ["O(n)", "O(log n)", "O(n^2)", "O(1)"], correctAnswer: 1, marks: 2 },
      { id: "cs2", text: "Which data structure uses FIFO principle?", options: ["Stack", "Queue", "Tree", "Graph"], correctAnswer: 1, marks: 2 },
      { id: "cs3", text: "RAM stands for:", options: ["Read Access Memory", "Random Access Memory", "Run Access Memory", "Read All Memory"], correctAnswer: 1, marks: 2 },
      { id: "cs4", text: "SQL stands for:", options: ["Structured Query Language", "Simple Query Language", "Standard Query Language", "Sequential Query Language"], correctAnswer: 0, marks: 2 },
      { id: "cs5", text: "The binary representation of decimal 10 is:", options: ["1010", "1100", "1001", "1110"], correctAnswer: 0, marks: 2 },
      { id: "cs6", text: "Which sorting algorithm has the best average case time complexity?", options: ["Bubble Sort", "Selection Sort", "Merge Sort", "Insertion Sort"], correctAnswer: 2, marks: 2 },
      { id: "cs7", text: "HTTP stands for:", options: ["HyperText Transfer Protocol", "HyperText Transmission Protocol", "High Transfer Text Protocol", "HyperText Transport Protocol"], correctAnswer: 0, marks: 2 },
      { id: "cs8", text: "Which layer of OSI model is responsible for routing?", options: ["Data Link", "Network", "Transport", "Application"], correctAnswer: 1, marks: 2 },
      { id: "cs9", text: "The worst case time complexity of Quick Sort is:", options: ["O(n log n)", "O(n^2)", "O(n)", "O(log n)"], correctAnswer: 1, marks: 2 },
      { id: "cs10", text: "A linked list node contains:", options: ["Only data", "Only pointer", "Data and pointer", "Index and data"], correctAnswer: 2, marks: 2 },
      { id: "cs11", text: "Which of these is NOT an operating system?", options: ["Windows", "Linux", "Oracle", "macOS"], correctAnswer: 2, marks: 2 },
      { id: "cs12", text: "TCP is a:", options: ["Connection-oriented protocol", "Connectionless protocol", "Routing protocol", "Application protocol"], correctAnswer: 0, marks: 2 },
      { id: "cs13", text: "The number of bits in a byte is:", options: ["4", "8", "16", "32"], correctAnswer: 1, marks: 2 },
      { id: "cs14", text: "Which data structure is used for BFS traversal?", options: ["Stack", "Queue", "Array", "Linked List"], correctAnswer: 1, marks: 2 },
      { id: "cs15", text: "An algorithm that calls itself is known as:", options: ["Iterative", "Recursive", "Parallel", "Sequential"], correctAnswer: 1, marks: 2 },
      { id: "cs16", text: "Primary key in a database must be:", options: ["Null", "Duplicate", "Unique", "Foreign"], correctAnswer: 2, marks: 2 },
      { id: "cs17", text: "Which is a non-linear data structure?", options: ["Array", "Linked List", "Stack", "Tree"], correctAnswer: 3, marks: 2 },
      { id: "cs18", text: "The hexadecimal equivalent of binary 11111111 is:", options: ["EE", "FF", "FE", "EF"], correctAnswer: 1, marks: 2 },
      { id: "cs19", text: "DNS converts:", options: ["IP to MAC", "Domain name to IP", "IP to Domain name", "MAC to IP"], correctAnswer: 1, marks: 2 },
      { id: "cs20", text: "Cache memory is:", options: ["Slower than RAM", "Faster than RAM", "Same speed as RAM", "Non-volatile"], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    id: "exam-5",
    title: "English Proficiency",
    subject: "English",
    description: "Assess your English language skills including grammar, vocabulary, and reading comprehension.",
    duration: 30,
    totalMarks: 20,
    passingMarks: 8,
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "active",
    createdBy: "Naiya Patel",
    questions: [
      { id: "e1", text: "Choose the correct sentence:", options: ["She don't like coffee.", "She doesn't likes coffee.", "She doesn't like coffee.", "She not like coffee."], correctAnswer: 2, marks: 2 },
      { id: "e2", text: "The synonym of 'Abundant' is:", options: ["Scarce", "Plentiful", "Meager", "Limited"], correctAnswer: 1, marks: 2 },
      { id: "e3", text: "Which is the correct spelling?", options: ["Accomodation", "Accommodation", "Acomodation", "Acommodation"], correctAnswer: 1, marks: 2 },
      { id: "e4", text: "'To let the cat out of the bag' means:", options: ["Release a cat", "Reveal a secret", "Buy a bag", "Pack belongings"], correctAnswer: 1, marks: 2 },
      { id: "e5", text: "The antonym of 'Benevolent' is:", options: ["Kind", "Generous", "Malevolent", "Gentle"], correctAnswer: 2, marks: 2 },
      { id: "e6", text: "Choose the correct form: 'If I ___ rich, I would travel.'", options: ["am", "was", "were", "be"], correctAnswer: 2, marks: 2 },
      { id: "e7", text: "A 'bibliography' is:", options: ["A biography of an author", "A list of books referenced", "A type of diagram", "A writing style"], correctAnswer: 1, marks: 2 },
      { id: "e8", text: "The passive voice of 'She writes a letter' is:", options: ["A letter is written by her.", "A letter was written by her.", "A letter written by her.", "A letter is being written."], correctAnswer: 0, marks: 2 },
      { id: "e9", text: "Which word is a conjunction?", options: ["Quickly", "Although", "Beautiful", "Garden"], correctAnswer: 1, marks: 2 },
      { id: "e10", text: "'Procrastination' means:", options: ["Being early", "Delaying action", "Working hard", "Being efficient"], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    id: "exam-6",
    title: "Data Structures & Algorithms",
    subject: "Computer Science",
    description: "Advanced DSA concepts including trees, graphs, dynamic programming, and algorithm analysis.",
    duration: 90,
    totalMarks: 50,
    passingMarks: 20,
    startDate: "2026-02-01",
    endDate: "2026-12-31",
    status: "active",
    createdBy: "Yash Patel",
    questions: [
      { id: "d1", text: "The height of a balanced BST with n nodes is:", options: ["O(n)", "O(log n)", "O(n^2)", "O(1)"], correctAnswer: 1, marks: 2 },
      { id: "d2", text: "Which traversal visits root first, then left, then right?", options: ["Inorder", "Preorder", "Postorder", "Level order"], correctAnswer: 1, marks: 2 },
      { id: "d3", text: "Dijkstra's algorithm is used for:", options: ["Sorting", "Shortest path", "Minimum spanning tree", "Searching"], correctAnswer: 1, marks: 3 },
      { id: "d4", text: "The amortized time complexity of push in a dynamic array is:", options: ["O(1)", "O(n)", "O(log n)", "O(n^2)"], correctAnswer: 0, marks: 3 },
      { id: "d5", text: "Which algorithm uses the principle of optimal substructure?", options: ["Greedy", "Dynamic Programming", "Both A and B", "Neither"], correctAnswer: 2, marks: 2 },
      { id: "d6", text: "A complete binary tree with n nodes has height:", options: ["n", "n/2", "log2(n)", "2^n"], correctAnswer: 2, marks: 2 },
      { id: "d7", text: "Hash table collision can be resolved by:", options: ["Chaining", "Open addressing", "Both A and B", "Neither"], correctAnswer: 2, marks: 2 },
      { id: "d8", text: "The space complexity of merge sort is:", options: ["O(1)", "O(log n)", "O(n)", "O(n^2)"], correctAnswer: 2, marks: 3 },
      { id: "d9", text: "Red-Black tree ensures:", options: ["Perfect balance", "Approximate balance", "No balance", "Complete binary"], correctAnswer: 1, marks: 3 },
      { id: "d10", text: "Topological sort is applicable to:", options: ["Undirected graphs", "DAGs only", "Cyclic graphs", "All graphs"], correctAnswer: 1, marks: 2 },
      { id: "d11", text: "The worst case for hash table lookup is:", options: ["O(1)", "O(log n)", "O(n)", "O(n^2)"], correctAnswer: 2, marks: 2 },
      { id: "d12", text: "Which is used to detect cycle in a linked list?", options: ["BFS", "DFS", "Floyd's algorithm", "Dijkstra's algorithm"], correctAnswer: 2, marks: 3 },
      { id: "d13", text: "AVL tree rotation types include:", options: ["Single and double", "Left and right only", "Only single", "Triple rotation"], correctAnswer: 0, marks: 2 },
      { id: "d14", text: "The best sorting algorithm for nearly sorted data is:", options: ["Quick Sort", "Merge Sort", "Insertion Sort", "Heap Sort"], correctAnswer: 2, marks: 3 },
      { id: "d15", text: "A priority queue is typically implemented using:", options: ["Array", "Linked List", "Heap", "Stack"], correctAnswer: 2, marks: 2 },
      { id: "d16", text: "Kruskal's algorithm finds:", options: ["Shortest path", "Minimum spanning tree", "Maximum flow", "Topological order"], correctAnswer: 1, marks: 3 },
      { id: "d17", text: "The number of edges in a complete graph with n vertices is:", options: ["n", "n-1", "n(n-1)/2", "n^2"], correctAnswer: 2, marks: 3 },
      { id: "d18", text: "B-Tree is commonly used in:", options: ["RAM storage", "Database indexing", "Network routing", "Sorting"], correctAnswer: 1, marks: 2 },
      { id: "d19", text: "Counting sort has time complexity:", options: ["O(n log n)", "O(n + k)", "O(n^2)", "O(n)"], correctAnswer: 1, marks: 2 },
      { id: "d20", text: "Which graph representation is more space efficient for sparse graphs?", options: ["Adjacency matrix", "Adjacency list", "Both are same", "Edge list"], correctAnswer: 1, marks: 2 },
    ],
  },
  {
    id: "exam-7",
    title: "Digital Electronics",
    subject: "Electronics",
    description: "Digital logic gates, Boolean algebra, flip-flops, and combinational circuits.",
    duration: 45,
    totalMarks: 30,
    passingMarks: 12,
    startDate: "2026-03-01",
    endDate: "2026-12-31",
    status: "upcoming",
    createdBy: "Naiya Patel",
    questions: [
      { id: "de1", text: "The output of AND gate with inputs 1 and 0 is:", options: ["0", "1", "Undefined", "Floating"], correctAnswer: 0, marks: 2 },
      { id: "de2", text: "Which gate is called the universal gate?", options: ["AND", "OR", "NAND", "XOR"], correctAnswer: 2, marks: 2 },
      { id: "de3", text: "The complement of A + B is:", options: ["A'.B'", "A' + B'", "A.B", "(A+B)'"], correctAnswer: 0, marks: 2 },
      { id: "de4", text: "A flip-flop has how many stable states?", options: ["1", "2", "3", "4"], correctAnswer: 1, marks: 2 },
      { id: "de5", text: "BCD stands for:", options: ["Binary Coded Decimal", "Binary Computer Data", "Basic Coded Digit", "Binary Counting Device"], correctAnswer: 0, marks: 2 },
      { id: "de6", text: "The number of inputs for a 4:1 MUX is:", options: ["2", "4", "8", "16"], correctAnswer: 1, marks: 2 },
      { id: "de7", text: "XOR gate output is 1 when inputs are:", options: ["Same", "Different", "Both 1", "Both 0"], correctAnswer: 1, marks: 2 },
      { id: "de8", text: "A half adder has how many outputs?", options: ["1", "2", "3", "4"], correctAnswer: 1, marks: 2 },
      { id: "de9", text: "The Boolean expression A + A' equals:", options: ["0", "1", "A", "A'"], correctAnswer: 1, marks: 2 },
      { id: "de10", text: "K-map is used for:", options: ["Adding numbers", "Simplifying Boolean expressions", "Counting", "Multiplying"], correctAnswer: 1, marks: 2 },
      { id: "de11", text: "SR flip-flop is undefined when S and R both are:", options: ["0", "1", "Different", "Alternating"], correctAnswer: 1, marks: 2 },
      { id: "de12", text: "A 3-bit counter can count up to:", options: ["3", "6", "7", "8"], correctAnswer: 2, marks: 2 },
      { id: "de13", text: "NOT gate is also called:", options: ["Buffer", "Inverter", "Amplifier", "Oscillator"], correctAnswer: 1, marks: 2 },
      { id: "de14", text: "The decimal equivalent of binary 1101 is:", options: ["11", "12", "13", "14"], correctAnswer: 2, marks: 2 },
      { id: "de15", text: "A decoder with 3 inputs has how many outputs?", options: ["3", "6", "8", "16"], correctAnswer: 2, marks: 2 },
    ],
  },
  {
    id: "exam-8",
    title: "Environmental Science",
    subject: "Environmental Science",
    description: "Ecology, pollution, sustainability, climate change, and environmental policies.",
    duration: 30,
    totalMarks: 20,
    passingMarks: 8,
    startDate: "2025-01-01",
    endDate: "2025-12-31",
    status: "completed",
    createdBy: "Naiya Patel",
    questions: [
      { id: "ev1", text: "The ozone layer is found in which part of the atmosphere?", options: ["Troposphere", "Stratosphere", "Mesosphere", "Thermosphere"], correctAnswer: 1, marks: 2 },
      { id: "ev2", text: "Which gas is primarily responsible for global warming?", options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], correctAnswer: 2, marks: 2 },
      { id: "ev3", text: "Renewable energy source includes:", options: ["Coal", "Natural gas", "Solar power", "Petroleum"], correctAnswer: 2, marks: 2 },
      { id: "ev4", text: "The process by which plants make food using sunlight is:", options: ["Respiration", "Photosynthesis", "Transpiration", "Fermentation"], correctAnswer: 1, marks: 2 },
      { id: "ev5", text: "Which is the largest ecosystem on Earth?", options: ["Desert", "Forest", "Ocean", "Grassland"], correctAnswer: 2, marks: 2 },
      { id: "ev6", text: "Acid rain is caused mainly by:", options: ["CO2", "SO2 and NOx", "O3", "CH4"], correctAnswer: 1, marks: 2 },
      { id: "ev7", text: "Biodiversity refers to:", options: ["Number of species only", "Variety of life forms", "Population size", "Habitat area"], correctAnswer: 1, marks: 2 },
      { id: "ev8", text: "Which of these is a greenhouse gas?", options: ["Nitrogen", "Oxygen", "Methane", "Argon"], correctAnswer: 2, marks: 2 },
      { id: "ev9", text: "The water cycle is also known as:", options: ["Hydrological cycle", "Carbon cycle", "Nitrogen cycle", "Rock cycle"], correctAnswer: 0, marks: 2 },
      { id: "ev10", text: "Deforestation leads to:", options: ["Decreased CO2", "Soil erosion", "More rainfall", "Lower temperatures"], correctAnswer: 1, marks: 2 },
    ],
  },
]

export function getAllExams(): Exam[] {
  // Combine sample exams with any custom exams from localStorage
  if (typeof window !== "undefined") {
    try {
      const customExams = JSON.parse(localStorage.getItem("custom_exams") || "[]") as Exam[]
      return [...sampleExams, ...customExams]
    } catch {
      return sampleExams
    }
  }
  return sampleExams
}

export function getExamById(id: string): Exam | undefined {
  return getAllExams().find((e) => e.id === id)
}

export function saveCustomExam(exam: Exam): void {
  if (typeof window === "undefined") return
  const customExams = JSON.parse(localStorage.getItem("custom_exams") || "[]") as Exam[]
  customExams.push(exam)
  localStorage.setItem("custom_exams", JSON.stringify(customExams))
}

export function deleteExam(id: string): void {
  if (typeof window === "undefined") return
  const customExams = JSON.parse(localStorage.getItem("custom_exams") || "[]") as Exam[]
  const filtered = customExams.filter((e) => e.id !== id)
  localStorage.setItem("custom_exams", JSON.stringify(filtered))
}
